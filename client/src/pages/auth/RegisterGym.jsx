import PasswordField from "./PasswordField";
import AuthFrame from "./AuthFrame";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../../api/axios";
import { useAuth } from "../../context/AuthContext";

export default function RegisterGym() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ gymName: "", adminName: "", adminEmail: "", password: "" });
  const [busy, setBusy] = useState(false);
  const fields = [
    ["gymName", "Gym name", "text"], ["adminName", "Your name", "text"],
    ["adminEmail", "Email address", "email"], ["password", "Password (at least 10 characters)", "password"],
  ];
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post("/auth/register-gym", form);
      login(data.user);
      navigate("/admin/dashboard", { replace: true });
      toast.success("Gym created.");
    } catch (err) {
      toast.error(err.response?.data?.message || "Registration failed");
    } finally {
      setBusy(false);
    }
  }
  return (
    <AuthFrame title="Create your gym" description="Start managing your members and plans.">
        <form onSubmit={submit}>
          {fields.map(([field, label, type]) => (
            <div className="form-group" key={field}>
              <label className="form-label" htmlFor={field}>{label}</label>
              {type === "password" ? <PasswordField name={field} required minLength={10} maxLength={72} autoComplete="new-password" value={form[field]} onChange={event => setForm({...form, [field]:event.target.value})}/> : <input name={field} id={field} type={type} required maxLength={255}
                value={form[field]} onChange={event => setForm(prev => ({ ...prev, [field]: event.target.value }))} />}
            </div>
          ))}
          <button type="submit" className="btn-primary" disabled={busy} style={{ width: "100%" }}>{busy ? "Creating..." : "Create gym"}</button>
        </form>
        <p style={{ marginTop: 20, textAlign: "center" }}><Link to="/admin/login" style={{ color: "var(--accent)" }}>Back to sign in</Link></p>
    </AuthFrame>
  );
}
