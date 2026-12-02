
import {
  Activity,
  ShieldCheck,
  FlaskConical,
  Layers3,
  GitBranch,
  Settings,
  LayoutDashboard,
  Database,
  Search,
  Bell,
  ArrowUpRight,
  CircleCheck,
  Clock3,
  Zap,
  BrainCircuit,
} from "lucide-react";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";

import "./App.css";

const navigation = [
  { name: "Command Center", icon: LayoutDashboard },
  { name: "Experiments", icon: FlaskConical },
  { name: "Model Comparison", icon: GitBranch },
  { name: "Datasets", icon: Database },
  { name: "Trace Explorer", icon: Activity },
  { name: "Safety Lab", icon: ShieldCheck },
  { name: "Release Gates", icon: Layers3 },
];

function App() {
  const [backendStatus, setBackendStatus] = useState<
    "Checking..." | "Connected" | "Disconnected"
  >("Checking...");

  // Check actual FastAPI backend health
  useEffect(() => {
    let isMounted = true;

    const checkBackend = async () => {
      try {
        const response = await fetch("/api/v1/health");

        if (!response.ok) {
          throw new Error("Backend unavailable");
        }

        const data = await response.json();

        if (isMounted) {
          setBackendStatus(
            data.status === "healthy"
              ? "Connected"
              : "Disconnected"
          );
        }
      } catch {
        if (isMounted) {
          setBackendStatus("Disconnected");
        }
      }
    };

    checkBackend();

    const interval = setInterval(checkBackend, 15000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  const backendConnected = backendStatus === "Connected";

  return (
    <div className="app">

      {/* SIDEBAR */}
      <aside className="sidebar">

        <div className="brand">
          <div className="brand-icon">
            <BrainCircuit size={25} />
          </div>

          <div>
            <h2>VERIMETRIX</h2>
            <span>AI INTELLIGENCE PLATFORM</span>
          </div>
        </div>

        <div className="workspace">
          <span className="muted">WORKSPACE</span>

          <div className="workspace-name">
            <div className="workspace-dot" />
            Personal Workspace
          </div>
        </div>

        <span className="muted nav-label">PLATFORM</span>

        <nav>
          {navigation.map((item, index) => {
            const Icon = item.icon;

            return (
              <a
                href="#"
                key={item.name}
                className={`nav-item ${
                  index === 0 ? "active" : ""
                }`}
                onClick={(e) => e.preventDefault()}
              >
                <Icon size={18} />
                <span>{item.name}</span>
              </a>
            );
          })}
        </nav>

        <div className="sidebar-bottom">

          <a
            href="#"
            className="nav-item"
            onClick={(e) => e.preventDefault()}
          >
            <Settings size={18} />
            Settings
          </a>

          <div className="profile">
            <div className="avatar">V</div>

            <div>
              <strong>VERIMETRIX</strong>
              <span>Developer workspace</span>
            </div>
          </div>

        </div>
      </aside>

      {/* MAIN DASHBOARD */}
      <main className="main">

        {/* TOPBAR */}
        <header className="topbar">

          <div className="breadcrumb">
            Workspace <span>/</span> Command Center
          </div>

          <div className="top-actions">

            <div className="search">
              <Search size={16} />
              <span>Search platform...</span>
              <kbd>⌘ K</kbd>
            </div>

            <button
              className="icon-button"
              aria-label="Notifications"
            >
              <Bell size={19} />
            </button>

            <div className="avatar">V</div>

          </div>
        </header>

        {/* DASHBOARD CONTENT */}
        <section className="content">

          {/* WELCOME */}
          <div className="welcome">

            <div>
              <span className="eyebrow">
                <span className="live-dot" />
                AI QUALITY INTELLIGENCE
              </span>

              <h1>Command Center</h1>

              <p>
                Monitor, evaluate and secure your AI systems
                from one intelligent workspace.
              </p>
            </div>

            <button className="primary-button">
              + New Project
            </button>

          </div>

          {/* PLATFORM OVERVIEW */}
          <div className="section-heading">

            <div>
              <h3>Platform Overview</h3>
              <p>
                Your AI evaluation performance at a glance.
              </p>
            </div>

            <span className="period">
              All time ▾
            </span>

          </div>

          {/* METRIC CARDS */}
          <div className="metrics">

            <Metric
              icon={<Layers3 />}
              label="Total Projects"
              value="0"
              note="No projects registered"
            />

            <Metric
              icon={<FlaskConical />}
              label="Evaluation Runs"
              value="0"
              note="No evaluations yet"
            />

            <Metric
              icon={<ShieldCheck />}
              label="Safety Tests"
              value="0"
              note="No safety tests yet"
            />

            <Metric
              icon={<Zap />}
              label="System Status"
              value={backendConnected ? "Online" : "Offline"}
              note={
                backendConnected
                  ? "FastAPI backend connected"
                  : `Backend: ${backendStatus}`
              }
              online={backendConnected}
            />

          </div>

          {/* DASHBOARD GRID */}
          <div className="dashboard-grid">

            {/* RECENT EXPERIMENTS */}
            <section className="panel experiments">

              <div className="panel-heading">

                <div>
                  <h3>Recent Experiments</h3>
                  <p>Track your latest evaluation runs.</p>
                </div>

                <button className="text-button">
                  View all <ArrowUpRight size={15} />
                </button>

              </div>

              <div className="empty-state">

                <div className="empty-icon">
                  <FlaskConical size={27} />
                </div>

                <h4>No experiments yet</h4>

                <p>
                  Create your first evaluation experiment
                  to start measuring AI quality.
                </p>

                <button className="secondary-button">
                  Create experiment
                </button>

              </div>
            </section>

            {/* SYSTEM HEALTH */}
            <section className="panel system">

              <div className="panel-heading">

                <div>
                  <h3>System Health</h3>
                  <p>Platform service status.</p>
                </div>

                <Activity
                  size={19}
                  className="subtle-icon"
                />

              </div>

              {/* FRONTEND STATUS */}
              <div className="service-row">

                <div className="service-icon">
                  <BrainCircuit />
                </div>

                <div className="service-info">
                  <strong>Frontend</strong>
                  <span>React application</span>
                </div>

                <span className="status-badge">
                  <CircleCheck size={13} />
                  Active
                </span>

              </div>

              {/* BACKEND STATUS */}
              <div className="service-row">

                <div className="service-icon">
                  <Zap />
                </div>

                <div className="service-info">
                  <strong>Backend</strong>
                  <span>FastAPI service</span>
                </div>

                <span
                  className={
                    backendConnected
                      ? "status-badge"
                      : "pending-badge"
                  }
                >
                  {backendConnected ? (
                    <CircleCheck size={13} />
                  ) : (
                    <Clock3 size={13} />
                  )}

                  {backendStatus}
                </span>

              </div>

              {/* DATABASE STATUS */}
              <div className="service-row">

                <div className="service-icon">
                  <Database />
                </div>

                <div className="service-info">
                  <strong>Database</strong>
                  <span>PostgreSQL</span>
                </div>

                <span className="pending-badge">
                  <Clock3 size={13} />
                  Pending
                </span>

              </div>

              {/* REDIS STATUS */}
              <div className="service-row">

                <div className="service-icon">
                  <Activity />
                </div>

                <div className="service-info">
                  <strong>Redis</strong>
                  <span>Job processing</span>
                </div>

                <span className="pending-badge">
                  <Clock3 size={13} />
                  Pending
                </span>

              </div>

            </section>

          </div>

          {/* BOTTOM BANNER */}
          <section className="bottom-banner">

            <div className="banner-icon">
              <ShieldCheck size={24} />
            </div>

            <div>
              <h3>Build trustworthy AI systems.</h3>

              <p>
                Evaluate quality, monitor performance and
                catch safety regressions before deployment.
              </p>
            </div>

            <span className="banner-tag">
              VERIMETRIX / 01
            </span>

          </section>

          {/* FOOTER */}
          <footer>
            VERIMETRIX © 2026

            <span>
              AI MODEL TRUST, EVALUATION & OBSERVABILITY
            </span>
          </footer>

        </section>
      </main>
    </div>
  );
}

// REUSABLE METRIC CARD
function Metric({
  icon,
  label,
  value,
  note,
  online,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  note: string;
  online?: boolean;
}) {
  return (
    <div className="metric-card">

      <div className="metric-top">
        <span>{label}</span>

        <div className="metric-icon">
          {icon}
        </div>
      </div>

      <h2 className={online ? "online-value" : ""}>
        {value}
      </h2>

      <p>{note}</p>

    </div>
  );
}

export default App;
