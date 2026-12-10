# FARAQA — Cyber Monitoring Scheduler

Monthly cyber-monitoring duty roster generator. Built with Next.js 15, TypeScript and custom CSS.

## Features
- Monthly day/night roster generation
- Configurable day/night staffing, including 3 or 4 night personnel per shift
- Individual weekly duty profiles and night-duty eligibility
- Individual unavailable weekdays, night eligibility and recovery safeguards
- Employee directory with gender, contact and address fields
- Leave and availability exclusions
- Responsible officer designation
- Printable/PDF-ready roster and CSV export
- Browser-local roster storage
- Single-administrator sign-in with no public registration

## Authentication and deployment

FARAQA uses server-side authentication on Vercel. It does not require Supabase, a database, or an external identity provider.

Set these environment variables in **Vercel → Project → Settings → Environment Variables** for Production (and Preview/Development if those deployments should also be protected):

- `FARAQA_USERNAME`: the only permitted username. Production value: `faraqa`.
- `FARAQA_PASSWORD_HASH`: a scrypt password hash generated locally; never use a plaintext password.
- `FARAQA_AUTH_SECRET`: a random secret of at least 32 characters used to sign sessions.

Generate the password hash on a trusted computer:

```bash
node scripts/generate-password-hash.mjs
```

The script prompts for a password without echoing it and prints one `FARAQA_PASSWORD_HASH=...` line. Copy the value after the equals sign into Vercel. Use a unique password of at least 14 characters.

Generate the session signing secret:

```bash
openssl rand -hex 48
```

After setting all three variables, redeploy the project. The login API verifies the password with scrypt, uses constant-time comparisons, and issues a 12-hour HTTP-only, Secure (on production), SameSite=Strict session cookie. Middleware validates the signed session before serving application routes. Logout clears the cookie. Registration is not implemented.

**Do not put real environment values in GitHub, source code, screenshots, or chat.** If any secret has been exposed, rotate it in Vercel and redeploy.

## Run locally

```bash
npm install
npm run dev
```

For local authentication, put the same three variables in an untracked `.env.local` file.

## Data storage limitation

Employee and roster data currently stays in the browser's local storage. Authentication protects access to the application, but it does not synchronize data between browsers or devices and is not a shared multi-user personnel database. Avoid entering sensitive personnel information until shared storage, backups, and the appropriate data protections are implemented.
