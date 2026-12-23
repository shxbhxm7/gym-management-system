import Brand from "./Brand";
import { getInitials } from "../../utils/formatters";
import { useState, useEffect } from "react";
import ActionDialog from "./ActionDialog";
import api from "../../api/axios";
import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import toast from "react-hot-toast";

const settings = { path: "/settings", icon: "ti-settings", label: "Settings" };
const adminLinks = [
  { path: "/admin/dashboard", icon: "ti-layout-dashboard", label: "Dashboard" },
  { path: "/admin/clients", icon: "ti-users", label: "Clients" },
  { path: "/admin/plans", icon: "ti-clipboard-list", label: "Plans" },
  { path: "/admin/payments", icon: "ti-credit-card", label: "Payments" },
  { path: "/admin/desk", icon: "ti-scan", label: "Front desk" },
  settings,
];

const clientLinks = [
  {
    path: "/client/dashboard",
    icon: "ti-layout-dashboard",
    label: "My Membership",
  },
  { path: "/client/payments", icon: "ti-receipt", label: "Payment History" },
  settings,
];

function Search({ close }) {
  const [q, set] = useState(""),
    [results, show] = useState([]);
  const navigate = useNavigate();
  useEffect(() => {
    const abort = new AbortController();
    const timer = setTimeout(async () => {
      if (!q.trim()) return show([]);
      const options = { params: { search: q, limit: 4 }, signal: abort.signal };
      try {
        const [clients, payments] = await Promise.all(
          ["/clients", "/payments"].map((url) => api.get(url, options)),
        );
        if (!abort.signal.aborted)
          show([
            ...clients.data.data.map((m) => [
              "clients",
              m.name + " · " + m.email,
              m.email,
            ]),
            ...payments.data.data.map((p) => [
              "payments",
              "#" + p.id + " · " + p.client_name + " · ₹" + p.amount,
              p.id,
            ]),
          ]);
      } catch {
        if (!abort.signal.aborted) toast.error("Search unavailable");
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [q]);
  return (
    <ActionDialog title="Search GymFlow" onDismiss={close}>
      <div className="desk">
        <input
          autoFocus
          aria-label="Search GymFlow"
          placeholder="Member, email or payment ID"
          maxLength={120}
          value={q}
          onChange={(e) => set(e.target.value)}
        />
        {results.map(([path, title, key]) => (
          <button
            className="table-action"
            key={path + key}
            onClick={() => {
              close();
              navigate("/admin/" + path + "?q=" + encodeURIComponent(key));
            }}
          >
            {title}
          </button>
        ))}
        {q && !results.length && <p>No matches yet</p>}
      </div>
    </ActionDialog>
  );
}

const Sidebar = () => {
  const [search, open] = useState(false);
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const links = isAdmin() ? adminLinks : clientLinks;

  const handleLogout = async () => {
    if(import.meta.env.VITE_PUBLIC_TOUR==="true"){navigate("/");return;}
    try {
      if (sessionStorage.gfDemo) {
        sessionStorage.removeItem("gfDemo");
        location.replace("/admin/login");
        return;
      }
      await logout();
      toast.success("Logged out successfully");
      navigate(isAdmin() ? "/admin/login" : "/client/login");
    } catch {
      toast.error("Could not log out. Please retry.");
    }
  };

  return (
    <aside className="rail">
      <Brand />
      {(import.meta.env.VITE_PUBLIC_TOUR==="true"||sessionStorage.gfDemo) && (
        <button className="demo" onClick={handleLogout}>
          Read-only demo · Exit
        </button>
      )}
      {isAdmin() && (
        <button
          className="global-search"
          aria-label="Search GymFlow"
          onClick={() => open(true)}
        >
          <i className="ti ti-search" />
          <span>Search GymFlow</span>
        </button>
      )}
      {search && <Search close={() => open(false)} />}
      <nav aria-label="Main">
        <small>{isAdmin() ? "Admin portal" : "Member portal"}</small>
        {links.map(({ path, icon, label }) => (
          <NavLink key={path} to={path}>
            <i aria-hidden="true" className={"ti " + icon} />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="identity">
        <b>{getInitials(user?.name)}</b>
        <div>
          {user?.name}
          <span>
            {isAdmin() ? "Administrator" : "Member"} · Gym {user?.gym_id}
          </span>
        </div>
      </div>
      {import.meta.env.VITE_PUBLIC_TOUR!=="true" && !sessionStorage.gfDemo && (
        <button onClick={handleLogout} aria-label="Logout">
          <i className="ti ti-logout" />
          <span>Logout</span>
        </button>
      )}
    </aside>
  );
};

export default Sidebar;
