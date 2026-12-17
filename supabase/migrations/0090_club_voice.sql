-- 0090_club_voice.sql: the club room's voice chat (js/app/voice.js) sets up its calls on a private Realtime channel,
-- club-voice:<club id>. Only signed-in members of that club may listen on it or send to it (broadcast and presence).
-- The audio itself goes phone to phone and never touches the server.
do $$ begin
  if exists (select 1 from pg_namespace where nspname = 'realtime') and to_regclass('realtime.messages') is not null then
    execute $p$drop policy if exists "club voice: members read" on realtime.messages$p$;
    execute $p$drop policy if exists "club voice: members send" on realtime.messages$p$;
    execute $p$create policy "club voice: members read" on realtime.messages for select to authenticated
      using (realtime.messages.extension in ('broadcast', 'presence') and realtime.topic() = 'club-voice:' || public.my_club_id()::text)$p$;
    execute $p$create policy "club voice: members send" on realtime.messages for insert to authenticated
      with check (realtime.messages.extension in ('broadcast', 'presence') and realtime.topic() = 'club-voice:' || public.my_club_id()::text)$p$;
  end if;
end $$;
