// club-social-view.js: what the club does together in its room: the whiteboard, saying something, and False start.
// (Chess is chess-view.js.)

import { esc } from './ui.js';
import { svg } from '../core/icons.js';
import { t, fmtNum } from '../core/i18n.js';
import { toast, playAccept } from './effects.js';
import { haptic } from './haptics.js';
import { clubSheet, say } from './club-sheet.js';
import { ago } from './club-base-view.js';
import { clubNotes, addNote, removeNote, reportNote, clubStarts, putStart, myId, notesSeen } from './club-base-state.js';
import { clubLead } from './clubs-state.js';
import { talk } from './club-talk.js';

// ---- the whiteboard ---------------------------------------------------------------------------

const NOTE_MAX = 140;
export function openWhiteboard() {
  let notes = null;
  const s = clubSheet('club-notes', { title: esc(t('clubBase.board.title')), cls: 'cb-white',
    onTap: (act, b) => {
      const id = Number(b.dataset.v);
      if (act === 'remove') return removeNote(id).then((n) => { notes = n; haptic('tick'); draw(); });
      if (act === 'report' && confirm(t('clubBase.board.reportSure'))) return reportNote(id).then((n) => { notes = n; toast(esc(t('clubBase.board.reported')), { icon: svg('flag') }); draw(); });
      return null;
    },
    onSubmit: async (f) => {
      notes = await addNote(f.body.value, !!f.pin?.checked);
      haptic('success'); playAccept(); f.reset(); draw();
    } });
  // the form is drawn once, so what you're typing stays when the notes are drawn again
  s.draw(`<form class="cb-card cb-write" autocomplete="off"><textarea name="body" rows="2" maxlength="${NOTE_MAX}" required placeholder="${esc(t('clubBase.board.ph'))}" aria-label="${esc(t('clubBase.board.ph'))}"></textarea>
      <div>${clubLead() ? `<label><input type="checkbox" name="pin"> ${svg('pin')} ${esc(t('clubBase.board.pin'))}</label>` : '<span></span>'}<button type="submit" class="b2">${esc(t('clubBase.board.add'))}</button></div></form>
    <ul class="cb-notes" aria-live="polite"><li class="cb-none">${esc(t('club.f.loading'))}</li></ul>`);
  const list = s.root.querySelector('.cb-notes');
  const paper = (n) => {
    const mine = n.user_id === myId();
    return `<li class="cb-paper${n.pinned ? ' is-pin' : ''}">${n.pinned ? `<i>${svg('pin')}</i>` : ''}<p>${esc(n.body)}</p>
      <small><b>${esc(n.name)}</b> · ${esc(ago(n.at))}</small>
      <span>${mine ? '' : `<button type="button" data-cb="report" data-v="${n.id}" aria-label="${esc(t('clubBase.board.report'))}">${svg('flag')}</button>`}${mine || clubLead() ? `<button type="button" data-cb="remove" data-v="${n.id}" aria-label="${esc(t('clubBase.board.remove'))}">${svg('trash')}</button>` : ''}</span></li>`;
  };
  const draw = () => { if (s.open()) list.innerHTML = notes.length ? notes.map(paper).join('') : `<li class="cb-none">${esc(t('clubBase.board.none'))}</li>`; };
  clubNotes().then((n) => { notes = n; notesSeen(n); draw(); }).catch((e) => { list.innerHTML = ''; say(e); });
}

// ---- saying something: it stands over your head, and in the club chat -------------------------------

