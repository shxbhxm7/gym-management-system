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
          style={{
            display: "flex",
            justifyContent: "flex-end",
            marginBottom: "20px",
          }}
        >
          <button
            className="btn-primary"
            onClick={() => import.meta.env.VITE_PUBLIC_TOUR==="true"?toast("Read-only demo"):setShowModal(true)}
            style={{ padding: "10px 20px" }}
          >
            + Add Plan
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
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
              gap: "16px",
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
                    background: "var(--bg-card)",
                    border: `1px solid ${plan.is_active ? "rgba(194,252,72,0.2)" : "var(--border)"}`,
                    borderRadius: "12px",
                    overflow: "hidden",
                    position: "relative",
                  }}
                >
                  <div
                    style={{
                      height: "3px",
                      background: plan.is_active
                        ? "linear-gradient(90deg, #c2fc48, #9be635)"
                        : "#333",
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
                            fontSize: "16px",
                            fontWeight: "700",
                            color: "var(--text-primary)",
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
                        fontSize: "28px",
                        fontWeight: "800",
                        color: "var(--accent)",
                        marginBottom: "16px",
                      }}
                    >
                      ₹{Number(plan.price).toLocaleString("en-IN")}
                      <span
                        style={{
                          fontSize: "14px",
                          color: "var(--text-muted)",
                          fontWeight: "400",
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
                          background: "rgba(194,252,72,0.1)",
                          border: "1px solid rgba(194,252,72,0.2)",
                          color: "var(--accent)",
                          padding: "8px",
                          fontSize: "13px",
                          borderRadius: "6px",
                        }}
                      >
                        Edit
                      </button>
                      {plan.is_active && (
                        <button
                          onClick={() => handleDelete(plan)}
                          style={{
                            flex: 1,
                            background: "rgba(239,68,68,0.08)",
                            border: "1px solid rgba(239,68,68,0.2)",
                            color: "var(--danger)",
                            padding: "8px",
                            fontSize: "13px",
                            borderRadius: "6px",
                          }}
                        >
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
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "24px",
              }}
            >
              <h2 className="modal-title" style={{ margin: 0 }}>
                Create Membership Plan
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
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "24px",
              }}
            >
              <h2 className="modal-title" style={{ margin: 0 }}>
                Edit Plan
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
    </div>
  );
};

export default Plans;
