import {Summary} from "../Desk";
import Revenue from "../../components/common/Revenue";
import { Link } from "react-router-dom";
import MemberStatusBadge from "../../components/common/MemberStatusBadge";
import { getInitials } from "../../utils/formatters";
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
          <div className="pulse" />
        </div>
      </div>
    );
  }

  return (
    <div className="app-layout">
      <Sidebar />
      <div className="main-content">
        <Header title="Dashboard" />
        {stats ? <div className="stats-grid">
          <StatCard label="Monthly revenue" value={"₹" + Number(stats.monthlyRevenue).toLocaleString("en-IN")} sub={stats.previousRevenue!=null?"Last month ₹"+Number(stats.previousRevenue).toLocaleString("en-IN"):"Paid this month"} icon="ti-currency-rupee" />
          <StatCard label="Clients" value={stats.totalClients} sub="Active accounts" icon="ti-users" />
          <StatCard label="Active plans" value={stats.activeSubscriptions} sub="Current subscriptions" icon="ti-user-check" />
          <StatCard label="Expired plans" value={stats.expiredSubscriptions} sub="Past end date" icon="ti-clock" />
        </div> : <p role="alert">Dashboard data unavailable. Please refresh.</p>}
        <Summary/><Revenue />
        <div className="table-container">
          <div className="table-header">
            <h2>Recent clients</h2>
            <Link to="/admin/clients">View all →</Link>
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
            <tbody>
              {!stats ? <tr><td colSpan={4}>Clients unavailable</td></tr> : recentClients.length === 0 ? (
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
                    <td data-label="Client">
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
                    <td data-label="Email">{client.email}</td>
                    <td data-label="Plan">{client.plan_name || "—"}</td>
                    <td data-label="Status"><MemberStatusBadge client={client} /></td>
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
