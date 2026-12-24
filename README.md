# Headless Waitlist (hardened)

A small waitlist you can put in front of a product: a signup form, a confirmation email and a PostgreSQL table. Built with Next.js 15, TypeScript, Drizzle ORM and Tailwind CSS.

This version fixes problems found while reviewing [ashokasec/headless-waitlist](https://github.com/ashokasec/headless-waitlist), and adds tests.

## What was fixed

| Problem | Now |
|---|---|
| The form checked a fixed address instead of what the visitor typed | It checks the visitor's own address |
| A database failure was reported as a successful signup, so people were lost silently | The visitor sees an error and can try again |
| A failed email was ignored, and trying again never sent another | A failed send can be retried at once; an unused link can be sent again after 10 minutes |
| Confirmation links worked forever | They stop working after 24 hours and are only valid for this purpose |
| Anyone could show "email verified" by editing the page address | The result comes only from a signed link, and the address is no longer in the URL |
| `Sam@Example.com` and `sam@example.com` were two people | One signup |
| `EMAIL_VERIFICATION` in the README did nothing | It works |
| The app could not start without paid-service keys | Development needs no outside account |
| The bot filter also covered the link in the email, which mail programs scan | The link is left out of the bot filter |
| Next.js 15.3.5 had known security problems | Updated, with the other packages |

## Run it

Needs Node.js 20 or newer and [pnpm](https://pnpm.io). Docker is optional.

```bash
pnpm install
cp .env.sample .env.local
pnpm db:local
```

`db:local` starts a local PostgreSQL, creates the table and prints its `DATABASE_URL`. Copy that into `.env.local`, and set `JWT_SECRET` to at least 32 random characters. Then, in a second terminal:

```bash
pnpm dev
```

Open http://localhost:3000. Without a Resend key, the confirmation link is printed in the terminal.

With your own PostgreSQL, or `pnpm docker:up`, set `DATABASE_URL` in the shell and run `pnpm db:migrate` instead. If you already use the original project's table, compare it with `drizzle/` first: this version adds `email_sent_at` and stores times with a time zone.

## Settings

| Name | Needed | Meaning |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL address |
| `NEXT_PUBLIC_APP_URL` | Yes | Public address of the app, used in emails |
| `JWT_SECRET` | With verification | At least 32 characters |
| `EMAIL_VERIFICATION` | No | `true` (default) or `false` |
| `RESEND_API_KEY`, `EMAIL_FROM` | In production | Sends the emails through Resend |
| `ARCJET_KEY` | No | Adds bot and disposable-address checks |

## Checks

```bash
pnpm lint && pnpm typecheck && pnpm test && pnpm build
```

The tests use a real PostgreSQL engine (PGlite) in memory, so they need no setup.

## Limits

- Real sending through Resend and the Arcjet checks were not tested, because they need private accounts.
- Without Arcjet, the limit of 5 signups per 10 minutes is kept in memory. It is not shared between servers, and it relies on your host setting `x-forwarded-for`.
- `pnpm audit` still lists `domutils`, which Resend uses only to convert React emails. This project sends plain HTML.

## License

[MIT](LICENSE). Based on [headless-waitlist](https://github.com/ashokasec/headless-waitlist).
