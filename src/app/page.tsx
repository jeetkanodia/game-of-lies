"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function Home() {
  const router = useRouter();
  const [joinCode, setJoinCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function createGame() {
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/room", { method: "POST" });
      const data = (await res.json()) as { code?: string; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Could not create room.");
      router.push(`/game/${data.code}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  function joinGame(e: React.FormEvent) {
    e.preventDefault();
    const c = joinCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (c.length < 4) {
      setError("Enter a valid room code.");
      return;
    }
    router.push(`/game/${c}`);
  }

  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col justify-center gap-10 px-4 py-16">
      <div className="text-center">
        <h1 className="text-3xl font-bold tracking-tight text-zinc-50 sm:text-4xl">
          Game of Lies
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-zinc-500">
          Two teams, one moderator. Type answers each round — the moderator tracks
          the score.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-900/50 bg-red-950/40 px-4 py-3 text-center text-sm text-red-200">
          {error}
        </div>
      )}

      <div className="flex flex-col gap-4">
        <button
          type="button"
          disabled={busy}
          onClick={() => void createGame()}
          className="rounded-2xl bg-amber-500 py-4 text-lg font-semibold text-zinc-950 transition hover:bg-amber-400 disabled:opacity-50"
        >
          {busy ? "Creating…" : "Create a game"}
        </button>
        <p className="text-center text-xs text-zinc-600">
          You’ll get a room code to share with friends.
        </p>
      </div>

      <form
        onSubmit={joinGame}
        className="flex flex-col gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5"
      >
        <h2 className="text-sm font-medium text-zinc-300">Join a game</h2>
        <div className="flex gap-2">
          <input
            className="min-w-0 flex-1 rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 font-mono text-lg tracking-widest text-zinc-100 outline-none focus:ring-2 focus:ring-amber-500/40"
            placeholder="CODE"
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
            maxLength={8}
            autoComplete="off"
          />
          <button
            type="submit"
            className="rounded-xl bg-zinc-100 px-5 py-3 font-semibold text-zinc-900 hover:bg-white"
          >
            Join
          </button>
        </div>
      </form>

      <footer className="text-center text-xs text-zinc-600">
        <Link href="/" className="hover:text-zinc-400">
          Game of Lies
        </Link>
        {" · "}
        Play in one session — no accounts.
      </footer>
    </div>
  );
}
