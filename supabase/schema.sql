-- 망고하다 웹사이트 DB 셋업
-- Supabase 프로젝트 생성 후 SQL Editor에서 전체를 한 번에 실행하세요.

-- 1. 확장 기능
create extension if not exists pgcrypto;

-- 2. 관리자 테이블 (RLS로 외부 접근 완전 차단)
create table public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.admins enable row level security;
-- 정책을 의도적으로 추가하지 않음 -> anon/authenticated 누구도 직접 조회/수정 불가능

-- 3. is_admin() 함수 (모든 admin 정책에서 재사용)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- 4. updated_at 자동 갱신 트리거 함수
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 5. notices 테이블
create table public.notices (
  id           uuid primary key default gen_random_uuid(),
  title        text not null,
  content      text not null,
  is_published boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

alter table public.notices enable row level security;

create trigger trg_notices_updated_at
  before update on public.notices
  for each row execute function public.set_updated_at();

-- 공개: published된 공지만 조회 가능
create policy "notices_select_published"
  on public.notices for select
  to anon, authenticated
  using (is_published = true);

-- 관리자: 전체 CRUD
create policy "notices_admin_all"
  on public.notices for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

grant select on public.notices to anon, authenticated;
grant insert, update, delete on public.notices to authenticated;

-- 6. inquiries 테이블
create table public.inquiries (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  phone         text not null,
  password_hash text not null,
  title         text not null,
  content       text not null,
  answer        text,
  is_answered   boolean not null default false,
  created_at    timestamptz not null default now(),
  answered_at   timestamptz
);

alter table public.inquiries enable row level security;

-- 관리자만 직접 테이블 접근 가능 (anon은 정책 자체가 없으므로 전부 차단)
create policy "inquiries_admin_all"
  on public.inquiries for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- anon은 테이블 권한 자체를 부여하지 않음 (모든 접근은 RPC를 통해서만)
revoke all on public.inquiries from anon;
grant select, insert, update, delete on public.inquiries to authenticated;

-- 7. RPC: 문의 등록 (비밀번호 서버측 해시)
create or replace function public.submit_inquiry(
  p_name     text,
  p_phone    text,
  p_password text,
  p_title    text,
  p_content  text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  if length(p_password) < 4 then
    raise exception 'password too short';
  end if;
  if coalesce(trim(p_name), '') = '' or coalesce(trim(p_title), '') = '' or coalesce(trim(p_content), '') = '' then
    raise exception 'missing required field';
  end if;

  insert into public.inquiries (name, phone, password_hash, title, content)
  values (p_name, p_phone, crypt(p_password, gen_salt('bf', 10)), p_title, p_content)
  returning id into v_id;

  return v_id;
end;
$$;

grant execute on function public.submit_inquiry(text, text, text, text, text) to anon, authenticated;

-- 8. RPC: 이름+비밀번호로 문의 조회 (id 파라미터 없음 -> 변조 불가)
create or replace function public.get_inquiry_by_credentials(
  p_name     text,
  p_password text
)
returns table (
  id          uuid,
  name        text,
  phone       text,
  title       text,
  content     text,
  answer      text,
  is_answered boolean,
  created_at  timestamptz,
  answered_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
begin
  return query
  select i.id, i.name, i.phone, i.title, i.content, i.answer, i.is_answered, i.created_at, i.answered_at
  from public.inquiries i
  where i.name = p_name
    and i.password_hash = crypt(p_password, i.password_hash)
  limit 1;
end;
$$;

grant execute on function public.get_inquiry_by_credentials(text, text) to anon, authenticated;

-- 9. 관리자 등록 (수동 단계)
-- Authentication > Users 에서 관리자 계정을 생성한 뒤, 그 사용자의 UUID로 아래를 실행하세요.
-- insert into public.admins (user_id) values ('YOUR-ADMIN-USER-UUID');
