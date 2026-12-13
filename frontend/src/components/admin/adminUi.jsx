import Modal from "../Modal";

/* Shared constants + building blocks for the admin dashboard sections. */

export const PAGE_SIZE = 10;

export const LANG_LABELS = {
  python: "Python", javascript: "JavaScript", java: "Java", csharp: "C#", cpp: "C++",
};

export const DIFF_META = {
  junior: { label: "Junior", color: "var(--color-green)", border: "var(--color-green-border)",  bg: "var(--color-green-dim)"  },
  mid:    { label: "Mid",    color: "var(--color-amber)", border: "var(--color-amber-border)",  bg: "var(--color-amber-dim)"  },
  senior: { label: "Senior", color: "var(--color-red-bright)", border: "var(--color-red-border)", bg: "var(--color-red-dim)" },
};

export const ROLE_META = {
  admin:     { label: "Admin",     color: "var(--color-red-bright)", border: "var(--color-red-border)", bg: "var(--color-red-dim)" },
  moderator: { label: "Moderator", color: "var(--gem-csharp)", border: "rgba(177,140,255,0.30)", bg: "rgba(177,140,255,0.09)" },
  user:      { label: "User",      color: "var(--color-text-secondary)", border: "rgba(255,255,255,0.15)", bg: "rgba(255,255,255,0.05)" },
};

export const ALL_ROLES = ["user", "moderator", "admin"];

export function StatCard({ label, value, icon }) {
  return (
    <div className="glass-card p-5 flex items-center gap-4">
      <div style={{
        width: "2.25rem", height: "2.25rem", flexShrink: 0,
        borderRadius: "0.65rem",
        background: "var(--color-green-dim)", border: "1px solid var(--color-green-border)",
        display: "flex", alignItems: "center", justifyContent: "center",
      }}>
        {icon}
      </div>
      <div>
        <p className="text-sub text-xs" style={{ fontFamily: "var(--font-heading)", letterSpacing: "0.08em", textTransform: "uppercase" }}>
          {label}
        </p>
        <p className="text-white font-bold text-xl mt-0.5">{value}</p>
      </div>
    </div>
  );
}

export function DiffBadge({ difficulty }) {
  const m = DIFF_META[difficulty] ?? DIFF_META.junior;
  return <span className="badge" style={{ background: m.bg, borderColor: m.border, color: m.color }}>{m.label}</span>;
}

export function RoleBadge({ role }) {
  const m = ROLE_META[role] ?? ROLE_META.user;
  return <span className="badge" style={{ background: m.bg, borderColor: m.border, color: m.color }}>{m.label}</span>;
}

export function SearchInput({ value, onChange, placeholder }) {
  return (
    <div style={{ position: "relative", flex: "1 1 220px", maxWidth: "340px" }}>
      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"
        style={{ position: "absolute", left: "0.75rem", top: "50%", transform: "translateY(-50%)", color: "var(--color-text-faint)", pointerEvents: "none" }}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
      </svg>
      <input
        type="text" className="sf-input" placeholder={placeholder}
        value={value} onChange={(e) => onChange(e.target.value)}
        style={{ paddingLeft: "2.25rem", paddingTop: "0.5rem", paddingBottom: "0.5rem" }}
      />
    </div>
  );
}

