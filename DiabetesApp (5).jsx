import { useState, useEffect } from "react";

// ─── MOCK DATA ────────────────────────────────────────────────────────────────
const CHILD = {
  name: "Марко",
  age: 6,
  targetLow: 3.9,
  targetHigh: 10.0,
  alertLow: 3.5,
  alertHigh: 13.0,
};

const MOCK_EVENTS = [
  { id: 1, type: "glucose", value: 7.2, context: "before_meal", time: "08:05", label: "Глюкоза", ago: "3 год тому" },
  { id: 2, type: "meal", mealType: "breakfast", foods: "Вівсянка, яблуко", bu: 3.5, time: "08:10", label: "Сніданок", ago: "3 год тому" },
  { id: 3, type: "insulin", name: "Актрапід", dose: 4, site: "живіт л.", time: "08:08", label: "Інсулін", ago: "3 год тому" },
  { id: 4, type: "glucose", value: 9.4, context: "after_meal", time: "10:10", label: "Глюкоза", ago: "1 год тому" },
  { id: 5, type: "meal", mealType: "morning_snack", foods: "Груша", bu: 1.5, time: "10:30", label: "Перекус", ago: "40 хв тому" },
  { id: 6, type: "glucose", value: 5.8, context: "before_meal", time: "11:15", label: "Глюкоза", ago: "10 хв тому" },
];

const MEAL_TYPES = {
  breakfast: { label: "Сніданок", emoji: "🌤", time: "07:00" },
  morning_snack: { label: "Перекус зранку", emoji: "🍎", time: "09:50–10:00" },
  lunch: { label: "Обід", emoji: "🍽", time: "~12:50" },
  afternoon_snack: { label: "Полуденок", emoji: "🧁", time: "15:00–16:00" },
  dinner: { label: "Вечеря", emoji: "🍌", time: "~19:00" },
  evening_snack: { label: "Підвечірок", emoji: "🌙", time: "~21:00" },
};

// Відсортовано за частотою використання
const INJECTION_SITES = [
  { id: "arm_r",     label: "рука п.",      emoji: "💪", freq: "часто" },
  { id: "arm_l",     label: "рука л.",      emoji: "💪", freq: "часто" },
  { id: "glutes_r",  label: "ягодиці п.",   emoji: "🟣", freq: "базальний" },
  { id: "glutes_l",  label: "ягодиці л.",   emoji: "🟣", freq: "базальний" },
  { id: "thigh_r",   label: "стегно п.",    emoji: "🦵", freq: "рідко" },
  { id: "thigh_l",   label: "стегно л.",    emoji: "🦵", freq: "рідко" },
  { id: "abdomen_r", label: "живіт п.",     emoji: "⭕", freq: "рідко" },
  { id: "abdomen_l", label: "живіт л.",     emoji: "⭕", freq: "рідко" },
];

// Прості харчові продукти для розрахунку ХО (вуглеводи на 100г / 12)
const FOOD_DB = [
  { name: "Хліб білий",       carbs: 49, unit: "г" },
  { name: "Хліб чорний",      carbs: 40, unit: "г" },
  { name: "Вівсянка варена",  carbs: 12, unit: "г" },
  { name: "Рис варений",      carbs: 28, unit: "г" },
  { name: "Гречка варена",    carbs: 20, unit: "г" },
  { name: "Картопля варена",  carbs: 17, unit: "г" },
  { name: "Банан",            carbs: 23, unit: "г" },
  { name: "Яблуко",           carbs: 14, unit: "г" },
  { name: "Груша",            carbs: 15, unit: "г" },
  { name: "Молоко",           carbs: 5,  unit: "мл" },
  { name: "Сік яблучний",     carbs: 11, unit: "мл" },
  { name: "Печиво",           carbs: 65, unit: "г" },
  { name: "Цукор",            carbs: 100, unit: "г" },
];
const INSULINS = [
  { name: "Актрапід", type: "bolus", label: "болюс" },
  { name: "Тресіба",  type: "basal", label: "базальний" },
];

// ─── HELPERS ─────────────────────────────────────────────────────────────────
function glucoseColor(val) {
  if (!val) return { text: "#64748b", bg: "#f1f5f9", badge: "#e2e8f0" };
  if (val < 3.9) return { text: "#dc2626", bg: "#fef2f2", badge: "#fee2e2" };
  if (val > 10.0) return { text: "#d97706", bg: "#fffbeb", badge: "#fef3c7" };
  return { text: "#16a34a", bg: "#f0fdf4", badge: "#dcfce7" };
}

function glucoseLabel(val) {
  if (!val) return "—";
  if (val < 3.9) return "Низький";
  if (val > 10.0) return "Високий";
  return "В нормі";
}

// ─── ICONS ───────────────────────────────────────────────────────────────────
const Icon = ({ name, size = 20, color = "currentColor" }) => {
  const icons = {
    home: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>,
    utensils: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 002-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 00-5 5v6c0 1.1.9 2 2 2h3zm0 0v7"/></svg>,
    paperPlane: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M22 2L11 13"/><path d="M22 2L15 22l-4-9-9-4 20-7z"/></svg>,
    book: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19.5A2.5 2.5 0 016.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z"/></svg>,
    chart: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>,
    settings: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/></svg>,
    plus: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
    droplet: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2.69l5.66 5.66a8 8 0 11-11.31 0z"/></svg>,
    activity: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>,
    camera: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/><circle cx="12" cy="13" r="4"/></svg>,
    barChart: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="18" y="3" width="4" height="18"/><rect x="10" y="8" width="4" height="13"/><rect x="2" y="13" width="4" height="8"/></svg>,
    fileText: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>,
    download: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>,
    user: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>,
    shield: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>,
    bell: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 01-3.46 0"/></svg>,
    wifi: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.55a11 11 0 0114.08 0"/><path d="M1.42 9a16 16 0 0121.16 0"/><path d="M8.53 16.11a6 6 0 016.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/></svg>,
    users: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>,
    chevronRight: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>,
    x: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
    check: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>,
    calendar: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>,
    syringe: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="2" y2="22"/><path d="M7.5 7.5l9 9"/><path d="M6 6l1.5 1.5"/><path d="M18 6l-1.5 1.5"/><path d="M12 12l-3 9"/></svg>,
    trendUp: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>,
    search: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>,
    upload: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 16 12 12 8 16"/><line x1="12" y1="12" x2="12" y2="21"/><path d="M20.39 18.39A5 5 0 0018 9h-1.26A8 8 0 103 16.3"/></svg>,
    tableIcon: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/></svg>,
  };
  return icons[name] || null;
};

// ─── BOTTOM NAV ───────────────────────────────────────────────────────────────
const TABS = [
  { id: "home",    label: "Головна", icon: "home" },
  { id: "cgm",     label: "CGM",     icon: "activity" },
  { id: "journal", label: "Журнал",  icon: "book" },
  { id: "reports", label: "Звіти",   icon: "chart" },
  { id: "menu",    label: "Меню",    icon: "settings" },
];

function BottomNav({ active, onChange }) {
  return (
    <nav style={{
      position: "fixed", bottom: 0, left: "50%", transform: "translateX(-50%)",
      width: "100%", maxWidth: 430,
      background: "#fff", borderTop: "1px solid #e8edf2",
      display: "flex", zIndex: 100,
      paddingBottom: "env(safe-area-inset-bottom, 8px)",
    }}>
      {TABS.map(tab => (
        <button key={tab.id} onClick={() => onChange(tab.id)} style={{
          flex: 1, display: "flex", flexDirection: "column", alignItems: "center",
          gap: 3, padding: "10px 0 6px", border: "none", background: "none", cursor: "pointer",
          color: active === tab.id ? "#1e6fbf" : "#94a3b8",
          transition: "color .15s",
        }}>
          <Icon name={tab.icon} size={21} color={active === tab.id ? "#1e6fbf" : "#94a3b8"} />
          <span style={{ fontSize: 11, fontWeight: active === tab.id ? 600 : 400, letterSpacing: ".01em" }}>
            {tab.label}
          </span>
        </button>
      ))}
    </nav>
  );
}

// ─── CARD ─────────────────────────────────────────────────────────────────────
function Card({ children, style = {}, onClick }) {
  return (
    <div onClick={onClick} style={{
      background: "#fff", borderRadius: 16, padding: "16px 18px",
      boxShadow: "0 1px 3px rgba(0,0,0,.06), 0 1px 2px rgba(0,0,0,.04)",
      cursor: onClick ? "pointer" : "default",
      transition: onClick ? "box-shadow .15s, transform .1s" : undefined,
      ...style,
    }}
      onMouseEnter={e => { if (onClick) { e.currentTarget.style.boxShadow = "0 4px 12px rgba(0,0,0,.1)"; e.currentTarget.style.transform = "translateY(-1px)"; }}}
      onMouseLeave={e => { if (onClick) { e.currentTarget.style.boxShadow = "0 1px 3px rgba(0,0,0,.06), 0 1px 2px rgba(0,0,0,.04)"; e.currentTarget.style.transform = "translateY(0)"; }}}
    >
      {children}
    </div>
  );
}

// ─── MODAL ────────────────────────────────────────────────────────────────────
function Modal({ title, onClose, children }) {
  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(15,23,42,.45)",
      display: "flex", alignItems: "flex-end", justifyContent: "center",
      zIndex: 200, backdropFilter: "blur(2px)",
    }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{
        background: "#fff", borderRadius: "20px 20px 0 0",
        width: "100%", maxWidth: 430, maxHeight: "90vh",
        overflowY: "auto", padding: "0 0 40px",
        animation: "slideUp .25s ease",
      }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "20px 20px 16px" }}>
          <span style={{ fontSize: 17, fontWeight: 700, color: "#0f172a" }}>{title}</span>
          <button onClick={onClose} style={{ background: "#f1f5f9", border: "none", borderRadius: 8, width: 32, height: 32, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Icon name="x" size={16} color="#64748b" />
          </button>
        </div>
        <div style={{ padding: "0 20px" }}>{children}</div>
      </div>
    </div>
  );
}

// ─── GLUCOSE SPARKLINE (SVG mini chart) ──────────────────────────────────────
function GlucoseSpark({ data }) {
  if (!data || data.length < 2) return null;
  const w = 120, h = 36;
  const values = data.map(d => d.value);
  const min = Math.min(...values) - 0.5;
  const max = Math.max(...values) + 0.5;
  const x = (i) => (i / (data.length - 1)) * w;
  const y = (v) => h - ((v - min) / (max - min)) * h;
  const points = data.map((d, i) => `${x(i)},${y(d.value)}`).join(" ");
  return (
    <svg width={w} height={h} style={{ overflow: "visible" }}>
      <polyline points={points} fill="none" stroke="#1e6fbf" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      {data.map((d, i) => (
        <circle key={i} cx={x(i)} cy={y(d.value)} r={i === data.length - 1 ? 3.5 : 0} fill="#1e6fbf" />
      ))}
    </svg>
  );
}

// ─── TIME IN RANGE BAR ────────────────────────────────────────────────────────
function TIRBar({ low = 5, inRange = 72, high = 23 }) {
  return (
    <div style={{ display: "flex", borderRadius: 6, overflow: "hidden", height: 10, gap: 2 }}>
      <div style={{ flex: low, background: "#ef4444", borderRadius: "6px 0 0 6px" }} title={`Низький ${low}%`} />
      <div style={{ flex: inRange, background: "#22c55e" }} title={`В нормі ${inRange}%`} />
      <div style={{ flex: high, background: "#f59e0b", borderRadius: "0 6px 6px 0" }} title={`Високий ${high}%`} />
    </div>
  );
}

// ─── EVENT TYPE CONFIG ────────────────────────────────────────────────────────
function eventConfig(type) {
  const map = {
    glucose:  { icon: "droplet",   color: "#1e6fbf", bg: "#eff6ff",  label: "Глюкоза" },
    insulin:  { icon: "syringe",   color: "#7c3aed", bg: "#f5f3ff",  label: "Інсулін" },
    meal:     { icon: "utensils",  color: "#d97706", bg: "#fffbeb",  label: "Їжа" },
    symptom:  { icon: "activity",  color: "#dc2626", bg: "#fef2f2",  label: "Симптом" },
    activity: { icon: "activity",  color: "#059669", bg: "#f0fdf4",  label: "Активність" },
    state:    { icon: "user",      color: "#1e6fbf", bg: "#eff6ff",  label: "Стан" },
    note:     { icon: "fileText",  color: "#64748b", bg: "#f8fafc",  label: "Нотатка" },
  };
  return map[type] || map.note;
}

