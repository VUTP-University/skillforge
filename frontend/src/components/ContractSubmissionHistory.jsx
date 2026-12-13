import { useEffect, useRef, useState } from "react";
import Pagination from "./Pagination";
import ContractSubmissionModal, { PassPill } from "./ContractSubmissionModal";
import { getMyContractSubmissions, getUserContractSubmissions } from "../services/profileService";

/* Contract submission history for a profile page — mirrors the job
   `// submission_history` table. `userId` null = own profile. Rows open the
   detail modal only when `loadDetail` is given (own profile, or staff
   viewing someone else's profile); otherwise the table is read-only. */

const STATUS_FILTERS = [["", "All"], ["true", "Passed"], ["false", "Failed"]];
const GRID = "1fr auto auto auto auto";

const RUN_STATUS_LABEL = { import_error: "IMPORT ERR", timeout: "TIMEOUT", crash: "CRASH" };

export default function ContractSubmissionHistory({ userId = null, loadDetail = null, isOwnProfile = false }) {
  const [subs,     setSubs]     = useState(null);
  const [page,     setPage]     = useState(1);
  const [loading,  setLoading]  = useState(false);
  const [search,   setSearch]   = useState("");
  const [status,   setStatus]   = useState("");
  const [openId,   setOpenId]   = useState(null);
  const searchTimer = useRef(null);
  const searchInput = useRef(null);

  const profileKey = userId ?? "me";

  // Reset when the viewed profile changes
  useEffect(() => {
    setSubs(null);
    setPage(1);
    setSearch("");
    setStatus("");
    setOpenId(null);
    if (searchInput.current) searchInput.current.value = "";
  }, [profileKey]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const filters = {};
    if (search) filters.search     = search;
    if (status) filters.all_passed = status;
    const req = userId == null
      ? getMyContractSubmissions(page, 20, filters)
      : getUserContractSubmissions(userId, page, 20, filters);
    req
      .then((d) => { if (!cancelled) setSubs(d); })
      .catch(() => { if (!cancelled) setSubs({ items: [], total: 0, page: 1, pages: 1, per_page: 20 }); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [profileKey, page, search, status]); // eslint-disable-line react-hooks/exhaustive-deps

  function onSearch(value) {
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => { setSearch(value.trim()); setPage(1); }, 350);
  }

  const filtered = Boolean(search || status);

  return (
    <>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", paddingLeft: "0.25rem" }}>
        <p style={{ fontFamily: "var(--font-heading)", fontSize: "0.718rem", fontWeight: 700, color: "var(--color-blue)", flex: 1 }}>
          {"// contract_submissions"}
          {subs ? ` (${subs.total.toLocaleString()} run${subs.total !== 1 ? "s" : ""})` : ""}
        </p>
        {!loadDetail && (
          <span style={{ fontSize: "0.692rem", color: "var(--color-text-faint)", flexShrink: 0, fontStyle: "italic" }}>
            code hidden
          </span>
        )}
        {subs && subs.pages > 1 && (
          <span style={{ fontFamily: "var(--font-heading)", fontSize: "0.692rem", color: "var(--color-text-faint)", flexShrink: 0 }}>
            page {subs.page} of {subs.pages}
          </span>
        )}
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap" style={{ paddingLeft: "0.25rem" }}>
        <div style={{ position: "relative", flex: "1 1 220px", maxWidth: "320px" }}>
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"
            style={{ position: "absolute", left: "0.75rem", top: "50%", transform: "translateY(-50%)", color: "var(--color-text-faint)", pointerEvents: "none" }}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
          </svg>
          <input
            ref={searchInput}
            type="text" className="sf-input" placeholder="Search contract or topic…"
            onChange={(e) => onSearch(e.target.value)}
            style={{ paddingLeft: "2.25rem", paddingTop: "0.5rem", paddingBottom: "0.5rem" }}
          />
        </div>
        <div className="flex gap-1">
          {STATUS_FILTERS.map(([val, label]) => {
            const active = status === val;
            const tone = val === "false" ? "red" : "green";
            return (
              <button
                key={val}
                onClick={() => { setStatus(val); setPage(1); }}
                style={{
                  fontFamily: "var(--font-heading)", fontSize: "0.692rem", fontWeight: 700,
                  letterSpacing: "0.07em", textTransform: "uppercase",
                  padding: "0.38rem 0.75rem", borderRadius: "6px", border: "1px solid",
                  borderColor: active ? `var(--color-${tone}-border)` : "rgba(255,255,255,0.10)",
                  background:  active ? `var(--color-${tone}-dim)` : "transparent",
                  color:       active ? (tone === "red" ? "var(--color-red-bright)" : "var(--color-green)") : "rgba(255,255,255,0.40)",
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
          display: "grid", gridTemplateColumns: GRID,
          gap: "0.5rem", padding: "0.45rem 1rem 0.45rem 1.25rem",
          borderBottom: "1px solid var(--color-border-2)",
          background: "rgba(111,214,255,0.03)",
        }}>
          {["Contract", "Topic", "Score", "Status", "Date"].map((h) => (
            <span key={h} style={{ fontFamily: "var(--font-heading)", fontSize: "0.653rem", fontWeight: 700, color: "var(--color-text-faint)" }}>{h}</span>
          ))}
        </div>

        {loading && !subs ? (
          <div style={{ padding: "2rem", textAlign: "center", color: "var(--color-text-tertiary)", fontFamily: "var(--font-heading)", fontSize: "0.77rem" }}>
            Loading…
          </div>
        ) : subs && subs.items.length === 0 ? (
          <div style={{ padding: "2.5rem", textAlign: "center" }}>
            <p style={{ fontFamily: "var(--font-heading)", fontSize: "0.802rem", fontWeight: 700, color: "var(--color-text-secondary)", marginBottom: "0.3rem" }}>
              {filtered ? "No matches" : "No contract submissions yet"}
            </p>
            <p style={{ fontSize: "0.783rem", color: "var(--color-text-tertiary)" }}>
              {filtered
                ? "No submissions match your filters."
                : isOwnProfile
                  ? "Take a contract and submit a solution against its hidden tests."
                  : "This user hasn't submitted any contracts yet."}
            </p>
          </div>
        ) : (subs?.items ?? []).map((s, i) => {
          const passed = s.passed ?? 0;
          const total  = s.total ?? 0;
          const scoreColor = s.all_passed ? "var(--color-green)" : (passed > 0 ? "var(--color-amber)" : "var(--color-red-bright)");
          const rowStyle = {
            display: "grid", gridTemplateColumns: GRID,
            gap: "0.5rem", alignItems: "center", width: "100%",
            padding: "0.6rem 1rem 0.6rem 0.85rem",
            borderTop: i === 0 ? "none" : "1px solid rgba(255,255,255,0.04)",
            borderLeft: `3px solid ${s.all_passed ? "var(--color-green-border)" : "var(--color-red-border)"}`,
            background: "transparent", textAlign: "left", transition: "background 0.10s",
            cursor: loadDetail ? "pointer" : "default",
          };
          const cells = (
            <>
              <span style={{ fontFamily: "var(--font-heading)", fontSize: "0.802rem", fontWeight: 700, color: "var(--color-text-secondary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {s.contract_title}
              </span>
              <span style={{ fontFamily: "var(--font-heading)", fontSize: "0.64rem", fontWeight: 700, color: "var(--color-blue)", flexShrink: 0, maxWidth: "8rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {s.topic ?? "—"}
              </span>
              <span style={{ fontFamily: "var(--font-heading)", fontSize: "0.738rem", fontWeight: 700, color: scoreColor, flexShrink: 0, minWidth: "2.8rem", textAlign: "right" }}>
                {total > 0 ? `${passed}/${total}` : (RUN_STATUS_LABEL[s.status] ?? "—")}
              </span>
              <PassPill passed={s.all_passed} />
              <span style={{ fontSize: "0.692rem", color: "var(--color-text-faint)", flexShrink: 0, minWidth: "72px", textAlign: "right" }}>
                {new Date(s.submitted_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
              </span>
            </>
          );
          return loadDetail ? (
            <button
              key={s.id}
              style={rowStyle}
              onClick={() => setOpenId(s.id)}
              onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(111,214,255,0.04)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
            >
              {cells}
            </button>
          ) : (
            <div key={s.id} style={rowStyle}>{cells}</div>
          );
        })}
      </div>

      {subs && subs.pages > 1 && (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "0.75rem", paddingTop: "0.25rem" }}>
          <span style={{ fontSize: "0.718rem", color: "var(--color-text-faint)" }}>
            {((subs.page - 1) * subs.per_page + 1).toLocaleString()}–{Math.min(subs.page * subs.per_page, subs.total).toLocaleString()} of {subs.total.toLocaleString()}
          </span>
          <Pagination page={subs.page} totalPages={subs.pages} onChange={(p) => { if (!loading) setPage(p); }} />
        </div>
      )}

      {openId && loadDetail && (
        <ContractSubmissionModal submissionId={openId} load={loadDetail} onClose={() => setOpenId(null)} showUser={!isOwnProfile} />
      )}
    </>
  );
}