export function DeleteModal({ title, body, onConfirm, onCancel, busy }) {
  return (
    <Modal onClose={busy ? undefined : onCancel} blur={4} dim={0.65} padding="1.5rem">
      <div className="glass-card p-6" style={{ maxWidth: "400px", width: "100%", border: "1px solid var(--color-red-border)" }}>
        <h3 className="text-white font-bold text-base mb-2">{title}</h3>
        <p className="text-sub text-sm mb-5">{body}</p>
        <div className="flex gap-3">
          <button className="sf-btn-ghost" style={{ flex: 1 }} onClick={onCancel} disabled={busy}>Cancel</button>
          <button disabled={busy} onClick={onConfirm}
            style={{ flex: 1, padding: "0.6rem 1rem", borderRadius: "0.5rem", cursor: busy ? "not-allowed" : "pointer", border: "1px solid var(--color-red-border)", background: "var(--color-red-dim)", color: "var(--color-red-bright)", opacity: busy ? 0.6 : 1, fontFamily: "var(--font-heading)", fontSize: "0.738rem", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", transition: "all 0.15s" }}>
            {busy ? "Deleting…" : "Delete"}
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function RoleModal({ target, selectedRole, onRoleSelect, onConfirm, onCancel, busy }) {
  return (
    <Modal onClose={busy ? undefined : onCancel} blur={4} dim={0.65} padding="1.5rem">
      <div className="glass-card p-6" style={{ maxWidth: "380px", width: "100%", border: "1px solid rgba(255,255,255,0.10)" }}>

        {/* User info */}
        <div className="flex items-center gap-3 mb-5">
          <div className="avatar-initials">{target.username[0].toUpperCase()}</div>
          <div>
            <p className="text-white font-semibold text-sm">{target.username}</p>
            <p className="text-sub text-xs">{target.email}</p>
          </div>
        </div>

        <p className="sf-label mb-3">Assign Role</p>

        {/* Role picker */}
        <div className="flex flex-col gap-2 mb-5">
          {ALL_ROLES.map((role) => {
            const m = ROLE_META[role];
            const active = selectedRole === role;
            return (
              <button key={role} type="button" onClick={() => onRoleSelect(role)}
                style={{
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                  padding: "0.65rem 0.875rem", borderRadius: "0.5rem", cursor: "pointer",
                  border: active ? `1px solid ${m.border.replace("0.30", "0.60")}` : "1px solid rgba(255,255,255,0.08)",
                  background: active ? m.bg : "rgba(255,255,255,0.02)",
                  transition: "all 0.15s",
                }}>
                <span style={{ fontFamily: "var(--font-heading)", fontSize: "0.757rem", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: active ? m.color : "rgba(255,255,255,0.45)" }}>
                  {m.label}
                </span>
                {active && (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24" style={{ color: m.color }}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                  </svg>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex gap-3">
          <button className="sf-btn-ghost" style={{ flex: 1 }} onClick={onCancel} disabled={busy}>Cancel</button>
          <button className="sf-btn" disabled={busy || selectedRole === target.role}
            style={{ flex: 1, opacity: (busy || selectedRole === target.role) ? 0.5 : 1 }}
            onClick={onConfirm}>
            {busy ? <><div className="sf-spinner" /> Saving…</> : "Save Role"}
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function BanModal({ target, reason, onReasonChange, onConfirm, onCancel, busy }) {
  return (
    <Modal onClose={busy ? undefined : onCancel} blur={4} dim={0.65} padding="1.5rem">
      <div className="glass-card p-6" style={{ maxWidth: "420px", width: "100%", border: "1px solid var(--color-red-border)" }}>

        {/* User info */}
        <div className="flex items-center gap-3 mb-5">
          <div className="avatar-initials">{target.username[0].toUpperCase()}</div>
          <div>
            <p className="text-white font-semibold text-sm">{target.username}</p>
            <p className="text-sub text-xs">{target.email}</p>
          </div>
        </div>

        <p className="sf-label mb-2">Ban Reason</p>
        <p className="text-sub text-xs mb-3">
          The user will see this reason next time they try to sign in, along with a note to contact support.
        </p>
        <textarea
          className="sf-input"
          style={{ minHeight: "90px", resize: "vertical" }}
          placeholder="e.g. Repeated abusive comments on job discussions"
          value={reason}
          onChange={(e) => onReasonChange(e.target.value)}
          autoFocus
        />

        <div className="flex gap-3 mt-5">
          <button className="sf-btn-ghost" style={{ flex: 1 }} onClick={onCancel} disabled={busy}>Cancel</button>
          <button disabled={busy || !reason.trim()} onClick={onConfirm}
            style={{ flex: 1, padding: "0.6rem 1rem", borderRadius: "0.5rem", cursor: (busy || !reason.trim()) ? "not-allowed" : "pointer", border: "1px solid var(--color-red-border)", background: "var(--color-red-dim)", color: "var(--color-red-bright)", opacity: (busy || !reason.trim()) ? 0.6 : 1, fontFamily: "var(--font-heading)", fontSize: "0.738rem", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", transition: "all 0.15s" }}>
            {busy ? "Banning…" : "Ban User"}
          </button>
        </div>
      </div>
    </Modal>
  );
}

export const rowStyle    = { display: "flex", alignItems: "center", gap: "1rem", padding: "0 1.25rem" };
export const headerLabel = { fontFamily: "var(--font-heading)", fontSize: "0.692rem", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--color-text-tertiary)" };

/* Pill-style toggle group (used for Jobs | Contracts and similar). */
export function SegmentedTabs({ options, value, onChange, ariaLabel }) {
  return (
    <div role="tablist" aria-label={ariaLabel} className="admin-segmented">
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          type="button"
          aria-selected={value === o.value}
          className={`admin-segmented-btn${value === o.value ? " is-active" : ""}`}
          onClick={() => onChange?.(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
