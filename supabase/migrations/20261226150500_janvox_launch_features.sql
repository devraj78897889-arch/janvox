-- JanVox production features migration.
-- Apply after supabase/schema.sql. The same migration has already been applied
-- to the connected JanVox Supabase project.

create table if not exists public.user_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  phone text,
  marketing_opt_in boolean not null default false,
  marketing_consent_at timestamptz,
  marketing_opt_out_at timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.user_profiles enable row level security;
drop policy if exists "users read own profile" on public.user_profiles;
create policy "users read own profile" on public.user_profiles for select to authenticated using (auth.uid()=user_id);
drop policy if exists "users update own profile" on public.user_profiles;
create policy "users update own profile" on public.user_profiles for update to authenticated using (auth.uid()=user_id) with check (auth.uid()=user_id);
grant select,update on public.user_profiles to authenticated;

create table if not exists public.user_moderation (
  user_id uuid primary key references auth.users(id) on delete cascade,
  strike_count integer not null default 0 check (strike_count between 0 and 3),
  suspended boolean not null default false,
  suspended_at timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.user_moderation enable row level security;
drop policy if exists "users read own moderation status" on public.user_moderation;
create policy "users read own moderation status" on public.user_moderation for select to authenticated using (auth.uid()=user_id);
grant select on public.user_moderation to authenticated;

create table if not exists public.content_violations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  source_table text not null,
  category text not null default 'abusive_language',
  created_at timestamptz not null default now()
);
alter table public.content_violations enable row level security;
revoke all on public.content_violations from public,anon,authenticated;

create table if not exists public.fact_checks (
  id uuid primary key default gen_random_uuid(),
  claim text not null,
  summary text not null,
  verdict text not null check (verdict in ('verified','false','misleading','unverified','not_enough_evidence')),
  methodology text not null,
  sources jsonb not null default '[]'::jsonb,
  checked_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.fact_checks enable row level security;
drop policy if exists "published fact checks are public" on public.fact_checks;
create policy "published fact checks are public" on public.fact_checks for select using (true);
grant select on public.fact_checks to anon,authenticated;

create table if not exists public.fact_check_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  claim text not null check (char_length(trim(claim)) between 15 and 2000),
  context text not null default '' check (char_length(context)<=3000),
  source_url text,
  status text not null default 'pending' check (status in ('pending','in_review','published','declined')),
  created_at timestamptz not null default now()
);
alter table public.fact_check_submissions enable row level security;
drop policy if exists "users submit fact check requests" on public.fact_check_submissions;
create policy "users submit fact check requests" on public.fact_check_submissions for insert to authenticated with check (auth.uid()=user_id);
drop policy if exists "users view own fact check requests" on public.fact_check_submissions;
create policy "users view own fact check requests" on public.fact_check_submissions for select to authenticated using (auth.uid()=user_id);
grant select,insert on public.fact_check_submissions to authenticated;

create table if not exists public.moderation_appeals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  message text not null check (char_length(trim(message)) between 20 and 2000),
  status text not null default 'pending' check (status in ('pending','reviewed','accepted','rejected')),
  created_at timestamptz not null default now()
);
alter table public.moderation_appeals enable row level security;
drop policy if exists "users submit own moderation appeals" on public.moderation_appeals;
create policy "users submit own moderation appeals" on public.moderation_appeals for insert to authenticated with check (auth.uid()=user_id);
drop policy if exists "users view own moderation appeals" on public.moderation_appeals;
create policy "users view own moderation appeals" on public.moderation_appeals for select to authenticated using (auth.uid()=user_id);
grant select,insert on public.moderation_appeals to authenticated;

