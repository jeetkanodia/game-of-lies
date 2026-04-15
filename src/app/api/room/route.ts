import { NextResponse } from "next/server";
import { createEmptyRoom, generateRoomCode } from "@/lib/room-actions";
import { getRoom, saveRoom } from "@/lib/store";

export async function POST() {
  let code = generateRoomCode();
  for (let i = 0; i < 5; i++) {
    const existing = await getRoom(code);
    if (!existing) break;
    code = generateRoomCode();
  }
  const room = createEmptyRoom(code);
  await saveRoom(room);
  return NextResponse.json({ code });
}
