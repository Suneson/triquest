// demo.js — `?demo=1` fixture mode. Ranks, Shop and public profiles render
// realistic data with no network, so they can be screenshotted and reviewed
// offline (the build sandbox can't reach Supabase or Shopify). Nothing here is
// ever written to storage or sent anywhere; leave the flag off and it's inert.

export const isDemo = () => {
  try { return new URLSearchParams(location.search).get('demo') === '1'; } catch { return false; }
};

/** In demo mode "you" are this athlete, so the rival row and rank badge show. */
export const DEMO_ME = 'd-07';

const ATHLETES = [
  ['d-01', 'Marta Eklund', 18420, ['run', 'bike', 'swim']],
  ['d-02', 'Joaquín Herrera', 16975, ['bike', 'run']],
  ['d-03', 'Saanvi Raman', 15108, ['swim', 'run']],
  ['d-04', 'Oskar Lindqvist', 13342, ['bike']],
  ['d-05', 'Amara Okafor', 12731, ['run', 'swim']],
  ['d-06', 'Teodor Wiśniewski', 11064, ['run', 'bike', 'swim']],
  ['d-07', 'Lucía Fernández', 9876, ['run']],
  ['d-08', 'Kenji Watanabe', 8452, ['bike', 'swim']],
  ['d-09', 'Elin Bergström', 7310, ['swim']],
  ['d-10', 'Rafael Costa', 6127, ['run', 'bike']],
  ['d-11', 'Hannah Schäfer', 4985, ['run']],
  ['d-12', 'Yusuf Demir', 3268, ['bike']],
];

/** Same shape as the `leaderboard` RPC rows. The season view scales XP down. */
export function demoLeaderboard(view) {
  const k = view === 'season' ? 0.17 : 1;
  return ATHLETES.map(([user_id, display_name, xp, sports]) => ({
    user_id, display_name, xp: Math.round(xp * k), sports, avatar: null,
  }));
}

/** Same shape as the Shopify collection nodes shop.js reads. */
export function demoShop() {
  const p = (title, handle, amount) => ({
    title, handle, onlineStoreUrl: null, featuredImage: null,
    priceRange: { minVariantPrice: { amount: String(amount), currencyCode: 'EUR' } },
  });
  return [
    p('SS26 Race Singlet: Navy', 'ss26-race-singlet', 54),
    p('SS26 Tri Suit: Long Course', 'ss26-tri-suit', 189),
    p('Training Cap: Black', 'training-cap', 29),
    p('Bottle 750 ml: One of Few', 'bottle-750', 14),
    p('Merino Base Layer', 'merino-base', 79),
    p('Transition Towel', 'transition-towel', 22),
  ];
}

/** Same shape as the `public_profile` RPC: per-day counts over the last 60 days. */
export function demoPublicProfile(uid) {
  // small: a real uuid's digits made an XP no level sum could reach (the page hung working it out)
  const seed = (Number(String(uid).replace(/\D/g, '').slice(-4)) || 3) % 97 || 3;
  const days = [];
  const today = new Date();
  for (let i = 59; i >= 0; i--) {
    if ((i * 7 + seed) % 3 === 0) continue; // rest days
    const d = new Date(today); d.setDate(d.getDate() - i);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const n = 1 + ((i + seed) % 4 === 0 ? 1 : 0);
    days.push({ date: iso, n, min: n * (40 + ((i * 13 + seed) % 50)) });
  }
  const total = days.reduce((a, d) => a + d.min, 0);
  return {
    display_name: (ATHLETES.find((a) => a[0] === uid) || ATHLETES[0])[1],
    completed: days.reduce((a, d) => a + d.n, 0),
    total_km: Math.round(total * 0.21),
    total_min: total,
    dates: days.map((d) => d.date),
    days,
    // per-sport XP, so each demo athlete has a different best sport
    sport_xp: { bike: 900 + seed * 410, run: 700 + ((seed * 530) % 3900), swim: 200 + ((seed * 290) % 1700), gym: (seed * 370) % 2600 },
  };
}

