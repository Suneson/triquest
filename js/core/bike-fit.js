// bike-fit.js: how the athlete sits on the bike, set by hand in the bike fit editor
// (js/app/bike-fit.js) and pasted here. js/app/bike-rider.js poses the rider from it.
//
// The bikes come from tools/export-bike.py: models/bikes/bike-lv<N>.glb, facing +Z, wheels on
// y = 0, each sized so its saddle is as far from the pedal axle as lv9's, so one pose fits them all.
//
//   pose[body]   the riding pose (DEFAULT_POSE's keys; distances in metres, angles in degrees)
//   bikes[lv]    a nudge for one bike: { x, y, z } (metres: right, up, forward), s (size)

/** The bike levels that have a model. */
export const BIKE_LEVELS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export const DEFAULT_POSE = {
  seatF: 0, seatU: 0.06,           // the hips over the saddle point: forward, up
  lean: 50, headUp: 38,            // the back's lean forward from upright; the head turned up from it
  shDown: 0.02, shFwd: 0.03,       // the shoulders dropped and rolled forward
  handF: -0.05, handU: 0.02, handW: 0,   // the wrists from the brake hoods: forward, up, wider
  elbowOut: 0.4, elbowDown: 0.5,   // which way the elbows bend (0 to 1)
  wristB: 0, wristT: 0, wristS: 0, // the hands turned at the wrist: bend, twist, side
  grip: 0.75, thumb: 0.5,          // how far the fingers and thumbs close (0 open, 1 fist)
  footF: -0.1, footU: 0.09,        // the ankles from the pedals: forward, up
  toeU: 0, kneeOut: 0.04,          // the toes down (up if less than 0); the knees out
  rpm: 75,                         // pedalling speed, turns a minute
};

// Set in the bike fit editor, 30 November 2026 (both bodies; every bike's size).
export const BIKE_FIT = {
  pose: {
    male: { seatF: 0.05, seatU: 0.12, lean: 52.5, headUp: 40, shDown: 0.035, shFwd: 0.07, handF: -0.115, handU: 0.045, handW: 0.07,
      elbowOut: 0.23, elbowDown: 0.38, wristB: 8, wristT: -57.5, wristS: 15.5, grip: 0.41, thumb: 0.29, rpm: 70 },
    female: { seatF: 0.05, seatU: 0.14, lean: 54.5, shDown: 0.015, shFwd: 0.055, handW: 0.035, elbowOut: 0.51, elbowDown: 0.08,
      wristB: -21, wristT: -90, wristS: -22.5, grip: 0.38, thumb: 0.31, rpm: 80 },
  },
  bikes: {
    2: { x: 0.015, z: 0.015, s: 0.995 },
    3: { s: 0.975 },
    4: { s: 1.075 },
    5: { s: 1.03 },
    6: { s: 1.07 },
    7: { s: 1.025 },
    8: { s: 1.02 },
    9: { x: -0.005, s: 1.04 },
    10: { s: 1.035 },
  },
};

/** A fit tidied for keeping: numbers only, rounded, keys at their default dropped. */
export function cleanPose(p) {
  const out = {};
  for (const [k, d] of Object.entries(DEFAULT_POSE)) {
    const v = Number(p?.[k]);
    if (!Number.isFinite(v)) continue;
    const r = Math.round(v * 1000) / 1000;
    if (r !== d) out[k] = r;
  }
  return out;
}
export function cleanNudge(n) {
  const out = {};
  for (const [k, d] of Object.entries({ x: 0, y: 0, z: 0, s: 1 })) {
    const v = Number(n?.[k]);
    if (!Number.isFinite(v)) continue;
    const r = Math.round(v * 1000) / 1000;
    if (r !== d) out[k] = r;
  }
  return Object.keys(out).length ? out : null;
}
