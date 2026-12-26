# Coffee Together

A shared room for couples and friends: YouTube in sync, screen share, webcam
and voice, chat, and four small games (Same pick, Sketch and guess, Four in a
row, Chess).

## Try it now

```sh
npm install
npm run dev
```

Open http://localhost:3000, start a room, then open the same link in a second
tab. With no keys the app runs in test mode: rooms only reach tabs of the same
browser.

## Go live

Copy `.env.example` to `.env.local` and fill in what you need.

1. **Supabase (needed).** Make a project. Copy the project URL and publishable
   key. In Realtime settings, keep public access to channels allowed. Restart
   the app: rooms now work between devices.
2. **Clerk (optional).** Add both keys. People can sign in and find their rooms
   on any device. Also run `supabase/schema.sql` in the Supabase SQL editor and
   set `SUPABASE_SECRET_KEY`. Guests can still join by link.
3. **Cloudflare TURN (advised).** In the Cloudflare dashboard open Realtime, make
   a TURN key, and add its id and token. Without it, calls fail for some people
   on mobile data or office networks.
4. **YouTube Data API key (optional).** Adds search inside the room.
5. **Vercel.** Push to GitHub, import the repo, paste the same variables, deploy.
   Camera, microphone and screen share need https, which Vercel provides.

`NEXT_PUBLIC_*` values are baked in at build time, so redeploy after a change.

## How it works

| Part | Where it runs |
| --- | --- |
| Shared state, chat, games, call setup | Supabase Realtime broadcast (`lib/bus.ts`, `lib/room.ts`) |
| Voice, camera, screen | Browser to browser with WebRTC (`lib/mesh.ts`) |
| Video | Each person's own YouTube player, kept in step (`components/Player.tsx`) |
| Chat history, last video | The device (`localStorage`) |
| List of rooms for signed-in people | Supabase table `saved_rooms`, server only |

## Good to know

- Anyone who has a room link can join. There is no host, lock or kick yet.
- Each person uploads their camera once per other person. Up to about six is
  comfortable; bigger groups need a media server such as LiveKit.
- Phones can watch a shared screen but cannot share their own.
- Films from paid streaming sites often show black when shared. That is their
  copy protection.
- Vercel's free plan is for personal, non-commercial use.

## Checks

```sh
npm test
npm run typecheck
npm run build
```
