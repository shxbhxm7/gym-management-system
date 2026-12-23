import ActionDialog from "../../components/common/ActionDialog";
import React, { useState, useEffect } from "react";
import Sidebar from "../../components/common/Sidebar";
import {Export,Receipt} from "../../components/common/Tools";
import {methods} from "../Desk";
import Header from "../../components/common/Header";
import StatCard from "../../components/common/StatCard";
import api from "../../api/axios";
import toast from "react-hot-toast";

const Payments = () => {
  const [selected, setSelected] = useState(null);
  const [filters,update]=useState({search:new URLSearchParams(import.meta.env.VITE_PUBLIC_TOUR==="true"?location.hash.split("?")[1]:location.search).get("q")||"",method:"",from:"",to:""});
  const [payments, setPayments] = useState([]);
  const [revenue, setRevenue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("all");
  const [month, setMonth] = useState("");
  const [year, setYear] = useState(new Date().getFullYear());
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setLoading(true);
    api.get("/payments", { params: { ...filters,status, month, year: filters.from||filters.to||filters.search&&new URLSearchParams(import.meta.env.VITE_PUBLIC_TOUR==="true"?location.hash.split("?")[1]:location.search).has("q")?undefined:year, page, limit: 10 }, signal })
      .then(({ data }) => {
        if (signal.aborted) return;
        setPayments(data.data);
        setPagination(data.pagination);
      })
      .catch(() => {
        if (signal.aborted) return;
        setPayments([]);
        setPagination({});
        toast.error("Failed to load payments");
      })
      .finally(() => { if (!signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [filters,status, month, year, page]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    api.get("/payments/revenue", { params: { year }, signal })
      .then(({ data }) => {
        if (!signal.aborted) setRevenue({ year, report: data.data });
      })
      .catch(() => {
        if (!signal.aborted) setRevenue({ year, report: null });
      });
    return () => controller.abort();
  }, [year]);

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

  const report = revenue?.year === year ? revenue.report : undefined;
  const totalRevenue = report?.totalRevenue || 0;
  const totalTransactions =
    report?.monthlyBreakdown?.reduce((a, b) => a + Number(b.transaction_count), 0) ||
    0;
  const bestMonth = report?.monthlyBreakdown?.reduce(
    (a, b) => (Number(a.total_revenue) > Number(b.total_revenue) ? a : b),
    {},
  );

  return (
    <div className="app-layout">
      <Sidebar />
      <div className="main-content">
        <Header title="Payments & Revenue" />

        {/* Revenue Stats */}
        {!report ? (
          <p className="panel" role="status" style={{ marginBottom: 24 }}>
            {report === null ? "Revenue unavailable" : "Loading revenue…"}
          </p>
        ) : <div className="stats-grid" style={{ marginBottom: "24px" }}>
          <StatCard
            label="Annual Revenue"
            value={`₹${Number(totalRevenue).toLocaleString("en-IN")}`}
            sub={`Year ${year}`}
            subColor="var(--accent)"
            icon="ti-chart-bar"
          />
          <StatCard
            label="Paid transactions"
            value={totalTransactions}
            sub={String(year)}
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
            subColor="var(--accent)"
            icon="ti-trophy"
          />
          <StatCard
            label="Avg Monthly"
            value={`₹${report?.monthlyBreakdown?.length ? Math.round(totalRevenue / report.monthlyBreakdown.length).toLocaleString("en-IN") : 0}`}
            sub="Months with payments"
            icon="ti-calculator"
          />
        </div>}

        {/* Filters */}
        <div className="filters">
          <input aria-label="Search payments" placeholder="Name, email or receipt ID" maxLength={150} value={filters.search} onChange={e=>{update({...filters,search:e.target.value});setPage(1);}}/>
          <select aria-label="Method" value={filters.method} onChange={e=>{update({...filters,method:e.target.value});setPage(1);}}><option value="">All methods</option>{methods.map(m=><option key={m} value={m}>{m.replace("_"," ")}</option>)}</select>
          {["from","to"].map(key=><label key={key}>{key} <input type="date" value={filters[key]} onChange={e=>{update({...filters,[key]:e.target.value});setMonth("");setPage(1);}}/></label>)}
          <Export path="/payments" params={{...filters,status,month,year:filters.from||filters.to||filters.search&&new URLSearchParams(import.meta.env.VITE_PUBLIC_TOUR==="true"?location.hash.split("?")[1]:location.search).has("q")?undefined:year}} columns={["id","client_name","client_email","plan_name","amount","payment_date","payment_method","reference_note","status"]}/>
          <select aria-label="Payment status"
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
          <select aria-label="Payment month" disabled={!!(filters.from||filters.to)}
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
          <select aria-label="Payment year"
            value={year}
            onChange={(e) => {
              setYear(e.target.value);
              setPage(1);
            }}
            style={{ width: "120px" }}
          >
            {Array.from({length: Math.max(1, new Date().getFullYear()-2022)}, (_,i) => new Date().getFullYear()+1-i).map((y) => (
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
              {pagination.total || 0} {pagination.total === 1 ? "Transaction" : "Transactions"}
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
                      colSpan={7}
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
                      <td data-label="Client">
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
                      <td data-label="Plan">{payment.plan_name}</td>
                      <td data-label="Amount" style={{ color: "var(--accent)", fontWeight: "600" }}>
                        ₹{Number(payment.amount).toLocaleString("en-IN")}
                      </td>
                      <td data-label="Method">
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "5px",
                            background: "rgba(194,252,72,0.08)",
                            border: "1px solid rgba(194,252,72,0.18)",
                            borderRadius: "6px",
                            padding: "3px 8px",
                            fontSize: "12px",
                            color: "var(--accent)",
                            fontWeight: 600,
                            textTransform: "capitalize",
                          }}
                        >
                          {payment.payment_method?.replaceAll("_", " ") || "Unknown"}
                        </span>
                      </td>
                      <td data-label="Note">
                        <button type="button" className="table-action" onClick={() => setSelected(payment)}
                          aria-label={`View note for ${payment.client_name}, payment ${payment.id}`}>
                          <i className="ti ti-eye" aria-hidden="true" /> View
                        </button>
                      </td>
                      <td data-label="Date">
                        {new Date(payment.payment_date).toLocaleDateString(
                          "en-IN",
                        )}
                      </td>
                      <td data-label="Status">{getStatusBadge(payment.status)}<Receipt payment={payment}/></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>

        {selected && (
          <ActionDialog title="Payment note" onDismiss={() => setSelected(null)}>
            <p>{selected.client_name} · {selected.plan_name} · ₹{Number(selected.amount).toLocaleString("en-IN")}</p>
            <p className="payment-note">{selected.reference_note?.trim() || "No note was saved for this payment."}</p>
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
    </div>
  );
};

export default Payments;
