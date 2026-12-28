"use client";
import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Activity, BarChart3, BookOpen, Bug, Clapperboard, Flame, FolderKanban, Gauge, LogOut, Menu, MonitorPlay, Rocket, ScrollText, Radio, Save, Settings, Users, X, type LucideIcon } from "lucide-react";
import { useAuth } from "@/features/auth/auth-provider";
import { Skeleton } from "@/components/ui/feedback";
import { cn } from "@/lib/utils/cn";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  active: boolean;
}

function NavLink({ item }: { item: NavItem }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={item.active ? "page" : undefined}
      className={cn(
        "flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium",
        item.active ? "bg-brand-soft text-brand" : "text-ink-soft hover:bg-black/5",
      )}
    >
      <Icon className="h-4 w-4" /> {item.label}
    </Link>
  );
}

/** "Docs" button in the top bar. Inside a project it passes the project id so the docs show that project's API key. */
function DocsButton({ projectId, active }: { projectId: string | null; active: boolean }) {
  return (
    <Link
      href={projectId ? `/docs?project=${projectId}` : "/docs"}
      aria-current={active ? "page" : undefined}
      className={cn(
        "inline-flex h-9 items-center gap-2 rounded-md border px-3.5 text-sm font-medium",
        active ? "border-brand bg-brand-soft text-brand" : "border-line-strong bg-white text-ink hover:bg-canvas",
      )}
    >
      <BookOpen className="h-4 w-4" /> Docs
    </Link>
  );
}

function Brand() {
  return (
    <Link href="/dashboard" className="flex items-center gap-2.5">
      <span className="flex h-8 w-8 items-center justify-center rounded-md bg-brand text-white">
        <Activity className="h-4 w-4" />
      </span>
      <span className="text-sm font-semibold tracking-tight">API Observability</span>
    </Link>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { token, ready, user, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (ready && !token) router.replace("/login");
  }, [ready, token, router]);
  useEffect(() => setOpen(false), [pathname]);

  if (!ready || !token) {
    return (
      <div className="p-8" aria-busy="true" aria-label="Loading">
        <Skeleton className="mb-6 h-7 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  // Inside a project the sidebar also lists that project's sections.
  const projectBase = pathname.match(/^\/projects\/[^/]+/)?.[0] ?? null;
  const projectId = projectBase ? projectBase.split("/")[2] : null;
  const docsButton = <DocsButton projectId={projectId} active={pathname.startsWith("/docs")} />;
  // Inside a user of that project it also lists the user's tabs.
  const userBase = pathname.match(/^\/projects\/[^/]+\/users\/[^/]+/)?.[0] ?? null;
  const userLinks: NavItem[] = userBase
    ? [
        { href: userBase, label: "Logs", icon: ScrollText, active: pathname === userBase || pathname.startsWith(`${userBase}/logs`) },
        { href: `${userBase}/realtime`, label: "Realtime logs", icon: Radio, active: pathname.startsWith(`${userBase}/realtime`) },
        { href: `${userBase}/saved`, label: "Saved logs", icon: Save, active: pathname.startsWith(`${userBase}/saved`) },
        { href: `${userBase}/analytics`, label: "Analytics", icon: BarChart3, active: pathname.startsWith(`${userBase}/analytics`) },
        { href: `${userBase}/crashes`, label: "Crashes", icon: Flame, active: pathname.startsWith(`${userBase}/crashes`) },
        { href: `${userBase}/performance`, label: "Performance", icon: Gauge, active: pathname.startsWith(`${userBase}/performance`) },
        { href: `${userBase}/player`, label: "Player Observer", icon: Clapperboard, active: pathname.startsWith(`${userBase}/player`) },
        { href: `${userBase}/debug`, label: "Debug view", icon: Bug, active: pathname.startsWith(`${userBase}/debug`) },
      ]
    : [];
  const projectLinks: NavItem[] = projectBase
    ? [
        { href: projectBase, label: "Users", icon: Users, active: pathname === projectBase || userBase !== null },
        { href: `${projectBase}/releases`, label: "Releases", icon: Rocket, active: pathname.startsWith(`${projectBase}/releases`) },
        { href: `${projectBase}/settings`, label: "Settings", icon: Settings, active: pathname.startsWith(`${projectBase}/settings`) },
      ]
    : [];

  const nav = (
    <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Main">
      <NavLink item={{ href: "/dashboard", label: "Projects", icon: FolderKanban, active: pathname.startsWith("/dashboard") || projectBase !== null }} />
      {/* Standalone tool, not tied to a project: everything runs in the browser. */}
      <NavLink item={{ href: "/player", label: "Player Analyzer", icon: MonitorPlay, active: pathname.startsWith("/player") }} />
      {projectLinks.length > 0 && (
        <>
          <p className="px-3 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-wide text-ink-faint">This project</p>
          {projectLinks.map((item) => (
            <NavLink key={item.href} item={item} />
          ))}
        </>
      )}
      {userLinks.length > 0 && (
        <>
          <p className="px-3 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-wide text-ink-faint">This user</p>
          {userLinks.map((item) => (
            <NavLink key={item.href} item={item} />
          ))}
        </>
      )}
    </nav>
  );

  const footer = (
    <div className="border-t border-line p-3">
      <p className="truncate px-2 pb-2 text-xs text-ink-soft" title={user?.email}>
        {user?.email}
      </p>
      <button onClick={logout} className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm text-ink-soft hover:bg-black/5">
        <LogOut className="h-4 w-4" /> Log out
      </button>
    </div>
  );

  return (
    <div className="min-h-screen lg:pl-60">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r border-line bg-white lg:flex">
        <div className="px-5 py-4">
          <Brand />
        </div>
        {nav}
        {footer}
      </aside>

      {/* Mobile top bar + drawer */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-white px-4 py-3 lg:hidden">
        <Brand />
        <div className="flex items-center gap-2">
          {docsButton}
          <button onClick={() => setOpen(true)} aria-label="Open menu" className="rounded p-1.5 hover:bg-black/5">
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </header>
      {/* Desktop top bar */}
      <header className="sticky top-0 z-20 hidden h-14 items-center justify-end border-b border-line bg-white px-8 lg:flex">
        {docsButton}
      </header>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-ink/40" onClick={() => setOpen(false)} aria-hidden />
          <aside className="absolute inset-y-0 left-0 flex w-64 animate-slideIn flex-col bg-white shadow-xl">
            <div className="flex items-center justify-between px-5 py-4">
              <Brand />
              <button onClick={() => setOpen(false)} aria-label="Close menu" className="rounded p-1 hover:bg-black/5">
                <X className="h-4 w-4" />
              </button>
            </div>
            {nav}
            {footer}
          </aside>
        </div>
      )}

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
    </div>
  );
}
