import { NextResponse } from "next/server";
import {
  joinRoom,
  setScores,
  setTeamNames,
  startRound,
  startSession,
  submitAnswer,
} from "@/lib/room-actions";
import { projectRoom } from "@/lib/public-view";
import { getRoom, saveRoom } from "@/lib/store";
import type { Role } from "@/lib/types";

type PostBody =
  | {
      action: "join";
      playerId: string;
      nickname: string;
      role: Role;
    }
  | {
      action: "setTeamNames";
      playerId: string;
      teamAName: string;
      teamBName: string;
    }
  | { action: "startSession"; playerId: string }
  | {
      action: "startRound";
      playerId: string;
      question: string;
      timerSeconds: number;
    }
  | { action: "submitAnswer"; playerId: string; answerText: string }
  | { action: "setScores"; playerId: string; teamA: number; teamB: number };

export async function GET(
  req: Request,
  ctx: { params: Promise<{ code: string }> },
) {
  const { code } = await ctx.params;
  const upper = code.toUpperCase();
  const room = await getRoom(upper);
  if (!room) {
    return NextResponse.json({ error: "Room not found." }, { status: 404 });
  }
  const url = new URL(req.url);
  const playerId = url.searchParams.get("playerId");
  const publicRoom = projectRoom(room, playerId);
  return NextResponse.json({ room: publicRoom });
}

export async function POST(
  req: Request,
  ctx: { params: Promise<{ code: string }> },
) {
  const { code } = await ctx.params;
  const upper = code.toUpperCase();
  let body: PostBody;
  try {
    body = (await req.json()) as PostBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const room = await getRoom(upper);
  if (!room) {
    return NextResponse.json({ error: "Room not found." }, { status: 404 });
  }

  const r = room;
  let result:
    | ReturnType<typeof joinRoom>
    | ReturnType<typeof setTeamNames>
    | ReturnType<typeof startSession>
    | ReturnType<typeof startRound>
    | ReturnType<typeof submitAnswer>
    | ReturnType<typeof setScores>;

  switch (body.action) {
    case "join":
      result = joinRoom(r, body.playerId, body.nickname, body.role);
      break;
    case "setTeamNames":
      result = setTeamNames(r, body.playerId, body.teamAName, body.teamBName);
      break;
    case "startSession":
      result = startSession(r, body.playerId);
      break;
    case "startRound":
      result = startRound(
        r,
        body.playerId,
        body.question,
        body.timerSeconds,
      );
      break;
    case "submitAnswer":
      result = submitAnswer(
        r,
        body.playerId,
        typeof body.answerText === "string" ? body.answerText : "",
      );
      break;
    case "setScores":
      result = setScores(r, body.playerId, body.teamA, body.teamB);
      break;
    default:
      return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  }

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  await saveRoom(result.room);
  const playerId =
    body.action === "join" ||
    body.action === "setTeamNames" ||
    body.action === "startSession" ||
    body.action === "startRound" ||
    body.action === "submitAnswer" ||
    body.action === "setScores"
      ? body.playerId
      : null;
  const publicRoom = projectRoom(result.room, playerId);
  return NextResponse.json({ room: publicRoom });
}
