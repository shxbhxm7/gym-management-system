import { getInitials } from "../../utils/formatters";
import React, { useState, useEffect } from "react";
import Sidebar from "../../components/common/Sidebar";
import Pass from "./Pass";
import Header from "../../components/common/Header";
import { useAuth } from "../../context/AuthContext";
import api from "../../api/axios";
import toast from "react-hot-toast";

const ClientDashboard = () => {
  const { user } = useAuth();
  const [subscriptions, setSubscriptions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await api.get(`/subscriptions/${user.id}`);
        setSubscriptions(res.data.data.subscriptions);
      } catch (error) {
        toast.error("Failed to load membership data");
      } finally {
        setLoading(false);
      }
    };
    if (user?.id) fetchData();
  }, [user]);

  const activeSubscription = subscriptions.find((s) => s.status === "active");
  const latestSubscription = subscriptions.filter((s) => s.status !== "cancelled")
    .reduce((latest, s) => !latest || s.end_date > latest.end_date ? s : latest, null);
  const renewalNotice = latestSubscription?.notice_ready &&
    ["active", "expired"].includes(latestSubscription.status) ? latestSubscription : null;

  const getStatusColor = (status) => {
    if (status === "active") return "var(--success)";
    if (status === "expired") return "var(--danger)";
    return "var(--text-muted)";
  };

  const getProgressPercent = (sub) => {
    if (!sub) return 0;
    const total = new Date(sub.end_date) - new Date(sub.start_date);
    const elapsed = new Date() - new Date(sub.start_date);
    return Math.min(100, Math.max(0, Math.round((elapsed / total) * 100)));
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
        <Header title="My Membership" /><Pass/>

        {/* Welcome Banner */}
        <div
          style={{
            background:
              "linear-gradient(135deg, rgba(194,252,72,0.1), rgba(194,252,72,0.05))",
            border: "1px solid rgba(194,252,72,0.2)",
            borderRadius: "12px",
            padding: "20px 24px",
            marginBottom: "24px",
            display: "flex",
            alignItems: "center",
            gap: "16px",
          }}
        >
          <div
            className="avatar"
            style={{
              width: "48px",
              height: "48px",
              fontSize: "18px",
              margin: 0,
              flexShrink: 0,
            }}
          >
            {getInitials(user?.name)}
          </div>
          <div>
            <div
              style={{
                fontSize: "18px",
                fontWeight: "700",
                color: "var(--text-primary)",
              }}
            >
              Welcome back, {user?.name?.split(" ")[0]}!
            </div>
            <div
              style={{
                fontSize: "13px",
                color: "var(--text-muted)",
                marginTop: "2px",
              }}
            >
              {user?.email}
            </div>
          </div>
        </div>

        {renewalNotice && (
          <section className="panel desk" role="status" style={{marginBottom: 20}}>
            <h2>Membership renewal reminder</h2>
            <p>{renewalNotice.status === "expired" ? "Your membership has expired." : "Your membership ends on " + renewalNotice.end_date + "."} Contact your gym to renew.</p>
          </section>
        )}
        {/* Active Membership Card */}
        {activeSubscription ? (
          <div
            style={{
              background: "var(--bg-card)",
              border: "1px solid rgba(194,252,72,0.25)",
              borderRadius: "16px",
              overflow: "hidden",
              marginBottom: "24px",
            }}
          >
            <div
              style={{
                height: "4px",
                background: "linear-gradient(90deg, #c2fc48, #9be635)",
              }}
            />
            <div style={{ padding: "24px" }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  marginBottom: "20px",
                }}
              >
                <div>
                  <div
                    style={{
                      fontSize: "13px",
                      color: "var(--text-muted)",
                      textTransform: "uppercase",
                      letterSpacing: "0.8px",
                      marginBottom: "6px",
                    }}
                  >
                    Current Plan
                  </div>
                  <div
                    style={{
                      fontSize: "28px",
                      fontWeight: "800",
                      color: "var(--text-primary)",
                    }}
                  >
                    {activeSubscription.plan_name}
                  </div>
                </div>
                <span
                  className="badge badge-active"
                  style={{ fontSize: "13px", padding: "6px 14px" }}
                >
                  Active
                </span>
              </div>

              {/* Days Remaining */}
              <div
                style={{
                  background: "rgba(194,252,72,0.08)",
                  borderRadius: "12px",
                  padding: "16px 20px",
                  marginBottom: "20px",
                  textAlign: "center",
                }}
              >
                <div
                  style={{
                    fontSize: "48px",
                    fontWeight: "900",
                    color: "var(--accent)",
                    lineHeight: 1,
                  }}
                >
                  {activeSubscription.days_remaining}
                </div>
                <div
                  style={{
                    fontSize: "14px",
                    color: "var(--text-muted)",
                    marginTop: "6px",
                  }}
                >
                  days remaining
                </div>
              </div>

              {/* Progress Bar */}
              <div style={{ marginBottom: "20px" }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    marginBottom: "8px",
                  }}
                >
                  <span
                    style={{ fontSize: "12px", color: "var(--text-muted)" }}
                  >
                    Start:{" "}
                    {new Date(activeSubscription.start_date).toLocaleDateString(
                      "en-IN",
                    )}
                  </span>
                  <span
                    style={{ fontSize: "12px", color: "var(--text-muted)" }}
                  >
                    End:{" "}
                    {new Date(activeSubscription.end_date).toLocaleDateString(
                      "en-IN",
                    )}
                  </span>
                </div>
                <div
                  style={{
                    height: "6px",
                    background: "rgba(255,255,255,0.05)",
                    borderRadius: "3px",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      height: "100%",
                      width: `${getProgressPercent(activeSubscription)}%`,
                      background: "linear-gradient(90deg, #c2fc48, #9be635)",
                      borderRadius: "3px",
                      transition: "width 0.3s",
                    }}
                  />
                </div>
                <div
                  style={{
                    textAlign: "right",
                    fontSize: "11px",
                    color: "var(--text-muted)",
                    marginTop: "4px",
                  }}
                >
                  {getProgressPercent(activeSubscription)}% used
                </div>
              </div>

              {/* Details Grid */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "12px",
                }}
              >
                <div
                  style={{
                    background: "rgba(255,255,255,0.03)",
                    borderRadius: "8px",
                    padding: "12px",
                  }}
                >
                  <div
                    style={{
                      fontSize: "11px",
                      color: "var(--text-muted)",
                      marginBottom: "4px",
                    }}
                  >
                    DURATION
                  </div>
                  <div
                    style={{
                      fontSize: "15px",
                      fontWeight: "600",
                      color: "var(--text-primary)",
                    }}
                  >
                    {activeSubscription.duration_in_months} Month
                    {activeSubscription.duration_in_months > 1 ? "s" : ""}
                  </div>
                </div>
                <div
                  style={{
                    background: "rgba(255,255,255,0.03)",
                    borderRadius: "8px",
                    padding: "12px",
                  }}
                >
                  <div
                    style={{
                      fontSize: "11px",
                      color: "var(--text-muted)",
                      marginBottom: "4px",
                    }}
                  >
                    AMOUNT PAID
                  </div>
                  <div
                    style={{
                      fontSize: "15px",
                      fontWeight: "600",
                      color: "var(--accent)",
                    }}
                  >
                    ₹{Number(activeSubscription.price).toLocaleString("en-IN")}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div
            style={{
              background: "var(--bg-card)",
              border: "1px solid var(--border)",
              borderRadius: "16px",
              padding: "48px",
              textAlign: "center",
              marginBottom: "24px",
            }}
          >
            <div style={{ fontSize: "48px", marginBottom: "16px" }}>🏋️</div>
            <div
              style={{
                fontSize: "18px",
                fontWeight: "600",
                color: "var(--text-primary)",
                marginBottom: "8px",
              }}
            >
              No Active Membership
            </div>
            <div style={{ color: "var(--text-muted)", fontSize: "14px" }}>
              Contact your gym admin to get a membership plan assigned.
            </div>
          </div>
        )}

        {/* Subscription History */}
        {subscriptions.length > 0 && (
          <div className="table-container">
            <div className="table-header">
              <span
                style={{
                  fontSize: "15px",
                  fontWeight: "600",
                  color: "var(--text-primary)",
                }}
              >
                Membership History
              </span>
            </div>
            <table>
              <thead>
                <tr>
                  <th>Plan</th>
                  <th>Start Date</th>
                  <th>End Date</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {subscriptions.map((sub) => (
                  <tr key={sub.id}>
                    <td data-label="Plan"
                      style={{
                        color: "var(--text-primary)",
                        fontWeight: "500",
                      }}
                    >
                      {sub.plan_name}
                    </td>
                    <td data-label="Start Date">
                      {new Date(sub.start_date).toLocaleDateString("en-IN")}
                    </td>
                    <td data-label="End Date">
                      {new Date(sub.end_date).toLocaleDateString("en-IN")}
                    </td>
                    <td data-label="Amount" style={{ color: "var(--accent)", fontWeight: "600" }}>
                      ₹{Number(sub.price).toLocaleString("en-IN")}
                    </td>
                    <td data-label="Status">
                      <span
                        className="badge"
                        style={{
                          color: getStatusColor(sub.status),
                          background: `${getStatusColor(sub.status)}15`,
                          border: `1px solid ${getStatusColor(sub.status)}40`,
                        }}
                      >
                        {sub.status.charAt(0).toUpperCase() +
                          sub.status.slice(1)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default ClientDashboard;
