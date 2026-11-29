import { useState } from "react";
import { Activity, CalendarDays, Dumbbell, History, Settings, Plus, Check } from "lucide-react";

type Tab = "today" | "plan" | "history" | "settings";
const tabs: { id: Tab; label: string; icon: typeof Activity }[] = [
  { id: "today", label: "Dnes", icon: Activity },
  { id: "plan", label: "Plán", icon: CalendarDays },
  { id: "history", label: "Historie", icon: History },
  { id: "settings", label: "Nastavení", icon: Settings },
];

export default function App() {
  const [tab, setTab] = useState<Tab>("today");
  const [started, setStarted] = useState(false);
  const [done, setDone] = useState(false);
  return <div className="app-shell">
    <header className="topbar"><div className="brand-mark"><Dumbbell size={20}/></div><div><div className="brand">Fitko</div><div className="subtitle">Tréninkový deník</div></div><span className="local-pill">● Pouze v zařízení</span></header>
    <main>
      {tab === "today" && <>
        <section className="welcome"><p className="eyebrow">NEDĚLE · 29. LISTOPADU</p><h1>Každý trénink<br/>se počítá.</h1><p className="muted">Připraven zaznamenat dnešní progres?</p></section>
        <section className="panel workout-panel"><div className="panel-head"><div><p className="eyebrow">DNEŠNÍ TRÉNINK</p><h2>{started ? "Trénink probíhá" : "Zatím není naplánován"}</h2></div><span className="icon-tile"><Dumbbell/></span></div>
          {done ? <div className="success"><Check size={18}/> Trénink dokončen. Skvělá práce!</div> : <><p className="muted">{started ? "Záznam tréninku bude doplněn v další fázi." : "Až doplníme tvůj tréninkový plán, zobrazí se zde cviky a rychlé zaznamenání sérií."}</p><button className="primary" onClick={()=>setStarted(v=>!v)}>{started ? "Ukončit ukázkový trénink" : "Začít trénink"} <span>→</span></button>{started && <button className="secondary" onClick={()=>setDone(true)}>Označit jako dokončený</button>}</>}
        </section>
        <section className="stats-grid"><div className="stat-card"><span className="muted">Tréninky</span><strong>—</strong><small>zatím bez záznamů</small></div><div className="stat-card"><span className="muted">Progrese</span><strong>—</strong><small>čeká na první měření</small></div></section>
        <section className="notice"><strong>Začínáme bezpečně</strong><p>Plány a měření doplníme až po ověření tvých údajů. Zatím aplikace neobsahuje žádná osobní data.</p></section>
      </>}
      {tab === "plan" && <section className="page-section"><p className="eyebrow">TVŮJ PROGRAM</p><h1>Tréninkový plán</h1><div className="empty-state"><CalendarDays size={30}/><h3>Plán zatím není vložený</h3><p>Po doplnění ověřených tréninků se zde zobrazí jednotlivé dny, cviky a cílové série.</p></div></section>}
      {tab === "history" && <section className="page-section"><p className="eyebrow">ZÁZNAMY A PROGRES</p><h1>Historie</h1><div className="empty-state"><History size={30}/><h3>Zatím žádné záznamy</h3><p>Dokončené tréninky a měření se budou ukládat lokálně v telefonu.</p></div></section>}
      {tab === "settings" && <section className="page-section"><p className="eyebrow">PREFERENCE</p><h1>Nastavení</h1><div className="setting-row"><div><strong>Ukládání dat</strong><p>Lokálně v tomto zařízení</p></div><span className="status">Aktivní</span></div><div className="setting-row"><div><strong>Zálohování</strong><p>Export a obnova zálohy budou doplněny.</p></div><span className="muted">Připravuje se</span></div><div className="setting-row"><div><strong>AI trenér</strong><p>Bez API klíče; souhrn pro ChatGPT později.</p></div><span className="muted">Vypnuto</span></div></section>}
    </main>
    <nav className="bottom-nav">{tabs.map(({id,label,icon:Icon})=><button key={id} className={tab===id?"nav-item active":"nav-item"} onClick={()=>setTab(id)}><Icon size={20}/><span>{label}</span></button>)}</nav>
  </div>;
}
