import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  getAdminUsers,
  updateUserRole,
  deleteAdminUser,
  inviteUser,
  resendInvitation,
  getStoredUser,
} from "../services/auth";
import "./AdminPage.css";

function formatDate(dateStr) {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("de-DE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

const EMPTY_INVITE = { name: "", email: "", role: "user" };

function AdminPage() {
  // Beim Öffnen der Seite lesen, nicht beim App-Start – sonst fehlt der
  // User nach einem Login ohne Seiten-Reload.
  const [user] = useState(getStoredUser);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const [search, setSearch] = useState("");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [invite, setInvite] = useState(EMPTY_INVITE);
  const [inviteError, setInviteError] = useState("");
  const [inviting, setInviting] = useState(false);
  const [resendingId, setResendingId] = useState(null);
  const navigate = useNavigate();

  const loadUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const data = await getAdminUsers();
      setUsers(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.role !== "admin") {
      navigate("/dashboard", { replace: true });
      return;
    }
    loadUsers();
  }, [user, navigate, loadUsers]);

  const closeInvite = () => {
    setInviteOpen(false);
    setInvite(EMPTY_INVITE);
    setInviteError("");
  };

  const handleInvite = async (e) => {
    e.preventDefault();
    setInviteError("");
    setActionError("");
    setNotice("");
    setInviting(true);
    try {
      const { user: created, emailSent } = await inviteUser(invite);
      setUsers((prev) => [created, ...prev]);
      setSearch("");
      closeInvite();
      if (emailSent) {
        setNotice(`Einladung an ${created.email} gesendet.`);
      } else {
        setActionError(
          `${created.email} wurde angelegt, aber die Einladung konnte nicht verschickt werden. Versuche es über „Erneut einladen“.`,
        );
      }
    } catch (err) {
      setInviteError(err.message);
    } finally {
      setInviting(false);
    }
  };

  const handleResend = async (targetUser) => {
    setActionError("");
    setNotice("");
    setResendingId(targetUser.id);
    try {
      await resendInvitation(targetUser.id);
      setNotice(`Einladung an ${targetUser.email} gesendet.`);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setResendingId(null);
    }
  };

  const handleRoleToggle = async (targetUser) => {
    const newRole = targetUser.role === "admin" ? "user" : "admin";
    setActionError("");
    setNotice("");
    try {
      await updateUserRole(targetUser.id, newRole);
      setUsers((prev) =>
        prev.map((u) => (u.id === targetUser.id ? { ...u, role: newRole } : u)),
      );
    } catch (err) {
      setActionError(err.message);
    }
  };

  const handleDelete = async (targetUser) => {
    if (
      !window.confirm(
        `User "${targetUser.email}" wirklich löschen? Alle Bewerbungen werden ebenfalls gelöscht.`,
      )
    )
      return;
    setActionError("");
    setNotice("");
    setDeletingId(targetUser.id);
    try {
      await deleteAdminUser(targetUser.id);
      setUsers((prev) => prev.filter((u) => u.id !== targetUser.id));
    } catch (err) {
      setActionError(err.message);
    } finally {
      setDeletingId(null);
    }
  };

  const totalBewerbungen = users.reduce(
    (sum, u) => sum + (u.bewerbungen_count || 0),
    0,
  );
  const adminCount = users.filter((u) => u.role === "admin").length;
  const query = search.trim().toLowerCase();
  const visibleUsers = users.filter((u) =>
    `${u.name || ""} ${u.email}`.toLowerCase().includes(query),
  );

  return (
    <div className="admin-page">
      <div className="admin-header">
        <button
          className="admin-back-btn"
          onClick={() => navigate("/dashboard")}
        >
          ← Dashboard
        </button>
        <div className="admin-header-title">
          <h1>Admin-Bereich</h1>
          <p>Benutzerverwaltung</p>
        </div>
      </div>

      <div className="admin-stats">
        <div className="admin-stat-card">
          <span className="admin-stat-number">{users.length}</span>
          <span className="admin-stat-label">Registrierte User</span>
        </div>
        <div className="admin-stat-card">
          <span className="admin-stat-number">{adminCount}</span>
          <span className="admin-stat-label">Admins</span>
        </div>
        <div className="admin-stat-card">
          <span className="admin-stat-number">{totalBewerbungen}</span>
          <span className="admin-stat-label">Bewerbungen gesamt</span>
        </div>
      </div>

      {error && <div className="admin-error">{error}</div>}
      {actionError && (
        <div className="admin-error" role="alert">
          {actionError}
        </div>
      )}
      {notice && (
        <div className="admin-notice" role="status">
          {notice}
        </div>
      )}

      <div className="admin-toolbar">
        <input
          type="search"
          className="admin-input"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Name oder E-Mail suchen"
          aria-label="User suchen"
        />
        {!inviteOpen && (
          <button
            type="button"
            className="admin-primary-btn"
            onClick={() => setInviteOpen(true)}
          >
            + User hinzufügen
          </button>
        )}
      </div>

      {inviteOpen && (
        <form
          className="admin-invite"
          onSubmit={handleInvite}
          aria-label="User hinzufügen"
        >
          <p className="admin-invite-hint">
            Der User bekommt eine E-Mail mit einem Link und legt sein Passwort
            selbst fest.
          </p>
          {inviteError && (
            <div className="admin-error" role="alert">
              {inviteError}
            </div>
          )}
          <div className="admin-invite-fields">
            <label>
              E-Mail
              <input
                type="email"
                className="admin-input"
                value={invite.email}
                onChange={(e) =>
                  setInvite((p) => ({ ...p, email: e.target.value }))
                }
                autoComplete="off"
                required
                autoFocus
              />
            </label>
            <label>
              Name (optional)
              <input
                type="text"
                className="admin-input"
                value={invite.name}
                onChange={(e) =>
                  setInvite((p) => ({ ...p, name: e.target.value }))
                }
                autoComplete="off"
                maxLength={100}
              />
            </label>
            <label>
              Rolle
              <select
                className="admin-input"
                value={invite.role}
                onChange={(e) =>
                  setInvite((p) => ({ ...p, role: e.target.value }))
                }
              >
                <option value="user">User</option>
                <option value="admin">Admin</option>
              </select>
            </label>
          </div>
          <div className="admin-invite-buttons">
            <button
              type="button"
              className="admin-back-btn"
              onClick={closeInvite}
              disabled={inviting}
            >
              Abbrechen
            </button>
            <button
              type="submit"
              className="admin-primary-btn"
              disabled={inviting}
            >
              {inviting ? "Wird eingeladen…" : "Einladen"}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="admin-loading">Lade Benutzer…</div>
      ) : (
        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>E-Mail</th>
                <th>Rolle</th>
                <th>Registriert</th>
                <th>Verifiziert</th>
                <th>Bewerbungen</th>
                <th>Aktionen</th>
              </tr>
            </thead>
            <tbody>
              {visibleUsers.length === 0 && query && (
                <tr>
                  <td colSpan={7} className="admin-empty">
                    Keine User gefunden.
                  </td>
                </tr>
              )}
              {visibleUsers.map((u) => (
                <tr
                  key={u.id}
                  className={u.id === user?.id ? "admin-table-row--self" : ""}
                >
                  <td data-label="Name">
                    {u.name || <span className="admin-empty">—</span>}
                  </td>
                  <td data-label="E-Mail">{u.email}</td>
                  <td data-label="Rolle">
                    <span
                      className={`admin-role-badge admin-role-badge--${u.role}`}
                    >
                      {u.role === "admin" ? "Admin" : "User"}
                    </span>
                  </td>
                  <td data-label="Registriert">{formatDate(u.created_at)}</td>
                  <td data-label="Verifiziert">
                    {u.email_verified_at ? (
                      <span className="admin-verified">✓</span>
                    ) : (
                      <span className="admin-unverified">✗</span>
                    )}
                  </td>
                  <td data-label="Bewerbungen">{u.bewerbungen_count}</td>
                  <td data-label="Aktionen" className="admin-actions">
                    <button
                      className="admin-btn admin-btn--stats"
                      onClick={() => navigate(`/admin/users/${u.id}/statistik`)}
                      title="Statistik dieses Users anzeigen"
                    >
                      Statistik
                    </button>
                    {!u.email_verified_at && u.id !== user?.id && (
                      <button
                        className="admin-btn admin-btn--stats"
                        onClick={() => handleResend(u)}
                        disabled={resendingId === u.id}
                        title="Neuen Einladungslink per E-Mail senden"
                      >
                        {resendingId === u.id ? "…" : "Erneut einladen"}
                      </button>
                    )}
                    {u.id !== user?.id ? (
                      <>
                        <button
                          className="admin-btn admin-btn--role"
                          onClick={() => handleRoleToggle(u)}
                          title={
                            u.role === "admin"
                              ? "Zu User degradieren"
                              : "Zum Admin befördern"
                          }
                        >
                          {u.role === "admin" ? "→ User" : "→ Admin"}
                        </button>
                        <button
                          className="admin-btn admin-btn--delete"
                          onClick={() => handleDelete(u)}
                          disabled={deletingId === u.id}
                          title="User löschen"
                        >
                          {deletingId === u.id ? "…" : "Löschen"}
                        </button>
                      </>
                    ) : (
                      <span className="admin-self-label">Du</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default AdminPage;
