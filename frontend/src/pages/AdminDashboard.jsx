import { useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import OverviewSection from "../components/admin/OverviewSection";
import JobsSection from "../components/admin/JobsSection";
import ContractsSection from "../components/admin/ContractsSection";
import UsersSection from "../components/admin/UsersSection";
import ReportsSection from "../components/admin/ReportsSection";
import SubmissionsSection from "../components/admin/SubmissionsSection";

/* ═══════════════════════════════════════════════════
   Admin panel — a sectioned dashboard.

   The active section lives in the URL (?section=users, plus ?kind= for the
   submissions toggle) so refresh, back/forward and shared links land on the
   same view. Each section owns its own data fetching and only mounts while
   it is selected.
   ═══════════════════════════════════════════════════ */

const icon = (d) => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d={d} />
  </svg>
);

const SECTIONS = [
  { id: "overview",    label: "Overview",    hint: "Stats & activity",        icon: icon("M3.75 3v11.25A2.25 2.25 0 006 16.5h12a2.25 2.25 0 002.25-2.25V3M3.75 3h16.5M3.75 3H2.25m18 0h1.5M8.25 21l3.75-4.5 3.75 4.5M9 9.75l2.25 2.25L15 8.25") },
  { id: "jobs",        label: "Jobs",        hint: "Create, edit, delete",    icon: icon("M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z") },
  { id: "contracts",   label: "Contracts",   hint: "Unit-test graded",        icon: icon("M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z") },
  { id: "users",       label: "Users",       hint: "Roles, bans, accounts",   icon: icon("M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z") },
  { id: "reports",     label: "Reports",     hint: "Job issue reports",       icon: icon("M3 3v1.5M3 21v-6m0 0l2.77-.693a9 9 0 016.208.682l.108.054a9 9 0 006.086.71l3.114-.732a48.524 48.524 0 01-.005-10.499l-3.11.732a9 9 0 01-6.085-.711l-.108-.054a9 9 0 00-6.208-.682L3 4.5M3 15V4.5") },
  { id: "submissions", label: "Submissions", hint: "Every graded run",        icon: icon("M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.007v.008H3.75V6.75zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zM3.75 12h.007v.008H3.75V12zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm-.375 5.25h.007v.008H3.75v-.008zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z") },
];

const SECTION_IDS = new Set(SECTIONS.map((s) => s.id));

export default function AdminDashboard() {
  const { user: self } = useAuth();
  const [params, setParams] = useSearchParams();

  const requested = params.get("section");
  const section   = SECTION_IDS.has(requested) ? requested : "overview";
  const kind      = params.get("kind") === "contracts" ? "contracts" : "jobs";
  const current   = SECTIONS.find((s) => s.id === section);

  function go(id, extra = {}) {
    const next = new URLSearchParams();
    if (id !== "overview") next.set("section", id);
    if (id === "submissions" && extra.kind === "contracts") next.set("kind", "contracts");
    setParams(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="space-y-6">
      {/* ── Page header ── */}
      <div>
        <div className="flex items-center gap-2 mb-2">
          <span className="badge badge-red">Admin</span>
        </div>
        <h1 className="text-3xl font-bold text-white mb-1">Admin Panel</h1>
        <p className="text-sub text-sm">
          Logged in as <span className="text-green">{self?.username}</span>.
        </p>
      </div>

      <div className="admin-layout">
        {/* ── Section navigation ── */}
        <nav className="admin-nav" aria-label="Admin sections">
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`admin-nav-item${s.id === section ? " is-active" : ""}`}
              aria-current={s.id === section ? "page" : undefined}
              onClick={() => go(s.id)}
            >
              <span className="admin-nav-icon">{s.icon}</span>
              <span className="admin-nav-text">
                <span className="admin-nav-label">{s.label}</span>
                <span className="admin-nav-hint">{s.hint}</span>
              </span>
            </button>
          ))}
        </nav>

        {/* ── Active section ── */}
        <section className="admin-content page-enter" key={section} aria-label={current.label}>
          <div className="admin-content-head">
            <span className="admin-crumb">admin / {current.id}</span>
            <h2 className="admin-content-title">{current.label}</h2>
          </div>

          {section === "overview"    && <OverviewSection onNavigate={go} />}
          {section === "jobs"        && <JobsSection />}
          {section === "contracts"   && <ContractsSection />}
          {section === "users"       && <UsersSection />}
          {section === "reports"     && <ReportsSection />}
          {section === "submissions" && (
            <SubmissionsSection kind={kind} onKindChange={(k) => go("submissions", { kind: k })} />
          )}
        </section>
      </div>
    </div>
  );
}
