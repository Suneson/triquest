import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { emoteRules, ownedEmotes, EMOTE_IDS } from '../js/core/emotes.js';

test('the server sells the same emotes at the same prices (0097 emote_rules)', () => {
  const sql = readFileSync(new URL('../supabase/migrations/0097_club_phase4.sql', import.meta.url), 'utf8');
  const json = sql.match(/function public\.emote_rules\(\)[\s\S]*?select '([^']+)'::jsonb/)[1];
  assert.deepEqual(JSON.parse(json), emoteRules());
});

test('wave is free, the rest only once bought', () => {
  assert.deepEqual(ownedEmotes([]), ['wave']);
  assert.deepEqual(ownedEmotes(['emote-dance', 'kit-x']), ['wave', 'dance']);
  assert.equal(EMOTE_IDS.length, 5);
});
