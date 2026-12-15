import { NextRequest, NextResponse } from "next/server";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { captureServerException } from "@/lib/observability";
import { executeRedisPipeline, isRedisConfigured } from "@/lib/redis";

export interface BattlePlayer {
  id: string;
  name: string;
  avatar: string;
  hp: number;
  score: number;
  combo: number;
  currentQIndex: number;
  ready: boolean;
  lastActive: number;
}

export interface BattleRoom {
  code: string;
  hostId: string;
  seed: number;
  status: "waiting" | "in-battle" | "finished";
  createdAt: number;
  players: Record<string, BattlePlayer>;
  winnerId: string | null;
}

interface RoomPostBody {
  action?: string;
  code?: string;
  playerName?: string;
  score?: unknown;
  combo?: unknown;
  currentQIndex?: unknown;
  ready?: unknown;
  damageDealt?: unknown;
  selfDamage?: unknown;
}

export const MAX_ACTIVE_ROOMS = 500;
export const ROOM_TTL_SECONDS = 3600;
export const MAX_CODE_GENERATION_ATTEMPTS = 20;

declare global {
  var __chembattle_rooms__: Map<string, BattleRoom> | undefined;
}

if (!global.__chembattle_rooms__) {
  global.__chembattle_rooms__ = new Map<string, BattleRoom>();
}

const memoryRooms = global.__chembattle_rooms__;

function redisKeyForRoom(code: string): string {
  return `chemverse:chembattle:room:${code}`;
}

function cleanOldMemoryRooms(): void {
  const now = Date.now();
  const ttlMs = ROOM_TTL_SECONDS * 1000;
  for (const [code, room] of memoryRooms.entries()) {
    if (now - room.createdAt > ttlMs) {
      memoryRooms.delete(code);
    }
  }
}

async function loadRoom(code: string): Promise<BattleRoom | null> {
  if (isRedisConfigured()) {
    const res = await executeRedisPipeline([["GET", redisKeyForRoom(code)]]);
    const raw = res?.[0]?.result;
    if (typeof raw === "string") {
      try {
        const parsed = JSON.parse(raw) as BattleRoom;
        if (parsed && parsed.code) {
          memoryRooms.set(code, parsed);
          return parsed;
        }
      } catch {
        // Fall back to memory store if Redis payload is corrupted
      }
    }
  }

  cleanOldMemoryRooms();
  return memoryRooms.get(code) ?? null;
}

async function saveRoom(room: BattleRoom): Promise<void> {
  cleanOldMemoryRooms();
  if (memoryRooms.size >= MAX_ACTIVE_ROOMS && !memoryRooms.has(room.code)) {
    const oldestKey = memoryRooms.keys().next().value;
    if (oldestKey !== undefined) {
      memoryRooms.delete(oldestKey);
    }
  }
  memoryRooms.set(room.code, room);

  if (isRedisConfigured()) {
    await executeRedisPipeline([
      ["SET", redisKeyForRoom(room.code), JSON.stringify(room), "EX", ROOM_TTL_SECONDS],
    ]);
  }
}

export function generateRoomCodeCandidate(): string {
  return "CB" + Math.floor(100000 + Math.random() * 900000);
}

async function allocateUniqueRoomCode(): Promise<string | null> {
  for (let attempt = 0; attempt < MAX_CODE_GENERATION_ATTEMPTS; attempt++) {
    const candidate = generateRoomCodeCandidate();
    const existing = await loadRoom(candidate);
    if (!existing) {
      return candidate;
    }
  }
  return null;
}

function generateRoomSeed(): number {
  return Math.floor(1 + Math.random() * 2_000_000_000);
}

function resolveWinnerByStats(players: BattlePlayer[]): string | null {
  if (players.length < 2) return players[0]?.id ?? null;
  const [p1, p2] = players;

  if (p1.hp <= 0 && p2.hp > 0) return p2.id;
  if (p2.hp <= 0 && p1.hp > 0) return p1.id;
  if (p1.score !== p2.score) return p1.score > p2.score ? p1.id : p2.id;
  if (p1.hp !== p2.hp) return p1.hp > p2.hp ? p1.id : p2.id;
  return null;
}

