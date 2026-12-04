import React, { useEffect, useState } from 'react';

const DATA = {
  updatedAt: "06:53",
  latest: [{ time: "06:53", text: "網站上線 a864232" }, { time: "06:40", text: "山亭十問 第3問 插圖完成" }],
  needYou: [{ title: "確認發布港文案", url: "https://example.com/1" }, { title: "驗收室有 1 張圖待批", url: "https://example.com/2" }],
  agents: [
    { id: "baize", name: "白澤", room: "hall", status: "work", task: "正在統籌今日仙務" },
    { id: "codex", name: "Codex", room: "workshop", status: "work", task: "正在趕工坊插圖" },
    { id: "antigravity", name: "Antigravity", room: "workshop", status: "work", task: "正在做 3D 樓閣動效" },
    { id: "gemini", name: "Gemini", room: "study", status: "work", task: "正在寫文房文案" },
    { id: "workbuddy", name: "WorkBuddy", room: "harbor", status: "work", task: "正在準備發布" },
    { id: "metaai", name: "Meta AI", room: "observatory", status: "work", task: "正在觀星看流量" }
  ]
};

type SavedNeed = { id: string; title: string };

/* Meta records API → no-op so the page never depends on the artifact host */
async function callRecords(action: string, _args: Record<string, unknown>) {
  if (action === "records.list") return { records: [] as { id: string; value?: { title?: string } }[] };
  return {};
}

