-- V3 corrective migration: safe schema backfill across title/name variants.
begin;
do $$ begin
 if exists(select 1 from information_schema.columns where table_schema='public' and table_name='projects' and column_name='name') then
   execute 'update public.projects set title=coalesce(nullif(title, ''''), nullif(name, ''''), ''Untitled project'') where title is null or title=''''';
 else
   update public.projects set title=coalesce(nullif(title,''),'Untitled project') where title is null or title='';
 end if;
end $$;
commit;
