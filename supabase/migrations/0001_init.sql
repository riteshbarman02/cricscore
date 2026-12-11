-- Turf Cricket Scorer: initial schema (see docs/PLAN.md, section 5).
-- Run in the Supabase SQL editor, or with the Supabase CLI: supabase db push
--
-- Access model: the browser may only READ the public tables (needed for Realtime).
-- Every write goes through the Next.js server using the service role key.

create extension if not exists pgcrypto;

create table players (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  nickname text,
  photo_url text,
  batting_style text check (batting_style in ('RHB', 'LHB')),
  bowling_style text check (bowling_style in ('pace', 'spin', 'none')) default 'none',
  role text not null check (role in ('batter', 'bowler', 'all-rounder', 'keeper')) default 'batter',
  skill_rating numeric(3, 1) not null default 5 check (skill_rating between 1 and 10),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table seasons (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  start_date date,
  end_date date,
  is_current boolean not null default false
);

create table match_days (
  id uuid primary key default gen_random_uuid(),
  season_id uuid references seasons (id) on delete set null,
  date date not null default current_date,
  venue text,
  notes text
);

create table attendance (
  match_day_id uuid not null references match_days (id) on delete cascade,
  player_id uuid not null references players (id) on delete cascade,
  status text not null check (status in ('in', 'out', 'maybe')) default 'in',
  primary key (match_day_id, player_id)
);

create table teams (
  id uuid primary key default gen_random_uuid(),
  match_day_id uuid not null references match_days (id) on delete cascade,
  name text not null,
  color text not null default '#2fb8f0',
  captain_id uuid references players (id) on delete set null,
  rating_total numeric(6, 1) not null default 0
);

create table team_players (
  team_id uuid not null references teams (id) on delete cascade,
  player_id uuid not null references players (id) on delete cascade,
  primary key (team_id, player_id)
);

create table matches (
  id uuid primary key default gen_random_uuid(),
  match_day_id uuid references match_days (id) on delete set null,
  team_a_id uuid not null references teams (id),
  team_b_id uuid not null references teams (id),
  overs int not null default 6 check (overs between 1 and 50),
  players_per_side int not null default 8,
  ball_type text not null default 'tennis',
  rules jsonb not null default '{}'::jsonb,
  toss_winner_id uuid references teams (id),
  toss_decision text check (toss_decision in ('bat', 'bowl')),
  status text not null default 'scheduled'
    check (status in ('scheduled', 'live', 'innings_break', 'completed', 'abandoned')),
  public_code text not null unique,
  result_text text,
  winner_team_id uuid references teams (id),
  potm_player_id uuid references players (id),
  created_at timestamptz not null default now()
);

-- PIN hash and scorer lock live apart from `matches` so anonymous readers never see them.
create table match_secrets (
  match_id uuid primary key references matches (id) on delete cascade,
  scorer_pin_hash text not null,
  scorer_session_id text,
  pin_attempts int not null default 0,
  pin_window_started_at timestamptz
);

create table innings (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references matches (id) on delete cascade,
  number int not null check (number between 1 and 4),
  batting_team_id uuid not null references teams (id),
  bowling_team_id uuid not null references teams (id),
  target int,
  is_closed boolean not null default false,
  unique (match_id, number)
);

-- Balls and events share one increasing `seq` per innings; the engine merges them in order.
create table balls (
  id uuid primary key default gen_random_uuid(),
  innings_id uuid not null references innings (id) on delete cascade,
  seq int not null,
  runs_bat int not null default 0 check (runs_bat between 0 and 7),
  extra_type text not null default 'none'
    check (extra_type in ('none', 'wide', 'no_ball', 'bye', 'leg_bye', 'penalty')),
  extra_runs int not null default 0 check (extra_runs between 0 and 12),
  wicket_type text,
  dismissed_player_id uuid references players (id),
  fielder_id uuid references players (id),
  striker_id uuid references players (id),
  non_striker_id uuid references players (id),
  bowler_id uuid references players (id),
  shot_zone int,
  created_at timestamptz not null default now(),
  edited_at timestamptz,
  unique (innings_id, seq)
);

create table match_events (
  id uuid primary key default gen_random_uuid(),
  innings_id uuid not null references innings (id) on delete cascade,
  seq int not null,
  type text not null check (type in ('openers', 'new_batter', 'new_bowler', 'swap_strike', 'innings_end')),
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (innings_id, seq)
);

create table player_match_stats (
  player_id uuid not null references players (id) on delete cascade,
  match_id uuid not null references matches (id) on delete cascade,
  runs int not null default 0,
  balls int not null default 0,
  fours int not null default 0,
  sixes int not null default 0,
  was_out boolean not null default false,
  wickets int not null default 0,
  overs_bowled numeric(4, 1) not null default 0,
  runs_conceded int not null default 0,
  maidens int not null default 0,
  catches int not null default 0,
  run_outs int not null default 0,
  stumpings int not null default 0,
  mvp_points numeric(6, 1) not null default 0,
  primary key (player_id, match_id)
);

create index balls_innings_seq on balls (innings_id, seq);
create index events_innings_seq on match_events (innings_id, seq);
create index player_match_stats_player on player_match_stats (player_id);

-- Row Level Security: anonymous and signed-in browsers can only read. No write policies exist,
-- so only the service role (used on the server) can insert, update or delete.
alter table players enable row level security;
alter table seasons enable row level security;
alter table match_days enable row level security;
alter table attendance enable row level security;
alter table teams enable row level security;
alter table team_players enable row level security;
alter table matches enable row level security;
alter table match_secrets enable row level security; -- no policy on purpose: never readable from the browser
alter table innings enable row level security;
alter table balls enable row level security;
alter table match_events enable row level security;
alter table player_match_stats enable row level security;

create policy "public read" on players for select using (true);
create policy "public read" on seasons for select using (true);
create policy "public read" on match_days for select using (true);
create policy "public read" on attendance for select using (true);
create policy "public read" on teams for select using (true);
create policy "public read" on team_players for select using (true);
create policy "public read" on matches for select using (true);
create policy "public read" on innings for select using (true);
create policy "public read" on balls for select using (true);
create policy "public read" on match_events for select using (true);
create policy "public read" on player_match_stats for select using (true);

-- Realtime: viewers subscribe to these.
alter publication supabase_realtime add table balls, match_events, matches, innings;
