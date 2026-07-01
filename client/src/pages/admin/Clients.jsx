import React, { useState, useEffect } from "react";
import Sidebar from "../../components/common/Sidebar";
import Header from "../../components/common/Header";
import api from "../../api/axios";
import toast from "react-hot-toast";

const Clients = () => {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingClient, setEditingClient] = useState(null);
  const [editData, setEditData] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
  });
  const [submitting, setSubmitting] = useState(false);

  // Assign Plan State
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assignClient, setAssignClient] = useState(null);
  const [plans, setPlans] = useState([]);
  const [assignData, setAssignData] = useState({
    plan_id: "",
    start_date: new Date().toISOString().split("T")[0],
    payment_method: "cash",
    reference_note: "",
  });

  // Fetch Clients
  const fetchClients = async () => {
    setLoading(true);
    try {
      const res = await api.get("/clients", {
        params: { search, status, page, limit: 10 },
      });
      setClients(res.data.data || []);
      setTotalPages(res.data.totalPages || 1);
    } catch (error) {
      toast.error("Failed to load clients");
    } finally {
      setLoading(false);
    }
  };

  // Fetch Plans
  const fetchPlans = async () => {
    try {
      const res = await api.get("/plans");
      const activePlans = res.data.data?.filter((p) => p.is_active) || [];
      setPlans(activePlans);
    } catch (error) {
      toast.error("Failed to load plans");
    }
  };

  useEffect(() => {
    fetchClients();
  }, [search, status, page]);

  useEffect(() => {
    fetchPlans();
  }, []);

  // Edit Client
  const openEdit = (client) => {
    setEditingClient(client);
    setEditData({
      name: client.name,
      email: client.email,
      phone: client.phone || "",
      address: client.address || "",
    });
    setShowEditModal(true);
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.put(`/clients/${editingClient.id}`, editData);
      toast.success("Client updated successfully");
      setShowEditModal(false);
      fetchClients();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update client");
    } finally {
      setSubmitting(false);
    }
  };

  // Assign Plan
  const openAssign = (client) => {
    setAssignClient(client);
    setAssignData({
      plan_id: "",
      start_date: new Date().toISOString().split("T")[0],
      payment_method: "cash",
      reference_note: "",
    });
    setShowAssignModal(true);
  };

  const handleAssignPlan = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post("/subscriptions", {
        client_id: assignClient.id,
        plan_id: assignData.plan_id,
        start_date: assignData.start_date,
        payment_method: assignData.payment_method,
        reference_note: assignData.reference_note,
      });
      toast.success("Plan assigned successfully");
      setShowAssignModal(false);
      setAssignData({
        plan_id: "",
        start_date: new Date().toISOString().split("T")[0],
        payment_method: "cash",
        reference_note: "",
      });
      fetchClients();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to assign plan");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ display: "flex", height: "100vh", background: "#f8fafc" }}>
      <Sidebar />
      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        <Header />
        
        <div style={{ 
          flex: 1, 
          padding: "32px", 
          overflow: "auto",
          background: "#f8fafc"
        }}>
          {/* Page Header */}
          <div style={{ 
            display: "flex", 
            justifyContent: "space-between", 
            alignItems: "center", 
            marginBottom: "28px",
            flexWrap: "wrap",
            gap: "12px"
          }}>
            <div>
              <h1 style={{ 
                fontSize: "24px", 
                fontWeight: "600", 
                color: "#0f172a",
                margin: 0,
                letterSpacing: "-0.5px"
              }}>
                Clients
              </h1>
              <p style={{ 
                fontSize: "14px", 
                color: "#64748b",
                margin: "4px 0 0 0"
              }}>
                Manage your gym members and their memberships
              </p>
            </div>
            <button
              onClick={() => toast.info("Invite feature coming soon")}
              style={{
                padding: "10px 24px",
                borderRadius: "8px",
                border: "none",
                background: "#0f172a",
                color: "#fff",
                cursor: "pointer",
                fontSize: "14px",
                fontWeight: "500",
                display: "flex",
                alignItems: "center",
                gap: "8px",
                transition: "all 0.2s",
              }}
              onMouseEnter={(e) => {
                e.target.style.background = "#1e293b";
              }}
              onMouseLeave={(e) => {
                e.target.style.background = "#0f172a";
              }}
            >
              <span style={{ fontSize: "18px", lineHeight: "1" }}>+</span> Invite Client
            </button>
          </div>

          {/* Filters Bar */}
          <div style={{
            display: "flex",
            gap: "12px",
            marginBottom: "24px",
            flexWrap: "wrap",
            background: "#fff",
            padding: "16px 20px",
            borderRadius: "12px",
            boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
            border: "1px solid #e2e8f0",
            alignItems: "center"
          }}>
            <div style={{ flex: 1, minWidth: "200px", position: "relative" }}>
              <span style={{
                position: "absolute",
                left: "12px",
                top: "50%",
                transform: "translateY(-50%)",
                color: "#94a3b8",
                fontSize: "14px"
              }}>🔍</span>
              <input
                type="text"
                placeholder="Search clients..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px 12px 10px 38px",
                  borderRadius: "8px",
                  border: "1px solid #e2e8f0",
                  fontSize: "14px",
                  outline: "none",
                  transition: "border-color 0.2s",
                  background: "#f8fafc"
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = "#0f172a";
                  e.target.style.background = "#fff";
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = "#e2e8f0";
                  e.target.style.background = "#f8fafc";
                }}
              />
            </div>
            
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              style={{
                padding: "10px 16px",
                borderRadius: "8px",
                border: "1px solid #e2e8f0",
                fontSize: "14px",
                background: "#f8fafc",
                outline: "none",
                color: "#0f172a",
                cursor: "pointer",
                minWidth: "150px",
                transition: "border-color 0.2s"
              }}
              onFocus={(e) => e.target.style.borderColor = "#0f172a"}
              onBlur={(e) => e.target.style.borderColor = "#e2e8f0"}
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>

            <span style={{ 
              fontSize: "13px", 
              color: "#94a3b8",
              marginLeft: "auto"
            }}>
              {clients.length} {clients.length === 1 ? "client" : "clients"} found
            </span>
          </div>

          {/* Table Card */}
          <div style={{
            background: "#fff",
            borderRadius: "12px",
            boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
            border: "1px solid #e2e8f0",
            overflow: "hidden"
          }}>
            <div style={{ overflowX: "auto" }}>
              <table style={{ 
                width: "100%", 
                borderCollapse: "collapse",
                fontSize: "14px"
              }}>
                <thead>
                  <tr style={{ 
                    borderBottom: "1px solid #e2e8f0",
                    background: "#f8fafc"
                  }}>
                    <th style={{ 
                      textAlign: "left", 
                      padding: "14px 20px",
                      fontWeight: "600",
                      color: "#475569",
                      fontSize: "12px",
                      textTransform: "uppercase",
                      letterSpacing: "0.5px"
                    }}>Client</th>
                    <th style={{ 
                      textAlign: "left", 
                      padding: "14px 20px",
                      fontWeight: "600",
                      color: "#475569",
                      fontSize: "12px",
                      textTransform: "uppercase",
                      letterSpacing: "0.5px"
                    }}>Email</th>
                    <th style={{ 
                      textAlign: "left", 
                      padding: "14px 20px",
                      fontWeight: "600",
                      color: "#475569",
                      fontSize: "12px",
                      textTransform: "uppercase",
                      letterSpacing: "0.5px"
                    }}>Phone</th>
                    <th style={{ 
                      textAlign: "left", 
                      padding: "14px 20px",
                      fontWeight: "600",
                      color: "#475569",
                      fontSize: "12px",
                      textTransform: "uppercase",
                      letterSpacing: "0.5px"
                    }}>Status</th>
                    <th style={{ 
                      textAlign: "right", 
                      padding: "14px 20px",
                      fontWeight: "600",
                      color: "#475569",
                      fontSize: "12px",
                      textTransform: "uppercase",
                      letterSpacing: "0.5px"
                    }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="5" style={{ 
                        textAlign: "center", 
                        padding: "48px",
                        color: "#94a3b8"
                      }}>
                        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "8px" }}>
                          <span style={{ fontSize: "24px" }}>⏳</span>
                          <span>Loading clients...</span>
                        </div>
                      </td>
                    </tr>
                  ) : clients.length === 0 ? (
                    <tr>
                      <td colSpan="5" style={{ 
                        textAlign: "center", 
                        padding: "48px",
                        color: "#94a3b8"
                      }}>
                        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "8px" }}>
                          <span style={{ fontSize: "32px" }}>👤</span>
                          <span style={{ fontWeight: "500", color: "#475569" }}>No clients found</span>
                          <span style={{ fontSize: "13px" }}>Try adjusting your search or filters</span>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    clients.map((client, index) => (
                      <tr 
                        key={client.id} 
                        style={{ 
                          borderBottom: index === clients.length - 1 ? "none" : "1px solid #f1f5f9",
                          transition: "background 0.15s"
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.background = "#f8fafc"}
                        onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}
                      >
                        <td style={{ padding: "14px 20px", fontWeight: "500", color: "#0f172a" }}>
                          {client.name}
                        </td>
                        <td style={{ padding: "14px 20px", color: "#64748b" }}>
                          {client.email}
                        </td>
                        <td style={{ padding: "14px 20px", color: "#64748b" }}>
                          {client.phone || "—"}
                        </td>
                        <td style={{ padding: "14px 20px" }}>
                          <span style={{
                            display: "inline-block",
                            padding: "4px 14px",
                            borderRadius: "20px",
                            fontSize: "12px",
                            fontWeight: "500",
                            background: client.status === "active" 
                              ? "rgba(34,197,94,0.12)" 
                              : "rgba(239,68,68,0.1)",
                            color: client.status === "active" 
                              ? "#16a34a" 
                              : "#dc2626",
                          }}>
                            {client.status === "active" ? "● Active" : "○ Inactive"}
                          </span>
                        </td>
                        <td style={{ padding: "10px 20px" }}>
                          <div style={{ 
                            display: "flex", 
                            gap: "8px", 
                            justifyContent: "flex-end",
                            flexWrap: "wrap"
                          }}>
                            <button
                              onClick={() => openAssign(client)}
                              style={{
                                padding: "6px 14px",
                                fontSize: "12px",
                                fontWeight: "500",
                                borderRadius: "6px",
                                border: "none",
                                background: "rgba(34,197,94,0.1)",
                                color: "#16a34a",
                                cursor: "pointer",
                                transition: "all 0.2s",
                                display: "flex",
                                alignItems: "center",
                                gap: "4px"
                              }}
                              onMouseEnter={(e) => {
                                e.target.style.background = "rgba(34,197,94,0.2)";
                              }}
                              onMouseLeave={(e) => {
                                e.target.style.background = "rgba(34,197,94,0.1)";
                              }}
                            >
                              📋 Assign Plan
                            </button>
                            <button
                              onClick={() => openEdit(client)}
                              style={{
                                padding: "6px 14px",
                                fontSize: "12px",
                                fontWeight: "500",
                                borderRadius: "6px",
                                border: "1px solid #e2e8f0",
                                background: "#fff",
                                color: "#475569",
                                cursor: "pointer",
                                transition: "all 0.2s"
                              }}
                              onMouseEnter={(e) => {
                                e.target.style.background = "#f1f5f9";
                                e.target.style.borderColor = "#94a3b8";
                              }}
                              onMouseLeave={(e) => {
                                e.target.style.background = "#fff";
                                e.target.style.borderColor = "#e2e8f0";
                              }}
                            >
                              ✎ Edit
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {clients.length > 0 && (
              <div style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "14px 20px",
                borderTop: "1px solid #e2e8f0",
                background: "#f8fafc",
                flexWrap: "wrap",
                gap: "8px"
              }}>
                <span style={{ fontSize: "13px", color: "#64748b" }}>
                  Page {page} of {totalPages}
                </span>
                <div style={{ display: "flex", gap: "6px" }}>
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    style={{
                      padding: "6px 14px",
                      borderRadius: "6px",
                      border: "1px solid #e2e8f0",
                      background: "#fff",
                      fontSize: "13px",
                      cursor: page === 1 ? "not-allowed" : "pointer",
                      opacity: page === 1 ? 0.5 : 1,
                      color: "#475569",
                      transition: "all 0.2s"
                    }}
                    onMouseEnter={(e) => {
                      if (page !== 1) {
                        e.target.style.background = "#f1f5f9";
                      }
                    }}
                    onMouseLeave={(e) => {
                      e.target.style.background = "#fff";
                    }}
                  >
                    ← Previous
                  </button>
                  <button
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    style={{
                      padding: "6px 14px",
                      borderRadius: "6px",
                      border: "1px solid #e2e8f0",
                      background: "#fff",
                      fontSize: "13px",
                      cursor: page === totalPages ? "not-allowed" : "pointer",
                      opacity: page === totalPages ? 0.5 : 1,
                      color: "#475569",
                      transition: "all 0.2s"
                    }}
                    onMouseEnter={(e) => {
                      if (page !== totalPages) {
                        e.target.style.background = "#f1f5f9";
                      }
                    }}
                    onMouseLeave={(e) => {
                      e.target.style.background = "#fff";
                    }}
                  >
                    Next →
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* EDIT MODAL */}
      {showEditModal && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15,23,42,0.6)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
            animation: "fadeIn 0.2s ease"
          }}
          onClick={() => setShowEditModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "#fff",
              borderRadius: "16px",
              padding: "32px",
              maxWidth: "480px",
              width: "90%",
              maxHeight: "90vh",
              overflow: "auto",
              boxShadow: "0 20px 60px rgba(0,0,0,0.2)",
              animation: "slideUp 0.25s ease"
            }}
          >
            <div style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "24px"
            }}>
              <h2 style={{ 
                margin: 0, 
                fontSize: "20px", 
                fontWeight: "600",
                color: "#0f172a"
              }}>
                Edit Client
              </h2>
              <button
                onClick={() => setShowEditModal(false)}
                style={{
                  background: "transparent",
                  fontSize: "24px",
                  padding: "0",
                  border: "none",
                  cursor: "pointer",
                  color: "#94a3b8",
                  transition: "color 0.2s"
                }}
                onMouseEnter={(e) => e.target.style.color = "#0f172a"}
                onMouseLeave={(e) => e.target.style.color = "#94a3b8"}
              >
                ×
              </button>
            </div>
            
            <form onSubmit={handleEdit}>
              <div style={{ marginBottom: "16px" }}>
                <label style={{ 
                  display: "block", 
                  marginBottom: "6px",
                  fontSize: "13px",
                  fontWeight: "500",
                  color: "#475569"
                }}>
                  Name *
                </label>
                <input
                  type="text"
                  value={editData.name}
                  onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                  required
                  style={{
                    width: "100%",
                    padding: "10px 14px",
                    borderRadius: "8px",
                    border: "1px solid #e2e8f0",
                    fontSize: "14px",
                    outline: "none",
                    transition: "border-color 0.2s"
                  }}
                  onFocus={(e) => e.target.style.borderColor = "#0f172a"}
                  onBlur={(e) => e.target.style.borderColor = "#e2e8f0"}
                />
              </div>
              
              <div style={{ marginBottom: "16px" }}>
                <label style={{ 
                  display: "block", 
                  marginBottom: "6px",
                  fontSize: "13px",
                  fontWeight: "500",
                  color: "#475569"
                }}>
                  Email *
                </label>
                <input
                  type="email"
                  value={editData.email}
                  onChange={(e) => setEditData({ ...editData, email: e.target.value })}
                  required
                  style={{
                    width: "100%",
                    padding: "10px 14px",
                    borderRadius: "8px",
                    border: "1px solid #e2e8f0",
                    fontSize: "14px",
                    outline: "none",
                    transition: "border-color 0.2s"
                  }}
                  onFocus={(e) => e.target.style.borderColor = "#0f172a"}
                  onBlur={(e) => e.target.style.borderColor = "#e2e8f0"}
                />
              </div>
              
              <div style={{ marginBottom: "16px" }}>
                <label style={{ 
                  display: "block", 
                  marginBottom: "6px",
                  fontSize: "13px",
                  fontWeight: "500",
                  color: "#475569"
                }}>
                  Phone
                </label>
                <input
                  type="text"
                  value={editData.phone}
                  onChange={(e) => setEditData({ ...editData, phone: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "10px 14px",
                    borderRadius: "8px",
                    border: "1px solid #e2e8f0",
                    fontSize: "14px",
                    outline: "none",
                    transition: "border-color 0.2s"
                  }}
                  onFocus={(e) => e.target.style.borderColor = "#0f172a"}
                  onBlur={(e) => e.target.style.borderColor = "#e2e8f0"}
                />
              </div>
              
              <div style={{ marginBottom: "24px" }}>
                <label style={{ 
                  display: "block", 
                  marginBottom: "6px",
                  fontSize: "13px",
                  fontWeight: "500",
                  color: "#475569"
                }}>
                  Address
                </label>
                <input
                  type="text"
                  value={editData.address}
                  onChange={(e) => setEditData({ ...editData, address: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "10px 14px",
                    borderRadius: "8px",
                    border: "1px solid #e2e8f0",
                    fontSize: "14px",
                    outline: "none",
                    transition: "border-color 0.2s"
                  }}
                  onFocus={(e) => e.target.style.borderColor = "#0f172a"}
                  onBlur={(e) => e.target.style.borderColor = "#e2e8f0"}
                />
              </div>

              <div style={{ display: "flex", gap: "12px" }}>
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  style={{
                    flex: 1,
                    padding: "12px",
                    borderRadius: "8px",
                    border: "1px solid #e2e8f0",
                    background: "transparent",
                    cursor: "pointer",
                    fontSize: "14px",
                    fontWeight: "500",
                    color: "#64748b",
                    transition: "all 0.2s"
                  }}
                  onMouseEnter={(e) => {
                    e.target.style.background = "#f1f5f9";
                  }}
                  onMouseLeave={(e) => {
                    e.target.style.background = "transparent";
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    flex: 1,
                    padding: "12px",
                    borderRadius: "8px",
                    border: "none",
                    background: "#0f172a",
                    color: "#fff",
                    cursor: "pointer",
                    fontSize: "14px",
                    fontWeight: "500",
                    opacity: submitting ? 0.7 : 1,
                    transition: "all 0.2s"
                  }}
                  onMouseEnter={(e) => {
                    if (!submitting) e.target.style.background = "#1e293b";
                  }}
                  onMouseLeave={(e) => {
                    if (!submitting) e.target.style.background = "#0f172a";
                  }}
                >
                  {submitting ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ASSIGN PLAN MODAL */}
      {showAssignModal && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15,23,42,0.6)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
            animation: "fadeIn 0.2s ease"
          }}
          onClick={() => setShowAssignModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "#fff",
              borderRadius: "16px",
              padding: "32px",
              maxWidth: "480px",
              width: "90%",
              maxHeight: "90vh",
              overflow: "auto",
              boxShadow: "0 20px 60px rgba(0,0,0,0.2)",
              animation: "slideUp 0.25s ease"
            }}
          >
            <div style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "24px"
            }}>
              <h2 style={{ 
                margin: 0, 
                fontSize: "20px", 
                fontWeight: "600",
                color: "#0f172a"
              }}>
                Assign Plan to {assignClient?.name}
              </h2>
              <button
                onClick={() => setShowAssignModal(false)}
                style={{
                  background: "transparent",
                  fontSize: "24px",
                  padding: "0",
                  border: "none",
                  cursor: "pointer",
                  color: "#94a3b8",
                  transition: "color 0.2s"
                }}
                onMouseEnter={(e) => e.target.style.color = "#0f172a"}
                onMouseLeave={(e) => e.target.style.color = "#94a3b8"}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleAssignPlan}>
              <div style={{ marginBottom: "16px" }}>
                <label style={{ 
                  display: "block", 
                  marginBottom: "6px",
                  fontSize: "13px",
                  fontWeight: "500",
                  color: "#475569"
                }}>
                  Membership Plan *
                </label>
                <select
                  value={assignData.plan_id}
                  onChange={(e) => setAssignData({ ...assignData, plan_id: e.target.value })}
                  required
                  style={{
                    width: "100%",
                    padding: "10px 14px",
                    borderRadius: "8px",
                    border: "1px solid #e2e8f0",
                    fontSize: "14px",
                    background: "#fff",
                    outline: "none",
                    cursor: "pointer",
                    transition: "border-color 0.2s"
                  }}
                  onFocus={(e) => e.target.style.borderColor = "#0f172a"}
                  onBlur={(e) => e.target.style.borderColor = "#e2e8f0"}
                >
                  <option value="">Select a plan</option>
                  {plans.map((plan) => (
                    <option key={plan.id} value={plan.id}>
                      {plan.name} — ₹{Number(plan.price).toLocaleString("en-IN")} ({plan.duration_in_months} mo)
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ marginBottom: "16px" }}>
                <label style={{ 
                  display: "block", 
                  marginBottom: "6px",
                  fontSize: "13px",
                  fontWeight: "500",
                  color: "#475569"
                }}>
                  Start Date *
                </label>
                <input
                  type="date"
                  value={assignData.start_date}
                  onChange={(e) => setAssignData({ ...assignData, start_date: e.target.value })}
                  required
                  style={{
                    width: "100%",
                    padding: "10px 14px",
                    borderRadius: "8px",
                    border: "1px solid #e2e8f0",
                    fontSize: "14px",
                    outline: "none",
                    transition: "border-color 0.2s"
                  }}
                  onFocus={(e) => e.target.style.borderColor = "#0f172a"}
                  onBlur={(e) => e.target.style.borderColor = "#e2e8f0"}
                />
              </div>

              <div style={{ marginBottom: "16px" }}>
                <label style={{ 
                  display: "block", 
                  marginBottom: "6px",
                  fontSize: "13px",
                  fontWeight: "500",
                  color: "#475569"
                }}>
                  Payment Method
                </label>
                <select
                  value={assignData.payment_method}
                  onChange={(e) => setAssignData({ ...assignData, payment_method: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "10px 14px",
                    borderRadius: "8px",
                    border: "1px solid #e2e8f0",
                    fontSize: "14px",
                    background: "#fff",
                    outline: "none",
                    cursor: "pointer",
                    transition: "border-color 0.2s"
                  }}
                  onFocus={(e) => e.target.style.borderColor = "#0f172a"}
                  onBlur={(e) => e.target.style.borderColor = "#e2e8f0"}
                >
                  <option value="cash">Cash</option>
                  <option value="upi">UPI</option>
                  <option value="card">Card</option>
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div style={{ marginBottom: "24px" }}>
                <label style={{ 
                  display: "block", 
                  marginBottom: "6px",
                  fontSize: "13px",
                  fontWeight: "500",
                  color: "#475569"
                }}>
                  Reference Note (optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. UPI transaction ID"
                  value={assignData.reference_note}
                  onChange={(e) => setAssignData({ ...assignData, reference_note: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "10px 14px",
                    borderRadius: "8px",
                    border: "1px solid #e2e8f0",
                    fontSize: "14px",
                    outline: "none",
                    transition: "border-color 0.2s"
                  }}
                  onFocus={(e) => e.target.style.borderColor = "#0f172a"}
                  onBlur={(e) => e.target.style.borderColor = "#e2e8f0"}
                />
              </div>

              <div style={{ display: "flex", gap: "12px" }}>
                <button
                  type="button"
                  onClick={() => setShowAssignModal(false)}
                  style={{
                    flex: 1,
                    padding: "12px",
                    borderRadius: "8px",
                    border: "1px solid #e2e8f0",
                    background: "transparent",
                    cursor: "pointer",
                    fontSize: "14px",
                    fontWeight: "500",
                    color: "#64748b",
                    transition: "all 0.2s"
                  }}
                  onMouseEnter={(e) => {
                    e.target.style.background = "#f1f5f9";
                  }}
                  onMouseLeave={(e) => {
                    e.target.style.background = "transparent";
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    flex: 1,
                    padding: "12px",
                    borderRadius: "8px",
                    border: "none",
                    background: "#16a34a",
                    color: "#fff",
                    cursor: "pointer",
                    fontSize: "14px",
                    fontWeight: "500",
                    opacity: submitting ? 0.7 : 1,
                    transition: "all 0.2s"
                  }}
                  onMouseEnter={(e) => {
                    if (!submitting) e.target.style.background = "#15803d";
                  }}
                  onMouseLeave={(e) => {
                    if (!submitting) e.target.style.background = "#16a34a";
                  }}
                >
                  {submitting ? "Assigning..." : "Assign Plan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CSS Animations */}
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slideUp {
          from { 
            opacity: 0;
            transform: translateY(20px) scale(0.98);
          }
          to { 
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
      `}</style>
    </div>
  );
};

export default Clients;