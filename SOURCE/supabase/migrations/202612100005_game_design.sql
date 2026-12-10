begin;

alter table public.learning_projects add column if not exists design jsonb not null default '{}'::jsonb;

create or replace function public.save_learning_project_v2(p_id uuid,p_idea text,p_step integer,p_won boolean,p_messages jsonb,p_version integer,p_design jsonb)
returns public.learning_projects language plpgsql security definer set search_path='' as $$
declare result public.learning_projects; revision jsonb; field_name text; minimum integer; maximum integer; previous integer=0;
begin
  if auth.uid() is null or not public.has_verified_account() then raise exception 'Verified account required' using errcode='42501'; end if;
  if p_design is null or jsonb_typeof(p_design)<>'object' or octet_length(p_design::text)>160000 then raise exception 'Invalid game design'; end if;
  if p_design<>'{}'::jsonb then
    if jsonb_typeof(p_design->'revisions') is distinct from 'array' then raise exception 'Invalid design revisions'; end if;
    if jsonb_array_length(p_design->'revisions') not between 1 and 20 then raise exception 'Design revision limit'; end if;
    for revision in select * from jsonb_array_elements(p_design->'revisions') loop
      if jsonb_typeof(revision)<>'object' or jsonb_typeof(revision->'version') is distinct from 'number'
        or coalesce(revision->>'version','') !~ '^[1-9][0-9]{0,8}$' then raise exception 'Invalid design version'; end if;
      if (revision->>'version')::integer<=previous then raise exception 'Invalid design version order'; end if;
      previous=(revision->>'version')::integer;
      if coalesce(revision->>'status','') not in ('draft','approved')
        or jsonb_typeof(revision->'idea') is distinct from 'string' or char_length(btrim(revision->>'idea')) not between 2 and 600
        or jsonb_typeof(revision->'createdAt') is distinct from 'string'
        or coalesce(revision->>'createdAt','') !~ '^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$'
        or jsonb_typeof(revision->'spec') is distinct from 'object' then raise exception 'Invalid design revision'; end if;
      for field_name,minimum,maximum in select * from (values ('title',2,80),('genre',2,80),('goal',5,400),('mechanics',5,600),('audience',2,160),('scope',5,400)) as limits(field_name,minimum,maximum) loop
        if jsonb_typeof(revision->'spec'->field_name) is distinct from 'string'
          or char_length(btrim(revision->'spec'->>field_name)) not between minimum and maximum then raise exception 'Invalid design field: %',field_name; end if;
      end loop;
    end loop;
    if p_design->'revisions'->-1->>'idea' is distinct from btrim(p_idea) then raise exception 'Design idea mismatch'; end if;
  end if;
  select * into result from public.save_learning_project(p_id,p_idea,p_step,p_won,p_messages,p_version);
  update public.learning_projects set design=p_design where id=result.id returning * into result;
  return result;
end;
$$;
revoke all on function public.save_learning_project_v2(uuid,text,integer,boolean,jsonb,integer,jsonb) from public,anon;
grant execute on function public.save_learning_project_v2(uuid,text,integer,boolean,jsonb,integer,jsonb) to authenticated;
notify pgrst,'reload schema';
commit;
