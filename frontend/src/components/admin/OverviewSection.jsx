import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { SolutionModal } from "../AdminSubmissionsTable";
import ContractSubmissionModal, { PassPill } from "../ContractSubmissionModal";
import { getAdminContractSubmission, getAdminOverview } from "../../services/userService";

/* Admin dashboard landing page: headline numbers (each tile jumps to its
   section), quick actions and the latest graded runs across jobs + contracts. */

function timeAgo(iso) {
  const secs = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (secs < 60)    return "just now";
  if (secs < 3600)  return `${Math.floor(secs / 60)}m ago`;
  if (secs < 86400) return `${Math.floor(secs / 3600)}h ago`;
  if (secs < 86400 * 30) return `${Math.floor(secs / 86400)}d ago`;
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function KpiTile({ label, value, sub, tone = "green", onClick, alert = false }) {
  return (
    <button type="button" className={`admin-kpi admin-kpi--${tone}${alert ? " is-alert" : ""}`} onClick={onClick}>
      <span className="admin-kpi-label">{label}</span>
      <span className="admin-kpi-value">{value}</span>
      {sub && <span className="admin-kpi-sub">{sub}</span>}
      <span className="admin-kpi-go" aria-hidden="true">→</span>
    </button>
  );
}

export default function OverviewSection({ onNavigate }) {
  const navigate = useNavigate();
  const [data,  setData]  = useState(null);
  const [error, setError] = useState(false);
  const [open,  setOpen]  = useState(null);   // { kind, id }

  useEffect(() => {
    let cancelled = false;
    getAdminOverview()
      .then((d) => { if (!cancelled) setData(d); })
      .catch(() => { if (!cancelled) setError(true); });
    return () => { cancelled = true; };
  }, []);

  if (error) {
    return <div className="glass-card p-10 text-center"><p className="text-sub text-sm">Could not load the overview.</p></div>;
  }
  if (!data) {
    return <div className="flex items-center justify-center gap-3 py-16"><div className="sf-spinner" /><span className="text-sub text-sm">Loading overview…</span></div>;
  }

  const js = data.job_submissions;
  const cs = data.contract_submissions;
  const openReports = data.reports.reported + data.reports.in_progress;
  const rate = (r) => (r == null ? "—" : `${r}% pass`);

  return (
    <div className="space-y-8">
      {/* ── KPIs ── */}
      <div className="admin-kpi-grid">
        <KpiTile label="Users" value={data.users.total.toLocaleString()}
          sub={`+${data.users.new_7_days} this week${data.users.banned ? ` · ${data.users.banned} banned` : ""}`}
          onClick={() => onNavigate("users")} />
        <KpiTile label="Jobs" value={data.content.jobs.toLocaleString()} sub="published" onClick={() => onNavigate("jobs")} />
        <KpiTile label="Contracts" value={data.content.contracts.toLocaleString()} sub="published" tone="blue" onClick={() => onNavigate("contracts")} />
        <KpiTile label="Job Runs" value={js.total.toLocaleString()} sub={`${js.last_7_days} this week · ${rate(js.pass_rate)}`}
          onClick={() => onNavigate("submissions", { kind: "jobs" })} />
        <KpiTile label="Contract Runs" value={cs.total.toLocaleString()} sub={`${cs.last_7_days} this week · ${rate(cs.pass_rate)}`} tone="blue"
          onClick={() => onNavigate("submissions", { kind: "contracts" })} />
        <KpiTile label="Open Reports" value={openReports} tone={openReports ? "red" : "green"} alert={openReports > 0}
          sub={`${data.reports.reported} new · ${data.reports.in_progress} in progress`}
          onClick={() => onNavigate("reports")} />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* ── Recent activity ── */}
        <div className="lg:col-span-2">
          <div className="section-divider"><h2>Recent Activity</h2></div>
          {data.recent_activity.length === 0 ? (
            <div className="glass-card p-10 text-center"><p className="text-sub text-sm">No submissions yet.</p></div>
          ) : (
            <div className="glass-card" style={{ padding: 0, overflow: "hidden" }}>
              {data.recent_activity.map((a, i) => (
                <div key={`${a.kind}-${a.id}`} className="admin-activity-row" style={{ borderTop: i === 0 ? "none" : undefined }}>
                  <span className={`admin-kind-tag admin-kind-tag--${a.kind}`}>{a.kind === "job" ? "JOB" : "CONTRACT"}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p className="truncate" style={{ fontFamily: "var(--font-heading)", fontSize: "0.783rem", fontWeight: 700, color: "var(--color-text-secondary)", margin: 0 }}>
                      {a.title}
                    </p>
                    <p style={{ fontSize: "0.692rem", color: "var(--color-text-faint)", margin: 0 }}>
                      <Link to={`/users/${a.user_id}`} style={{ color: "var(--color-green)", textDecoration: "none" }}>{a.username}</Link>
                      {" · "}{timeAgo(a.submitted_at)}
                    </p>
                  </div>
                  <PassPill passed={a.all_passed} small />
                  <button type="button" className="sf-btn-ghost" style={{ width: "auto", padding: "0.28rem 0.65rem", fontSize: "0.692rem" }}
                    onClick={() => setOpen({ kind: a.kind, id: a.id })}>
                    View
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ── Quick actions ── */}
        <div>
          <div className="section-divider"><h2>Quick Actions</h2></div>
          <div className="flex flex-col gap-2.5">
            <button className="sf-btn" onClick={() => navigate("/admin/jobs/new")}>+ Create Job</button>
            <button className="sf-btn-secondary" onClick={() => navigate("/admin/contracts/new")}>+ Create Contract</button>
            <button className="sf-btn-ghost" onClick={() => onNavigate("reports")}>
              Review reports{openReports ? ` (${openReports})` : ""}
            </button>
            <button className="sf-btn-ghost" onClick={() => onNavigate("users")}>Manage users</button>
          </div>
        </div>
      </div>

      {open?.kind === "job" && <SolutionModal submissionId={open.id} onClose={() => setOpen(null)} />}
      {open?.kind === "contract" && (
        <ContractSubmissionModal submissionId={open.id} load={getAdminContractSubmission} onClose={() => setOpen(null)} showUser />
      )}
    </div>
  );
}
