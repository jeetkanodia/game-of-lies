import { customAlphabet } from "nanoid";
import type { Participant, Room, Role } from "./types";

const roomCode = customAlphabet("23456789ABCDEFGHJKLMNPQRSTUVWXYZ", 6);

export function generateRoomCode(): string {
  return roomCode();
}

export function createEmptyRoom(code: string): Room {
  return {
    code,
    createdAt: Date.now(),
    phase: "lobby",
    teamAName: "Team A",
    teamBName: "Team B",
    participants: {},
    moderatorId: null,
    round: null,
    scores: { teamA: 0, teamB: 0 },
  };
}

type ActionResult = { ok: true; room: Room } | { ok: false; error: string };

export function joinRoom(
  room: Room,
  playerId: string,
  nickname: string,
  role: Role,
): ActionResult {
  const trimmed = nickname.trim().slice(0, 32);
  if (!trimmed) return { ok: false, error: "Enter a nickname." };

  if (role === "moderator") {
    if (room.moderatorId && room.moderatorId !== playerId) {
      return { ok: false, error: "Moderator seat is already taken." };
    }
  } else if (room.moderatorId === playerId) {
    room.moderatorId = null;
  }

  room.participants[playerId] = {
    id: playerId,
    nickname: trimmed,
    role,
  };

  if (role === "moderator") room.moderatorId = playerId;

  return { ok: true, room };
}

export function setTeamNames(
  room: Room,
  playerId: string,
  teamAName: string,
  teamBName: string,
): ActionResult {
  if (room.moderatorId !== playerId) {
    return { ok: false, error: "Only the moderator can set team names." };
  }
  room.teamAName = teamAName.trim().slice(0, 40) || "Team A";
  room.teamBName = teamBName.trim().slice(0, 40) || "Team B";
  return { ok: true, room };
}

export function startSession(room: Room, playerId: string): ActionResult {
  if (room.moderatorId !== playerId) {
    return { ok: false, error: "Only the moderator can start the game." };
  }
  if (!room.moderatorId) return { ok: false, error: "Assign a moderator first." };
  room.phase = "playing";
  return { ok: true, room };
}

export function startRound(
  room: Room,
  playerId: string,
  question: string,
  timerSeconds: number,
): ActionResult {
  if (room.phase !== "playing") {
    return { ok: false, error: "Start the session from the lobby first." };
  }
  if (room.moderatorId !== playerId) {
    return { ok: false, error: "Only the moderator can start a round." };
  }
  const q = question.trim().slice(0, 500);
  if (!q) return { ok: false, error: "Enter a question." };
  const sec = Math.min(3600, Math.max(5, Math.floor(timerSeconds)));
  const timerEndsAt = Date.now() + sec * 1000;
  room.round = {
    question: q,
    timerSeconds: sec,
    timerEndsAt,
    teamAAnswer: null,
    teamBAnswer: null,
  };
  return { ok: true, room };
}

function hasAnswer(answer: string | null | undefined): boolean {
  return (answer?.trim() ?? "").length > 0;
}

export function submitAnswer(
  room: Room,
  playerId: string,
  answerText: string,
): ActionResult {
  const p: Participant | undefined = room.participants[playerId];
  if (!p) return { ok: false, error: "Join the room first." };
  if (p.role !== "team_a" && p.role !== "team_b") {
    return { ok: false, error: "Only team players can submit an answer." };
  }
  if (!room.round) return { ok: false, error: "No active round." };

  const r = room.round;
  const locked = hasAnswer(r.teamAAnswer) && hasAnswer(r.teamBAnswer);
  if (locked) {
    return { ok: false, error: "This round is locked — both teams submitted." };
  }

  const text = answerText.trim();
  if (!text) return { ok: false, error: "Write your answer." };
  if (text.length > 2000) return { ok: false, error: "Answer is too long (max 2000 characters)." };

  if (p.role === "team_a") r.teamAAnswer = text;
  else r.teamBAnswer = text;

  return { ok: true, room };
}

export function setScores(
  room: Room,
  playerId: string,
  teamA: number,
  teamB: number,
): ActionResult {
  if (room.moderatorId !== playerId) {
    return { ok: false, error: "Only the moderator can adjust scores." };
  }
  room.scores = {
    teamA: Math.max(-999, Math.min(9999, Math.round(teamA))),
    teamB: Math.max(-999, Math.min(9999, Math.round(teamB))),
  };
  return { ok: true, room };
}
