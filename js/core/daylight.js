// daylight.js: the club room's time of day, by its leader's clock (clubs.tz, 0094_club_clock.sql). Pure.
//
// Morning 06-10, day 10-18, sunset 18-21, night 21-06. Outside the room the town takes the light of that hour; inside,
// at night, the lamps keep the room warm.

export const PERIODS = ['morning', 'day', 'sunset', 'night'];

/** The hour (0-23) in a time zone at a moment; your own clock when the zone is missing or unknown. */
export function hourIn(tz, now = Date.now()) {
  if (tz) {
    try {
      const h = Number(new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: 'numeric', hourCycle: 'h23' }).format(new Date(now)));
      if (Number.isFinite(h)) return h % 24;
    } catch { /* a zone this phone doesn't know */ }
  }
  return new Date(now).getHours();
}

/** Which part of the day an hour is in. */
export function periodOf(hour) {
  if (hour >= 6 && hour < 10) return 'morning';
  if (hour >= 10 && hour < 18) return 'day';
  if (hour >= 18 && hour < 21) return 'sunset';
  return 'night';
}

/** The part of the day in a club whose leader lives in `tz`. */
export const dayPeriod = (tz, now = Date.now()) => periodOf(hourIn(tz, now));

/** This phone's time zone (an IANA name), or null. */
export function myZone() {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || null; } catch { return null; }
}
