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
    if (
      !window.confirm(
        `Deactivate ${client.name}? Their active plan will be cancelled.`,
      )
    )
      return;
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
      return <span className="badge badge-neutral">Inactive</span>;
    if (!client.subscription_status)
      return <span className="badge badge-neutral">No plan</span>;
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

  const activeCount = clients.filter(
    (c) => c.is_active && c.subscription_status,
  ).length;
  const inactiveCount = clients.filter((c) => !c.is_active).length;

  return (
    <div className="app-layout">
      <Sidebar />
      <div className="main-content">
        <div className="page-header animate-rise">
          <div>
            <div className="page-title">Clients</div>
            <div className="page-subtitle">
              Manage member accounts, plans, and payments
            </div>
          </div>
          <button className="btn-primary" onClick={() => setShowModal(true)}>
            <i className="ti ti-plus" style={{ marginRight: 6 }} />
            Add client
          </button>
        </div>

        {/* Summary strip */}
        <div className="stat-strip stagger">
          <div className="stat-chip">
            <div className="stat-chip-label">Total clients</div>
            <div className="stat-chip-value">{pagination.total || 0}</div>
          </div>
          <div className="stat-chip">
            <div className="stat-chip-label">Active on this page</div>
            <div className="stat-chip-value success">{activeCount}</div>
          </div>
          <div className="stat-chip">
            <div className="stat-chip-label">Inactive on this page</div>
            <div className="stat-chip-value muted">{inactiveCount}</div>
          </div>
        </div>

        {/* Toolbar */}
        <div className="toolbar">
          <div className="search-wrap">
            <i className="ti ti-search" />
            <input
              type="text"
              placeholder="Search by name or email..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            style={{ width: "170px" }}
          >
            <option value="all">All status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        {/* Table */}
        <div className="table-container">
          <div className="table-header">
            <span className="table-header-title">
              {pagination.total || 0}{" "}
              {pagination.total === 1 ? "client" : "clients"}
            </span>
          </div>
          {loading ? (
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                padding: "48px",
              }}
            >
              <div
                className="spinner"
                style={{ width: "28px", height: "28px" }}
              />
            </div>
          ) : clients.length === 0 ? (
            <div className="empty-state">
              <i className="ti ti-users" />
              <div className="empty-state-title">No clients yet</div>
              <div className="empty-state-sub">
                {search || status !== "all"
                  ? "Nothing matches your search or filter."
                  : "Add your first client to get started."}
              </div>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Client</th>
                  <th>Plan</th>
                  <th>Status</th>
                  <th>Joined</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody className="stagger">
                {clients.map((client) => (
                  <tr key={client.id}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center" }}>
                        <div
                          className={`avatar ${!client.is_active ? "faded" : ""}`}
                        >
                          {getInitials(client.name)}
                        </div>
                        <div>
                          <div className="client-name">{client.name}</div>
                          <div className="client-email">{client.email}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      {client.plan_name || (
                        <span style={{ color: "var(--text-muted)" }}>—</span>
                      )}
                    </td>
                    <td>{getStatusBadge(client)}</td>
                    <td>
                      {new Date(client.created_at).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                    <td>
                      <div className="row-actions">
                        <button
                          className="icon-btn success"
                          title="Assign plan"
                          onClick={() => openAssign(client)}
                        >
                          <i className="ti ti-calendar-plus" />
                        </button>
                        <button
                          className="icon-btn gold"
                          title="Edit client"
                          onClick={() => openEdit(client)}
                        >
                          <i className="ti ti-pencil" />
                        </button>
                        {client.is_active && (
                          <button
                            className="icon-btn danger"
                            title="Deactivate client"
                            onClick={() => handleDeactivate(client)}
                          >
                            <i className="ti ti-user-off" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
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
            <div className="modal-header">
              <div>
                <div className="modal-title">Add new client</div>
                <div className="modal-subtitle">
                  We'll email them a link to set their password.
                </div>
              </div>
              <button
                className="modal-close"
                onClick={() => setShowModal(false)}
              >
                <i className="ti ti-x" />
              </button>
            </div>
            <form onSubmit={handleInvite}>
              <div className="form-group">
                <label className="form-label">Full name</label>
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
                <label className="form-label">Email address</label>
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
              <div className="modal-actions">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={submitting}
                >
                  {submitting ? "Sending..." : "Send invite"}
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
            <div className="modal-header">
              <div className="modal-title">Edit client</div>
              <button
                className="modal-close"
                onClick={() => setShowEditModal(false)}
              >
                <i className="ti ti-x" />
              </button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="form-group">
                <label className="form-label">Full name</label>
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
                {editData.is_active === 0 && (
                  <div className="form-hint">
                    Setting this to inactive will cancel their active plan.
                  </div>
                )}
              </div>
              <div className="modal-actions">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={submitting}
                >
                  {submitting ? "Saving..." : "Save changes"}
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
            <div className="modal-header">
              <div>
                <div className="modal-title">Assign plan</div>
                <div className="modal-subtitle">For {assignClient?.name}</div>
              </div>
              <button
                className="modal-close"
                onClick={() => setShowAssignModal(false)}
              >
                <i className="ti ti-x" />
              </button>
            </div>
            <form onSubmit={handleAssignPlan}>
              <div className="form-group">
                <label className="form-label">Membership plan</label>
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
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Start date</label>
                  <input
                    type="date"
                    value={assignData.start_date}
                    onChange={(e) =>
                      setAssignData({
                        ...assignData,
                        start_date: e.target.value,
                      })
                    }
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Payment method</label>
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
                    <option value="bank_transfer">Bank transfer</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Reference note (optional)</label>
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
              <div className="modal-actions">
                <button
                  type="button"
                  onClick={() => setShowAssignModal(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={submitting}
                >
                  {submitting ? "Assigning..." : "Assign plan"}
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
