/**
 * Emotes (club room phase 4): Tripo clips played on your 3D body in the club room and sent to everyone there.
 * Wave is free; the rest are bought once with coins in the shop (Clothes tab), kept in user_gear as emote-<id>.
 * The server's emote_rules() is this list (0097, a test compares them).
 */
export const EMOTE_LIST = [
  { id: 'wave', cost: 0 },
  { id: 'clap', cost: 300 },
  { id: 'fistpump', cost: 400 },
  { id: 'flex', cost: 600 },
  { id: 'dance', cost: 800 },
];
export const EMOTE_IDS = EMOTE_LIST.map((e) => e.id);
export const emoteById = (id) => EMOTE_LIST.find((e) => e.id === id) || null;
export const emoteGearId = (id) => `emote-${id}`;
/** The emotes you can play: the free ones and the ones in your gear (item ids). */
export const ownedEmotes = (itemIds = []) => {
  const have = new Set(itemIds);
  return EMOTE_LIST.filter((e) => !e.cost || have.has(emoteGearId(e.id))).map((e) => e.id);
};
export const emoteRules = () => Object.fromEntries(EMOTE_LIST.map((e) => [e.id, e.cost]));
