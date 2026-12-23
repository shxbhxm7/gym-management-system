import LiftArtwork from "./LiftArtwork";
import PasswordField from "./PasswordField";
import AuthFrame from "./AuthFrame";
import React from "react";
import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import api from "../../api/axios";
import toast from "react-hot-toast";

export default function Login({ member = false }) {
  const role = member ? "client" : "admin";
  const gymId =
    new URLSearchParams(location.search).get("gymId") ||
    localStorage.getItem("gfGym") ||
    "";
  const [error, setError] = useState("");
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    ...(member ? { gymId } : {}),
  });
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const [canRecover,setCanRecover]=useState(false);
  const [registrationOpen, setRegistrationOpen] = useState(false);
  useEffect(() => {

      api
        .get("/auth/config")
        .then(({ data }) => {setRegistrationOpen(!member && data.registrationOpen);setCanRecover(data.recoveryAvailable!==false);})
        .catch(() => {});
  }, [member]);
  const navigate = useNavigate();

  const handleChange = (e) =>
    setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await api.post(`/auth/${role}/login`, formData);
      localStorage.setItem("gfRole", role);
      if (member) localStorage.setItem("gfGym", formData.gymId);
      login(response.data.user);
      toast.success("Welcome back!");
      navigate(`/${role}/dashboard`, { replace: true });
    } catch (error) {
      setError(error.response?.data?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthFrame
      artwork={<LiftArtwork />}
      title={member ? "Ready for your next session?" : "Welcome back"}
      description={
        member
          ? "Check your plan, renewal date and payments."
          : "Your gym, at a glance."
      }
    >
      <div className="switch">
        <Link aria-current={!member ? "page" : undefined} to="/admin/login">
          Admin
        </Link>
        <Link aria-current={member ? "page" : undefined} to="/client/login">
          Member
        </Link>
      </div>
      <form onSubmit={handleSubmit}>
        {member && (
          <label>
            Gym ID
            <input
              name="gymId"
              defaultValue={gymId}
              inputMode="numeric"
              pattern="[0-9]+"
              required
              placeholder="From your invitation"
              onChange={handleChange}
            />
          </label>
        )}
        <label>
          Email address
          <input
            type="email"
            name="email"
            required
            autoComplete="username"
            placeholder="you@example.com"
            onChange={handleChange}
          />
        </label>
        <label htmlFor="password">Password</label>
        <PasswordField
          name="password"
          required
          autoComplete="current-password"
          placeholder="Enter your password"
          onChange={handleChange}
        />
        {canRecover&&<Link className="recover" to={"/forgot?role=" + role}>
          Forgot password?
        </Link>}
        {error && <p role="alert">{error}</p>}
        <button className="btn-primary" type="submit" disabled={loading}>
          {loading ? "Signing in…" : "Sign In"}{" "}
          <i aria-hidden="true" className="ti ti-arrow-right" />
        </button>
      </form>
      {!member && (
        <button
          className="demo"
          onClick={() => {
            sessionStorage.gfDemo = "1";
            location.assign("/admin/dashboard");
          }}
        >
          Explore read-only demo →
        </button>
      )}
      {registrationOpen && (
        <footer>
          New to GymFlow? <Link to="/admin/register">Register your gym</Link>
        </footer>
      )}
    </AuthFrame>
  );
}
