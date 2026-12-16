// reports-view.js: the owner's Reports screen (Settings, admins only). Everything players reported and nobody has
// looked at yet: players, General chat messages and club notes. Done closes a report; Remove takes the message or note
// down for everyone and closes it too. The server checks is_app_admin() on every call (owner_*_reports, resolve_*).

import { esc } from './ui.js';
import { svg } from '../core/icons.js';
import { t, fmtDate, fmtTime } from '../core/i18n.js';
import { openLayer, closeLayer } from './nav.js';
import { sheetHead } from './sheet.js';
import { toast } from './effects.js';
import { haptic } from './haptics.js';
import { client } from './auth.js';

const KINDS = [
  { k: 'player', list: 'owner_player_reports', done: 'resolve_player_report' },
  { k: 'room', list: 'owner_room_reports', done: 'resolve_room_report', remove: (c, r) => c.rpc('remove_room_message', { p_id: r.message_id }) },
  { k: 'note', list: 'owner_note_reports', done: 'resolve_note_report', remove: (c, r) => c.rpc('club_note_remove', { p_id: r.note_id }) },
];

const when = (iso) => `${fmtDate(iso)} ${fmtTime(iso)}`;

export async function openReports() {
  const root = openLayer('reports');
  let tab = 'player'; let data = { player: [], room: [], note: [] }; let names = new Map();
  const c = await client();
  const who = (id) => esc(names.get(id) || t('reports.someone'));

  const row = (kind, r) => {
    const body = kind === 'player'
      ? `<b>${esc(r.reported_name || names.get(r.reported) || t('reports.someone'))}</b><span class="rp-why">${esc(r.reason || '')}</span>${r.note ? `<p>${esc(r.note)}</p>` : ''}${r.quote ? `<blockquote>${esc(r.quote)}</blockquote>` : ''}`
      : `<b>${who(r.author)}</b>${kind === 'room' && r.reason ? `<span class="rp-why">${esc(r.reason)}</span>` : ''}<blockquote>${esc(r.body || t('reports.gone'))}</blockquote>${r.removed ? `<span class="rp-why">${esc(t('reports.removed'))}</span>` : ''}`;
    return `<li class="rp-item"><div class="rp-txt">${body}<small>${esc(t('reports.by', { name: names.get(r.reporter) || t('reports.someone'), when: when(r.created_at) }))}</small></div>
      <div class="rp-acts"><button type="button" class="b2 is-cream" data-rp="done" data-k="${kind}" data-id="${r.report_id}">${esc(t('reports.done'))}</button>
      ${kind !== 'player' && !r.removed ? `<button type="button" class="b2 is-danger" data-rp="remove" data-k="${kind}" data-id="${r.report_id}">${esc(t('reports.remove'))}</button>` : ''}</div></li>`;
  };

  const draw = () => {
    const rows = data[tab];
    root.innerHTML = `<div class="modal-backdrop" data-rp-close></div>
      <div class="modal rp-modal" role="dialog" aria-modal="true" aria-labelledby="rp-h">
        ${sheetHead({ title: esc(t('reports.title')), id: 'rp-h', closeAttr: 'data-rp-close' })}
        <div class="modal-body">
          <div class="rp-tabs" role="tablist">${KINDS.map(({ k }) => `<button type="button" role="tab" aria-selected="${k === tab}" data-rp="tab" data-k="${k}">${esc(t(`reports.tab.${k}`))}${data[k].length ? ` <i>${data[k].length}</i>` : ''}</button>`).join('')}</div>
          ${rows.length ? `<ol class="rp-list">${rows.map((r) => row(tab, r)).join('')}</ol>` : `<p class="rp-none">${svg('check')} ${esc(t('reports.none'))}</p>`}
        </div>
      </div>`;
  };

  const load = async () => {
    const got = await Promise.all(KINDS.map(({ list }) => c.rpc(list)));
    const bad = got.find((g) => g.error);
    if (bad) throw bad.error;
    KINDS.forEach(({ k }, i) => { data[k] = got[i].data || []; });
    const ids = [...new Set(Object.values(data).flat().flatMap((r) => [r.reporter, r.author, r.reported]).filter(Boolean))];
    if (ids.length) {
      const { data: ps } = await c.from('profiles').select('id, display_name, username').in('id', ids);
      names = new Map((ps || []).map((p) => [p.id, p.display_name || (p.username ? `@${p.username}` : '')]));
    }
  };

  root.onclick = async (e) => {
    if (e.target.closest('[data-rp-close]')) { closeLayer(root); return; }
    const b = e.target.closest('[data-rp]');
    if (!b) return;
    const kind = KINDS.find((x) => x.k === b.dataset.k);
    if (b.dataset.rp === 'tab') { tab = kind.k; haptic('tick'); draw(); return; }
    const r = data[kind.k].find((x) => String(x.report_id) === b.dataset.id);
    if (!r) return;
    b.disabled = true;
    try {
      if (b.dataset.rp === 'remove') { const { error } = await kind.remove(c, r); if (error) throw error; }
      const { error } = await c.rpc(kind.done, { p_id: r.report_id });
      if (error) throw error;
      data[kind.k] = data[kind.k].filter((x) => x !== r);
      haptic('tick'); toast(esc(t(b.dataset.rp === 'remove' ? 'reports.removedToast' : 'reports.doneToast')), { icon: svg('check') });
      draw();
    } catch (err) {
      console.error(err); b.disabled = false; toast(esc(t('reports.fail')), { icon: svg('warn') });
    }
  };

  root.innerHTML = `<div class="modal-backdrop" data-rp-close></div><div class="modal rp-modal" role="dialog" aria-modal="true" aria-busy="true"><p class="rp-none">${esc(t('reports.loading'))}</p></div>`;
  try { await load(); draw(); } catch (err) { console.error(err); root.querySelector('.rp-none').textContent = t('reports.fail'); }
}
