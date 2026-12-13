import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Pagination from "../Pagination";
import { deleteJob, getJobs, getJobStats } from "../../services/jobService";
import { DeleteModal, DiffBadge, LANG_LABELS, PAGE_SIZE, SearchInput, StatCard, headerLabel, rowStyle } from "./adminUi";

const CODE_ICON = <svg className="w-4 h-4 text-green" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M17.25 6.75L22.5 12l-5.25 5.25m-10.5 0L1.5 12l5.25-5.25m7.5-3l-4.5 16.5" /></svg>;
const BOLT_ICON = <svg className="w-4 h-4 text-green" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" /></svg>;

export default function JobsSection() {
  const navigate = useNavigate();

  const [jobs, setJobs]                 = useState([]);      // current page
  const [jobsLoading, setQL]            = useState(true);
  const [jobSearchInput, setJobSearchInput] = useState("");
  const [jobSearch, setJobSearch]       = useState("");      // debounced
  const [jobPage, setJobPage]           = useState(1);
  const [jobTotal, setJobTotal]         = useState(0);
  const [jobPages, setJobPages]         = useState(1);
  const [jobStats, setJobStats]         = useState({ total: 0, by_language: {} });
  const [jobStatsLoading, setJSL]       = useState(true);
  const [deleteJob_, setDeleteQ]        = useState(null);
  const [deletingQ, setDeletingQ]       = useState(false);
  const jobSearchDebounce  = useRef(null);

  function handleJobSearch(v) {
    setJobSearchInput(v);
    clearTimeout(jobSearchDebounce.current);
    jobSearchDebounce.current = setTimeout(() => { setJobSearch(v); setJobPage(1); }, 300);
  }

  const fetchJobs = useCallback(() => {
    setQL(true);
    const params = { page: jobPage, per_page: PAGE_SIZE };
    if (jobSearch) params.search = jobSearch;
    getJobs(params)
      .then((d) => { setJobs(d.items); setJobTotal(d.total); setJobPages(d.pages); })
      .catch(() => { setJobs([]); setJobTotal(0); setJobPages(1); })
      .finally(() => setQL(false));
  }, [jobPage, jobSearch]);

  const fetchJobStats = useCallback(() => {
    setJSL(true);
    getJobStats()
      .then(setJobStats)
      .catch(() => setJobStats({ total: 0, by_language: {} }))
      .finally(() => setJSL(false));
  }, []);

  useEffect(() => { fetchJobs(); }, [fetchJobs]);
  useEffect(() => { fetchJobStats(); }, [fetchJobStats]);

  /* ── Job delete ── */
  async function confirmJobDelete() {
    if (!deleteJob_) return;
    setDeletingQ(true);
    try { await deleteJob(deleteJob_.id); setDeleteQ(null); fetchJobs(); fetchJobStats(); }
    finally { setDeletingQ(false); }
  }

  /* ── Job column widths ── */
  const JC = { title: { flex: "2 1 0", minWidth: 0 }, language: { flex: "1 0 90px", textAlign: "center" }, difficulty: { flex: "1 0 90px", textAlign: "center" }, xp: { flex: "0 0 52px", textAlign: "center" }, author: { flex: "1 0 90px" }, actions: { flex: "0 0 120px", textAlign: "right" } };

  return (
    <div className="space-y-6">
      {/* ── Job delete modal ── */}
      {deleteJob_ && (
        <DeleteModal
          title="Delete Job?"
          body={<><span className="text-white">"{deleteJob_.title}"</span> and all its test cases will be permanently removed.</>}
          onConfirm={confirmJobDelete} onCancel={() => !deletingQ && setDeleteQ(null)} busy={deletingQ}
        />
      )}

      {/* ── Catalogue breakdown ── */}
      <div className="grid sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <StatCard label="Total Jobs" value={jobStatsLoading ? "…" : jobStats.total} icon={BOLT_ICON} />
        {["python","javascript","java","csharp","cpp"].map((lang) => (
          <StatCard key={lang} label={LANG_LABELS[lang]} value={jobStatsLoading ? "…" : (jobStats.by_language[lang] ?? 0)} icon={CODE_ICON} />
        ))}
      </div>

      <div>
        <div className="flex items-center gap-3 mb-4 flex-wrap">
          <div className="section-divider" style={{ flex: 1, minWidth: "180px", marginBottom: 0 }}><h2>Job Management</h2></div>
          <SearchInput value={jobSearchInput} onChange={handleJobSearch} placeholder="Search jobs…" />
          <button className="sf-btn" style={{ width: "auto", flexShrink: 0 }} onClick={() => navigate("/admin/jobs/new")}>
            + Create Job
          </button>
        </div>

        {jobsLoading && jobs.length === 0 ? (
          <div className="flex items-center justify-center gap-3 py-16"><div className="sf-spinner" /><span className="text-sub text-sm">Loading jobs…</span></div>
        ) : jobs.length === 0 ? (
          <div className="glass-card p-10 flex flex-col items-center justify-center text-center" style={{ minHeight: "140px" }}>
            <p className="text-sub text-sm">{jobSearch ? `No jobs match "${jobSearch}".` : "No jobs yet."}</p>
            {!jobSearch && <p className="text-dim text-xs mt-1">Click <span className="text-white/40">+ Create Job</span> to publish the first one.</p>}
          </div>
        ) : (
          <>
            <div className="glass-card overflow-hidden" style={{ border: "1px solid rgba(255,255,255,0.07)" }}>
              {/* Header */}
              <div style={{ ...rowStyle, paddingTop: "0.65rem", paddingBottom: "0.65rem", borderBottom: "1px solid rgba(255,255,255,0.07)", background: "rgba(255,255,255,0.015)" }}>
                <span style={{ ...JC.title,      ...headerLabel }}>Title</span>
                <span style={{ ...JC.language,   ...headerLabel }}>Language</span>
                <span style={{ ...JC.difficulty, ...headerLabel }}>Difficulty</span>
                <span style={{ ...JC.xp,         ...headerLabel }}>XP</span>
                <span style={{ ...JC.author,     ...headerLabel }}>Author</span>
                <span style={{ ...JC.actions,    ...headerLabel }}>Actions</span>
              </div>
              {/* Rows */}
              {jobs.map((job, i) => (
                <div key={job.id} style={{ ...rowStyle, paddingTop: "0.9rem", paddingBottom: "0.9rem", borderBottom: i < jobs.length - 1 ? "1px solid rgba(255,255,255,0.05)" : "none", transition: "background 0.15s" }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(255,255,255,0.025)")}
                  onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}>
                  <div style={{ ...JC.title, minWidth: 0 }}>
                    <p className="text-white text-sm font-semibold truncate">{job.title}</p>
                    <p className="text-dim text-xs mt-0.5">{new Date(job.created_at).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}</p>
                  </div>
                  <div style={JC.language}>
                    <span className="text-xs font-medium" style={{ fontFamily: "var(--font-heading)", letterSpacing: "0.05em", color: "rgba(255,255,255,0.682)" }}>{LANG_LABELS[job.language] ?? job.language}</span>
                  </div>
                  <div style={{ ...JC.difficulty, display: "flex", justifyContent: "center" }}>
                    <DiffBadge difficulty={job.difficulty} />
                  </div>
                  <div style={JC.xp}><span className="text-green font-bold text-sm">{job.xp_reward}</span></div>
                  <div style={{ ...JC.author, minWidth: 0 }}><span className="text-sub text-xs truncate block">{job.author ?? "—"}</span></div>
                  <div style={{ ...JC.actions, display: "flex", gap: "0.5rem", justifyContent: "flex-end" }}>
                    <button className="sf-btn-ghost" style={{ width: "auto", padding: "0.28rem 0.65rem", fontSize: "0.692rem" }} onClick={() => navigate(`/admin/jobs/${job.id}/edit`)}>Edit</button>
                    <button onClick={() => setDeleteQ({ id: job.id, title: job.title })}
                      style={{ padding: "0.28rem 0.65rem", borderRadius: "0.375rem", border: "1px solid var(--color-red-border)", background: "transparent", color: "rgba(248,113,113,0.705)", fontFamily: "var(--font-heading)", fontSize: "0.692rem", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", cursor: "pointer", transition: "all 0.15s" }}
                      onMouseEnter={(e) => { e.currentTarget.style.color = "var(--color-red-bright)"; e.currentTarget.style.borderColor = "var(--color-red-border)"; e.currentTarget.style.background = "var(--color-red-dim)"; }}
                      onMouseLeave={(e) => { e.currentTarget.style.color = "rgba(248,113,113,0.65)"; e.currentTarget.style.borderColor = "var(--color-red-border)"; e.currentTarget.style.background = "transparent"; }}>
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between mt-3 flex-wrap gap-3">
              <p className="text-dim text-xs">
                {jobSearch ? `${jobTotal} matching job${jobTotal !== 1 ? "s" : ""}` : `${jobTotal} job${jobTotal !== 1 ? "s" : ""} total`}
                {jobPages > 1 && ` · page ${jobPage} of ${jobPages}`}
              </p>
              <Pagination page={jobPage} totalPages={jobPages} onChange={setJobPage} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
