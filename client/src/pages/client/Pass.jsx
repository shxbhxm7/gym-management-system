import { useState, useEffect } from "react";
import { QRCodeSVG } from "qrcode.react";
import api from "../../api/axios";
import { useAuth } from "../../context/AuthContext";
export default function Pass() {
  const [pass, set] = useState(null);
  const { user } = useAuth();
  useEffect(() => {
    let alive = true;
    const load = () =>
      api
        .get("/desk/pass")
        .then((r) => {
          if (alive) set(r.data);
        })
        .catch(() => {
          if (alive) set(false);
        });
    load();
    const timer = setInterval(load, 60000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, []);
  if (!pass?.code)
    return pass === false ? (
      <p>Pass unavailable. Ask the front desk for manual check-in.</p>
    ) : null;
  const month = new Date()
    .toLocaleDateString("sv-SE", { timeZone: "Asia/Kolkata" })
    .slice(0, 7);
  const first = new Date(month + "-01T00:00:00Z");
  const days = new Date(
    Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0),
  ).getUTCDate();
  const visited = new Set(pass.visits.map((v) => v.visit_day));
  return (
    <section className="panel desk">
      <div className="desk-row">
        <div>
          <h2>{user.name}</h2>
          <p>
            Gym {user.gym_id} · Member {user.id}
          </p>
          <p>Show this pass at reception. It refreshes every minute.</p>
        </div>
        <QRCodeSVG
          value={pass.code}
          size={180}
          marginSize={4}
          title="Member check-in pass"
        />
      </div>
      <details>
        <summary>Attendance · last 90 visits</summary>
        <p>{month} · Check-ins highlighted</p>
        <div className="calendar">
          {"SMTWTFS".split("").map((v, i) => (
            <b key={i}>{v}</b>
          ))}
          {Array.from({ length: days }, (_, i) => {
            const value = month + "-" + String(i + 1).padStart(2, "0");
            return (
              <span
                key={value}
                style={i ? {} : { gridColumnStart: first.getUTCDay() + 1 }}
                className={visited.has(value) ? "attended" : ""}
                aria-label={value + (visited.has(value) ? " attended" : "")}
              >
                {i + 1}
              </span>
            );
          })}
        </div>
        <div className="quick">
          {pass.visits.map((r) => (
            <span key={r.visit_day}>{r.visit_day}</span>
          ))}
          {!pass.visits.length && "No visits yet."}
        </div>
      </details>
    </section>
  );
}
