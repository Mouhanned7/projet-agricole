"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { ArrowRight, Droplets, FileCheck2, GitCompare, Heart, LayoutDashboard, List, MapPinned, MessageSquare, Search, Sparkles, UserRound, X } from "lucide-react";
import maplibregl from "maplibre-gl";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { enableArabicText } from "@/components/catalog/arabic-map-text";
import { LandPhoto } from "@/components/land-photo";
import { LogoMark } from "@/components/logo";
import type { CatalogItem } from "@/lib/catalog/types";
import { cn, formatHa, formatTnd } from "@/lib/utils";
import { Bars, Donut, Gauge } from "./charts";
import { CountUp } from "./count-up";

const SATELLITE: maplibregl.StyleSpecification = {
  version: 8,
  sources: {
    sat: {
      type: "raster",
      tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"],
      tileSize: 256,
      maxzoom: 18,
      attribution: "Images © Esri, Maxar, Earthstar Geographics",
    },
  },
  // Teinte verte pour fondre la carte dans le tableau de bord.
  layers: [{ id: "sat", type: "raster", source: "sat", paint: { "raster-brightness-max": 0.72, "raster-saturation": -0.15 } }],
};

const price = (l: CatalogItem) =>
  l.objective === "sale" && l.priceTnd != null ? formatTnd(l.priceTnd)
  : l.objective === "rent" && l.rentTnd != null ? `${formatTnd(l.rentTnd)} / an`
  : l.ownerSharePct != null ? `Mgharsa · ${l.ownerSharePct} %`
  : "Sur demande";

export interface DashLink { href: string; label: string; icon: "dash" | "list" | "project" | "compare" | "heart" | "messages" | "account" }
const ICONS = { dash: LayoutDashboard, list: List, project: Sparkles, compare: GitCompare, heart: Heart, messages: MessageSquare, account: UserRound };

