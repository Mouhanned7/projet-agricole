/** Graphiques des tableaux de bord (SVG, sans dépendance). */
import { CountUp } from "./count-up";

export function Donut({ parts, center, caption }: { parts: { label: string; value: number; color: string }[]; center: string; caption: string }) {
  const total = Math.max(1, parts.reduce((a, p) => a + p.value, 0));
  let offset = 0;
  return (
    <div className="flex items-center gap-4">
      <div className="relative size-24 shrink-0">
        <svg viewBox="0 0 42 42" className="-rotate-90" aria-hidden>
          <circle cx="21" cy="21" r="15.9" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="5" />
          {parts.map((p) => {
            const len = (p.value / total) * 100;
            const circle = <circle key={p.label} className="draw transition-all duration-700" cx="21" cy="21" r="15.9" fill="none" stroke={p.color} strokeWidth="5" strokeDasharray={`${len} ${100 - len}`} strokeDashoffset={-offset} />;
            offset += len;
            return circle;
          })}
        </svg>
        <div className="absolute inset-0 grid place-content-center text-center">
          <span className="text-lg font-semibold leading-none">{center}</span>
          <span className="text-[10px] text-white/50">{caption}</span>
        </div>
      </div>
      <ul className="space-y-1 text-xs">
        {parts.map((p) => (
          <li key={p.label} className="flex items-center gap-2">
            <span className="size-2 rounded-full" style={{ background: p.color }} />
            <span className="text-white/60">{p.label}</span>
            <strong>{p.value}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Bars({ data }: { data: { label: string; value: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="flex h-24 items-end gap-2">
      {data.map((d, i) => (
        <div key={d.label} className="flex flex-1 flex-col items-center gap-1" title={`${d.label} : ${d.value}`}>
          <span className="text-[10px] text-white/70">{d.value}</span>
          <span className="grow w-full max-w-4 rounded-full transition-[height] duration-700" style={{ animationDelay: `${i * 70}ms`, height: `${(d.value / max) * 56 + 4}px`, background: i === 0 ? "var(--lime)" : "rgba(255,255,255,0.55)" }} />
          <span className="w-full truncate text-center text-[10px] text-white/45">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

export function Gauge({ value, label }: { value: number; label: string }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className="relative text-center">
      <svg viewBox="0 0 100 56" className="w-full" aria-hidden>
        <path d="M8 50a42 42 0 0 1 84 0" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="9" strokeLinecap="round" />
        <path className="draw transition-all duration-700" d="M8 50a42 42 0 0 1 84 0" fill="none" stroke="var(--lime)" strokeWidth="9" strokeLinecap="round" pathLength="100" strokeDasharray={`${v} 100`} />
      </svg>
      <p className="-mt-6 text-2xl font-semibold"><CountUp value={v} />%</p>
      <p className="text-[10px] uppercase tracking-wider text-white/50">{label}</p>
    </div>
  );
}
