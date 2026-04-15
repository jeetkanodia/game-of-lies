const PREFIX = "gol:player:";

export function getStoredPlayerId(roomCode: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(PREFIX + roomCode.toUpperCase());
  } catch {
    return null;
  }
}

export function setStoredPlayerId(roomCode: string, playerId: string) {
  try {
    localStorage.setItem(PREFIX + roomCode.toUpperCase(), playerId);
  } catch {
    /* ignore */
  }
}

export function newPlayerId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `p_${Math.random().toString(36).slice(2)}_${Date.now()}`;
}
