import React from "react";
import { useState, useEffect } from "react";
import Sidebar from "../../components/common/Sidebar";
import Header from "../../components/common/Header";
import StatCard from "../../components/common/StatCard";
import api from "../../api/axios";
import toast from "react-hot-toast";

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [recentClients, setRecentClients] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, clientsRes] = await Promise.all([
          api.get("/subscriptions/dashboard"),
          api.get("/clients?limit=5"),
        ]);
        setStats(statsRes.data.data);
        setRecentClients(clientsRes.data.data);
      } catch (error) {
        toast.error("Failed to load dashboard data");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const getStatusBadge = (client) => {
    if (!client.subscription_status)
      return <span className="badge badge-expired">No Plan</span>;
    const daysLeft = client.subscription_end_date
      ? Math.ceil(
          (new Date(client.subscription_end_date) - new Date()) /
            (1000 * 60 * 60 * 24),
        )
      : 0;
    if (daysLeft < 0)
      return <span className="badge badge-expired">Expired</span>;
    if (daysLeft <= 7)
      return <span className="badge badge-expiring">{daysLeft}d left</span>;
    return <span className="badge badge-active">Active</span>;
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

  if (loading) {
    return (
      <div className="app-layout">
        <Sidebar />
        <div
          className="main-content"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div className="spinner" style={{ width: "40px", height: "40px" }} />
        </div>
      </div>
    );
  }

  return (
    <div className="app-layout">
      <Sidebar />
      <div className="main-content">
        <Header title="Dashboard" />
        <div className="stats-grid stagger">
          <StatCard
            label="Total Clients"
            value={stats?.totalClients ?? 0}
            sub="+8 this month"
            icon="ti-users"
          />
          <StatCard
            label="Active Members"
            value={stats?.activeSubscriptions ?? 0}
            sub={`${stats?.totalClients ? Math.round((stats.activeSubscriptions / stats.totalClients) * 100) : 0}% retention`}
            icon="ti-user-check"
          />
          <StatCard
            label="Expiring Soon"
            value={stats?.expiredSubscriptions ?? 0}
            sub="Need renewal"
            subColor="var(--warning)"
            icon="ti-clock"
          />
          <StatCard
            label="Monthly Revenue"
            value={`₹${Number(stats?.monthlyRevenue ?? 0).toLocaleString("en-IN")}`}
            sub="This month"
            subColor="var(--gold)"
            icon="ti-currency-rupee"
          />
        </div>

        <div className="table-container animate-rise" style={{ animationDelay: "0.2s" }}>
          <div className="table-header">
            <span
              style={{
                fontFamily: "'Manrope', sans-serif",
                fontSize: "16px",
                fontWeight: "800",
                color: "var(--text-primary)",
                letterSpacing: "-0.01em",
              }}
            >
              Recent Clients
            </span>
            <a
              href="/admin/clients"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "4px",
                color: "var(--gold)",
                fontSize: "13px",
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              View all <i className="ti ti-arrow-right" style={{ fontSize: "15px" }} />
            </a>
          </div>
          <table>
            <thead>
              <tr>
                <th>Client</th>
                <th>Email</th>
                <th>Plan</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody className="stagger">
              {recentClients.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    style={{
                      textAlign: "center",
                      color: "var(--text-muted)",
                      padding: "32px",
                    }}
                  >
                    No clients yet. Add your first client!
                  </td>
                </tr>
              ) : (
                recentClients.map((client) => (
                  <tr key={client.id}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center" }}>
                        <div className="avatar">{getInitials(client.name)}</div>
                        <span
                          style={{
                            color: "var(--text-primary)",
                            fontWeight: "500",
                          }}
                        >
                          {client.name}
                        </span>
                      </div>
                    </td>
                    <td>{client.email}</td>
                    <td>{client.plan_name || "—"}</td>
                    <td>{getStatusBadge(client)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
