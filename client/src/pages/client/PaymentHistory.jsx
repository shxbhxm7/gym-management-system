import React, { useState, useEffect } from "react";
import Sidebar from "../../components/common/Sidebar";
import {Receipt} from "../../components/common/Tools";
import Header from "../../components/common/Header";
import { useAuth } from "../../context/AuthContext";
import api from "../../api/axios";
import toast from "react-hot-toast";

const PaymentHistory = () => {
  const { user } = useAuth();
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalPaid, setTotalPaid] = useState(0);

  useEffect(() => {
    const fetchPayments = async () => {
      try {
        const res = await api.get(`/payments/client/${user.id}`);
        setPayments(res.data.data.payments);
        const total = res.data.data.payments
          .filter((p) => p.status === "paid")
          .reduce((sum, p) => sum + Number(p.amount), 0);
        setTotalPaid(total);
      } catch (error) {
        toast.error("Failed to load payment history");
      } finally {
        setLoading(false);
      }
    };
    if (user?.id) fetchPayments();
  }, [user]);

  const getStatusBadge = (s) => {
    if (s === "paid") return <span className="badge badge-active">Paid</span>;
    if (s === "failed")
      return <span className="badge badge-expired">Failed</span>;
    return <span className="badge badge-expiring">Pending</span>;
  };

  return (
    <div className="app-layout">
      <Sidebar />
      <div className="main-content">
        <Header title="Payment History" />

        {/* Summary */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "16px",
            marginBottom: "24px",
            maxWidth: "500px",
          }}
        >
          <div
            style={{
              background: "var(--bg-card)",
              border: "1px solid var(--border)",
              borderRadius: "12px",
              padding: "18px",
              position: "relative",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                height: "2px",
                background: "linear-gradient(90deg, #c2fc48, #9be635)",
              }}
            />
            <div
              style={{
                fontSize: "11px",
                color: "var(--text-muted)",
                textTransform: "uppercase",
                letterSpacing: "0.8px",
                marginBottom: "8px",
              }}
            >
              Total Paid
            </div>
            <div
              style={{
                fontSize: "24px",
                fontWeight: "700",
                color: "var(--accent)",
              }}
            >
              ₹{totalPaid.toLocaleString("en-IN")}
            </div>
          </div>
          <div
            style={{
              background: "var(--bg-card)",
              border: "1px solid var(--border)",
              borderRadius: "12px",
              padding: "18px",
              position: "relative",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                height: "2px",
                background: "linear-gradient(90deg, #c2fc48, #9be635)",
              }}
            />
            <div
              style={{
                fontSize: "11px",
                color: "var(--text-muted)",
                textTransform: "uppercase",
                letterSpacing: "0.8px",
                marginBottom: "8px",
              }}
            >
              Transactions
            </div>
            <div
              style={{
                fontSize: "24px",
                fontWeight: "700",
                color: "var(--text-primary)",
              }}
            >
              {payments.length}
            </div>
          </div>
        </div>

        <div className="table-container">
          <div className="table-header">
            <span
              style={{
                fontSize: "15px",
                fontWeight: "600",
                color: "var(--text-primary)",
              }}
            >
              All Transactions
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
                  <th>Plan</th>
                  <th>Amount</th>
                  <th>Date</th>
                  <th>Period</th>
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
                      No payment records yet
                    </td>
                  </tr>
                ) : (
                  payments.map((payment) => (
                    <tr key={payment.id}>
                      <td data-label="Plan"
                        style={{
                          color: "var(--text-primary)",
                          fontWeight: "500",
                        }}
                      >
                        {payment.plan_name}
                      </td>
                      <td data-label="Amount" style={{ color: "var(--accent)", fontWeight: "600" }}>
                        ₹{Number(payment.amount).toLocaleString("en-IN")}
                      </td>
                      <td data-label="Date">
                        {new Date(payment.payment_date).toLocaleDateString(
                          "en-IN",
                        )}
                      </td>
                      <td data-label="Period"
                        style={{ fontSize: "12px", color: "var(--text-muted)" }}
                      >
                        {new Date(payment.start_date).toLocaleDateString(
                          "en-IN",
                        )}{" "}
                        →{" "}
                        {new Date(payment.end_date).toLocaleDateString("en-IN")}
                      </td>
                      <td data-label="Status">{getStatusBadge(payment.status)}<Receipt payment={payment}/></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

export default PaymentHistory;
