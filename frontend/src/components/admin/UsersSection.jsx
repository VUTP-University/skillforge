import { useCallback, useEffect, useRef, useState } from "react";
import Pagination from "../Pagination";
import { useAuth } from "../../context/AuthContext";
import { banUser, deleteAdminUser, getAdminUsers, unbanUser, updateUserRole } from "../../services/userService";
import { BanModal, DeleteModal, PAGE_SIZE, ROLE_META, RoleBadge, RoleModal, SearchInput, headerLabel, rowStyle } from "./adminUi";

export default function UsersSection() {
  const { user: self } = useAuth();

  const [users, setUsers]                   = useState([]);  // current page
  const [usersLoading, setUL]               = useState(true);
  const [userSearchInput, setUserSearchInput] = useState("");
  const [userSearch, setUserSearch]         = useState("");  // debounced
  const [userPage, setUserPage]             = useState(1);
  const [userTotal, setUserTotal]           = useState(0);
  const [userPages, setUserPages]           = useState(1);
  const [roleCounts, setRoleCounts]         = useState({ admin: 0, moderator: 0, user: 0 });
  const [deleteUser_, setDeleteU]   = useState(null);
  const [deletingU, setDeletingU]   = useState(false);
  const [roleTarget, setRoleTarget] = useState(null);  // { user, selectedRole }
  const [savingRole, setSavingRole] = useState(false);
  const [banTarget, setBanTarget]   = useState(null);  // user pending ban
  const [banReason, setBanReason]   = useState("");
  const [banningU, setBanningU]     = useState(false);
  const [unbanningId, setUnbanningId] = useState(null);
  const userSearchDebounce = useRef(null);

  function handleUserSearch(v) {
    setUserSearchInput(v);
    clearTimeout(userSearchDebounce.current);
    userSearchDebounce.current = setTimeout(() => { setUserSearch(v); setUserPage(1); }, 300);
  }

  const fetchUsers = useCallback(() => {
    setUL(true);
    const params = { page: userPage, per_page: PAGE_SIZE };
    if (userSearch) params.search = userSearch;
    getAdminUsers(params)
      .then((d) => { setUsers(d.items); setUserTotal(d.total); setUserPages(d.pages); setRoleCounts(d.role_counts); })
      .catch(() => { setUsers([]); setUserTotal(0); setUserPages(1); })
      .finally(() => setUL(false));
  }, [userPage, userSearch]);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  /* ── User delete ── */
  async function confirmUserDelete() {
    if (!deleteUser_) return;
    setDeletingU(true);
    try { await deleteAdminUser(deleteUser_.id); setDeleteU(null); fetchUsers(); }
    finally { setDeletingU(false); }
  }

  /* ── Role change ── */
  async function confirmRoleChange() {
    if (!roleTarget) return;
    setSavingRole(true);
    try {
      await updateUserRole(roleTarget.user.id, roleTarget.selectedRole);
      setRoleTarget(null);
      fetchUsers();
    } finally {
      setSavingRole(false);
    }
  }

  /* ── Ban / unban ── */
  async function confirmBan() {
    if (!banTarget || !banReason.trim()) return;
    setBanningU(true);
    try {
      await banUser(banTarget.id, banReason.trim());
      setBanTarget(null);
      setBanReason("");
      fetchUsers();
    } finally {
      setBanningU(false);
    }
  }

  async function handleUnban(userId) {
    setUnbanningId(userId);
    try {
      await unbanUser(userId);
      fetchUsers();
    } finally {
      setUnbanningId(null);
    }
  }

  /* ── User column widths ── */
  const UC = { identity: { flex: "2 1 0", minWidth: 0 }, role: { flex: "1 0 110px", textAlign: "center" }, joined: { flex: "1 0 100px" }, actions: { flex: "0 0 230px", textAlign: "right" } };

  return (
    <div className="space-y-6">
      {/* ── User delete modal ── */}
      {deleteUser_ && (
        <DeleteModal
          title="Delete User?"
          body={<>Account <span className="text-white">{deleteUser_.username}</span> will be permanently removed. This cannot be undone.</>}
          onConfirm={confirmUserDelete} onCancel={() => !deletingU && setDeleteU(null)} busy={deletingU}
        />
      )}

      {/* ── Ban modal ── */}
      {banTarget && (
        <BanModal
          target={banTarget}
          reason={banReason}
          onReasonChange={setBanReason}
          onConfirm={confirmBan}
          onCancel={() => { if (!banningU) { setBanTarget(null); setBanReason(""); } }}
          busy={banningU}
        />
      )}

      {/* ── Role change modal ── */}
      {roleTarget && (
        <RoleModal
          target={roleTarget.user}
          selectedRole={roleTarget.selectedRole}
          onRoleSelect={(r) => setRoleTarget((prev) => ({ ...prev, selectedRole: r }))}
          onConfirm={confirmRoleChange}
          onCancel={() => !savingRole && setRoleTarget(null)}
          busy={savingRole}
        />
      )}

      <div>
        {/* Toolbar */}
        <div className="flex items-center gap-3 mb-4 flex-wrap">
          <div className="section-divider" style={{ flex: 1, minWidth: "180px", marginBottom: 0 }}><h2>User Management</h2></div>
          <SearchInput value={userSearchInput} onChange={handleUserSearch} placeholder="Search users…" />
        </div>

        {/* Mini stats */}
        {!usersLoading && userTotal > 0 && (
          <div className="grid grid-cols-4 gap-3 mb-4">
            {[
              { label: "Total",      value: userTotal,                   color: "rgba(255,255,255,0.682)" },
              { label: "Admins",     value: roleCounts.admin     ?? 0,   color: ROLE_META.admin.color     },
              { label: "Moderators", value: roleCounts.moderator ?? 0,   color: ROLE_META.moderator.color },
              { label: "Users",      value: roleCounts.user      ?? 0,   color: ROLE_META.user.color      },
            ].map((s) => (
              <div key={s.label} className="glass-card p-4 text-center">
                <p className="font-bold text-xl" style={{ color: s.color }}>{s.value}</p>
                <p className="text-dim text-xs mt-0.5" style={{ fontFamily: "var(--font-heading)", letterSpacing: "0.08em", textTransform: "uppercase" }}>{s.label}</p>
              </div>
            ))}
          </div>
        )}

        {usersLoading && users.length === 0 ? (
          <div className="flex items-center justify-center gap-3 py-16"><div className="sf-spinner" /><span className="text-sub text-sm">Loading users…</span></div>
        ) : users.length === 0 ? (
          <div className="glass-card p-10 flex flex-col items-center justify-center text-center" style={{ minHeight: "140px" }}>
            <p className="text-sub text-sm">{userSearch ? `No users match "${userSearch}".` : "No users found."}</p>
          </div>
        ) : (
          <>
            <div className="glass-card overflow-hidden" style={{ border: "1px solid rgba(255,255,255,0.07)" }}>
              {/* Header */}
              <div style={{ ...rowStyle, paddingTop: "0.65rem", paddingBottom: "0.65rem", borderBottom: "1px solid rgba(255,255,255,0.07)", background: "rgba(255,255,255,0.015)" }}>
                <span style={{ ...UC.identity, ...headerLabel }}>User</span>
                <span style={{ ...UC.role,     ...headerLabel }}>Role</span>
                <span style={{ ...UC.joined,   ...headerLabel }}>Joined</span>
                <span style={{ ...UC.actions,  ...headerLabel }}>Actions</span>
              </div>

              {/* Rows */}
              {users.map((u, i) => {
                const isSelf = u.id === self?.id;
                return (
                  <div key={u.id}
                    style={{ ...rowStyle, paddingTop: "0.85rem", paddingBottom: "0.85rem", borderBottom: i < users.length - 1 ? "1px solid rgba(255,255,255,0.05)" : "none", transition: "background 0.15s" }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(255,255,255,0.025)")}
                    onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}>

                    {/* Identity */}
                    <div style={{ ...UC.identity, display: "flex", alignItems: "center", gap: "0.75rem", minWidth: 0 }}>
                      <div className="avatar-initials" style={{ width: "2rem", height: "2rem", fontSize: "0.802rem", flexShrink: 0 }}>
                        {u.username[0].toUpperCase()}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <p className="text-white text-sm font-semibold truncate">
                          {u.username}
                          {isSelf && <span className="ml-2 text-green" style={{ fontSize: "0.738rem", fontFamily: "var(--font-heading)", letterSpacing: "0.06em" }}>(you)</span>}
                          {u.is_banned && (
                            <span className="badge ml-2" style={{ background: "var(--color-red-dim)", borderColor: "var(--color-red-border)", color: "var(--color-red-bright)" }}>
                              Banned
                            </span>
                          )}
                        </p>
                        <p className="text-dim text-xs truncate">{u.email}</p>
                      </div>
                    </div>

                    {/* Role */}
                    <div style={{ ...UC.role, display: "flex", justifyContent: "center" }}>
                      <RoleBadge role={u.role} />
                    </div>

                    {/* Joined */}
                    <div style={UC.joined}>
                      <span className="text-sub text-xs">
                        {new Date(u.created_at).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}
                      </span>
                    </div>

                    {/* Actions */}
                    <div style={{ ...UC.actions, display: "flex", gap: "0.5rem", justifyContent: "flex-end" }}>
                      <button
                        disabled={isSelf}
                        onClick={() => !isSelf && setRoleTarget({ user: u, selectedRole: u.role })}
                        className="sf-btn-ghost"
                        style={{ width: "auto", padding: "0.28rem 0.65rem", fontSize: "0.692rem", opacity: isSelf ? 0.3 : 1, cursor: isSelf ? "not-allowed" : "pointer" }}>
                        Change Role
                      </button>
                      {u.is_banned ? (
                        <button
                          disabled={isSelf || unbanningId === u.id}
                          onClick={() => !isSelf && handleUnban(u.id)}
                          className="sf-btn-ghost"
                          style={{ width: "auto", padding: "0.28rem 0.65rem", fontSize: "0.692rem", opacity: (isSelf || unbanningId === u.id) ? 0.3 : 1, cursor: (isSelf || unbanningId === u.id) ? "not-allowed" : "pointer" }}>
                          {unbanningId === u.id ? "Unbanning…" : "Unban"}
                        </button>
                      ) : (
                        <button
                          disabled={isSelf}
                          onClick={() => !isSelf && setBanTarget(u)}
                          style={{ padding: "0.28rem 0.65rem", borderRadius: "0.375rem", border: "1px solid var(--color-amber-border)", background: "transparent", color: "var(--color-amber)", fontFamily: "var(--font-heading)", fontSize: "0.692rem", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", cursor: isSelf ? "not-allowed" : "pointer", opacity: isSelf ? 0.3 : 1, transition: "all 0.15s" }}>
                          Ban
                        </button>
                      )}
                      <button
                        disabled={isSelf}
                        onClick={() => !isSelf && setDeleteU({ id: u.id, username: u.username })}
                        style={{ padding: "0.28rem 0.65rem", borderRadius: "0.375rem", border: "1px solid var(--color-red-border)", background: "transparent", color: "rgba(248,113,113,0.705)", fontFamily: "var(--font-heading)", fontSize: "0.692rem", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", transition: "all 0.15s", opacity: isSelf ? 0.3 : 1, cursor: isSelf ? "not-allowed" : "pointer" }}
                        onMouseEnter={(e) => { if (!isSelf) { e.currentTarget.style.color = "var(--color-red-bright)"; e.currentTarget.style.borderColor = "var(--color-red-border)"; e.currentTarget.style.background = "var(--color-red-dim)"; }}}
                        onMouseLeave={(e) => { e.currentTarget.style.color = "rgba(248,113,113,0.65)"; e.currentTarget.style.borderColor = "var(--color-red-border)"; e.currentTarget.style.background = "transparent"; }}>
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between mt-3 flex-wrap gap-3">
              <p className="text-dim text-xs">
                {userSearch ? `${userTotal} matching user${userTotal !== 1 ? "s" : ""}` : `${userTotal} user${userTotal !== 1 ? "s" : ""} total`}
                {userPages > 1 && ` · page ${userPage} of ${userPages}`}
              </p>
              <Pagination page={userPage} totalPages={userPages} onChange={setUserPage} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
