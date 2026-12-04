import React, { useEffect, useRef, useState } from 'react';
import bgUrl from "./assets/00a7bd1d3c109b28-bg-pavilion.png";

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

type Agent = (typeof DATA.agents)[number];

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


const POS: Record<string, { left: string; top: string }> = {
  metaai: { left: "48%", top: "18%" },
  gemini: { left: "24%", top: "51%" },
  codex: { left: "18%", top: "84%" },
  antigravity: { left: "28%", top: "85%" },
  baize: { left: "46%", top: "84%" },
  workbuddy: { left: "79%", top: "90%" },
};

function Face({ cx = 45 }: { cx?: number }) {
  return (
    <g>
      <ellipse cx={cx - 20} cy={42} rx={5.2} ry="3" fill="#f2a49a" opacity=".8" />
      <ellipse cx={cx + 20} cy={42} rx={5.2} ry="3" fill="#f2a49a" opacity=".8" />
      <ellipse cx={cx - 11} cy={36} rx="3.3" ry="4" fill="#22392e" />
      <ellipse cx={cx + 11} cy={36} rx="3.3" ry="4" fill="#22392e" />
      <circle cx={cx - 9.8} cy={34.4} r="1.25" fill="#fff" />
      <circle cx={cx + 12.2} cy={34.4} r="1.25" fill="#fff" />
      <path d={`M ${cx - 15} 28 Q ${cx - 11} 25.5 ${cx - 7} 28`} fill="none" stroke="#8a4b2d" strokeWidth="1.1" strokeLinecap="round" />
      <path d={`M ${cx + 7} 28 Q ${cx + 11} 25.5 ${cx + 15} 28`} fill="none" stroke="#8a4b2d" strokeWidth="1.1" strokeLinecap="round" />
      <path d={`M ${cx - 5} 46 Q ${cx} 50 ${cx + 5} 46`} fill="none" stroke="#8a4b2d" strokeWidth="1.5" strokeLinecap="round" />
      <path d={`M ${cx - 1.5} 40 Q ${cx} 42 ${cx + 1.5} 40`} fill="none" stroke="#d9b78f" strokeWidth="1" strokeLinecap="round" />
    </g>
  );
}

