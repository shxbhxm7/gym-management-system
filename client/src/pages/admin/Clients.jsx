import React, { useState, useEffect } from "react";
import Sidebar from "../../components/common/Sidebar";
import Header from "../../components/common/Header";
import api from "../../api/axios";
import toast from "react-hot-toast";

const Clients = () => {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});
  const [showModal, setShowModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedClient, setSelectedClient] = useState(null);
  const [formData, setFormData] = useState({ name: "", email: "" });
  const [editData, setEditData] = useState({ name: "", is_active: 1 });
  const [submitting, setSubmitting] = useState(false);

  // --- Assign Plan state ---
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assignClient, setAssignClient] = useState(null);
  const [plans, setPlans] = useState([]);
  const [assignData, setAssignData] = useState({
    plan_id: "",
    start_date: new Date().toISOString().split("T")[0],
    payment_method: "cash",
    reference_note: "",
  });

  const fetchClients = async () => {
    setLoading(true);
    try {
      const res = await api.get(
        `/clients?search=${search}&status=${status}&page=${page}&limit=10`,
      );
      setClients(res.data.data);
      setPagination(res.data.pagination);
    } catch (error) {
      toast.error("Failed to load clients");
    } finally {
      setLoading(false);
    }
  };

  const fetchPlans = async () => {
    try {
      const res = await api.get("/plans");
      setPlans(res.data.data.filter((p) => p.is_active));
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

  const handleInvite = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post("/auth/invite-client", formData);
      toast.success(`Invite sent to ${formData.email}`);
      setShowModal(false);
      setFormData({ name: "", email: "" });
      fetchClients();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to send invite");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.put(`/clients/${selectedClient.id}`, editData);
      toast.success("Client updated successfully");
      setShowEditModal(false);
      fetchClients();
    } catch (error) {
      toast.error("Failed to update client");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeactivate = async (client) => {
    if (!window.confirm(`Deactivate ${client.name}?`)) return;
    try {
      await api.delete(`/clients/${client.id}`);
      toast.success("Client deactivated");
      fetchClients();
    } catch (error) {
      toast.error("Failed to deactivate client");
    }
  };

  const openEdit = (client) => {
    setSelectedClient(client);
    setEditData({ name: client.name, is_active: client.is_active });
    setShowEditModal(true);
  };

  // --- Assign Plan handlers ---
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

  const getInitials = (name) => {
    if (!name) return "?";
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const getStatusBadge = (client) => {
    if (!client.is_active)
      return <span className="badge badge-expired">Inactive</span>;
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

  return (
    <div className="app-layout">
      <Sidebar />
      <div className="main-content">
        <Header title="Clients" />

        {/* Search + Filter + Add */}
        <div
          style={{
            display: "flex",
            gap: "12px",
            marginBottom: "20px",
            alignItems: "center",
          }}
        >
          <div style={{ flex: 1, position: "relative" }}>
            <i
              className="ti ti-search"
              style={{
                position: "absolute",
                left: "12px",
                top: "50%",
                transform: "translateY(-50%)",
                color: "var(--text-muted)",
                fontSize: "16px",
              }}
            />
            <input
              type="text"
              placeholder="Search by name or email..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              style={{ paddingLeft: "38px" }}
            />
          </div>
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            style={{ width: "160px" }}
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
          <button
            className="btn-primary"
            onClick={() => setShowModal(true)}
            style={{ whiteSpace: "nowrap", padding: "10px 20px" }}
          >
            + Add Client
          </button>
        </div>

        {/* Table */}
        <div className="table-container">
          <div className="table-header">
            <span
              style={{
                fontSize: "15px",
                fontWeight: "600",
                color: "var(--text-primary)",
              }}
            >
              {pagination.total || 0} Clients
            </span>
          </div>
          {loading ? (
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                padding: "40px",
              }}
            >
              <div
                className="spinner"
                style={{ width: "32px", height: "32px" }}
              />
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Client</th>
                  <th>Email</th>
                  <th>Plan</th>
                  <th>Status</th>
                  <th>Joined</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {clients.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      style={{
                        textAlign: "center",
                        color: "var(--text-muted)",
                        padding: "40px",
                      }}
                    >
                      No clients found
                    </td>
                  </tr>
                ) : (
                  clients.map((client) => (
                    <tr key={client.id}>
                      <td>
                        <div style={{ display: "flex", alignItems: "center" }}>
                          <div className="avatar">
                            {getInitials(client.name)}
                          </div>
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
                      <td>
                        {new Date(client.created_at).toLocaleDateString(
                          "en-IN",
                        )}
                      </td>
                      <td>
                        <div style={{ display: "flex", gap: "8px" }}>
                          <button
                            onClick={() => openAssign(client)}
                            style={{
                              background: "rgba(34,197,94,0.1)",
                              border: "1px solid rgba(34,197,94,0.2)",
                              color: "#22c55e",
                              padding: "6px 12px",
                              fontSize: "12px",
                              borderRadius: "6px",
                            }}
                          >
                            Assign Plan
                          </button>
                          <button
                            onClick={() => openEdit(client)}
                            style={{
                              background: "rgba(245,166,35,0.1)",
                              border: "1px solid rgba(245,166,35,0.2)",
                              color: "var(--gold)",
                              padding: "6px 12px",
                              fontSize: "12px",
                              borderRadius: "6px",
                            }}
                          >
                            Edit
                          </button>
                          {client.is_active ? (
                            <button
                              onClick={() => handleDeactivate(client)}
                              style={{
                                background: "rgba(239,68,68,0.1)",
                                border: "1px solid rgba(239,68,68,0.2)",
                                color: "var(--danger)",
                                padding: "6px 12px",
                                fontSize: "12px",
                                borderRadius: "6px",
                              }}
                            >
                              Deactivate
                            </button>
                          ) : (
                            <span
                              style={{
                                color: "var(--text-muted)",
                                fontSize: "12px",
                                padding: "6px 12px",
                              }}
                            >
                              Inactive
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              gap: "8px",
              marginTop: "16px",
            }}
          >
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="btn-secondary"
              style={{ padding: "8px 16px", opacity: page === 1 ? 0.5 : 1 }}
            >
              Previous
            </button>
            <span
              style={{
                color: "var(--text-muted)",
                padding: "8px 16px",
                fontSize: "14px",
              }}
            >
              Page {page} of {pagination.totalPages}
            </span>
            <button
              onClick={() =>
                setPage((p) => Math.min(pagination.totalPages, p + 1))
              }
              disabled={page === pagination.totalPages}
              className="btn-secondary"
              style={{
                padding: "8px 16px",
                opacity: page === pagination.totalPages ? 0.5 : 1,
              }}
            >
              Next
            </button>
          </div>
        )}
      </div>

      {/* Add Client Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "24px",
              }}
            >
              <h2 className="modal-title" style={{ margin: 0 }}>
                Add New Client
              </h2>
              <button
                onClick={() => setShowModal(false)}
                style={{
                  background: "transparent",
                  color: "var(--text-muted)",
                  fontSize: "20px",
                  padding: "0",
                }}
              >
                ×
              </button>
            </div>
            <p
              style={{
                color: "var(--text-muted)",
                fontSize: "13px",
                marginBottom: "20px",
              }}
            >
              An invite link will be sent to the client's email to set their
              password.
            </p>
            <form onSubmit={handleInvite}>
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input
                  type="text"
                  placeholder="e.g. Rahul Verma"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input
                  type="email"
                  placeholder="rahul@email.com"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                  required
                />
              </div>
              <div style={{ display: "flex", gap: "12px", marginTop: "8px" }}>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="btn-secondary"
                  style={{ flex: 1, padding: "12px" }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={submitting}
                  style={{
                    flex: 1,
                    padding: "12px",
                    opacity: submitting ? 0.7 : 1,
                  }}
                >
                  {submitting ? "Sending..." : "Send Invite"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Client Modal */}
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "24px",
              }}
            >
              <h2 className="modal-title" style={{ margin: 0 }}>
                Edit Client
              </h2>
              <button
                onClick={() => setShowEditModal(false)}
                style={{
                  background: "transparent",
                  color: "var(--text-muted)",
                  fontSize: "20px",
                  padding: "0",
                }}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input
                  type="text"
                  value={editData.name}
                  onChange={(e) =>
                    setEditData({ ...editData, name: e.target.value })
                  }
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  value={editData.is_active}
                  onChange={(e) =>
                    setEditData({
                      ...editData,
                      is_active: parseInt(e.target.value),
                    })
                  }
                >
                  <option value={1}>Active</option>
                  <option value={0}>Inactive</option>
                </select>
              </div>
              <div style={{ display: "flex", gap: "12px", marginTop: "8px" }}>
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="btn-secondary"
                  style={{ flex: 1, padding: "12px" }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={submitting}
                  style={{
                    flex: 1,
                    padding: "12px",
                    opacity: submitting ? 0.7 : 1,
                  }}
                >
                  {submitting ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assign Plan Modal */}
      {showAssignModal && (
        <div
          className="modal-overlay"
          onClick={() => setShowAssignModal(false)}
        >
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "24px",
              }}
            >
              <h2 className="modal-title" style={{ margin: 0 }}>
                Assign Plan to {assignClient?.name}
              </h2>
              <button
                onClick={() => setShowAssignModal(false)}
                style={{
                  background: "transparent",
                  color: "var(--text-muted)",
                  fontSize: "20px",
                  padding: "0",
                }}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleAssignPlan}>
              <div className="form-group">
                <label className="form-label">Membership Plan</label>
                <select
                  value={assignData.plan_id}
                  onChange={(e) =>
                    setAssignData({ ...assignData, plan_id: e.target.value })
                  }
                  required
                >
                  <option value="">Select a plan</option>
                  {plans.map((plan) => (
                    <option key={plan.id} value={plan.id}>
                      {plan.name} — ₹
                      {Number(plan.price).toLocaleString("en-IN")} (
                      {plan.duration_in_months} mo)
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Start Date</label>
                <input
                  type="date"
                  value={assignData.start_date}
                  onChange={(e) =>
                    setAssignData({ ...assignData, start_date: e.target.value })
                  }
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Payment Method</label>
                <select
                  value={assignData.payment_method}
                  onChange={(e) =>
                    setAssignData({
                      ...assignData,
                      payment_method: e.target.value,
                    })
                  }
                >
                  <option value="cash">Cash</option>
                  <option value="upi">UPI</option>
                  <option value="card">Card</option>
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Reference Note (optional)</label>
                <input
                  type="text"
                  placeholder="e.g. UPI transaction ID"
                  value={assignData.reference_note}
                  onChange={(e) =>
                    setAssignData({
                      ...assignData,
                      reference_note: e.target.value,
                    })
                  }
                />
              </div>
              <div style={{ display: "flex", gap: "12px", marginTop: "8px" }}>
                <button
                  type="button"
                  onClick={() => setShowAssignModal(false)}
                  className="btn-secondary"
                  style={{ flex: 1, padding: "12px" }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={submitting}
                  style={{
                    flex: 1,
                    padding: "12px",
                    opacity: submitting ? 0.7 : 1,
                  }}
                >
                  {submitting ? "Assigning..." : "Assign Plan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Clients;
