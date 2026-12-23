import PasswordField from "./PasswordField";
import AuthFrame from "./AuthFrame";
import { Link } from "react-router-dom";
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
  const token = new URLSearchParams(window.location.hash.slice(1)).get("token") || searchParams.get("token");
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
    if (formData.password.length < 10) {
      toast.error("Password must be at least 10 characters");
      return;
    }
    setLoading(true);
    try {
      const response = await api.post("/auth/set-password", {
        token,
        password: formData.password,
      });
      localStorage.setItem("gfRole","client");
      localStorage.setItem("gfGym",response.data.user.gym_id);
      login(response.data.user);
      toast.success("Password set! Welcome to GymFlow.");
      navigate("/client/dashboard", { replace: true });
    } catch (error) {
      toast.error(error.response?.data?.message || "Invalid or expired link");
    } finally {
      setLoading(false);
    }
  };

  return <AuthFrame member title={token ? "Set your password" : "Invitation missing"} description={token ? "Use at least 10 characters to activate your account." : "Open the link in your invitation email to continue."}>
    {token && <form onSubmit={handleSubmit}>
      {["password", "confirmPassword"].map(name => <div key={name}><label htmlFor={name}>
        {name === "password" ? "New password" : "Confirm password"}
        </label><PasswordField name={name} autoComplete="new-password" required minLength={10} maxLength={72} onChange={handleChange}/>
      </div>)}
      <button type="submit" className="btn-primary" disabled={loading}>{loading ? "Activating…" : "Activate account"}</button>
    </form>}
    <footer><Link to="/client/login">Back to sign in</Link></footer>
  </AuthFrame>;
};

export default SetPassword;
