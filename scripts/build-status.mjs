// 產生 status.json：昭梧主倉庫的 PR 狀態 + zhao-wu.com/release.json + 手動覆寫。只讀，不碰主倉庫。
import { readFileSync, writeFileSync } from "node:fs";
const REPO = "stoneweiwei-dot/zhaowu";
const H = { "User-Agent": "zhaowu-hall", Accept: "application/vnd.github+json" };
if (process.env.GITHUB_TOKEN) H.Authorization = "Bearer " + process.env.GITHUB_TOKEN;
async function j(url, headers = {}) {
  const r = await fetch(url, { headers: { ...headers }, signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(url + " -> " + r.status);
  return r.json();
}
const safe = async (f) => { try { return await f(); } catch (e) { console.error("WARN", e.message); return null; } };
const short = (s, n = 22) => (s.length > n ? s.slice(0, n) + "…" : s);
const clean = (t) => t.replace(/^(feat|fix|docs|style|chore|refactor|test|perf)(\([^)]*\))?:\s*/i, "");

const prs = (await safe(() => j(`https://api.github.com/repos/${REPO}/pulls?state=all&sort=updated&direction=desc&per_page=12`, H))) || [];
const main = await safe(() => j(`https://api.github.com/repos/${REPO}/commits/main`, H));
const rel = await safe(() => j("https://zhao-wu.com/release.json?t=" + Date.now(), { "User-Agent": "Mozilla/5.0 zhaowu-hall" }));

const chars = JSON.parse(readFileSync("overrides.json", "utf8"));
delete chars["_說明"];
const now = Date.now();
const open = prs.filter((p) => p.state === "open" && !p.draft && now - Date.parse(p.updated_at) < 24 * 3.6e6); // 草稿或超過 24 小時沒動的 PR 視為擱置
const merged = prs.filter((p) => p.merged_at).sort((a, b) => b.merged_at.localeCompare(a.merged_at));
const lastMerged = merged[0];
const mergedAgeH = lastMerged ? (now - Date.parse(lastMerged.merged_at)) / 3.6e6 : 1e9;
const isAgy = (p) => /antigravity|agy/i.test(p.head.ref + " " + p.title);
const codexOpen = open.filter((p) => !isAgy(p));
const agyOpen = open.filter(isAgy);

if (codexOpen.length) chars["Codex"] = { doing: `開 PR #${codexOpen[0].number} ${short(clean(codexOpen[0].title))}`, state: "work" };
else if (lastMerged && mergedAgeH < 6) chars["Codex"] = { doing: `#${lastMerged.number} 已合併；等命`, state: "review" };
if (agyOpen.length) chars["Antigravity"] = { doing: `開 PR #${agyOpen[0].number} ${short(clean(agyOpen[0].title))}`, state: "work" };

const inSync = !!(main && rel && main.sha === rel.release);
let baize = "派工中";
if (open.length) baize = `審 PR #${open[0].number}`;
else if (main && rel && !inSync && (now - Date.parse(main.commit.committer.date)) / 6e4 < 45) baize = "部署上線中";
chars["白澤仙君"] = { doing: baize, state: "work" };

const activity = [];
for (const p of open.slice(0, 2)) activity.push(`進行中 #${p.number}：${short(clean(p.title), 30)}`);
for (const p of merged.slice(0, 3)) activity.push(`已合併 #${p.number}：${short(clean(p.title), 30)}`);
if (rel) activity.push(`網站版本 ${rel.release.slice(0, 7)}${main ? (inSync ? "（與 main 同步）" : "（落後 main " + main.sha.slice(0, 7) + "）") : ""}`);

const out = {
  updatedAt: new Date().toISOString(),
  release: rel ? { sha: rel.release, builtAt: rel.builtAt, mainSha: main?.sha ?? null, inSync } : null,
  chars,
  activity,
};
writeFileSync("status.json", JSON.stringify(out, null, 2) + "\n");
console.log(JSON.stringify(out, null, 2));
