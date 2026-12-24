import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import AuthFrame from "./auth/AuthFrame";
import Sidebar from "../components/common/Sidebar";
import Header from "../components/common/Header";
import toast from "react-hot-toast";

const message = (e) =>
  e.response?.data?.message || "Request failed. Try again.";
const loginPath = (role, gym) =>
  role === "client" ? "/client/login?gymId=" + gym : "/admin/login";
export function Recovery({ reset = false }) {
  const role =
    new URLSearchParams(location.search).get("role") === "client"
      ? "client"
      : "admin";
  const [busy, setBusy] = useState(false),
    [result, setResult] = useState("");
  async function submit(e) {
    e.preventDefault();
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    try {
      if (reset) {
        const token = new URLSearchParams(location.hash.slice(1)).get("token");
        if (fields.password !== fields.confirm)
          return setResult("Passwords do not match.");
        const { data } = await api.post("/account/reset", {
          token,
          password: fields.password,
        });
        location.replace(loginPath(data.role, data.gymId));
      } else
        setResult(
          (await api.post("/account/forgot", { ...fields, role })).data.message,
        );
    } catch (e) {
      setResult(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <AuthFrame
      title={reset ? "Choose a password" : "Forgot password?"}
      description={
        reset
          ? "Use at least 10 characters."
          : "Enter your " +
            (role === "client" ? "member" : "admin") +
            " account details."
      }
    >
      <form onSubmit={submit}>
        {reset ? (
          <>
            <label>
              New password
              <input
                name="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={10}
              />
            </label>
            <label>
              Confirm password
              <input
                name="confirm"
                type="password"
                autoComplete="new-password"
                required
                minLength={10}
              />
            </label>
          </>
        ) : (
          <>
            {role === "client" && (
              <label>
                Gym ID
                <input
                  name="gymId"
                  required
                  inputMode="numeric"
                  pattern="[0-9]+"
                />
              </label>
            )}
            <label>
              Email address
              <input name="email" type="email" required />
            </label>
          </>
        )}
        {result && <p role="status">{result}</p>}
        <button className="btn-primary" disabled={busy}>
          {reset ? "Save password" : "Send reset link"}
        </button>
      </form>
      <footer>
        <Link to={"/" + role + "/login"}>Back to sign in</Link>
      </footer>
    </AuthFrame>
  );
}

async function resizeLogo(file) {
  if (
    !file ||
    file.size > 3000000 ||
    !["image/jpeg", "image/png", "image/webp"].includes(file.type)
  )
    throw Error();
  const img = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  const k = Math.min(1, 300 / img.width, 120 / img.height);
  canvas.width = Math.max(1, Math.round(img.width * k));
  canvas.height = Math.max(1, Math.round(img.height * k));
  canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
  img.close();
  return canvas.toDataURL("image/webp", 0.85);
}
export default function Account() {
  const { user, isAdmin, login } = useAuth();
  const [info, setInfo] = useState(null),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    api
      .get("/account")
      .then((r) => setInfo(r.data))
      .catch(() => setInfo(false));
  }, []);
  async function save(e) {
    e.preventDefault();
    const form = e.currentTarget,
      fields = Object.fromEntries(new FormData(form));
    setBusy(true);
    try {
      if (form.getAttribute("name") === "profile") {
        await api.put("/account", {
          logo: info.gym.logo || "",
          gymName: info.gym.name,
          hours: "",
          contact: "",
          ...fields,
          reminders: !!fields.reminders,
        });
        login({ ...user, name: fields.name });
        toast.success("Settings saved");
      } else {
        await api.post("/account/" + form.getAttribute("name"), fields);
        location.replace(loginPath(user.role, user.gym_id));
      }
    } catch (e) {
      toast.error(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <Header title="Settings" />
        {!info?.gym ? (
          <p>{info === false ? "Settings unavailable" : "Loading…"}</p>
        ) : (
          <div className="desk-grid">
            <form className="panel desk" name="profile" onSubmit={save}>
              <h2>{isAdmin() ? "Gym profile" : info.gym.name}</h2>
              <p>
                {user.email} · Gym {user.gym_id}
              </p>
              <label>
                Your name
                <input name="name" required defaultValue={user.name} />
              </label>
              {isAdmin() ? (
                <>
                  {info.gym.logo && (
                    <img
                      alt="Gym logo"
                      src={info.gym.logo}
                      style={{ maxWidth: "100%" }}
                    />
                  )}
                  <label>
                    Receipt logo
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={async (e) => {
                        try {
                          const logo = await resizeLogo(e.target.files[0]);
                          setInfo({ ...info, gym: { ...info.gym, logo } });
                        } catch {
                          toast.error("Choose a PNG, WebP or JPEG under 3 MB.");
                        }
                      }}
                    />
                  </label>
                  <label>
                    Gym name
                    <input
                      name="gymName"
                      required
                      defaultValue={info.gym.name}
                    />
                  </label>
                  <label>
                    Contact and address
                    <input
                      name="contact"
                      maxLength={150}
                      defaultValue={info.gym.contact}
                    />
                  </label>
                  <label>
                    Opening hours
                    <input
                      name="hours"
                      maxLength={150}
                      defaultValue={info.gym.hours}
                    />
                  </label>
                  <label>
                    <input
                      name="reminders"
                      type="checkbox"
                      defaultChecked={!!info.gym.reminders}
                    />{" "}
                    Email reminders at 7, 3 and 0 days before expiry
                  </label>
                  <p className="form-hint">{info.emailDeliveryConfigured ? "Email delivery is configured. Enable this option to notify members." : "In-app renewal notices are automatic. Email delivery will require a verified sender."}</p>
                </>
              ) : (
                <>
                  <label>
                    Phone
                    <input
                      type="tel"
                      name="phone"
                      maxLength={20}
                      defaultValue={info.phone}
                    />
                  </label>
                  <p>
                    {info.gym.hours} {info.gym.contact}
                  </p>
                </>
              )}
              <button className="btn-primary" disabled={busy}>
                Save changes
              </button>
            </form>
            <div className="panel desk">
              <form className="desk" name="password" onSubmit={save}>
                <h2>Change password</h2>
                <label>
                  Current password
                  <input
                    name="current"
                    autoComplete="current-password"
                    type="password"
                    required
                  />
                </label>
                <label>
                  New password
                  <input
                    name="password"
                    autoComplete="new-password"
                    type="password"
                    required
                    minLength={10}
                  />
                </label>
                <button className="table-action" disabled={busy}>
                  Update and sign out everywhere
                </button>
              </form>
              <h2>Active sessions · {info.sessions.length}</h2>
              {info.sessions.map((s, i) => (
                <small key={i}>
                  {s.current_session ? "This session" : "Other session"} expires{" "}
                  {s.expires_at} UTC
                </small>
              ))}
              <form name="logout-all" onSubmit={save}>
                <button className="table-action remove" disabled={busy}>
                  Sign out everywhere
                </button>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
