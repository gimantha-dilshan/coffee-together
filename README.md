# Coffee Together

A shared room for couples and friends: YouTube in sync, a record player for
music, screen share, voice, chat, and eight small games (Same pick, Know me,
Truth or dare, Sketch and guess, Four in a row, Memory, Dots and boxes, Chess).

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
3. **Relay, also called TURN (needed for calls between different networks).**
   Voice and shared screens go straight between browsers. Many mobile and home
   networks block that, and then only a relay gets them across. Chat and YouTube
   do not need it. See "Set up a relay" below.
4. **YouTube Data API key (optional).** Adds search inside the room.
5. **Vercel.** Push to GitHub, import the repo, paste the same variables, deploy.
   Microphone and screen share need https, which Vercel provides.

`NEXT_PUBLIC_*` values are baked in at build time, so redeploy after a change.

### Set up a relay

Pick one. Limits are from the providers' own sites, December 2026.

- **ExpressTURN**: free plan, 1000 GB a month, port 3478 over UDP and TCP. The
  sign-up form asks for an email and password. Make an account at
  https://www.expressturn.com, then copy the server, username and password from
  its dashboard into `TURN_URLS`, `TURN_USERNAME` and `TURN_PASSWORD`.
- **Metered**: free, no credit card. Its Open Relay page says 20 GB a month, its
  pricing page says 500 MB, so check the limit your dashboard shows. It also uses
  ports 80 and 443, which strict office networks allow. Sign up at
  https://dashboard.metered.ca/signup?tool=turnserver, open TURN Server & SFU,
  then Credentials, and press Create Credential. Copy the `turn:` and `turns:`
  addresses (split by commas) into `TURN_URLS`, `username` into `TURN_USERNAME`
  and `credential` into `TURN_PASSWORD`. A new one can take 2 minutes to work.
- **Cloudflare Realtime TURN**: asks for a payment method. Fill in the two
  `CLOUDFLARE_TURN_` values instead.

Restart the app (on Vercel: add the values, then redeploy). Open `/api/ice`: it
should list an address that starts with `turn:`. Browsers need the username and
password to use the relay, so anyone who opens the app can read them. Use an
account made only for this app, and change the password if the usage looks wrong.

An hour of voice for two people is well under 0.1 GB through a relay, and a shared
screen up to about 1 GB for each viewer. Calls that connect directly use none.

## How it works

| Part | Where it runs |
| --- | --- |
| Shared state, chat, games, call setup | Supabase Realtime broadcast (`lib/bus.ts`, `lib/room.ts`) |
| Voice, shared screen | Browser to browser with WebRTC (`lib/mesh.ts`) |
| Video | Each person's own YouTube player, kept in step (`components/Player.tsx`) |
| Chat history, last video | The device (`localStorage`) |
| List of rooms for signed-in people | Supabase table `saved_rooms`, server only |

## Good to know

- Anyone who has a room link can join. There is no host, lock or kick yet.
- Each person uploads their voice, and any shared screen, once per other person. Up to about six is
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
