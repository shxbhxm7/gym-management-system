import {ActivationLink,Profile,Export} from "../../components/common/Tools";
import ActionDialog from "../../components/common/ActionDialog";
import MemberStatusBadge from "../../components/common/MemberStatusBadge";
import { getInitials } from "../../utils/formatters";
import React, { useState, useEffect, useRef } from "react";
import Sidebar from "../../components/common/Sidebar";
import Header from "../../components/common/Header";
import api from "../../api/axios";
import toast from "react-hot-toast";

const Clients = () => {
  const requestSequence = useRef(0);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(new URLSearchParams(import.meta.env.VITE_PUBLIC_TOUR==="true"?location.hash.split("?")[1]:location.search).get("q")||"");
  const [status, setStatus] = useState(new URLSearchParams(import.meta.env.VITE_PUBLIC_TOUR==="true"?location.hash.split("?")[1]:location.search).has("q")?"all":"active");
  const [removing, setRemoving] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});
  const [activation,setActivation]=useState(null);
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
    start_date: new Date().toLocaleDateString("sv-SE",{timeZone:"Asia/Kolkata"}),
    payment_method: "cash",
    reference_note: "",
  });

  const fetchClients = async () => {
    const sequence = ++requestSequence.current;
    setLoading(true);
    try {
      const res = await api.get("/clients", { params: { search, status, page, limit: 10 } });
      if (sequence !== requestSequence.current) return;
      setClients(res.data.data);
      setPagination(res.data.pagination);
    } catch (error) {
      if (sequence === requestSequence.current) toast.error("Failed to load clients");
    } finally {
      if (sequence === requestSequence.current) setLoading(false);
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
    const timer = setTimeout(fetchClients, search ? 250 : 0);
    return () => { clearTimeout(timer); requestSequence.current++; };
  }, [search, status, page]);

  useEffect(() => {
    fetchPlans();
  }, []);

  const handleInvite = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const response = await api.post("/auth/invite-client", formData);
      if (response.data.activationLink) setActivation(response.data.activationLink);
      else if (response.data.emailSent) toast.success(response.data.message);
      else toast.error(response.data.message);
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

  const handleDelete = async () => {
    if (!removing || deleting) return;
    setDeleting(true);
    try {
      await api.delete(`/clients/${removing.id}`);
      toast.success("Client moved to Inactive");
      setRemoving(null);
      if (page > 1 && clients.length === 1 && status === "active") setPage(page - 1);
      else await fetchClients();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not delete client");
    } finally {
      setDeleting(false);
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
        payment_status:assignData.payment_status||"paid",payment_method: assignData.payment_method,
        reference_note: assignData.reference_note,
      });
      toast.success("Plan assigned successfully");
      setShowAssignModal(false);
      setAssignData({
        plan_id: "",
        start_date: new Date().toLocaleDateString("sv-SE",{timeZone:"Asia/Kolkata"}),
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
      start_date: new Date().toLocaleDateString("sv-SE",{timeZone:"Asia/Kolkata"}),
      payment_method: "cash",
      reference_note: "",
    });
    setShowAssignModal(true);
  };



  const activeCount = clients.filter(
    (c) => c.is_active && c.subscription_status === "active",
  ).length;
  const inactiveCount = clients.filter((c) => !c.is_active).length;

  return (
    <div className="app-layout">
      <Sidebar />
      <div className="main-content">
        <div className="page-header">
          <div>
            <div className="page-title">Clients</div>
            <div className="page-subtitle">
              Manage member accounts, plans, and payments
            </div>
          </div>
          <button className="btn-primary" onClick={() => import.meta.env.VITE_PUBLIC_TOUR==="true"?toast("Read-only demo"):setShowModal(true)}>
            <i aria-hidden="true" className="ti ti-plus" style={{ marginRight: 6 }} />
            Add client
          </button>
        </div>

        {/* Summary strip */}
        <div className="stat-strip">
          <div className="stat-chip">
            <div className="stat-chip-label">Matching clients</div>
            <div className="stat-chip-value">{pagination.total || 0}</div>
          </div>
          <div className="stat-chip">
            <div className="stat-chip-label">Active plans on this page</div>
            <div className="stat-chip-value success">{activeCount}</div>
          </div>
          <div className="stat-chip">
            <div className="stat-chip-label">Inactive on this page</div>
            <div className="stat-chip-value muted">{inactiveCount}</div>
          </div>
        </div>

        <Export path="/clients" params={{search,status}} columns={["id","name","email","phone","plan_name","subscription_status","subscription_end_date"]}/>
        <div className="toolbar">
          <div className="search-wrap">
            <i className="ti ti-search" />
            <input
              type="text"
              placeholder="Name, email or phone"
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
            <option value="all">All clients</option>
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
              <tbody>
                {clients.map((client) => (
                  <tr key={client.id}>
                    <td data-label="Client">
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
                    <td data-label="Plan">
                      {client.plan_name || (
                        <span style={{ color: "var(--text-muted)" }}>—</span>
                      )}
                    </td>
                    <td data-label="Status"><MemberStatusBadge client={client} /></td>
                    <td data-label="Joined">
                      {new Date(client.created_at).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                    <td data-label="Actions">
                      <div className="row-actions"><Profile client={client} refresh={fetchClients}/>
                        <button
                          className="icon-btn success"
                          title="Assign plan"
                          onClick={() => openAssign(client)}
                        >
                          <i className="ti ti-calendar-plus" />
                        </button>
                        <button
                          className="icon-btn gold"
                          title={client.is_active?"Edit client":"Reactivate or edit client"}
                          onClick={() => openEdit(client)}
                        >
                          <i className="ti ti-pencil" />
                        </button>
                        <button type="button" className="table-action remove"
                          disabled={!client.is_active}
                          title={client.is_active ? "Move to Inactive" : "Already inactive"}
                          onClick={() => setRemoving(client)}>
                          <i className="ti ti-user-off" aria-hidden="true" /> Deactivate
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {removing && (
          <ActionDialog title={`Deactivate ${removing.name}?`} busy={deleting}
            onDismiss={() => setRemoving(null)} onConfirm={handleDelete}>
            <p>This moves the client to Inactive, ends their sessions and cancels their active plans. Payment history stays available.</p>
            <p>You can reactivate the account from Inactive → Edit. Cancelled plans will need to be reassigned.</p>
          </ActionDialog>
        )}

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

      {activation&&<ActivationLink url={activation} close={()=>setActivation(null)}/>}
      {/* Add Client Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <div className="modal-title">Add new client</div>
                <div className="modal-subtitle">
                  Create a private invitation to set their password.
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
                  {submitting ? "Creating..." : "Create invitation"}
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
                <label className="form-label">Payment status</label>
                <select value={assignData.payment_status||"paid"} onChange={e=>setAssignData({...assignData,payment_status:e.target.value})}><option value="paid">Paid</option><option value="pending">Pending · allow access</option></select>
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
