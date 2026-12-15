export const MAX_ACTIVE_ROOMS = 500;
export const ROOM_TTL_SECONDS = 3600;
export const MAX_CODE_GENERATION_ATTEMPTS = 20;

export function generateRoomCodeCandidate(): string {
  return "CB" + Math.floor(100000 + Math.random() * 900000);
}