function AgentFigure({ agent }: { agent: Agent }) {
  const isBaize = agent.id === "baize";
  const isCodex = agent.id === "codex";
  const isAnti = agent.id === "antigravity";
  const isGemini = agent.id === "gemini";
  const isBuddy = agent.id === "workbuddy";
  const robe = isBaize ? "#fffaf0" : isCodex ? "#2f6b55" : isAnti ? "#bf3b2c" : isGemini ? "#fff6d8" : isBuddy ? "#2f6b55" : "#a9cfc3";
  const robeDark = isBaize ? "#e8dcb8" : isCodex ? "#173f31" : isAnti ? "#8e241a" : isGemini ? "#c69a2b" : isBuddy ? "#bf3b2c" : "#6fa99a";
  const hair = isGemini ? "#6a4b18" : isAnti ? "#173f31" : "#22392e";
  return (
    <svg viewBox="0 0 90 120" className="block h-full w-auto drop-shadow-[0_3px_2px_rgba(23,63,49,.18)]" role="img" aria-label={agent.name}>
      {isAnti && (
        <g fill="#f0d67c" stroke="#c69a2b" strokeWidth=".7">
          <path d="M6 12 L8 18 L14 18 L9 21 L11 27 L6 23 L1 27 L3 21 L-2 18 L4 18 Z" transform="translate(2,0)" />
          <path d="M76 6 L78 11 L83 11 L79 14 L80 19 L76 16 L72 19 L73 14 L69 11 L74 11 Z" />
          <circle cx="84" cy="34" r="2.4" /><circle cx="4" cy="42" r="1.8" />
        </g>
      )}
      {/* hair back / accessories */}
      {isBaize && (
        <g stroke="#c69a2b" strokeWidth="2.2" strokeLinecap="round" fill="#fffaf0">
          <path d="M32 22 Q26 8 34 10 Q31 16 34 20 Z" /><path d="M58 22 Q64 8 56 10 Q59 16 56 20 Z" />
          <circle cx="34" cy="10" r="2.4" fill="#f0d67c" /><circle cx="56" cy="10" r="2.4" fill="#f0d67c" />
        </g>
      )}
      {isGemini && (
        <g fill="#c69a2b">
          <circle cx="24" cy="14" r="8" /><circle cx="66" cy="14" r="8" />
          <circle cx="24" cy="14" r="3" fill="#fffaf0" /><circle cx="66" cy="14" r="3" fill="#fffaf0" />
          <circle cx="24" cy="14" r="1.2" fill="#bf3b2c" /><circle cx="66" cy="14" r="1.2" fill="#bf3b2c" />
        </g>
      )}
      {isCodex && <path d="M20 26 Q45 6 70 26 L70 16 Q45 -2 20 16 Z" fill="#173f31" />}
      {isBuddy && <path d="M24 16 Q45 4 66 16 L66 10 Q45 -2 24 10 Z" fill="#173f31" />}
      {/* head */}
      <circle cx="45" cy="35" r="28" fill="#ffe9c9" stroke="#d9b78f" strokeWidth="1" />
      <path d={`M19 33 Q20 12 45 11 Q70 12 71 33 Q68 21 59 17 Q64 27 59 27 Q56 15 45 14 Q34 15 31 27 Q26 27 31 17 Q22 21 19 33 Z`} fill={hair} />
      {isBaize && <circle cx="45" cy="13" r="3.6" fill="#c69a2b" stroke="#8a6b17" strokeWidth=".7" />}
      {isGemini && <path d="M39 10 Q45 5 51 10 Q45 13 39 10 Z" fill="#bf3b2c" />}
      <Face />
      {/* robe */}
      <path d="M28 62 Q45 54 62 62 L70 102 Q45 110 20 102 Z" fill={robe} stroke={robeDark} strokeWidth="1.4" />
      <path d="M45 60 L36 71 L45 80 L54 71 Z" fill={robeDark} opacity=".92" />
      <path d="M45 60 L45 80" stroke="#f0d67c" strokeWidth="1" />
      <path d="M28 76 Q45 84 62 76" fill="none" stroke="#c69a2b" strokeWidth="1.6" />
      <path d="M32 84 Q45 90 58 84" fill="none" stroke={robeDark} strokeWidth="1" opacity=".6" />
      {/* belt */}
      <path d="M22 88 Q45 96 68 88 L68 93 Q45 101 22 93 Z" fill={robeDark} />
      <circle cx="45" cy="92" r="3.2" fill="#f0d67c" stroke="#c69a2b" strokeWidth=".8" />
      {/* pattern dots */}
      <g fill="#c69a2b" opacity={isGemini ? ".9" : ".65"}>
        <circle cx="31" cy="70" r="1.3" /><circle cx="59" cy="70" r="1.3" /><circle cx="31" cy="81" r="1.1" /><circle cx="59" cy="81" r="1.1" />
      </g>
      {isBaize && (
        <g>
          <circle cx="45" cy="68" r="4.2" fill="#f0d67c" stroke="#c69a2b" strokeWidth="1" />
          <circle cx="45" cy="68" r="1.6" fill="#bf3b2c" />
          <path d="M38 98 Q45 102 52 98" fill="none" stroke="#c69a2b" strokeWidth="1.2" />
        </g>
      )}
      {/* sleeves + props */}
      {isCodex && (
        <g>
          <rect x="58" y="66" width="15" height="26" rx="3" fill="#f1e7c8" stroke="#c69a2b" strokeWidth="1" />
          <path d="M61 71 H70 M61 76 H70 M61 81 H68" stroke="#2f6b55" strokeWidth="1.2" />
          <circle cx="45" cy="100" r="2.6" fill="#bf3b2c" />
        </g>
      )}
      {isAnti && (
        <g fill="#f0d67c" stroke="#c69a2b" strokeWidth=".6">
          <circle cx="68" cy="72" r="4" /><circle cx="22" cy="72" r="3" />
        </g>
      )}
      {isGemini && <g fill="#bf3b2c"><circle cx="31" cy="78" r="2.2" /><circle cx="59" cy="78" r="2.2" /></g>}
      {isBuddy && (
        <g>
          <line x1="64" y1="100" x2="64" y2="56" stroke="#8a6b17" strokeWidth="2" />
          <path d="M64 56 L81 63 L64 70 Z" fill="#bf3b2c" />
          <circle cx="72" cy="63" r="1.6" fill="#f0d67c" />
        </g>
      )}
      {agent.id === "metaai" && (
        <g>
          <rect x="58" y="64" width="22" height="9" rx="4.5" fill="#173f31" transform="rotate(-14 69 68)" />
          <circle cx="80" cy="60" r="5.4" fill="#f0d67c" stroke="#c69a2b" strokeWidth="1" />
          <line x1="66" y1="74" x2="62" y2="86" stroke="#8a6b17" strokeWidth="2" />
        </g>
      )}
      {/* shoes */}
      <path d="M28 104 Q34 110 40 106 L40 102 L28 102 Z" fill="#173f31" />
      <path d="M62 104 Q56 110 50 106 L50 102 L62 102 Z" fill="#173f31" />
    </svg>
  );
}

