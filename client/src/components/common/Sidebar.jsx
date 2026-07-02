import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import toast from "react-hot-toast";

const adminLinks = [
  { path: "/admin/dashboard", icon: "ti-layout-dashboard", label: "Dashboard" },
  { path: "/admin/clients", icon: "ti-users", label: "Clients" },
  { path: "/admin/plans", icon: "ti-clipboard-list", label: "Plans" },
  { path: "/admin/payments", icon: "ti-credit-card", label: "Payments" },
];

const clientLinks = [
  {
    path: "/client/dashboard",
    icon: "ti-layout-dashboard",
    label: "My Membership",
  },
  { path: "/client/payments", icon: "ti-receipt", label: "Payment History" },
];

const Sidebar = () => {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const links = isAdmin() ? adminLinks : clientLinks;

  const handleLogout = () => {
    logout();
    toast.success("Logged out successfully");
    navigate("/admin/login");
  };

  const getInitials = (name) => {
    if (!name) return "?";
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <aside
      style={{
        width: "248px",
        minHeight: "100vh",
        background: "var(--sidebar-bg)",
        borderRight: "1px solid var(--border)",
        backdropFilter: "blur(var(--glass-blur)) saturate(160%)",
        WebkitBackdropFilter: "blur(var(--glass-blur)) saturate(160%)",
        display: "flex",
        flexDirection: "column",
        flexShrink: 0,
        position: "sticky",
        top: 0,
        height: "100vh",
        zIndex: 10,
      }}
    >
      <div
        style={{
          padding: "26px 24px",
          borderBottom: "1px solid var(--border-subtle)",
        }}
      >
        <div
          style={{
            fontFamily: "'Manrope', sans-serif",
            fontSize: "25px",
            fontWeight: "800",
            background: "linear-gradient(135deg, #ffce7a, #F5A623 55%, #D4890A)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            backgroundClip: "text",
            letterSpacing: "-0.5px",
          }}
        >
          GymFlow
        </div>
        <div
          style={{
            fontSize: "10.5px",
            color: "var(--text-muted)",
            marginTop: "4px",
            letterSpacing: "1.5px",
            textTransform: "uppercase",
            fontWeight: 600,
          }}
        >
          {isAdmin() ? "Admin Portal" : "Member Portal"}
        </div>
      </div>

      <nav style={{ padding: "16px 12px", flex: 1, display: "flex", flexDirection: "column", gap: "4px" }}>
        {links.map((link) => (
          <NavLink
            key={link.path}
            to={link.path}
            style={({ isActive }) => ({
              display: "flex",
              alignItems: "center",
              gap: "12px",
              padding: "11px 14px",
              fontSize: "14px",
              textDecoration: "none",
              borderRadius: "10px",
              border: `1px solid ${isActive ? "var(--gold-border)" : "transparent"}`,
              color: isActive ? "var(--gold)" : "var(--text-secondary)",
              background: isActive
                ? "linear-gradient(90deg, rgba(245,166,35,0.16), rgba(245,166,35,0.05))"
                : "transparent",
              fontWeight: isActive ? 700 : 500,
              boxShadow: isActive ? "inset 0 1px 0 rgba(255,255,255,0.08)" : "none",
              transition: "all 0.2s cubic-bezier(0.22,1,0.36,1)",
            })}
            onMouseEnter={(e) => {
              if (!e.currentTarget.style.background.includes("gradient")) {
                e.currentTarget.style.background = "rgba(255,255,255,0.05)";
                e.currentTarget.style.color = "var(--text-primary)";
              }
            }}
            onMouseLeave={(e) => {
              if (!e.currentTarget.style.background.includes("gradient")) {
                e.currentTarget.style.background = "transparent";
                e.currentTarget.style.color = "var(--text-secondary)";
              }
            }}
          >
            <i
              className={`ti ${link.icon}`}
              style={{ fontSize: "18px" }}
              aria-hidden="true"
            />
            <span>{link.label}</span>
          </NavLink>
        ))}
      </nav>

      <div
        style={{
          padding: "16px",
          borderTop: "1px solid var(--border-subtle)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            marginBottom: "12px",
            padding: "8px",
            borderRadius: "12px",
            background: "var(--glass-bg)",
            border: "1px solid var(--border-subtle)",
          }}
        >
          <div
            className="avatar"
            style={{
              width: "38px",
              height: "38px",
              fontSize: "13px",
              margin: 0,
            }}
          >
            {getInitials(user?.name)}
          </div>
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontSize: "13px",
                fontWeight: "700",
                color: "var(--text-primary)",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {user?.name}
            </div>
            <div style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "2px" }}>
              {isAdmin() ? "Administrator" : "Member"}
            </div>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="btn-secondary"
          style={{
            width: "100%",
            padding: "9px",
            fontSize: "13px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "8px",
            color: "var(--text-secondary)",
          }}
        >
          <i className="ti ti-logout" aria-hidden="true" /> Logout
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