function applyProgressFields(self: BattlePlayer, body: RoomPostBody): void {
  const { score, combo, currentQIndex, ready } = body;
  if (typeof score === "number" && Number.isFinite(score) && score >= self.score) {
    self.score = Math.min(100_000, Math.floor(score));
  }
  if (typeof combo === "number" && Number.isFinite(combo) && combo >= 0) {
    self.combo = Math.floor(combo);
  }
  if (
    typeof currentQIndex === "number" &&
    Number.isFinite(currentQIndex) &&
    currentQIndex >= self.currentQIndex
  ) {
    self.currentQIndex = Math.floor(currentQIndex);
  }
  if (typeof ready === "boolean") {
    self.ready = ready;
  }
}

async function handleCreateRoom(userId: string, name: string): Promise<NextResponse> {
  cleanOldMemoryRooms();
  if (memoryRooms.size >= MAX_ACTIVE_ROOMS) {
    return NextResponse.json(
      { ok: false, error: "Hệ thống phòng đấu đang đầy. Vui lòng thử lại sau ít phút." },
      { status: 503 }
    );
  }

  const generatedCode = await allocateUniqueRoomCode();
  if (!generatedCode) {
    return NextResponse.json(
      { ok: false, error: "Không thể khởi tạo mã phòng đấu lúc này. Vui lòng thử lại." },
      { status: 503 }
    );
  }

  const newRoom: BattleRoom = {
    code: generatedCode,
    hostId: userId,
    seed: generateRoomSeed(),
    status: "waiting",
    createdAt: Date.now(),
    winnerId: null,
    players: {
      [userId]: {
        id: userId,
        name,
        avatar: "🧪",
        hp: 100,
        score: 0,
        combo: 0,
        currentQIndex: 0,
        ready: true,
        lastActive: Date.now(),
      },
    },
  };
  await saveRoom(newRoom);
  return NextResponse.json({ ok: true, room: newRoom });
}

async function handleJoinRoom(
  roomCode: string,
  userId: string,
  name: string
): Promise<NextResponse> {
  const room = await loadRoom(roomCode);
  if (!room) {
    return NextResponse.json({ ok: false, error: "Mã phòng không tồn tại!" }, { status: 404 });
  }

  const playerKeys = Object.keys(room.players);
  if (playerKeys.length >= 2 && !room.players[userId]) {
    return NextResponse.json({ ok: false, error: "Phòng đã đủ 2 đấu thủ!" }, { status: 400 });
  }

  if (!room.players[userId]) {
    if (room.status !== "waiting") {
      return NextResponse.json(
        { ok: false, error: "Trận đấu đã bắt đầu hoặc đã kết thúc!" },
        { status: 400 }
      );
    }
    room.players[userId] = {
      id: userId,
      name,
      avatar: "⚡",
      hp: 100,
      score: 0,
      combo: 0,
      currentQIndex: 0,
      ready: true,
      lastActive: Date.now(),
    };
  } else {
    room.players[userId].lastActive = Date.now();
  }

  await saveRoom(room);
  return NextResponse.json({ ok: true, room });
}

async function handleStartRoom(roomCode: string, userId: string): Promise<NextResponse> {
  const room = await loadRoom(roomCode);
  if (!room) {
    return NextResponse.json({ ok: false, error: "Phòng không tồn tại" }, { status: 404 });
  }
  if (room.hostId !== userId) {
    return NextResponse.json(
      { ok: false, error: "Chỉ chủ phòng mới có thể bắt đầu trận đấu" },
      { status: 403 }
    );
  }

  room.seed = generateRoomSeed();
  room.winnerId = null;
  room.status = "in-battle";
  for (const p of Object.values(room.players)) {
    p.hp = 100;
    p.score = 0;
    p.combo = 0;
    p.currentQIndex = 0;
    p.ready = true;
    p.lastActive = Date.now();
  }

  await saveRoom(room);
  return NextResponse.json({ ok: true, room });
}

