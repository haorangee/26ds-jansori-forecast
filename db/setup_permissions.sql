-- Supabase 권한 설정 (schema.sql 실행 뒤 한 번 실행)
-- SQL Editor로 직접 만든 테이블은 API용 계정(service_role)에 권한이 자동으로 안 붙을 수 있다.
-- 서버는 secret 키(service_role)로만 접속하므로 service_role에만 권한을 준다.

-- 1) 서버 전용 계정에 public 스키마 권한
grant usage on schema public to service_role;
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;

-- 2) 모든 테이블에 행 단위 보안(RLS) 켜기: publishable 키로는 아무것도 못 읽게 막는다
--    (service_role은 RLS를 무시하므로 서버 동작에는 영향 없음)
do $$ declare t record; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t.tablename);
  end loop;
end $$;
