-- Supabase only. Run after schema.sql; replace PROJECT_REF first.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('videos','videos',false,31457280,array['video/mp4','video/webm']) on conflict(id) do nothing;
create extension if not exists pg_cron;
create extension if not exists pg_net;
insert into config values
 ('cron', replace(gen_random_uuid()::text||gen_random_uuid()::text,'-','')),
 ('code', upper(substr(replace(gen_random_uuid()::text,'-',''),1,8))) on conflict do nothing;
select cron.schedule('plusone-tick','*/10 * * * *',$$
 select net.http_post(url:='https://PROJECT_REF.supabase.co/functions/v1/plusone',
  headers:=jsonb_build_object('content-type','application/json','x-cron',(select v from public.config where k='cron')),
  body:='{"a":"tick"}'::jsonb) $$);
