import { NextRequest, NextResponse } from "next/server";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { captureServerException } from "@/lib/observability";
import { isRedisConfigured } from "@/lib/redis";
import {
  getMemoryCasStoreSize,
  redisCasUpdateJson,
  redisGetJson,
  redisSetJsonNx,
} from "@/lib/redis-cas";
import {
  BATTLE_DURATION_SECONDS,
  BATTLE_INITIAL_HP,
  BATTLE_TIMEOUT_GRACE_MS,
  evaluateBattleAnswer,
  getRoomEndsAt,
  resolveWinnerByStats,
  toPublicBattleRoom,
  type BattlePlayer,
  type BattleRoom,
} from "@/lib/chembattle";
import {
  generateRoomCodeCandidate,
  generateRoomSeed,
  MAX_ACTIVE_ROOMS,
  MAX_CAS_RETRIES,
  MAX_CODE_GENERATION_ATTEMPTS,
  ROOM_TTL_SECONDS,
} from "./_helpers";

export type { BattlePlayer, BattleRoom };

interface RoomPostBody {
  action?: string;
  code?: string;
  playerName?: string;
  questionIndex?: unknown;
  selectedOption?: unknown;
}

function redisKeyForRoom(code: string): string {
  return `chemverse:chembattle:room:${code}`;
}

async function loadRoom(code: string): Promise<BattleRoom | null> {
  const room = await redisGetJson<BattleRoom>(redisKeyForRoom(code));
  if (!room || !room.code || !room.players) {
    return null;
  }
  return room;
}

function cloneRoomForUpdate(room: BattleRoom): BattleRoom {
  const players: Record<string, BattlePlayer> = {};
  for (const [id, p] of Object.entries(room.players)) {
    players[id] = { ...p };
  }
  return { ...room, players };
}

async function handleCreateRoom(userId: string, name: string): Promise<NextResponse> {
  if (!isRedisConfigured() && getMemoryCasStoreSize() >= MAX_ACTIVE_ROOMS) {
    return NextResponse.json(
      { ok: false, error: "Hệ thống phòng đấu đang đầy. Vui lòng thử lại sau ít phút." },
      { status: 503 }
    );
  }

  for (let attempt = 0; attempt < MAX_CODE_GENERATION_ATTEMPTS; attempt++) {
    const code = generateRoomCodeCandidate();
    const now = Date.now();
    const newRoom: BattleRoom = {
      code,
      hostId: userId,
      seed: generateRoomSeed(),
      version: 1,
      status: "waiting",
      createdAt: now,
      startedAt: null,
      durationSeconds: BATTLE_DURATION_SECONDS,
      winnerId: null,
      players: {
        [userId]: {
          id: userId,
          name,
          avatar: "🧪",
          hp: BATTLE_INITIAL_HP,
          score: 0,
          combo: 0,
          currentQIndex: 0,
          ready: true,
          lastActive: now,
        },
      },
    };

    const created = await redisSetJsonNx(redisKeyForRoom(code), newRoom, ROOM_TTL_SECONDS);
    if (created) {
      return NextResponse.json({
        ok: true,
        room: toPublicBattleRoom(newRoom, userId, now),
      });
    }
  }

  return NextResponse.json(
    { ok: false, error: "Không thể khởi tạo mã phòng đấu lúc này. Vui lòng thử lại." },
    { status: 503 }
  );
}

async function handleJoinRoom(
  roomCode: string,
  userId: string,
  name: string
): Promise<NextResponse> {
  const key = redisKeyForRoom(roomCode);

  for (let attempt = 0; attempt < MAX_CAS_RETRIES; attempt++) {
    const room = await loadRoom(roomCode);
    if (!room) {
      return NextResponse.json({ ok: false, error: "Mã phòng không tồn tại!" }, { status: 404 });
    }

    const playerKeys = Object.keys(room.players);
    if (playerKeys.length >= 2 && !room.players[userId]) {
      return NextResponse.json({ ok: false, error: "Phòng đã đủ 2 đấu thủ!" }, { status: 400 });
    }

    const now = Date.now();
    const nextRoom = cloneRoomForUpdate(room);

    if (!nextRoom.players[userId]) {
      if (nextRoom.status !== "waiting") {
        return NextResponse.json(
          { ok: false, error: "Trận đấu đã bắt đầu hoặc đã kết thúc!" },
          { status: 400 }
        );
      }
      nextRoom.players[userId] = {
        id: userId,
        name,
        avatar: "⚡",
        hp: BATTLE_INITIAL_HP,
        score: 0,
        combo: 0,
        currentQIndex: 0,
        ready: true,
        lastActive: now,
      };
    } else {
      nextRoom.players[userId].lastActive = now;
    }

    nextRoom.version = room.version + 1;
    const saved = await redisCasUpdateJson(key, room.version, JSON.stringify(nextRoom), ROOM_TTL_SECONDS);
    if (saved) {
      return NextResponse.json({
        ok: true,
        room: toPublicBattleRoom(nextRoom, userId, now),
      });
    }
  }

  return NextResponse.json(
    { ok: false, code: "CONFLICT_RETRY_EXHAUSTED", error: "Phòng đang cập nhật đồng thời, vui lòng thử lại." },
    { status: 409 }
  );
}