/** Friends, chats and notifications for the Chat tab and the bell (same shapes as Supabase). */
export function demoSocial(now = Date.now()) {
  const ago = (min) => new Date(now - min * 60000).toISOString();
  const f = (id, name, username, status, incoming, min) => ({
    friendship_id: Number(id.slice(2)), user_id: id, display_name: name, username, avatar: null, status, incoming, created_at: ago(min),
  });
  const friends = [
    f('d-01', 'Marta Eklund', 'marta_e', 'accepted', false, 9000),
    f('d-05', 'Amara Okafor', 'amara_runs', 'accepted', true, 7000),
    f('d-08', 'Kenji Watanabe', 'kenji_w', 'accepted', false, 5000),
    f('d-03', 'Saanvi Raman', 'saanvi', 'pending', true, 30),
    f('d-10', 'Rafael Costa', 'rafa_c', 'pending', false, 600),
  ];
  let id = 100;
  const m = (from, to, body, min, read = true) => ({ id: id++, sender: from, recipient: to, body, created_at: ago(min), read_at: read ? ago(min - 1) : null });
  const messages = [
    m('d-01', DEMO_ME, 'Brick session tomorrow? 60 min bike, 20 min run.', 2900),
    m(DEMO_ME, 'd-01', 'In. 7am at the usual spot?', 2880),
    m('d-01', DEMO_ME, 'Perfect. Bring a spare tube this time 😄', 2870),
    m('d-05', DEMO_ME, 'New PR on the squat today!', 95, false),
    m('d-05', DEMO_ME, '105 kg × 5, it moved fast', 94, false),
    m(DEMO_ME, 'd-08', 'How was the long swim?', 3000),
  ].sort((a, b) => b.created_at.localeCompare(a.created_at));
  const notifications = [
    { id: 3, user_id: DEMO_ME, kind: 'friend_request', title: 'Saanvi Raman wants to be friends', body: null, data: { user_id: 'd-03', friendship_id: 3 }, created_at: ago(30), read_at: null },
    { id: 2, user_id: DEMO_ME, kind: 'friend_accepted', title: 'Kenji Watanabe accepted your friend request', body: null, data: { user_id: 'd-08' }, created_at: ago(4000), read_at: null },
    { id: 1, user_id: null, kind: 'app_update', title: 'New: chat with your friends', body: 'Add friends from Ranks or by username in the Chat tab, then message them. Gym sessions you log now earn XP without Strava.', data: {}, created_at: ago(60), read_at: null },
  ];
  return { me: { id: DEMO_ME, username: 'lucia_f' }, friends, messages, notifications };
}

/** The General room for ?demo=1: same shapes as room_messages and room_authors(). */
export function demoRoom(now = Date.now()) {
  const ago = (min) => new Date(now - min * 60000).toISOString();
  const handle = { 'd-01': 'marta_e', 'd-02': 'joaco', 'd-03': 'saanvi', 'd-04': 'oskar_l', 'd-05': 'amara_runs', 'd-06': 'teo_w',
    'd-07': 'lucia_f', 'd-08': 'kenji_w', 'd-09': 'elin_b', 'd-10': 'rafa_c', 'd-11': 'hannah_s', 'd-12': 'yusuf_d' };
  const authors = ATHLETES.map(([user_id, display_name, xp]) => ({ user_id, display_name, username: handle[user_id], avatar: null, xp }));
  const lines = [
    ['d-02', 'Anyone racing the Valencia half in December?', 300],
    ['d-01', 'Me. Target is sub 1:35, legs permitting.', 296],
    ['d-06', 'Same here. First time on that course.', 290],
    ['d-09', 'Pool was empty at 6am, best set in weeks.', 240],
    ['d-04', 'Long ride Sunday, 120 km, easy pace. Who is in?', 200],
    ['d-10', 'Count me in if it stays dry.', 196],
    ['d-12', 'Is it normal for the gym timer to keep going when I close the app? It stopped when I tapped Finish.', 150],
    ['d-05', 'Yes, it keeps your rest running in the background.', 148],
    ['d-03', 'Tempo run done. 6 × 1 km at threshold, the last two hurt.', 90],
    ['d-08', 'Nice. Recovery day for me.', 85],
    ['d-11', 'Swim tips for breathing on both sides?', 40],
    ['d-09', 'Every third stroke on easy laps, until it feels boring.', 36],
    ['d-01', 'And exhale fully under water, that fixed it for me.', 33],
    ['d-02', 'Week path all green so far. Six to go.', 12],
    ['d-06', 'Congrats on the podium spot this month, Marta.', 6],
  ];
  const messages = lines.map(([user_id, body, min], i) => ({ id: 1000 + i, user_id, body, client_id: null, created_at: ago(min), deleted_at: null }));
  messages.splice(9, 0, { id: 1100, user_id: 'd-04', body: '', client_id: null, created_at: ago(88), deleted_at: ago(80) });
  // two cards the server would have posted: an open challenge, and a trophy won inside a settled one
  messages.push({ id: 1200, user_id: 'd-12', body: 'trophy', client_id: null, created_at: ago(60), deleted_at: null, challenge_id: 'demo-done', feat_id: 'run-10k' });
  messages.push({ id: 1201, user_id: 'd-11', body: 'challenge', client_id: null, created_at: ago(20), deleted_at: null, challenge_id: 'demo-open', feat_id: null });
  return { authors, messages, blocked: [], isAdmin: false };
}

