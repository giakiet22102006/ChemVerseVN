import { randomInt } from "node:crypto";

export const MAX_ACTIVE_ROOMS = 500;
export const ROOM_TTL_SECONDS = 3600;
export const MAX_CODE_GENERATION_ATTEMPTS = 20;
export const MAX_CAS_RETRIES = 5;

export function generateRoomCodeCandidate(): string {
  return "CB" + randomInt(100000, 1000000);
}

export function generateRoomSeed(): number {
  return randomInt(1, 2_000_000_000);
}