// ─── SCREEN: HOME ─────────────────────────────────────────────────────────────
function HomeScreen({ events, role, childName, onAddGlucose, onAddInsulin, onOpenCGMScan, onAddMeal }) {
  const lastGlucose = events.filter(e => e.type === "glucose").sort((a, b) => b.id - a.id)[0];
  const lastInsulin = events.filter(e => e.type === "insulin").sort((a, b) => b.id - a.id)[0];
  const glucoseHistory = events.filter(e => e.type === "glucose").slice(-6);
  const gc = glucoseColor(lastGlucose?.value);

  // Last 5 Actrapid injections sites
  const recentSites = events
    .filter(e => e.type === "insulin" && e.name === "Актрапід" && e.site)
    .sort((a, b) => b.id - a.id)
    .slice(0, 5)
    .map(e => e.site);

  const roleConfig = {
    "Мама":       { color: "#1e6fbf", bg: "#eff6ff",  emoji: "👩", greeting: "Привіт, Оксано 👋" },
    "Адмін":      { color: "#dc2626", bg: "#fef2f2",  emoji: "🛡️", greeting: "Привіт 👋" },
    "Опікун":     { color: "#7c3aed", bg: "#f5f3ff",  emoji: "🤝", greeting: "Привіт 👋" },
    "Вихователь": { color: "#d97706", bg: "#fffbeb",  emoji: "👩‍🏫", greeting: "Привіт 👋" },
    "Лікар":      { color: "#059669", bg: "#f0fdf4",  emoji: "👨‍⚕️", greeting: "Привіт 👋" },
    "Гість":      { color: "#64748b", bg: "#f8fafc",  emoji: "👤", greeting: "Привіт 👋" },
  };
  const rc = roleConfig[role] || roleConfig["Гість"];

  return (
    <div>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 800, color: "#0f172a", margin: 0, letterSpacing: "-.5px" }}>
            {rc.greeting}
          </h1>
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 4 }}>
            <span style={{
              fontSize: 11, fontWeight: 700, padding: "2px 10px", borderRadius: 20,
              background: rc.bg, color: rc.color,
            }}>{role}</span>
            <span style={{ fontSize: 13, color: "#94a3b8" }}>· {childName || "Марко"}</span>
          </div>
        </div>
        <div style={{ width: 42, height: 42, background: rc.bg, borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22 }}>
          {rc.emoji}
        </div>
      </div>

      {/* Glucose + Insulin cards */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
        {/* Glucose */}
        <Card style={{ background: lastGlucose ? gc.bg : "#fff" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
            <div style={{ width: 32, height: 32, background: "#eff6ff", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Icon name="droplet" size={16} color="#1e6fbf" />
            </div>
            <span style={{ fontSize: 12, color: "#94a3b8", fontWeight: 500 }}>Останній ЦК</span>
          </div>
          {lastGlucose ? (
            <>
              <div style={{ fontSize: 28, fontWeight: 800, color: gc.text, letterSpacing: "-1px", lineHeight: 1 }}>
                {lastGlucose.value}
              </div>
              <div style={{ fontSize: 11, color: gc.text, marginTop: 4, fontWeight: 600 }}>
                {glucoseLabel(lastGlucose.value)}
              </div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 8 }}>
                <span style={{ fontSize: 11, color: "#94a3b8" }}>{lastGlucose.ago}</span>
                <GlucoseSpark data={glucoseHistory} />
              </div>
            </>
          ) : (
            <>
              <div style={{ fontSize: 22, color: "#cbd5e1", fontWeight: 700 }}>—</div>
              <button onClick={onAddGlucose} style={{ marginTop: 10, background: "none", border: "none", color: "#1e6fbf", fontSize: 13, fontWeight: 600, cursor: "pointer", padding: 0, display: "flex", alignItems: "center", gap: 4 }}>
                <Icon name="plus" size={14} /> Додати
              </button>
            </>
          )}
          {lastGlucose && (
            <button onClick={onAddGlucose} style={{ marginTop: 8, background: "none", border: "none", color: "#1e6fbf", fontSize: 12, fontWeight: 600, cursor: "pointer", padding: 0, display: "flex", alignItems: "center", gap: 4 }}>
              <Icon name="plus" size={13} /> Додати
            </button>
          )}
        </Card>

        {/* Insulin */}
        <Card>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
            <div style={{ width: 32, height: 32, background: "#f5f3ff", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Icon name="activity" size={16} color="#7c3aed" />
            </div>
            <span style={{ fontSize: 12, color: "#94a3b8", fontWeight: 500 }}>Інсулін</span>
          </div>
          {lastInsulin ? (
            <>
              <div style={{ fontSize: 22, fontWeight: 800, color: "#0f172a", letterSpacing: "-0.5px" }}>
                {lastInsulin.dose} <span style={{ fontSize: 13, fontWeight: 500, color: "#64748b" }}>од</span>
              </div>
              <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>{lastInsulin.name}</div>
              <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 2 }}>{lastInsulin.ago}</div>
              {lastInsulin.site && <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 1 }}>📍 {lastInsulin.site}</div>}
            </>
          ) : (
            <>
              <div style={{ fontSize: 22, color: "#cbd5e1", fontWeight: 700 }}>—</div>
            </>
          )}
          {/* Last 5 injection sites */}
          {recentSites.length > 0 && (
            <div style={{ marginTop: 10, borderTop: "1px solid #f1f5f9", paddingTop: 8 }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: "#94a3b8", marginBottom: 6 }}>ОСТАННІ 5 УКОЛ. АКТРАПІДУ</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                {recentSites.map((s, i) => (
                  <span key={i} style={{
                    fontSize: 10, padding: "2px 8px", borderRadius: 20, fontWeight: 600,
                    background: i === 0 ? "#f5f3ff" : "#f8fafc",
                    color: i === 0 ? "#7c3aed" : "#94a3b8",
                    border: i === 0 ? "1px solid #ddd6fe" : "1px solid #e2e8f0",
                  }}>
                    {i === 0 ? "→ " : ""}{s}
                  </span>
                ))}
              </div>
              <div style={{ fontSize: 10, color: "#cbd5e1", marginTop: 4 }}>Наступний — в інше місце</div>
            </div>
          )}
          <button onClick={onAddInsulin} style={{ marginTop: 8, background: "none", border: "none", color: "#1e6fbf", fontSize: 12, fontWeight: 600, cursor: "pointer", padding: 0, display: "flex", alignItems: "center", gap: 4 }}>
            <Icon name="plus" size={13} /> Додати
          </button>
        </Card>
      </div>

      {/* Last meal + next meal cards */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
        {/* Last meal — opens form */}
        {(() => {
          const lastMeal = events.filter(e => e.type === "meal").sort((a,b) => b.id - a.id)[0];
          const mt = lastMeal ? MEAL_TYPES[lastMeal.mealType] : null;
          return (
            <Card onClick={onAddMeal} style={{ cursor: "pointer", border: "1.5px solid #fde68a" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                <div style={{ width: 32, height: 32, background: "#fffbeb", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Icon name="utensils" size={16} color="#d97706" />
                </div>
                <div>
                  <span style={{ fontSize: 12, fontWeight: 700, color: "#d97706" }}>📝 Записати їжу</span>
                  {lastMeal && <div style={{ fontSize: 10, color: "#94a3b8" }}>останній: {lastMeal.time}</div>}
                </div>
              </div>
              {lastMeal ? (
                <>
                  <div style={{ fontSize: 20, marginBottom: 2 }}>{mt?.emoji || "🍽"}</div>
                  <div style={{ fontSize: 13, fontWeight: 800, color: "#0f172a" }}>{mt?.label}</div>
                  <div style={{ fontSize: 11, color: "#64748b", marginTop: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{lastMeal.foods}</div>
                </>
              ) : (
                <div style={{ fontSize: 13, color: "#94a3b8" }}>Ще нічого не записано</div>
              )}
              <div style={{ marginTop: 8, color: "#fff", fontSize: 12, fontWeight: 700, background: "#d97706", padding: "6px 12px", borderRadius: 8, display: "inline-flex", alignItems: "center", gap: 4 }}>
                <Icon name="plus" size={13} color="#fff" /> Новий прийом їжі
              </div>
            </Card>
          );
        })()}

        {/* Next meal */}
        <Card>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
            <div style={{ width: 32, height: 32, background: "#f0fdf4", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <span style={{ fontSize: 16 }}>🍽</span>
            </div>
            <span style={{ fontSize: 12, color: "#94a3b8", fontWeight: 500 }}>Наступна їжа</span>
          </div>
          {(() => {
            const now = new Date();
            const currentMinutes = now.getHours() * 60 + now.getMinutes();
            const schedule = [
              { label: "Сніданок",  emoji: "🌤", minutes: 7 * 60 },
              { label: "Перекус",   emoji: "🍎", minutes: 9 * 60 + 50 },
              { label: "Обід",      emoji: "🍽", minutes: 12 * 60 + 50 },
              { label: "Полуденок", emoji: "🧁", minutes: 15 * 60 },
              { label: "Вечеря",    emoji: "🍌", minutes: 19 * 60 },
              { label: "Підвечірок",emoji: "🌙", minutes: 21 * 60 },
            ];
            const next = schedule.find(s => s.minutes > currentMinutes) || schedule[0];
            const diffMin = next.minutes > currentMinutes
              ? next.minutes - currentMinutes
              : (24 * 60 - currentMinutes) + next.minutes;
            const h = Math.floor(diffMin / 60);
            const m = diffMin % 60;
            const timeStr = `${String(Math.floor(next.minutes/60)).padStart(2,"0")}:${String(next.minutes%60).padStart(2,"0")}`;
            return (
              <>
                <div style={{ fontSize: 20, marginBottom: 2 }}>{next.emoji}</div>
                <div style={{ fontSize: 14, fontWeight: 800, color: "#0f172a" }}>{next.label}</div>
                <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>{timeStr}</div>
                <div style={{ marginTop: 6, fontSize: 11, fontWeight: 700,
                  color: diffMin < 30 ? "#dc2626" : diffMin < 60 ? "#d97706" : "#16a34a",
                  background: diffMin < 30 ? "#fef2f2" : diffMin < 60 ? "#fffbeb" : "#f0fdf4",
                  padding: "3px 8px", borderRadius: 6, display: "inline-block" }}>
                  через {h > 0 ? `${h} год ` : ""}{m} хв
                </div>
              </>
            );
          })()}
        </Card>
      </div>

      {/* Recent events */}
      <Card>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
          <Icon name="trendUp" size={18} color="#1e6fbf" />
          <span style={{ fontSize: 15, fontWeight: 700, color: "#0f172a" }}>Останні події</span>
        </div>
        {events.length === 0 ? (
          <p style={{ color: "#94a3b8", fontSize: 13, textAlign: "center", padding: "12px 0" }}>
            Додайте показник ЦК або інсуліну вище
          </p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
            {[...events].reverse().slice(0, 5).map((ev, i) => {
              const cfg = eventConfig(ev.type);
              return (
                <div key={ev.id} style={{
                  display: "flex", alignItems: "center", gap: 12,
                  padding: "10px 0",
                  borderBottom: i < 4 ? "1px solid #f1f5f9" : "none",
                }}>
                  <div style={{ width: 34, height: 34, background: cfg.bg, borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <Icon name={cfg.icon} size={15} color={cfg.color} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: "#0f172a" }}>
                      {ev.type === "glucose" && `${ev.value} ммоль/л`}
                      {ev.type === "insulin" && `${ev.name} · ${ev.dose} од`}
                      {ev.type === "meal" && (ev.foods || MEAL_TYPES[ev.mealType]?.label)}
                    </div>
                    <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 1 }}>{ev.ago || ev.time}</div>
                  </div>
                  <div style={{
                    fontSize: 11, fontWeight: 600, padding: "3px 8px",
                    background: cfg.bg, color: cfg.color, borderRadius: 6,
                  }}>
                    {ev.time}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}

// ─── SCREEN: FOOD ─────────────────────────────────────────────────────────────
function FoodScreen({ events, onAddMeal }) {
  const [search, setSearch] = useState("");
  const meals = events.filter(e => e.type === "meal");

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <h1 style={{ fontSize: 24, fontWeight: 800, color: "#0f172a", margin: 0 }}>Харчовий журнал</h1>
        <button onClick={onAddMeal} style={{
          width: 40, height: 40, background: "#1e6fbf", border: "none", borderRadius: 12,
          cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
          boxShadow: "0 2px 8px rgba(30,111,191,.35)",
        }}>
          <Icon name="plus" size={20} color="#fff" />
        </button>
      </div>

      {/* Search */}
      <div style={{ position: "relative", marginBottom: 20 }}>
        <div style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)" }}>
          <Icon name="search" size={16} color="#94a3b8" />
        </div>
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Пошук продуктів..."
          style={{
            width: "100%", padding: "12px 14px 12px 40px",
            background: "#fff", border: "1.5px solid #e2e8f0", borderRadius: 12,
            fontSize: 14, color: "#0f172a", outline: "none", boxSizing: "border-box",
          }}
        />
      </div>

      <div style={{ fontSize: 11, fontWeight: 700, color: "#94a3b8", letterSpacing: ".08em", marginBottom: 10 }}>СЬОГОДНІ</div>

      {meals.length === 0 ? (
        <Card style={{ textAlign: "center", padding: "40px 20px" }}>
          <div style={{ fontSize: 40, marginBottom: 12, opacity: .3 }}>🍽</div>
          <div style={{ fontSize: 15, fontWeight: 600, color: "#94a3b8" }}>Записи з'являться тут</div>
          <div style={{ fontSize: 13, color: "#cbd5e1", marginTop: 4 }}>Додайте прийом їжі, щоб почати відстеження</div>
        </Card>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {meals.filter(m => !search || m.foods?.toLowerCase().includes(search.toLowerCase())).map(meal => {
            const mt = MEAL_TYPES[meal.mealType] || {};
            return (
              <Card key={meal.id}>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div style={{ width: 40, height: 40, background: "#fffbeb", borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 }}>
                    {mt.emoji || "🍽"}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: "#0f172a" }}>{mt.label}</div>
                    <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>{meal.foods}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: "#0f172a" }}>{meal.bu} ХО</div>
                    <div style={{ fontSize: 11, color: "#94a3b8" }}>{meal.time}</div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── SCREEN: JOURNAL ──────────────────────────────────────────────────────────
function JournalScreen({ events, childName, onAddEvent }) {
  const today = new Date();
  const dateLabel = today.toLocaleDateString("uk-UA", { weekday: "long", day: "numeric", month: "long" });
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [summaryCopied, setSummaryCopied] = useState(false);
  const summary = buildDailySummary(events, childName || "дитини");

  const copySummary = () => {
    navigator.clipboard.writeText(summary).then(() => { setSummaryCopied(true); setTimeout(() => setSummaryCopied(false), 2000); });
  };

  const stateEmoji = { good: "😊", ok: "😐", bad: "😟" };
  const intensityLabel = { low: "Низька", medium: "Середня", high: "Висока" };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <h1 style={{ fontSize: 24, fontWeight: 800, color: "#0f172a", margin: 0 }}>Щоденний журнал</h1>
        <button onClick={onAddEvent} style={{
          width: 40, height: 40, background: "#1e6fbf", border: "none", borderRadius: 12,
          cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
          boxShadow: "0 2px 8px rgba(30,111,191,.35)",
        }}>
          <Icon name="plus" size={20} color="#fff" />
        </button>
      </div>

      {/* Daily summary for mom */}
      <div style={{ border: "1.5px solid #bae6fd", borderRadius: 12, overflow: "hidden", marginBottom: 16 }}>
        <button onClick={() => setSummaryOpen(!summaryOpen)} style={{
          width: "100%", padding: "12px 16px", background: summaryOpen ? "#f0f9ff" : "#f8fafc",
          border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 10, textAlign: "left",
        }}>
          <span style={{ fontSize: 18 }}>📊</span>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: "#0369a1" }}>Підсумок дня для мами</div>
            <div style={{ fontSize: 11, color: "#94a3b8" }}>Telegram · Google Sheets</div>
          </div>
          <span style={{ fontSize: 14, color: "#94a3b8" }}>{summaryOpen ? "▲" : "▼"}</span>
        </button>
        {summaryOpen && (
          <div style={{ padding: "12px 16px 16px", background: "#fff" }}>
            <div style={{ background: "#f1f5f9", borderRadius: 10, padding: "12px 14px", fontSize: 12, color: "#374151", lineHeight: 2, whiteSpace: "pre-wrap", fontFamily: "monospace", marginBottom: 12 }}>
              {summary}
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={copySummary} style={{ flex: 1, padding: "10px", borderRadius: 10, border: "none", background: summaryCopied ? "#dcfce7" : "#f1f5f9", color: summaryCopied ? "#16a34a" : "#374151", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>
                {summaryCopied ? "✓ Скопійовано!" : "📋 Копіювати"}
              </button>
              <button onClick={() => window.open("https://t.me/", "_blank")} style={{ flex: 1, padding: "10px", borderRadius: 10, border: "none", background: "#eff6ff", color: "#1e6fbf", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>
                ✈️ Telegram
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Date selector */}
      <Card style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Icon name="calendar" size={18} color="#1e6fbf" />
          <span style={{ fontSize: 15, fontWeight: 600, color: "#0f172a" }}>{dateLabel}</span>
        </div>
      </Card>

      {events.length === 0 ? (
        <Card style={{ textAlign: "center", padding: "40px 20px" }}>
          <div style={{ fontSize: 40, marginBottom: 12, opacity: .3 }}>📖</div>
          <div style={{ fontSize: 15, fontWeight: 600, color: "#94a3b8" }}>Записи журналу за сьогодні</div>
          <div style={{ fontSize: 13, color: "#cbd5e1", marginTop: 4 }}>Тут відображатимуться виміри ЦК, прийоми їжі, ін'єкції та інші події</div>
        </Card>
      ) : (
        <div style={{ position: "relative" }}>
          <div style={{ position: "absolute", left: 17, top: 0, bottom: 0, width: 2, background: "#e2e8f0", borderRadius: 2 }} />
          <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
            {events.map((ev, i) => {
              const cfg = eventConfig(ev.type);
              return (
                <div key={ev.id} style={{ display: "flex", gap: 14, paddingBottom: i < events.length - 1 ? 16 : 0 }}>
                  <div style={{ width: 36, height: 36, background: cfg.bg, border: `2px solid ${cfg.color}20`, borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, zIndex: 1 }}>
                    <Icon name={cfg.icon} size={15} color={cfg.color} />
                  </div>
                  <div style={{ flex: 1, paddingTop: 6 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                      <div style={{ flex: 1 }}>
                        {ev.type === "glucose" && (
                          <div style={{ fontSize: 13, fontWeight: 700, color: glucoseColor(ev.value).text }}>
                            {ev.value} ммоль/л · {glucoseLabel(ev.value)}
                          </div>
                        )}
                        {ev.type === "insulin" && (
                          <div style={{ fontSize: 13, fontWeight: 700, color: "#0f172a" }}>{ev.name} · {ev.dose} од</div>
                        )}
                        {ev.type === "meal" && (
                          <>
                            <div style={{ fontSize: 13, fontWeight: 700, color: "#0f172a" }}>{MEAL_TYPES[ev.mealType]?.label || "Їжа"}</div>
                            <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>{ev.foods} · {ev.bu} ХО</div>
                          </>
                        )}
                        {ev.type === "activity" && (
                          <>
                            <div style={{ fontSize: 13, fontWeight: 700, color: "#059669" }}>🏃 {ev.activityType || "Активність"}</div>
                            <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
                              {ev.duration && `${ev.duration} хв · `}{intensityLabel[ev.intensity] || ""}
                            </div>
                          </>
                        )}
                        {ev.type === "state" && (
                          <>
                            <div style={{ fontSize: 13, fontWeight: 700, color: "#1e6fbf" }}>
                              {stateEmoji[ev.childState]} Стан: {{good:"Добре",ok:"Нормально",bad:"Погано"}[ev.childState]}
                            </div>
                            {ev.stateNote && <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>{ev.stateNote}</div>}
                          </>
                        )}
                        {ev.type === "note" && (
                          <div style={{ fontSize: 13, color: "#374151" }}>📝 {ev.noteText}</div>
                        )}
                        {/* Context tags */}
                        {ev.tags && ev.tags.length > 0 && (
                          <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginTop: 4 }}>
                            {ev.tags.map(t => (
                              <span key={t} style={{ fontSize: 10, padding: "2px 7px", background: "#f1f5f9", borderRadius: 20, color: "#64748b", fontWeight: 600 }}>{t}</span>
                            ))}
                          </div>
                        )}
                        {ev.type === "insulin" && ev.site && (
                          <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 2 }}>📍 {ev.site}</div>
                        )}
                      </div>
                      <span style={{ fontSize: 11, color: "#94a3b8", fontWeight: 600, whiteSpace: "nowrap", marginLeft: 8, paddingTop: 2 }}>{ev.time}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── SCREEN: CGM ─────────────────────────────────────────────────────────────
function CGMScreen({ onOpenScan }) {
  const summaries = [
    { date: "18 бер", low: 4, inRange: 71, high: 25, avg: 8.2, hba1c: 6.9, cv: 32, source: "Dexcom G6", verified: true },
    { date: "17 бер", low: 6, inRange: 68, high: 26, avg: 8.6, hba1c: 7.1, cv: 35, source: "Dexcom G6", verified: true },
    { date: "16 бер", low: 2, inRange: 76, high: 22, avg: 7.9, hba1c: 6.7, cv: 29, source: "Dexcom G6", verified: true },
  ];

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <h1 style={{ fontSize: 24, fontWeight: 800, color: "#0f172a", margin: 0 }}>CGM</h1>
        <button onClick={onOpenScan} style={{
          display: "flex", alignItems: "center", gap: 8,
          padding: "10px 16px", background: "#1e6fbf", border: "none", borderRadius: 12,
          color: "#fff", fontSize: 13, fontWeight: 700, cursor: "pointer",
          boxShadow: "0 2px 8px rgba(30,111,191,.35)",
        }}>
          <Icon name="camera" size={16} color="#fff" /> Новий скан
        </button>
      </div>

      {/* 7-day TIR summary */}
      <Card style={{ marginBottom: 12 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: "#64748b", marginBottom: 10 }}>TIME IN RANGE · 7 ДНІВ</div>
        <TIRBar low={4} inRange={72} high={24} />
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 10 }}>
          {[
            { label: "Низький", val: "4%", color: "#ef4444", bg: "#fef2f2" },
            { label: "В нормі", val: "72%", color: "#16a34a", bg: "#f0fdf4" },
            { label: "Високий", val: "24%", color: "#f59e0b", bg: "#fffbeb" },
          ].map(s => (
            <div key={s.label} style={{ flex: 1, textAlign: "center", background: s.bg, borderRadius: 10, padding: "8px 4px", margin: "0 3px" }}>
              <div style={{ fontSize: 18, fontWeight: 800, color: s.color }}>{s.val}</div>
              <div style={{ fontSize: 10, color: s.color, fontWeight: 600 }}>{s.label}</div>
            </div>
          ))}
        </div>
      </Card>

      {/* Daily summaries */}
      <div style={{ fontSize: 11, fontWeight: 700, color: "#94a3b8", letterSpacing: ".08em", marginBottom: 10 }}>ЗАПИСИ ПО ДНЯХ</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {summaries.map((s, i) => (
          <Card key={i}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: "#0f172a" }}>{s.date}</div>
                {s.verified && (
                  <span style={{ fontSize: 10, fontWeight: 700, color: "#16a34a", background: "#f0fdf4", padding: "2px 7px", borderRadius: 20 }}>✓ Підтверджено</span>
                )}
              </div>
              <span style={{ fontSize: 11, color: "#94a3b8" }}>{s.source}</span>
            </div>
            <TIRBar low={s.low} inRange={s.inRange} high={s.high} />
            <div style={{ display: "grid", gridTemplateColumns: "repeat(5,1fr)", gap: 6, marginTop: 10 }}>
              {[
                { label: "Низький", val: `${s.low}%`, color: "#ef4444" },
                { label: "В нормі", val: `${s.inRange}%`, color: "#16a34a" },
                { label: "Висок.", val: `${s.high}%`, color: "#f59e0b" },
                { label: "Серед.", val: s.avg, color: "#1e6fbf" },
                { label: "HbA1c", val: `${s.hba1c}%`, color: "#7c3aed" },
              ].map(m => (
                <div key={m.label} style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 13, fontWeight: 800, color: m.color }}>{m.val}</div>
                  <div style={{ fontSize: 9, color: "#94a3b8", fontWeight: 600 }}>{m.label}</div>
                </div>
              ))}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}


function ReportsScreen() {
  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 800, color: "#0f172a", marginBottom: 24 }}>Звіти</h1>

      {/* Summary report */}
      <Card style={{ marginBottom: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
          <div style={{ width: 40, height: 40, background: "#eff6ff", borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Icon name="barChart" size={18} color="#1e6fbf" />
          </div>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, color: "#0f172a" }}>Зведений звіт</div>
            <div style={{ fontSize: 12, color: "#94a3b8" }}>Загальна статистика за період</div>
          </div>
        </div>

        {/* Period tabs */}
        {["7 днів", "14 днів", "Місяць"].map((p, i) => (
          <button key={p} style={{
            padding: "6px 14px", borderRadius: 8, border: "none",
            background: i === 0 ? "#1e6fbf" : "#f1f5f9",
            color: i === 0 ? "#fff" : "#64748b",
            fontSize: 12, fontWeight: 600, cursor: "pointer", marginRight: 6,
          }}>{p}</button>
        ))}

        {/* Stats grid */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginTop: 16 }}>
          {[
            { label: "Серед. ЦК", value: "7.4", unit: "ммоль/л" },
            { label: "Est. HbA1c", value: "6.8", unit: "%" },
            { label: "Вимірів", value: "42", unit: "шт" },
          ].map(s => (
            <div key={s.label} style={{ background: "#f8fafc", borderRadius: 10, padding: "10px 12px" }}>
              <div style={{ fontSize: 11, color: "#94a3b8", marginBottom: 4 }}>{s.label}</div>
              <div style={{ fontSize: 18, fontWeight: 800, color: "#0f172a" }}>{s.value}</div>
              <div style={{ fontSize: 11, color: "#64748b" }}>{s.unit}</div>
            </div>
          ))}
        </div>

        {/* TIR */}
        <div style={{ marginTop: 14 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: "#64748b", marginBottom: 6 }}>Time in Range</div>
          <TIRBar low={5} inRange={72} high={23} />
          <div style={{ display: "flex", gap: 14, marginTop: 6 }}>
            <span style={{ fontSize: 11, color: "#ef4444" }}>🔴 Низький 5%</span>
            <span style={{ fontSize: 11, color: "#22c55e" }}>🟢 В нормі 72%</span>
            <span style={{ fontSize: 11, color: "#f59e0b" }}>🟡 Вис. 23%</span>
          </div>
        </div>
      </Card>

      {/* Doctor report */}
      <Card style={{ marginBottom: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 40, height: 40, background: "#f0fdf4", borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Icon name="fileText" size={18} color="#16a34a" />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: "#0f172a" }}>Звіт для лікаря</div>
            <div style={{ fontSize: 12, color: "#94a3b8" }}>Формат для консультації</div>
          </div>
          <button style={{
            width: 36, height: 36, background: "#f1f5f9", border: "none", borderRadius: 10,
            cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <Icon name="download" size={16} color="#64748b" />
          </button>
        </div>
      </Card>

      {/* Google Sheets */}
      <Card>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 40, height: 40, background: "#f0fdf4", borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Icon name="tableIcon" size={18} color="#16a34a" />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: "#0f172a" }}>Google Sheets</div>
            <div style={{ fontSize: 12, color: "#94a3b8" }}>Експорт даних у таблицю</div>
          </div>
          <button style={{
            width: 36, height: 36, background: "#f0fdf4", border: "none", borderRadius: 10,
            cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <Icon name="plus" size={16} color="#16a34a" />
          </button>
        </div>
      </Card>
    </div>
  );
}

function ChildProfileScreen({ profile, setProfile, onBack }) {
  const [saved, setSaved] = useState(false);
  const formatDate = (d) => d ? new Date(d).toLocaleDateString("uk-UA", { day: "numeric", month: "short", year: "numeric" }) : "—";
  const age = profile.birthDate ? Math.floor((new Date() - new Date(profile.birthDate)) / (365.25*24*3600*1000)) : null;
  const diabetesDuration = profile.diagnosisDate ? Math.floor((new Date() - new Date(profile.diagnosisDate)) / (365.25*24*3600*1000)) : null;

  const Field = ({ label, value, field, type = "text", placeholder = "" }) => (
    <div>
      <label style={{ fontSize: 12, fontWeight: 600, color: "#64748b", display: "block", marginBottom: 6 }}>{label}</label>
      <input type={type} value={value}
        onChange={e => setProfile(p => ({ ...p, [field]: e.target.value }))}
        placeholder={placeholder}
        style={{ width: "100%", padding: "11px 14px", border: "1.5px solid #e2e8f0", borderRadius: 12, fontSize: 14, fontWeight: 500, color: "#0f172a", outline: "none", boxSizing: "border-box", background: "#fff" }} />
    </div>
  );

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24 }}>
        <button onClick={onBack} style={{ width: 38, height: 38, background: "#f1f5f9", border: "none", borderRadius: 10, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2.5" strokeLinecap="round"><polyline points="15 18 9 12 15 6"/></svg>
        </button>
        <h1 style={{ fontSize: 22, fontWeight: 800, color: "#0f172a", margin: 0 }}>Профіль дитини</h1>
      </div>

      {/* Avatar + summary */}
      <Card style={{ marginBottom: 16, textAlign: "center", padding: "24px 20px" }}>
        <div style={{ width: 72, height: 72, background: "linear-gradient(135deg,#eff6ff,#dbeafe)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 12px", fontSize: 36 }}>👦</div>
        <div style={{ fontSize: 22, fontWeight: 800, color: "#0f172a" }}>{profile.name || "—"}</div>
        {age !== null && <div style={{ fontSize: 14, color: "#64748b", marginTop: 4 }}>{age} років</div>}
        {diabetesDuration !== null && (
          <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 4 }}>🩺 Діабет {diabetesDuration} {diabetesDuration === 1 ? "рік" : diabetesDuration < 5 ? "роки" : "років"}</div>
        )}
        <div style={{ display: "flex", justifyContent: "center", gap: 16, marginTop: 14 }}>
          {[
            { label: "Вага", val: profile.weight ? `${profile.weight} кг` : "—" },
            { label: "Зріст", val: profile.height ? `${profile.height} см` : "—" },
            { label: "Ціль ЦК", val: `${profile.targetLow}–${profile.targetHigh}` },
          ].map(s => (
            <div key={s.label} style={{ textAlign: "center" }}>
              <div style={{ fontSize: 15, fontWeight: 800, color: "#0f172a" }}>{s.val}</div>
              <div style={{ fontSize: 11, color: "#94a3b8" }}>{s.label}</div>
            </div>
          ))}
        </div>
      </Card>

      {/* Basic info */}
      <Card style={{ marginBottom: 12 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: "#94a3b8", letterSpacing: ".07em", marginBottom: 14 }}>ОСНОВНА ІНФОРМАЦІЯ</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <Field label="Ім'я" value={profile.name} field="name" placeholder="Ім'я дитини" />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <Field label="Дата народження" value={profile.birthDate} field="birthDate" type="date" />
            <Field label="Дата діагнозу" value={profile.diagnosisDate} field="diagnosisDate" type="date" />
          </div>
        </div>
      </Card>

      {/* Weight + Height with measurement dates */}
      <Card style={{ marginBottom: 12 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: "#94a3b8", letterSpacing: ".07em", marginBottom: 14 }}>АНТРОПОМЕТРІЯ</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>

          {/* Weight */}
          <div style={{ background: "#f8fafc", borderRadius: 12, padding: "12px 14px" }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: "#64748b", marginBottom: 10 }}>⚖️ Вага</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <div>
                <label style={{ fontSize: 11, fontWeight: 600, color: "#94a3b8", display: "block", marginBottom: 5 }}>КГ</label>
                <input type="number" step="0.1" value={profile.weight}
                  onChange={e => setProfile(p => ({ ...p, weight: e.target.value }))}
                  placeholder="0.0"
                  style={{ width: "100%", padding: "10px 12px", border: "1.5px solid #e2e8f0", borderRadius: 10, fontSize: 18, fontWeight: 800, color: "#0f172a", outline: "none", boxSizing: "border-box" }} />
              </div>
              <div>
                <label style={{ fontSize: 11, fontWeight: 600, color: "#94a3b8", display: "block", marginBottom: 5 }}>ДАТА ВИМІРУ</label>
                <input type="date" value={profile.weightDate}
                  onChange={e => setProfile(p => ({ ...p, weightDate: e.target.value }))}
                  style={{ width: "100%", padding: "10px 12px", border: "1.5px solid #e2e8f0", borderRadius: 10, fontSize: 13, fontWeight: 600, outline: "none", boxSizing: "border-box" }} />
              </div>
            </div>
            {profile.weightDate && (
              <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 6 }}>
                📅 Останній вимір: {formatDate(profile.weightDate)}
              </div>
            )}
          </div>

          {/* Height */}
          <div style={{ background: "#f8fafc", borderRadius: 12, padding: "12px 14px" }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: "#64748b", marginBottom: 10 }}>📏 Зріст</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <div>
                <label style={{ fontSize: 11, fontWeight: 600, color: "#94a3b8", display: "block", marginBottom: 5 }}>СМ</label>
                <input type="number" step="0.5" value={profile.height}
                  onChange={e => setProfile(p => ({ ...p, height: e.target.value }))}
                  placeholder="0"
                  style={{ width: "100%", padding: "10px 12px", border: "1.5px solid #e2e8f0", borderRadius: 10, fontSize: 18, fontWeight: 800, color: "#0f172a", outline: "none", boxSizing: "border-box" }} />
              </div>
              <div>
                <label style={{ fontSize: 11, fontWeight: 600, color: "#94a3b8", display: "block", marginBottom: 5 }}>ДАТА ВИМІРУ</label>
                <input type="date" value={profile.heightDate}
                  onChange={e => setProfile(p => ({ ...p, heightDate: e.target.value }))}
                  style={{ width: "100%", padding: "10px 12px", border: "1.5px solid #e2e8f0", borderRadius: 10, fontSize: 13, fontWeight: 600, outline: "none", boxSizing: "border-box" }} />
              </div>
            </div>
            {profile.heightDate && (
              <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 6 }}>
                📅 Останній вимір: {formatDate(profile.heightDate)}
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* Glucose targets */}
      <Card style={{ marginBottom: 12 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: "#94a3b8", letterSpacing: ".07em", marginBottom: 14 }}>ЦІЛЬОВИЙ ДІАПАЗОН ГЛЮКОЗИ</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: "#16a34a", display: "block", marginBottom: 6 }}>Нижня межа, ммоль/л</label>
            <input type="number" step="0.1" value={profile.targetLow}
              onChange={e => setProfile(p => ({ ...p, targetLow: e.target.value }))}
              style={{ width: "100%", padding: "11px 14px", border: "2px solid #bbf7d0", borderRadius: 12, fontSize: 16, fontWeight: 700, color: "#16a34a", outline: "none", background: "#f0fdf4", boxSizing: "border-box" }} />
          </div>
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: "#16a34a", display: "block", marginBottom: 6 }}>Верхня межа, ммоль/л</label>
            <input type="number" step="0.1" value={profile.targetHigh}
              onChange={e => setProfile(p => ({ ...p, targetHigh: e.target.value }))}
              style={{ width: "100%", padding: "11px 14px", border: "2px solid #bbf7d0", borderRadius: 12, fontSize: 16, fontWeight: 700, color: "#16a34a", outline: "none", background: "#f0fdf4", boxSizing: "border-box" }} />
          </div>
        </div>
        <div style={{ background: "#f8fafc", borderRadius: 10, padding: "10px 14px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "#94a3b8", marginBottom: 6 }}>
            <span>0</span><span>5</span><span>10</span><span>15</span><span>20+</span>
          </div>
          <div style={{ position: "relative", height: 12, background: "#e2e8f0", borderRadius: 6 }}>
            <div style={{
              position: "absolute",
              left: `${(parseFloat(profile.targetLow) / 20) * 100}%`,
              width: `${((parseFloat(profile.targetHigh) - parseFloat(profile.targetLow)) / 20) * 100}%`,
              height: "100%", background: "#22c55e", borderRadius: 6,
            }} />
          </div>
          <div style={{ textAlign: "center", fontSize: 12, color: "#16a34a", fontWeight: 700, marginTop: 6 }}>
            Норма: {profile.targetLow} – {profile.targetHigh} ммоль/л
          </div>
        </div>
      </Card>

      {/* Alert thresholds */}
      <Card style={{ marginBottom: 12 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: "#94a3b8", letterSpacing: ".07em", marginBottom: 14 }}>ПОРОГИ СПОВІЩЕНЬ</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: "#dc2626", display: "block", marginBottom: 6 }}>🔴 Гіпо-поріг</label>
            <input type="number" step="0.1" value={profile.alertLow}
              onChange={e => setProfile(p => ({ ...p, alertLow: e.target.value }))}
              style={{ width: "100%", padding: "11px 14px", border: "2px solid #fecaca", borderRadius: 12, fontSize: 16, fontWeight: 700, color: "#dc2626", outline: "none", background: "#fef2f2", boxSizing: "border-box" }} />
          </div>
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: "#d97706", display: "block", marginBottom: 6 }}>🟡 Гіпер-поріг</label>
            <input type="number" step="0.1" value={profile.alertHigh}
              onChange={e => setProfile(p => ({ ...p, alertHigh: e.target.value }))}
              style={{ width: "100%", padding: "11px 14px", border: "2px solid #fcd34d", borderRadius: 12, fontSize: 16, fontWeight: 700, color: "#d97706", outline: "none", background: "#fffbeb", boxSizing: "border-box" }} />
          </div>
        </div>
      </Card>

      {/* Notes */}
      <Card style={{ marginBottom: 20 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: "#94a3b8", letterSpacing: ".07em", marginBottom: 10 }}>НОТАТКИ</div>
        <textarea value={profile.notes} onChange={e => setProfile(p => ({ ...p, notes: e.target.value }))}
          placeholder="Важливі особливості, алергії, додатковий контекст..."
          style={{ width: "100%", padding: "12px 14px", border: "1.5px solid #e2e8f0", borderRadius: 12, fontSize: 14, outline: "none", resize: "vertical", minHeight: 80, boxSizing: "border-box", fontFamily: "inherit" }} />
      </Card>

      <button onClick={() => { setSaved(true); setTimeout(() => setSaved(false), 2000); }} style={{
        width: "100%", padding: "15px", background: saved ? "#16a34a" : "#1e6fbf",
        color: "#fff", border: "none", borderRadius: 12, fontSize: 15, fontWeight: 700, cursor: "pointer",
        boxShadow: `0 4px 12px ${saved ? "#16a34a" : "#1e6fbf"}40`, transition: "background .3s",
        display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
      }}>
        {saved ? <><Icon name="check" size={18} color="#fff" /> Збережено!</> : "Зберегти профіль"}
      </button>
    </div>
  );
}

// ─── SCREEN: ACCESS MANAGEMENT ────────────────────────────────────────────────
const ROLES = {
  admin:     { label: "Адмін",      desc: "Повний доступ + керування програмою",      color: "#dc2626", bg: "#fef2f2" },
  parent:    { label: "Мама",       desc: "Повний доступ до всіх даних",               color: "#1e6fbf", bg: "#eff6ff" },
  caregiver: { label: "Опікун",     desc: "Внесення даних + перегляд",                 color: "#7c3aed", bg: "#f5f3ff" },
  educator:  { label: "Вихователь", desc: "Внесення даних + картки користувачів",      color: "#d97706", bg: "#fffbeb" },
  doctor:    { label: "Лікар",      desc: "Тільки перегляд звітів",                    color: "#059669", bg: "#f0fdf4" },
  viewer:    { label: "Гість",      desc: "Тільки перегляд",                           color: "#64748b", bg: "#f8fafc" },
};

function UserEditModal({ user, onClose, onSave }) {
  const [form, setForm] = useState({ ...user });
  const [saved, setSaved] = useState(false);

  const canEdit = true; // мама/адмін

  const handleSave = () => {
    onSave(form);
    setSaved(true);
    setTimeout(() => { setSaved(false); onClose(); }, 1200);
  };

  return (
    <Modal title="Редагувати користувача" onClose={onClose}>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>

        {/* Avatar = initials */}
        <div style={{ textAlign: "center", padding: "8px 0" }}>
          <div style={{
            width: 64, height: 64, borderRadius: "50%", margin: "0 auto 8px",
            background: ROLES[form.role]?.bg || "#f1f5f9",
            border: `3px solid ${ROLES[form.role]?.color || "#e2e8f0"}`,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 22, fontWeight: 800, color: ROLES[form.role]?.color || "#64748b",
          }}>
            {(form.name || "?").split(" ").map(w=>w[0]).join("").slice(0,2).toUpperCase()}
          </div>
          <div style={{ fontSize: 16, fontWeight: 700, color: "#0f172a" }}>{form.name || "—"}</div>
          <div style={{ fontSize: 11, padding: "3px 10px", borderRadius: 20, display: "inline-block", marginTop: 4,
            background: ROLES[form.role]?.bg, color: ROLES[form.role]?.color, fontWeight: 700 }}>
            {ROLES[form.role]?.label}
          </div>
        </div>

        {/* Name */}
        <div>
          <label style={{ fontSize: 12, fontWeight: 600, color: "#64748b", display: "block", marginBottom: 6 }}>Ім'я</label>
          <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
            style={{ width: "100%", padding: "11px 14px", border: "1.5px solid #e2e8f0", borderRadius: 12, fontSize: 14, outline: "none", boxSizing: "border-box" }} />
        </div>

        {/* Phone */}
        <div>
          <label style={{ fontSize: 12, fontWeight: 600, color: "#64748b", display: "block", marginBottom: 6 }}>📞 Номер телефону</label>
          <input type="tel" value={form.phone || ""} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
            placeholder="+38 0XX XXX XX XX"
            style={{ width: "100%", padding: "11px 14px", border: "1.5px solid #e2e8f0", borderRadius: 12, fontSize: 14, outline: "none", boxSizing: "border-box" }} />
        </div>

        {/* Email */}
        <div>
          <label style={{ fontSize: 12, fontWeight: 600, color: "#64748b", display: "block", marginBottom: 6 }}>✉️ Email</label>
          <input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
            style={{ width: "100%", padding: "11px 14px", border: "1.5px solid #e2e8f0", borderRadius: 12, fontSize: 14, outline: "none", boxSizing: "border-box" }} />
        </div>

        {/* Role */}
        <div>
          <label style={{ fontSize: 12, fontWeight: 600, color: "#64748b", display: "block", marginBottom: 8 }}>Роль доступу</label>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {Object.entries(ROLES).map(([key, r]) => (
              <button key={key} onClick={() => setForm(f => ({ ...f, role: key }))} style={{
                display: "flex", alignItems: "center", gap: 12, padding: "11px 14px",
                borderRadius: 10, border: `2px solid ${form.role === key ? r.color : "#e2e8f0"}`,
                background: form.role === key ? r.bg : "#fff",
                cursor: "pointer", textAlign: "left", transition: "all .15s",
              }}>
                <div style={{ width: 10, height: 10, borderRadius: "50%", background: form.role === key ? r.color : "#e2e8f0", flexShrink: 0 }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: form.role === key ? r.color : "#374151" }}>{r.label}</div>
                  <div style={{ fontSize: 11, color: "#94a3b8" }}>{r.desc}</div>
                </div>
                {form.role === key && <Icon name="check" size={16} color={r.color} />}
              </button>
            ))}
          </div>
        </div>

        <button onClick={handleSave} style={{
          padding: "14px", background: saved ? "#16a34a" : "#1e6fbf",
          color: "#fff", border: "none", borderRadius: 12, fontSize: 14, fontWeight: 700, cursor: "pointer",
          transition: "background .3s", display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
        }}>
          {saved ? <><Icon name="check" size={16} color="#fff" />Збережено!</> : "Зберегти зміни"}
        </button>
      </div>
    </Modal>
  );
}

function AccessManagementScreen({ onBack }) {
  const defaultUsers = [
    { id: 1, name: "Оксана (Мама)",  email: "oksana@gmail.com", phone: "+38 067 123 45 67", role: "parent",    avatar: "👩",  active: true,  lastSeen: "Зараз онлайн" },
    { id: 2, name: "Бабуся Ніна",    email: "nina@gmail.com",   phone: "+38 050 987 65 43", role: "caregiver", avatar: "👵",  active: true,  lastSeen: "2 год тому" },
    { id: 4, name: "Вихователь Оля", email: "olya@school.ua",   phone: "+38 073 234 56 78", role: "educator",  avatar: "👩‍🏫", active: true,  lastSeen: "3 дні тому" },
    { id: 5, name: "Лікар Петренко", email: "doc@clinic.ua",    phone: "+38 044 111 22 33", role: "doctor",    avatar: "👨‍⚕️", active: true,  lastSeen: "Тиждень тому" },
  ];
  const [users, setUsers] = useState(() => {
    try { const s = localStorage.getItem("users"); return s ? JSON.parse(s) : defaultUsers; } catch(e) { return defaultUsers; }
  });
  useEffect(() => { try { localStorage.setItem("users", JSON.stringify(users)); } catch(e) {} }, [users]);
  // Draft invitations — заповнені але ще не надіслані
  const defaultDrafts = [
    { id: 101, name: "Тітка Марина", email: "", phone: "+38 096 555 44 33", role: "caregiver", avatar: "👩", note: "Буде допомагати влітку" },
  ];
  const [drafts, setDrafts] = useState(() => {
    try { const s = localStorage.getItem("drafts"); return s ? JSON.parse(s) : defaultDrafts; } catch(e) { return defaultDrafts; }
  });
  useEffect(() => { try { localStorage.setItem("drafts", JSON.stringify(drafts)); } catch(e) {} }, [drafts]);
  const [editingUser, setEditingUser] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [showInvite, setShowInvite] = useState(false);
  const [inviteForm, setInviteForm] = useState({ name: "", email: "", phone: "", role: "caregiver", note: "" });
  const [inviteSent, setInviteSent] = useState(false);
  // Drag state
  const [dragId, setDragId] = useState(null);
  const [dragOver, setDragOver] = useState(null);

  const updateUser = (updated) => setUsers(prev => prev.map(u => u.id === updated.id ? updated : u));
  const toggleActive = (id) => setUsers(prev => prev.map(u => u.id === id ? { ...u, active: !u.active } : u));
  const deleteUser = (id) => { setUsers(prev => prev.filter(u => u.id !== id)); setConfirmDelete(null); };
  const deleteDraft = (id) => setDrafts(prev => prev.filter(d => d.id !== id));
  const sendDraft = (draft) => {
    setUsers(prev => [...prev, { ...draft, active: false, lastSeen: "Запрошення надіслано" }]);
    deleteDraft(draft.id);
  };

  // Drag handlers for reordering
  const onDragStart = (id) => setDragId(id);
  const onDragEnter = (id) => setDragOver(id);
  const onDragEnd = () => {
    if (dragId !== null && dragOver !== null && dragId !== dragOver) {
      setUsers(prev => {
        const arr = [...prev];
        const fromIdx = arr.findIndex(u => u.id === dragId);
        const toIdx   = arr.findIndex(u => u.id === dragOver);
        const [moved] = arr.splice(fromIdx, 1);
        arr.splice(toIdx, 0, moved);
        return arr;
      });
    }
    setDragId(null); setDragOver(null);
  };

  const handleInvite = () => {
    if (!inviteForm.name) return;
    if (inviteForm.email) {
      // Надсилаємо одразу
      setUsers(prev => [...prev, { id: Date.now(), ...inviteForm, avatar: "👤", active: false, lastSeen: "Запрошення надіслано" }]);
      setInviteSent(true);
      setTimeout(() => { setInviteSent(false); setShowInvite(false); setInviteForm({ name:"",email:"",phone:"",role:"caregiver",note:"" }); }, 1500);
    } else {
      // Зберігаємо як чернетку
      setDrafts(prev => [...prev, { id: Date.now(), ...inviteForm, avatar: "👤" }]);
      setShowInvite(false);
      setInviteForm({ name:"",email:"",phone:"",role:"caregiver",note:"" });
    }
  };

  return (
    <div>
      {editingUser && (
        <UserEditModal user={editingUser} onClose={() => setEditingUser(null)}
          onSave={(updated) => { updateUser(updated); setEditingUser(null); }} />
      )}

      {confirmDelete && (
        <div style={{ position:"fixed",inset:0,background:"rgba(15,23,42,.5)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:300,padding:20 }}>
          <div style={{ background:"#fff",borderRadius:16,padding:"24px 20px",width:"100%",maxWidth:340,textAlign:"center" }}>
            <div style={{ fontSize:36,marginBottom:12 }}>🗑️</div>
            <div style={{ fontSize:16,fontWeight:800,color:"#0f172a",marginBottom:8 }}>Видалити користувача?</div>
            <div style={{ fontSize:13,color:"#64748b",marginBottom:20 }}>
              <strong>{users.find(u=>u.id===confirmDelete)?.name}</strong> буде повністю видалений.
            </div>
            <div style={{ display:"flex",gap:10 }}>
              <button onClick={()=>setConfirmDelete(null)} style={{ flex:1,padding:"12px",background:"#f1f5f9",border:"none",borderRadius:12,fontSize:14,fontWeight:700,color:"#64748b",cursor:"pointer" }}>Скасувати</button>
              <button onClick={()=>deleteUser(confirmDelete)} style={{ flex:1,padding:"12px",background:"#dc2626",border:"none",borderRadius:12,fontSize:14,fontWeight:700,color:"#fff",cursor:"pointer" }}>Видалити</button>
            </div>
          </div>
        </div>
      )}

      <div style={{ display:"flex",alignItems:"center",gap:12,marginBottom:20 }}>
        <button onClick={onBack} style={{ width:38,height:38,background:"#f1f5f9",border:"none",borderRadius:10,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center" }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2.5" strokeLinecap="round"><polyline points="15 18 9 12 15 6"/></svg>
        </button>
        <h1 style={{ fontSize:22,fontWeight:800,color:"#0f172a",margin:0 }}>Керування доступами</h1>
      </div>

      {/* Roles legend */}
      <Card style={{ marginBottom:16 }}>
        <div style={{ fontSize:11,fontWeight:700,color:"#94a3b8",letterSpacing:".07em",marginBottom:12 }}>РІВНІ ДОСТУПУ</div>
        <div style={{ display:"flex",flexDirection:"column",gap:7 }}>
          {Object.entries(ROLES).map(([key,r]) => (
            <div key={key} style={{ display:"flex",alignItems:"center",gap:10 }}>
              <span style={{ fontSize:11,fontWeight:700,padding:"3px 10px",borderRadius:20,background:r.bg,color:r.color,minWidth:86,textAlign:"center",flexShrink:0 }}>{r.label}</span>
              <span style={{ fontSize:11,color:"#64748b" }}>{r.desc}</span>
            </div>
          ))}
        </div>
      </Card>

      {/* Active users — draggable */}
      <div style={{ fontSize:11,fontWeight:700,color:"#94a3b8",letterSpacing:".07em",marginBottom:8 }}>
        КОРИСТУВАЧІ · {users.filter(u=>u.active).length} активних
        <span style={{ fontSize:10,color:"#cbd5e1",fontWeight:400,marginLeft:8 }}>☰ перетягни для зміни порядку</span>
      </div>

      <div style={{ display:"flex",flexDirection:"column",gap:10,marginBottom:16 }}>
        {users.map(user => {
          const r = ROLES[user.role] || ROLES.viewer;
          const isDragging = dragId === user.id;
          const isOver = dragOver === user.id;
          return (
            <div
              key={user.id}
              draggable
              onDragStart={() => onDragStart(user.id)}
              onDragEnter={() => onDragEnter(user.id)}
              onDragEnd={onDragEnd}
              onDragOver={e => e.preventDefault()}
              style={{
                opacity: isDragging ? 0.4 : 1,
                transform: isOver && !isDragging ? "scale(1.02)" : "scale(1)",
                transition: "transform .15s, opacity .15s",
                borderRadius:16,
                outline: isOver && !isDragging ? "2px dashed #1e6fbf" : "none",
              }}
            >
              <Card style={{ opacity: user.active ? 1 : 0.55 }}>
                <div style={{ display:"flex",alignItems:"flex-start",gap:12 }}>
                  {/* Drag handle */}
                  <div style={{ display:"flex",flexDirection:"column",gap:3,paddingTop:14,cursor:"grab",flexShrink:0,opacity:.35 }}>
                    {[0,1,2].map(i=><div key={i} style={{ width:16,height:2,background:"#64748b",borderRadius:2 }}/>)}
                  </div>
                  {/* Avatar = initials */}
                  <div style={{ width:46, height:46, background: (ROLES[user.role]||ROLES.viewer).bg, borderRadius:12, display:"flex", alignItems:"center", justifyContent:"center", fontSize:16, fontWeight:800, color:(ROLES[user.role]||ROLES.viewer).color, flexShrink:0, position:"relative" }}>
                    {(user.name||"?").split(" ").map(w=>w[0]).join("").slice(0,2).toUpperCase()}
                    <div style={{ position:"absolute",bottom:-2,right:-2,width:12,height:12,borderRadius:"50%",background:user.active?"#22c55e":"#94a3b8",border:"2px solid #f8fafc" }} />
                  </div>
                  <div style={{ flex:1,minWidth:0 }}>
                    <div style={{ display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,marginBottom:2 }}>
                      <div style={{ fontSize:14,fontWeight:700,color:"#0f172a",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap" }}>{user.name}</div>
                      <button onClick={()=>setEditingUser(user)} style={{ fontSize:11,fontWeight:700,padding:"3px 10px",borderRadius:20,border:"none",cursor:"pointer",background:"#eff6ff",color:"#1e6fbf" }}>Ред.</button>
                    </div>
                    <span style={{ fontSize:11,fontWeight:700,padding:"2px 8px",borderRadius:20,background:r.bg,color:r.color }}>{r.label}</span>
                    <div style={{ marginTop:6,display:"flex",flexDirection:"column",gap:2 }}>
                      {user.phone && <div style={{ fontSize:12,color:"#64748b" }}>📞 {user.phone}</div>}
                      <div style={{ fontSize:11,color:"#94a3b8" }}>✉️ {user.email}</div>
                      <div style={{ fontSize:11,color:"#94a3b8" }}>🕐 {user.lastSeen}</div>
                    </div>
                    <div style={{ display:"flex",gap:8,marginTop:8 }}>
                      <button onClick={()=>toggleActive(user.id)} style={{ fontSize:11,fontWeight:700,padding:"5px 12px",borderRadius:8,border:"none",cursor:"pointer",background:user.active?"#fef2f2":"#f0fdf4",color:user.active?"#dc2626":"#16a34a" }}>
                        {user.active?"Відкликати":"Відновити"}
                      </button>
                      <button onClick={()=>setConfirmDelete(user.id)} style={{ fontSize:11,fontWeight:700,padding:"5px 12px",borderRadius:8,border:"1.5px solid #fecaca",cursor:"pointer",background:"#fff",color:"#dc2626" }}>🗑</button>
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          );
        })}
      </div>

      {/* Draft invitations */}
      {drafts.length > 0 && (
        <>
          <div style={{ fontSize:11,fontWeight:700,color:"#94a3b8",letterSpacing:".07em",marginBottom:8 }}>
            ЧЕРНЕТКИ ЗАПРОШЕНЬ · {drafts.length}
          </div>
          <div style={{ display:"flex",flexDirection:"column",gap:10,marginBottom:16 }}>
            {drafts.map(draft => {
              const r = ROLES[draft.role] || ROLES.viewer;
              return (
                <Card key={draft.id} style={{ border:"1.5px dashed #e2e8f0",background:"#fafafa" }}>
                  <div style={{ display:"flex",alignItems:"flex-start",gap:12 }}>
                    <div style={{ width:46,height:46,background:(ROLES[draft.role]||ROLES.viewer).bg,borderRadius:12,display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,fontWeight:800,color:(ROLES[draft.role]||ROLES.viewer).color,flexShrink:0 }}>
                      {(draft.name||"?").split(" ").map(w=>w[0]).join("").slice(0,2).toUpperCase()}
                    </div>
                    <div style={{ flex:1,minWidth:0 }}>
                      <div style={{ display:"flex",alignItems:"center",gap:6,marginBottom:4 }}>
                        <div style={{ fontSize:14,fontWeight:700,color:"#0f172a" }}>{draft.name}</div>
                        <span style={{ fontSize:10,fontWeight:700,padding:"2px 7px",borderRadius:20,background:"#fffbeb",color:"#d97706" }}>Чернетка</span>
                      </div>
                      <span style={{ fontSize:11,fontWeight:700,padding:"2px 8px",borderRadius:20,background:r.bg,color:r.color }}>{r.label}</span>
                      {draft.phone && <div style={{ fontSize:12,color:"#64748b",marginTop:4 }}>📞 {draft.phone}</div>}
                      {draft.note && <div style={{ fontSize:11,color:"#94a3b8",marginTop:3,fontStyle:"italic" }}>"{draft.note}"</div>}
                      <div style={{ display:"flex",gap:8,marginTop:10 }}>
                        <button onClick={()=>sendDraft(draft)} style={{ flex:2,padding:"8px 12px",borderRadius:10,border:"none",background:"#1e6fbf",color:"#fff",fontSize:12,fontWeight:700,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",gap:6 }}>
                          <Icon name="paperPlane" size={13} color="#fff" /> Надіслати запрошення
                        </button>
                        <button onClick={()=>deleteDraft(draft.id)} style={{ padding:"8px 12px",borderRadius:10,border:"1.5px solid #fecaca",background:"#fff",color:"#dc2626",fontSize:12,fontWeight:700,cursor:"pointer" }}>🗑</button>
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </>
      )}

      {/* Add new */}
      {!showInvite ? (
        <button onClick={()=>setShowInvite(true)} style={{ width:"100%",padding:"14px",background:"#fff",border:"2px dashed #1e6fbf",borderRadius:12,color:"#1e6fbf",fontSize:14,fontWeight:700,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",gap:8 }}>
          <Icon name="plus" size={18} color="#1e6fbf" /> Додати користувача
        </button>
      ) : (
        <Card>
          <div style={{ fontSize:13,fontWeight:700,color:"#0f172a",marginBottom:14 }}>➕ Новий користувач</div>
          <div style={{ display:"flex",flexDirection:"column",gap:10 }}>
            <input value={inviteForm.name} onChange={e=>setInviteForm(f=>({...f,name:e.target.value}))} placeholder="Ім'я *"
              style={{ padding:"11px 14px",border:"1.5px solid #e2e8f0",borderRadius:12,fontSize:14,outline:"none" }} />
            <input type="tel" value={inviteForm.phone} onChange={e=>setInviteForm(f=>({...f,phone:e.target.value}))} placeholder="Номер телефону"
              style={{ padding:"11px 14px",border:"1.5px solid #e2e8f0",borderRadius:12,fontSize:14,outline:"none" }} />
            <div style={{ position:"relative" }}>
              <input type="email" value={inviteForm.email} onChange={e=>setInviteForm(f=>({...f,email:e.target.value}))} placeholder="Email (якщо порожній — збережеться як чернетка)"
                style={{ width:"100%",padding:"11px 14px",border:"1.5px solid #e2e8f0",borderRadius:12,fontSize:14,outline:"none",boxSizing:"border-box" }} />
            </div>
            <input value={inviteForm.note} onChange={e=>setInviteForm(f=>({...f,note:e.target.value}))} placeholder="Нотатка (напр. «буде допомагати влітку»)"
              style={{ padding:"11px 14px",border:"1.5px solid #e2e8f0",borderRadius:12,fontSize:14,outline:"none" }} />
            <div>
              <div style={{ fontSize:12,fontWeight:600,color:"#64748b",marginBottom:8 }}>Роль</div>
              <div style={{ display:"flex",flexWrap:"wrap",gap:7 }}>
                {Object.entries(ROLES).map(([key,rd]) => (
                  <button key={key} onClick={()=>setInviteForm(f=>({...f,role:key}))} style={{
                    padding:"6px 12px",borderRadius:20,border:"none",cursor:"pointer",
                    background:inviteForm.role===key?rd.bg:"#f8fafc",
                    color:inviteForm.role===key?rd.color:"#94a3b8",
                    fontSize:12,fontWeight:700,
                    outline:inviteForm.role===key?`1.5px solid ${rd.color}40`:"none",
                  }}>{rd.label}</button>
                ))}
              </div>
            </div>
            {/* Hint */}
            <div style={{ padding:"8px 12px",background:"#f8fafc",borderRadius:8,fontSize:11,color:"#94a3b8" }}>
              {inviteForm.email
                ? "✉️ Email заповнений — запрошення надіслане одразу"
                : "📋 Email порожній — збережеться як чернетка, надішлеш пізніше"}
            </div>
            <div style={{ display:"flex",gap:8 }}>
              <button onClick={()=>setShowInvite(false)} style={{ flex:1,padding:"12px",background:"#f1f5f9",border:"none",borderRadius:12,fontSize:13,fontWeight:700,color:"#64748b",cursor:"pointer" }}>Скасувати</button>
              <button onClick={handleInvite} style={{ flex:2,padding:"12px",border:"none",borderRadius:12,fontSize:13,fontWeight:700,cursor:"pointer",background:inviteSent?"#16a34a":"#1e6fbf",color:"#fff",transition:"background .3s" }}>
                {inviteSent?"✓ Надіслано!":inviteForm.email?"Надіслати":"Зберегти як чернетку"}
              </button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}

// ─── SCREEN: INSULIN SCHEMES ─────────────────────────────────────────────────
function InsulinSchemesScreen({ onBack }) {
  const [schemes, setSchemes] = useState([
    {
      id: 1, title: "Поточна схема", startedAt: "2025-02-10", endedAt: null, isActive: true,
      changeReason: "Корекція після зимових свят",
      insulins: [
        { name: "Актрапід", type: "bolus", dose: "за схемою 1:10 ХО", time: "До кожного прийому їжі" },
        { name: "Тресіба",  type: "basal", dose: "8 од",              time: "22:00" },
      ],
    },
    {
      id: 2, title: "Схема листопад–лютий", startedAt: "2024-11-01", endedAt: "2025-02-09", isActive: false,
      changeReason: "Збільшення базального через зростання",
      insulins: [
        { name: "Актрапід", type: "bolus", dose: "за схемою 1:10 ХО", time: "До кожного прийому їжі" },
        { name: "Тресіба",  type: "basal", dose: "6 од",              time: "22:00" },
      ],
    },
  ]);
  const [showAdd, setShowAdd] = useState(false);
  const [newScheme, setNewScheme] = useState({ title: "", startedAt: "", changeReason: "", insulins: [{ name: "Актрапід", type: "bolus", dose: "", time: "" }, { name: "Тресіба", type: "basal", dose: "", time: "22:00" }] });

  const BackBtn = () => (
    <button onClick={onBack} style={{ width: 38, height: 38, background: "#f1f5f9", border: "none", borderRadius: 10, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2.5" strokeLinecap="round"><polyline points="15 18 9 12 15 6"/></svg>
    </button>
  );

  const addScheme = () => {
    if (!newScheme.title || !newScheme.startedAt) return;
    const updated = schemes.map(s => ({ ...s, isActive: false, endedAt: s.endedAt || newScheme.startedAt }));
    setSchemes([{ id: Date.now(), ...newScheme, endedAt: null, isActive: true }, ...updated]);
    setShowAdd(false);
    setNewScheme({ title: "", startedAt: "", changeReason: "", insulins: [{ name: "Актрапід", type: "bolus", dose: "", time: "" }, { name: "Тресіба", type: "basal", dose: "", time: "22:00" }] });
  };

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
        <BackBtn />
        <h1 style={{ fontSize: 20, fontWeight: 800, color: "#0f172a", margin: 0 }}>Схеми інсулінотерапії</h1>
      </div>

      {schemes.map((scheme, si) => (
        <Card key={scheme.id} style={{ marginBottom: 12, borderLeft: scheme.isActive ? "4px solid #1e6fbf" : "4px solid #e2e8f0" }}>
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 10 }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: 14, fontWeight: 800, color: "#0f172a" }}>{scheme.title}</span>
                {scheme.isActive && <span style={{ fontSize: 10, fontWeight: 700, background: "#eff6ff", color: "#1e6fbf", padding: "2px 8px", borderRadius: 20 }}>АКТИВНА</span>}
              </div>
              <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 3 }}>
                {new Date(scheme.startedAt).toLocaleDateString("uk-UA", { day: "numeric", month: "long", year: "numeric" })}
                {scheme.endedAt && ` — ${new Date(scheme.endedAt).toLocaleDateString("uk-UA", { day: "numeric", month: "long", year: "numeric" })}`}
              </div>
            </div>
          </div>
          {scheme.changeReason && (
            <div style={{ fontSize: 12, color: "#64748b", background: "#f8fafc", borderRadius: 8, padding: "8px 10px", marginBottom: 10 }}>
              📋 {scheme.changeReason}
            </div>
          )}
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {scheme.insulins.map((ins, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 10px", background: ins.type === "bolus" ? "#eff6ff" : "#f0fdf4", borderRadius: 10 }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: ins.type === "bolus" ? "#1e6fbf" : "#16a34a", flexShrink: 0 }} />
                <div style={{ flex: 1 }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: "#0f172a" }}>{ins.name}</span>
                  <span style={{ fontSize: 11, color: "#64748b", marginLeft: 8 }}>{ins.type === "bolus" ? "болюс" : "базальний"}</span>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: "#0f172a" }}>{ins.dose}</div>
                  <div style={{ fontSize: 11, color: "#94a3b8" }}>{ins.time}</div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      ))}

      {!showAdd ? (
        <button onClick={() => setShowAdd(true)} style={{ width: "100%", padding: "14px", background: "#fff", border: "2px dashed #1e6fbf", borderRadius: 12, color: "#1e6fbf", fontSize: 14, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
          <Icon name="plus" size={18} color="#1e6fbf" /> Додати нову схему
        </button>
      ) : (
        <Card>
          <div style={{ fontSize: 13, fontWeight: 700, color: "#0f172a", marginBottom: 14 }}>➕ Нова схема</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <input value={newScheme.title} onChange={e => setNewScheme(s => ({ ...s, title: e.target.value }))} placeholder="Назва схеми"
              style={{ padding: "11px 14px", border: "1.5px solid #e2e8f0", borderRadius: 12, fontSize: 14, outline: "none" }} />
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: "#64748b", display: "block", marginBottom: 5 }}>Дата початку</label>
              <input type="date" value={newScheme.startedAt} onChange={e => setNewScheme(s => ({ ...s, startedAt: e.target.value }))}
                style={{ padding: "11px 14px", border: "1.5px solid #e2e8f0", borderRadius: 12, fontSize: 14, outline: "none" }} />
            </div>
            {newScheme.insulins.map((ins, i) => (
              <div key={i} style={{ background: "#f8fafc", borderRadius: 10, padding: "10px 12px" }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: "#64748b", marginBottom: 8 }}>{ins.name} ({ins.type === "bolus" ? "болюс" : "базальний"})</div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  <input value={ins.dose} onChange={e => { const u = [...newScheme.insulins]; u[i] = { ...u[i], dose: e.target.value }; setNewScheme(s => ({ ...s, insulins: u })); }} placeholder="Доза"
                    style={{ padding: "9px 12px", border: "1.5px solid #e2e8f0", borderRadius: 10, fontSize: 13, outline: "none" }} />
                  <input value={ins.time} onChange={e => { const u = [...newScheme.insulins]; u[i] = { ...u[i], time: e.target.value }; setNewScheme(s => ({ ...s, insulins: u })); }} placeholder="Час"
                    style={{ padding: "9px 12px", border: "1.5px solid #e2e8f0", borderRadius: 10, fontSize: 13, outline: "none" }} />
                </div>
              </div>
            ))}
            <textarea value={newScheme.changeReason} onChange={e => setNewScheme(s => ({ ...s, changeReason: e.target.value }))} placeholder="Причина зміни схеми (необов'язково)"
              style={{ padding: "11px 14px", border: "1.5px solid #e2e8f0", borderRadius: 12, fontSize: 13, outline: "none", resize: "vertical", minHeight: 60, fontFamily: "inherit" }} />
            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={() => setShowAdd(false)} style={{ flex: 1, padding: "12px", background: "#f1f5f9", border: "none", borderRadius: 12, fontSize: 13, fontWeight: 700, color: "#64748b", cursor: "pointer" }}>Скасувати</button>
              <button onClick={addScheme} style={{ flex: 2, padding: "12px", background: "#1e6fbf", border: "none", borderRadius: 12, fontSize: 13, fontWeight: 700, color: "#fff", cursor: "pointer" }}>Зберегти схему</button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}

// ─── SCREEN: REMINDERS ───────────────────────────────────────────────────────
function RemindersScreen({ onBack }) {
  const [reminders, setReminders] = useState([
    { id: 1, label: "Ранковий Тресіба",      time: "07:30", enabled: true,  type: "insulin" },
    { id: 2, label: "Нічний Тресіба",        time: "22:00", enabled: true,  type: "insulin" },
    { id: 3, label: "Щоденний звіт мамі",    time: "20:00", enabled: true,  type: "report" },
    { id: 4, label: "Немає даних 2 год",     time: "",      enabled: true,  type: "nodata" },
    { id: 5, label: "Нагадування — сніданок",time: "06:50", enabled: false, type: "meal" },
  ]);
  const [showAdd, setShowAdd] = useState(false);
  const [newR, setNewR] = useState({ label: "", time: "", type: "insulin" });

  const typeConfig = {
    insulin: { emoji: "💉", color: "#7c3aed", bg: "#f5f3ff" },
    report:  { emoji: "📊", color: "#1e6fbf", bg: "#eff6ff" },
    nodata:  { emoji: "⏰", color: "#d97706", bg: "#fffbeb" },
    meal:    { emoji: "🍽", color: "#059669", bg: "#f0fdf4" },
  };

  const toggle = (id) => setReminders(prev => prev.map(r => r.id === id ? { ...r, enabled: !r.enabled } : r));
  const remove = (id) => setReminders(prev => prev.filter(r => r.id !== id));

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
        <button onClick={onBack} style={{ width: 38, height: 38, background: "#f1f5f9", border: "none", borderRadius: 10, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2.5" strokeLinecap="round"><polyline points="15 18 9 12 15 6"/></svg>
        </button>
        <h1 style={{ fontSize: 20, fontWeight: 800, color: "#0f172a", margin: 0 }}>Нагадування</h1>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 16 }}>
        {reminders.map(r => {
          const tc = typeConfig[r.type] || typeConfig.insulin;
          return (
            <Card key={r.id} style={{ opacity: r.enabled ? 1 : 0.5 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{ width: 40, height: 40, background: tc.bg, borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, flexShrink: 0 }}>
                  {tc.emoji}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: 700, color: "#0f172a" }}>{r.label}</div>
                  {r.time && <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>🕐 {r.time}</div>}
                  {!r.time && <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 2 }}>Автоматично</div>}
                </div>
                {/* Toggle */}
                <div onClick={() => toggle(r.id)} style={{
                  width: 44, height: 24, borderRadius: 12, cursor: "pointer",
                  background: r.enabled ? "#1e6fbf" : "#e2e8f0",
                  position: "relative", transition: "background .2s", flexShrink: 0,
                }}>
                  <div style={{
                    position: "absolute", top: 2,
                    left: r.enabled ? 22 : 2,
                    width: 20, height: 20, background: "#fff", borderRadius: "50%",
                    transition: "left .2s", boxShadow: "0 1px 3px rgba(0,0,0,.2)",
                  }} />
                </div>
                <button onClick={() => remove(r.id)} style={{ width: 32, height: 32, background: "#fef2f2", border: "none", borderRadius: 8, cursor: "pointer", color: "#dc2626", fontSize: 16, flexShrink: 0 }}>×</button>
              </div>
            </Card>
          );
        })}
      </div>

      {!showAdd ? (
        <button onClick={() => setShowAdd(true)} style={{ width: "100%", padding: "14px", background: "#fff", border: "2px dashed #1e6fbf", borderRadius: 12, color: "#1e6fbf", fontSize: 14, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
          <Icon name="plus" size={18} color="#1e6fbf" /> Додати нагадування
        </button>
      ) : (
        <Card>
          <div style={{ fontSize: 13, fontWeight: 700, color: "#0f172a", marginBottom: 14 }}>🔔 Нове нагадування</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <input value={newR.label} onChange={e => setNewR(r => ({ ...r, label: e.target.value }))} placeholder="Назва нагадування"
              style={{ padding: "11px 14px", border: "1.5px solid #e2e8f0", borderRadius: 12, fontSize: 14, outline: "none" }} />
            <input type="time" value={newR.time} onChange={e => setNewR(r => ({ ...r, time: e.target.value }))}
              style={{ padding: "11px 14px", border: "1.5px solid #e2e8f0", borderRadius: 12, fontSize: 14, outline: "none" }} />
            <div style={{ display: "flex", gap: 8 }}>
              {Object.entries(typeConfig).map(([key, tc]) => (
                <button key={key} onClick={() => setNewR(r => ({ ...r, type: key }))} style={{
                  flex: 1, padding: "8px 4px", borderRadius: 10, border: `1.5px solid ${newR.type === key ? tc.color : "#e2e8f0"}`,
                  background: newR.type === key ? tc.bg : "#fff", cursor: "pointer", fontSize: 18,
                }}>{tc.emoji}</button>
              ))}
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={() => setShowAdd(false)} style={{ flex: 1, padding: "12px", background: "#f1f5f9", border: "none", borderRadius: 12, fontSize: 13, fontWeight: 700, color: "#64748b", cursor: "pointer" }}>Скасувати</button>
              <button onClick={() => { if (newR.label) { setReminders(p => [...p, { id: Date.now(), ...newR, enabled: true }]); setShowAdd(false); setNewR({ label: "", time: "", type: "insulin" }); } }}
                style={{ flex: 2, padding: "12px", background: "#1e6fbf", border: "none", borderRadius: 12, fontSize: 13, fontWeight: 700, color: "#fff", cursor: "pointer" }}>Додати</button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}

// ─── SCREEN: OFFLINE MODE ────────────────────────────────────────────────────
function OfflineModeScreen({ onBack }) {
  const [mode, setMode] = useState("auto");
  const [syncStatus] = useState({ lastSync: "19 бер. 2026, 11:42", pending: 3, total: 127 });

  const modes = [
    { id: "auto",    label: "Авто",       desc: "Переключається залежно від зв'язку", emoji: "🔄" },
    { id: "online",  label: "Онлайн",     desc: "Завжди синхронізувати негайно",      emoji: "🌐" },
    { id: "offline", label: "Офлайн",     desc: "Зберігати локально, без синхронізації", emoji: "📱" },
  ];

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
        <button onClick={onBack} style={{ width: 38, height: 38, background: "#f1f5f9", border: "none", borderRadius: 10, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2.5" strokeLinecap="round"><polyline points="15 18 9 12 15 6"/></svg>
        </button>
        <h1 style={{ fontSize: 20, fontWeight: 800, color: "#0f172a", margin: 0 }}>Офлайн-режим</h1>
      </div>

      {/* Sync status */}
      <Card style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: "#94a3b8", letterSpacing: ".07em", marginBottom: 12 }}>СТАТУС СИНХРОНІЗАЦІЇ</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 12 }}>
          {[
            { label: "Всього записів", val: syncStatus.total, color: "#0f172a" },
            { label: "Очікують відправки", val: syncStatus.pending, color: syncStatus.pending > 0 ? "#d97706" : "#16a34a" },
            { label: "Статус", val: mode === "offline" ? "Офлайн" : "Онлайн", color: mode === "offline" ? "#94a3b8" : "#16a34a" },
          ].map(s => (
            <div key={s.label} style={{ background: "#f8fafc", borderRadius: 10, padding: "10px", textAlign: "center" }}>
              <div style={{ fontSize: 18, fontWeight: 800, color: s.color }}>{s.val}</div>
              <div style={{ fontSize: 10, color: "#94a3b8", marginTop: 2 }}>{s.label}</div>
            </div>
          ))}
        </div>
        <div style={{ fontSize: 12, color: "#94a3b8" }}>🕐 Остання синхронізація: {syncStatus.lastSync}</div>
        {syncStatus.pending > 0 && (
          <button style={{ marginTop: 10, width: "100%", padding: "10px", background: "#eff6ff", border: "none", borderRadius: 10, color: "#1e6fbf", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>
            ☁️ Синхронізувати зараз ({syncStatus.pending} записів)
          </button>
        )}
      </Card>

      {/* Mode selector */}
      <Card style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: "#94a3b8", letterSpacing: ".07em", marginBottom: 14 }}>РЕЖИМ РОБОТИ</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {modes.map(m => (
            <button key={m.id} onClick={() => setMode(m.id)} style={{
              display: "flex", alignItems: "center", gap: 12, padding: "14px 16px",
              borderRadius: 12, border: `2px solid ${mode === m.id ? "#1e6fbf" : "#e2e8f0"}`,
              background: mode === m.id ? "#eff6ff" : "#fff", cursor: "pointer", textAlign: "left",
            }}>
              <span style={{ fontSize: 22 }}>{m.emoji}</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: mode === m.id ? "#1e6fbf" : "#0f172a" }}>{m.label}</div>
                <div style={{ fontSize: 12, color: "#94a3b8" }}>{m.desc}</div>
              </div>
              {mode === m.id && <Icon name="check" size={18} color="#1e6fbf" />}
            </button>
          ))}
        </div>
      </Card>

      {/* Storage info */}
      <Card>
        <div style={{ fontSize: 11, fontWeight: 700, color: "#94a3b8", letterSpacing: ".07em", marginBottom: 12 }}>ЛОКАЛЬНЕ СХОВИЩЕ</div>
        <div style={{ marginBottom: 8 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#64748b", marginBottom: 5 }}>
            <span>Використано</span><span style={{ fontWeight: 700 }}>2.3 МБ / 50 МБ</span>
          </div>
          <div style={{ height: 8, background: "#e2e8f0", borderRadius: 4 }}>
            <div style={{ height: "100%", width: "4.6%", background: "#1e6fbf", borderRadius: 4 }} />
          </div>
        </div>
        <div style={{ fontSize: 12, color: "#94a3b8" }}>Дані зберігаються до 90 днів без синхронізації</div>
      </Card>
    </div>
  );
}

// ─── SCREEN: MENU ─────────────────────────────────────────────────────────────
function MenuScreen({ role, setRole, childProfile, setChildProfile }) {
  const [subscreen, setSubscreen] = useState(null);

  if (subscreen === "profile")   return <ChildProfileScreen profile={childProfile} setProfile={setChildProfile} onBack={() => setSubscreen(null)} />;
  if (subscreen === "access")    return <AccessManagementScreen onBack={() => setSubscreen(null)} />;
  if (subscreen === "schemes")   return <InsulinSchemesScreen onBack={() => setSubscreen(null)} />;
  if (subscreen === "reminders") return <RemindersScreen onBack={() => setSubscreen(null)} />;
  if (subscreen === "offline")   return <OfflineModeScreen onBack={() => setSubscreen(null)} />;

  const roles = ["Адмін", "Мама", "Опікун", "Вихователь", "Лікар", "Гість"];
  const menuItems = [
    { icon: "user",   label: "Профіль дитини",              action: () => setSubscreen("profile") },
    { icon: "shield", label: "Схеми інсулінотерапії",       action: () => setSubscreen("schemes") },
    { icon: "bell",   label: "Нагадування",                  action: () => setSubscreen("reminders") },
    { icon: "wifi",   label: "Офлайн-режим",                 action: () => setSubscreen("offline") },
    { icon: "users",  label: "Керування доступами",          action: () => setSubscreen("access") },
  ];

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 800, color: "#0f172a", marginBottom: 20 }}>Налаштування</h1>
      <Card style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
          <Icon name="shield" size={16} color="#1e6fbf" />
          <span style={{ fontSize: 13, fontWeight: 600, color: "#64748b" }}>Роль (демо)</span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
          {roles.map(r => (
            <button key={r} onClick={() => setRole(r)} style={{
              padding: "10px 8px", borderRadius: 10, border: "1.5px solid",
              borderColor: role === r ? "#1e6fbf" : "#e2e8f0",
              background: role === r ? "#1e6fbf" : "#fff",
              color: role === r ? "#fff" : "#374151",
              fontSize: 12, fontWeight: 600, cursor: "pointer", transition: "all .15s",
            }}>{r}</button>
          ))}
        </div>
      </Card>
      <Card style={{ padding: 0, overflow: "hidden", marginBottom: 16 }}>
        {menuItems.map((item, i) => (
          <div key={item.label} onClick={item.action} style={{
            display: "flex", alignItems: "center", gap: 14, padding: "15px 18px",
            borderBottom: i < menuItems.length - 1 ? "1px solid #f1f5f9" : "none",
            cursor: "pointer", background: "#fff", transition: "background .1s",
          }}
            onMouseEnter={e => { e.currentTarget.style.background = "#f8fafc"; }}
            onMouseLeave={e => { e.currentTarget.style.background = "#fff"; }}
          >
            <Icon name={item.icon} size={18} color="#1e6fbf" />
            <span style={{ flex: 1, fontSize: 14, fontWeight: 500, color: "#0f172a" }}>{item.label}</span>
            <Icon name="chevronRight" size={16} color="#1e6fbf" />
          </div>
        ))}
      </Card>
      <div style={{ padding: "14px 16px", background: "#f0f9ff", borderRadius: 12, border: "1px solid #bae6fd" }}>
        <div style={{ fontSize: 13, color: "#0369a1" }}>Поточна роль: <strong>{role}</strong></div>
        <div style={{ fontSize: 12, color: "#7dd3fc", marginTop: 2 }}>
          {({ Адмін: "Повний доступ + керування програмою", Мама: "Повний доступ до всіх даних", Опікун: "Внесення даних + перегляд", Вихователь: "Внесення даних + картки користувачів", Лікар: "Тільки перегляд звітів", Гість: "Тільки перегляд" })[role]}
        </div>
      </div>
    </div>
  );
}

// ─── MODAL: ADD GLUCOSE ───────────────────────────────────────────────────────
function AddGlucoseModal({ onClose, onSave, lastMealTime }) {
  const [value, setValue] = useState("");
  const [time, setTime] = useState(() => {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  });

  // Auto-detect context from current time
  const autoContext = () => {
    const h = new Date().getHours();
    if (h >= 23 || h < 5) return { id: "night",        label: "Вночі",       icon: "🌙" };
    if (h >= 21)          return { id: "bedtime",      label: "На ніч",      icon: "🛌" };
    if (h >= 5 && h < 8)  return { id: "fasting",      label: "Натщесерце",  icon: "☀️" };
    // if last meal was < 2h ago → after meal, else → before meal
    if (lastMealTime) {
      const [lh, lm] = lastMealTime.split(":").map(Number);
      const now = new Date(); const cur = now.getHours() * 60 + now.getMinutes();
      const last = lh * 60 + lm;
      const diff = cur - last;
      if (diff > 0 && diff < 120) return { id: "after_meal",  label: "Після їжі", icon: "🍽" };
    }
    return { id: "before_meal", label: "До їжі", icon: "🍴" };
  };

  const ctx = autoContext();
  const gc = glucoseColor(parseFloat(value));
  return (
    <Modal title="Додати рівень ЦК" onClose={onClose}>
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {/* Value input */}
        <div>
          <label style={{ fontSize: 12, fontWeight: 600, color: "#64748b", display: "block", marginBottom: 6 }}>Рівень глюкози, ммоль/л</label>
          <div style={{ position: "relative" }}>
            <input
              type="number" step="0.1" min="1" max="30"
              value={value} onChange={e => setValue(e.target.value)}
              placeholder="0.0"
              style={{
                width: "100%", padding: "14px 60px 14px 16px",
                border: `2px solid ${value ? gc.text + "40" : "#e2e8f0"}`,
                borderRadius: 12, fontSize: 22, fontWeight: 700, color: value ? gc.text : "#0f172a",
                outline: "none", background: value ? gc.bg : "#fff", boxSizing: "border-box",
                transition: "all .2s",
              }}
            />
            {value && (
              <div style={{
                position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)",
                fontSize: 11, fontWeight: 700, color: gc.text, background: gc.badge,
                padding: "3px 8px", borderRadius: 6,
              }}>
                {glucoseLabel(parseFloat(value))}
              </div>
            )}
          </div>
        </div>

        {/* Auto context */}
        <div style={{ background:"#f8fafc", borderRadius:12, padding:"12px 14px" }}>
          <div style={{ fontSize:11, fontWeight:700, color:"#94a3b8", marginBottom:8 }}>КОНТЕКСТ — ВИЗНАЧЕНО АВТОМАТИЧНО</div>
          <div style={{ display:"flex", alignItems:"center", gap:10 }}>
            <div style={{ fontSize:24 }}>{ctx.icon}</div>
            <div>
              <div style={{ fontSize:15, fontWeight:700, color:"#0f172a" }}>{ctx.label}</div>
              <div style={{ fontSize:11, color:"#94a3b8" }}>за поточним часом і останнім прийомом їжі</div>
            </div>
          </div>
        </div>

        {/* Time */}
        <div>
          <label style={{ fontSize: 12, fontWeight: 600, color: "#64748b", display: "block", marginBottom: 6 }}>Час</label>
          <input type="time" value={time} onChange={e => setTime(e.target.value)} style={{
            padding: "12px 14px", border: "1.5px solid #e2e8f0", borderRadius: 12,
            fontSize: 15, fontWeight: 600, color: "#0f172a", outline: "none", background: "#fff",
          }} />
        </div>

        <button
          onClick={() => { if (value) onSave({ value: parseFloat(value), context: ctx.id, time }); onClose(); }}
          style={{
            padding: "15px", background: "#1e6fbf", color: "#fff", border: "none",
            borderRadius: 12, fontSize: 15, fontWeight: 700, cursor: "pointer",
            boxShadow: "0 4px 12px rgba(30,111,191,.35)", marginTop: 4,
          }}
        >
          Зберегти
        </button>
      </div>
    </Modal>
  );
}

// ─── MODAL: ADD INSULIN ───────────────────────────────────────────────────────
function AddInsulinModal({ onClose, onSave }) {
  const [selected, setSelected] = useState(INSULINS[0]);
  const [dose, setDose] = useState("");
  const [site, setSite] = useState(INJECTION_SITES[0]);
  const [time, setTime] = useState(() => {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  });

  return (
    <Modal title="Додати ін'єкцію інсуліну" onClose={onClose}>
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div>
          <label style={{ fontSize: 12, fontWeight: 600, color: "#64748b", display: "block", marginBottom: 8 }}>Інсулін</label>
          <div style={{ display: "flex", gap: 10 }}>
            {INSULINS.map(ins => (
              <button key={ins.name} onClick={() => setSelected(ins)} style={{
                flex: 1, padding: "14px 12px", borderRadius: 12,
                border: `2px solid ${selected.name === ins.name ? "#7c3aed" : "#e2e8f0"}`,
                background: selected.name === ins.name ? "#f5f3ff" : "#fff",
                cursor: "pointer", textAlign: "center", transition: "all .15s",
              }}>
                <div style={{ fontSize: 15, fontWeight: 700, color: selected.name === ins.name ? "#7c3aed" : "#0f172a" }}>{ins.name}</div>
                <div style={{ fontSize: 11, fontWeight: 600, color: ins.type === "bolus" ? "#1e6fbf" : "#16a34a", marginTop: 3,
                  background: ins.type === "bolus" ? "#eff6ff" : "#f0fdf4",
                  padding: "2px 8px", borderRadius: 20, display: "inline-block" }}>
                  {ins.label}
                </div>
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: "#64748b", display: "block", marginBottom: 6 }}>Доза, од</label>
            <input type="number" step="0.5" min="0.5" value={dose} onChange={e => setDose(e.target.value)} placeholder="—"
              style={{ width: "100%", padding: "12px 14px", border: "1.5px solid #e2e8f0", borderRadius: 12, fontSize: 18, fontWeight: 700, color: "#0f172a", outline: "none", boxSizing: "border-box" }} />
          </div>
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: "#64748b", display: "block", marginBottom: 6 }}>Час</label>
            <input type="time" value={time} onChange={e => setTime(e.target.value)}
              style={{ width: "100%", padding: "12px 14px", border: "1.5px solid #e2e8f0", borderRadius: 12, fontSize: 14, fontWeight: 600, outline: "none", boxSizing: "border-box" }} />
          </div>
        </div>

        <div>
          <label style={{ fontSize: 12, fontWeight: 600, color: "#64748b", display: "block", marginBottom: 8 }}>Місце ін'єкції</label>
          {/* Групуємо: часто / базальний / рідко */}
          {[
            { groupLabel: "Найчастіше", items: INJECTION_SITES.filter(s => s.freq === "часто") },
            { groupLabel: "Базальний (Тресіба)", items: INJECTION_SITES.filter(s => s.freq === "базальний") },
            { groupLabel: "Рідко", items: INJECTION_SITES.filter(s => s.freq === "рідко") },
          ].map(group => (
            <div key={group.groupLabel} style={{ marginBottom: 8 }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: "#94a3b8", letterSpacing: ".06em", marginBottom: 6 }}>
                {group.groupLabel.toUpperCase()}
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {group.items.map(s => (
                  <button key={s.id} onClick={() => setSite(s.id)} style={{
                    padding: "7px 14px", borderRadius: 8,
                    border: `1.5px solid ${site === s.id ? "#7c3aed" : "#e2e8f0"}`,
                    background: site === s.id ? "#f5f3ff" : "#fff",
                    color: site === s.id ? "#7c3aed" : "#64748b",
                    fontSize: 13, fontWeight: 600, cursor: "pointer",
                  }}>{s.emoji} {s.label}</button>
                ))}
              </div>
            </div>
          ))}
        </div>

        <button onClick={() => {
          if (dose) {
            const siteObj = INJECTION_SITES.find(s => s.id === site);
            onSave({ name: selected.name, insulinType: selected.type, dose: parseFloat(dose), site: siteObj?.label || site, time });
          }
          onClose();
        }}
          style={{ padding: "15px", background: "#7c3aed", color: "#fff", border: "none", borderRadius: 12, fontSize: 15, fontWeight: 700, cursor: "pointer", boxShadow: "0 4px 12px rgba(124,58,237,.3)", marginTop: 4 }}>
          Зберегти
        </button>
      </div>
    </Modal>
  );
}

// ─── HELPERS: MESSAGE & SHEETS ───────────────────────────────────────────────
function glucoseZoneEmoji(val) {
  if (!val) return "";
  const v = parseFloat(val);
  if (v < 3.9)  return "🔴";
  if (v <= 10.0) return "🟢";
  if (v <= 13.0) return "🟡";
  return "🔴";
}

function glucoseZoneText(val) {
  if (!val) return "";
  const v = parseFloat(val);
  if (v < 3.9)   return " ⬇️ ГІПО!";
  if (v <= 10.0)  return " ✅";
  if (v <= 13.0)  return " ⚠️ вище норми";
  return " 🚨 дуже високий";
}

// Формує повідомлення точно як у реальному щоденнику мами
function buildMealMessage({ mealType, glucoseBefore, insulins, foodItems, totalBU, time, childName, caregiver, contextTags }) {
  const mt = MEAL_TYPES[mealType] || {};
  const today = new Date().toLocaleDateString("uk-UA", { day: "2-digit", month: "2-digit", year: "numeric" });
  const ckPart   = glucoseBefore ? `цукор ${glucoseBefore}${glucoseZoneText(glucoseBefore)}` : "";
  const ckInj    = insulins?.glucoseAtInjection ? `цукор при уколі ${insulins.glucoseAtInjection}` : "";
  const actrPart = insulins?.actrapid ? `актр ${insulins.actrapid} од` : "";
  const minPart = (() => {
    if (insulins?.injectionTime && time) {
      const [ih,im] = insulins.injectionTime.split(":").map(Number);
      const [mh,mm] = time.split(":").map(Number);
      const diff = (mh*60+mm)-(ih*60+im);
      if (diff > 0 && diff <= 120) return `за ${diff} хв до їжі (укол о ${insulins.injectionTime})`;
    }
    if (insulins?.minutesBefore) return `за ${insulins.minutesBefore} хв до їжі`;
    return "";
  })();
  const sitePart = insulins?.site ? `(${insulins.site})` : "";
  const insParts = [ckInj, actrPart, sitePart, minPart].filter(Boolean).join(" ");
  const foodList = foodItems.filter(f => f.name)
    .map(f => f.amount ? `${f.name} ${f.amount} ${f.unit}` : f.name)
    .join(", ");
  const buPart = totalBU ? `ХО ~${totalBU.toFixed(1)}` : "";
  const parts = [ckPart, insParts, foodList, buPart].filter(Boolean).join(", ");
  const contextLine = contextTags?.length ? `\n⚠️ ${contextTags.join(", ")}` : "";
  const isHypo = parseFloat(glucoseBefore) < 3.9;
  const isHigh = parseFloat(glucoseBefore) > 13;
  let prefix = isHypo ? "🚨 ГІПО! " : isHigh ? "⬆️ " : "";
  return `${prefix}${time} ${parts}${contextLine}\n—\n📍 ${mt.label} · ${today} · ${caregiver || "Опікун"}`;
}

// Формує рядок для Google Sheets (об'єкт з полями)
function buildSheetsRow({ mealType, glucoseBefore, insulins, foodItems, totalBU, time, caregiver, contextTags }) {
  const today = new Date().toLocaleDateString("uk-UA", { day: "2-digit", month: "2-digit", year: "numeric" });
  return {
    "Дата":         today,
    "Час":          time,
    "ЦК ммоль/л":  glucoseBefore || "",
    "Зона ЦК":     glucoseBefore ? (parseFloat(glucoseBefore) < 3.9 ? "Гіпо" : parseFloat(glucoseBefore) <= 10 ? "Норма" : "Вище норми") : "",
    "Тресіба од":  insulins?.tresiba || "",
    "Актрапід од": insulins?.actrapid || "",
    "Тип їжі":     MEAL_TYPES[mealType]?.label || "",
    "Продукти":    foodItems.filter(f => f.name).map(f => f.amount ? `${f.name} (${f.amount}${f.unit})` : f.name).join("; "),
    "ХО":          totalBU ? totalBU.toFixed(1) : "",
    "Контекст":    contextTags?.join(", ") || "",
    "Хто вніс":    caregiver || "Опікун",
    "Схема":       "Поточна",
  };
}

// Формує щоденний підсумок для мами
function buildDailySummary(events, childName) {
  const today = new Date().toLocaleDateString("uk-UA", { day: "2-digit", month: "2-digit", year: "numeric" });
  const glucose = events.filter(e => e.type === "glucose" && e.value);
  const meals   = events.filter(e => e.type === "meal");
  const insulins = events.filter(e => e.type === "insulin");
  if (glucose.length === 0) return `📋 ${today}\nЗаписів ще немає.`;
  const vals = glucose.map(e => parseFloat(e.value));
  const avg  = (vals.reduce((s, v) => s + v, 0) / vals.length).toFixed(1);
  const min  = Math.min(...vals);
  const max  = Math.max(...vals);
  const hypo = vals.filter(v => v < 3.9).length;
  const norm = vals.filter(v => v >= 3.9 && v <= 10.0).length;
  const high = vals.filter(v => v > 10.0).length;
  const normPct = Math.round(norm / vals.length * 100);
  const tresDose = insulins.filter(e => e.name === "Тресіба").reduce((s, e) => s + (e.dose || 0), 0);
  const actrDose = insulins.filter(e => e.name === "Актрапід").reduce((s, e) => s + (e.dose || 0), 0);
  const hypoEvents = events.filter(e => e.type === "glucose" && parseFloat(e.value) < 3.9);
  const hypoLines = hypoEvents.map(e => `  ↳ Гіпо ${e.value} о ${e.time}`).join("\n");
  return (
`📋 Підсумок дня · ${today} · ${childName || "Марко"}

🩸 ЦК: серед. ${avg} · мін ${min} · макс ${max}
${hypo > 0 ? "🔴" : "🟢"} Гіпо: ${hypo}  🟢 Норма: ${norm} (${normPct}%)  🟡 Вище: ${high}
${hypoLines ? hypoLines + "\n" : ""}
💉 Тресіба ${tresDose || "—"} · Актрапід ${actrDose || "—"} од
🍽 Прийомів їжі: ${meals.length}
—
Надіслано з додатку · ${new Date().toLocaleTimeString("uk-UA", { hour: "2-digit", minute: "2-digit" })}`
  );
}


function AddMealModal({ onClose, onSave, caregiver = "Опікун" }) {
  const [mealType, setMealType] = useState("breakfast");
  const [glucoseBefore, setGlucoseBefore] = useState("");
  const [buMode, setBuMode] = useState("manual");
  const [buManual, setBuManual] = useState("");
  const [foodItems, setFoodItems] = useState([{ name: "", amount: "", unit: "г", carbs: "" }]);
  const [insulins, setInsulins] = useState({ tresiba: "", actrapid: "" });
  const [injectSite, setInjectSite] = useState("arm_r");
  const [contextTags, setContextTags] = useState([]);
  const [msgPreview, setMsgPreview] = useState(false);
  const [sheetsPreview, setSheetsPreview] = useState(false);
  const [copied, setCopied] = useState(false);
  const [time, setTime] = useState(() => {
    const now = new Date();
    return `${String(now.getHours()).padStart(2,"0")}:${String(now.getMinutes()).padStart(2,"0")}`;
  });

  const [foodMode, setFoodMode] = useState("freetext");
  const [freeText, setFreeText] = useState("");
  const UNITS = ["г", "мл", "шт", "порція"];
  const CONTEXT_OPTS = ["Хвороба","Температура","Стрес","Поганий сон","Свято","Активність","Корекція"];

  const calcBU = () => foodItems.reduce((total, item) => {
    const c = parseFloat(item.carbs), a = parseFloat(item.amount);
    return (!c || !a || isNaN(c) || isNaN(a)) ? total : total + (c/100*a)/12;
  }, 0);
  const totalBU = buMode === "calc" ? calcBU() : parseFloat(buManual) || 0;

  const addFoodItem = () => setFoodItems(p => [...p, { name:"", amount:"", unit:"г", carbs:"" }]);
  const updateItem = (i, field, val) => setFoodItems(prev => {
    const u = [...prev]; u[i] = { ...u[i], [field]: val };
    if (field === "name") {
      const found = FOOD_DB.find(f => f.name.toLowerCase().includes(val.toLowerCase()) && val.length > 2);
      if (found) { u[i].carbs = String(found.carbs); u[i].unit = found.unit; }
    }
    return u;
  });
  const removeItem = (i) => setFoodItems(p => p.filter((_,idx) => idx !== i));
  const toggleTag = (t) => setContextTags(p => p.includes(t) ? p.filter(x=>x!==t) : [...p,t]);

  const effectiveFoodItems = foodMode === "freetext"
    ? (freeText.trim() ? [{ name: freeText.trim(), amount: "", unit: "" }] : [])
    : foodItems;
  const msgData = { mealType, glucoseBefore, insulins, foodItems: effectiveFoodItems, totalBU, time, caregiver, contextTags };
  const message = buildMealMessage(msgData);
  const sheetsRow = buildSheetsRow(msgData);

  const handleCopy = () => {
    navigator.clipboard.writeText(message).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); });
  };
  const handleSave = () => {
    const foods = foodMode === "freetext"
      ? freeText.trim()
      : foodItems.filter(f => f.name).map(f => f.name).join(", ");
    const itemsToSave = foodMode === "freetext"
      ? [{ name: freeText.trim(), amount: "", unit: "", carbs: "" }]
      : foodItems;
    if (foods || glucoseBefore) onSave({ mealType, foods, bu: totalBU, glucoseBefore: parseFloat(glucoseBefore), time, foodItems: itemsToSave, insulins, contextTags });
    onClose();
  };

  const ckColor = glucoseBefore ? glucoseColor(parseFloat(glucoseBefore)) : null;
  const isHypo = glucoseBefore !== "" && parseFloat(glucoseBefore) < 3.9;
  const isHigh = glucoseBefore !== "" && parseFloat(glucoseBefore) > 13;

  return (
    <Modal title="Новий прийом їжі" onClose={onClose}>
      <div style={{ display:"flex", flexDirection:"column", gap:16 }}>

        {/* Meal type */}
        <div>
          <label style={{ fontSize:11, fontWeight:700, color:"#94a3b8", letterSpacing:".06em", display:"block", marginBottom:10 }}>ТИП ПРИЙОМУ ЇЖІ</label>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:8 }}>
            {Object.entries(MEAL_TYPES).map(([key, mt]) => (
              <button key={key} onClick={() => setMealType(key)} style={{
                padding:"10px 6px", borderRadius:10,
                border:`1.5px solid ${mealType===key?"#d97706":"#e2e8f0"}`,
                background:mealType===key?"#fffbeb":"#fff", cursor:"pointer", textAlign:"center",
              }}>
                <div style={{ fontSize:18 }}>{mt.emoji}</div>
                <div style={{ fontSize:10, fontWeight:700, color:mealType===key?"#d97706":"#374151", marginTop:3 }}>{mt.label}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Time + glucose */}
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
          <div>
            <label style={{ fontSize:12, fontWeight:600, color:"#64748b", display:"block", marginBottom:6 }}>Час</label>
            <input type="time" value={time} onChange={e=>setTime(e.target.value)}
              style={{ width:"100%", padding:"12px 14px", border:"1.5px solid #e2e8f0", borderRadius:12, fontSize:14, fontWeight:600, outline:"none", boxSizing:"border-box" }} />
          </div>
          <div>
            <label style={{ fontSize:12, fontWeight:600, color:"#64748b", display:"block", marginBottom:6 }}>ЦК до їжі</label>
            <div style={{ position:"relative" }}>
              <input type="number" step="0.1" value={glucoseBefore} onChange={e=>setGlucoseBefore(e.target.value)} placeholder="ммоль/л"
                style={{ width:"100%", padding:"12px 14px", border:`2px solid ${ckColor?ckColor.text+"60":"#e2e8f0"}`, borderRadius:12, fontSize:15, fontWeight:700, color:ckColor?.text||"#0f172a", outline:"none", background:ckColor?.bg||"#fff", boxSizing:"border-box" }} />
              {glucoseBefore && <div style={{ position:"absolute", right:8, top:"50%", transform:"translateY(-50%)", fontSize:16 }}>{glucoseZoneEmoji(glucoseBefore)}</div>}
            </div>
            {isHypo && <div style={{ fontSize:11, color:"#dc2626", fontWeight:700, marginTop:4 }}>⚠️ Гіпоглікемія! Перевір стан</div>}
            {isHigh && <div style={{ fontSize:11, color:"#d97706", fontWeight:700, marginTop:4 }}>⬆️ Дуже високий — корекція?</div>}
          </div>
        </div>

        {/* Insulin - тільки Актрапід при їжі */}
        <div style={{ background:"#f5f3ff", borderRadius:12, padding:"14px" }}>
          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:12 }}>
            <div style={{ fontSize:11, fontWeight:700, color:"#7c3aed", letterSpacing:".06em" }}>💉 АКТРАПІД ДО ЇЖІ</div>
            <div style={{ fontSize:10, color:"#94a3b8" }}>Тресіба — окремо, зранку</div>
          </div>
          {/* Доза + місце */}
          <div style={{ display:"flex", alignItems:"flex-start", gap:12, marginBottom:12 }}>
            <div>
              <div style={{ fontSize:10, fontWeight:700, color:"#94a3b8", marginBottom:5 }}>ДОЗА, ОД</div>
              <input type="number" step="0.5" value={insulins.actrapid} onChange={e=>setInsulins(p=>({...p,actrapid:e.target.value}))} placeholder="—"
                style={{ width:90, padding:"10px 12px", border:"2px solid #ddd6fe", borderRadius:10, fontSize:22, fontWeight:800, color:"#7c3aed", outline:"none", background:"#fff", boxSizing:"border-box", textAlign:"center" }} />
            </div>
            <div style={{ flex:1 }}>
              <div style={{ fontSize:10, fontWeight:700, color:"#94a3b8", marginBottom:5 }}>МІСЦЕ ІН'ЄКЦІЇ</div>
              <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
                {INJECTION_SITES.filter(s=>s.freq==="часто").map(s => (
                  <button key={s.id} onClick={()=>setInjectSite(s.id)} style={{
                    padding:"5px 11px", borderRadius:8, border:`1.5px solid ${injectSite===s.id?"#7c3aed":"#e2e8f0"}`,
                    background:injectSite===s.id?"#f5f3ff":"#fff",
                    color:injectSite===s.id?"#7c3aed":"#94a3b8",
                    fontSize:11, fontWeight:600, cursor:"pointer",
                  }}>{s.emoji} {s.label}</button>
                ))}
              </div>
            </div>
          </div>
          {/* Хвилин до їжі + ЦК на момент уколу */}
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }}>
          {/* Час уколу і початку їжі */}
          <div style={{ background:"#fff", borderRadius:10, padding:"12px" }}>
            <div style={{ fontSize:10, fontWeight:700, color:"#94a3b8", marginBottom:10 }}>⏱ ЧАС УКОЛУ ТА ПОЧАТКУ ЇЖІ</div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8, marginBottom:8 }}>
              {/* Час уколу */}
              <div>
                <div style={{ fontSize:10, color:"#7c3aed", fontWeight:700, marginBottom:4 }}>💉 Укол о</div>
                <div style={{ display:"flex", gap:6, alignItems:"center" }}>
                  <input type="time" value={insulins.injectionTime || ""} onChange={e=>setInsulins(p=>({...p, injectionTime:e.target.value}))}
                    style={{ flex:1, padding:"7px 8px", border:`1.5px solid ${insulins.injectionTime?"#ddd6fe":"#e2e8f0"}`, borderRadius:8, fontSize:13, fontWeight:700, outline:"none", background: insulins.injectionTime?"#f5f3ff":"#fff", color:"#7c3aed" }} />
                  <button onClick={()=>{ const n=new Date(); setInsulins(p=>({...p, injectionTime:`${String(n.getHours()).padStart(2,"0")}:${String(n.getMinutes()).padStart(2,"0")}`})); }}
                    style={{ padding:"7px 10px", borderRadius:8, border:"none", background:"#7c3aed", color:"#fff", fontSize:11, fontWeight:700, cursor:"pointer", whiteSpace:"nowrap" }}>
                    Зараз
                  </button>
                </div>
              </div>
              {/* Час їжі */}
              <div>
                <div style={{ fontSize:10, color:"#d97706", fontWeight:700, marginBottom:4 }}>🍽 Їжа о</div>
                <div style={{ display:"flex", gap:6, alignItems:"center" }}>
                  <input type="time" value={time} onChange={e=>setTime(e.target.value)}
                    style={{ flex:1, padding:"7px 8px", border:`1.5px solid #fcd34d`, borderRadius:8, fontSize:13, fontWeight:700, outline:"none", background:"#fffbeb", color:"#d97706" }} />
                  <button onClick={()=>{ const n=new Date(); setTime(`${String(n.getHours()).padStart(2,"0")}:${String(n.getMinutes()).padStart(2,"0")}`); }}
                    style={{ padding:"7px 10px", borderRadius:8, border:"none", background:"#d97706", color:"#fff", fontSize:11, fontWeight:700, cursor:"pointer", whiteSpace:"nowrap" }}>
                    Зараз
                  </button>
                </div>
              </div>
            </div>

            {/* Авто-розрахунок різниці */}
            {(() => {
              if (!insulins.injectionTime || !time) return (
                <div style={{ padding:"8px 12px", background:"#f8fafc", borderRadius:8, fontSize:11, color:"#94a3b8", textAlign:"center" }}>
                  Натисни «Зараз» при уколі, потім «Зараз» при початку їжі
                </div>
              );
              const [ih,im] = insulins.injectionTime.split(":").map(Number);
              const [mh,mm] = time.split(":").map(Number);
              const diff = (mh*60+mm) - (ih*60+im);
              if (diff > 0 && diff <= 120) return (
                <div style={{ padding:"8px 12px", background:"#f5f3ff", borderRadius:8, fontSize:12, color:"#7c3aed", fontWeight:700, textAlign:"center" }}>
                  ✓ Між уколом і їжею: <strong>{diff} хв</strong>
                </div>
              );
              if (diff === 0) return (
                <div style={{ padding:"8px 12px", background:"#fffbeb", borderRadius:8, fontSize:12, color:"#d97706", fontWeight:600, textAlign:"center" }}>
                  ⚠️ Укол і їжа одночасно
                </div>
              );
              return (
                <div style={{ padding:"8px 12px", background:"#f8fafc", borderRadius:8, fontSize:11, color:"#94a3b8", textAlign:"center" }}>
                  Натисни «Зараз» при уколі, потім «Зараз» при початку їжі
                </div>
              );
            })()}

            {/* Ручний ввід як запасний варіант */}
            <div style={{ marginTop:8, display:"flex", alignItems:"center", gap:8 }}>
              <div style={{ fontSize:10, color:"#94a3b8", whiteSpace:"nowrap" }}>Або вписати вручну (хв):</div>
              <input type="number" min="0" max="60" value={insulins.minutesBefore || ""} onChange={e=>setInsulins(p=>({...p, minutesBefore:e.target.value ? parseInt(e.target.value) : null, injectionTime:""}))} placeholder="0–60"
                style={{ width:70, padding:"5px 8px", border:"1.5px solid #e2e8f0", borderRadius:8, fontSize:13, fontWeight:700, outline:"none", boxSizing:"border-box", textAlign:"center" }} />
            </div>
          </div>
          {/* ЦК на момент уколу */}
          <div style={{ background:"#fff", borderRadius:10, padding:"10px 12px" }}>
            <div style={{ fontSize:10, fontWeight:700, color:"#94a3b8", marginBottom:5 }}>🩸 ЦК НА МОМЕНТ УКОЛУ</div>
            <input type="number" step="0.1" value={insulins.glucoseAtInjection || ""} onChange={e=>setInsulins(p=>({...p,glucoseAtInjection:e.target.value}))} placeholder="ммоль/л"
              style={{ width:"100%", padding:"8px 10px", border:`1.5px solid ${insulins.glucoseAtInjection ? glucoseColor(parseFloat(insulins.glucoseAtInjection)).text+"60" : "#e2e8f0"}`, borderRadius:8, fontSize:16, fontWeight:700, outline:"none", background: insulins.glucoseAtInjection ? glucoseColor(parseFloat(insulins.glucoseAtInjection)).bg : "#fff", boxSizing:"border-box", color: insulins.glucoseAtInjection ? glucoseColor(parseFloat(insulins.glucoseAtInjection)).text : "#0f172a" }} />
            {insulins.glucoseAtInjection && <div style={{ fontSize:11, color: glucoseColor(parseFloat(insulins.glucoseAtInjection)).text, marginTop:4, fontWeight:700 }}>{glucoseLabel(parseFloat(insulins.glucoseAtInjection))}</div>}
          </div>
        </div>{/* closes grid */}
        </div>{/* closes insulin block */}

        {/* Food input mode toggle */}
        <div>
          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:10 }}>
            <label style={{ fontSize:11, fontWeight:700, color:"#94a3b8", letterSpacing:".06em" }}>ПРОДУКТИ / СТРАВИ</label>
            <div style={{ display:"flex", background:"#f1f5f9", borderRadius:8, padding:2, gap:2 }}>
              {[["structured","📋 Таблиця"],["freetext","✏️ Текстом"]].map(([m,l]) => (
                <button key={m} onClick={()=>setFoodMode(m)} style={{
                  padding:"4px 10px", borderRadius:6, border:"none", cursor:"pointer", fontSize:11, fontWeight:700,
                  background: foodMode===m ? "#fff" : "transparent",
                  color: foodMode===m ? "#d97706" : "#94a3b8",
                  boxShadow: foodMode===m ? "0 1px 3px rgba(0,0,0,.1)" : "none",
                  transition:"all .15s",
                }}>{l}</button>
              ))}
            </div>
          </div>

          {foodMode === "structured" ? (
            <>
              {foodItems.map((item, i) => (
                <div key={i} style={{ marginBottom:10, background:"#f8fafc", borderRadius:12, padding:"12px" }}>
                  <div style={{ display:"flex", gap:8, marginBottom:8 }}>
                    <input value={item.name} onChange={e=>updateItem(i,"name",e.target.value)} placeholder="Назва продукту..."
                      style={{ flex:1, padding:"10px 12px", border:"1.5px solid #e2e8f0", borderRadius:10, fontSize:13, outline:"none", background:"#fff" }} />
                    {foodItems.length>1 && (
                      <button onClick={()=>removeItem(i)} style={{ width:34,height:38,background:"#fee2e2",border:"none",borderRadius:8,cursor:"pointer",color:"#dc2626",fontSize:16 }}>×</button>
                    )}
                  </div>
                  <div style={{ display:"grid", gridTemplateColumns:"2fr 1.5fr" + (buMode==="calc"?" 2fr":""), gap:8 }}>
                    <div>
                      <div style={{ fontSize:10,color:"#94a3b8",marginBottom:4,fontWeight:600 }}>КІЛЬКІСТЬ</div>
                      <input type="number" value={item.amount} onChange={e=>updateItem(i,"amount",e.target.value)} placeholder="0"
                        style={{ width:"100%",padding:"8px 10px",border:"1.5px solid #e2e8f0",borderRadius:8,fontSize:14,fontWeight:700,outline:"none",boxSizing:"border-box",background:"#fff" }} />
                    </div>
                    <div>
                      <div style={{ fontSize:10,color:"#94a3b8",marginBottom:4,fontWeight:600 }}>ОД.</div>
                      <select value={item.unit} onChange={e=>updateItem(i,"unit",e.target.value)}
                        style={{ width:"100%",padding:"8px 6px",border:"1.5px solid #e2e8f0",borderRadius:8,fontSize:13,fontWeight:600,outline:"none",background:"#fff" }}>
                        {UNITS.map(u=><option key={u}>{u}</option>)}
                      </select>
                    </div>
                    {buMode==="calc" && (
                      <div>
                        <div style={{ fontSize:10,color:"#94a3b8",marginBottom:4,fontWeight:600 }}>ВУГЛ./100</div>
                        <input type="number" value={item.carbs} onChange={e=>updateItem(i,"carbs",e.target.value)} placeholder="г"
                          style={{ width:"100%",padding:"8px 10px",border:"1.5px solid #e2e8f0",borderRadius:8,fontSize:14,fontWeight:700,outline:"none",boxSizing:"border-box",background:"#fff" }} />
                      </div>
                    )}
                  </div>
                </div>
              ))}
              <button onClick={addFoodItem} style={{ width:"100%",padding:"10px",border:"1.5px dashed #d97706",borderRadius:10,background:"transparent",color:"#d97706",fontSize:13,fontWeight:600,cursor:"pointer" }}>
                + Додати продукт
              </button>
            </>
          ) : (
            <div>
              <textarea
                value={freeText}
                onChange={e => setFreeText(e.target.value)}
                placeholder={"гречка, 2 яйця, 1 млинець без джему\nабо:\nкаша вівсяна, заморожена смородина, пластівці, стакан молока"}
                style={{
                  width:"100%", padding:"14px", border:"1.5px solid #e2e8f0", borderRadius:12,
                  fontSize:14, lineHeight:1.7, outline:"none", resize:"vertical",
                  minHeight:100, boxSizing:"border-box", fontFamily:"inherit",
                  color:"#0f172a", background:"#fff",
                }}
              />
              <div style={{ fontSize:11, color:"#94a3b8", marginTop:6 }}>
                💡 Пиши як звично — система запише як є
              </div>
            </div>
          )}
        </div>

        {/* BU */}
        <div style={{ background:"#fffbeb", borderRadius:12, padding:"14px" }}>
          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:12 }}>
            <label style={{ fontSize:13,fontWeight:700,color:"#92400e" }}>🧮 Хлібні одиниці (ХО)</label>
            <div style={{ display:"flex",gap:6 }}>
              {["manual","calc"].map(m=>(
                <button key={m} onClick={()=>setBuMode(m)} style={{ padding:"5px 12px",borderRadius:8,border:"none",background:buMode===m?"#d97706":"#fde68a",color:buMode===m?"#fff":"#92400e",fontSize:11,fontWeight:700,cursor:"pointer" }}>
                  {m==="manual"?"Вручну":"Розрахунок"}
                </button>
              ))}
            </div>
          </div>
          {buMode==="manual"
            ? <input type="number" step="0.5" value={buManual} onChange={e=>setBuManual(e.target.value)} placeholder="0.0"
                style={{ width:"100%",padding:"12px 14px",border:"1.5px solid #fcd34d",borderRadius:10,fontSize:22,fontWeight:800,color:"#92400e",outline:"none",background:"#fff",boxSizing:"border-box",textAlign:"center" }} />
            : <div style={{ textAlign:"center" }}>
                <div style={{ fontSize:32,fontWeight:800,color:"#d97706" }}>{totalBU.toFixed(1)}</div>
                <div style={{ fontSize:12,color:"#92400e" }}>розраховано з продуктів</div>
              </div>
          }
        </div>

        {/* Context */}
        <div>
          <label style={{ fontSize:11,fontWeight:700,color:"#94a3b8",letterSpacing:".06em",display:"block",marginBottom:8 }}>КОНТЕКСТ</label>
          <div style={{ display:"flex",flexWrap:"wrap",gap:7 }}>
            {CONTEXT_OPTS.map(t=>(
              <button key={t} onClick={()=>toggleTag(t)} style={{
                padding:"5px 11px",borderRadius:8,fontSize:12,fontWeight:600,cursor:"pointer",
                border:`1.5px solid ${contextTags.includes(t)?"#1e6fbf":"#e2e8f0"}`,
                background:contextTags.includes(t)?"#eff6ff":"#fff",
                color:contextTags.includes(t)?"#1e6fbf":"#64748b",
              }}>{t}</button>
            ))}
          </div>
        </div>

        {/* Telegram message */}
        <div style={{ border:`1.5px solid ${isHypo?"#fecaca":isHigh?"#fcd34d":"#e2e8f0"}`, borderRadius:12, overflow:"hidden" }}>
          <button onClick={()=>setMsgPreview(!msgPreview)} style={{
            width:"100%", padding:"13px 16px",
            background:isHypo?"#fef2f2":isHigh?"#fffbeb":msgPreview?"#eff6ff":"#f8fafc",
            border:"none", cursor:"pointer", display:"flex", alignItems:"center", gap:10, textAlign:"left",
          }}>
            <span style={{ fontSize:20 }}>{isHypo?"🚨":isHigh?"⬆️":<Icon name="paperPlane" size={20} color="#1e6fbf"/>}</span>
            <div style={{ flex:1 }}>
              <div style={{ fontSize:13, fontWeight:700, color: isHypo?"#dc2626":isHigh?"#d97706":"#0f172a" }}>
                {isHypo?"ГІПО — надіслати мамі негайно!":isHigh?"Високий ЦК — повідомити маму":"Повідомлення мамі"}
              </div>
              <div style={{ fontSize:11, color:"#94a3b8" }}>Готове до відправки в Telegram</div>
            </div>
            <span style={{ fontSize:16,color:"#94a3b8" }}>{msgPreview?"▲":"▼"}</span>
          </button>
          {msgPreview && (
            <div style={{ padding:"12px 16px 16px", background:"#fff" }}>
              <div style={{
                background:"#f1f5f9", borderRadius:10, padding:"12px 14px",
                fontSize:12, color:"#374151", lineHeight:1.9, whiteSpace:"pre-wrap",
                fontFamily:"monospace", marginBottom:12,
                border:isHypo?"2px solid #fecaca":isHigh?"2px solid #fcd34d":"none",
              }}>
                {message}
              </div>
              <div style={{ display:"flex",gap:8 }}>
                <button
                  onClick={() => {
                    const text = encodeURIComponent(message);
                    window.open(`https://t.me/o_obukhovskaya?text=${text}`, "_blank");
                  }}
                  style={{
                    width:"100%", padding:"12px 16px", borderRadius:10, border:"none",
                    background: isHypo?"#dc2626":isHigh?"#d97706":"#1e6fbf",
                    color:"#fff", fontSize:13, fontWeight:700, cursor:"pointer",
                    display:"flex", alignItems:"center", justifyContent:"center", gap:8,
                  }}>
                  <Icon name="paperPlane" size={16} color="#fff" />
                  {isHypo?"Надіслати мамі НЕГАЙНО":"Надіслати мамі → @o_obukhovskaya"}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Google Sheets preview */}
        <div style={{ border:"1.5px solid #bbf7d0", borderRadius:12, overflow:"hidden" }}>
          <button onClick={()=>setSheetsPreview(!sheetsPreview)} style={{
            width:"100%",padding:"13px 16px",background:sheetsPreview?"#f0fdf4":"#f8fafc",
            border:"none",cursor:"pointer",display:"flex",alignItems:"center",gap:10,textAlign:"left",
          }}>
            <span style={{ fontSize:20 }}>📊</span>
            <div style={{ flex:1 }}>
              <div style={{ fontSize:13,fontWeight:700,color:"#0f172a" }}>Google Sheets</div>
              <div style={{ fontSize:11,color:"#94a3b8" }}>Перегляд рядка що буде записано</div>
            </div>
            <span style={{ fontSize:16,color:"#94a3b8" }}>{sheetsPreview?"▲":"▼"}</span>
          </button>
          {sheetsPreview && (
            <div style={{ padding:"12px 16px 16px",background:"#fff" }}>
              <div style={{ display:"flex",flexDirection:"column",gap:5 }}>
                {Object.entries(sheetsRow).filter(([,v])=>v!=="").map(([key,val])=>(
                  <div key={key} style={{ display:"flex",gap:8,fontSize:12 }}>
                    <span style={{ color:"#94a3b8",fontWeight:600,minWidth:110,flexShrink:0 }}>{key}</span>
                    <span style={{ color:"#0f172a",fontWeight:500 }}>{String(val)}</span>
                  </div>
                ))}
              </div>
              <div style={{ marginTop:10,padding:"8px 10px",background:"#f0fdf4",borderRadius:8,fontSize:11,color:"#16a34a",fontWeight:600 }}>
                ✓ Після підключення Supabase → автоматично в таблицю
              </div>
            </div>
          )}
        </div>

        <button onClick={handleSave} style={{ padding:"15px",background:"#d97706",color:"#fff",border:"none",borderRadius:12,fontSize:15,fontWeight:700,cursor:"pointer",boxShadow:"0 4px 12px rgba(217,119,6,.3)" }}>
          Зберегти
        </button>
      </div>
    </Modal>
  );
}


