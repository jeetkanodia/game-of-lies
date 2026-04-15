"use client";

import type { PublicRoom, Role } from "@/lib/types";
import {
  getStoredPlayerId,
  newPlayerId,
  setStoredPlayerId,
} from "@/lib/player-storage";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

type Props = { roomCode: string };

export function GameRoom({ roomCode }: Props) {
  const code = roomCode.toUpperCase();
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [room, setRoom] = useState<PublicRoom | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [joinNickname, setJoinNickname] = useState("");
  const [joinRole, setJoinRole] = useState<Role>("team_a");
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    setPlayerId(getStoredPlayerId(code));
  }, [code]);

  const fetchRoom = useCallback(
    async (pid: string | null) => {
      const q = pid ? `?playerId=${encodeURIComponent(pid)}` : "";
      const res = await fetch(`/api/room/${code}${q}`);
      if (res.status === 404) {
        setRoom(null);
        setLoading(false);
        return;
      }
      const data = (await res.json()) as { room?: PublicRoom; error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not load room.");
        setLoading(false);
        return;
      }
      setRoom(data.room!);
      setError(null);
      setLoading(false);
    },
    [code],
  );

  useEffect(() => {
    void fetchRoom(playerId);
  }, [fetchRoom, playerId]);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!playerId) return;
    const id = setInterval(() => void fetchRoom(playerId), 1500);
    return () => clearInterval(id);
  }, [fetchRoom, playerId]);

  useEffect(() => {
    if (playerId) return;
    const id = setInterval(() => void fetchRoom(null), 3000);
    return () => clearInterval(id);
  }, [fetchRoom, playerId]);

  const me = playerId && room ? room.participants[playerId] : undefined;

  const moderatorTaken = useMemo(() => {
    if (!room) return false;
    return Object.values(room.participants).some(
      (p) => p.role === "moderator" && p.id !== playerId,
    );
  }, [room, playerId]);

  async function postAction(body: Record<string, unknown>) {
    setError(null);
    const pid = playerId ?? newPlayerId();
    const res = await fetch(`/api/room/${code}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...body, playerId: pid }),
    });
    const data = (await res.json()) as { room?: PublicRoom; error?: string };
    if (!res.ok) {
      setError(data.error ?? "Request failed.");
      return;
    }
    setStoredPlayerId(code, pid);
    setPlayerId(pid);
    setRoom(data.room!);
  }

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    const id = newPlayerId();
    setError(null);
    const res = await fetch(`/api/room/${code}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "join",
        playerId: id,
        nickname: joinNickname,
        role: joinRole,
      }),
    });
    const data = (await res.json()) as { room?: PublicRoom; error?: string };
    if (!res.ok) {
      setError(data.error ?? "Could not join.");
      return;
    }
    setStoredPlayerId(code, id);
    setPlayerId(id);
    setRoom(data.room!);
  }

  function copyCode() {
    void navigator.clipboard.writeText(
      `${typeof window !== "undefined" ? window.location.origin : ""}/game/${code}`,
    );
  }

  if (loading && !room) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-zinc-400">
        Loading…
      </div>
    );
  }

  if (!room) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="text-lg text-zinc-300">This room does not exist or expired.</p>
        <Link
          href="/"
          className="mt-6 inline-block rounded-xl bg-amber-500/90 px-5 py-2.5 font-medium text-zinc-950"
        >
          Back home
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-6 px-4 py-8 pb-16">
      <header className="flex flex-col gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
              Room code
            </p>
            <p className="font-mono text-2xl font-semibold tracking-widest text-amber-400">
              {code}
            </p>
          </div>
          <button
            type="button"
            onClick={copyCode}
            className="shrink-0 rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-sm text-zinc-200 hover:bg-zinc-700"
          >
            Copy link
          </button>
        </div>
        <div className="flex justify-between gap-4 text-sm">
          <div>
            <span className="text-zinc-500">{room.teamAName}</span>
            <span className="ml-2 text-xl font-semibold text-zinc-100">
              {room.scores.teamA}
            </span>
          </div>
          <div className="text-right">
            <span className="text-zinc-500">{room.teamBName}</span>
            <span className="ml-2 text-xl font-semibold text-zinc-100">
              {room.scores.teamB}
            </span>
          </div>
        </div>
      </header>

      {error && (
        <div className="rounded-xl border border-red-900/50 bg-red-950/40 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      )}

      {!playerId || !me ? (
        <JoinForm
          joinNickname={joinNickname}
          setJoinNickname={setJoinNickname}
          joinRole={joinRole}
          setJoinRole={setJoinRole}
          moderatorTaken={moderatorTaken}
          onSubmit={handleJoin}
        />
      ) : (
        <>
          <p className="text-center text-sm text-zinc-400">
            You are <span className="font-medium text-zinc-200">{me.nickname}</span>
            {me.role === "moderator" && " · Moderator"}
            {me.role === "team_a" && ` · ${room.teamAName}`}
            {me.role === "team_b" && ` · ${room.teamBName}`}
          </p>

          {room.phase === "lobby" && (
            <Lobby
              room={room}
              isModerator={me.role === "moderator"}
              onSetTeamNames={(teamAName, teamBName) =>
                void postAction({
                  action: "setTeamNames",
                  teamAName,
                  teamBName,
                })
              }
              onStartSession={() => void postAction({ action: "startSession" })}
            />
          )}

          {room.phase === "playing" && me.role === "moderator" && (
            <ModeratorPanel
              room={room}
              now={now}
              onStartRound={(question, timerSeconds) =>
                void postAction({
                  action: "startRound",
                  question,
                  timerSeconds,
                })
              }
              onSetScores={(teamA, teamB) =>
                void postAction({ action: "setScores", teamA, teamB })
              }
            />
          )}

          {room.phase === "playing" &&
            (me.role === "team_a" || me.role === "team_b") && (
              <TeamPanel
                room={room}
                team={me.role}
                now={now}
                onSubmitAnswer={(answerText) =>
                  void postAction({
                    action: "submitAnswer",
                    answerText,
                  })
                }
              />
            )}

          {room.phase === "playing" && me.role === "moderator" && !room.round && (
            <p className="text-center text-sm text-zinc-500">
              Start a round with a question and timer. Teams type an answer;
              they won&apos;t see the other team until both have submitted.
            </p>
          )}

          <ParticipantList room={room} />
        </>
      )}
    </div>
  );
}

