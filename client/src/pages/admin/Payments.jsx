import React, { useState, useEffect } from "react";
import Sidebar from "../../components/common/Sidebar";
import Header from "../../components/common/Header";
import StatCard from "../../components/common/StatCard";
import api from "../../api/axios";
import toast from "react-hot-toast";

const Payments = () => {
  const [payments, setPayments] = useState([]);
  const [revenue, setRevenue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("all");
  const [month, setMonth] = useState("");
  const [year, setYear] = useState(new Date().getFullYear());
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});

  const fetchPayments = async () => {
    setLoading(true);
    try {
      const [paymentsRes, revenueRes] = await Promise.all([
        api.get(
          `/payments?status=${status}&month=${month}&year=${year}&page=${page}&limit=10`,
        ),
        api.get(`/payments/revenue?year=${year}`),
      ]);
      setPayments(paymentsRes.data.data);
      setPagination(paymentsRes.data.pagination);
      setRevenue(revenueRes.data.data);
    } catch (error) {
      toast.error("Failed to load payments");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments();
  }, [status, month, year, page]);

  const months = [
    "",
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];

  const getStatusBadge = (s) => {
    if (s === "paid") return <span className="badge badge-active">Paid</span>;
    if (s === "failed")
      return <span className="badge badge-expired">Failed</span>;
    return <span className="badge badge-expiring">Pending</span>;
  };

  const totalRevenue = revenue?.totalRevenue || 0;
  const totalTransactions =
    revenue?.monthlyBreakdown?.reduce((a, b) => a + b.transaction_count, 0) ||
    0;
  const bestMonth = revenue?.monthlyBreakdown?.reduce(
    (a, b) => (Number(a.total_revenue) > Number(b.total_revenue) ? a : b),
    {},
  );

  return (
    <div className="app-layout">
      <Sidebar />
      <div className="main-content">
        <Header title="Payments & Revenue" />

        {/* Revenue Stats */}
        <div className="stats-grid" style={{ marginBottom: "24px" }}>
          <StatCard
            label="Annual Revenue"
            value={`₹${Number(totalRevenue).toLocaleString("en-IN")}`}
            sub={`Year ${year}`}
            subColor="var(--gold)"
            icon="ti-chart-bar"
          />
          <StatCard
            label="Total Transactions"
            value={totalTransactions}
            sub="This year"
            icon="ti-receipt"
          />
          <StatCard
            label="Best Month"
            value={bestMonth?.month_name || "—"}
            sub={
              bestMonth?.total_revenue
                ? `₹${Number(bestMonth.total_revenue).toLocaleString("en-IN")}`
                : ""
            }
            subColor="var(--gold)"
            icon="ti-trophy"
          />
          <StatCard
            label="Avg Monthly"
            value={`₹${revenue?.monthlyBreakdown?.length ? Math.round(totalRevenue / revenue.monthlyBreakdown.length).toLocaleString("en-IN") : 0}`}
            sub="Per month"
            icon="ti-calculator"
          />
        </div>

        {/* Filters */}
        <div style={{ display: "flex", gap: "12px", marginBottom: "20px" }}>
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            style={{ width: "160px" }}
          >
            <option value="all">All Status</option>
            <option value="paid">Paid</option>
            <option value="failed">Failed</option>
            <option value="pending">Pending</option>
          </select>
          <select
            value={month}
            onChange={(e) => {
              setMonth(e.target.value);
              setPage(1);
            }}
            style={{ width: "140px" }}
          >
            <option value="">All Months</option>
            {months.slice(1).map((m, i) => (
              <option key={i + 1} value={i + 1}>
                {m}
              </option>
            ))}
          </select>
          <select
            value={year}
            onChange={(e) => {
              setYear(e.target.value);
              setPage(1);
            }}
            style={{ width: "120px" }}
          >
            {[2024, 2025, 2026, 2027].map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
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
              {pagination.total || 0} Transactions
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
                  <th>Plan</th>
                  <th>Amount</th>
                  <th>Method</th>
                  <th>Note</th>
                  <th>Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {payments.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      style={{
                        textAlign: "center",
                        color: "var(--text-muted)",
                        padding: "40px",
                      }}
                    >
                      No transactions found
                    </td>
                  </tr>
                ) : (
                  payments.map((payment) => (
                    <tr key={payment.id}>
                      <td>
                        <div
                          style={{
                            fontWeight: "500",
                            color: "var(--text-primary)",
                          }}
                        >
                          {payment.client_name}
                        </div>
                        <div
                          style={{
                            fontSize: "12px",
                            color: "var(--text-muted)",
                          }}
                        >
                          {payment.client_email}
                        </div>
                      </td>
                      <td>{payment.plan_name}</td>
                      <td style={{ color: "var(--gold)", fontWeight: "600" }}>
                        ₹{Number(payment.amount).toLocaleString("en-IN")}
                      </td>
                      <td>
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "5px",
                            background: "rgba(245,166,35,0.08)",
                            border: "1px solid rgba(245,166,35,0.18)",
                            borderRadius: "6px",
                            padding: "3px 8px",
                            fontSize: "12px",
                            color: "var(--gold)",
                            fontWeight: 600,
                            textTransform: "capitalize",
                          }}
                        >
                          {payment.payment_method || "cash"}
                        </span>
                      </td>
                      <td
                        style={{
                          fontSize: "12px",
                          color: "var(--text-muted)",
                          maxWidth: "150px",
                        }}
                      >
                        {payment.reference_note || (
                          <span
                            style={{ color: "var(--text-muted)", opacity: 0.4 }}
                          >
                            —
                          </span>
                        )}
                      </td>
                      <td>
                        {new Date(payment.payment_date).toLocaleDateString(
                          "en-IN",
                        )}
                      </td>
                      <td>{getStatusBadge(payment.status)}</td>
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
    </div>
  );
};

export default Payments;
