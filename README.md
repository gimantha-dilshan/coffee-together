<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/logo/logo-for-dark.png">
  <img src="public/logo/logo-for-light.png" alt="Coffee Together" width="420">
</picture>

**One shared room for couples and friends who are far apart.**<br>
Watch YouTube in sync, talk, share a screen, chat and play small games.

[Try it](#try-it-in-a-minute) · [Set up your own](#set-up-your-own) · [How it works](#how-it-works) · [Limits](#good-to-know) · [Contribute](#contributing)

<img src="public/screenshots/watch.webp" alt="A room where Maya, Sam and Noor watch Big Buck Bunny together, with their cups on a table and the chat on the right" width="100%">

</div>

Start a room, send the link, sit down. Your friends open it in a browser and type a name. They do not need an account.

<img src="public/screenshots/landing.webp" alt="The start page: two mugs side by side, one in a night room and one in a morning room, with the words Far apart, same table" width="100%">

## What you can do

- **Watch YouTube together.** Play, pause and jump: everyone's video follows. Line up the next ones in *Up next*.
- **Talk.** Turn on your microphone and speak while the video plays.
- **Share your screen**, when there are two of you in the room.
- **Chat.** Replies, reactions, stickers, quick drawings and polls. Write a time like `1:42` and it becomes a button that jumps the video there.
- **Change the room.** Cafe, rain, night, beach, birthday or date night. Everyone sees the same one.
- **Play.** Ten small games are built in.

### Pick a room for the evening

<img src="public/screenshots/theme-date.webp" alt="The date night room: string lights over a river at sunset, a couple at dinner, and a rose and a candle on the table" width="100%">

**Date night**

<table>
  <tr>
    <td width="50%"><img src="public/screenshots/theme-rain.webp" alt="The rain room: a grey city behind the table, with rain falling and people under umbrellas"><br><b>Rain</b></td>
    <td width="50%"><img src="public/screenshots/theme-night.webp" alt="The night room: a dark sky, city windows with their lights on, and a lantern on the table"><br><b>Night</b></td>
  </tr>
  <tr>
    <td width="50%"><img src="public/screenshots/theme-beach.webp" alt="The beach room: sun, sea and a sandy table"><br><b>Beach</b></td>
    <td width="50%"><img src="public/screenshots/theme-birthday.webp" alt="The birthday room: paper flags, balloons, presents and a cake"><br><b>Birthday</b></td>
  </tr>
</table>

### Play something

<img src="public/screenshots/words.webp" alt="Girl, boy, flower, fruit after a round with the letter P. A table shows the words and points of Maya, Sam and Noor" width="100%">

<img src="public/screenshots/chess.webp" alt="Maya and Sam in the middle of a chess game with a five minute clock" width="100%">

| Game | Players | What you do |
| --- | --- | --- |
| Girl, boy, flower, fruit | 2 or more | One letter for all. Race to write a girl's name, a boy's name, a flower and a fruit. An English version of a Sri Lankan paper game. |
| Same pick | 2 or more | Two options. Choose in secret, then see who thinks alike. |
| Know me | 2 or more | One of you answers in secret, the rest guess. |
| Truth or dare | 2 or more | Take turns with kind questions and silly dares. |
| Sketch and guess | 2 or more | One person draws, the rest type guesses. |
| Tic tac toe | 2 | Get three in a row. Quick rounds, and the start swaps each time. |
| Four in a row | 2 | Drop discs and line up four. |
| Memory | 2 | Turn two cards and find the pairs. |
| Dots and boxes | 2 | Draw lines, close boxes, keep the turn. |
| Chess | 2 | Full rules, with a clock if you want one. |

### On a phone too

<p align="center">
  <img src="public/screenshots/phone-watch.webp" alt="The room on a phone: the video on top, the cups under it, then the chat" width="45%">
  &nbsp;
  <img src="public/screenshots/phone-chess.webp" alt="The same chess game on Sam's phone" width="45%">
</p>

## Try it in a minute

You need [Node.js](https://nodejs.org) 22.18 or newer. You do not need any keys.

```sh
git clone https://github.com/gimantha-dilshan/coffee-together.git
cd coffee-together
npm install
npm run dev
```

Open http://localhost:3000, start a room, then open the same link in a second tab.

Without keys the app runs in **test mode**: a room only reaches other tabs of the same browser. To invite people, set up Supabase (step 1 below).

## Set up your own

Copy `.env.example` to `.env.local` and fill in what you need. Only Supabase is a must.

| Service | Do you need it? | What it adds |
| --- | --- | --- |
| [Supabase](https://supabase.com) | **Yes** | Rooms work between devices |
| Relay (TURN) | For calls between different networks | Voice and shared screens get through |
| [Clerk](https://clerk.com) | Optional | Sign in, and find your rooms on any device |
| YouTube Data API key | Optional | Search inside the room. Pasting links works without it |

**1. Supabase.** Make a project. Copy the project URL and the publishable key into `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. In the Realtime settings, keep public access to channels allowed. Restart the app: rooms now work between devices.

**2. Relay, also called TURN.** Voice and shared screens go straight between browsers. Many mobile and home networks block that, and then only a relay gets them across. Chat and YouTube do not need it. The steps are in [Set up a relay](#set-up-a-relay).

**3. Clerk.** Add `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY`. To remember people's rooms, also run all of [`supabase/schema.sql`](supabase/schema.sql) in the Supabase SQL editor and set `SUPABASE_SECRET_KEY`. Guests can still join by link.

**4. YouTube search.** Put a YouTube Data API v3 key into `YOUTUBE_API_KEY`. Limit the key to that API.

**5. Vercel.** Push to GitHub, import the repository, paste the same variables and deploy. Microphone and screen share need https, which Vercel provides.

### Private room dashboard (optional)

1. Set up Supabase and Clerk as above, including the server secret keys. Run [activity.sql](supabase/activity.sql) in the Supabase SQL editor.
2. In Clerk, open **Users**, choose your own account and copy its user ID. Set `ADMIN_CLERK_USER_ID=user_...` on the server. Restart locally or redeploy. Use the account ID from the matching Clerk environment.
3. Sign in with that account and open `/admin`. Other visitors get a 404. Use Refresh for new activity.

Tracking starts when enabled. A room first appears when someone joins and syncs, even if the link is older. Guests and signed-in visitors count alike. Rejoining in the same tab adds a join. A new tab or device can count as another session. Names are self-reported and listed once per distinct spelling in each room. Reports can be missed or fabricated by clients.

The join form shows a notice when enabled. Supabase keeps display names, timestamps and hashed identifiers until you delete the rows. The dashboard shows a short reference instead of a working room code. Unset `ADMIN_CLERK_USER_ID` and redeploy to stop collection and disable access. This leaves existing records in place.

> [!IMPORTANT]
> `NEXT_PUBLIC_*` values are baked in at build time and anyone can see them. Redeploy after you change one. Keep the other keys secret, and never commit `.env.local`.

### Set up a relay

<details>
<summary><b>Three providers, and how to check that it works</b></summary>

<br>

Pick one. The limits are from the providers' own sites, December 2026.

**ExpressTURN**

- Free plan, 1000 GB a month, port 3478 over UDP and TCP.
- The sign-up form asks for an email and password.
- Make an account at https://www.expressturn.com. Copy the server, username and password from its dashboard into `TURN_URLS`, `TURN_USERNAME` and `TURN_PASSWORD`.

**Metered**

- Free, no credit card. Its Open Relay page says 20 GB a month, its pricing page says 500 MB, so check the limit your dashboard shows.
- It also uses ports 80 and 443, which strict office networks allow.
- Sign up at https://dashboard.metered.ca/signup?tool=turnserver. Open TURN Server & SFU, then Credentials, and press Create Credential.
- Copy the `turn:` and `turns:` addresses (split by commas) into `TURN_URLS`, `username` into `TURN_USERNAME` and `credential` into `TURN_PASSWORD`. A new one can take 2 minutes to work.

**Cloudflare Realtime TURN**

- Asks for a payment method.
- Fill in `CLOUDFLARE_TURN_KEY_ID` and `CLOUDFLARE_TURN_API_TOKEN` instead.

**Check it.** Restart the app (on Vercel: add the values, then redeploy). Open `/api/ice`: it should list an address that starts with `turn:`.

**Keep it safe.** Browsers need the username and password to use the relay, so anyone who opens the app can read them. Use an account made only for this app, and change the password if the usage looks wrong.

**How much data?** An hour of voice for two people is well under 0.1 GB through a relay, and a shared screen up to about 1 GB for each viewer. Calls that connect directly use none.

</details>

## How it works

```mermaid
flowchart LR
  A["Your browser"] <-->|"chat, games, play and pause"| S["Supabase Realtime"]
  S <--> B["Friend's browser"]
  A <-->|"voice and shared screen"| B
  Y["YouTube"] -->|video| A
  Y -->|video| B
```

| Part | Where it runs |
| --- | --- |
| Shared state, chat, games, call setup | Supabase Realtime broadcast (`lib/bus.ts`, `lib/room.ts`) |
| Voice, shared screen | Browser to browser with WebRTC (`lib/mesh.ts`) |
| Video | Each person's own YouTube player, kept in step (`components/Player.tsx`) |
| Chat history, last video | The device (`localStorage`) |
| List of rooms for signed-in people | Supabase table `saved_rooms`, server only |

Built with Next.js, React and TypeScript.

## Good to know

- **The link is the key.** Anyone who has a room link can join. There is no host, lock or kick yet.
- **A room holds six people.** Voice is uploaded once per other person, so every extra guest costs everyone upload.
- **A screen can be shared while two people are in the room.** If a third one comes in, the sharing stops.
- **These limits live in the app, not on a server.** A changed app can ignore them, and can read along without showing up at the table. The numbers are in `lib/limits.ts`; bigger groups need a media server such as LiveKit.
- **Chat is not end-to-end encrypted.** It passes through Supabase.
- **Phones** can watch a shared screen but cannot share their own.
- **Films from paid streaming sites** often show black when shared. That is their copy protection.
- **Vercel's free plan** is for personal, non-commercial use.

## Checks

```sh
npm test
npm run typecheck
npm run build
```

## Contributing

Bug reports, ideas and pull requests are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) is one short page on how to start.

## Security

[SECURITY.md](SECURITY.md) says what the app protects, what it does not, and how to report a problem in private.

## License and credits

- The code is under the [MIT license](LICENSE).
- The font is [Public Sans](https://github.com/uswds/public-sans), under the [SIL Open Font License](public/fonts/OFL.txt).
- The film in the screenshots is [Big Buck Bunny](https://peach.blender.org), © 2008 Blender Foundation, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).
- The people and messages in the screenshots are made up.