function JoinForm({
  joinNickname,
  setJoinNickname,
  joinRole,
  setJoinRole,
  moderatorTaken,
  onSubmit,
}: {
  joinNickname: string;
  setJoinNickname: (s: string) => void;
  joinRole: Role;
  setJoinRole: (r: Role) => void;
  moderatorTaken: boolean;
  onSubmit: (e: React.FormEvent) => void;
}) {
  return (
    <form
      onSubmit={onSubmit}
      className="flex flex-col gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5"
    >
      <h2 className="text-lg font-semibold text-zinc-100">Join this room</h2>
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-zinc-400">Nickname</span>
        <input
          className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-zinc-100 outline-none ring-amber-500/0 transition focus:ring-2 focus:ring-amber-500/40"
          value={joinNickname}
          onChange={(e) => setJoinNickname(e.target.value)}
          placeholder="Your name"
          maxLength={32}
          required
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-zinc-400">Role</span>
        <select
          className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-zinc-100 outline-none focus:ring-2 focus:ring-amber-500/40"
          value={joinRole}
          onChange={(e) => setJoinRole(e.target.value as Role)}
        >
          <option value="team_a">Team A</option>
          <option value="team_b">Team B</option>
          <option value="moderator" disabled={moderatorTaken}>
            Moderator {moderatorTaken ? "(taken)" : ""}
          </option>
        </select>
      </label>
      <button
        type="submit"
        className="rounded-xl bg-amber-500 py-3 font-semibold text-zinc-950 hover:bg-amber-400"
      >
        Join
      </button>
    </form>
  );
}

function Lobby({
  room,
  isModerator,
  onSetTeamNames,
  onStartSession,
}: {
  room: PublicRoom;
  isModerator: boolean;
  onSetTeamNames: (a: string, b: string) => void;
  onStartSession: () => void;
}) {
  const [a, setA] = useState(room.teamAName);
  const [b, setB] = useState(room.teamBName);

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5">
      <h2 className="text-lg font-semibold text-zinc-100">Lobby</h2>
      <p className="text-sm text-zinc-500">
        Share the room code or copy link. When everyone has picked a role, the
        moderator starts the game.
      </p>
      {isModerator && (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-zinc-400">Team A name</span>
              <input
                className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-zinc-100"
                value={a}
                onChange={(e) => setA(e.target.value)}
                maxLength={40}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-zinc-400">Team B name</span>
              <input
                className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-zinc-100"
                value={b}
                onChange={(e) => setB(e.target.value)}
                maxLength={40}
              />
            </label>
          </div>
          <button
            type="button"
            className="rounded-lg border border-zinc-600 py-2 text-sm text-zinc-200 hover:bg-zinc-800"
            onClick={() => onSetTeamNames(a, b)}
          >
            Save team names
          </button>
          <button
            type="button"
            className="rounded-xl bg-emerald-600 py-3 font-semibold text-white hover:bg-emerald-500"
            onClick={onStartSession}
          >
            Start game
          </button>
        </>
      )}
      {!isModerator && (
        <p className="text-sm text-zinc-500">Waiting for moderator to start…</p>
      )}
    </div>
  );
}