export function MapDashboard({ lands, links }: { lands: CatalogItem[]; links: DashLink[] }) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const [title, setTitle] = useState(false);
  const [water, setWater] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const seen = useRef(new Set<string>());

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return lands.filter(
      (l) =>
        (!title || l.titleAnswer === "yes") &&
        (!water || l.waterAnswer === "yes") &&
        (!q || [l.name, l.governorate, l.delegation, l.crops].join(" ").toLowerCase().includes(q)),
    );
  }, [lands, title, water, query]);
  const current = shown.find((l) => l.id === selected) ?? null;

  const stats = useMemo(() => {
    const count = (f: (l: CatalogItem) => boolean) => shown.filter(f).length;
    const gov = Object.entries(shown.reduce<Record<string, number>>((a, l) => ((a[l.governorate ?? "?"] = (a[l.governorate ?? "?"] ?? 0) + 1), a), {}))
      .sort((a, b) => b[1] - a[1])
      .slice(0, 7)
      .map(([label, value]) => ({ label, value }));
    return {
      ha: shown.reduce((a, l) => a + (l.areaHa ?? 0), 0),
      priority: count((l) => l.rankingStatus === "priority"),
      check: count((l) => l.rankingStatus === "needs_check"),
      low: count((l) => l.rankingStatus === "low"),
      both: shown.length ? (count((l) => l.titleAnswer === "yes" && l.waterAnswer === "yes") / shown.length) * 100 : 0,
      complete: shown.length ? shown.reduce((a, l) => a + l.scoreCompleteness, 0) / shown.length : 0,
      gov,
    };
  }, [shown]);

  useEffect(() => {
    if (!box.current) return;
    enableArabicText();
    const m = new maplibregl.Map({ container: box.current, style: SATELLITE, center: [14, 35.5], zoom: 4.2, pitch: 0, attributionControl: { compact: true } });
    map.current = m;
    m.once("load", () => m.flyTo({ center: [9.7, 34.9], zoom: 6, pitch: 35, duration: 2600 }));
    return () => m.remove();
  }, []);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const markers = shown
      .filter((l) => l.latApprox != null && l.lngApprox != null)
      .map((l, i) => {
        const on = l.id === selected;
        const el = document.createElement("button");
        el.type = "button";
        el.setAttribute("aria-label", l.name);
        el.className = on ? "z-10" : "";
        const body = document.createElement("span");
        body.className = cn("flex flex-col items-center gap-1 transition-transform hover:scale-110", !seen.current.has(l.id) && "pop");
        body.style.animationDelay = `${600 + i * 70}ms`;
        seen.current.add(l.id);
        const pill = document.createElement("span");
        pill.className = cn(
          "max-w-40 truncate rounded-full px-3 py-1 text-xs font-medium shadow-lg",
          on ? "bg-[#d4ee63] text-[#0b140c]" : "bg-[#101d11]/85 text-white",
          !on && "max-sm:hidden",
        );
        pill.textContent = l.governorate && !on ? l.governorate : l.name;
        const dot = document.createElement("span");
        dot.className = cn("relative block size-3.5 rounded-full ring-4", l.rankingStatus === "priority" ? "bg-[#d4ee63] ring-[#d4ee63]/30" : "bg-white ring-white/25");
        if (l.rankingStatus === "priority") {
          const halo = document.createElement("span");
          halo.className = "absolute inset-0 rounded-full bg-[#d4ee63] opacity-60 motion-safe:animate-ping";
          dot.append(halo);
        }
        body.append(pill, dot);
        el.append(body);
        el.addEventListener("click", () => {
          setSelected(l.id);
          m.easeTo({ center: [l.lngApprox!, l.latApprox!], zoom: Math.max(m.getZoom(), 9), duration: 900 });
        });
        return new maplibregl.Marker({ element: el, anchor: "bottom" }).setLngLat([l.lngApprox!, l.latApprox!]).addTo(m);
      });
    return () => markers.forEach((x) => x.remove());
  }, [shown, selected]);

  const toggle = "flex min-h-10 items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors";

  return (
    <div className="dash fixed inset-0 z-50 overflow-hidden">
      <div ref={box} className="!absolute inset-0" />

      {/* Barre du haut */}
      <header className="absolute inset-x-3 top-3 flex flex-wrap items-center gap-2 sm:inset-x-5 sm:top-5">
        <Link href="/" className="glass flex items-center gap-2 !rounded-full px-4 py-2 font-serif text-xl font-semibold">
          <LogoMark /> <span className="max-sm:hidden">VerdOlive</span>
        </Link>
        <label className="glass flex min-w-0 flex-1 items-center gap-2 !rounded-full px-4 py-2 sm:max-w-sm">
          <Search className="size-4 text-white/50" aria-hidden />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Terrain, région, culture…" className="w-full bg-transparent text-sm outline-none placeholder:text-white/40" />
        </label>
        <div className="glass flex gap-1 !rounded-full p-1">
          <button type="button" aria-pressed={title} onClick={() => setTitle(!title)} className={cn(toggle, title ? "bg-[#d4ee63] text-[#0b140c]" : "text-white/80 hover:bg-white/10")}>
            <FileCheck2 className="size-4" aria-hidden /> <span className="max-md:sr-only">Avec titre foncier</span>
          </button>
          <button type="button" aria-pressed={water} onClick={() => setWater(!water)} className={cn(toggle, water ? "bg-[#d4ee63] text-[#0b140c]" : "text-white/80 hover:bg-white/10")}>
            <Droplets className="size-4" aria-hidden /> <span className="max-md:sr-only">Avec eau</span>
          </button>
        </div>
      </header>

      {/* Menu : colonne à gauche, barre en bas sur téléphone */}
      <nav aria-label="Menu du tableau de bord" className="glass absolute inset-x-3 bottom-3 z-20 flex justify-around p-2 lg:inset-x-auto lg:bottom-auto lg:left-5 lg:top-24 lg:flex-col lg:gap-1">
        {links.map((l, i) => {
          const Icon = ICONS[l.icon];
          return (
            <Link key={l.href} href={l.href} className={cn("flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm transition-colors", i === 0 ? "bg-white/12 text-white" : "text-white/70 hover:bg-white/10 hover:text-white")}>
              <Icon className="size-5 shrink-0" aria-hidden />
              <span className="max-xl:sr-only">{l.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Vue d'ensemble à droite */}
      <aside className="dash-in absolute bottom-5 right-5 top-24 hidden w-80 flex-col gap-3 overflow-y-auto lg:flex">
        <div className="glass p-4">
          <p className="font-semibold">Vue d&apos;ensemble</p>
          <dl className="mt-3 grid grid-cols-2 gap-2">
            <div className="rounded-2xl bg-white/5 p-3"><dt className="text-xs text-white/50">Terrains</dt><dd className="text-2xl font-semibold"><CountUp value={shown.length} /></dd></div>
            <div className="rounded-2xl bg-white/5 p-3"><dt className="text-xs text-white/50">Superficie</dt><dd className="text-2xl font-semibold"><CountUp value={stats.ha} format={(n) => formatHa(Math.round(n))} /></dd></div>
          </dl>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <div className="rounded-2xl bg-white/5 p-3"><Gauge value={stats.both} label="Titre et eau" /></div>
            <div className="rounded-2xl bg-white/5 p-3"><Gauge value={stats.complete} label="Complétude" /></div>
          </div>
        </div>
        <div className="glass min-h-0 p-4">
          <p className="mb-2 font-semibold">Recommandés</p>
          <ul className="space-y-1">
            {shown.slice(0, 5).map((l) => (
              <li key={l.id}>
                <button type="button" onClick={() => { setSelected(l.id); if (l.lngApprox != null) map.current?.easeTo({ center: [l.lngApprox, l.latApprox!], zoom: 9, duration: 900 }); }} className={cn("flex w-full items-center gap-3 rounded-2xl p-2 text-start hover:bg-white/10", l.id === selected && "bg-white/10")}>
                  <span className={cn("size-2.5 shrink-0 rounded-full", l.rankingStatus === "priority" ? "bg-[#d4ee63]" : "bg-white/50")} />
                  <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{l.name}</span><span className="block truncate text-xs text-white/50">{price(l)}</span></span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </aside>

      {/* Graphiques en bas */}
      {!current && (
        <div className="dash-in absolute bottom-5 left-5 right-[22.5rem] hidden gap-3 lg:left-24 lg:flex xl:left-60">
          <div className="glass p-4"><p className="mb-2 text-sm font-semibold">Classement</p><Donut center={String(shown.length)} caption="terrains" parts={[{ label: "Prioritaire", value: stats.priority, color: "#d4ee63" }, { label: "À vérifier", value: stats.check, color: "#ffffff" }, { label: "Non prioritaire", value: stats.low, color: "#6d7a66" }]} /></div>
          <div className="glass hidden min-w-0 flex-1 p-4 xl:block"><p className="mb-1 text-sm font-semibold">Terrains par gouvernorat</p><Bars data={stats.gov} /></div>
        </div>
      )}

      {/* Fiche flottante */}
      {current && (
        <article key={current.id} className="glass dash-in absolute inset-x-3 bottom-24 z-30 mx-auto max-w-sm overflow-hidden p-3 lg:inset-x-auto lg:bottom-5 lg:left-24 lg:mx-0 lg:w-80 xl:left-60">
          <div className="relative aspect-[16/8] overflow-hidden rounded-2xl">
            <LandPhoto src={current.photoUrls[0]} landId={current.id} crops={`${current.crops ?? ""} ${current.name}`} alt={current.name} sizes="320px" showTag={false} />
            <span className={cn("absolute left-2 top-2 rounded-full px-2.5 py-1 text-xs font-semibold", current.rankingStatus === "priority" ? "bg-[#d4ee63] text-[#0b140c]" : "bg-white text-[#0b140c]")}>
              {current.rankingStatus === "priority" ? "Prioritaire" : current.rankingStatus === "low" ? "Non prioritaire" : "Vérification nécessaire"}
            </span>
            <button type="button" onClick={() => setSelected(null)} className="absolute right-2 top-2 grid size-8 place-items-center rounded-full bg-black/60" aria-label="Fermer"><X className="size-4" /></button>
          </div>
          <h2 className="mt-3 font-semibold">{current.name}</h2>
          <p className="flex items-center gap-1 text-xs text-white/55"><MapPinned className="size-3.5" aria-hidden />{[current.delegation, current.governorate].filter(Boolean).join(", ")}{current.areaHa != null && ` · ${formatHa(current.areaHa)}`}</p>
          <p className="mt-2 text-2xl font-semibold">{price(current)}</p>
          <p className="mt-1 text-xs text-white/60">{current.rankingReason}</p>
          <Link href={`/terrains/${current.id}`} className="mt-3 flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#d4ee63] text-sm font-semibold text-[#0b140c] hover:bg-[#e2f787]">
            Voir la fiche <ArrowRight className="size-4" aria-hidden />
          </Link>
        </article>
      )}
    </div>
  );
}