create table if not exists public.fact_check_reviewers (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.fact_check_reviewers enable row level security;
drop policy if exists "reviewers can see own reviewer role" on public.fact_check_reviewers;
create policy "reviewers can see own reviewer role" on public.fact_check_reviewers for select to authenticated using (auth.uid()=user_id);
grant select on public.fact_check_reviewers to authenticated;

alter table public.contributions add column if not exists is_hidden boolean not null default false;
alter table public.reports add column if not exists status text not null default 'pending' check (status in ('pending','reviewed','actioned','dismissed'));
alter table public.reports add column if not exists review_note text;
alter table public.reports add column if not exists reviewed_at timestamptz;
alter table public.reports add column if not exists reviewed_by uuid references auth.users(id) on delete set null;

drop policy if exists "contributions are public" on public.contributions;
create policy "contributions are public" on public.contributions for select using (
  is_hidden=false or exists(select 1 from public.fact_check_reviewers r where r.user_id=auth.uid())
);
drop policy if exists "reviewers hide or restore contributions" on public.contributions;
create policy "reviewers hide or restore contributions" on public.contributions for update to authenticated
using (exists(select 1 from public.fact_check_reviewers r where r.user_id=auth.uid()))
with check (exists(select 1 from public.fact_check_reviewers r where r.user_id=auth.uid()));
grant update on public.contributions to authenticated;

drop policy if exists "reviewers can read all fact check requests" on public.fact_check_submissions;
create policy "reviewers can read all fact check requests" on public.fact_check_submissions for select to authenticated
using (exists(select 1 from public.fact_check_reviewers r where r.user_id=auth.uid()));
drop policy if exists "reviewers can update fact check requests" on public.fact_check_submissions;
create policy "reviewers can update fact check requests" on public.fact_check_submissions for update to authenticated
using (exists(select 1 from public.fact_check_reviewers r where r.user_id=auth.uid()))
with check (exists(select 1 from public.fact_check_reviewers r where r.user_id=auth.uid()));
grant update on public.fact_check_submissions to authenticated;

drop policy if exists "reviewers publish fact checks" on public.fact_checks;
create policy "reviewers publish fact checks" on public.fact_checks for insert to authenticated
with check (exists(select 1 from public.fact_check_reviewers r where r.user_id=auth.uid()));
drop policy if exists "reviewers edit fact checks" on public.fact_checks;
create policy "reviewers edit fact checks" on public.fact_checks for update to authenticated
using (exists(select 1 from public.fact_check_reviewers r where r.user_id=auth.uid()))
with check (exists(select 1 from public.fact_check_reviewers r where r.user_id=auth.uid()));
grant insert,update on public.fact_checks to authenticated;

drop policy if exists "reviewers review reports" on public.reports;
create policy "reviewers review reports" on public.reports for select to authenticated
using (exists(select 1 from public.fact_check_reviewers r where r.user_id=auth.uid()));
drop policy if exists "reviewers update reports" on public.reports;
create policy "reviewers update reports" on public.reports for update to authenticated
using (exists(select 1 from public.fact_check_reviewers r where r.user_id=auth.uid()))
with check (exists(select 1 from public.fact_check_reviewers r where r.user_id=auth.uid()));
grant select,update on public.reports to authenticated;

drop policy if exists "reviewers view moderation appeals" on public.moderation_appeals;
create policy "reviewers view moderation appeals" on public.moderation_appeals for select to authenticated
using (exists(select 1 from public.fact_check_reviewers r where r.user_id=auth.uid()));
drop policy if exists "reviewers update moderation appeals" on public.moderation_appeals;
create policy "reviewers update moderation appeals" on public.moderation_appeals for update to authenticated
using (exists(select 1 from public.fact_check_reviewers r where r.user_id=auth.uid()))
with check (exists(select 1 from public.fact_check_reviewers r where r.user_id=auth.uid()));
grant update on public.moderation_appeals to authenticated;

drop policy if exists "reviewers update moderation status" on public.user_moderation;
create policy "reviewers update moderation status" on public.user_moderation for update to authenticated
using (exists(select 1 from public.fact_check_reviewers r where r.user_id=auth.uid()))
with check (exists(select 1 from public.fact_check_reviewers r where r.user_id=auth.uid()));

drop policy if exists "reviewers view content violations" on public.content_violations;
create policy "reviewers view content violations" on public.content_violations for select to authenticated
using (exists(select 1 from public.fact_check_reviewers r where r.user_id=auth.uid()));
grant select on public.content_violations to authenticated;

create or replace function public.janvox_create_profile()
returns trigger language plpgsql security definer set search_path=public,auth
as $$
begin
  insert into public.user_profiles(user_id,phone,marketing_opt_in,marketing_consent_at)
  values(new.id,nullif(new.raw_user_meta_data->>'phone',''),
    coalesce((new.raw_user_meta_data->>'marketing_opt_in')::boolean,false),
    case when coalesce((new.raw_user_meta_data->>'marketing_opt_in')::boolean,false) then now() else null end)
  on conflict(user_id) do nothing;
  insert into public.user_moderation(user_id) values(new.id) on conflict(user_id) do nothing;
  return new;
end;
$$;
drop trigger if exists janvox_auth_user_profile on auth.users;
create trigger janvox_auth_user_profile after insert on auth.users for each row execute function public.janvox_create_profile();

create or replace function public.janvox_track_marketing_consent()
returns trigger language plpgsql set search_path=public
as $$
begin
  if new.marketing_opt_in is distinct from old.marketing_opt_in then
    if new.marketing_opt_in then new.marketing_consent_at:=now(); new.marketing_opt_out_at:=null;
    else new.marketing_opt_out_at:=now(); end if;
  end if;
  new.updated_at:=now(); return new;
end;
$$;
drop trigger if exists janvox_marketing_consent_audit on public.user_profiles;
create trigger janvox_marketing_consent_audit before update on public.user_profiles for each row execute function public.janvox_track_marketing_consent();

create or replace function public.janvox_moderate_submission()
returns trigger language plpgsql security definer set search_path=public,auth
as $$
declare payload jsonb:=to_jsonb(new); actor uuid; body_text text; current_strikes integer; matched boolean:=false;
begin
  actor:=coalesce(nullif(payload->>'author_id','')::uuid,nullif(payload->>'user_id','')::uuid,nullif(payload->>'reporter_id','')::uuid,auth.uid());
  body_text:=coalesce(payload->>'body',payload->>'reason',payload->>'claim','');
  if actor is null then return null; end if;
  insert into public.user_moderation(user_id) values(actor) on conflict(user_id) do nothing;
  select strike_count into current_strikes from public.user_moderation where user_id=actor for update;
  if exists(select 1 from public.user_moderation where user_id=actor and suspended) then return null; end if;
  matched:=body_text ~* '(^|[^[:alnum:]])(fuck|fucking|motherfucker|shithead|bitch|bastard|asshole|cunt|nigger|nigga|chutiya|madarchod|behenchod|bhosdike|gaand|randi|harami)([^[:alnum:]]|$)';
  if matched then
    current_strikes:=least(coalesce(current_strikes,0)+1,3);
    update public.user_moderation set strike_count=current_strikes,suspended=(current_strikes>=3),
      suspended_at=case when current_strikes>=3 then now() else suspended_at end,updated_at=now() where user_id=actor;
    insert into public.content_violations(user_id,source_table) values(actor,tg_table_name);
    return null;
  end if;
  return new;
end;
$$;

drop trigger if exists janvox_moderate_contributions on public.contributions;
create trigger janvox_moderate_contributions before insert on public.contributions for each row execute function public.janvox_moderate_submission();
drop trigger if exists janvox_moderate_topic_votes on public.topic_votes;
create trigger janvox_moderate_topic_votes before insert or update on public.topic_votes for each row execute function public.janvox_moderate_submission();
drop trigger if exists janvox_moderate_contribution_votes on public.contribution_votes;
create trigger janvox_moderate_contribution_votes before insert or update on public.contribution_votes for each row execute function public.janvox_moderate_submission();
drop trigger if exists janvox_moderate_reports on public.reports;
create trigger janvox_moderate_reports before insert on public.reports for each row execute function public.janvox_moderate_submission();
drop trigger if exists janvox_moderate_fact_check_submissions on public.fact_check_submissions;
create trigger janvox_moderate_fact_check_submissions before insert on public.fact_check_submissions for each row execute function public.janvox_moderate_submission();

revoke all on function public.janvox_create_profile() from public,anon,authenticated;
revoke all on function public.janvox_moderate_submission() from public,anon,authenticated;
revoke all on function public.janvox_track_marketing_consent() from public,anon,authenticated;

-- Backfill profiles and moderation records if this migration is run on an existing project.
insert into public.user_profiles(user_id) select id from auth.users on conflict(user_id) do nothing;
insert into public.user_moderation(user_id) select id from auth.users on conflict(user_id) do nothing;

-- First reviewed public example: scope is limited to Lok Sabha and State Assembly elections.
insert into public.fact_checks (claim,summary,verdict,methodology,sources,checked_at)
select
 'For Lok Sabha and State Legislative Assembly elections, does NOTA getting more votes than every candidate automatically trigger a fresh election?',
 'No. The Election Commission of India’s consolidated instructions dated 7 July 2023 state that, in elections to the House of the People and State Legislative Assemblies, the candidate who secures the largest number of votes among the contesting candidates is declared elected even if NOTA receives more votes than any candidate. This check is limited to those election types; local-body election rules may differ by state.',
 'verified',
 'We checked the Election Commission of India’s consolidated NOTA instructions dated 7 July 2023, including the section for Lok Sabha and State Legislative Assembly elections. This finding should not be extended to municipal or panchayat elections without checking the applicable state law and current election rules.',
 '[{"label":"Election Commission of India — Consolidated NOTA instructions, 7 July 2023","publisher":"Election Commission of India","url":"https://www.eci.gov.in/eci-backend/public/api/download?url=LMAhAK6sOPBp%2FNFF0iRfXbEB1EVSLT41NNLRjYNJJP1KivrUxbfqkDatmHy12e%2FzVx8fLfn2ReU7TfrqYobgIqxdg0HyW8WMVvPohNHrZa%2Bj25F1o8Evs67ag7KTXOND2K78nhBBo2ZnG%2Bz05%2FlnpGlnpT8ySBxzxla4KZQlM8J3d28fva%2B9%2FZ4GHLPHPZ1krvga63cWNAc3Z2VniWEzavUV0KD1HmbKEPUrQGv9sWP3CGt4KTDYAawHmWRahxo2#page=3"}]'::jsonb,
 now()
where not exists(select 1 from public.fact_checks where claim like 'For Lok Sabha and State Legislative Assembly elections%');
