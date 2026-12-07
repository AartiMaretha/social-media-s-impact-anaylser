import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  Activity,
  BarChart3,
  BookOpen,
  Database,
  LayoutDashboard,
  Lightbulb,
  Menu,
  Moon,
  Smartphone,
  Table2,
  X,
} from "lucide-react";
import { useFilters } from "../context/FilterContext";
import FilterPanel from "./FilterPanel";
import ErrorBanner from "./ErrorBanner";

const NAV_ITEMS = [
  { to: "/", label: "Overview Dashboard", icon: LayoutDashboard, end: true },
  { to: "/social-media", label: "Social Media Analysis", icon: Smartphone },
  { to: "/sleep", label: "Sleep Analysis", icon: Moon },
  { to: "/students", label: "Student Explorer", icon: Table2 },
  { to: "/insights", label: "Insights & Findings", icon: Lightbulb },
  { to: "/about", label: "About Project", icon: BookOpen },
];

export default function Layout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { totalDatasetRecords, metaError } = useFilters();
  const location = useLocation();
  const showGlobalFilters = location.pathname !== "/about";

  const closeSidebar = () => setSidebarOpen(false);

  return (
    <div className="app-shell">
      <div
        className={`sidebar-backdrop ${sidebarOpen ? "open" : ""}`}
        onClick={closeSidebar}
      />

      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`} aria-label="Main Navigation">
        <div className="sidebar-brand">
          <div className="brand-icon">
            <Activity size={19} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="brand-title">Social Media Impact</div>
            <div className="brand-subtitle">Student Analytics Platform</div>
          </div>
          {sidebarOpen && (
            <button
              type="button"
              className="icon-btn"
              onClick={closeSidebar}
              aria-label="Close navigation"
            >
              <X size={17} />
            </button>
          )}
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section-label">Analytics</div>
          {NAV_ITEMS.slice(0, 5).map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={closeSidebar}
              className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
            >
              <Icon size={17} />
              <span>{label}</span>
            </NavLink>
          ))}

          <div className="nav-section-label" style={{ marginTop: "10px" }}>
            Documentation
          </div>
          {NAV_ITEMS.slice(5).map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={closeSidebar}
              className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
            >
              <Icon size={17} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="dataset-pill">
            <Database size={12} />
            <span>
              {totalDatasetRecords
                ? `${totalDatasetRecords.toLocaleString()} Student Records`
                : "CSV Dataset"}
            </span>
          </div>
          <div>Observational study analytics • Non-ML descriptive engine</div>
        </div>
      </aside>

      <div className="main-wrapper">
        <header className="mobile-header">
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div className="brand-icon" style={{ width: 32, height: 32 }}>
              <BarChart3 size={16} />
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: "14px" }}>Social Media Impact</div>
              <div style={{ fontSize: "11px", color: "#64748b" }}>Student Analytics</div>
            </div>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open navigation menu"
          >
            <Menu size={18} />
          </button>
        </header>

        <main className="main-content">
          {metaError && <ErrorBanner message={metaError} />}
          {showGlobalFilters && <FilterPanel />}
          {children}
        </main>
      </div>
    </div>
  );
}
