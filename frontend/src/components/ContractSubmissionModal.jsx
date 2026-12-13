import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Modal from "./Modal";
import ContractTestResults from "./ContractTestResults";

/* Detail view for one Contract submission — the submitted code plus the
   stored per-test report. `load(id)` picks the endpoint: the owner's
   /profile/me/… route or the staff-only /admin/… route. `showUser` adds the
   submitter link in the title bar (admin/staff contexts). */

const DIFF_COLOR = {
  junior: "var(--color-green)",
  mid:    "var(--color-amber)",
  senior: "var(--color-red-bright)",
};

const metaStyle = {
  fontFamily: "var(--font-heading)", fontSize: "0.653rem", fontWeight: 700,
  letterSpacing: "0.08em", textTransform: "uppercase", flexShrink: 0,
};

export function PassPill({ passed, small = false }) {
  return (
    <span style={{
      flexShrink: 0, padding: small ? "0.15rem 0.45rem" : "0.18rem 0.5rem", borderRadius: "3px",
      fontFamily: "var(--font-heading)", fontSize: small ? "0.614rem" : "0.627rem", fontWeight: 700,
      letterSpacing: "0.08em", textTransform: "uppercase",
      background: passed ? "var(--color-green-dim)" : "var(--color-red-dim)",
      color:      passed ? "var(--color-green)"     : "var(--color-red-bright)",
      border:     `1px solid ${passed ? "var(--color-green-border)" : "var(--color-red-border)"}`,
    }}>
      {passed ? "Pass" : "Fail"}
    </span>
  );
}

export default function ContractSubmissionModal({ submissionId, load, onClose, showUser = false }) {
  const [detail,  setDetail]  = useState(null);
  const [error,   setError]   = useState(null);

  useEffect(() => {
    let cancelled = false;
    setDetail(null);
    setError(null);
    load(submissionId)
      .then((d) => { if (!cancelled) setDetail(d); })
      .catch(() => { if (!cancelled) setError("Could not load submission."); });
    return () => { cancelled = true; };
  }, [submissionId, load]);

  return (
    <Modal onClose={onClose} labelledBy="contract-sub-title">
      <div className="term-window" style={{ width: "100%", maxWidth: "860px", maxHeight: "90vh", display: "flex", flexDirection: "column" }}>
        <div className="term-bar">
          <span className="term-dot term-dot--red" />
          <span className="term-dot term-dot--yellow" />
          <span className="term-dot term-dot--green" />
          <span id="contract-sub-title" className="term-title">
            {detail ? `contract // ${detail.contract_title}` : "loading…"}
          </span>
          <button
            onClick={onClose}
            aria-label="Close"
            style={{ background: "none", border: "none", color: "var(--color-text-tertiary)", cursor: "pointer", fontSize: "1rem", lineHeight: 1, padding: "0 0.2rem", flexShrink: 0 }}
            onMouseEnter={(e) => (e.currentTarget.style.color = "var(--color-text)")}
            onMouseLeave={(e) => (e.currentTarget.style.color = "var(--color-text-tertiary)")}
          >
            ✕
          </button>
        </div>

        {error ? (
          <div style={{ padding: "3rem", textAlign: "center", color: "var(--color-red-bright)", fontSize: "0.835rem" }}>{error}</div>
        ) : !detail ? (
          <div style={{ padding: "3rem", textAlign: "center", color: "var(--color-text-tertiary)", fontFamily: "var(--font-heading)", fontSize: "0.783rem" }}>
            Retrieving submission…
          </div>
        ) : (
          <>
            {/* Meta row */}
            <div style={{ padding: "0.6rem 1.4rem", borderBottom: "1px solid var(--color-border-2)", display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
              {showUser && (
                <>
                  <Link to={`/users/${detail.user_id}`} onClick={onClose}
                    style={{ fontFamily: "var(--font-heading)", fontSize: "0.783rem", fontWeight: 700, color: "var(--color-green)", textDecoration: "none" }}>
                    {detail.username}
                  </Link>
                  <span style={{ color: "var(--color-text-faint)" }}>→</span>
                </>
              )}
              <Link to={`/contracts/${detail.contract_id}`} onClick={onClose}
                style={{ fontFamily: "var(--font-heading)", fontSize: "0.802rem", fontWeight: 700, color: "var(--color-text-secondary)", textDecoration: "none", flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {detail.contract_title}
              </Link>
              {detail.topic && <span style={{ ...metaStyle, color: "var(--color-blue)" }}>{detail.topic}</span>}
              <span style={{ ...metaStyle, color: DIFF_COLOR[detail.difficulty] ?? "var(--color-text-tertiary)" }}>{detail.difficulty}</span>
              <PassPill passed={detail.all_passed} />
              <span style={{ fontSize: "0.692rem", color: "var(--color-text-faint)", flexShrink: 0 }}>
                {new Date(detail.submitted_at).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" })}
              </span>
            </div>

            <div style={{ overflowY: "auto", flex: 1, padding: "0.85rem 1.4rem 1.2rem", display: "flex", flexDirection: "column", gap: "1.1rem" }}>
              {detail.test_results && (
                <ContractTestResults result={detail.test_results} title="Graded run (public + hidden)" />
              )}
              <div>
                <p style={{ fontFamily: "var(--font-heading)", fontSize: "0.672rem", fontWeight: 700, color: "var(--color-text-tertiary)", marginBottom: "0.55rem" }}>
                  // submitted_code
                </p>
                <pre style={{
                  margin: 0, padding: "1rem 1.1rem",
                  background: "rgba(0,0,0,0.4)", borderRadius: "4px",
                  border: "1px solid var(--color-border-2)",
                  fontFamily: "var(--font-heading)", fontSize: "0.816rem",
                  color: "var(--color-text-secondary)", lineHeight: 1.7,
                  overflowX: "auto", whiteSpace: "pre", tabSize: 4,
                }}>
                  {detail.solution_code}
                </pre>
              </div>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
