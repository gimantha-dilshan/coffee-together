# Security

## Report a problem

Please do not open a public issue. On GitHub, open the **Security** tab of this repository and choose **Report a vulnerability**. Only the maintainers can read it. Say what you did, what happened and what you expected. Please test only in your own rooms or on your own copy of the app.

This is a small project, so an answer may take some days. Fixes go into the latest version only.

## What the app protects

- Room codes are random and long (12 letters and numbers, about 59 bits), so nobody finds a room by guessing. Room pages ask search engines to stay away, and links you open from a room do not reveal its code to the other site.
- Voice and shared screens go from browser to browser and are encrypted on the way. A relay (TURN) only passes on encrypted data.
- Nobody receives your voice or screen without also showing up at the table.
- What other people's browsers send is checked for shape and size before it is used.
- The list of saved rooms can be read and changed only by the server, for the person who is signed in.
- Secret keys stay on the server.

## What it does not protect

- **The link is the key.** Anyone who has it can come in. There is no password, no way to remove someone, and no way to change the link. If a link got into the wrong hands, start a new room.
- **Someone with the link can read along unseen.** Chat, games and the video can be followed with a changed app that never shows up at the table.
- **Everyone in a room is trusted.** There is no server that checks who did what. A changed app can write under another name, edit or delete notes, change the video, flood the room, look at hidden game answers, or pretend to be another person when a call is set up.
- **The limit of six people is a rule in the app, not on a server.** A changed app can ignore it.
- **Chat is not end-to-end encrypted.** Chat, names, drawings and game moves pass through Supabase, encrypted on the way but readable there.
- **People you call can see your IP address**, and you can see theirs. That is how direct connections work. The connection helpers (STUN and TURN) see it too.
- **Relay logins can be read** by anyone who opens the app, because the browser needs them. Use ones that you can replace, with a traffic limit.
- **Your browser remembers rooms.** Recent rooms, with their chat, stay in this browser's storage until you forget them.
- YouTube, Clerk, Supabase and the hosting company work by their own privacy rules.

## If you run your own copy

- Keep `.env.local` out of git. Only names that start with `NEXT_PUBLIC_` may be seen in the browser.
- Run all of `supabase/schema.sql`. It keeps the saved rooms closed to the public key.
- Limit your YouTube key to the YouTube Data API. Set quotas or alerts at every provider: the limits per address in this app are kept in each server's memory and only slow abuse down.
