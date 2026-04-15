import type { PublicRoom, Room } from "./types";

function hasAnswer(answer: string | null | undefined): boolean {
  return (answer?.trim() ?? "").length > 0;
}

/**
 * Hides the opponent's answer until both teams have submitted text.
 * Moderator always sees both.
 */
export function projectRoom(room: Room, viewerId: string | null): PublicRoom {
  const viewer = viewerId ? room.participants[viewerId] : undefined;
  const isMod = viewer?.role === "moderator";
  const base: PublicRoom = { ...room, round: null };

  if (!room.round) return base;

  const round = room.round;
  const teamAAnswer = round.teamAAnswer ?? null;
  const teamBAnswer = round.teamBAnswer ?? null;

  const revealed = hasAnswer(teamAAnswer) && hasAnswer(teamBAnswer);

  let outA = teamAAnswer;
  let outB = teamBAnswer;

  if (!revealed && !isMod) {
    if (viewer?.role === "team_a") outB = null;
    else if (viewer?.role === "team_b") outA = null;
    else {
      outA = null;
      outB = null;
    }
  }

  return {
    ...room,
    round: {
      ...round,
      teamAAnswer: outA,
      teamBAnswer: outB,
      revealed,
    },
  };
}