async function handleStartRoom(roomCode: string, userId: string): Promise<NextResponse> {
  const key = redisKeyForRoom(roomCode);

  for (let attempt = 0; attempt < MAX_CAS_RETRIES; attempt++) {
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

    const now = Date.now();
    const nextRoom = cloneRoomForUpdate(room);
    nextRoom.seed = generateRoomSeed();
    nextRoom.startedAt = now;
    nextRoom.durationSeconds = BATTLE_DURATION_SECONDS;
    nextRoom.winnerId = null;
    nextRoom.status = "in-battle";
    nextRoom.version = room.version + 1;

    for (const p of Object.values(nextRoom.players)) {
      p.hp = BATTLE_INITIAL_HP;
      p.score = 0;
      p.combo = 0;
      p.currentQIndex = 0;
      p.ready = true;
      p.lastActive = now;
    }

    const saved = await redisCasUpdateJson(key, room.version, JSON.stringify(nextRoom), ROOM_TTL_SECONDS);
    if (saved) {
      return NextResponse.json({
        ok: true,
        room: toPublicBattleRoom(nextRoom, userId, now),
      });
    }
  }

  return NextResponse.json(
    { ok: false, code: "CONFLICT_RETRY_EXHAUSTED", error: "Không thể bắt đầu trận do xung đột cập nhật, vui lòng thử lại." },
    { status: 409 }
  );
}

async function handleAnswer(
  roomCode: string,
  userId: string,
  body: RoomPostBody
): Promise<NextResponse> {
  const { questionIndex, selectedOption } = body;
  if (
    typeof questionIndex !== "number" ||
    !Number.isInteger(questionIndex) ||
    questionIndex < 0 ||
    typeof selectedOption !== "number" ||
    !Number.isInteger(selectedOption) ||
    selectedOption < 0
  ) {
    return NextResponse.json(
      { ok: false, code: "INVALID_ANSWER_PAYLOAD", error: "Dữ liệu câu trả lời không hợp lệ." },
      { status: 400 }
    );
  }

  const key = redisKeyForRoom(roomCode);

  for (let attempt = 0; attempt < MAX_CAS_RETRIES; attempt++) {
    const room = await loadRoom(roomCode);
    if (!room) {
      return NextResponse.json({ ok: false, error: "Phòng không tồn tại" }, { status: 404 });
    }

    const now = Date.now();
    const evaluated = evaluateBattleAnswer(room, userId, questionIndex, selectedOption, now);
    if (!evaluated.ok) {
      if (evaluated.code === "MATCH_EXPIRED" && evaluated.room) {
        await redisCasUpdateJson(
          key,
          room.version,
          JSON.stringify(evaluated.room),
          ROOM_TTL_SECONDS
        );
        return NextResponse.json(
          {
            ok: false,
            code: evaluated.code,
            error: evaluated.error,
            room: toPublicBattleRoom(evaluated.room, userId, now),
          },
          { status: evaluated.status }
        );
      }

      return NextResponse.json(
        { ok: false, code: evaluated.code, error: evaluated.error },
        { status: evaluated.status }
      );
    }

    const saved = await redisCasUpdateJson(
      key,
      room.version,
      JSON.stringify(evaluated.room),
      ROOM_TTL_SECONDS
    );
    if (saved) {
      return NextResponse.json({
        ok: true,
        room: toPublicBattleRoom(evaluated.room, userId, now),
        answerFeedback: evaluated.answerFeedback,
      });
    }
  }

  return NextResponse.json(
    { ok: false, code: "CONFLICT_RETRY_EXHAUSTED", error: "Phòng đang có nhiều thao tác đồng thời, vui lòng thử lại." },
    { status: 409 }
  );
}