function CatFigure() {
  return (
    <svg viewBox="0 0 92 92" className="block h-full w-auto drop-shadow-[0_3px_2px_rgba(23,63,49,.18)]" role="img" aria-label="阿 biu">
      <g className="cat-tail">
        <path d="M14 68 Q2 66 6 50 Q9 38 20 42" fill="none" stroke="#7d90a0" strokeWidth="9" strokeLinecap="round" />
        <path d="M6 50 Q9 38 20 42" fill="none" stroke="#9db0bf" strokeWidth="3.4" strokeLinecap="round" />
      </g>
      <ellipse cx="46" cy="74" rx="29" ry="14" fill="#8498a8" />
      <path d="M20 32 L16 10 L34 21 Z" fill="#7d90a0" /><path d="M72 32 L76 10 L58 21 Z" fill="#7d90a0" />
      <path d="M23 28 L22 18 L30 23 Z" fill="#f2b8b0" /><path d="M69 28 L70 18 L62 23 Z" fill="#f2b8b0" />
      <circle cx="46" cy="38" r="27" fill="#8b9dab" />
      <ellipse cx="46" cy="42" rx="20" ry="17" fill="#a7b8c4" />
      <ellipse cx="33" cy="37" rx="5.6" ry="6.4" fill="#f0a83c" stroke="#7a4b10" strokeWidth=".8" />
      <ellipse cx="59" cy="37" rx="5.6" ry="6.4" fill="#f0a83c" stroke="#7a4b10" strokeWidth=".8" />
      <circle cx="33" cy="37" r="2.1" fill="#22392e" /><circle cx="59" cy="37" r="2.1" fill="#22392e" />
      <circle cx="34" cy="35" r="1.1" fill="#fff" /><circle cx="60" cy="35" r="1.1" fill="#fff" />
      <ellipse cx="24" cy="47" rx="4.2" ry="2.8" fill="#f0a8a0" opacity=".85" /><ellipse cx="68" cy="47" rx="4.2" ry="2.8" fill="#f0a8a0" opacity=".85" />
      <path d="M42 46 L46 49 L50 46" fill="#e9a09a" stroke="#5b3a2d" strokeWidth=".8" />
      <path d="M40 53 Q46 57 52 53" fill="none" stroke="#5b3a2d" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M18 40 Q10 42 5 38 M74 40 Q82 42 87 38 M19 46 Q12 47 7 45 M73 46 Q80 47 85 45" stroke="#e8eef2" strokeWidth="1.2" strokeLinecap="round" fill="none" />
      <path d="M34 12 L38 3 L46 9 L54 3 L58 12 L58 16 L34 16 Z" fill="#c69a2b" stroke="#8a6b17" strokeWidth=".8" />
      <circle cx="46" cy="11" r="1.8" fill="#bf3b2c" />
      <path d="M28 62 Q46 70 64 62 L64 67 Q46 75 28 67 Z" fill="#bf3b2c" />
      <circle cx="46" cy="71" r="2.8" fill="#f0d67c" stroke="#c69a2b" />
      <ellipse cx="32" cy="74" rx="5" ry="4" fill="#a7b8c4" /><ellipse cx="60" cy="74" rx="5" ry="4" fill="#a7b8c4" />
    </svg>
  );
}

