// Copies podcast feeds (and Apple's top charts) into mirror/ so the web app can read them
// from its own address. Run by .github/workflows/mirror.yml.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const feeds = (await readFile('mirror-feeds.txt', 'utf8')).split(/\r?\n/).map((l) => l.trim()).filter((l) => /^https?:\/\//.test(l));
const cfg = { feeds: [...new Set(feeds)], charts: ['de', 'us', 'gb'] };
await mkdir('mirror', { recursive: true });
let index = {};
try { index = JSON.parse(await readFile('mirror/index.json', 'utf8')); } catch {}
const keep = {};
const UA = { 'user-agent': 'Mozilla/5.0 (podcast feed mirror; github.com/christopher25725-prog/Podcasts)' };

for (const url of cfg.feeds || []) {
  const file = 'mirror/' + createHash('sha1').update(url).digest('hex').slice(0, 12) + '.xml';
  try {
    const r = await fetch(url, { headers: UA, redirect: 'follow', signal: AbortSignal.timeout(60000) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const xml = await r.text();
    if (!/<rss|<feed/i.test(xml.slice(0, 2000))) throw new Error('not a feed');
    // drop the volatile build date so unchanged feeds don't create new commits
    await writeFile(file, xml.replace(/<lastBuildDate>[^<]*<\/lastBuildDate>/i, ''));
    keep[url] = file;
    console.log('ok  ', url, Math.round(xml.length / 1024) + ' KB');
  } catch (e) {
    console.log('FAIL', url, e.message);
    if (index[url]) keep[url] = index[url]; // keep the last good copy
  }
}
await writeFile('mirror/index.json', JSON.stringify(keep, null, 1));

for (const c of cfg.charts || []) {
  try {
    const r = await fetch(`https://rss.applemarketingtools.com/api/v2/${c}/podcasts/top/25/podcasts.json`, { headers: UA, signal: AbortSignal.timeout(30000) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json();
    delete j.feed.updated;
    await writeFile(`mirror/chart-${c}.json`, JSON.stringify(j));
    console.log('ok   chart', c);
  } catch (e) { console.log('FAIL chart', c, e.message); }
}
