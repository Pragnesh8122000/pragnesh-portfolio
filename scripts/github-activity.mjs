// Refreshes public/github-activity.json, the data behind the GitHub strip under the hero.
// It counts public commits by the account over the last 52 weeks with GitHub's commit search.
// Run: node scripts/github-activity.mjs   (set GITHUB_TOKEN for a higher rate limit; it works without one)
import { writeFile } from 'node:fs/promises';

const USER = 'Pragnesh8122000';
const out = new URL('../public/github-activity.json', import.meta.url);

const iso = (d) => d.toISOString().slice(0, 10);
const today = new Date();
today.setUTCHours(0, 0, 0, 0);
const start = new Date(today);
start.setUTCDate(start.getUTCDate() - 363);
start.setUTCDate(start.getUTCDate() - start.getUTCDay()); // back to Sunday, so columns are whole weeks

const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'portfolio-activity' };
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

const counts = new Map();
// Search returns at most 1000 results, 100 per page.
for (let page = 1; page <= 10; page++) {
  const q = encodeURIComponent(`author:${USER} author-date:>=${iso(start)}`);
  const res = await fetch(`https://api.github.com/search/commits?q=${q}&per_page=100&page=${page}`, { headers });
  if (!res.ok) throw new Error(`GitHub search failed: ${res.status} ${await res.text()}`);
  const { items } = await res.json();
  for (const item of items) {
    const day = item.commit.author.date.slice(0, 10);
    counts.set(day, (counts.get(day) ?? 0) + 1);
  }
  if (items.length < 100) break;
}

const days = [];
for (const d = new Date(start); d <= today; d.setUTCDate(d.getUTCDate() + 1)) days.push(counts.get(iso(d)) ?? 0);

await writeFile(out, JSON.stringify({
  generated: iso(today),
  start: iso(start),
  total: days.reduce((a, b) => a + b, 0),
  label: 'public commits in the last year',
  profile: `https://github.com/${USER}`,
  days,
}));
console.log(`Wrote ${days.length} days, ${days.reduce((a, b) => a + b, 0)} commits`);
