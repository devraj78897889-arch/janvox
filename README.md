# JanVox

**Every opinion must explain why.**

JanVox is a bilingual (English/Hindi), mobile-first public discussion and evidence-review platform. Anyone can read public discussions and published fact-checks. Signing in is required to contribute, vote or submit a claim for review.

## Features

- Starter discussions on NOTA/election reform, candidate standards and election-promise accountability.
- Reason-required agree/disagree topic voting and helpful/not-helpful contribution voting.
- Public fact-check library with verdict, evidence summary, methodology, checked date and source links.
- Signed-in users can submit public claims for editorial review.
- Reviewer-only editorial queue to publish or decline fact-check requests.
- Reported-content queue, post hiding, three-strike moderation and account appeals for assigned reviewers.
- Optional phone number on signup; marketing updates are off unless the user separately opts in.
- Users can review/update their optional phone and withdraw marketing consent in Preferences.
- Public discussion reading, bilingual interface, guidelines, privacy notice and appeal route.
- No seeded users, fake votes, mock persistence or invented activity.

## Moderation policy

The initial server-side rule filter blocks a defined set of common explicit abusive terms. First and second detected submissions are blocked with a warning; the third strike suspends posting, voting, reporting and claim submissions. Public reading remains available. Users can appeal. Reviewers can inspect reports and appeals and hide a contribution after human review.

This is an initial rule-based filter, not a complete AI moderation system. It can miss coded or altered abuse and may require human review for context. Criticism of ideas, public officials or policies is not itself abuse.

## Fact-check standards

Published checks must state the exact claim, verdict, evidence summary, method, scope limitations, date and source links. Prefer original documents and primary sources. A report or allegation is not proof. If evidence is insufficient, use that verdict rather than guessing. Corrections should be reflected by updating the published record.

A reviewer account must be explicitly assigned in `public.fact_check_reviewers` by the project owner. Reviewer-only panels are hidden from ordinary users. Do not grant reviewer status to general users.

## Data and privacy

- Email is used for account access and essential account notices.
- Phone is optional and is not required for signup.
- Marketing email consent is separate, optional and can be withdrawn from Preferences.
- Public contributions and votes are visible to visitors.
- JanVox must not sell personal contact details or treat signup details as a lead list without separate permission.
- Review and update the privacy notice and applicable Indian data-protection obligations before public launch.

## Stack and deployment

- React 18 + TypeScript + Vite
- Supabase Auth + Postgres with Row Level Security
- Cloudflare Pages compatible static Vite build

Build command: `npm run build`  
Output directory: `dist`  
Environment variables: `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`

Never put a Supabase service-role key in frontend environment variables or commit secrets to GitHub.

## Database setup

For a new database:
1. Run `supabase/schema.sql` once.
2. Run `supabase/migrations/20261226150500_janvox_launch_features.sql`.
3. Configure Supabase Email Auth and the production Site URL / Redirect URLs.
4. Assign a trusted reviewer account only after its owner has registered and the account has been verified.

The feature migration is also applied to the connected JanVox Supabase project.

## Launch limitations

The public sample of JanVox participants is not representative of all citizens. Participation does not guarantee government action. JanVox is not a petition or official government channel. Public fact-checking needs active human editorial review; an empty review queue does not mean a claim has been checked.

## License

MIT. See [LICENSE](LICENSE).
