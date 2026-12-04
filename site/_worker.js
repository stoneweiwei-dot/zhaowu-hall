// Cloudflare Pages advanced-mode worker：/status.json 即時計算（快取 5 分鐘）；失敗時退回排程產生的 data 分支檔案。其餘路徑走靜態資源。
const REPO = "stoneweiwei-dot/zhaowu";
const RAW = "https://raw.githubusercontent.com/stoneweiwei-dot/zhaowu-hall/";
const short = (s, n = 22) => (s.length > n ? s.slice(0, n) + "…" : s);
const clean = (t) => t.replace(/^(feat|fix|docs|style|chore|refactor|test|perf)(\([^)]*\))?:\s*/i, "");
async function getJson(url, headers = {}) {
  const r = await fetch(url, { headers: { "User-Agent": "zhaowu-hall-worker", ...headers }, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(url + " " + r.status);
  return r.json();
}
function parseAtom(xml) {
  const out = [];
  for (const m of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
    const e = m[1];
    const sha = (e.match(/Grit::Commit\/([0-9a-f]{40})/) || [])[1];
    const title = ((e.match(/<title>\s*([\s\S]*?)\s*<\/title>/) || [])[1] || "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#39;/g, "'").replace(/&quot;/g, '"');
    const at = (e.match(/<updated>([^<]+)<\/updated>/) || [])[1];
    const num = (title.match(/\(#(\d+)\)\s*$/) || [])[1];
    if (sha && at) out.push({ sha, title: title.replace(/\s*\(#\d+\)\s*$/, ""), at, num });
  }
  return out;
}
async function compute() {
  // 主資料源用 Atom（不吃 API 配額）；開啟中的 PR 走 API，額度用完就略過
  const [atom, rel, ov, prs] = await Promise.all([
    fetch("https://github.com/" + REPO + "/commits/main.atom", { headers: { "User-Agent": "Mozilla/5.0 zhaowu-hall-worker" }, signal: AbortSignal.timeout(8000) }).then((r) => { if (!r.ok) throw new Error("atom " + r.status); return r.text(); }).then(parseAtom),
    getJson("https://zhao-wu.com/release.json?t=" + Date.now()).catch(() => null),
    getJson(RAW + "main/overrides.json?t=" + Math.floor(Date.now() / 60000)),
    getJson(`https://api.github.com/repos/${REPO}/pulls?state=open&sort=updated&direction=desc&per_page=8`, { Accept: "application/vnd.github+json" }).catch(() => []),
  ]);
  if (!atom.length) throw new Error("no commits");
  const chars = ov; delete chars["_說明"];
  const now = Date.now();
  const open = prs.filter((p) => !p.draft && now - Date.parse(p.updated_at) < 24 * 3.6e6);
  const merged = atom.filter((c) => c.num);
  const lm = merged[0];
  const mAge = lm ? (now - Date.parse(lm.at)) / 3.6e6 : 1e9;
  const isAgy = (p) => /antigravity|agy/i.test(p.head.ref + " " + p.title);
  const cO = open.filter((p) => !isAgy(p)), aO = open.filter(isAgy);
  if (cO.length) chars["Codex"] = { doing: `開 PR #${cO[0].number} ${short(clean(cO[0].title))}`, state: "work" };
  else if (lm && mAge < 6) chars["Codex"] = { doing: `#${lm.num} 已合併；等命`, state: "review" };
  if (aO.length) chars["Antigravity"] = { doing: `開 PR #${aO[0].number} ${short(clean(aO[0].title))}`, state: "work" };
  const main = atom[0];
  const inSync = !!(rel && main.sha === rel.release);
  let baize = "派工中";
  if (open.length) baize = `審 PR #${open[0].number}`;
  else if (rel && !inSync && (now - Date.parse(main.at)) / 6e4 < 45) baize = "部署上線中";
  chars["白澤仙君"] = { doing: baize, state: "work" };
  const activity = [];
  for (const p of open.slice(0, 2)) activity.push(`進行中 #${p.number}：${short(clean(p.title), 30)}`);
  for (const c of merged.slice(0, 3)) activity.push(`已合併 #${c.num}：${short(clean(c.title), 30)}`);
  if (rel) activity.push(`網站版本 ${rel.release.slice(0, 7)}${inSync ? "（與 main 同步）" : "（落後 main " + main.sha.slice(0, 7) + "）"}`);
  return { updatedAt: new Date().toISOString(), source: "live", release: rel ? { sha: rel.release, builtAt: rel.builtAt, mainSha: main.sha, inSync } : null, chars, activity };
}
const H = { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": "*" };
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname !== "/status.json") return env.ASSETS.fetch(request);
    const cache = caches.default;
    const key = new Request(url.origin + "/__status_cache");
    const hit = await cache.match(key);
    if (hit) return new Response(hit.body, { headers: { ...H, "cache-control": "no-store", "x-src": "cache" } });
    let body;
    try {
      body = JSON.stringify(await compute());
      ctx.waitUntil(cache.put(key, new Response(body, { headers: { ...H, "cache-control": "max-age=300" } })));
    } catch (e) {
      try { body = JSON.stringify(await getJson(RAW + "data/status.json?t=" + Date.now())); }
      catch (e2) { return env.ASSETS.fetch(request); }
    }
    return new Response(body, { headers: { ...H, "cache-control": "no-store" } });
  },
};
