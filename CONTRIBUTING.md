# Contributing

Thank you for helping. Small, focused changes are the easiest to review. For something big, please open an issue first.

## Run it

You need Node.js 22.18 or newer.

```sh
npm install
npm run dev
```

Open http://localhost:3000. Without keys, a room reaches other tabs of the same browser, which is enough for most work.

## Before you open a pull request

```sh
npm test
npm run typecheck
npm run build
```

Also try your change with two tabs in one room, and at phone width.

## Style

- Read the code next to yours and write the same way: small files, few comments, no new packages without a good reason.
- Words in the app are plain, short and friendly. [DESIGN.md](DESIGN.md) has the colours, shapes and rules.
- Everything works with a keyboard and on a screen 320 px wide.
- Data from other browsers can be anything, so check it before use, as `lib/room.ts` does.
- Logic goes in `lib/` with a test in `tests/`.

## Where things are

- `app/`: pages, API routes and CSS
- `components/`: the room, `games/`, `chat/` and `landing/`
- `lib/`: shared state, calls, games and small helpers
- `supabase/schema.sql`: the one table, for signed-in people
