import type { Metadata } from "next";
import { MapDashboard, type DashLink } from "@/components/dash/map-dashboard";
import { getSession } from "@/lib/auth/session";
import { applyFilters, DEFAULT_FILTERS } from "@/lib/catalog/filters";
import { getCatalogItems, getCatalogSettings } from "@/lib/catalog/source";

export const metadata: Metadata = { title: "Tableau de bord" };

/** Écran principal immersif : carte satellite, terrains et indicateurs. */
export default async function DashboardPage() {
  const [{ items }, settings, session] = await Promise.all([getCatalogItems(), getCatalogSettings(), getSession()]);
  const lands = applyFilters(items, DEFAULT_FILTERS, settings).items;
  const roles = session?.profile?.roles ?? [];
  const links: DashLink[] = [
    { href: "/tableau", label: "Carte", icon: "dash" },
    { href: "/catalogue", label: "Catalogue", icon: "list" },
    { href: "/projet", label: "Mon projet", icon: "project" },
    { href: "/comparer", label: "Comparer", icon: "compare" },
    { href: "/compte/favoris", label: "Favoris", icon: "heart" },
    { href: "/compte/messages", label: "Messages", icon: "messages" },
    { href: roles.includes("admin") ? "/admin" : roles.includes("owner") ? "/espace-porteur" : "/compte", label: session ? "Mon espace" : "Se connecter", icon: "account" },
  ];
  return <MapDashboard lands={lands} links={links} />;
}