export function openSay() {
  const send = async (text) => {
    const err = await talk(text);
    if (err) { haptic('refuse'); toast(esc(/^club:/.test(err) ? t('club.err.not_member') : err), { icon: svg('warn') }); return; }
    haptic('tick'); s.close();
  };
  const s = clubSheet('club-say', { title: esc(t('clubBase.say.title')), onTap: (act, b) => (act === 'say' ? send(b.textContent.trim()) : null), onSubmit: (f) => send(f.text.value) });
  s.draw(`<div class="cb-quick">${[1, 2, 3, 4, 5, 6].map((n) => `<button type="button" data-cb="say">${esc(t(`clubBase.say.q${n}`))}</button>`).join('')}</div>
    <form class="cb-talk" autocomplete="off"><input name="text" maxlength="200" required enterkeyhint="send" placeholder="${esc(t('clubBase.say.ph'))}" aria-label="${esc(t('clubBase.say.ph'))}"><button type="submit" class="b2">${esc(t('clubBase.say.send'))}</button></form>
    <p class="cb-note">${esc(t('clubBase.say.note'))}</p>`);
}

// ---- False start: three red lights, then green ------------------------------------------------------

const TOO_FAST = 100;   // under a tenth of a second nobody is reacting
export function openFalseStart() {
  let state = 'idle'; let lit = 0; let timers = []; let greenAt = 0; let last = null; let best = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const stop = () => { timers.forEach(clearTimeout); timers = []; };
  const s = clubSheet('club-start', { title: esc(t('clubBase.start.title')), onClose: stop });
  s.draw(`<button type="button" class="cb-track"><span class="cb-lamps" aria-hidden="true"><i></i><i></i><i></i></span><b aria-live="assertive"></b><small></small></button>
    <section class="cb-card"><h3>${esc(t('clubBase.start.best'))}</h3><ol class="cb-rank" data-best></ol></section>`);
  const pad = s.root.querySelector('.cb-track'); const lamps = [...pad.querySelectorAll('.cb-lamps i')];
  const draw = () => {
    pad.dataset.state = state;
    lamps.forEach((l, i) => l.classList.toggle('is-on', state === 'green' || i < lit));
    pad.querySelector('b').textContent = { idle: t('clubBase.start.go'), red: t('clubBase.start.wait'), green: t('clubBase.start.now'), false: t('clubBase.start.false'), done: `${last} ms` }[state];
    pad.querySelector('small').textContent = state === 'idle' ? t('clubBase.start.how') : ['false', 'done'].includes(state) ? t('clubBase.start.again') : '';
  };
  const drawBest = () => {
    const ol = s.root.querySelector('[data-best]'); if (!ol) return;
    ol.innerHTML = best.length ? best.map((r, i) => `<li class="${r.user_id === myId() ? 'is-me' : ''}"><span class="cb-n data-num">${i + 1}</span><b>${esc(r.name)}</b><em class="data-num">${fmtNum(r.ms)} ms</em></li>`).join('') : `<li class="cb-none">${esc(t('clubBase.start.none'))}</li>`;
  };
  const begin = () => {
    state = 'red'; lit = 0; greenAt = 0; draw();
    for (let i = 1; i <= 3; i++) later(() => { lit = i; haptic('tick'); draw(); }, i * 600);
    // green after a wait nobody can count on; the clock starts with the frame that shows it
    later(() => { state = 'green'; draw(); requestAnimationFrame((now) => { greenAt = now; }); }, 2500 + Math.random() * 2600);
  };
  const hit = (at) => {
    if (state === 'red') { stop(); state = 'false'; haptic('refuse'); draw(); return; }
    if (state !== 'green') { begin(); return; }
    const ms = greenAt ? Math.round(at - greenAt) : 0;
    if (ms < TOO_FAST) { state = 'false'; haptic('refuse'); draw(); return; }
    last = ms; state = 'done'; haptic('success'); draw();
    if (ms <= 3000) putStart(ms).then((b) => { best = b; drawBest(); }).catch(say);
  };
  pad.addEventListener('pointerdown', (e) => { e.preventDefault(); hit(e.timeStamp); });
  pad.addEventListener('click', (e) => { if (e.detail === 0) hit(e.timeStamp); });   // a keyboard, or a screen reader's tap
  draw(); drawBest();
  clubStarts().then((b) => { best = b; drawBest(); }).catch(say);
}
