import type {
  BattleAnswerFeedback,
  PublicBattleRoom,
} from "./battle-questions";

export type BattleRoomPayload = PublicBattleRoom;

export interface BattleRoomResponse {
  ok: boolean;
  room?: BattleRoomPayload;
  answerFeedback?: BattleAnswerFeedback;
  code?: string;
  remainingMs?: number;
  remainingSeconds?: number;
  error?: string;
}

const ROOM_ENDPOINT = "/api/student/chembattle/room";

export async function postBattleRoomAction(
  body: Record<string, unknown>,
  signal?: AbortSignal
): Promise<BattleRoomResponse> {
  const res = await fetch(ROOM_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  return (await res.json()) as BattleRoomResponse;
}

export async function fetchBattleRoomState(
  code: string,
  signal?: AbortSignal
): Promise<BattleRoomResponse> {
  const res = await fetch(`${ROOM_ENDPOINT}?code=${encodeURIComponent(code)}`, { signal });
  return (await res.json()) as BattleRoomResponse;
}