// ─── MODAL: ADD JOURNAL EVENT ─────────────────────────────────────────────────
function AddJournalEventModal({ onClose, onSave }) {
  const [eventType, setEventType] = useState("activity");
  const [time, setTime] = useState(() => {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  });
  // Activity
  const [activityType, setActivityType] = useState("");
  const [duration, setDuration] = useState("");
  const [intensity, setIntensity] = useState("medium");
  // State
  const [childState, setChildState] = useState("good");
  const [stateNote, setStateNote] = useState("");
  // Context tags
  const [tags, setTags] = useState([]);
  // Note
  const [noteText, setNoteText] = useState("");

  const ACTIVITIES = ["Прогулянка", "Біг", "Велосипед", "Плавання", "Ігри на вулиці", "Танці", "Гімнастика", "Інше"];
  const CONTEXT_TAGS = [
    { id: "illness", label: "🤒 Хвороба" },
    { id: "fever", label: "🌡 Температура" },
    { id: "stress", label: "😰 Стрес" },
    { id: "bad_sleep", label: "😴 Поганий сон" },
    { id: "skipped_meal", label: "🚫 Пропуск їжі" },
    { id: "injection_issue", label: "💉 Проблема з ін'єкцією" },
    { id: "unusual_high", label: "⬆️ Незрозумілий підйом" },
  ];

  const toggleTag = (id) => setTags(prev => prev.includes(id) ? prev.filter(t => t !== id) : [...prev, id]);

  const typeConfig = {
    activity: { label: "Активність", icon: "🏃", color: "#059669" },
    state:    { label: "Стан дитини", icon: "💙", color: "#1e6fbf" },
    note:     { label: "Нотатка", icon: "📝", color: "#64748b" },
  };

  const handleSave = () => {
    const base = { time, tags };
    if (eventType === "activity") onSave({ type: "activity", activityType, duration, intensity, ...base });
    if (eventType === "state") onSave({ type: "state", childState, stateNote, ...base });
    if (eventType === "note") onSave({ type: "note", noteText, ...base });
    onClose();
  };

  return (
    <Modal title="Додати в журнал" onClose={onClose}>
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

        {/* Event type selector */}
        <div style={{ display: "flex", gap: 8 }}>
          {Object.entries(typeConfig).map(([key, cfg]) => (
            <button key={key} onClick={() => setEventType(key)} style={{
              flex: 1, padding: "12px 8px", borderRadius: 12,
              border: `2px solid ${eventType === key ? cfg.color : "#e2e8f0"}`,
              background: eventType === key ? cfg.color + "12" : "#fff",
              cursor: "pointer", textAlign: "center",
            }}>
              <div style={{ fontSize: 20 }}>{cfg.icon}</div>
              <div style={{ fontSize: 11, fontWeight: 700, color: eventType === key ? cfg.color : "#64748b", marginTop: 4 }}>{cfg.label}</div>
            </button>
          ))}
        </div>

        {/* Time */}
        <div>
          <label style={{ fontSize: 12, fontWeight: 600, color: "#64748b", display: "block", marginBottom: 6 }}>Час</label>
          <input type="time" value={time} onChange={e => setTime(e.target.value)}
            style={{ padding: "12px 14px", border: "1.5px solid #e2e8f0", borderRadius: 12, fontSize: 14, fontWeight: 600, outline: "none" }} />
        </div>

        {/* ACTIVITY fields */}
        {eventType === "activity" && (
          <>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: "#64748b", display: "block", marginBottom: 8 }}>Тип активності</label>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {ACTIVITIES.map(a => (
                  <button key={a} onClick={() => setActivityType(a)} style={{
                    padding: "7px 14px", borderRadius: 8,
                    border: `1.5px solid ${activityType === a ? "#059669" : "#e2e8f0"}`,
                    background: activityType === a ? "#f0fdf4" : "#fff",
                    color: activityType === a ? "#059669" : "#64748b",
                    fontSize: 13, fontWeight: 600, cursor: "pointer",
                  }}>{a}</button>
                ))}
              </div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: "#64748b", display: "block", marginBottom: 6 }}>Тривалість (хв)</label>
                <input type="number" value={duration} onChange={e => setDuration(e.target.value)} placeholder="30"
                  style={{ width: "100%", padding: "12px 14px", border: "1.5px solid #e2e8f0", borderRadius: 12, fontSize: 16, fontWeight: 700, outline: "none", boxSizing: "border-box" }} />
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: "#64748b", display: "block", marginBottom: 6 }}>Інтенсивність</label>
                <div style={{ display: "flex", gap: 6 }}>
                  {[["low","🟡","Низька"],["medium","🟠","Середня"],["high","🔴","Висока"]].map(([val, emoji, lbl]) => (
                    <button key={val} onClick={() => setIntensity(val)} style={{
                      flex: 1, padding: "8px 4px", borderRadius: 8, border: `1.5px solid ${intensity === val ? "#059669" : "#e2e8f0"}`,
                      background: intensity === val ? "#f0fdf4" : "#fff", cursor: "pointer", fontSize: 11, fontWeight: 700,
                      color: intensity === val ? "#059669" : "#64748b",
                    }}>{emoji}<br/>{lbl}</button>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}

        {/* STATE fields */}
        {eventType === "state" && (
          <>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: "#64748b", display: "block", marginBottom: 8 }}>Загальний стан</label>
              <div style={{ display: "flex", gap: 8 }}>
                {[["good","😊","Добре","#16a34a"],["ok","😐","Нормально","#d97706"],["bad","😟","Погано","#dc2626"]].map(([val,emoji,lbl,clr]) => (
                  <button key={val} onClick={() => setChildState(val)} style={{
                    flex: 1, padding: "14px 8px", borderRadius: 12, border: `2px solid ${childState === val ? clr : "#e2e8f0"}`,
                    background: childState === val ? clr + "12" : "#fff", cursor: "pointer", textAlign: "center",
                  }}>
                    <div style={{ fontSize: 26 }}>{emoji}</div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: childState === val ? clr : "#64748b", marginTop: 4 }}>{lbl}</div>
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: "#64748b", display: "block", marginBottom: 6 }}>Деталі (необов'язково)</label>
              <textarea value={stateNote} onChange={e => setStateNote(e.target.value)} placeholder="Що турбує, скарги, особливості..."
                style={{ width: "100%", padding: "12px 14px", border: "1.5px solid #e2e8f0", borderRadius: 12, fontSize: 14, outline: "none", resize: "vertical", minHeight: 80, boxSizing: "border-box", fontFamily: "inherit" }} />
            </div>
          </>
        )}

        {/* NOTE field */}
        {eventType === "note" && (
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: "#64748b", display: "block", marginBottom: 6 }}>Нотатка</label>
            <textarea value={noteText} onChange={e => setNoteText(e.target.value)} placeholder="Вільний текст — спостереження, підозри, важливий контекст..."
              style={{ width: "100%", padding: "12px 14px", border: "1.5px solid #e2e8f0", borderRadius: 12, fontSize: 14, outline: "none", resize: "vertical", minHeight: 100, boxSizing: "border-box", fontFamily: "inherit" }} />
          </div>
        )}

        {/* Context tags — для будь-якого типу */}
        <div>
          <label style={{ fontSize: 11, fontWeight: 700, color: "#94a3b8", letterSpacing: ".06em", display: "block", marginBottom: 8 }}>КОНТЕКСТ (необов'язково)</label>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {CONTEXT_TAGS.map(tag => (
              <button key={tag.id} onClick={() => toggleTag(tag.id)} style={{
                padding: "6px 12px", borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: "pointer",
                border: `1.5px solid ${tags.includes(tag.id) ? "#1e6fbf" : "#e2e8f0"}`,
                background: tags.includes(tag.id) ? "#eff6ff" : "#fff",
                color: tags.includes(tag.id) ? "#1e6fbf" : "#64748b",
              }}>{tag.label}</button>
            ))}
          </div>
        </div>

        <button onClick={handleSave} style={{
          padding: "15px", background: typeConfig[eventType].color,
          color: "#fff", border: "none", borderRadius: 12, fontSize: 15, fontWeight: 700, cursor: "pointer",
          boxShadow: `0 4px 12px ${typeConfig[eventType].color}40`,
        }}>
          Зберегти
        </button>
      </div>
    </Modal>
  );
}