async function handleSync(roomCode: string, userId: string): Promise<NextResponse> {
  const key = redisKeyForRoom(roomCode);

  for (let attempt = 0; attempt < MAX_CAS_RETRIES; attempt++) {
    const room = await loadRoom(roomCode);
    if (!room) {
      return NextResponse.json({ ok: false, error: "Phòng không tồn tại" }, { status: 404 });
    }

    if (!room.players[userId]) {
      return NextResponse.json({ ok: false, error: "Bạn không thuộc phòng đấu này" }, { status: 403 });
    }

    const now = Date.now();
    const endsAt = getRoomEndsAt(room);

    if (room.status === "in-battle" && endsAt !== null && now >= endsAt) {
      const finishedRoom = cloneRoomForUpdate(room);
      finishedRoom.status = "finished";
      finishedRoom.winnerId = resolveWinnerByStats(Object.values(finishedRoom.players));
      finishedRoom.version = room.version + 1;

      const saved = await redisCasUpdateJson(
        key,
        room.version,
        JSON.stringify(finishedRoom),
        ROOM_TTL_SECONDS
      );
      if (saved) {
        return NextResponse.json({
          ok: true,
          room: toPublicBattleRoom(finishedRoom, userId, now),
        });
      }
      continue;
    }

    return NextResponse.json({
      ok: true,
      room: toPublicBattleRoom(room, userId, now),
    });
  }

  const latestRoom = await loadRoom(roomCode);
  if (!latestRoom || !latestRoom.players[userId]) {
    return NextResponse.json({ ok: false, error: "Phòng không tồn tại" }, { status: 404 });
  }
  return NextResponse.json({
    ok: true,
    room: toPublicBattleRoom(latestRoom, userId, Date.now()),
  });
}

async function handleTimeout(roomCode: string, userId: string): Promise<NextResponse> {
  const key = redisKeyForRoom(roomCode);

  for (let attempt = 0; attempt < MAX_CAS_RETRIES; attempt++) {
    const room = await loadRoom(roomCode);
    if (!room) {
      return NextResponse.json({ ok: false, error: "Phòng không tồn tại" }, { status: 404 });
    }

    if (!room.players[userId]) {
      return NextResponse.json({ ok: false, error: "Bạn không thuộc phòng đấu này" }, { status: 403 });
    }

    const now = Date.now();
    if (room.status === "finished") {
      return NextResponse.json({
        ok: true,
        room: toPublicBattleRoom(room, userId, now),
      });
    }

    if (room.status !== "in-battle") {
      return NextResponse.json(
        { ok: false, code: "MATCH_NOT_ACTIVE", error: "Trận đấu chưa bắt đầu." },
        { status: 409 }
      );
    }

    const endsAt = getRoomEndsAt(room);
    if (room.startedAt === null || endsAt === null || now < endsAt - BATTLE_TIMEOUT_GRACE_MS) {
      const remainingMs = endsAt !== null ? Math.max(0, endsAt - now) : room.durationSeconds * 1000;
      return NextResponse.json(
        {
          ok: false,
          code: "MATCH_NOT_EXPIRED",
          error: "Trận đấu chưa hết thời gian quy định.",
          remainingMs,
          remainingSeconds: Math.ceil(remainingMs / 1000),
        },
        { status: 409 }
      );
    }

    const finishedRoom = cloneRoomForUpdate(room);
    finishedRoom.status = "finished";
    finishedRoom.winnerId = resolveWinnerByStats(Object.values(finishedRoom.players));
    finishedRoom.version = room.version + 1;

    const saved = await redisCasUpdateJson(
      key,
      room.version,
      JSON.stringify(finishedRoom),
      ROOM_TTL_SECONDS
    );
    if (saved) {
      return NextResponse.json({
        ok: true,
        room: toPublicBattleRoom(finishedRoom, userId, now),
      });
    }
  }

  return NextResponse.json(
    { ok: false, code: "CONFLICT_RETRY_EXHAUSTED", error: "Không thể chốt hết giờ do xung đột cập nhật, vui lòng thử lại." },
    { status: 409 }
  );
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

    if (!room.players[auth.user.id]) {
      return NextResponse.json(
        { ok: false, error: "Bạn không thuộc phòng đấu này" },
        { status: 403 }
      );
    }

    return NextResponse.json({
      ok: true,
      room: toPublicBattleRoom(room, auth.user.id, Date.now()),
    });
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
    if (action === "answer") return handleAnswer(roomCode, userId, body);
    if (action === "sync") return handleSync(roomCode, userId);
    if (action === "timeout") return handleTimeout(roomCode, userId);

    return NextResponse.json({ ok: false, error: "Hành động không hợp lệ" }, { status: 400 });
  } catch (error) {
    void captureServerException(error, { route: "POST /api/student/chembattle/room" });
    return NextResponse.json({ ok: false, error: "Lỗi xử lý phòng đấu" }, { status: 500 });
  }
}
