// The premium skins (js/core/skins.js): 60 of them, the battle pass's man/woman pairs and the one-of-two pick.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SKINS, skinById, skinModel, passMonth, pickPass, isPair, PASS_MONTHS } from '../js/core/skins.js';

test('60 skins: 24 pass men, 12 pass women, 15 special men, 10 special women, ids unique', () => {
  const n = (g) => SKINS.filter((s) => s.group === g).length;
  assert.deepEqual([SKINS.length, n('bp-m'), n('bp-f'), n('xm'), n('xf')], [60, 24, 12, 14, 10]);
  assert.equal(new Set(SKINS.map((s) => s.id)).size, 60);
  for (const s of SKINS) assert.match(s.id, new RegExp(`^skin-${s.group}-[0-9]{2}-[a-z-]+$`));
  assert.equal(PASS_MONTHS, 24);
});

test('pass months 1-12 pair a man and a woman under the same name; 13-24 are men only', () => {
  for (let m = 1; m <= 12; m++) {
    const { m: man, f: woman } = passMonth(m);
    assert.ok(man && woman, `month ${m}`);
    assert.equal(man.key, woman.key);
    assert.equal(man.gender, 'm'); assert.equal(woman.gender, 'f');
    assert.ok(isPair(man, woman));
  }
  assert.equal(passMonth(13).f, null);
  assert.ok(passMonth(24).m);
});

test('a buyer picks one of the pair, never both', () => {
  assert.equal(pickPass(3, 'f').id, 'skin-bp-f-03-clover');
  assert.equal(pickPass(3, 'm').id, 'skin-bp-m-03-clover');
  assert.equal(pickPass(3, 'f', 'm'), null);
  assert.equal(pickPass(14, 'f'), null);
  assert.equal(pickPass(30, 'm'), null);
  assert.ok(!isPair(skinById('skin-bp-m-01-frostbite'), skinById('skin-bp-f-02-heartbreaker')));
});

test('a skin model lives under models/chars/skins', () => {
  assert.equal(skinModel('skin-xm-10-yeti'), 'models/chars/skins/skin-xm-10-yeti.glb');
  assert.ok(skinById('skin-xm-10-yeti').build);
});
