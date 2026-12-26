-- JanVox initial schema. Run once in the Supabase SQL Editor.
create extension if not exists pgcrypto;
create table if not exists public.topics (
 id uuid primary key default gen_random_uuid(),
 slug text unique not null,
 title_en text not null,
 title_hi text not null,
 description_en text not null,
 description_hi text not null,
 created_at timestamptz not null default now()
);
create table if not exists public.contributions (
 id uuid primary key default gen_random_uuid(),
 topic_id uuid not null references public.topics(id) on delete cascade,
 author_id uuid not null references auth.users(id) on delete cascade,
 body text not null check (char_length(trim(body)) between 10 and 3000),
 created_at timestamptz not null default now()
);
create table if not exists public.topic_votes (
 id uuid primary key default gen_random_uuid(),
 topic_id uuid not null references public.topics(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 choice text not null check (choice in ('agree','disagree')),
 reason text not null check (char_length(trim(reason)) between 10 and 1000),
 created_at timestamptz not null default now(),
 unique(topic_id,user_id)
);
create table if not exists public.contribution_votes (
 id uuid primary key default gen_random_uuid(),
 contribution_id uuid not null references public.contributions(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 choice text not null check (choice in ('up','down')),
 reason text not null check (char_length(trim(reason)) between 10 and 1000),
 created_at timestamptz not null default now(),
 unique(contribution_id,user_id)
);
create table if not exists public.reports (
 id uuid primary key default gen_random_uuid(),
 contribution_id uuid not null references public.contributions(id) on delete cascade,
 reporter_id uuid not null references auth.users(id) on delete cascade,
 reason text not null check (char_length(trim(reason)) between 5 and 1000),
 created_at timestamptz not null default now(),
 unique(contribution_id,reporter_id)
);
alter table public.topics enable row level security;
alter table public.contributions enable row level security;
alter table public.topic_votes enable row level security;
alter table public.contribution_votes enable row level security;
alter table public.reports enable row level security;
drop policy if exists "topics are public" on public.topics;
create policy "topics are public" on public.topics for select using (true);
drop policy if exists "contributions are public" on public.contributions;
create policy "contributions are public" on public.contributions for select using (true);
drop policy if exists "signed in users add contributions" on public.contributions;
create policy "signed in users add contributions" on public.contributions for insert to authenticated with check (auth.uid()=author_id);
drop policy if exists "authors delete own contributions" on public.contributions;
create policy "authors delete own contributions" on public.contributions for delete to authenticated using (auth.uid()=author_id);
drop policy if exists "topic votes are public" on public.topic_votes;
create policy "topic votes are public" on public.topic_votes for select using (true);
drop policy if exists "users add own topic votes" on public.topic_votes;
create policy "users add own topic votes" on public.topic_votes for insert to authenticated with check (auth.uid()=user_id);
drop policy if exists "users update own topic votes" on public.topic_votes;
create policy "users update own topic votes" on public.topic_votes for update to authenticated using (auth.uid()=user_id) with check (auth.uid()=user_id);
drop policy if exists "contribution votes are public" on public.contribution_votes;
create policy "contribution votes are public" on public.contribution_votes for select using (true);
drop policy if exists "users add own contribution votes" on public.contribution_votes;
create policy "users add own contribution votes" on public.contribution_votes for insert to authenticated with check (auth.uid()=user_id);
drop policy if exists "users update own contribution votes" on public.contribution_votes;
create policy "users update own contribution votes" on public.contribution_votes for update to authenticated using (auth.uid()=user_id) with check (auth.uid()=user_id);
drop policy if exists "users report contributions" on public.reports;
create policy "users report contributions" on public.reports for insert to authenticated with check (auth.uid()=reporter_id);
insert into public.topics(slug,title_en,title_hi,description_en,description_hi) values
('nota-election-reform','If NOTA gets the highest votes, should there be a fresh election?','अगर NOTA को सबसे ज्यादा वोट मिलें, तो क्या दोबारा चुनाव होना चाहिए?','Explore legal feasibility, repeated NOTA outcomes and practical alternatives. Do not assume current law.','कानूनी व्यवहार्यता, बार-बार NOTA आने की स्थिति और व्यावहारिक विकल्पों पर चर्चा करें। मौजूदा कानून के बारे में बिना जाँच दावा न करें।'),
('candidate-standards','What should qualify someone to represent the public?','जनता का प्रतिनिधित्व करने के लिए उम्मीदवार में क्या योग्यताएँ होनी चाहिए?','Discuss capability, integrity, transparency and public responsibility. Education alone is not competence; do not restrict voting rights by literacy or wealth.','क्षमता, ईमानदारी, पारदर्शिता और सार्वजनिक जिम्मेदारी पर चर्चा करें। केवल शिक्षा ही योग्यता नहीं है; साक्षरता या संपत्ति के आधार पर मतदान का अधिकार सीमित न करें।'),
('promise-accountability','How should elected leaders be held accountable for unfulfilled promises?','चुनावी वादे पूरे न होने पर नेताओं की जवाबदेही कैसे तय हो?','Distinguish deliberate deception from genuine inability caused by constraints. Suggest fair, measurable accountability.','जानबूझकर धोखा देने और वास्तविक बाधाओं के कारण वादा पूरा न कर पाने में फर्क करें। निष्पक्ष और मापने योग्य जवाबदेही सुझाएँ।')
on conflict(slug) do nothing;

-- Helpful indexes for discussion and reason lookups.
create index if not exists contributions_topic_created_idx on public.contributions(topic_id, created_at desc);
create index if not exists topic_votes_topic_idx on public.topic_votes(topic_id);
create index if not exists contribution_votes_contribution_idx on public.contribution_votes(contribution_id);
create index if not exists reports_contribution_idx on public.reports(contribution_id);

-- Explicit client-role grants; row-level security remains the access boundary.
grant usage on schema public to anon, authenticated;
grant select on public.topics, public.contributions, public.topic_votes, public.contribution_votes to anon, authenticated;
grant insert, delete on public.contributions to authenticated;
grant insert, update on public.topic_votes, public.contribution_votes to authenticated;
grant insert on public.reports to authenticated;
