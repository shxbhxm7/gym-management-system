import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../api/axios";
import Sidebar from "../components/common/Sidebar";
import Header from "../components/common/Header";
import ActionDialog from "../components/common/ActionDialog";

export const methods = ["cash", "upi", "card", "bank_transfer", "other"];
export function failure(e) {
  toast.error(
    e.response?.data?.message ||
      "Could not complete this request. Please retry.",
  );
}
function useDesk() {
  const [data, set] = useState(null);
  function refresh() {
    api
      .get("/desk")
      .then((r) => set(r.data?.due ? r.data : false))
      .catch(() => set(false));
  }
  useEffect(refresh, []);
  return [data, refresh];
}
const buckets = {
  Today: (r) => !r.frozen_on && r.remaining === 0,
  "Next 7 days": (r) => !r.frozen_on && r.remaining > 0,
  Expired: (r) => !r.frozen_on && r.remaining < 0,
  Frozen: (r) => !!r.frozen_on,
};
export function Summary() {
  const [data] = useDesk();
  if (!data)
    return data === null ? (
      <div className="pulse" />
    ) : (
      <Link to="/admin/desk">Open front desk →</Link>
    );
  return (
    <div className="quick">
      <Link to="/admin/desk">Check-ins today · {data.total}</Link>
      {Object.entries(buckets).map(([key, test]) => (
        <Link key={key} to={"/admin/desk?view=" + encodeURIComponent(key)}>
          {key === "Today" ? "Expiring today" : key} ·{" "}
          {data.due.filter(test).length}
        </Link>
      ))}
    </div>
  );
}
function Scanner({ close, refresh }) {
  const video = useRef(null);
  const [error, set] = useState("");
  useEffect(() => {
    let stopped = false,
      stream,
      timer;
    const release = () => stream?.getTracks().forEach((t) => t.stop());
    async function start() {
      try {
        const { default: decode } = await import("jsqr");
        if (stopped) return;
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment", width: { ideal: 640 } },
          audio: false,
        });
        if (stopped) return release();
        video.current.srcObject = stream;
        await video.current.play();
        const canvas = document.createElement("canvas"),
          ctx = canvas.getContext("2d", { willReadFrequently: true });
        async function scan() {
          if (stopped) return;
          const v = video.current;
          canvas.width = v.videoWidth;
          canvas.height = v.videoHeight;
          ctx.drawImage(v, 0, 0);
          const qr = decode(
            ctx.getImageData(0, 0, canvas.width, canvas.height).data,
            canvas.width,
            canvas.height,
          );
          if (!qr) {
            timer = setTimeout(scan, 240);
            return;
          }
          release();
          try {
            await api.post("/desk/visit", { code: qr.data });
            toast.success("Checked in");
            refresh();
            close();
          } catch (e) {
            set(e.response?.data?.message || "Check-in failed.");
          }
        }
        if (!stopped) scan();
      } catch {
        release();
        if (!stopped) set("Camera unavailable. Open Clients and use Check in.");
      }
    }
    start();
    return () => {
      stopped = true;
      release();
      clearTimeout(timer);
    };
  }, []);
  return (
    <ActionDialog title="Scan member pass" onDismiss={close}>
      {error ? (
        <p role="alert">{error}</p>
      ) : (
        <video muted playsInline ref={video} style={{ width: "100%" }} />
      )}
    </ActionDialog>
  );
}
function Renewal({ row, close, refresh }) {
  const [busy, set] = useState(false);
  async function submit(e) {
    e.preventDefault();
    set(true);
    try {
      const { data } = await api.post("/subscriptions", {
        client_id: row.id,
        plan_id: row.plan_id,
        renew_period: row.period,
        quote: row.price,
        start_date: row.next_start,
        payment_method: e.currentTarget.methodChoice.value,
      });
      toast.success("Renewed through " + data.data.endDate);
      close();
      refresh();
    } catch (e) {
      failure(e);
    } finally {
      set(false);
    }
  }
  return (
    <ActionDialog title={"Renew " + row.name} onDismiss={close} busy={busy}>
      <form className="desk" onSubmit={submit}>
        <p>
          {row.plan} · {row.duration_in_months} month(s) · ₹{row.price}
        </p>
        <p>
          Current end {row.end_date} · New start {row.next_start}
          {row.next_end && " · New end " + row.next_end}
        </p>
        <label>
          Payment received by
          <select name="methodChoice">
            {methods.map((m) => (
              <option key={m} value={m}>
                {m.replace("_", " ")}
              </option>
            ))}
          </select>
        </label>
        <button className="btn-primary" disabled={busy}>
          Record ₹{row.price} paid and renew
        </button>
      </form>
    </ActionDialog>
  );
}
export default function Desk() {
  const [data, refresh] = useDesk(),
    [params, change] = useSearchParams();
  const view = params.get("view") || "Today";
  const [renew, setRenew] = useState(null),
    [scan, setScan] = useState(false);
  const rows =
    data?.due?.filter(
      Object.hasOwn(buckets, view) ? buckets[view] : buckets.Today,
    ) || [];
  const days = {},
    hours = {};
  for (const v of data?.visits || []) {
    days[v.visit_day] = (days[v.visit_day] || 0) + Number(v.total);
    hours[v.hr] = (hours[v.hr] || 0) + Number(v.total);
  }
  const peak = Object.keys(hours).sort((a, b) => hours[b] - hours[a])[0];
  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <Header title="Front desk" />
        {!data ? (
          <p>
            {data === false
              ? "Front desk unavailable. Refresh to retry."
              : "Loading…"}
          </p>
        ) : (
          <>
            <section className="panel desk">
              <div className="desk-row">
                <h2>{data.total} check-ins today</h2>
                <button className="btn-primary" onClick={() => import.meta.env.VITE_PUBLIC_TOUR==="true"?toast("Camera disabled in this tour"):setScan(true)}>
                  Scan QR pass
                </button>
              </div>
              <div className="quick">
                {Object.entries(buckets).map(([key, test]) => (
                  <button
                    key={key}
                    aria-pressed={key === view}
                    onClick={() => change({ view: key })}
                  >
                    {key} · {data.due.filter(test).length}
                  </button>
                ))}
              </div>
              <h2>
                {view === "Frozen" ? "Frozen memberships" : "Renewal queue"}
              </h2>
              {!rows.length && <p>No memberships in this group.</p>}
              {rows.map((r) => (
                <div className="desk-row" key={r.id}>
                  <div>
                    <b>{r.name}</b>
                    <p>
                      {r.notice_ready && !r.frozen_on ? "Renewal reminder · " : ""}
                      {r.plan} ·{" "}
                      {r.frozen_on
                        ? "Frozen " + r.frozen_on
                        : "Ends " + r.end_date}
                    </p>
                  </div>
                  {r.is_active && !r.frozen_on ? (
                    <button
                      className="table-action"
                      onClick={() => setRenew(r)}
                    >
                      Renew · ₹{Number(r.price).toLocaleString("en-IN")}
                    </button>
                  ) : (
                    <Link to={"/admin/clients?q=" + encodeURIComponent(r.name)}>
                      Manage →
                    </Link>
                  )}
                </div>
              ))}
            </section>
            <div className="desk-grid">
              <section className="panel desk">
                <h2>Attendance · 7 days</h2>
                {peak ? (
                  <p>Busiest hour starts at {peak}:00 IST</p>
                ) : (
                  <p>No visits recorded yet.</p>
                )}
                {Object.entries(days).map(([day, n]) => (
                  <div className="desk-row" key={day}>
                    {day}
                    <progress
                      value={n}
                      max={Math.max(...Object.values(days))}
                    />
                    {n}
                  </div>
                ))}
                <h2>No visits in 14 days</h2>
                {data.quiet.map((c) => (
                  <Link
                    key={c.id}
                    to={"/admin/clients?q=" + encodeURIComponent(c.name)}
                  >
                    {c.name} →
                  </Link>
                ))}
                {!data.quiet.length && <p>All caught up.</p>}
              </section>
              <section className="panel desk">
                <h2>Recent activity</h2>
                {!data.history.length && (
                  <p>Check-ins and plan changes will appear here.</p>
                )}
                {data.history.map((r) => (
                  <div key={r.id}>
                    {r.action_name}
                    <p>
                      {r.actor} · {r.happened}
                    </p>
                  </div>
                ))}
              </section>
            </div>
          </>
        )}
        {scan && <Scanner close={() => setScan(false)} refresh={refresh} />}
        {renew && (
          <Renewal row={renew} close={() => setRenew(null)} refresh={refresh} />
        )}
      </main>
    </div>
  );
}
