import React, { useState, useEffect } from "react";
import Sidebar from "../../components/common/Sidebar";
import Header from "../../components/common/Header";
import api from "../../api/axios";
import toast from "react-hot-toast";

const Plans = () => {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    duration_in_months: "",
    price: "",
  });
  const [editData, setEditData] = useState({
    name: "",
    duration_in_months: "",
    price: "",
    is_active: 1,
  });

  const fetchPlans = async () => {
    setLoading(true);
    try {
      const res = await api.get("/plans");
      setPlans(res.data.data);
    } catch (error) {
      toast.error("Failed to load plans");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPlans();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post("/plans", formData);
      toast.success("Plan created successfully");
      setShowModal(false);
      setFormData({ name: "", duration_in_months: "", price: "" });
      fetchPlans();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to create plan");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.put(`/plans/${selectedPlan.id}`, editData);
      toast.success("Plan updated successfully");
      setShowEditModal(false);
      fetchPlans();
    } catch (error) {
      toast.error("Failed to update plan");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (plan) => {
    if (!window.confirm(`Deactivate "${plan.name}"?`)) return;
    try {
      await api.delete(`/plans/${plan.id}`);
      toast.success("Plan deactivated");
      fetchPlans();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to deactivate plan");
    }
  };

  const openEdit = (plan) => {
    setSelectedPlan(plan);
    setEditData({
      name: plan.name,
      duration_in_months: plan.duration_in_months,
      price: plan.price,
      is_active: plan.is_active,
    });
    setShowEditModal(true);
  };

  const getDurationLabel = (months) => {
    if (months === 1) return "1 Month";
    if (months === 3) return "3 Months (Quarterly)";
    if (months === 6) return "6 Months";
    if (months === 12) return "12 Months (Annual)";
    return `${months} Months`;
  };

  return (
    <div className="app-layout">
      <Sidebar />
      <div className="main-content">
        <Header title="Membership Plans" />

        <div
          className="animate-rise"
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "20px",
            gap: "16px",
          }}
        >
          <div className="page-subtitle" style={{ marginTop: 0 }}>
            Create and manage the membership plans your members can subscribe to.
          </div>
          <button
            className="btn-primary"
            onClick={() => setShowModal(true)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              flexShrink: 0,
            }}
          >
            <i className="ti ti-plus" style={{ fontSize: "16px" }} />
            Add Plan
          </button>
        </div>

        {loading ? (
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              padding: "60px",
            }}
          >
            <div
              className="spinner"
              style={{ width: "32px", height: "32px" }}
            />
          </div>
        ) : (
          <div
            className="stagger"
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
              gap: "18px",
            }}
          >
            {plans.length === 0 ? (
              <div
                style={{
                  gridColumn: "1/-1",
                  textAlign: "center",
                  color: "var(--text-muted)",
                  padding: "60px",
                }}
              >
                No plans yet. Create your first membership plan.
              </div>
            ) : (
              plans.map((plan) => (
                <div
                  key={plan.id}
                  style={{
                    background: "var(--glass-bg)",
                    border: `1px solid ${plan.is_active ? "var(--gold-border)" : "var(--border)"}`,
                    borderRadius: "var(--radius-lg)",
                    overflow: "hidden",
                    position: "relative",
                    backdropFilter: "blur(var(--glass-blur)) saturate(160%)",
                    WebkitBackdropFilter: "blur(var(--glass-blur)) saturate(160%)",
                    boxShadow:
                      "var(--shadow-card), inset 0 1px 0 var(--glass-highlight)",
                    transition:
                      "transform 0.28s var(--ease-smooth), border-color 0.28s var(--ease-smooth), box-shadow 0.28s var(--ease-smooth)",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = "translateY(-4px)";
                    e.currentTarget.style.boxShadow =
                      "var(--shadow-card-hover), inset 0 1px 0 var(--glass-highlight)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = "translateY(0)";
                    e.currentTarget.style.boxShadow =
                      "var(--shadow-card), inset 0 1px 0 var(--glass-highlight)";
                  }}
                >
                  <div
                    style={{
                      height: "3px",
                      background: plan.is_active
                        ? "linear-gradient(90deg, transparent, #F5A623, #D4890A, transparent)"
                        : "rgba(255,255,255,0.08)",
                    }}
                  />
                  <div style={{ padding: "20px" }}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        marginBottom: "12px",
                      }}
                    >
                      <div>
                        <div
                          style={{
                            fontFamily: "'Manrope', sans-serif",
                            fontSize: "17px",
                            fontWeight: "800",
                            color: "var(--text-primary)",
                            letterSpacing: "-0.01em",
                          }}
                        >
                          {plan.name}
                        </div>
                        <div
                          style={{
                            fontSize: "13px",
                            color: "var(--text-muted)",
                            marginTop: "4px",
                          }}
                        >
                          {getDurationLabel(plan.duration_in_months)}
                        </div>
                      </div>
                      <span
                        className={`badge ${plan.is_active ? "badge-active" : "badge-expired"}`}
                      >
                        {plan.is_active ? "Active" : "Inactive"}
                      </span>
                    </div>
                    <div
                      style={{
                        fontFamily: "'Manrope', sans-serif",
                        fontSize: "32px",
                        fontWeight: "800",
                        color: "var(--gold)",
                        marginBottom: "18px",
                        letterSpacing: "-0.02em",
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      ₹{Number(plan.price).toLocaleString("en-IN")}
                      <span
                        style={{
                          fontSize: "14px",
                          color: "var(--text-muted)",
                          fontWeight: "400",
                          letterSpacing: 0,
                        }}
                      >
                        /plan
                      </span>
                    </div>
                    <div style={{ display: "flex", gap: "8px" }}>
                      <button
                        onClick={() => openEdit(plan)}
                        style={{
                          flex: 1,
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "6px",
                          background: "var(--gold-light)",
                          border: "1px solid var(--gold-border)",
                          color: "var(--gold)",
                          padding: "9px",
                          fontSize: "13px",
                          fontWeight: 600,
                          borderRadius: "var(--radius-sm)",
                        }}
                      >
                        <i className="ti ti-pencil" style={{ fontSize: "15px" }} />
                        Edit
                      </button>
                      {plan.is_active && (
                        <button
                          onClick={() => handleDelete(plan)}
                          style={{
                            flex: 1,
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: "6px",
                            background: "var(--danger-bg)",
                            border: "1px solid rgba(248,113,113,0.25)",
                            color: "var(--danger)",
                            padding: "9px",
                            fontSize: "13px",
                            fontWeight: 600,
                            borderRadius: "var(--radius-sm)",
                          }}
                        >
                          <i className="ti ti-ban" style={{ fontSize: "15px" }} />
                          Deactivate
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Create Plan Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <div className="modal-title">Create membership plan</div>
                <div className="modal-subtitle">
                  Define a name, duration, and price for the new plan.
                </div>
              </div>
              <button
                className="modal-close"
                onClick={() => setShowModal(false)}
              >
                <i className="ti ti-x" />
              </button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label className="form-label">Plan Name</label>
                <input
                  type="text"
                  placeholder="e.g. Monthly, Annual"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Duration (months)</label>
                <select
                  value={formData.duration_in_months}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      duration_in_months: e.target.value,
                    })
                  }
                  required
                >
                  <option value="">Select duration</option>
                  <option value="1">1 Month</option>
                  <option value="3">3 Months (Quarterly)</option>
                  <option value="6">6 Months</option>
                  <option value="12">12 Months (Annual)</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Price (₹)</label>
                <input
                  type="number"
                  placeholder="e.g. 1500"
                  value={formData.price}
                  onChange={(e) =>
                    setFormData({ ...formData, price: e.target.value })
                  }
                  min="0"
                  step="0.01"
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
                  style={{ opacity: submitting ? 0.7 : 1 }}
                >
                  {submitting ? "Creating..." : "Create Plan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Plan Modal */}
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <div className="modal-title">Edit plan</div>
                <div className="modal-subtitle">{selectedPlan?.name}</div>
              </div>
              <button
                className="modal-close"
                onClick={() => setShowEditModal(false)}
              >
                <i className="ti ti-x" />
              </button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="form-group">
                <label className="form-label">Plan Name</label>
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
                <label className="form-label">Duration (months)</label>
                <select
                  value={editData.duration_in_months}
                  onChange={(e) =>
                    setEditData({
                      ...editData,
                      duration_in_months: e.target.value,
                    })
                  }
                  required
                >
                  <option value="1">1 Month</option>
                  <option value="3">3 Months (Quarterly)</option>
                  <option value="6">6 Months</option>
                  <option value="12">12 Months (Annual)</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Price (₹)</label>
                <input
                  type="number"
                  value={editData.price}
                  onChange={(e) =>
                    setEditData({ ...editData, price: e.target.value })
                  }
                  min="0"
                  step="0.01"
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
                  style={{ opacity: submitting ? 0.7 : 1 }}
                >
                  {submitting ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Plans;