function CGMScanModal({ onClose }) {
  const [low, setLow] = useState("0");
  const [inRange, setInRange] = useState("0");
  const [high, setHigh] = useState("0");
  const [avg, setAvg] = useState("");
  const [hba1c, setHba1c] = useState("");
  const [cv, setCv] = useState("");
  const [source, setSource] = useState("");
  const [file, setFile] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzed, setAnalyzed] = useState(false);

  const simulateOCR = () => {
    setAnalyzing(true);
    setTimeout(() => {
      setLow("4"); setInRange("71"); setHigh("25");
      setAvg("8.2"); setHba1c("6.9"); setCv("32");
      setSource("Dexcom G6");
      setAnalyzing(false);
      setAnalyzed(true);
    }, 1800);
  };

  return (
    <Modal title="CGM Scan Assistant" onClose={onClose}>
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {/* Upload zone */}
        <div>
          <label style={{ fontSize: 12, fontWeight: 600, color: "#64748b", display: "block", marginBottom: 8 }}>
            Скріншот CGM (24h) *
          </label>
          <div
            onClick={() => !file && simulateOCR()}
            style={{
              border: `2px dashed ${file ? "#1e6fbf" : "#e2e8f0"}`,
              borderRadius: 12, padding: "28px", textAlign: "center",
              background: file ? "#eff6ff" : "#fafafa", cursor: "pointer",
              transition: "all .2s",
            }}>
            {analyzing ? (
              <div>
                <div style={{ fontSize: 24, marginBottom: 8 }}>🔍</div>
                <div style={{ fontSize: 13, color: "#1e6fbf", fontWeight: 600 }}>AI аналізує скріншот...</div>
                <div style={{ width: "60%", height: 4, background: "#e2e8f0", borderRadius: 2, margin: "12px auto 0" }}>
                  <div style={{ height: "100%", background: "#1e6fbf", borderRadius: 2, animation: "progress 1.8s linear forwards", width: "100%" }} />
                </div>
              </div>
            ) : analyzed ? (
              <div>
                <div style={{ fontSize: 24, marginBottom: 4 }}>✅</div>
                <div style={{ fontSize: 13, color: "#16a34a", fontWeight: 600 }}>Дані розпізнано успішно</div>
                <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 2 }}>Перевірте та підтвердьте значення нижче</div>
              </div>
            ) : (
              <div>
                <Icon name="upload" size={28} color="#94a3b8" />
                <div style={{ fontSize: 13, color: "#94a3b8", marginTop: 8 }}>Натисніть щоб завантажити</div>
                <div style={{ fontSize: 11, color: "#cbd5e1", marginTop: 2 }}>AI автоматично розпізнає показники</div>
              </div>
            )}
          </div>
        </div>

        {/* Values grid */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
          {[
            { label: "Low %", value: low, set: setLow, color: "#dc2626" },
            { label: "In Range %", value: inRange, set: setInRange, color: "#16a34a" },
            { label: "High %", value: high, set: setHigh, color: "#d97706" },
          ].map(f => (
            <div key={f.label}>
              <label style={{ fontSize: 11, fontWeight: 600, color: f.color, display: "block", marginBottom: 5 }}>{f.label}</label>
              <input type="number" value={f.value} onChange={e => f.set(e.target.value)}
                style={{ width: "100%", padding: "10px 10px", border: `1.5px solid ${analyzed ? f.color + "40" : "#e2e8f0"}`, borderRadius: 10, fontSize: 16, fontWeight: 700, color: f.color, outline: "none", background: analyzed ? f.color + "08" : "#fff", boxSizing: "border-box", transition: "all .3s" }} />
            </div>
          ))}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
          {[
            { label: "Average", value: avg, set: setAvg, placeholder: "мг/дл" },
            { label: "Est. HbA1c", value: hba1c, set: setHba1c, placeholder: "%" },
            { label: "CV", value: cv, set: setCv, placeholder: "%" },
          ].map(f => (
            <div key={f.label}>
              <label style={{ fontSize: 11, fontWeight: 600, color: "#64748b", display: "block", marginBottom: 5 }}>{f.label}</label>
              <input type="number" value={f.value} onChange={e => f.set(e.target.value)} placeholder={f.placeholder}
                style={{ width: "100%", padding: "10px 10px", border: "1.5px solid #e2e8f0", borderRadius: 10, fontSize: 15, fontWeight: 700, color: "#0f172a", outline: "none", boxSizing: "border-box" }} />
            </div>
          ))}
        </div>

        {/* Source */}
        <div>
          <label style={{ fontSize: 12, fontWeight: 600, color: "#64748b", display: "block", marginBottom: 6 }}>Джерело</label>
          <input value={source} onChange={e => setSource(e.target.value)} placeholder="Dexcom, Libre, тощо"
            style={{ width: "100%", padding: "12px 14px", border: "1.5px solid #e2e8f0", borderRadius: 12, fontSize: 14, outline: "none", boxSizing: "border-box" }} />
        </div>

        {analyzed && (
          <div style={{ padding: "12px 14px", background: "#f0fdf4", borderRadius: 10, border: "1px solid #bbf7d0" }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: "#16a34a", display: "flex", alignItems: "center", gap: 6 }}>
              <Icon name="check" size={14} color="#16a34a" /> Дані підтверджено AI · Перевірте перед збереженням
            </div>
          </div>
        )}

        <button style={{ padding: "15px", background: "#1e6fbf", color: "#fff", border: "none", borderRadius: 12, fontSize: 15, fontWeight: 700, cursor: "pointer", boxShadow: "0 4px 12px rgba(30,111,191,.35)", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}
          onClick={onClose}>
          <Icon name="download" size={17} color="#fff" />
          Зберегти 24h summary
        </button>
      </div>
    </Modal>
  );
}

