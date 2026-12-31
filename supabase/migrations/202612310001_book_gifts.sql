-- The app verifies the account and the entire staged book before publication.
-- No client role can query the snapshot or call any of these functions.
create table dt_private.book_gifts (
  token uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.dt_profiles(id) on delete cascade,
  title text not null check(char_length(title) between 1 and 120),
  created_at timestamptz not null default now(),
  expires_at timestamptz,
  password_hash text,
  attempts int not null default 0,
  window_start timestamptz not null default now(),
  parts integer not null check(parts between 2 and 13)
);
create index dt_gift_owner on dt_private.book_gifts(owner_id);
create index dt_gift_expiry on dt_private.book_gifts(expires_at);
create table dt_private.book_gift_parts (
  gift_id uuid references dt_private.book_gifts(token) on delete cascade,
  part integer not null,
  payload bytea not null,
  primary key (gift_id,part)
);
revoke all on dt_private.book_gifts,dt_private.book_gift_parts from public,anon,authenticated;

create function public.dt_publish_book_gift(actor uuid, transfer uuid, digests text[], label text, days int, passcode text)
returns uuid language plpgsql security definer set search_path='' as $$
declare
  gift uuid;
  n integer:=cardinality(digests);
begin
  perform pg_advisory_xact_lock(hashtextextended(actor::text,88470));
  if not exists(select 1 from public.dt_profiles where id=actor and deleting_at is null) then
    raise exception 'Account unavailable' using errcode='42501';
  end if;
  delete from dt_private.book_gifts where expires_at<=now();
  if (select count(*) from dt_private.book_gifts where owner_id=actor)>=10 then
    raise exception 'Gift quota reached' using errcode='54000';
  end if;
  if n not between 2 and 13 or days not in (0,1,7,30,90) or days is null then
    raise exception 'Invalid gift' using errcode='22023';
  end if;
  insert into dt_private.book_gifts(owner_id,title,parts,expires_at,password_hash)
    values(actor,label,n,case when days>0 then now()+make_interval(days=>days) end,passcode)
    returning token into gift;
  insert into dt_private.book_gift_parts(gift_id,part,payload)
    select gift,part,decode(content,'base64') from dt_private.cloud_chunks
    where owner_id=actor and transfer_id=transfer and expires_at>now() and part between 0 and n-1
      and encode(sha256(decode(content,'base64')),'hex')=digests[part+1];
  if (select count(*) from dt_private.book_gift_parts where gift_id=gift)<>n then
    raise exception 'Incomplete gift' using errcode='22023';
  end if;
  delete from dt_private.cloud_chunks where owner_id=actor and transfer_id=transfer;
  return gift;
end $$;

create function public.dt_manage_book_gifts(actor uuid, remove_token uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
begin
  if not exists(select 1 from public.dt_profiles where id=actor and deleting_at is null) then
    raise exception 'Account unavailable' using errcode='42501';
  end if;
  delete from dt_private.book_gifts where owner_id=actor and (token=remove_token or expires_at<=now());
  return coalesce((select jsonb_agg(jsonb_build_object('token',token,'title',title,'created',created_at,
    'expires',expires_at,'locked',password_hash is not null) order by created_at desc)
    from dt_private.book_gifts where owner_id=actor),'[]'::jsonb);
end $$;

-- Reserve a password check before doing expensive work in the app server.
create function public.dt_book_gift_access(link uuid, attempt boolean)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  g dt_private.book_gifts;
begin
  select * into g from dt_private.book_gifts where token=link for update;
  if not found then return null; end if;
  if g.expires_at<=now() then
    delete from dt_private.book_gifts where token=link;
    return null;
  end if;
  if not exists(select 1 from public.dt_profiles where id=g.owner_id and deleting_at is null) then return null; end if;
  if g.password_hash is not null then
    if not attempt then return '{"locked":true}'::jsonb; end if;
    if g.window_start<=now()-interval '5 minutes' then
      g.attempts:=0;
      g.window_start:=now();
    end if;
    if g.attempts>=8 then return '{"limited":true}'::jsonb; end if;
    update dt_private.book_gifts set attempts=g.attempts+1,window_start=g.window_start where token=link;
  end if;
  return jsonb_build_object('parts',g.parts,'verifier',g.password_hash);
end $$;

create function public.dt_book_gift_part(link uuid, ordinal int)
returns text language plpgsql security definer set search_path='' as $$
begin
  -- Only the service that has checked the password can request part zero.
  if ordinal=0 then
    update dt_private.book_gifts set attempts=0 where token=link and attempts>0;
  end if;
  return (select replace(encode(c.payload,'base64'),E'\n','') from dt_private.book_gift_parts c
    join dt_private.book_gifts g on g.token=c.gift_id join public.dt_profiles p on p.id=g.owner_id
    where g.token=link and c.part=ordinal and p.deleting_at is null and (g.expires_at is null or g.expires_at>now()));
end $$;

revoke all on function public.dt_publish_book_gift(uuid,uuid,text[],text,int,text),
  public.dt_manage_book_gifts(uuid,uuid),public.dt_book_gift_access(uuid,boolean),public.dt_book_gift_part(uuid,int)
  from public,anon,authenticated;
grant execute on function public.dt_publish_book_gift(uuid,uuid,text[],text,int,text),
  public.dt_manage_book_gifts(uuid,uuid),public.dt_book_gift_access(uuid,boolean),public.dt_book_gift_part(uuid,int)
  to service_role;
