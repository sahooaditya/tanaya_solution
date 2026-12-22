"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  Activity,
  CheckSquare2,
  ChevronDown,
  ChevronRight,
  FolderKanban,
  LayoutDashboard,
  BarChart3,
  Sparkles,
  Database,
  Menu,
  X,
} from "lucide-react";
import { roles, type Role } from "@/features/dashboard/roles";

const navigation = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "projects", label: "Projects", icon: FolderKanban },
  { id: "tasks", label: "Tasks", icon: CheckSquare2 },
  { id: "activity", label: "Activity", icon: Activity },
];

export function WorkspaceShell({ role, children }: { role: Role; children: ReactNode }) {
  const pathname = usePathname();
  const onDashboard = pathname === "/dashboard" || pathname?.startsWith("/workspace/");
  const dashboardPath = onDashboard ? pathname : `/workspace/${role}`;
  const onReports = pathname === "/processing-reports";
  const [active, setActive] = useState("overview");
  const [menuOpen, setMenuOpen] = useState(false);
  const [rolesOpen, setRolesOpen] = useState(false);
  useEffect(() => {
    function syncSection() {
      const section = window.location.hash.slice(1);
      setActive(navigation.some((item) => item.id === section) ? section : "overview");
    }
    syncSection();
    window.addEventListener("hashchange", syncSection);
    return () => window.removeEventListener("hashchange", syncSection);
  }, [pathname]);
  return (
    <div className="app-shell">
      {menuOpen && (
        <button
          className="nav-backdrop"
          aria-label="Close navigation"
          onClick={() => setMenuOpen(false)}
        />
      )}
      <aside className={`app-sidebar ${menuOpen ? "is-open" : ""}`}>
        <div className="brand-row">
          <Link className="app-brand" href="/" onClick={() => setActive("overview")}>
            <span className="brand-mark" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </span>
            WorkSphere
          </Link>
          <button
            className="mobile-close icon-button"
            aria-label="Close navigation"
            onClick={() => setMenuOpen(false)}
          >
            <X size={20} />
          </button>
        </div>
        <div className="workspace-label">WORKSPACE</div>
        <div className="workspace-switch">
          <span className="workspace-avatar">W</span>
          <span>
            <strong>WorkSphere Workspace</strong>
            <small>Workspace overview</small>
          </span>
        </div>
        <div className="nav-label">MENU</div>
        <nav className="side-nav" aria-label="Workspace navigation">
          {navigation.map(({ id, label, icon: Icon }) => (
            <Link
              key={id}
              href={`${dashboardPath}#${id}`}
              className={onDashboard && active === id ? "selected" : ""}
              aria-current={onDashboard && active === id ? "location" : undefined}
              onClick={() => {
                setActive(id);
                setMenuOpen(false);
              }}
            >
              <Icon size={19} strokeWidth={1.8} />
              {label}
            </Link>
          ))}
          <Link
            href="/integrations"
            className={pathname === "/integrations" ? "selected" : ""}
            onClick={() => setMenuOpen(false)}
          >
            <Database size={19} strokeWidth={1.8} />
            Integrations
          </Link>
          <Link
            href="/background-jobs"
            className={pathname === "/background-jobs" ? "selected" : ""}
            onClick={() => setMenuOpen(false)}
          >
            <Activity size={19} strokeWidth={1.8} />
            Background jobs
          </Link>
          <Link
            href="/processing-reports"
            className={onReports ? "selected" : ""}
            aria-current={onReports ? "page" : undefined}
            onClick={() => setMenuOpen(false)}
          >
            <BarChart3 size={19} strokeWidth={1.8} />
            Processing reports
          </Link>
          <Link
            href="/knowledge-search"
            className={pathname === "/knowledge-search" ? "selected" : ""}
            aria-current={pathname === "/knowledge-search" ? "page" : undefined}
            onClick={() => setMenuOpen(false)}
          >
            <Sparkles size={19} strokeWidth={1.8} />
            Knowledge search
          </Link>
          <Link
            href="/api-workspace"
            className={pathname === "/api-workspace" ? "selected" : ""}
            aria-current={pathname === "/api-workspace" ? "page" : undefined}
            onClick={() => setMenuOpen(false)}
          >
            <Database size={19} strokeWidth={1.8} />
            API workspace
          </Link>
        </nav>
        <div className="side-bottom">
          <button
            className="role-toggle"
            aria-expanded={rolesOpen}
            onClick={() => setRolesOpen(!rolesOpen)}
          >
            <span className="profile-avatar">{roles[role].title.charAt(0)}</span>
            <span className="profile-text">
              <strong>{roles[role].title}</strong>
              <small>Switch dashboard view</small>
            </span>
            <ChevronDown size={16} />
          </button>
          {rolesOpen && (
            <nav className="role-menu" aria-label="Preview roles">
              {(Object.keys(roles) as Role[]).map((item) => (
                <Link
                  key={item}
                  href={`/workspace/${item}`}
                  onClick={() => {
                    setRolesOpen(false);
                    setMenuOpen(false);
                    setActive("overview");
                  }}
                >
                  {roles[item].title}
                </Link>
              ))}
            </nav>
          )}
        </div>
      </aside>
      <div className="app-content">
        <header className="topbar">
          <button
            className="mobile-menu icon-button"
            aria-label="Open navigation"
            onClick={() => setMenuOpen(true)}
          >
            <Menu size={21} />
          </button>
          <div className="breadcrumb">
            <span>Workspace</span>
            <ChevronRight size={15} />
            <strong>
              {onReports
                ? "Processing reports"
                : pathname === "/knowledge-search"
                  ? "Knowledge search"
                  : pathname === "/api-workspace"
                    ? "API workspace"
                    : "Overview"}
            </strong>
          </div>
          <Link className="api-workspace-link" href="/api-workspace">
            API workspace
          </Link>
          <span className="demo-badge">
            <span /> Workspace
          </span>
        </header>
        <main className="dashboard-main">{children}</main>
      </div>
    </div>
  );
}