function ScrollCard({ children, onClose, label }: { children: React.ReactNode; onClose: () => void; label: string }) {
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto pt-[max(1rem,var(--safe-area-inset-top))] pb-6" role="dialog" aria-modal="true" aria-label={label}>
      <div className="flex min-h-full items-end justify-center px-4 sm:items-center">
        <button aria-label="關閉" onClick={onClose} className="fixed inset-0 bg-[#173f31]/20" />
        <div className="relative w-full max-w-[360px]">
          <div className="flex justify-between px-2"><span className="block h-3 w-8 rounded-full bg-gradient-to-b from-[#f0d67c] to-[#8a6b17] shadow" /><span className="block h-3 w-8 rounded-full bg-gradient-to-b from-[#f0d67c] to-[#8a6b17] shadow" /></div>
          <div className="relative rounded-[16px] border border-[#c69a2b] bg-[#fffaf0]/98 p-4 shadow-[0_18px_40px_rgba(47,107,85,.22)]">
            <span className="absolute left-3 top-3 grid h-7 w-7 rotate-3 place-items-center rounded-[4px] bg-[#bf3b2c] font-song text-[14px] font-black text-[#fffaf0]">昭</span>
            <button onClick={onClose} className="absolute right-3 top-3 rounded-full bg-[#eee2ba] px-2.5 py-1 text-xs font-bold text-[#173f31]">關閉</button>
            {children}
          </div>
          <div className="flex justify-between px-2"><span className="block h-3 w-8 rounded-full bg-gradient-to-b from-[#f0d67c] to-[#8a6b17] shadow" /><span className="block h-3 w-8 rounded-full bg-gradient-to-b from-[#f0d67c] to-[#8a6b17] shadow" /></div>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [selected, setSelected] = useState<Agent | null>(null);
  const [needOpen, setNeedOpen] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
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
  const latest = data.latest[0] || { time: "", text: "" };
  const working = data.agents.filter((a) => a.status === "work");

  useEffect(() => {
    const el = stageRef.current;
    if (el) el.scrollLeft = Math.max(0, (el.scrollWidth - el.clientWidth) * 0.32);
  }, []);

  return (
    <div data-safe-area-inset-root style={{ boxSizing: "border-box", paddingTop: "var(--safe-area-inset-top)" }} className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-[#f8f2dd]">
      <style>{`
        @keyframes breathe { 0%,100%{ transform:translate(-50%,-100%) scale(1)} 50%{ transform:translate(-50%,-100%) scale(1.04)} }
        @keyframes blinkDot { 0%,100%{ opacity:1; transform:scale(1)} 50%{ opacity:.45; transform:scale(.75)} }
        @keyframes tailWag { 0%,100%{ transform:rotate(0deg)} 50%{ transform:rotate(4deg)} }
        .breathe{ animation:breathe 2.8s ease-in-out infinite; transform-origin:50% 100%; }
        .blink-dot{ animation:blinkDot 1.8s ease-in-out infinite; }
        .cat-tail{ animation:tailWag 2.8s ease-in-out infinite; transform-origin:16px 66px; }
      `}</style>

      {/* top translucent rice-paper overlay */}
      <div className="pointer-events-none absolute left-[10px] right-[10px] top-[calc(var(--safe-area-inset-top)+10px)] z-30">
        <div className="rounded-[14px] border border-[#c69a2b]/80 bg-[#fffaf0]/80 shadow-[0_8px_24px_rgba(198,154,43,.22)] backdrop-blur-md">
          <div className="flex items-center gap-2 px-2.5 py-1.5">
            <span className="grid h-6 w-6 shrink-0 rotate-3 place-items-center rounded-[4px] bg-[#bf3b2c] font-song text-[13px] font-black text-[#fffaf0]">昭</span>
            <h1 className="min-w-0 flex-1 truncate font-song text-[15px] font-black leading-none text-[#c69a2b]">昭梧 Official <span className="text-[12px] text-[#173f31]">運營監控</span></h1>
            <span className="shrink-0 text-[11px] font-bold text-[#6c6248]">更新 {data.updatedAt}</span>
            <button onClick={() => setNeedOpen(true)} className="pointer-events-auto flex shrink-0 items-center gap-1 rounded-full bg-[#bf3b2c] px-2 py-1 text-[11px] font-bold text-white shadow active:scale-95">
              需要你 <span className="grid h-4 min-w-4 place-items-center rounded-full bg-white px-1 text-[11px] font-black text-[#bf3b2c]">{data.needYou.length}</span>
            </button>
          </div>
          <div className="flex items-center gap-2 border-t border-[#c69a2b]/30 px-2.5 py-1">
            <span className="blink-dot h-1.5 w-1.5 shrink-0 rounded-full bg-[#c69a2b]" />
            <p className="truncate text-[11px] font-bold text-[#173f31]"><span className="mr-1 text-[#8a6b17]">{latest.time}</span><span className="[overflow-wrap:anywhere]">{latest.text}</span></p>
          </div>
        </div>
      </div>

      {/* stage */}
      <div ref={stageRef} className="stage flex-1 overflow-x-auto overflow-y-hidden bg-[#f8f2dd]">
        <div className="scene relative h-full w-max">
          <img src={bgUrl} alt="昭梧文曲殿樓閣" className="block h-full w-auto max-w-none" onLoad={() => { const el = stageRef.current; if (el) el.scrollLeft = Math.max(0, (el.scrollWidth - el.clientWidth) * 0.32); }} />
          {working.map((agent) => {
            const p = POS[agent.id];
            if (!p) return null;
            return (
              <div key={agent.id} className="breathe absolute z-10" style={{ left: p.left, top: p.top }}>
                <button onClick={() => setSelected(agent)} aria-label={`查看${agent.name}`} className="relative block h-[64px] w-[64px] active:scale-95 sm:h-[74px] sm:w-[74px]">
                  <span className="absolute -bottom-1 left-1/2 h-[6px] w-[78%] -translate-x-1/2 rounded-[50%] bg-[#173f31]/20 blur-[2px]" />
                  <span className="relative block h-full w-full"><AgentFigure agent={agent} /></span>
                  <span className="absolute -bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-[#c69a2b]/60 bg-[#fffaf0]/90 px-1.5 py-px text-[9px] font-bold text-[#173f31]">{agent.name}</span>
                </button>
              </div>
            );
          })}
          <div className="breathe absolute z-10" style={{ left: "56%", top: "86%" }}>
            <div className="relative h-[56px] w-[56px] sm:h-[64px] sm:w-[64px]">
              <span className="absolute -bottom-1 left-1/2 h-[6px] w-[86%] -translate-x-1/2 rounded-[50%] bg-[#173f31]/20 blur-[2px]" />
              <span className="relative block h-full w-full"><CatFigure /></span>
              <span className="absolute -bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-[#c69a2b]/60 bg-[#fffaf0]/90 px-1.5 py-px text-[9px] font-bold text-[#173f31]">阿 biu</span>
            </div>
          </div>
        </div>
      </div>

      {selected && (
        <ScrollCard onClose={() => setSelected(null)} label={`${selected.name}任務`}>
          <div className="flex items-center gap-3 pl-8 pt-1">
            <span className="h-[64px] w-[48px] shrink-0"><AgentFigure agent={selected} /></span>
            <div className="min-w-0">
              <div className="font-song text-[18px] font-black text-[#173f31]">{selected.name}</div>
              <p className="mt-1 text-[13px] leading-5 text-[#6c6248] [overflow-wrap:anywhere]">{selected.name} · {selected.task}</p>
            </div>
          </div>
        </ScrollCard>
      )}

      {needOpen && (
        <ScrollCard onClose={() => setNeedOpen(false)} label="需要你">
          <h2 className="pl-8 pt-1 font-song text-[18px] font-black text-[#173f31]">需要你 <span className="text-[#bf3b2c]">{data.needYou.length}</span></h2>
          <div className="mt-3 space-y-2">
            {data.needYou.map((n) => (
              <a key={n.title} href={n.url} target="_blank" rel="noopener" className="flex items-center justify-between gap-2 rounded-xl border border-[#e2d3a4] bg-white px-3 py-3 text-left">
                <span className="min-w-0 text-[14px] font-bold leading-5 text-[#173f31] [overflow-wrap:anywhere]">{n.title}</span>
                <span className="shrink-0 text-[12px] font-bold text-[#bf3b2c]">查看 →</span>
              </a>
            ))}
          </div>
        </ScrollCard>
      )}
    </div>
  );
}
