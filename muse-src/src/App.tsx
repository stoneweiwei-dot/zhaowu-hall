import React, { useEffect, useRef, useState } from 'react';
import bgUrl from "./assets/00a7bd1d3c109b28-bg-pavilion.png";
import imgBaize from "./assets/chars/baize.webp";
import imgCodex from "./assets/chars/codex.webp";
import imgAntigravity from "./assets/chars/antigravity.webp";
import imgGemini from "./assets/chars/gemini.webp";
import imgWorkbuddy from "./assets/chars/workbuddy.webp";
import imgMetaai from "./assets/chars/metaai.webp";
import imgAbiu from "./assets/chars/abiu.webp";

const CHAR_IMG: Record<string, string> = {
  baize: imgBaize,
  codex: imgCodex,
  antigravity: imgAntigravity,
  gemini: imgGemini,
  workbuddy: imgWorkbuddy,
  metaai: imgMetaai,
};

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
  metaai: { left: "45%", top: "24.8%" },
  gemini: { left: "30%", top: "59.5%" },
  codex: { left: "20.5%", top: "87.5%" },
  antigravity: { left: "29.5%", top: "87.5%" },
  baize: { left: "46%", top: "86%" },
  workbuddy: { left: "79%", top: "90%" },
};

function AgentFigure({ agent }: { agent: Agent }) {
  const src = CHAR_IMG[agent.id];
  if (!src) return null;
  return <img src={src} alt={agent.name} className="block h-full w-auto max-w-none object-contain object-bottom drop-shadow-[0_3px_2px_rgba(23,63,49,.18)]" draggable={false} />;
}

function CatFigure() {
  return <img src={imgAbiu} alt="阿 biu" className="block h-full w-auto max-w-none object-contain object-bottom drop-shadow-[0_3px_2px_rgba(23,63,49,.18)]" draggable={false} />;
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
                <button onClick={() => setSelected(agent)} aria-label={`查看${agent.name}`} className="relative block h-[128px] w-auto active:scale-95 sm:h-[148px]">
                  <span className="absolute -bottom-1 left-1/2 h-[6px] w-[78%] -translate-x-1/2 rounded-[50%] bg-[#173f31]/20 blur-[2px]" />
                  <span className="relative block h-full w-auto"><AgentFigure agent={agent} /></span>
                  <span className="absolute -bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-[#c69a2b]/60 bg-[#fffaf0]/90 px-1.5 py-px text-[9px] font-bold text-[#173f31]">{agent.name}</span>
                </button>
              </div>
            );
          })}
          <div className="breathe absolute z-10" style={{ left: "56%", top: "86%" }}>
            <div className="relative h-[112px] w-auto sm:h-[128px]">
              <span className="absolute -bottom-1 left-1/2 h-[6px] w-[86%] -translate-x-1/2 rounded-[50%] bg-[#173f31]/20 blur-[2px]" />
              <span className="relative block h-full w-auto"><CatFigure /></span>
              <span className="absolute -bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-[#c69a2b]/60 bg-[#fffaf0]/90 px-1.5 py-px text-[9px] font-bold text-[#173f31]">阿 biu</span>
            </div>
          </div>
        </div>
      </div>

      {selected && (
        <ScrollCard onClose={() => setSelected(null)} label={`${selected.name}任務`}>
          <div className="flex items-center gap-3 pl-8 pt-1">
            <span className="h-[72px] w-auto shrink-0"><AgentFigure agent={selected} /></span>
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