/** The demo club's room: a few messages between its members. */
export function demoClubRoom(now = Date.now()) {
  const ago = (min) => new Date(now - min * 60000).toISOString();
  const handle = { 'd-01': 'marta_e', 'd-05': 'amara_runs', 'd-07': 'lucia_f', 'd-09': 'elin_b' };
  const authors = ATHLETES.filter(([id]) => handle[id]).map(([user_id, display_name, xp]) => ({ user_id, display_name, username: handle[user_id], avatar: null, xp }));
  const lines = [
    ['d-01', 'Relay is past Maspalomas. Mogán by Sunday?', 400],
    ['d-05', 'Long run Saturday should get us most of the way.', 380],
    ['d-09', 'Pool km count too, so I am chipping in.', 120],
    ['d-07', 'Easy week for me, legs need it. Back on Monday.', 30],
  ];
  return { authors, messages: lines.map(([user_id, body, min], i) => ({ id: 5000 + i, user_id, body, client_id: null, created_at: ago(min), deleted_at: null, club_id: 9 })), blocked: [], isAdmin: false };
}

/** The demo club's board, in club_board()'s shape. */
export function demoClubBoard(now = Date.now()) {
  const names = { 'd-01': 'Marta Eklund', 'd-05': 'Amara Okafor', 'd-07': 'Lucía Fernández', 'd-09': 'Elin Bergström' };
  const d = new Date(now); const mon = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
  return {
    id: 9, name: 'Los Alisios', crest: 'wave', created_at: new Date(now - 40 * 864e5).toISOString(), me: 'owner',
    // with their Ranked standing, best first (0054_club_ranks.sql)
    members: Object.entries(names).map(([user_id, display_name], i) => ({ user_id, display_name, username: null, avatar: null, role: ['co_leader', 'member', 'owner', 'member'][i],
      ...[{ trophies: 1340, duels: 41, tier: 'platinum' }, { trophies: 760, duels: 22, tier: 'gold' }, { trophies: 410, duels: 15, tier: 'silver' }, { trophies: 60, duels: 2, tier: 'placement' }][i] })),
    trophies: 2570, place: 3, clubs: 41, league: 312,
    week: mon.toISOString().slice(0, 10), week_pct: 0.56, target_minutes: null,
    relay: { route_id: 'gc-vuelta', started_at: new Date(now - 9 * 864e5).toISOString(), pct: 0.615 }, relays_done: 1,
  };
}

/** Your club's door, in club_door()'s shape: who can join, and who's asking. */
export const demoClubDoor = (now = Date.now()) => ({ privacy: 'request', requests: [
  { id: 1, user_id: 'd-11', display_name: 'Hannah Schäfer', username: 'hannah_s', avatar: null, created_at: new Date(now - 12 * 6e4).toISOString(), trophies: 340, duels: 12, tier: 'silver' },
] });

/** Clubs anyone can find, in browse_clubs()'s shape. */
export const demoClubList = () => [
  { id: 14, name: 'Telde Tri', points: 690, crest: 'bolt', members: 9, privacy: 'open', trophies: 6240 },
  { id: 9, name: 'Los Alisios', points: 312, crest: 'wave', members: 4, privacy: 'request', trophies: 2570 },
  { id: 11, name: 'Calima Crew', points: 430, crest: 'sun', members: 7, privacy: 'request', trophies: 2110 },
  { id: 12, name: 'Pico Riders', points: 300, crest: 'peak', members: 3, privacy: 'open', trophies: 480 },
  { id: 15, name: 'Maspalomas Wheelers', points: 170, crest: 'wheel', members: 12, privacy: 'open', trophies: 8050 },
  { id: 16, name: 'Night Swimmers', points: 40, crest: 'bird', members: 5, privacy: 'private', trophies: 1300 },
];

const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
/** The Events page's races (events-view.js) and one board: name, time run, fair time, climb. */
export const demoEvents = () => [
  { id: 'xmas-5k', name: 'Christmas 5K', distance: 5000, from: day(-3), to: day(6), coins: 300, phase: 'on', joined: 214, finished: 131, me: { bib: 87 } },
  { id: 'xmas-10k', name: 'Christmas 10K', distance: 10000, from: day(4), to: day(17), coins: 400, phase: 'soon', joined: 58, finished: 0, me: null },
  { id: 'old', name: 'Autumn 10K', distance: 10000, from: day(-40), to: day(-31), coins: 400, phase: 'over', joined: 340, finished: 288, me: { bib: 12, secs: 2904, fair: 2861, climb: 96, net: 4, place: 3, coins: 400 } },
];
export const DEMO_EVENT_BOARD = [['Marta Eklund', 1104, 1082, 74], ['Oskar Lindqvist', 1098, 1098, 3], ['Amara Okafor', 1153, 1131, 70], ['Kenji Watanabe', 1162, 1160, 8], ['Elin Bergström', 1240, 1201, 112], ['Rafael Costa', 1251, 1251, 0]];