function ModeratorScoreInputs({
  teamAName,
  teamBName,
  teamA,
  teamB,
  onApply,
}: {
  teamAName: string;
  teamBName: string;
  teamA: number;
  teamB: number;
  onApply: (a: number, b: number) => void;
}) {
  const [sa, setSa] = useState(teamA);
  const [sb, setSb] = useState(teamB);
  return (
    <div className="flex flex-wrap items-end gap-3 border-t border-zinc-800 pt-4">
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-zinc-400">{teamAName}</span>
        <input
          type="number"
          className="w-24 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-zinc-100"
          value={sa}
          onChange={(e) => setSa(Number(e.target.value))}
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-zinc-400">{teamBName}</span>
        <input
          type="number"
          className="w-24 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-zinc-100"
          value={sb}
          onChange={(e) => setSb(Number(e.target.value))}
        />
      </label>
      <button
        type="button"
        className="rounded-lg bg-zinc-800 px-4 py-2 text-sm text-zinc-100 hover:bg-zinc-700"
        onClick={() => onApply(sa, sb)}
      >
        Update scores
      </button>
    </div>
  );
}

function ModeratorPanel({
  room,
  now,
  onStartRound,
  onSetScores,
}: {
  room: PublicRoom;
  now: number;
  onStartRound: (q: string, sec: number) => void;
  onSetScores: (a: number, b: number) => void;
}) {
  const [q, setQ] = useState("");
  const [sec, setSec] = useState(60);

  const round = room.round;

  const modSecondsLeft =
    round?.timerEndsAt != null
      ? Math.max(0, Math.ceil((round.timerEndsAt - now) / 1000))
      : null;

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-amber-900/40 bg-amber-950/20 p-5">
      <h2 className="text-lg font-semibold text-amber-200">Moderator</h2>
      <p className="text-xs text-zinc-500">
        You always see both teams&apos; answers. Adjust scores using your house
        rules (e.g. correct, wrong, steal).
      </p>

      <ModeratorScoreInputs
        key={`${room.scores.teamA}-${room.scores.teamB}`}
        teamAName={room.teamAName}
        teamBName={room.teamBName}
        teamA={room.scores.teamA}
        teamB={room.scores.teamB}
        onApply={onSetScores}
      />

      {round && (
        <div className="rounded-xl border border-zinc-800 bg-zinc-950/50 p-4 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-medium text-zinc-200">{round.question}</p>
            {modSecondsLeft !== null && (
              <span className="rounded-full bg-zinc-800 px-3 py-1 font-mono text-xs text-amber-300">
                {modSecondsLeft}s left
              </span>
            )}
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-zinc-800/80 p-2">
              <span className="text-zinc-500">{room.teamAName}</span>
              <p className="mt-2 whitespace-pre-wrap text-zinc-200">
                {round.teamAAnswer ?? "—"}
              </p>
            </div>
            <div className="rounded-lg border border-zinc-800/80 p-2">
              <span className="text-zinc-500">{room.teamBName}</span>
              <p className="mt-2 whitespace-pre-wrap text-zinc-200">
                {round.teamBAnswer ?? "—"}
              </p>
            </div>
          </div>
          {round.revealed && (
            <p className="mt-2 text-emerald-400/90">Both teams submitted — revealed to all.</p>
          )}
        </div>
      )}

      <div className="border-t border-zinc-800 pt-4">
        <h3 className="mb-2 text-sm font-medium text-zinc-300">New round</h3>
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-zinc-400">Question</span>
          <textarea
            className="min-h-[88px] rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-zinc-100"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Ask the question…"
            maxLength={500}
          />
        </label>
        <label className="mt-3 flex flex-col gap-1 text-sm">
          <span className="text-zinc-400">Timer (seconds)</span>
          <input
            type="number"
            min={5}
            max={3600}
            className="max-w-[120px] rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-zinc-100"
            value={sec}
            onChange={(e) => setSec(Number(e.target.value))}
          />
        </label>
        <button
          type="button"
          className="mt-4 w-full rounded-xl bg-amber-500 py-3 font-semibold text-zinc-950 hover:bg-amber-400"
          onClick={() => onStartRound(q, sec)}
        >
          Start round
        </button>
      </div>
    </div>
  );
}

