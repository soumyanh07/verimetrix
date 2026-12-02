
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
  BrainCircuit
} from "lucide-react";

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
  return (
    <div className="app">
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
                className={`nav-item ${index === 0 ? "active" : ""}`}
                onClick={(e) => e.preventDefault()}
              >
                <Icon size={18} />
                <span>{item.name}</span>
              </a>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <a href="#" className="nav-item"
             onClick={(e) => e.preventDefault()}>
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

      <main className="main">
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
            <button className="icon-button" aria-label="Notifications">
              <Bell size={19} />
            </button>
            <div className="avatar">V</div>
          </div>
        </header>

        <section className="content">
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

          <div className="section-heading">
            <div>
              <h3>Platform Overview</h3>
              <p>Your AI evaluation performance at a glance.</p>
            </div>
            <span className="period">All time ▾</span>
          </div>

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
              value="Online"
              note="Backend connection pending"
              online
            />
          </div>

          <div className="dashboard-grid">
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

            <section className="panel system">
              <div className="panel-heading">
                <div>
                  <h3>System Health</h3>
                  <p>Platform service status.</p>
                </div>
                <Activity size={19} className="subtle-icon" />
              </div>

              <div className="service-row">
                <div className="service-icon"><BrainCircuit /></div>
                <div className="service-info">
                  <strong>Frontend</strong>
                  <span>React application</span>
                </div>
                <span className="status-badge"><CircleCheck size={13}/> Active</span>
              </div>

              <div className="service-row">
                <div className="service-icon"><Zap /></div>
                <div className="service-info">
                  <strong>Backend</strong>
                  <span>FastAPI service</span>
                </div>
                <span className="status-badge"><CircleCheck size={13}/> Running</span>
              </div>

              <div className="service-row">
                <div className="service-icon"><Database /></div>
                <div className="service-info">
                  <strong>Database</strong>
                  <span>PostgreSQL</span>
                </div>
                <span className="pending-badge"><Clock3 size={13}/> Pending</span>
              </div>

              <div className="service-row">
                <div className="service-icon"><Activity /></div>
                <div className="service-info">
                  <strong>Redis</strong>
                  <span>Job processing</span>
                </div>
                <span className="pending-badge"><Clock3 size={13}/> Pending</span>
              </div>
            </section>
          </div>

          <section className="bottom-banner">
            <div className="banner-icon"><ShieldCheck size={24}/></div>
            <div>
              <h3>Build trustworthy AI systems.</h3>
              <p>
                Evaluate quality, monitor performance and
                catch safety regressions before deployment.
              </p>
            </div>
            <span className="banner-tag">VERIMETRIX / 01</span>
          </section>

          <footer>
            VERIMETRIX © 2026
            <span>AI MODEL TRUST, EVALUATION & OBSERVABILITY</span>
          </footer>
        </section>
      </main>
    </div>
  );
}

function Metric({ icon, label, value, note, online }: {
  icon: React.ReactNode;
  label: string;
  value: string;
  note: string;
  online?: boolean;
}) {
  return (
    <div className="metric-card">
      <div className="metric-top">
        <span>{label}</span>
        <div className="metric-icon">{icon}</div>
      </div>
      <h2 className={online ? "online-value" : ""}>{value}</h2>
      <p>{note}</p>
    </div>
  );
}

export default App;
