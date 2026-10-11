"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FlaskConical,
  FileBarChart,
  Users,
  Bot,
  Settings,
  Activity,
  Beaker,
  PanelLeftClose,
  PanelLeft,
  ShieldAlert,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/store/ui-store";
import { Button } from "@/components/ui/button";

const NAV = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/customer-evidence", label: "Customer Evidence", icon: ShieldAlert },
  { href: "/simulations", label: "Simulations", icon: FlaskConical },
  { href: "/agents", label: "Agents", icon: Bot },
  { href: "/experiments", label: "Experiments", icon: Beaker },
  { href: "/reports", label: "Reports", icon: FileBarChart },
  { href: "/personas", label: "Personas", icon: Users },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();
  const collapsed = useUiStore((s) => s.sidebarCollapsed);
  const toggle = useUiStore((s) => s.toggleSidebar);

  return (
    <aside
      className={cn(
        "flex h-full shrink-0 flex-col border-r border-border bg-subtle transition-[width] duration-200",
        collapsed ? "w-[52px]" : "w-[208px]",
      )}
    >
      <div className="flex h-12 items-center gap-2 border-b border-border px-3">
        <div className="flex h-6 w-6 shrink-0 items-center justify-center bg-primary text-primary-foreground">
          <Activity className="h-3.5 w-3.5" />
        </div>
        {!collapsed && (
          <span className="truncate text-xs font-semibold tracking-tight">
            ProductIQ
          </span>
        )}
      </div>

      <nav className="flex-1 space-y-0.5 p-2">
        {NAV.map((item) => {
          const active = item.exact
            ? pathname === item.href
            : Boolean(pathname?.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              title={collapsed ? item.label : undefined}
              className={cn(
                "flex items-center gap-2.5 rounded px-2 py-1.5 text-xs font-medium transition-colors",
                active
                  ? "bg-card text-foreground shadow-sm ring-1 ring-border"
                  : "text-muted-foreground hover:bg-card hover:text-foreground",
              )}
            >
              <item.icon className="h-3.5 w-3.5 shrink-0" />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-border p-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={toggle}
          className="w-full justify-start text-muted-foreground"
        >
          {collapsed ? (
            <PanelLeft className="h-3.5 w-3.5" />
          ) : (
            <>
              <PanelLeftClose className="h-3.5 w-3.5" />
              <span>Collapse</span>
            </>
          )}
        </Button>
      </div>
    </aside>
  );
}