type MuseData = typeof DATA;
const DEMO = typeof location !== "undefined" && /[?&]demo=1/.test(location.search);
const LIVE_URLS = ["status.json", "https://raw.githubusercontent.com/stoneweiwei-dot/zhaowu-hall/data/status.json"];
const ROSTER: { k: string; id: string; name: string; room: "hall"|"workshop"|"study"|"observatory"|"review"|"harbor"|"rest" }[] = [
  { k: "白澤仙君", id: "baize", name: "白澤", room: "hall" },
  { k: "Codex", id: "codex", name: "Codex", room: "workshop" },
  { k: "Antigravity", id: "antigravity", name: "Antigravity", room: "workshop" },
  { k: "Venice", id: "venice", name: "Venice", room: "workshop" },
  { k: "WorkBuddy", id: "workbuddy", name: "WorkBuddy", room: "study" },
  { k: "DeepSeek", id: "deepseek", name: "DeepSeek", room: "study" },
  { k: "元寶", id: "yuanbao", name: "元寶", room: "study" },
  { k: "Meta AI", id: "metaai", name: "Meta AI", room: "study" },
  { k: "Gemini", id: "gemini", name: "Gemini", room: "observatory" },
  { k: "Grok", id: "grok", name: "Grok", room: "observatory" },
  { k: "Kimi", id: "kimi", name: "Kimi", room: "observatory" },
  { k: "Manus", id: "manus", name: "Manus", room: "observatory" },
  { k: "IMA", id: "ima", name: "IMA", room: "observatory" },
  { k: "ChatGPT", id: "chatgpt", name: "ChatGPT", room: "review" },
  { k: "Arena", id: "arena", name: "Arena", room: "review" },
];
function sydTime(iso?: string) {
  return new Intl.DateTimeFormat("en-GB", { timeZone: "Australia/Sydney", hour: "2-digit", minute: "2-digit", hour12: false }).format(iso ? new Date(iso) : new Date());
}
function shortText(text: string) {
  const t = String(text || "").replace(/\s+/g, " ").trim();
  const up = t.match(/網站上線\s*([0-9a-fA-F]{7,})/);
  if (up) return "網站上線 " + up[1].slice(0, 7);
  const mer = t.match(/已合併\s*(#\d+)[：:]\s*(.*)/);
  if (mer) {
    const rest = mer[2].replace(/[（(].*$/, "").split(/[，,、；;]/)[0].trim();
    return (mer[1] + " " + rest).trim();
  }
  const pr = t.match(/PR\s*(#\d+)\s*(等你合併|開啟|關閉)?[：:]?\s*(.*)/);
  if (pr) return [pr[1], pr[2] || "", (pr[3] || "").split(/[，,、；;]/)[0].trim()].filter(Boolean).join(" ");
  return t;
}
function fromLive(d: { updatedAt?: string; chars?: Record<string, { doing?: string; state?: string }>; feed?: { at?: string; text?: string }[]; needs?: { title?: string; url?: string }[] }): MuseData {
  const chars = d.chars || {};
  const agents = ROSTER.filter((r) => chars[r.k]?.state === "work").map((r) => ({
    id: r.id, name: r.name, room: r.room, status: "work" as const, task: chars[r.k]?.doing || "",
  }));
  const latest = (d.feed || []).slice(0, 3).map((f) => ({ time: sydTime(f.at), text: shortText(f.text || "") }));
  return {
    updatedAt: sydTime(d.updatedAt),
    latest: latest.length ? latest : [{ time: sydTime(d.updatedAt), text: "" }],
    needYou: (d.needs || []).map((n) => ({ title: n.title || "", url: n.url || "" })),
    agents,
  };
}
const EMPTY: MuseData = { updatedAt: "", latest: [{ time: "", text: "" }], needYou: [], agents: [] };

type Agent = (typeof DATA.agents)[number];
type RoomKey = "hall" | "workshop" | "study" | "observatory" | "review" | "harbor" | "rest";

const ROOM_LABEL: Record<RoomKey, string> = {
  observatory: "觀星台",
  rest: "休息室",
  study: "文房",
  review: "驗收室",
  workshop: "工坊",
  hall: "總管堂",
  harbor: "發布港",
};

function AgentFigure({ agent }: { agent: Agent }) {
  const robe =
    agent.id === "baize" ? "#fffaf0" :
    agent.id === "codex" ? "#2f6b55" :
    agent.id === "antigravity" ? "#bf3b2c" :
    agent.id === "gemini" ? "#f7ead0" :
    agent.id === "workbuddy" ? "#2f6b55" :
    "#a9cfc3";
  const robeDark =
    agent.id === "baize" ? "#e8dcb8" :
    agent.id === "codex" ? "#173f31" :
    agent.id === "antigravity" ? "#8e241a" :
    agent.id === "gemini" ? "#c69a2b" :
    agent.id === "workbuddy" ? "#bf3b2c" :
    "#6fa99a";
  const hair = agent.id === "antigravity" ? "#173f31" : agent.id === "gemini" ? "#6a4b18" : "#22392e";
  return (
    <svg viewBox="0 0 80 100" className="h-auto w-full" role="img" aria-label={agent.name}>
      {agent.id === "antigravity" && (
        <g fill="#c69a2b">
          <path d="M9 8 L11 13 L16 13 L12 16 L13 21 L9 18 L5 21 L6 16 L2 13 L7 13 Z" />
          <path d="M68 2 L70 7 L75 7 L71 10 L72 15 L68 12 L64 15 L65 10 L61 7 L66 7 Z" />
          <circle cx="73" cy="27" r="2.2" /><circle cx="4" cy="30" r="1.8" />
        </g>
      )}
      {/* hair / accessories behind head */}
      {agent.id === "baize" && (
        <g stroke="#c69a2b" strokeWidth="2.4" strokeLinecap="round" fill="none">
          <path d="M27 20 Q23 7 30 8" /><path d="M53 20 Q57 7 50 8" />
        </g>
      )}
      {agent.id === "gemini" && (
        <g fill="#c69a2b"><circle cx="20" cy="13" r="7" /><circle cx="60" cy="13" r="7" /><circle cx="20" cy="13" r="2.6" fill="#fffaf0" /><circle cx="60" cy="13" r="2.6" fill="#fffaf0" /></g>
      )}
      {/* head */}
      <circle cx="40" cy="30" r="24" fill="#ffe9c9" stroke="#d9b78f" strokeWidth="1" />
      <path d="M17 28 Q18 10 40 9 Q62 10 63 28 Q60 18 52 15 Q57 24 53 24 Q50 13 40 12 Q30 13 27 24 Q23 24 28 15 Q20 18 17 28 Z" fill={hair} />
      {agent.id === "codex" && <path d="M18 22 Q40 4 62 22 L62 15 Q40 -2 18 15 Z" fill="#173f31" />}
      {/* face */}
      <ellipse cx="31" cy="32" rx="2.6" ry="3.2" fill="#22392e" />
      <ellipse cx="49" cy="32" rx="2.6" ry="3.2" fill="#22392e" />
      <circle cx="32" cy="31" r="1" fill="#fff" /><circle cx="50" cy="31" r="1" fill="#fff" />
      <ellipse cx="24" cy="40" rx="4.5" ry="2.8" fill="#f3a99a" opacity=".85" />
      <ellipse cx="56" cy="40" rx="4.5" ry="2.8" fill="#f3a99a" opacity=".85" />
      <path d="M34 42 Q40 47 46 42" fill="none" stroke="#8a4b2d" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M37 37 Q40 39 43 37" fill="none" stroke="#d9b78f" strokeWidth="1.2" strokeLinecap="round" />
      {/* robe */}
      <path d="M24 54 Q40 47 56 54 L62 84 Q40 92 18 84 Z" fill={robe} stroke={robeDark} strokeWidth="1.4" />
      <path d="M40 52 L33 62 L40 70 L47 62 Z" fill={robeDark} opacity=".9" />
      <path d="M25 68 Q40 76 55 68" fill="none" stroke="#c69a2b" strokeWidth="1.6" />
      <path d="M18 84 Q40 92 62 84 L62 89 Q40 97 18 89 Z" fill={robeDark} />
      {/* arms + props */}
      {agent.id === "codex" && (
        <g>
          <rect x="54" y="58" width="13" height="22" rx="2" fill="#f1e7c8" stroke="#c69a2b" />
          <path d="M57 62 H64 M57 67 H64 M57 72 H62" stroke="#2f6b55" strokeWidth="1.3" />
          <circle cx="40" cy="80" r="3" fill="#bf3b2c" />
        </g>
      )}
      {agent.id === "workbuddy" && (
        <g>
          <line x1="58" y1="88" x2="58" y2="48" stroke="#8a6b17" strokeWidth="2" />
          <path d="M58 48 L74 54 L58 61 Z" fill="#bf3b2c" />
          <circle cx="66" cy="55" r="1.6" fill="#f0d67c" />
        </g>
      )}
      {agent.id === "metaai" && (
        <g>
          <rect x="52" y="56" width="20" height="8" rx="4" fill="#173f31" transform="rotate(-18 62 60)" />
          <circle cx="71" cy="53" r="5" fill="#f0d67c" stroke="#c69a2b" />
          <line x1="62" y1="64" x2="58" y2="76" stroke="#8a6b17" strokeWidth="2" />
        </g>
      )}
      {agent.id === "baize" && (
        <g>
          <circle cx="40" cy="63" r="4" fill="#f0d67c" stroke="#c69a2b" strokeWidth="1.2" />
          <circle cx="40" cy="63" r="1.5" fill="#bf3b2c" />
        </g>
      )}
      {agent.id === "gemini" && (
        <g fill="#bf3b2c"><circle cx="28" cy="70" r="2.4" /><circle cx="52" cy="70" r="2.4" /></g>
      )}
    </svg>
  );
}

function Cat() {
  return (
    <svg viewBox="0 0 92 76" className="h-auto w-full" role="img" aria-label="阿 biu">
      <g className="cat-tail">
        <path d="M14 58 Q2 56 6 42 Q9 32 18 36" fill="none" stroke="#7d90a0" strokeWidth="8" strokeLinecap="round" />
        <path d="M6 42 Q9 32 18 36" fill="none" stroke="#9db0bf" strokeWidth="3" strokeLinecap="round" />
      </g>
      <ellipse cx="46" cy="62" rx="28" ry="13" fill="#8498a8" />
      <path d="M20 26 L16 7 L33 17 Z" fill="#7d90a0" /><path d="M72 26 L76 7 L59 17 Z" fill="#7d90a0" />
      <path d="M23 22 L22 14 L29 18 Z" fill="#f2b8b0" /><path d="M69 22 L70 14 L63 18 Z" fill="#f2b8b0" />
      <circle cx="46" cy="31" r="26" fill="#8b9dab" />
      <ellipse cx="46" cy="34" rx="19" ry="16" fill="#a7b8c4" />
      <ellipse cx="34" cy="30" rx="5.2" ry="6" fill="#f0a83c" stroke="#7a4b10" strokeWidth=".8" />
      <ellipse cx="58" cy="30" rx="5.2" ry="6" fill="#f0a83c" stroke="#7a4b10" strokeWidth=".8" />
      <circle cx="34" cy="30" r="2" fill="#22392e" /><circle cx="58" cy="30" r="2" fill="#22392e" />
      <circle cx="35" cy="28" r="1" fill="#fff" /><circle cx="59" cy="28" r="1" fill="#fff" />
      <ellipse cx="25" cy="39" rx="4" ry="2.6" fill="#f0a8a0" opacity=".8" /><ellipse cx="67" cy="39" rx="4" ry="2.6" fill="#f0a8a0" opacity=".8" />
      <path d="M43 39 Q46 41 49 39" fill="none" stroke="#5b3a2d" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M41 44 Q46 47 51 44" fill="none" stroke="#5b3a2d" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M40 36 L46 40 L52 36" fill="#e9a09a" />
      {/* crown */}
      <path d="M35 8 L39 1 L46 6 L53 1 L57 8 L57 11 L35 11 Z" fill="#c69a2b" stroke="#8a6b17" strokeWidth=".8" />
      <circle cx="46" cy="7" r="1.6" fill="#bf3b2c" />
      {/* collar */}
      <path d="M28 52 Q46 59 64 52 L64 56 Q46 63 28 56 Z" fill="#bf3b2c" />
      <circle cx="46" cy="60" r="2.6" fill="#f0d67c" stroke="#c69a2b" />
      <path d="M20 33 Q13 35 9 32 M72 33 Q79 35 83 32" stroke="#e8eef2" strokeWidth="1.2" strokeLinecap="round" fill="none" />
    </svg>
  );
}

function Furniture({ room }: { room: RoomKey }) {
  if (room === "observatory") return (
    <div className="pointer-events-none absolute inset-x-1 top-7 flex items-end justify-between px-1">
      <svg viewBox="0 0 60 38" className="h-8 w-12 opacity-90"><rect x="28" y="18" width="4" height="18" fill="#8a6b17"/><rect x="20" y="30" width="20" height="4" fill="#8a6b17"/><rect x="10" y="4" width="34" height="10" rx="5" fill="#173f31" transform="rotate(-18 27 9)"/><circle cx="43" cy="3" r="4" fill="#f0d67c" stroke="#c69a2b"/></svg>
      <span className="text-[16px] leading-none text-[#c69a2b]">✦</span>
      <svg viewBox="0 0 34 30" className="h-7 w-7"><path d="M17 2 L20 12 L30 12 L22 18 L25 28 L17 22 L9 28 L12 18 L4 12 L14 12 Z" fill="#f0d67c" stroke="#c69a2b"/></svg>
    </div>
  );
  if (room === "rest") return (
    <div className="pointer-events-none absolute inset-x-2 top-9 flex items-end justify-center">
      <svg viewBox="0 0 64 36" className="h-8 w-14"><rect x="4" y="16" width="56" height="12" rx="6" fill="#d9c99a" stroke="#8a6b17"/><rect x="4" y="10" width="14" height="12" rx="4" fill="#f0d67c"/><rect x="52" y="12" width="8" height="22" fill="#8a6b17"/><circle cx="48" cy="14" r="6" fill="#fffaf0" stroke="#c69a2b"/></svg>
    </div>
  );
  if (room === "study") return (
    <div className="pointer-events-none absolute inset-x-1 top-7 flex items-start justify-between px-1">
      <svg viewBox="0 0 50 42" className="h-9 w-10"><rect x="5" y="24" width="40" height="4" fill="#8a6b17"/><rect x="10" y="28" width="4" height="10" fill="#8a6b17"/><rect x="36" y="28" width="4" height="10" fill="#8a6b17"/><rect x="14" y="14" width="18" height="11" rx="2" fill="#fffaf0" stroke="#c69a2b"/><path d="M17 17 H29 M17 21 H27" stroke="#2f6b55" strokeWidth="1.2"/></svg>
      <svg viewBox="0 0 28 44" className="h-9 w-5"><rect x="4" y="2" width="20" height="40" rx="3" fill="#f1e7c8" stroke="#c69a2b"/><path d="M9 10 H19 M9 16 H19 M9 22 H16" stroke="#173f31" strokeWidth="1.2"/></svg>
    </div>
  );
  if (room === "review") return (
    <div className="pointer-events-none absolute inset-x-2 top-8 flex items-center justify-center gap-1">
      <svg viewBox="0 0 44 32" className="h-7 w-9"><rect x="3" y="3" width="38" height="26" rx="2" fill="#fffaf0" stroke="#c69a2b"/><path d="M10 9 H34 M10 14 H28 M10 19 H32" stroke="#2f6b55" strokeWidth="1.4"/><circle cx="32" cy="22" r="5" fill="none" stroke="#bf3b2c" strokeWidth="1.6"/></svg>
      <span className="grid h-5 w-5 place-items-center rounded-full bg-[#bf3b2c] text-[10px] font-black text-white">1</span>
    </div>
  );
  if (room === "workshop") return (
    <div className="pointer-events-none absolute inset-x-1 top-7 flex items-start justify-between px-1">
      <svg viewBox="0 0 44 34" className="h-7 w-9"><rect x="4" y="18" width="36" height="5" fill="#8a6b17"/><path d="M8 18 L22 4 L36 18 Z" fill="#c69a2b"/><circle cx="22" cy="14" r="2" fill="#fffaf0"/></svg>
      <svg viewBox="0 0 30 30" className="h-6 w-6"><circle cx="15" cy="15" r="12" fill="#f0d67c" stroke="#c69a2b"/><path d="M15 7 V15 L21 19" stroke="#173f31" strokeWidth="1.6" fill="none"/></svg>
    </div>
  );
  if (room === "harbor") return (
    <div className="pointer-events-none absolute inset-x-2 top-7 flex items-end justify-center gap-1">
      <svg viewBox="0 0 52 34" className="h-7 w-10"><path d="M4 12 Q26 28 48 12 L44 22 Q26 32 8 22 Z" fill="#2f6b55"/><line x1="26" y1="4" x2="26" y2="18" stroke="#8a6b17" strokeWidth="2"/><path d="M26 4 L38 10 L26 13 Z" fill="#bf3b2c"/></svg>
      <svg viewBox="0 0 22 24" className="h-6 w-5"><circle cx="11" cy="10" r="7" fill="none" stroke="#8a6b17" strokeWidth="2.4"/><path d="M5 17 L11 22 L17 17" fill="none" stroke="#8a6b17" strokeWidth="2.4"/></svg>
    </div>
  );
  return (
    <div className="pointer-events-none absolute inset-x-2 top-7 flex items-start justify-between px-1">
      <svg viewBox="0 0 30 34" className="h-8 w-6"><rect x="10" y="4" width="10" height="22" rx="4" fill="#bf3b2c"/><path d="M10 10 H20 M10 16 H20" stroke="#f0d67c" strokeWidth="1.4"/><circle cx="15" cy="2" r="2" fill="#c69a2b"/></svg>
      <svg viewBox="0 0 42 30" className="h-7 w-9"><rect x="3" y="12" width="36" height="5" fill="#8a6b17"/><rect x="6" y="17" width="4" height="9" fill="#8a6b17"/><rect x="32" y="17" width="4" height="9" fill="#8a6b17"/><rect x="12" y="6" width="18" height="8" rx="2" fill="#fffaf0" stroke="#c69a2b"/></svg>
    </div>
  );
}

export default function App() {
  const [selected, setSelected] = useState<Agent | null>(null);
  const [needOpen, setNeedOpen] = useState(false);
  const [savedNeed, setSavedNeed] = useState<SavedNeed[]>([]);
  const [newTitle, setNewTitle] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [data, setData] = useState<MuseData>(DEMO ? DATA : EMPTY);

  useEffect(() => {
    if (DEMO) return;
    let stop = false;
    async function load() {
      for (const u of LIVE_URLS) {
        try {
          const c = new AbortController();
          const to = setTimeout(() => c.abort(), 8000);
          const r = await fetch(u + (u.indexOf("?") < 0 ? "?" : "&") + "t=" + Date.now(), { cache: "no-store", signal: c.signal });
          clearTimeout(to);
          if (!r.ok) continue;
          const j = await r.json();
          if (!stop) setData(fromLive(j));
          return;
        } catch { /* keep previous */ }
      }
    }
    load();
    const id = setInterval(load, 60000);
    const onVis = () => { if (!document.hidden) load(); };
    document.addEventListener("visibilitychange", onVis);
    return () => { stop = true; clearInterval(id); document.removeEventListener("visibilitychange", onVis); };
  }, []);

  async function reloadRecords() {
    const data = await callRecords("records.list", { collection: "need_items" });
    const records = Array.isArray(data?.records) ? data.records : [];
    const parsed: SavedNeed[] = [];
    for (const r of records) {
      const v = (r as { id: string; value?: { title?: unknown } }).value;
      if (typeof v?.title === "string") parsed.push({ id: r.id, title: v.title });
    }
    setSavedNeed(parsed);
  }

  useEffect(() => {
    let cancelled = false;
    reloadRecords().catch((e) => { if (!cancelled) setLoadError(e instanceof Error ? e.message : String(e)); });
    return () => { cancelled = true; };
  }, []);

  async function addNeedItem() {
    const title = newTitle.trim();
    if (!title) { setSaveError("請輸入標題"); return; }
    setSaving(true);
    setSaveError(null);
    setSaveMessage(null);
    try {
      await callRecords("records.create", { collection: "need_items", value: { title }, idempotency_key: `need-${Date.now()}-${title}` });
      await reloadRecords();
      setNewTitle("");
      setSaveMessage("已新增");
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : String(e));
    }
    setSaving(false);
  }

  async function removeNeedItem(id: string) {
    try {
      await callRecords("records.delete", { collection: "need_items", id });
      await reloadRecords();
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : String(e));
    }
  }

  const needCount = data.needYou.length + savedNeed.length;
  const working = data.agents.filter((a) => a.status === "work");
  const agentsIn = (room: RoomKey) => working.filter((a) => a.room === room);
  const latest = data.latest[0] || { time: "", text: "" };

  return (
    <div data-safe-area-inset-root style={{ boxSizing: "border-box", paddingTop: "var(--safe-area-inset-top)" }} className="min-h-[100dvh] w-full overflow-x-clip bg-[#f8f2dd] paper-texture">
      <style>{`
        @keyframes breathe { 0%,100%{ transform:scale(1)} 50%{ transform:scale(1.03)} }
        @keyframes walk { 0%,100%{ transform:translateX(-6px)} 50%{ transform:translateX(7px)} }
        @keyframes tailWag { 0%,100%{ transform:rotate(0deg)} 50%{ transform:rotate(5deg)} }
        @keyframes blinkDot { 0%,100%{ opacity:1; transform:scale(1)} 50%{ opacity:.45; transform:scale(.75)} }
        @keyframes floatCloud { 0%,100%{ transform:translateX(-6px)} 50%{ transform:translateX(6px)} }
        .breathe{ animation:breathe 2.6s ease-in-out infinite; transform-origin:50% 100%; }
        .walk{ animation:walk 3.6s ease-in-out infinite alternate; }
        .cat-tail{ animation:tailWag 2.8s ease-in-out infinite; transform-origin:16px 58px; }
        .blink-dot{ animation:blinkDot 1.8s ease-in-out infinite; }
        .float-cloud{ animation:floatCloud 5s ease-in-out infinite; }
      `}</style>

      <div className="mx-auto flex min-h-[100dvh] w-full max-w-[440px] flex-col px-2 pb-2 sm:px-3">
        {/* Header */}
        <header className="relative shrink-0 pt-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <div className="relative shrink-0 overflow-hidden rounded-[8px] border-2 border-[#8a6b17] bg-gradient-to-b from-[#f7df72] to-[#c69a2b] px-2.5 py-1.5 shadow-[0_3px_0_#8a6b17]">
                <div className="font-song text-[16px] font-black leading-none tracking-wide text-[#173f31]">昭梧 Official</div>
                <div className="mt-0.5 text-center text-[11px] font-bold tracking-[0.34em] text-[#173f31]">運營監控</div>
              </div>
              <div className="grid h-9 w-9 shrink-0 rotate-3 place-items-center rounded-[5px] bg-[#bf3b2c] font-song text-[18px] font-black text-[#fffaf0] shadow">昭</div>
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-[#8a7a56]">更新 {data.updatedAt}</div>
                <div className="mt-0.5 text-[10px] text-[#8a7a56]">天庭運轉中</div>
              </div>
            </div>
            <button onClick={() => setNeedOpen(true)} className="flex shrink-0 items-center gap-1 rounded-full bg-[#bf3b2c] px-2.5 py-1.5 text-[12px] font-bold text-white shadow active:scale-95">
              需要你 <span className="grid h-5 min-w-5 place-items-center rounded-full bg-white px-1 text-[12px] font-black text-[#bf3b2c]">{data.needYou.length}</span>
            </button>
          </div>
          <div className="mt-2 flex items-center gap-2 rounded-full border border-[#e2d3a4] bg-[#fffaf0]/90 px-3 py-1.5">
            <span className="blink-dot h-2 w-2 shrink-0 rounded-full bg-[#c69a2b]" />
            <p className="truncate text-[12px] font-bold text-[#173f31]"><span className="mr-1 text-[#8a6b17]">{latest.time}</span>{latest.text}</p>
          </div>
        </header>

        {/* Building */}
        <main className="relative mt-2 flex min-h-[620px] flex-1 flex-col">
          {/* Roof */}
          <div className="relative z-20 shrink-0">
            <div className="mx-auto h-3 w-[94%] rounded-t-[10px] bg-gradient-to-b from-[#f0d67c] to-[#c69a2b] shadow-sm" />
            <div className="relative mx-auto h-7 w-full bg-[#2f6b55] [clip-path:polygon(0_100%,8%_0,92%_0,100%_100%)]">
              <div className="absolute inset-x-[8%] top-0 h-[6px] bg-[#c69a2b]" />
              <div className="absolute inset-x-[12%] top-[10px] flex justify-between px-1"><span className="text-[9px] text-[#f0d67c]">◆</span><span className="text-[9px] text-[#f0d67c]">◆</span><span className="text-[9px] text-[#f0d67c]">◆</span><span className="text-[9px] text-[#f0d67c]">◆</span></div>
            </div>
            <div className="mx-auto -mt-0.5 h-2.5 w-[96%] bg-[#c69a2b]" />
            <div className="float-cloud absolute -top-1 left-1 h-3 w-10 rounded-full bg-white/90" />
            <div className="float-cloud absolute -top-2 right-2 h-2.5 w-8 rounded-full bg-white/80" style={{ animationDelay: ".8s" }} />
          </div>

          <div className="relative flex flex-1 flex-col overflow-hidden rounded-b-[16px] border-x-[6px] border-b-[6px] border-[#8a6b17] bg-[#f8f2dd] shadow-[0_18px_40px_rgba(47,107,85,.16)]">
            {/* 3F */}
            <section aria-label="三樓" className="grid flex-1 grid-cols-12 border-b-[5px] border-[#8a6b17]">
              <Room room="observatory" agents={agentsIn("observatory")} onSelect={setSelected} span="col-span-8 border-r-[5px] border-[#bf3b2c]" />
              <Room room="rest" agents={agentsIn("rest")} onSelect={setSelected} span="col-span-4" />
            </section>
            {/* 2F */}
            <section aria-label="二樓" className="grid flex-1 grid-cols-2 border-b-[5px] border-[#8a6b17]">
              <Room room="study" agents={agentsIn("study")} onSelect={setSelected} span="border-r-[5px] border-[#bf3b2c]" />
              <Room room="review" agents={agentsIn("review")} onSelect={setSelected} span="" />
            </section>
            {/* 1F */}
            <section aria-label="一樓" className="grid flex-1 grid-cols-12">
              <Room room="workshop" agents={agentsIn("workshop")} onSelect={setSelected} span="col-span-3 border-r-[5px] border-[#bf3b2c]" />
              <Room room="hall" agents={agentsIn("hall")} onSelect={setSelected} span="col-span-6 border-r-[5px] border-[#bf3b2c]" cat />
              <Room room="harbor" agents={agentsIn("harbor")} onSelect={setSelected} span="col-span-3" />
            </section>

            {/* floor labels strip */}
            <div className="pointer-events-none absolute right-1 top-1 z-10 flex flex-col gap-1 text-[9px] font-bold text-[#8a7a56]"><span>3F</span><span className="mt-[58px]">2F</span><span className="mt-[58px]">1F</span></div>
          </div>

          {/* base */}
          <div className="mx-auto h-3 w-[102%] shrink-0 rounded-b-lg bg-[#8a6b17]" />
          <div className="mx-auto -mt-1 flex w-full shrink-0 justify-between px-3 text-[10px] font-bold text-[#8a7a56]"><span>● 點小人看任務</span><span>阿 biu 在總管堂</span></div>
        </main>
      </div>

      {/* Selected agent card */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto pt-[max(1rem,var(--safe-area-inset-top))]" role="dialog" aria-modal="true" aria-label={`${selected.name}任務`}>
          <button aria-label="關閉" onClick={() => setSelected(null)} className="absolute inset-0 bg-[#173f31]/20" />
          <div className="relative mb-5 w-[min(360px,calc(100vw-2rem))] animate-rise rounded-[18px] border-2 border-[#c69a2b] bg-[#fffaf0] p-3 shadow-2xl">
            <div className="flex items-center gap-3">
              <span className="w-12 shrink-0"><AgentFigure agent={selected} /></span>
              <div className="min-w-0"><div className="font-song text-[18px] font-black text-[#173f31]">{selected.name}</div><p className="mt-0.5 text-[13px] leading-5 text-[#6c6248] [overflow-wrap:anywhere]">{selected.name} · {selected.task}</p></div>
              <button onClick={() => setSelected(null)} className="ml-auto shrink-0 rounded-full bg-[#eee2ba] px-2 py-1 text-xs font-bold">關閉</button>
            </div>
          </div>
        </div>
      )}

      {/* NeedYou */}
      {needOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto pt-[max(1rem,var(--safe-area-inset-top))] pb-6" role="dialog" aria-modal="true" aria-label="需要你">
          <div className="flex min-h-full items-center justify-center px-4">
            <button aria-label="關閉" onClick={() => setNeedOpen(false)} className="fixed inset-0 bg-[#173f31]/25" />
            <div className="relative w-full max-w-[360px] rounded-[18px] border-2 border-[#bf3b2c] bg-[#fffaf0] p-4 shadow-2xl">
              <div className="flex items-center justify-between"><h2 className="font-song text-[19px] font-black text-[#173f31]">需要你 <span className="text-[#bf3b2c]">{data.needYou.length}</span></h2><button onClick={() => setNeedOpen(false)} className="rounded-full bg-[#eee2ba] px-2.5 py-1 text-xs font-bold">關閉</button></div>
              <div className="mt-3 space-y-2">
                {data.needYou.map((n) => (
                  <a key={n.title} href={n.url} target="_blank" rel="noopener" className="flex items-center justify-between gap-2 rounded-xl border border-[#e2d3a4] bg-white px-3 py-3 text-left">
                    <span className="min-w-0 text-[14px] font-bold leading-5 text-[#173f31] [overflow-wrap:anywhere]">{n.title}</span>
                    <span className="shrink-0 text-[12px] font-bold text-[#bf3b2c]">查看 →</span>
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Room({ room, agents, onSelect, span, cat = false }: { room: RoomKey; agents: Agent[]; onSelect: (a: Agent) => void; span: string; cat?: boolean }) {
  return (
    <div className={`relative flex min-h-[170px] flex-col overflow-hidden bg-[#dff0e6] ${span}`}>
      <div className="absolute inset-x-0 top-0 z-10 flex justify-center">
        <span className="rounded-b-[8px] border border-t-0 border-[#8a6b17] bg-[#f0d67c] px-2 py-[3px] text-[11px] font-black leading-none text-[#173f31] shadow-sm">{ROOM_LABEL[room]}</span>
      </div>
      <div className="absolute inset-x-0 bottom-0 h-[26px] bg-[#e8d9a5] shadow-[inset_0_2px_0_#c69a2b]" />
      <Furniture room={room} />
      <div className="relative z-10 mt-auto flex items-end justify-center gap-0 px-0.5 pb-[16px]">
        {agents.map((a) => (
          <div key={a.id} className="walk" style={{ animationDuration: a.id === "codex" ? "3.2s" : a.id === "antigravity" ? "4s" : "3.6s" }}>
            <button onClick={() => onSelect(a)} aria-label={`查看${a.name}`} className={`breathe block w-[52px] active:scale-95 sm:w-[58px] ${a.room === "workshop" ? "w-[44px] sm:w-[48px]" : ""} ${a.room === "hall" ? "w-[58px] sm:w-[64px]" : ""}`}>
              <AgentFigure agent={a} />
              <span className="mt-[-4px] block truncate text-center text-[9px] font-bold text-[#173f31] [overflow-wrap:anywhere]">{a.name}</span>
            </button>
          </div>
        ))}
        {agents.length === 0 && <div className="pb-4 text-center text-[10px] text-[#8a7a56]">靜候中</div>}
      </div>
      {cat && (
        <div className="breathe pointer-events-none absolute bottom-[10px] left-1/2 z-20 w-[68px] -translate-x-[8px] sm:w-[76px]">
          <Cat />
          <div className="mt-[-4px] text-center text-[10px] font-black text-[#173f31]">阿 biu</div>
        </div>
      )}
      {cat && <div className="pointer-events-none absolute bottom-[44px] left-1/2 z-10 h-8 w-10 -translate-x-1/2 rounded-full bg-[#c69a2b]/20 blur-[2px]" />}
    </div>
  );
}