function TeamPanel({
  room,
  team,
  now,
  onSubmitAnswer,
}: {
  room: PublicRoom;
  team: "team_a" | "team_b";
  now: number;
  onSubmitAnswer: (answerText: string) => void;
}) {
  const round = room.round;
  const secondsLeft =
    round && round.timerEndsAt !== null
      ? Math.max(0, Math.ceil((round.timerEndsAt - now) / 1000))
      : null;

  if (!round) {
    return (
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 text-center text-zinc-500">
        Waiting for the moderator to start a round…
      </div>
    );
  }

  const myAnswer = team === "team_a" ? round.teamAAnswer : round.teamBAnswer;
  const otherAnswer = team === "team_a" ? round.teamBAnswer : round.teamAAnswer;
  const revealed = round.revealed;
  const locked = revealed;

  return (
    <TeamRoundForm
      key={round.question}
      question={round.question}
      secondsLeft={secondsLeft}
      myAnswer={myAnswer}
      otherAnswer={otherAnswer}
      locked={locked}
      onSubmitAnswer={onSubmitAnswer}
    />
  );
}

function TeamRoundForm({
  question,
  secondsLeft,
  myAnswer,
  otherAnswer,
  locked,
  onSubmitAnswer,
}: {
  question: string;
  secondsLeft: number | null;
  myAnswer: string | null;
  otherAnswer: string | null;
  locked: boolean;
  onSubmitAnswer: (answerText: string) => void;
}) {
  const [text, setText] = useState(() => myAnswer ?? "");

  function submit() {
    const t = text.trim();
    if (!t) return;
    onSubmitAnswer(t);
  }

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5">
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-lg font-semibold text-zinc-100">Your team</h2>
        {secondsLeft !== null && (
          <span className="rounded-full bg-zinc-800 px-3 py-1 font-mono text-sm text-amber-300">
            {secondsLeft}s
          </span>
        )}
      </div>
      <p className="text-sm leading-relaxed text-zinc-300">{question}</p>

      {locked ? (
        <div className="space-y-4 rounded-xl border border-zinc-700 bg-zinc-950/60 p-4 text-sm">
          <div>
            <p className="text-zinc-400">Your team</p>
            <p className="mt-2 whitespace-pre-wrap text-zinc-100">
              {myAnswer ?? "—"}
            </p>
          </div>
          <div>
            <p className="text-zinc-400">Opponent</p>
            <p className="mt-2 whitespace-pre-wrap text-zinc-100">
              {otherAnswer ?? "—"}
            </p>
          </div>
        </div>
      ) : (
        <>
          <p className="text-xs text-zinc-500">
            The other team won&apos;t see your answer until both teams submit.
            You can update your answer until then.
          </p>
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-zinc-400">Your answer</span>
            <textarea
              className="min-h-[100px] rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-zinc-100 outline-none focus:ring-2 focus:ring-amber-500/40"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type your team's answer…"
              maxLength={2000}
              disabled={locked}
            />
            <span className="text-right text-xs text-zinc-600">
              {text.length}/2000
            </span>
          </label>
          <button
            type="button"
            disabled={locked || !text.trim()}
            onClick={submit}
            className="rounded-xl bg-amber-500 py-3 font-semibold text-zinc-950 hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Submit answer
          </button>
        </>
      )}
    </div>
  );
}

function ParticipantList({ room }: { room: PublicRoom }) {
  const list = Object.values(room.participants);
  if (list.length === 0) return null;
  return (
    <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/20 p-4">
      <h3 className="mb-2 text-xs font-medium uppercase tracking-wider text-zinc-500">
        Players ({list.length})
      </h3>
      <ul className="flex flex-col gap-1 text-sm text-zinc-400">
        {list.map((p) => (
          <li key={p.id}>
            <span className="text-zinc-200">{p.nickname}</span>
            <span className="text-zinc-600"> · </span>
            {p.role === "moderator" && "Moderator"}
            {p.role === "team_a" && room.teamAName}
            {p.role === "team_b" && room.teamBName}
          </li>
        ))}
      </ul>
    </div>
  );
}
