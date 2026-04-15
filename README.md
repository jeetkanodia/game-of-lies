# Game of Lies

A web app for a hosted party game: **one moderator** and **two teams**. Each round, teams pick **Correct**, **Wrong**, or **Steal**. Opponents don’t see each other’s choice until **both** have submitted. The **moderator** sets questions, timer length, and **points** (your house rules).

## Quick start (local)

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

- **Create a game** → share the room code or **Copy link**.
- Friends **Join** with the code, pick **nickname** and **role** (one **Moderator**, rest on **Team A** or **Team B**).
- Moderator sets **team names**, then **Start game**.
- Each **round**: moderator enters the **question** and **timer (seconds)**, then **Start round**. Teams **type an answer** and **Submit answer**. When both teams have submitted, everyone sees both answers. Moderator **updates scores** as you like.

### Multiplayer on your Wi‑Fi / phones

The dev server keeps state **in memory** on your machine. For **several devices** to share one game, use **Redis** (free tier is enough):

1. Create a database at [Upstash](https://upstash.com) → copy **REST URL** and **REST TOKEN**.
2. Create `.env.local`:

   ```bash
   cp .env.example .env.local
   ```

   Fill in `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`.

3. Run `npm run dev` again. Deploy the same vars to Vercel (see below).

## Deploy on Vercel

1. Push this repo to GitHub and import the project in [Vercel](https://vercel.com).
2. Add the same **Upstash** environment variables in **Project → Settings → Environment Variables**.
3. Deploy. **Production must have Redis** so all players hit the same room state.

**Do:** set both Upstash variables in Vercel; use HTTPS (Vercel default).  
**Don’t:** rely on in-memory storage in production — it will not sync across server instances.

## Stack

- [Next.js](https://nextjs.org) (App Router) + TypeScript + Tailwind CSS
- [Upstash Redis](https://upstash.com) for shared session state (REST, works on serverless)
- Updates use short **polling** (no WebSockets) for simplicity

## Scoring

The moderator sets team totals in the app using your own rules (correct, wrong, steal, etc.). The app only stores the **numbers** you enter.
