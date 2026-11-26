begin;

-- Apply the entire order in one transaction using the caller's existing RLS.
create function public.reorder_pages(expected_ids text[], ordered_ids text[])
returns void
language plpgsql security invoker set search_path = ''
as $$
declare
  current_ids text[];
begin
  if not private.is_admin() then
    raise exception using errcode = '42501', message = 'Administrative access required';
  end if;

  lock table public.pages in share row exclusive mode;
  select coalesce(array_agg(id order by display_order, slug), array[]::text[])
    into current_ids
    from public.pages;

  if current_ids is distinct from expected_ids then
    raise exception using errcode = '40001', message = 'Page order has changed';
  end if;

  if ordered_ids is null or cardinality(ordered_ids) <> cardinality(current_ids)
    or not (ordered_ids @> current_ids) then
    raise exception using errcode = '22023', message = 'Invalid page order';
  end if;

  update public.pages as page
    set display_order = position.ordinality::integer
    from unnest(ordered_ids) with ordinality as position(id, ordinality)
    where page.id = position.id and page.display_order <> position.ordinality;
end;
$$;

revoke all on function public.reorder_pages(text[], text[]) from public, anon, authenticated;
grant execute on function public.reorder_pages(text[], text[]) to authenticated;

commit;
