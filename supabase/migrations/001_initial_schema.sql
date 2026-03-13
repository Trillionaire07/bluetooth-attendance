-- ============================================================
-- Bluetooth Proximity Attendance System — Initial Schema
-- ============================================================

-- 1. USERS TABLE
-- Extends Supabase auth.users with role and Bluetooth device ID.
create table public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null default '',
  role text not null check (role in ('faculty', 'student')),
  bluetooth_device_id text unique,
  created_at timestamptz not null default now()
);

alter table public.users enable row level security;

-- Users can read their own row
create policy "Users can read own profile"
  on public.users for select
  using (auth.uid() = id);

-- Users can update their own row (e.g. save Bluetooth device ID)
create policy "Users can update own profile"
  on public.users for update
  using (auth.uid() = id);

-- Faculty can read all users (for roster)
create policy "Faculty can read all users"
  on public.users for select
  using (
    exists (
      select 1 from public.users u
      where u.id = auth.uid() and u.role = 'faculty'
    )
  );

-- 2. SESSIONS TABLE
-- Faculty creates attendance sessions with a 4-digit PIN.
create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  faculty_id uuid not null references public.users(id) on delete cascade,
  room_name text not null,
  is_active boolean not null default true,
  session_pin text not null check (length(session_pin) = 4),
  created_at timestamptz not null default now()
);

alter table public.sessions enable row level security;

-- Faculty can manage their own sessions
create policy "Faculty can manage own sessions"
  on public.sessions for all
  using (auth.uid() = faculty_id);

-- Students can read active sessions (to check in)
create policy "Students can read active sessions"
  on public.sessions for select
  using (is_active = true);

-- 3. ATTENDANCE TABLE
-- Records each student check-in with RSSI signal strength.
create table public.attendance (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.users(id) on delete cascade,
  session_id uuid not null references public.sessions(id) on delete cascade,
  status text not null default 'present' check (status in ('present', 'manual_override')),
  rssi_strength integer,
  timestamp timestamptz not null default now(),
  -- Prevent duplicate check-ins per student per session
  unique (student_id, session_id)
);

alter table public.attendance enable row level security;

-- Students can insert their own attendance
create policy "Students can insert own attendance"
  on public.attendance for insert
  with check (auth.uid() = student_id);

-- Students can read their own attendance
create policy "Students can read own attendance"
  on public.attendance for select
  using (auth.uid() = student_id);

-- Faculty can read attendance for their sessions
create policy "Faculty can read session attendance"
  on public.attendance for select
  using (
    exists (
      select 1 from public.sessions s
      where s.id = session_id and s.faculty_id = auth.uid()
    )
  );

-- Faculty can insert attendance (manual override)
create policy "Faculty can insert manual attendance"
  on public.attendance for insert
  with check (
    exists (
      select 1 from public.sessions s
      where s.id = session_id and s.faculty_id = auth.uid()
    )
  );

-- 4. INDEXES
create index idx_sessions_faculty on public.sessions(faculty_id);
create index idx_sessions_active on public.sessions(is_active) where is_active = true;
create index idx_attendance_session on public.attendance(session_id);
create index idx_attendance_student on public.attendance(student_id);

-- 5. REALTIME
-- Enable realtime for attendance (faculty sees live check-ins)
alter publication supabase_realtime add table public.attendance;
alter publication supabase_realtime add table public.sessions;

-- 6. FUNCTION: Prevent same Bluetooth ID on two accounts
create or replace function public.check_bluetooth_uniqueness()
returns trigger as $$
begin
  if NEW.bluetooth_device_id is not null then
    if exists (
      select 1 from public.users
      where bluetooth_device_id = NEW.bluetooth_device_id
        and id != NEW.id
    ) then
      raise exception 'This Bluetooth device is already registered to another account.';
    end if;
  end if;
  return NEW;
end;
$$ language plpgsql security definer;

create trigger trg_bluetooth_uniqueness
  before insert or update on public.users
  for each row execute function public.check_bluetooth_uniqueness();
