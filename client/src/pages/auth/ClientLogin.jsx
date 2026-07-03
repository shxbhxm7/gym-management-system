import React from "react";
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import api from "../../api/axios";
import toast from "react-hot-toast";

const ClientLogin = () => {
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) =>
    setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await api.post("/auth/client/login", formData);
      login(response.data.user, response.data.token);
      toast.success("Welcome back!");
      navigate("/client/dashboard");
    } catch (error) {
      toast.error(error.response?.data?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        position: "relative",
        overflow: "hidden",
        background:
          "linear-gradient(135deg, #060608 0%, #0d0a04 40%, #0a0806 60%, #060608 100%)",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 0,
          pointerEvents: "none",
          background: `
          radial-gradient(ellipse 80% 60% at 20% -10%, rgba(245,166,35,0.18) 0%, transparent 55%),
          radial-gradient(ellipse 60% 50% at 90% 10%, rgba(212,137,10,0.12) 0%, transparent 50%),
          radial-gradient(ellipse 50% 40% at 50% 100%, rgba(245,166,35,0.08) 0%, transparent 55%)
        `,
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 0,
          pointerEvents: "none",
          backgroundImage: `
          linear-gradient(rgba(245,166,35,0.03) 1px, transparent 1px),
          linear-gradient(90deg, rgba(245,166,35,0.03) 1px, transparent 1px)
        `,
          backgroundSize: "40px 40px",
        }}
      />

      <div
        style={{
          position: "relative",
          zIndex: 1,
          background:
            "linear-gradient(160deg, rgba(38,32,16,0.85) 0%, rgba(20,16,8,0.92) 50%, rgba(15,12,6,0.88) 100%)",
          border: "1px solid rgba(245,166,35,0.22)",
          borderRadius: "24px",
          padding: "44px 40px",
          width: "100%",
          maxWidth: "420px",
          backdropFilter: "blur(30px) saturate(180%)",
          WebkitBackdropFilter: "blur(30px) saturate(180%)",
          boxShadow:
            "0 32px 80px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.05) inset, 0 1px 0 rgba(245,166,35,0.3) inset",
        }}
      >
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
            Member Portal — Sign in to continue
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="you@email.com"
              required
              style={{
                background: "rgba(245,166,35,0.04)",
                borderColor: "rgba(245,166,35,0.18)",
              }}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="••••••••"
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
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <p
          style={{
            textAlign: "center",
            marginTop: "22px",
            color: "rgba(180,150,80,0.6)",
            fontSize: "13.5px",
          }}
        >
          Are you an admin?{" "}
          <Link
            to="/admin/login"
            style={{
              color: "var(--gold)",
              textDecoration: "none",
              fontWeight: "700",
            }}
          >
            Login here
          </Link>
        </p>
      </div>
    </div>
  );
};

export default ClientLogin;
