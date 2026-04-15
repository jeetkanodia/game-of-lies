import { Redis } from "@upstash/redis";
import type { Room } from "./types";

const memory = new Map<string, Room>();
const TTL_SECONDS = 60 * 60 * 24; // 24h

function createRedisClient(): Redis | null {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  return new Redis({ url, token });
}

const redis = createRedisClient();

export function hasPersistentStore(): boolean {
  return redis !== null;
}

function key(code: string) {
  return `gol:room:${code}`;
}

export async function getRoom(code: string): Promise<Room | null> {
  if (redis) {
    const raw = await redis.get<string>(key(code));
    if (!raw) return null;
    if (typeof raw === "string") return JSON.parse(raw) as Room;
    return raw as unknown as Room;
  }
  return memory.get(code) ?? null;
}

export async function saveRoom(room: Room): Promise<void> {
  if (redis) {
    await redis.set(key(room.code), JSON.stringify(room), { ex: TTL_SECONDS });
    return;
  }
  memory.set(room.code, room);
}

export async function deleteRoom(code: string): Promise<void> {
  if (redis) await redis.del(key(code));
  else memory.delete(code);
}
