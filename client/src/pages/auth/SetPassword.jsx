import React from "react";
import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import api from "../../api/axios";
import toast from "react-hot-toast";

const SetPassword = () => {
  const [formData, setFormData] = useState({
    password: "",
    confirmPassword: "",
  });
  const [loading, setLoading] = useState(false);
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) =>
    setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.password !== formData.confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }
    if (formData.password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    setLoading(true);
    try {
      const response = await api.post("/auth/set-password", {
        token,
        password: formData.password,
      });
      login(response.data.user, response.data.token);
      toast.success("Password set! Welcome to GymFlow.");
      navigate("/client/dashboard");
    } catch (error) {
      toast.error(error.response?.data?.message || "Invalid or expired link");
    } finally {
      setLoading(false);
    }
  };

  const pageStyle = {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    overflow: "hidden",
    background:
      "linear-gradient(135deg, #060608 0%, #0d0a04 40%, #0a0806 60%, #060608 100%)",
  };

  const blobStyle = {
    position: "absolute",
    inset: 0,
    zIndex: 0,
    pointerEvents: "none",
    background: `
      radial-gradient(ellipse 80% 60% at 20% -10%, rgba(245,166,35,0.18) 0%, transparent 55%),
      radial-gradient(ellipse 60% 50% at 90% 10%, rgba(212,137,10,0.12) 0%, transparent 50%)
    `,
  };

  const gridStyle = {
    position: "absolute",
    inset: 0,
    zIndex: 0,
    pointerEvents: "none",
    backgroundImage: `
      linear-gradient(rgba(245,166,35,0.03) 1px, transparent 1px),
      linear-gradient(90deg, rgba(245,166,35,0.03) 1px, transparent 1px)
    `,
    backgroundSize: "40px 40px",
  };

  const cardStyle = {
    position: "relative",
    zIndex: 1,
    background:
      "linear-gradient(160deg, rgba(38,32,16,0.85), rgba(20,16,8,0.92) 50%, rgba(15,12,6,0.88))",
    border: "1px solid rgba(245,166,35,0.22)",
    borderRadius: "24px",
    padding: "44px 40px",
    width: "100%",
    maxWidth: "420px",
    backdropFilter: "blur(30px) saturate(180%)",
    WebkitBackdropFilter: "blur(30px) saturate(180%)",
    boxShadow:
      "0 32px 80px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.05) inset, 0 1px 0 rgba(245,166,35,0.3) inset",
  };

  if (!token) {
    return (
      <div style={pageStyle}>
        <div style={blobStyle} />
        <div style={gridStyle} />
        <div style={{ ...cardStyle, textAlign: "center" }}>
          <div style={{ fontSize: "48px", marginBottom: "16px" }}>⚠️</div>
          <div
            style={{
              color: "var(--text-primary)",
              fontSize: "18px",
              fontWeight: "600",
            }}
          >
            Invalid invite link
          </div>
          <div style={{ color: "var(--text-muted)", marginTop: "8px" }}>
            Please use the link from your invite email.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={pageStyle}>
      <div style={blobStyle} />
      <div style={gridStyle} />
      <div style={cardStyle}>
        <div
          style={{
            position: "absolute",
            top: 0,
            left: "10%",
            right: "10%",
            height: "2px",
            background:
              "linear-gradient(90deg, transparent, #F5A623, #ffce7a, #F5A623, transparent)",
            borderRadius: "2px",
          }}
        />
        <div style={{ textAlign: "center", marginBottom: "36px" }}>
          <div
            style={{
              fontSize: "36px",
              fontWeight: "800",
              fontFamily: "'Manrope', sans-serif",
              background:
                "linear-gradient(135deg, #ffce7a, #F5A623 50%, #D4890A)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
              letterSpacing: "-0.5px",
              marginBottom: "8px",
            }}
          >
            GymFlow
          </div>
          <div
            style={{
              fontSize: "13px",
              color: "rgba(180,150,80,0.7)",
              letterSpacing: "0.5px",
              fontWeight: 500,
            }}
          >
            Set your password to activate your account
          </div>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">New Password</label>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="Min. 6 characters"
              required
              style={{
                background: "rgba(245,166,35,0.04)",
                borderColor: "rgba(245,166,35,0.18)",
              }}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Confirm Password</label>
            <input
              type="password"
              name="confirmPassword"
              value={formData.confirmPassword}
              onChange={handleChange}
              placeholder="Repeat your password"
              required
              style={{
                background: "rgba(245,166,35,0.04)",
                borderColor: "rgba(245,166,35,0.18)",
              }}
            />
          </div>
          <button
            type="submit"
            className="btn-primary"
            disabled={loading}
            style={{
              width: "100%",
              padding: "13px",
              marginTop: "10px",
              opacity: loading ? 0.7 : 1,
              fontSize: "15px",
              borderRadius: "12px",
            }}
          >
            {loading ? "Activating..." : "Activate Account"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default SetPassword;
