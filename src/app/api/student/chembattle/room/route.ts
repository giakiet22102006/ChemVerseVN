import { NextRequest, NextResponse } from "next/server";
import { requireAuthenticatedApi } from "@/lib/session-guard";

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
  status: "waiting" | "in-battle" | "finished";
  createdAt: number;
  players: Record<string, BattlePlayer>;
  winnerId: string | null;
}

// In-memory global rooms store
declare global {
  // eslint-disable-next-line no-var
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
    const { action, code, playerName, hp, score, combo, currentQIndex, ready } = body;
    const userId = auth.user.id;
    const name = playerName || auth.user.email.split("@")[0];

    cleanOldRooms();

    // 1. CREATE ROOM
    if (action === "create") {
      const generatedCode = "CB" + Math.floor(1000 + Math.random() * 9000);
      const newRoom: BattleRoom = {
        code: generatedCode,
        hostId: userId,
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

      return NextResponse.json({ ok: true, room });
    }

    // 3. START MATCH (Host only)
    if (action === "start") {
      const roomCode = (code || "").toUpperCase().trim();
      const room = rooms.get(roomCode);
      if (!room) return NextResponse.json({ ok: false, error: "Phòng không tồn tại" }, { status: 404 });

      if (room.hostId !== userId) {
        return NextResponse.json({ ok: false, error: "Chỉ chủ phòng mới có thể bắt đầu trận đấu" }, { status: 403 });
      }

      room.status = "in-battle";
      return NextResponse.json({ ok: true, room });
    }

    // 4. SYNC STATE (Live combat tick)
    if (action === "sync") {
      const roomCode = (code || "").toUpperCase().trim();
      const room = rooms.get(roomCode);
      if (!room) return NextResponse.json({ ok: false, error: "Phòng không tồn tại" }, { status: 404 });

      if (room.players[userId]) {
        if (typeof hp === "number") room.players[userId].hp = hp;
        if (typeof score === "number") room.players[userId].score = score;
        if (typeof combo === "number") room.players[userId].combo = combo;
        if (typeof currentQIndex === "number") room.players[userId].currentQIndex = currentQIndex;
        if (typeof ready === "boolean") room.players[userId].ready = ready;
        room.players[userId].lastActive = Date.now();
      }

      // Check if match ended
      const pList = Object.values(room.players);
      if (pList.length === 2 && room.status === "in-battle") {
        const deadPlayer = pList.find((p) => p.hp <= 0);
        if (deadPlayer) {
          room.status = "finished";
          const winner = pList.find((p) => p.id !== deadPlayer.id);
          room.winnerId = winner ? winner.id : null;
        }
      }

      return NextResponse.json({ ok: true, room });
    }

    return NextResponse.json({ ok: false, error: "Hành động không hợp lệ" }, { status: 400 });
  } catch (error) {
    console.error("ChemBattle Room API error:", error);
    return NextResponse.json({ ok: false, error: "Lỗi xử lý phòng đấu" }, { status: 500 });
  }
}
