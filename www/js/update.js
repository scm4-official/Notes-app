/* Evolve — in-app update check. Reads the newest GitHub Release of this project and hands the APK link to the system browser.
   Android shows its own install prompt, and only accepts an update signed with the same key as the installed app. */
(function () {
  'use strict';
  const E = window.E, esc = E.esc;
  // The repo is looked up by its numeric ID, so renaming it on GitHub never breaks updates.
  const OWNER = 'scm4-official', REPO_ID = 1490119833;
  const API = 'https://api.github.com/repositories/' + REPO_ID + '/releases/latest';
  const B = window.EVOLVE_BUILD || { code: 0, name: 'dev' };
  E.build = B;

  // Only accept an APK download link under our own GitHub account's releases.
  const safeUrl = (u) => {
    try { const x = new URL(u); return x.protocol === 'https:' && x.hostname === 'github.com' && new RegExp('^/' + OWNER + '/[A-Za-z0-9._-]+/releases/download/', 'i').test(x.pathname) && /\.apk$/i.test(x.pathname) ? x.href : null; } catch (e) { return null; }
  };
  const plain = (s, n) => String(s || '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);

  // Resolves to { newer, code, name, url, sha, notes } or throws.
  E.checkUpdate = async () => {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 12000);
    let r;
    try { r = await fetch(API, { headers: { Accept: 'application/vnd.github+json' }, signal: ctl.signal, cache: 'no-store' }); } finally { clearTimeout(t); }
    if (r.status === 404) throw new Error('No release published yet.');
    if (!r.ok) throw new Error('GitHub answered ' + r.status + '.');
    const j = await r.json();
    const m = /^v?\d+\.\d+\.(\d+)$/.exec(String(j.tag_name || ''));
    if (!m) throw new Error('Unrecognised release tag.');
    const code = +m[1];
    const a = (j.assets || []).find((x) => x && safeUrl(x.browser_download_url));
    const sha = a && /^sha256:([0-9a-f]{64})$/i.test(a.digest || '') ? RegExp.$1.toLowerCase() : '';
    return { newer: code > (B.code || 0), code, name: String(j.tag_name).replace(/^v/, ''), url: a ? safeUrl(a.browser_download_url) : null, sha, notes: plain(j.body, 400) };
  };

  E.openExternal = (url) => {
    const b = E.plug('Browser');
    if (E.isNative() && b && b.open) return b.open({ url });
    window.open(url, '_blank', 'noopener');
  };

  E.runUpdate = async (silent) => {
    let u;
    try { u = await E.checkUpdate(); } catch (e) { if (!silent) E.toast('Could not check: ' + (e.message || 'no connection')); return null; }
    E.setSt({ lastUpdCheck: Date.now() });
    if (!u.newer) { if (!silent) E.toast('You have the latest version (' + B.name + ')'); return u; }
    if (!u.url) { if (!silent) E.toast('Version ' + u.name + ' is out but has no APK attached'); return u; }
    if (silent) {
      if (E.st().seenUpd !== u.code) { E.setSt({ seenUpd: u.code }); E.toast('Update ' + u.name + ' available', { action: 'View', ms: 6000, onAction: () => E.openSettings() }); }
      return u;
    }
    const msg = 'Version ' + u.name + ' is available (you have ' + B.name + ').' + (u.notes ? ' ' + u.notes : '') + (u.sha ? ' SHA-256 ' + u.sha.slice(0, 16) + '…' : '') + ' Your browser downloads the file. Open it, then confirm the install in Android. Your data stays.';
    if (await E.confirm(msg, { ok: 'Download update' })) E.openExternal(u.url);
    return u;
  };

  E.act.sUpdate = () => { E.toast('Checking for updates…'); E.runUpdate(false); };

  // Quiet daily check on launch (native app only, can be turned off in Settings).
  E.autoUpdateCheck = () => {
    if (!E.isNative() || !B.code || E.cfg.autoUpdate === false) return;
    const last = E.st().lastUpdCheck || 0;
    if (Date.now() - last < 864e5) return;
    setTimeout(() => E.runUpdate(true), 4000);
  };
})();
