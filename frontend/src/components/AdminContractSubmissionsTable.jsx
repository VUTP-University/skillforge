import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Pagination from "./Pagination";
import ContractSubmissionModal, { PassPill } from "./ContractSubmissionModal";
import { getAdminContractSubmission, getAdminContractSubmissions } from "../services/userService";

/* Every user's Contract submissions (admin + moderator) — the contract
   counterpart of AdminSubmissionsTable. */

const PAGE_SIZE = 20;
const GRID = "minmax(0,1.3fr) minmax(0,2fr) minmax(0,1fr) 80px 70px 110px 72px";
const DIFF_COLOR = { junior: "var(--color-green)", mid: "var(--color-amber)", senior: "var(--color-red-bright)" };
const RUN_STATUS_LABEL = { import_error: "IMPORT ERR", timeout: "TIMEOUT", crash: "CRASH" };

const headStyle = {
  fontFamily: "var(--font-heading)", fontSize: "0.627rem", fontWeight: 700,
  letterSpacing: "0.10em", textTransform: "uppercase", color: "var(--color-text-faint)",
};

export default function AdminContractSubmissionsTable() {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [page,    setPage]    = useState(1);
  const [search,  setSearch]  = useState("");
  const [status,  setStatus]  = useState("");   // "" | "true" | "false"
  const [openId,  setOpenId]  = useState(null);
  const debounce = useRef(null);

  function onSearch(value) {
    clearTimeout(debounce.current);
    debounce.current = setTimeout(() => { setSearch(value.trim()); setPage(1); }, 350);
  }

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const params = { page, per_page: PAGE_SIZE };
    if (search) params.search     = search;
    if (status) params.all_passed = status;
    getAdminContractSubmissions(params)
      .then((d) => { if (!cancelled) setData(d); })
      .catch(() => { if (!cancelled) setData({ items: [], total: 0, pages: 1 }); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [page, search, status]);

  const total = data?.total ?? 0;
  const pages = data?.pages ?? 1;
  const items = data?.items ?? [];

  return (
    <>
      <div className="flex items-center justify-between gap-4 flex-wrap mb-4">
        <div className="section-divider" style={{ flex: 1, minWidth: "200px", marginBottom: 0 }}>
          <h2>Contract Submissions</h2>
        </div>
        <p className="text-dim text-xs" style={{ flexShrink: 0 }}>
          {total.toLocaleString()} run{total !== 1 ? "s" : ""}
        </p>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap mb-4">
        <div style={{ position: "relative", flex: "1 1 220px", maxWidth: "320px" }}>
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"
            style={{ position: "absolute", left: "0.75rem", top: "50%", transform: "translateY(-50%)", color: "var(--color-text-faint)", pointerEvents: "none" }}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
          </svg>
          <input
            type="text" className="sf-input" placeholder="Search user, contract or topic…"
            onChange={(e) => onSearch(e.target.value)}
            style={{ paddingLeft: "2.25rem", paddingTop: "0.5rem", paddingBottom: "0.5rem" }}
          />
        </div>
        <div className="flex gap-1">
          {[["", "All"], ["true", "Passed"], ["false", "Failed"]].map(([val, label]) => {
            const active = status === val;
            const red = val === "false";
            return (
              <button
                key={val}
                onClick={() => { setStatus(val); setPage(1); }}
                style={{
                  fontFamily: "var(--font-heading)", fontSize: "0.692rem", fontWeight: 700,
                  letterSpacing: "0.07em", textTransform: "uppercase",
                  padding: "0.38rem 0.75rem", borderRadius: "6px", border: "1px solid",
                  borderColor: active ? (red ? "var(--color-red-border)" : "var(--color-green-border)") : "rgba(255,255,255,0.10)",
                  background:  active ? (red ? "var(--color-red-dim)" : "var(--color-green-dim)") : "transparent",
                  color:       active ? (red ? "var(--color-red-bright)" : "var(--color-green)") : "rgba(255,255,255,0.40)",
                  cursor: "pointer", transition: "all 0.15s",
                }}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Table */}
      <div className="glass-card" style={{ padding: 0, overflow: "hidden" }}>
        <div style={{
          display: "grid", gridTemplateColumns: GRID, gap: "0.5rem",
          padding: "0.5rem 1rem 0.5rem 1.1rem",
          borderBottom: "1px solid rgba(255,255,255,0.06)", background: "rgba(255,255,255,0.02)",
        }}>
          {["User", "Contract", "Topic", "Score", "Status", "Date", ""].map((h, i) => <span key={i} style={headStyle}>{h}</span>)}
        </div>

        {loading && !data ? (
          <div className="flex items-center justify-center gap-3 py-12">
            <div className="sf-spinner" />
            <span className="text-sub text-sm">Loading…</span>
          </div>
        ) : items.length === 0 ? (
          <div className="py-14 text-center">
            <p className="text-sub text-sm">{(search || status) ? "No contract submissions match your filters." : "No contract submissions yet."}</p>
          </div>
        ) : items.map((s, i) => {
          const passed = s.passed ?? 0;
          const runTotal = s.total ?? 0;
          const scoreColor = s.all_passed ? "var(--color-green)" : (passed > 0 ? "#fb923c" : "var(--color-red-bright)");
          return (
            <div
              key={s.id}
              style={{
                display: "grid", gridTemplateColumns: GRID, gap: "0.5rem", alignItems: "center",
                padding: "0.55rem 1rem 0.55rem 0.85rem",
                borderTop: i === 0 ? "none" : "1px solid rgba(255,255,255,0.04)",
                borderLeft: `3px solid ${s.all_passed ? "var(--color-green-border)" : "var(--color-red-border)"}`,
                transition: "background 0.10s",
              }}
              onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(255,255,255,0.018)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
            >
              <Link to={`/users/${s.user_id}`}
                style={{ fontFamily: "var(--font-heading)", fontSize: "0.783rem", fontWeight: 700, color: "var(--color-green)", textDecoration: "none", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {s.username}
              </Link>
              <Link to={`/contracts/${s.contract_id}`}
                style={{ fontFamily: "var(--font-heading)", fontSize: "0.783rem", fontWeight: 600, color: "rgba(255,255,255,0.736)", textDecoration: "none", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {s.contract_title}
                <span style={{ marginLeft: "0.45rem", fontSize: "0.614rem", letterSpacing: "0.07em", textTransform: "uppercase", color: DIFF_COLOR[s.difficulty] }}>
                  {s.difficulty}
                </span>
              </Link>
              <span style={{ fontFamily: "var(--font-heading)", fontSize: "0.64rem", fontWeight: 700, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--color-blue)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {s.topic ?? "—"}
              </span>
              <span style={{ fontFamily: "var(--font-heading)", fontSize: "0.738rem", fontWeight: 700, color: scoreColor }}>
                {runTotal > 0 ? `${passed}/${runTotal}` : (RUN_STATUS_LABEL[s.status] ?? "—")}
              </span>
              <span><PassPill passed={s.all_passed} small /></span>
              <span style={{ fontSize: "0.692rem", color: "var(--color-text-faint)" }}>
                {new Date(s.submitted_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
              </span>
              <button
                onClick={() => setOpenId(s.id)}
                style={{
                  fontFamily: "var(--font-heading)", fontSize: "0.653rem", fontWeight: 700,
                  letterSpacing: "0.07em", textTransform: "uppercase",
                  padding: "0.28rem 0.6rem", borderRadius: "5px",
                  border: "1px solid var(--color-green-border)",
                  background: "var(--color-green-dim)", color: "var(--color-green)",
                  cursor: "pointer", transition: "all 0.15s",
                }}
                onMouseEnter={(e) => { e.currentTarget.style.borderColor = "var(--color-green)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.borderColor = "var(--color-green-border)"; }}
              >
                View
              </button>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between mt-3 flex-wrap gap-3">
        <p className="text-dim text-xs">
          {total > 0
            ? `Showing ${((page - 1) * PAGE_SIZE + 1).toLocaleString()}–${Math.min(page * PAGE_SIZE, total).toLocaleString()} of ${total.toLocaleString()}`
            : "No results"}
          {pages > 1 && ` · page ${page} of ${pages}`}
        </p>
        <Pagination page={page} totalPages={pages} onChange={setPage} />
      </div>

      {openId && (
        <ContractSubmissionModal submissionId={openId} load={getAdminContractSubmission} onClose={() => setOpenId(null)} showUser />
      )}
    </>
  );
}
