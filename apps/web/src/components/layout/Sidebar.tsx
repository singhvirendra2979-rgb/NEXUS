"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  FolderKanban,
  GitBranch,
  LayoutDashboard,
  Sparkles,
  Terminal,
  type LucideIcon,
} from "lucide-react";

interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/", icon: LayoutDashboard },
  { label: "Projects", href: "/projects", icon: FolderKanban },
  { label: "GitHub", href: "/github", icon: GitBranch },
  { label: "AI Assistant", href: "/ai", icon: Sparkles },
  { label: "Knowledge Base", href: "/docs", icon: BookOpen },
];

function isRouteActive(pathname: string, href: string): boolean {
  if (href === "/") {
    return pathname === "/";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="border-b border-slate-800/80 bg-slate-900/70 md:flex md:w-64 md:shrink-0 md:flex-col md:border-b-0 md:border-r">
      <div className="flex h-16 items-center gap-3 border-b border-slate-800/80 px-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-400 ring-1 ring-indigo-500/30">
          <Terminal className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="flex flex-col">
          <span className="text-sm font-semibold tracking-wide text-slate-100">
            NEXUS
          </span>
          <span className="text-[11px] text-slate-400">Command Center</span>
        </div>
      </div>

      <nav
        aria-label="Primary navigation"
        className="flex gap-1 overflow-x-auto px-3 py-3 md:flex-1 md:flex-col md:overflow-x-visible md:py-4"
      >
        {NAV_ITEMS.map(({ label, href, icon: Icon }) => {
          const active = isRouteActive(pathname, href);

          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex shrink-0 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                active
                  ? "bg-indigo-500/15 text-indigo-300 ring-1 ring-indigo-500/30"
                  : "text-slate-400 hover:bg-slate-800/70 hover:text-slate-100"
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  active ? "text-indigo-400" : "text-slate-400"
                }`}
                aria-hidden="true"
              />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="hidden border-t border-slate-800/80 px-4 py-3 md:block">
        <p className="text-xs text-slate-500">Modular Monolith • v0.1</p>
      </div>
    </aside>
  );
}
