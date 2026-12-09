// Run once after `cap add android`. Adds notification permissions and a status-bar icon.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve('android/app/src/main');
const manifestPath = path.join(root, 'AndroidManifest.xml');
let m = fs.readFileSync(manifestPath, 'utf8');

const perms = [
  'android.permission.POST_NOTIFICATIONS',
  'android.permission.SCHEDULE_EXACT_ALARM',
  'android.permission.RECEIVE_BOOT_COMPLETED',
];
for (const p of perms) {
  if (!m.includes(p)) m = m.replace('</manifest>', `    <uses-permission android:name="${p}" />\n</manifest>`);
}
// Journal data must not be extractable through adb backup or cloud backup.
m = m.replace('android:allowBackup="true"', 'android:allowBackup="false"');
if (!m.includes('android:allowBackup="false"')) throw new Error('allowBackup patch did not apply');
fs.writeFileSync(manifestPath, m);

// Version stamp (CI passes the run number) and a plain, unminified release build.
// Minifying a Capacitor app saves little and cannot be device-tested from CI, so it is switched off.
const gradlePath = path.resolve('android/app/build.gradle');
let g = fs.readFileSync(gradlePath, 'utf8');
const n = process.env.EVOLVE_BUILD_NUMBER;
if (n) {
  if (!/^\d+$/.test(n)) throw new Error('EVOLVE_BUILD_NUMBER must be a number');
  g = g.replace(/versionCode \d+/, `versionCode ${n}`).replace(/versionName "[^"]*"/, `versionName "1.0.${n}"`);
  if (!g.includes(`versionCode ${n}`) || !g.includes(`versionName "1.0.${n}"`)) throw new Error('version patch did not apply');
}
g = g.replace('minifyEnabled true', 'minifyEnabled false');
if (!g.includes('minifyEnabled false')) throw new Error('minify patch did not apply');
fs.writeFileSync(gradlePath, g);

const drawable = path.join(root, 'res/drawable');
fs.mkdirSync(drawable, { recursive: true });
fs.writeFileSync(path.join(drawable, 'ic_stat_evolve.xml'), `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp" android:height="24dp" android:viewportWidth="24" android:viewportHeight="24">
    <path android:fillColor="#FFFFFFFF" android:pathData="M12,2 L20,10 L15,10 L15,17 L9,17 L9,10 L4,10 Z M7,19 L17,19 L17,22 L7,22 Z"/>
</vector>
`);
console.log('Android project patched.');
