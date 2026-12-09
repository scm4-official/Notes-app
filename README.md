# Evolve: notes, journal, habits, goals, focus

Private, offline, no account, no tracking. Everything is stored on the device (IndexedDB).
The web app lives in `www/`. The Android app is a Capacitor wrapper around it.

## Get an APK

### A. GitHub Actions (nothing to install)
1. Create a private GitHub repo and push this folder to `main`.
2. Open the repo, then Actions > "Build Android APK" > Run workflow (it also runs on every push).
3. When it finishes (about 6 to 10 minutes), download the `evolve-debug-apk` artifact, unzip it, and copy `app-debug.apk` to the phone.
4. On the phone, allow "Install unknown apps" for the app you opened the file with, then tap the APK.

### B. Your own computer
Needs Node 24+, JDK 21 and Android Studio (for the SDK).

```
npm install
npm run android:init      # creates android/, icons, permissions (once)
npm run android:apk       # syncs www/ and builds
```
APK: `android/app/build/outputs/apk/debug/app-debug.apk`.
Or `npm run android:open` and use Build > Build APK(s) in Android Studio.

After editing anything in `www/`, run `npm run android:apk` again.

### C. No build at all: install as a web app
Put the contents of `www/` on any HTTPS host, open it in Chrome on the phone, menu > Add to Home screen.
Works offline after first load. Limit: scheduled reminders only fire in the APK.

`evolve-single.html` is the same app in one file for a quick look. Data in a file opened from storage is not reliable, so don't keep real entries there.

## Notes
- The debug APK is signed with a debug key. It installs fine on your own phone. For Play Store you need a release keystore and `./gradlew bundleRelease`.
- Back up regularly: Settings > Backup. Encrypted backups use AES-GCM and a password you choose. Lose the password and the backup is unreadable.
- The PIN lock hides the app. It does not encrypt data on the device.
- App id: `cc.subhadeep.evolve`. Change it in `capacitor.config.json` before the first build if you want another.
- `npm run android:init` is only for the first run. Do not run it again on an existing `android/` folder.

## Rebuild the single file
`python3 scripts/build-single.py evolve-single.html`

## Releases and in-app updates

Every push to `main` builds the app. With the three signing secrets set, CI produces a signed release APK and
publishes it as a GitHub Release (`v1.0.<run number>`), with the APK and certificate SHA-256 in the notes.
The app's Settings has **Check for updates**, which reads the latest release and opens the APK download in the
system browser. Android asks you to confirm the install and only accepts an update signed with the same key.

Repository secrets (Settings > Secrets and variables > Actions):

| Name | Value |
| --- | --- |
| `EVOLVE_KEYSTORE_B64` | the release keystore, base64 encoded on one line |
| `EVOLVE_KEYSTORE_PASSWORD` | keystore password (also used for the key) |
| `EVOLVE_KEY_ALIAS` | `evolve` |

Without the secrets the workflow falls back to a debug APK uploaded as a workflow artifact.

Never commit the keystore. If it is lost, installed copies can no longer be updated; keep a backup.

