import { FileText, LayoutDashboard, LogOut, SquarePen, User, Users } from "lucide-react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth";
import Avatar from "./Avatar";

const TITLES = { "/admin": "Dashboard", "/admin/users": "Users", "/admin/notes": "Notes", "/admin/account": "My Account" };

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const link = ({ isActive }) => "nav-link" + (isActive ? " active" : "");

  function onLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-logo"><SquarePen size={14} /></span>
          MyDesk <span className="admin-tag">Admin</span>
        </div>
        <nav className="nav">
          <NavLink to="/admin" end className={link}><LayoutDashboard size={16} /> Dashboard</NavLink>
          <NavLink to="/admin/users" className={link}><Users size={16} /> Users</NavLink>
          <NavLink to="/admin/notes" className={link}><FileText size={16} /> Notes</NavLink>
          <NavLink to="/admin/account" className={link}><User size={16} /> My Account</NavLink>
        </nav>
        <div className="sidebar-foot">
          <Link to="/admin/account" className="user-chip" title="Open My Account">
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
          <h1 className="topbar-title">{TITLES[pathname] || "Admin"}</h1>
          <Link to="/admin/account" className="topbar-user" style={{ marginLeft: "auto" }} title="Open My Account">
            <Avatar user={user} size={24} />
            <span>{user.full_name}</span>
          </Link>
        </header>
        <main className="content wide">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