/** Your two teammates in the club race's practice (js/core/bluff.js). */
export const demoBluffCrew = () => [
  { key: 'ana', name: 'Ana', look: { body: 'female', skin: 'fair', hairColour: 'brown', outfit: 'sky-club', gear: {} } },
  { key: 'ben', name: 'Ben', look: { body: 'male', outfit: 'road-racer', gear: {} } },
];

// ---- the club's base (club-base-state.js), in the server's shapes (0083_club_base.sql) ----

/** The demo club's room: what stands where (the rest stands where every club has it). */
export const demoClubDoc = () => ({ club: 9, items: {
  'clan-pool-table': { u: 9, v: 15, face: 'a' }, 'clan-chesterfield-sofa': { u: 15, v: 17, face: 'a' }, 'squat-rack': { u: 11, v: 2, face: 'a' },
}, floor: Object.fromEntries(Array.from({ length: 24 * 7 }, (_, i) => [`${i % 24},${Math.floor(i / 24)}`, 'gym-mat'])), walls: {} });

export function demoClubBase(now = Date.now()) {
  const ago = (min) => new Date(now - min * 6e4).toISOString();
  const who = { 'd-01': 'Marta Eklund', 'd-05': 'Amara Okafor', 'd-07': 'Lucía Fernández', 'd-09': 'Elin Bergström' };
  const row = (id, coins) => ({ user_id: id, name: who[id], avatar: null, coins });
  return {
    name: 'You',
    base: { club: 9, level: 3, coins: 3150, items: ['clan-pool-table', 'clan-chesterfield-sofa', 'squat-rack', 'clan-jukebox'], buffs: { held: [], week: { gel: 0, coffee: 0 } }, chess: 1 },
    bank: { share_week: 412, given_week: 0, week: [row('d-01', 500), row('d-05', 250), row('d-09', 100)], all: [row('d-05', 2100), row('d-01', 1900), row('d-07', 750), row('d-09', 600)],
      recent: [
        { kind: 'gift', item: null, coins: 250, at: ago(95), name: who['d-05'] }, { kind: 'item', item: 'clan-jukebox', coins: -230, at: ago(60 * 26), name: who['d-01'] },
        { kind: 'gift', item: null, coins: 500, at: ago(60 * 30), name: who['d-01'] }, { kind: 'level', item: '3', coins: -1200, at: ago(60 * 75), name: who['d-07'] },
      ] },
    notes: [
      { id: 1, user_id: 'd-07', name: who['d-07'], body: 'Race on Saturday. Everyone in by Friday night.', pinned: true, at: ago(60 * 20) },
      { id: 2, user_id: 'd-09', name: who['d-09'], body: 'New pool lanes are lovely.', pinned: false, at: ago(60 * 5) },
      { id: 3, user_id: 'd-05', name: who['d-05'], body: 'Who took my water bottle?', pinned: false, at: ago(40) },
    ],
    chess: [{ id: 1, white: 'demo', black: 'd-05', white_name: 'You', black_name: who['d-05'], moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5', 'a7a6'], draw_by: null, result: null, how: null, moved_at: ago(130), ended_at: null }],
    starts: [{ user_id: 'd-01', name: who['d-01'], ms: 212 }, { user_id: 'd-09', name: who['d-09'], ms: 268 }],
  };
}

/** Another club, in club_visit()'s shape. */
export function demoClubVisit(id) {
  const c = demoClubList().find((x) => x.id === id); if (!c) return null;
  const open = c.privacy !== 'private'; const level = { 14: 7, 11: 4, 12: 1, 15: 10, 9: 3 }[id] || 2;
  return { ...c, level, open, mine: id === 9, count: c.members, saved: false,
    members: open ? ATHLETES.slice(0, Math.min(6, c.members)).map(([user_id, display_name], i) => ({ user_id, display_name, role: ['owner', 'co_leader'][i] || 'member', avatar: null })) : null,
    room: open ? { items: { pool: { u: 2, v: 14, face: 'a' }, 'clan-jukebox': { u: 14, v: 12, face: 'a' } }, floor: Object.fromEntries(Array.from({ length: 100 }, (_, i) => [`${12 + (i % 10)},${10 + Math.floor(i / 10)}`, 'spa-mosaic'])), walls: {} } : null,
    things: open ? ['pool', 'clan-jukebox'] : null,
    people: open ? [{ user_id: ATHLETES[0][0], u: 12, v: 18, sit: null, look: { body: 'male', outfit: 'tracksuit' } }] : null };
}

/** A challenge to the demo club for the coming race (club-visit-state.js clubChallenges, 0093). */
export const demoChallenges = () => [{ id: 1, status: 'sent', mine: false, sport: 'run', size: 3, club: { id: 15, name: 'Harbour Milers', crest: 'wave', points: 140 } }];
