import { FileText, LayoutDashboard, LogOut, SquarePen, User } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth";
import Avatar from "./Avatar";

const TITLES = { "/": "Dashboard", "/notes": "My Notes", "/account": "My Account" };

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [stats, setStats] = useState(null);
  const [q, setQ] = useState("");

  // pages call refreshStats() after creating / deleting a note
  const refreshStats = useCallback(() => api("/api/notes/stats").then(setStats).catch(() => {}), []);
  useEffect(() => { refreshStats(); }, [refreshStats]);

  function onSearch(e) {
    e.preventDefault();
    navigate(`/notes?search=${encodeURIComponent(q.trim())}`);
  }

  function onLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  const link = ({ isActive }) => "nav-link" + (isActive ? " active" : "");

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-logo"><SquarePen size={14} /></span>
          MyDesk
        </div>
        <nav className="nav">
          <NavLink to="/" end className={link}><LayoutDashboard size={16} /> Dashboard</NavLink>
          <NavLink to="/notes" className={link}>
            <FileText size={16} /> My Notes
            <span className="badge">{stats ? stats.total : 0}</span>
          </NavLink>
          <NavLink to="/account" className={link}><User size={16} /> My Account</NavLink>
        </nav>
        <div className="sidebar-foot">
          <Link to="/account" className="user-chip" title="Open My Account">
            <Avatar user={user} size={28} />
            <div className="user-meta">
              <strong>{user.full_name}</strong>
              <span>{user.email}</span>
            </div>
          </Link>
          <button className="nav-link logout" onClick={onLogout}><LogOut size={16} /> Logout</button>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <h1 className="topbar-title">{TITLES[pathname] || ""}</h1>
          <form className="topbar-search" onSubmit={onSearch}>
            <input
              className="input"
              placeholder="Search notes…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              aria-label="Search notes"
            />
          </form>
          <Link to="/account" className="topbar-user" title="Open My Account">
            <Avatar user={user} size={24} />
            <span>{user.full_name}</span>
          </Link>
        </header>
        <main className="content">
          <Outlet context={{ stats, refreshStats }} />
        </main>
      </div>
    </div>
  );
}
