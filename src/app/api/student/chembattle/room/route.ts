import { NextRequest, NextResponse } from "next/server";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { captureServerException } from "@/lib/observability";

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

// In-memory global rooms store
declare global {
  var __chembattle_rooms__: Map<string, BattleRoom> | undefined;
}

if (!global.__chembattle_rooms__) {
  global.__chembattle_rooms__ = new Map<string, BattleRoom>();
}

const rooms = global.__chembattle_rooms__;

function cleanOldRooms() {
  const now = Date.now();
  for (const [code, r] of rooms.entries()) {
    if (now - r.createdAt > 3600 * 1000) {
      rooms.delete(code);
    }
  }
}

function generateRoomSeed(): number {
  return Math.floor(1 + Math.random() * 2_000_000_000);
}

function resolveWinnerByStats(players: BattlePlayer[]): string | null {
  if (players.length < 2) return players[0]?.id ?? null;
  const [p1, p2] = players;

  if (p1.hp <= 0 && p2.hp > 0) return p2.id;
  if (p2.hp <= 0 && p1.hp > 0) return p1.id;

  if (p1.score !== p2.score) {
    return p1.score > p2.score ? p1.id : p2.id;
  }

  if (p1.hp !== p2.hp) {
    return p1.hp > p2.hp ? p1.id : p2.id;
  }

  return null;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code")?.toUpperCase().trim();

  if (!code) {
    return NextResponse.json({ ok: false, error: "Thiếu mã phòng" }, { status: 400 });
  }

  cleanOldRooms();
  const room = rooms.get(code);

  if (!room) {
    return NextResponse.json({ ok: false, error: "Không tìm thấy phòng hoặc phòng đã kết thúc." }, { status: 404 });
  }

  return NextResponse.json({ ok: true, room });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["STUDENT", "TEACHER", "ADMIN"]);
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const {
      action,
      code,
      playerName,
      score,
      combo,
      currentQIndex,
      ready,
      damageDealt,
      selfDamage,
    } = body;
    const userId = auth.user.id;
    const name = playerName || auth.user.email.split("@")[0];

    cleanOldRooms();

    // 1. CREATE ROOM
    if (action === "create") {
      let generatedCode = "CB" + Math.floor(1000 + Math.random() * 9000);
      while (rooms.has(generatedCode)) {
        generatedCode = "CB" + Math.floor(1000 + Math.random() * 9000);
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
      rooms.set(generatedCode, newRoom);
      return NextResponse.json({ ok: true, room: newRoom });
    }

    // 2. JOIN ROOM
    if (action === "join") {
      const roomCode = (code || "").toUpperCase().trim();
      const room = rooms.get(roomCode);
      if (!room) {
        return NextResponse.json({ ok: false, error: "Mã phòng không tồn tại!" }, { status: 404 });
      }

      const playerKeys = Object.keys(room.players);
      if (playerKeys.length >= 2 && !room.players[userId]) {
        return NextResponse.json({ ok: false, error: "Phòng đã đủ 2 đấu thủ!" }, { status: 400 });
      }

      if (!room.players[userId]) {
        if (room.status !== "waiting") {
          return NextResponse.json({ ok: false, error: "Trận đấu đã bắt đầu hoặc đã kết thúc!" }, { status: 400 });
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

      return NextResponse.json({ ok: true, room });
    }

    // 3. START / REMATCH (Host only)
    if (action === "start") {
      const roomCode = (code || "").toUpperCase().trim();
      const room = rooms.get(roomCode);
      if (!room) return NextResponse.json({ ok: false, error: "Phòng không tồn tại" }, { status: 404 });

      if (room.hostId !== userId) {
        return NextResponse.json({ ok: false, error: "Chỉ chủ phòng mới có thể bắt đầu trận đấu" }, { status: 403 });
      }

      // Reset stats cleanly on start or rematch and generate fresh match seed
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

      return NextResponse.json({ ok: true, room });
    }

    // 4. SYNC / ATTACK STATE (Live combat tick — server-authoritative HP)
    if (action === "sync" || action === "attack") {
      const roomCode = (code || "").toUpperCase().trim();
      const room = rooms.get(roomCode);
      if (!room) return NextResponse.json({ ok: false, error: "Phòng không tồn tại" }, { status: 404 });

      const self = room.players[userId];
      if (!self) {
        return NextResponse.json({ ok: false, error: "Bạn không thuộc phòng đấu này" }, { status: 403 });
      }

      self.lastActive = Date.now();

      if (room.status === "in-battle") {
        // Server-authoritative HP: NEVER trust client-supplied `hp` to heal or reset!
        // Only apply bounded selfDamage (wrong-answer penalty) or opponent damageDealt.
        if (typeof selfDamage === "number" && Number.isFinite(selfDamage) && selfDamage > 0) {
          const boundedSelf = Math.min(50, Math.floor(selfDamage));
          self.hp = Math.max(0, self.hp - boundedSelf);
        }

        if (typeof damageDealt === "number" && Number.isFinite(damageDealt) && damageDealt > 0) {
          const boundedDmg = Math.min(60, Math.floor(damageDealt));
          const opponent = Object.values(room.players).find((p) => p.id !== userId);
          if (opponent) {
            opponent.hp = Math.max(0, opponent.hp - boundedDmg);
          }
        }

        if (typeof score === "number" && Number.isFinite(score) && score >= self.score) {
          self.score = Math.min(100_000, Math.floor(score));
        }
        if (typeof combo === "number" && Number.isFinite(combo) && combo >= 0) {
          self.combo = Math.floor(combo);
        }
        if (typeof currentQIndex === "number" && Number.isFinite(currentQIndex) && currentQIndex >= self.currentQIndex) {
          self.currentQIndex = Math.floor(currentQIndex);
        }
        if (typeof ready === "boolean") {
          self.ready = ready;
        }

        const pList = Object.values(room.players);
        if (pList.length === 2) {
          const deadPlayer = pList.find((p) => p.hp <= 0);
          if (deadPlayer) {
            room.status = "finished";
            room.winnerId = resolveWinnerByStats(pList);
          }
        }
      }

      return NextResponse.json({ ok: true, room });
    }

    // 5. TIMEOUT (60s timer ended — resolve winner fairly by HP/score)
    if (action === "timeout") {
      const roomCode = (code || "").toUpperCase().trim();
      const room = rooms.get(roomCode);
      if (!room) return NextResponse.json({ ok: false, error: "Phòng không tồn tại" }, { status: 404 });

      const self = room.players[userId];
      if (!self) {
        return NextResponse.json({ ok: false, error: "Bạn không thuộc phòng đấu này" }, { status: 403 });
      }

      if (room.status === "in-battle") {
        if (typeof score === "number" && Number.isFinite(score) && score >= self.score) {
          self.score = Math.min(100_000, Math.floor(score));
        }
        if (typeof combo === "number" && Number.isFinite(combo) && combo >= 0) {
          self.combo = Math.floor(combo);
        }
        if (typeof currentQIndex === "number" && Number.isFinite(currentQIndex) && currentQIndex >= self.currentQIndex) {
          self.currentQIndex = Math.floor(currentQIndex);
        }
        self.lastActive = Date.now();

        const pList = Object.values(room.players);
        room.status = "finished";
        room.winnerId = resolveWinnerByStats(pList);
      }

      return NextResponse.json({ ok: true, room });
    }

    return NextResponse.json({ ok: false, error: "Hành động không hợp lệ" }, { status: 400 });
  } catch (error) {
    void captureServerException(error, { route: "POST /api/student/chembattle/room" });
    return NextResponse.json({ ok: false, error: "Lỗi xử lý phòng đấu" }, { status: 500 });
  }
}
