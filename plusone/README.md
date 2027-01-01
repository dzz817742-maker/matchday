# Plus One

Two-person push-up challenge: one more every day of 2027, filmed, with a forfeit for every missed day. Installs to the home screen and sends push notifications.

- App: the static files here, served by GitHub Pages at `/matchday/plusone/`.
- Server: `server/`, for a Supabase project.

## Setting up the server

1. Run `server/schema.sql`, then `server/setup.sql` with `PROJECT_REF` replaced.
2. Deploy `server/index.ts` as the edge function `plusone` with JWT verification off. It signs people in itself.
3. Put the project ref in `config.js`.
4. The crew code is `select v from config where k='code'`. Don't commit it.

Notification keys are made on first use and kept in the `config` table.
