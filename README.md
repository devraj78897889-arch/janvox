# JanVox

**Every opinion must explain why.**

JanVox is a bilingual (English/Hindi), mobile-first public discussion platform. Anyone can read discussions. Signing in is required to contribute or vote. Every contribution and vote must include a reason.

## Included in this repository

- Three starter discussions: NOTA and election reform; candidate standards; accountability for election promises.
- Reason-required agree/disagree topic voting.
- Reason-required helpful/not-helpful contribution voting.
- Public discussion reading, authenticated contribution, reporting, and basic guidelines/privacy/about information.
- Supabase database schema with row-level security.
- No seeded users, fake votes, mock persistence, or invented activity.

## Stack

- React 18 + TypeScript + Vite
- Supabase Auth + Postgres with Row Level Security
- Lucide icons

## Local setup

1. Install Node.js 20 or later.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local`.
4. Add the Supabase project URL and publishable/anon key to the environment file.
5. Run the SQL in `supabase/schema.sql` once in the Supabase SQL Editor.
6. Run `npm run dev` for local development or `npm run build` to build.

Never put a Supabase service-role key in frontend environment variables or commit secrets to GitHub.

## Supabase authentication

Enable Email authentication in Supabase. Configure the site's production URL and local development URL in the Supabase Auth URL settings. If email confirmation is enabled, users must confirm their email before signing in.

## Deployment

The project can be deployed as a static Vite site (for example, Cloudflare Pages):
- Build command: `npm run build`
- Output directory: `dist`
- Environment variables: `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`

The website is not live merely because the source code is on GitHub. A Supabase project, environment variables, and hosting deployment are still required.

## Participation and limitations

JanVox participants are JanVox users, not a representative sample of all citizens. Participation does not guarantee government action. The platform is for reasoned public discussion, not a petition or official government channel.

## License

MIT. See [LICENSE](LICENSE).
