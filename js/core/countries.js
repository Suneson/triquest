// countries.js: the countries a player can pick (ISO 3166-1, two letters), named in the app's language. It is always
// the player's own choice: never read from Strava, the phone or an address.

import { getLang } from './i18n.js';

export const COUNTRIES = ('BL BQ CC CX EH FK MF NF PM SH SJ TK AD AE AF AG AI AL AM AO AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BM BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CK CL CM CN CO CR CU CV CW CY CZ '
  + 'DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GT GU GW GY HK HN HR HT HU ID IE IL IM IN IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ '
  + 'LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MH MK ML MM MN MO MQ MR MS MT MU MV MW MX MY MZ NA NC NE NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PR PS PT PW PY QA '
  + 'RE RO RS RU RW SA SB SC SD SE SG SI SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TG TH TJ TL TM TN TO TR TT TV TW TZ UA UG US UY UZ VA VC VE VG VI VN VU WS XK YE YT ZA ZM ZW').split(' ');

export const isCountry = (c) => COUNTRIES.includes(c);
/** "Spain" / "España"; the code itself where the browser can't name it. */
export function countryName(code, lang = getLang()) {
  if (!isCountry(code)) return '';
  try { return new Intl.DisplayNames([lang], { type: 'region' }).of(code) || code; } catch { return code; }
}
const plain = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** Every country as [{ code, name }] by name, or the ones whose name or code matches what was typed. */
export function countryList(query = '', lang = getLang()) {
  const q = plain(query.trim());
  return COUNTRIES.map((code) => ({ code, name: countryName(code, lang) }))
    .filter((c) => !q || plain(c.name).includes(q) || c.code.toLowerCase() === q)
    .sort((a, b) => a.name.localeCompare(b.name, lang));
}
