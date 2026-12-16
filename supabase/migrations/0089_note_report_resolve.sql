-- 0089_note_report_resolve.sql: the owner's Reports screen can close a club-note report, like the other two kinds.
create or replace function public.resolve_note_report(p_id bigint) returns void language sql security definer set search_path = public as $$
  update public.club_note_reports set resolved_at = now() where id = p_id and public.is_app_admin();
$$;
revoke all on function public.resolve_note_report(bigint) from public, anon;
grant execute on function public.resolve_note_report(bigint) to authenticated;