// ─── APP ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [tab, setTab] = useState("home");
  const [role, setRole] = useState(() => {
    try { return localStorage.getItem("role") || "Мама"; } catch(e) { return "Мама"; }
  });
  useEffect(() => { try { localStorage.setItem("role", role); } catch(e) {} }, [role]);
  const [events, setEvents] = useState(() => {
    try { const s = localStorage.getItem("events"); return s ? JSON.parse(s) : MOCK_EVENTS; } catch(e) { return MOCK_EVENTS; }
  });
  useEffect(() => { try { localStorage.setItem("events", JSON.stringify(events)); } catch(e) {} }, [events]);
  const [modal, setModal] = useState(null);
  const defaultProfile = {
    name: "Марко", birthDate: "2018-05-15", diagnosisDate: "2022-03-10",
    weight: "22", weightDate: "2025-03-01",
    height: "118", heightDate: "2025-03-01",
    targetLow: "3.9", targetHigh: "10.0",
    alertLow: "3.5", alertHigh: "13.0", notes: "",
  };
  const [childProfile, setChildProfile] = useState(() => {
    try { const s = localStorage.getItem("childProfile"); return s ? JSON.parse(s) : defaultProfile; } catch(e) { return defaultProfile; }
  });
  useEffect(() => { try { localStorage.setItem("childProfile", JSON.stringify(childProfile)); } catch(e) {} }, [childProfile]);

  const addEvent = (type, data) => {
    const now = new Date();
    const time = data.time || `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    const newEv = { id: Date.now(), type, time, ago: "щойно", ...data };
    setEvents(prev => [...prev, newEv]);
  };

  return (
    <div style={{
      minHeight: "100vh", background: "#f1f5f9",
      display: "flex", justifyContent: "center",
      fontFamily: "'DM Sans', 'Nunito', system-ui, sans-serif",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        input[type=number]::-webkit-inner-spin-button { opacity: .4; }
        @keyframes slideUp { from { transform: translateY(100%); } to { transform: translateY(0); } }
        @keyframes progress { from { width: 0; } to { width: 100%; } }
        ::-webkit-scrollbar { width: 4px; } ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 4px; }
      `}</style>

      <div style={{
        width: "100%", maxWidth: 430, position: "relative",
        background: "#f1f5f9", minHeight: "100vh",
      }}>
        {/* Page content */}
        <div style={{ padding: "52px 20px 90px" }}>
          {tab === "home" && (
            <HomeScreen
              events={events}
              role={role}
              childName={childProfile.name}
              onAddGlucose={() => setModal("glucose")}
              onAddInsulin={() => setModal("insulin")}
              onOpenCGMScan={() => setModal("cgm")}
              onAddMeal={() => setModal("meal")}
            />
          )}
          {tab === "cgm" && <CGMScreen onOpenScan={() => setModal("cgm")} />}
          {tab === "journal" && <JournalScreen events={events} childName={childProfile.name} onAddEvent={() => setModal("journal")} />}
          {tab === "reports" && <ReportsScreen />}
          {tab === "menu" && <MenuScreen role={role} setRole={setRole} childProfile={childProfile} setChildProfile={setChildProfile} />}
        </div>

        {/* Bottom nav */}
        <BottomNav active={tab} onChange={setTab} />

        {/* Modals */}
        {modal === "glucose" && (
          <AddGlucoseModal
            onClose={() => setModal(null)}
            onSave={data => addEvent("glucose", data)}
            lastMealTime={events.filter(e=>e.type==="meal").sort((a,b)=>b.id-a.id)[0]?.time}
          />
        )}
        {modal === "insulin" && (
          <AddInsulinModal
            onClose={() => setModal(null)}
            onSave={data => addEvent("insulin", data)}
          />
        )}
        {modal === "meal" && (
          <AddMealModal
            onClose={() => setModal(null)}
            onSave={data => addEvent("meal", data)}
          />
        )}
        {modal === "cgm" && <CGMScanModal onClose={() => setModal(null)} />}
        {modal === "journal" && (
          <AddJournalEventModal
            onClose={() => setModal(null)}
            onSave={data => addEvent(data.type, data)}
          />
        )}
      </div>
    </div>
  );
}

