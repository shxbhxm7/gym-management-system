import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api/axios";

const months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
const money = n => "₹" + Number(n).toLocaleString("en-IN");

export default function Revenue() {
  const year = new Date().getFullYear();
  const [report, setReport] = useState(null);
  const [month, setMonth] = useState(new Date().getMonth());
  useEffect(() => {
    const controller = new AbortController();
    api.get("/payments/revenue", {params:{year}, signal:controller.signal})
      .then(({data}) => setReport(data.data))
      .catch(() => { if (!controller.signal.aborted) setReport(false); });
    return () => controller.abort();
  }, [year]);

  if (!report) return <div className="panel">{report === false ? "Revenue unavailable" : "Loading revenue…"}</div>;
  const values = months.map((_, i) => Number(report.monthlyBreakdown.find(row => Number(row.month) === i+1)?.total_revenue || 0));
  const peak = Math.max(1, ...values);
  const plans = report.planBreakdown || [];
  const total = Number(report.totalRevenue || 0);

  return <div className="analytics">
    <section className="panel">
      <h2>Revenue overview<Link to="/admin/payments">Payments <i className="ti ti-arrow-up-right" aria-hidden="true"/></Link></h2>
      <div className="readout">
        <strong>{money(total)}</strong>
        <small>Full year · {year}</small>
        <output className="month-value" aria-live="polite">
          {months[month]} · {money(values[month])}
        </output>
      </div>
      <div className="bars">
        {months.map((label, i) => <button key={label} aria-label={label+" "+money(values[i])}
          aria-pressed={month === i} onClick={() => setMonth(i)}
          className={month === i ? "selected" : ""}>
          <span style={{height: (100 * values[i] / peak)+"%"}}/>{label}
        </button>)}
      </div>
    </section>
    <section className="panel">
      <h2>Top plans<small>By revenue · {year}</small></h2>
      {plans.length === 0 && <p className="empty-state">No paid plans yet</p>}
      {plans.slice(0,4).map(plan => <div className="share" key={plan.plan_name}>
        <div><span>{plan.plan_name}</span><b>{money(plan.total_revenue)}</b></div>
        <progress aria-label={plan.plan_name} value={Number(plan.total_revenue)} max={total || 1}/>
      </div>)}
    </section>
  </div>;
}
