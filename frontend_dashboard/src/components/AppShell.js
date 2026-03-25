import React, { useEffect, useMemo, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useRole, Roles } from "../state/role";
import { getSocket } from "../realtime/socket";

function roleLabel(role) {
  if (role === Roles.OPERATOR) return "Operator";
  if (role === Roles.SUPERVISOR) return "Supervisor";
  if (role === Roles.MANAGER) return "Manager";
  return role;
}

function defaultPathForRole(role) {
  if (role === Roles.OPERATOR) return "/operator";
  if (role === Roles.SUPERVISOR) return "/supervisor";
  if (role === Roles.MANAGER) return "/manager";
  return "/";
}

function buildNav(role) {
  const base = [
    { to: "/operator", label: "Operator", pill: "Events" },
    { to: "/supervisor", label: "Supervisor", pill: "Live" },
    { to: "/manager", label: "Manager", pill: "Reports" },
  ];

  // All roles can view their own section; supervisors/managers can view lower roles too.
  if (role === Roles.OPERATOR) return base.filter((x) => x.to === "/operator");
  if (role === Roles.SUPERVISOR) return base.filter((x) => x.to !== "/manager");
  return base;
}

// PUBLIC_INTERFACE
export default function AppShell({ title, subtitle, children }) {
  /** Application shell with sidebar + header area. */
  const { role, setRole } = useRole();
  const navigate = useNavigate();
  const location = useLocation();
  const nav = useMemo(() => buildNav(role), [role]);

  const [online, setOnline] = useState(false);

  useEffect(() => {
    const socket = getSocket();
    const onConnect = () => setOnline(true);
    const onDisconnect = () => setOnline(false);

    setOnline(socket.connected);
    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
    };
  }, []);

  return (
    <div className="appShell">
      <aside className="sidebar" aria-label="Sidebar">
        <div className="brand">
          <div className="brandMark" aria-hidden="true" />
          <div className="brandTitle">
            <strong>OEE Dashboard</strong>
            <span>Manufacturing Efficiency</span>
          </div>
        </div>

        <div>
          <div className="navGroupTitle">Navigation</div>
          <nav className="navList" aria-label="Primary">
            {nav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => `navItem ${isActive ? "navItemActive" : ""}`}
              >
                <span>{item.label}</span>
                <span className="pill">{item.pill}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="sidebarFooter">
          <div className="navGroupTitle">Role</div>
          <select
            className="roleSelect"
            value={role}
            onChange={(e) => {
              const next = e.target.value;
              setRole(next);

              // If user is currently on a route they no longer have access to, redirect.
              const allowedPaths = buildNav(next).map((n) => n.to);
              const currentTop = `/${(location.pathname.split("/")[1] || "").toLowerCase()}`;
              const shouldRedirect = !allowedPaths.includes(currentTop);
              if (shouldRedirect) navigate(defaultPathForRole(next), { replace: true });
            }}
            aria-label="Select role"
          >
            <option value={Roles.OPERATOR}>{roleLabel(Roles.OPERATOR)}</option>
            <option value={Roles.SUPERVISOR}>{roleLabel(Roles.SUPERVISOR)}</option>
            <option value={Roles.MANAGER}>{roleLabel(Roles.MANAGER)}</option>
          </select>

          <div className="toast" role="status" aria-live="polite">
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span className={`connectionDot ${online ? "connectionDotOnline" : ""}`} />
              <div>
                <div style={{ fontWeight: 700, fontSize: 13 }}>
                  {online ? "Live connected" : "Offline / reconnecting"}
                </div>
                <div style={{ color: "var(--text-muted)", fontSize: 12 }}>
                  Role: <strong>{roleLabel(role)}</strong>
                </div>
              </div>
            </div>
          </div>

          <button
            className="btn btnGhost"
            onClick={() => navigate(defaultPathForRole(role))}
            type="button"
          >
            Go to my dashboard
          </button>
        </div>
      </aside>

      <main className="main">
        <div className="headerRow">
          <div>
            <h1 className="pageTitle">{title}</h1>
            {subtitle ? <p className="pageSubtitle">{subtitle}</p> : null}
          </div>

          <div className="topRight">
            <span className={`connectionDot ${online ? "connectionDotOnline" : ""}`} />
            <span className="pill">{online ? "Realtime" : "No live data"}</span>
          </div>
        </div>

        {children}
      </main>
    </div>
  );
}
