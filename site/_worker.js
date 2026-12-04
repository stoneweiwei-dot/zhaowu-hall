// Cloudflare Pages advanced-mode worker：/status.json 即時計算（快取 5 分鐘）；失敗時退回排程產生的 data 分支檔案。其餘路徑走靜態資源。
// compute() 也被 scripts/build-status.mjs（GitHub Actions 備援排程）共用。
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
export async function compute({ token } = {}) {
  const gh = { Accept: "application/vnd.github+json", ...(token ? { Authorization: "Bearer " + token } : {}) };
  let prsFailed = false;
  const [atom, rel, ov, prs] = await Promise.all([
    fetch("https://github.com/" + REPO + "/commits/main.atom", { headers: { "User-Agent": "Mozilla/5.0 zhaowu-hall-worker" }, signal: AbortSignal.timeout(8000) }).then((r) => { if (!r.ok) throw new Error("atom " + r.status); return r.text(); }).then(parseAtom),
    getJson("https://zhao-wu.com/release.json?t=" + Date.now()).catch(() => null),
    getJson(RAW + "main/overrides.json?t=" + Math.floor(Date.now() / 60000)),
    getJson(`https://api.github.com/repos/${REPO}/pulls?state=open&sort=updated&direction=desc&per_page=20`, gh).catch(() => { prsFailed = true; return []; }),
  ]);
  if (!atom.length) throw new Error("no commits");
  const main = atom[0];
  const checks = await getJson(`https://api.github.com/repos/${REPO}/commits/${main.sha}/check-runs?per_page=50`, gh)
    .then((j) => {
      const runs = j.check_runs || [];
      const ok = runs.filter((r) => r.conclusion === "success" || r.conclusion === "skipped" || r.conclusion === "neutral").length;
      const fail = runs.filter((r) => ["failure", "cancelled", "timed_out", "action_required"].includes(r.conclusion)).length;
      return { total: runs.length, ok, fail, pending: runs.length - ok - fail, sha: main.sha.slice(0, 7) };
    })
    .catch(() => null);
  const { needs: manualNeeds = [], ...chars } = ov; delete chars["_說明"];
  const now = Date.now();
  const merged = atom.filter((c) => c.num);
  const lm = merged[0];
  const mAge = lm ? (now - Date.parse(lm.at)) / 3.6e6 : 1e9;
  const isAgy = (p) => /antigravity|agy/i.test(p.head.ref + " " + p.title);
  const ready = prs.filter((p) => !p.draft);                       // 等你合併
  const drafts = prs.filter((p) => p.draft && now - Date.parse(p.updated_at) < 24 * 3.6e6);
  const fresh = (p) => now - Date.parse(p.updated_at) < 3 * 3.6e6; // 3 小時內有動靜＝還在做
  const needs = ready.map((p) => ({ kind: "pr", title: `PR #${p.number} 等你合併`, detail: short(clean(p.title), 36), at: p.created_at, url: p.html_url })).concat(manualNeeds);
  const cO = ready.concat(drafts).filter((p) => !isAgy(p)), aO = ready.concat(drafts).filter(isAgy);
  const codexLine = (p) => (p.draft ? `草稿 PR #${p.number}` : fresh(p) ? `開 PR #${p.number} ${short(clean(p.title), 14)}` : `PR #${p.number} 等你合併`);
  const codexState = (p) => (p.draft || fresh(p) ? "work" : "review");
  if (cO.length) chars["Codex"] = { doing: codexLine(cO[0]), state: codexState(cO[0]) };
  else if (lm && mAge < 6) chars["Codex"] = { doing: `#${lm.num} 已合併；驗收完`, state: "review" };
  if (aO.length) chars["Antigravity"] = { doing: codexLine(aO[0]), state: codexState(aO[0]) };
  const inSync = !!(rel && main.sha === rel.release);
  let baize = "派工中";
  if (ready.length) baize = `等你合併 ${ready.length} 件`;
  else if (rel && !inSync && (now - Date.parse(main.at)) / 6e4 < 45) baize = "部署上線中";
  chars["白澤仙君"] = { doing: baize, state: "work" };
  const feed = [];
  for (const p of prs.slice(0, 4)) feed.push({ at: p.created_at, kind: "pr", text: `${p.draft ? "草稿 " : ""}PR #${p.number} 開啟：${short(clean(p.title), 30)}` });
  for (const c of merged.slice(0, 6)) feed.push({ at: c.at, kind: "merge", text: `已合併 #${c.num}：${short(clean(c.title), 30)}` });
  if (rel) feed.push({ at: rel.builtAt, kind: "deploy", text: `網站上線 ${rel.release.slice(0, 7)}${inSync ? "（與 main 同步）" : ""}` });
  feed.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  const activity = feed.slice(0, 4).map((f) => f.text);
  return {
    out: { updatedAt: new Date().toISOString(), source: "live", release: rel ? { sha: rel.release, builtAt: rel.builtAt, mainSha: main.sha, inSync } : null, chars, needs, checks, feed: feed.slice(0, 12), activity },
    prsFailed,
  };
}
const H = { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": "*" };
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname !== "/status.json") return env.ASSETS.fetch(request);
    const cache = caches.default;
    const key = new Request(url.origin + "/__status_cache");
    const lgKey = new Request(url.origin + "/__lastgood_cache");
    const hit = await cache.match(key);
    if (hit) return new Response(hit.body, { headers: { ...H, "cache-control": "no-store", "x-src": "cache" } });
    let body;
    try {
      const { out, prsFailed } = await compute();
      const lg = await cache.match(lgKey).then((r) => (r ? r.json() : null)).catch(() => null);
      if (prsFailed && lg) { out.needs = lg.needs; out.stale = ["needs"]; }       // GitHub 限流時沿用上次的「需要你」
      if (!prsFailed) ctx.waitUntil(cache.put(lgKey, new Response(JSON.stringify({ needs: out.needs }), { headers: { "cache-control": "max-age=86400" } })));
      if (!out.checks && lg && lg.checks) out.checks = lg.checks;
      body = JSON.stringify(out);
      ctx.waitUntil(cache.put(key, new Response(body, { headers: { ...H, "cache-control": "max-age=300" } })));
    } catch (e) {
      try { body = JSON.stringify(await getJson(RAW + "data/status.json?t=" + Date.now())); }
      catch (e2) { return env.ASSETS.fetch(request); }
    }
    return new Response(body, { headers: { ...H, "cache-control": "no-store" } });
  },
};
