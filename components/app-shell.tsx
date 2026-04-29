"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Leaf, NotebookPen } from "lucide-react";
import { cn } from "@/lib/utils";
import { PomodoroMiniPlayer } from "@/components/pomodoro-mini-player";
import { PomodoroTicker } from "@/components/pomodoro-ticker";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-background">
      <PomodoroTicker />
      <header className="sticky top-0 z-40 border-b border-sage-100 bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <Link className="flex items-center gap-2 text-lg font-semibold text-foreground" href="/dashboard">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sage-500 text-white">
              <Leaf size={18} aria-hidden="true" />
            </span>
            Zenith Prep
          </Link>
          <nav className="flex items-center gap-2 sm:ml-6">
            {[
              { href: "/dashboard", label: "Dashboard" },
              { href: "/scratchpad", label: "Scratchpad", icon: NotebookPen }
            ].map((item) => (
              <Link
                className={cn(
                  "rounded-xl px-3 py-2 text-sm font-medium text-sage-700 transition hover:bg-sage-100",
                  pathname === item.href && "bg-sage-100 text-sage-900"
                )}
                href={item.href}
                key={item.href}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="sm:ml-auto">
            <PomodoroMiniPlayer />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">{children}</main>
    </div>
  );
}
