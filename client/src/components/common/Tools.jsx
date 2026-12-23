import { useState } from "react";
import toast from "react-hot-toast";
import api from "../../api/axios";
import { useAuth } from "../../context/AuthContext";
import ActionDialog from "./ActionDialog";
import { methods, failure } from "../../pages/Desk";

export function Export({ path, params, columns }) {
  const [busy, set] = useState(false);
  async function download() {
    set(true);
    try {
      const rows = [];
      for (let page = 1; ; page++) {
        const { data } = await api.get(path, {
          params: { ...params, page, limit: 100 },
        });
        rows.push(...data.data);
        if (page >= data.pagination.totalPages || data.data.length < 100) break;
      }
      const quote = (value) => {
        let s = String(value ?? "");
        if (/^\s*[=+@-]|^[\t\r\n]/.test(s)) s = "'" + s;
        return '"' + s.replaceAll('"', '""') + '"';
      };
      const csv = [
        columns,
        ...rows.map((row) => columns.map((key) => row[key])),
      ]
        .map((r) => r.map(quote).join(","))
        .join("\r\n");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }),
      );
      a.download = "GymFlow-" + path.slice(1) + ".csv";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    } catch (e) {
      failure(e);
    } finally {
      set(false);
    }
  }
  return (
    <button className="table-action" onClick={download} disabled={busy}>
      {busy ? "Exporting…" : "Export CSV"}
    </button>
  );
}

export function Receipt({ payment: p }) {
  const { user } = useAuth();
  const [gym, set] = useState(null);
  const [settle, choose] = useState(false);
  if (p.status === "pending" && user.role === "admin")
    return (
      <>
        <button className="table-action" onClick={() => choose(true)}>
          Record payment
        </button>
        {settle && (
          <ActionDialog
            title={"Record ₹" + p.amount + " received from " + p.client_name}
            onDismiss={() => choose(false)}
          >
            <form
              className="desk"
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await api.post("/payments/" + p.id + "/settle", {
                    method: e.currentTarget.choice.value,
                  });
                  location.reload();
                } catch (e) {
                  failure(e);
                }
              }}
            >
              <select name="choice" aria-label="Received via">
                {methods.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
              <button className="btn-primary">Confirm payment received</button>
            </form>
          </ActionDialog>
        )}
      </>
    );
  if (p.status !== "paid") return null;
  return (
    <>
      {" "}
      <button
        className="table-action"
        onClick={() =>
          api
            .get("/account")
            .then((r) => set(r.data.gym))
            .catch(failure)
        }
      >
        Receipt
      </button>
      {gym && (
        <ActionDialog
          title={"Receipt #" + user.gym_id + "-" + p.id}
          onDismiss={() => set(null)}
        >
          <div className="desk receipt">
            {gym.logo && (
              <img alt="Gym logo" src={gym.logo} style={{ maxWidth: "100%" }} />
            )}
            <h2>{gym.name}</h2>
            <p>{gym.contact}</p>
            <b>
              {p.client_name || user.name} · {p.plan_name}
            </b>
            <p>
              {p.start_date} to {p.end_date}
            </p>
            <p>
              Paid on {p.payment_date} · {p.payment_method}
            </p>
            <h2>
              ₹
              {Number(p.amount).toLocaleString("en-IN", {
                minimumFractionDigits: 2,
              })}{" "}
              paid
            </h2>
            <button className="btn-primary" onClick={() => window.print()}>
              Print / Save PDF
            </button>
            {user.role === "admin" && (
              <button
                className="table-action"
                onClick={() =>
                  api
                    .post("/payments/" + p.id + "/receipt")
                    .then(() => toast.success("Receipt sent"))
                    .catch(failure)
                }
              >
                Email member
              </button>
            )}
          </div>
        </ActionDialog>
      )}
    </>
  );
}

export function ActivationLink({url,close}){
  return <ActionDialog title="Private activation link" onDismiss={close}>
    <div className="desk">
      <p>Share only with the intended member. This link works once within 24 hours. Creating a new link cancels the old one.</p>
      <input readOnly aria-label="Activation link" value={url} onFocus={e=>e.target.select()}/>
      <button className="btn-primary" onClick={async()=>{
        try{await navigator.clipboard.writeText(url);toast.success("Link copied");}
        catch{toast.error("Select the link and copy it manually.");}
      }}>Copy link</button>
    </div>
  </ActionDialog>;
}

export function Profile({ client: c, refresh }) {
  const [activation,setActivation]=useState(null);
  const [details, set] = useState(null),
    [busy, lock] = useState(false);
  async function open() {
    try {
      const [profile, payments, visits] = await Promise.all(
        ["/clients/", "/payments/client/", "/desk/member/"].map((path) =>
          api.get(path + c.id),
        ),
      );
      set({
        plans: profile.data.data.subscriptions,
        payments: payments.data.data.payments,
        visits: visits.data.visits,
      });
    } catch (e) {
      failure(e);
    }
  }
  async function run(url, body, msg) {
    lock(true);
    try {
      const { data } = await api.post(url, body);
      if(data.activationLink){set(null);setActivation(data.activationLink);return;}
      if (data.emailSent === false) return toast.error(data.message);
      toast.success(msg);
      set(null);
      refresh();
    } catch (e) {
      failure(e);
    } finally {
      lock(false);
    }
  }
  const active = c.subscription_status === "active",
    frozen = c.subscription_status === "frozen";
  return (
    <>
      <button className="table-action" onClick={open}>
        Profile
      </button>
      {activation&&<ActivationLink url={activation} close={()=>setActivation(null)}/>}
      {details && (
        <ActionDialog title={c.name} busy={busy} onDismiss={() => set(null)}>
          <div className="desk">
            <p>
              {c.email} {c.phone}
            </p>
            {active && (
              <button
                disabled={busy}
                className="btn-primary"
                onClick={() => run("/desk/visit", { id: c.id }, "Checked in")}
              >
                Check in
              </button>
            )}
            {!!c.is_active && !!c.pending_invite && (
              <button
                disabled={busy}
                className="table-action"
                onClick={() =>
                  run(
                    "/auth/invite-client",
                    { email: c.email, name: c.name },
                    "Invitation sent",
                  )
                }
              >
                Reissue invitation
              </button>
            )}
            {(active || frozen) && (
              <button
                disabled={busy}
                className="table-action"
                onClick={() =>
                  run(
                    "/desk/hold/" + c.period,
                    { freeze: active },
                    active ? "Membership frozen" : "Membership resumed",
                  )
                }
              >
                {active ? "Freeze membership" : "Resume membership"}
              </button>
            )}
            <h2>Membership history</h2>
            {details.plans.map((s) => (
              <p key={s.id}>
                {s.plan_name} · {s.start_date} – {s.end_date}
              </p>
            ))}
            <h2>Payments</h2>
            {details.payments.map((p) => (
              <p key={p.id}>
                {p.payment_date} · ₹{p.amount} · {p.status}
              </p>
            ))}
            <h2>Recent visits</h2>
            {details.visits.map((v) => (
              <p key={v.visit_day}>{v.visit_day}</p>
            ))}
          </div>
        </ActionDialog>
      )}
    </>
  );
}