async function handleSyncOrAttack(
  roomCode: string,
  userId: string,
  body: RoomPostBody
): Promise<NextResponse> {
  const room = await loadRoom(roomCode);
  if (!room) {
    return NextResponse.json({ ok: false, error: "Phòng không tồn tại" }, { status: 404 });
  }

  const self = room.players[userId];
  if (!self) {
    return NextResponse.json({ ok: false, error: "Bạn không thuộc phòng đấu này" }, { status: 403 });
  }

  self.lastActive = Date.now();

  if (room.status === "in-battle") {
    const { selfDamage, damageDealt } = body;
    if (typeof selfDamage === "number" && Number.isFinite(selfDamage) && selfDamage > 0) {
      self.hp = Math.max(0, self.hp - Math.min(50, Math.floor(selfDamage)));
    }
    if (typeof damageDealt === "number" && Number.isFinite(damageDealt) && damageDealt > 0) {
      const opponent = Object.values(room.players).find((p) => p.id !== userId);
      if (opponent) {
        opponent.hp = Math.max(0, opponent.hp - Math.min(60, Math.floor(damageDealt)));
      }
    }

    applyProgressFields(self, body);

    const pList = Object.values(room.players);
    if (pList.length === 2 && pList.some((p) => p.hp <= 0)) {
      room.status = "finished";
      room.winnerId = resolveWinnerByStats(pList);
    }
  }

  await saveRoom(room);
  return NextResponse.json({ ok: true, room });
}

async function handleTimeout(
  roomCode: string,
  userId: string,
  body: RoomPostBody
): Promise<NextResponse> {
  const room = await loadRoom(roomCode);
  if (!room) {
    return NextResponse.json({ ok: false, error: "Phòng không tồn tại" }, { status: 404 });
  }

  const self = room.players[userId];
  if (!self) {
    return NextResponse.json({ ok: false, error: "Bạn không thuộc phòng đấu này" }, { status: 403 });
  }

  if (room.status === "in-battle") {
    applyProgressFields(self, body);
    self.lastActive = Date.now();
    room.status = "finished";
    room.winnerId = resolveWinnerByStats(Object.values(room.players));
  }

  await saveRoom(room);
  return NextResponse.json({ ok: true, room });
}

export async function GET(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["STUDENT", "TEACHER", "ADMIN"]);
  if (!auth.ok) return auth.response;

  try {
    const { searchParams } = new URL(req.url);
    const code = searchParams.get("code")?.toUpperCase().trim();

    if (!code) {
      return NextResponse.json({ ok: false, error: "Thiếu mã phòng" }, { status: 400 });
    }

    const room = await loadRoom(code);
    if (!room) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy phòng hoặc phòng đã kết thúc." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true, room });
  } catch (error) {
    void captureServerException(error, { route: "GET /api/student/chembattle/room" });
    return NextResponse.json({ ok: false, error: "Lỗi tải trạng thái phòng đấu" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["STUDENT", "TEACHER", "ADMIN"]);
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json()) as RoomPostBody;
    const action = body.action;
    const roomCode = (body.code || "").toUpperCase().trim();
    const userId = auth.user.id;
    const name = body.playerName || auth.user.email.split("@")[0];

    if (action === "create") return handleCreateRoom(userId, name);
    if (action === "join") return handleJoinRoom(roomCode, userId, name);
    if (action === "start") return handleStartRoom(roomCode, userId);
    if (action === "sync" || action === "attack") return handleSyncOrAttack(roomCode, userId, body);
    if (action === "timeout") return handleTimeout(roomCode, userId, body);

    return NextResponse.json({ ok: false, error: "Hành động không hợp lệ" }, { status: 400 });
  } catch (error) {
    void captureServerException(error, { route: "POST /api/student/chembattle/room" });
    return NextResponse.json({ ok: false, error: "Lỗi xử lý phòng đấu" }, { status: 500 });
  }
}
