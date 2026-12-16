// move-bulk.mjs: after `cap sync android`, moves the heavy folders into the install-time asset pack (android/bulk).
import { mkdirSync, renameSync, rmSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const from = fileURLToPath(new URL('./android/app/src/main/assets/public/', import.meta.url));
const to = fileURLToPath(new URL('./android/bulk/src/main/assets/public/', import.meta.url));
rmSync(to, { recursive: true, force: true }); mkdirSync(to, { recursive: true });
for (const d of ['icons', 'models', 'audio']) if (existsSync(from + d)) renameSync(from + d, to + d);
