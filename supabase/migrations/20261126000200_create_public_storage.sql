begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('portal-public', 'portal-public', true, 20971520,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif', 'application/pdf']);

-- The public file endpoint serves files by URL; API listing and mutations are admin-only.
create policy portal_public_admin_manage on storage.objects for all to authenticated
  using (bucket_id = 'portal-public' and (select private.is_admin()))
  with check (bucket_id = 'portal-public' and (select private.is_admin()));

commit;
