export type Role = "moderator" | "team_a" | "team_b";

export type Participant = {
  id: string;
  nickname: string;
  role: Role;
};

export type RoundState = {
  question: string;
  timerSeconds: number;
  timerEndsAt: number | null;
  teamAAnswer: string | null;
  teamBAnswer: string | null;
};

export type Room = {
  code: string;
  createdAt: number;
  phase: "lobby" | "playing";
  teamAName: string;
  teamBName: string;
  participants: Record<string, Participant>;
  moderatorId: string | null;
  round: RoundState | null;
  scores: { teamA: number; teamB: number };
};

export type PublicRound = RoundState & { revealed: boolean };

export type PublicRoom = Omit<Room, "round"> & {
  round: PublicRound | null;
};
