// patch-health.mjs: the health plugin doesn't say on Android whether a workout was typed in by hand. The game needs to
// know (js/core/health.js leaves those out), so add Health Connect's own recording method to what it returns.
import { readFileSync, writeFileSync } from 'node:fs';
const f = new URL('./node_modules/@capgo/capacitor-health/android/src/main/java/app/capgo/plugin/health/HealthManager.kt', import.meta.url);
const s = readFileSync(f, 'utf8'); const at = 'payload.put("endDate", formatter.format(session.endTime))';
if (!s.includes('recordingMethod')) {
  if (s.split(at).length !== 2) throw new Error('capacitor-health changed: check patch-health.mjs');
  writeFileSync(f, s.replace(at, `${at}\n        payload.put("metadata", JSObject().put("recordingMethod", session.metadata.recordingMethod.toString()))`));
}
