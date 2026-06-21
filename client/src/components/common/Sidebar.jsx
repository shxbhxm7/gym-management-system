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
        width: "240px",
        minHeight: "100vh",
        background: "#111111",
        borderRight: "1px solid rgba(255,255,255,0.07)",
        display: "flex",
        flexDirection: "column",
        flexShrink: 0,
        position: "sticky",
        top: 0,
        height: "100vh",
      }}
    >
      <div
        style={{
          padding: "28px 24px",
          borderBottom: "1px solid rgba(255,255,255,0.07)",
        }}
      >
        <div
          style={{
            fontSize: "24px",
            fontWeight: "800",
            background: "linear-gradient(135deg, #F5A623, #D4890A)",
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
            fontSize: "11px",
            color: "#555",
            marginTop: "3px",
            letterSpacing: "1px",
            textTransform: "uppercase",
          }}
        >
          {isAdmin() ? "Admin Portal" : "Member Portal"}
        </div>
      </div>

      <nav style={{ padding: "16px 0", flex: 1 }}>
        {links.map((link) => (
          <NavLink
            key={link.path}
            to={link.path}
            style={({ isActive }) => ({
              display: "flex",
              alignItems: "center",
              gap: "12px",
              padding: "11px 24px",
              fontSize: "14px",
              textDecoration: "none",
              borderLeft: `3px solid ${isActive ? "#F5A623" : "transparent"}`,
              color: isActive ? "#F5A623" : "#666",
              background: isActive
                ? "linear-gradient(90deg, rgba(245,166,35,0.1) 0%, transparent 100%)"
                : "transparent",
              fontWeight: "500",
              transition: "all 0.2s",
            })}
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
          borderTop: "1px solid rgba(255,255,255,0.07)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            marginBottom: "12px",
          }}
        >
          <div
            className="avatar"
            style={{
              width: "36px",
              height: "36px",
              fontSize: "13px",
              margin: 0,
            }}
          >
            {getInitials(user?.name)}
          </div>
          <div>
            <div
              style={{ fontSize: "13px", fontWeight: "600", color: "#E0E0E0" }}
            >
              {user?.name}
            </div>
            <div style={{ fontSize: "11px", color: "#555", marginTop: "2px" }}>
              {isAdmin() ? "Administrator" : "Member"}
            </div>
          </div>
        </div>
        <button
          onClick={handleLogout}
          style={{
            width: "100%",
            background: "transparent",
            border: "1px solid rgba(255,255,255,0.07)",
            color: "#666",
            padding: "8px",
            fontSize: "13px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "8px",
            borderRadius: "8px",
          }}
        >
          <i className="ti ti-logout" aria-hidden="true" /> Logout
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
