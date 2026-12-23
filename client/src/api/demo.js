// Synthetic data lives in this tab. The demo adapter never falls through to HTTP.
const date = (d) =>
  new Date(Date.now() + 86400000 * d).toISOString().slice(0, 10);
const user = {
  id: 1,
  role: "admin",
  gym_id: 17,
  name: "Demo Owner",
  email: "owner@example.test",
};
const plans = [
  "Starter",
  "Strength",
  "Conditioning",
  "Performance",
  "Unlimited",
].map((name, i) => ({
  name,
  id: i + 1,
  price: String(1000 + 500 * i) + ".00",
  duration_in_months: 1,
  is_active: 1,
}));
const names = [
  "Anya",
  "Dev",
  "Asha",
  "Kiran",
  "Neha",
  "Sam",
  "Maya",
  "Ishan",
  "Noor",
  "Ravi",
  "Mira",
  "Arjun",
  "Sara",
  "Tara",
  "Adi",
];
const members = Array.from({ length: 150 }, (_, i) => {
  const id = i + 1,
    plan = plans[i % 5],
    remaining = ((i * 13) % 30) - 3;
  return {
    id,
    name:
      names[i % 15] +
      " " +
      [
        "Shah",
        "Mehta",
        "Roy",
        "Rao",
        "Das",
        "Khan",
        "Sen",
        "Kapoor",
        "Jain",
        "Nair",
      ][Math.floor(i / 15)],
    email: "member" + id + "@example.test",
    is_active: 1,
    plan_name: plan.name,
    plan: plan.name,
    plan_id: plan.id,
    price: plan.price,
    duration_in_months: 1,
    period: id,
    created_at: date(-370),
    subscription_end_date: date(remaining),
    end_date: date(remaining),
    remaining,
    next_start: date(Math.max(0, remaining + 1)),
    subscription_status: remaining < 0 ? "expired" : "active",
  };
});
const payments = Array.from({ length: 12 }, (_, i) =>
  members
    .slice(0, 150 - i * 5)
    .map((m) => ({
      id: 2000 - i * 150 - m.id,
      client_name: m.name,
      client_email: m.email,
      plan_name: m.plan,
      amount: +m.price,
      status: "paid",
      payment_date: date(m.remaining - 30 * i - 29),
      payment_method: m.id % 2 ? "upi" : "cash",
      start_date: date(m.remaining - 30 * i - 29),
      end_date: date(m.remaining - 30 * i),
      reference_note: "Demo payment",
    })),
)
  .flat()
  .sort((a, b) => b.payment_date.localeCompare(a.payment_date));
const sum = (rows) => rows.reduce((s, r) => s + r.amount, 0);
const today = date(0),
  total = sum(
    payments.filter((p) => p.payment_date.startsWith(today.slice(0, 7))),
  );
export default async function demo(config) {
  const url = new URL(config.url, location.origin),
    path = url.pathname,
    q = { ...Object.fromEntries(url.searchParams), ...config.params };
  const send = (data) => ({ config, status: 200, headers: {}, data });
  if (path === "/auth/logout") {
    sessionStorage.removeItem("gfDemo");
    return send({});
  }
  if (config.method !== "get")
    throw {
      response: {
        status: 403,
        data: { message: "Read-only demo. Sign in to make changes." },
      },
    };
  const page = (rows) => {
    const limit = +q.limit || 10,
      n = +q.page || 1;
    return send({
      data: rows.slice((n - 1) * limit, n * limit),
      pagination: {
        total: rows.length,
        page: n,
        totalPages: Math.ceil(rows.length / limit),
      },
    });
  };
  const matches = (s) =>
    s.toLowerCase().includes((q.search || "").toLowerCase());
  const annual = payments.filter((p) =>
    p.payment_date.startsWith(String(q.year || today.slice(0, 4))),
  );
  if (path === "/auth/session") return send({ user });
  if (path === "/subscriptions/dashboard")
    return send({
      data: {
        monthlyRevenue: total,
        totalClients: 150,
        activeSubscriptions: 135,
        expiredSubscriptions: 15,
      },
    });
  if (path === "/plans") return send({ data: plans });
  if (path === "/clients")
    return page(
      members.filter(
        (m) => q.status !== "inactive" && matches(m.name + m.email),
      ),
    );
  if (path === "/payments")
    return page(
      annual.filter(
        (p) =>
          (!q.month || +q.month === +p.payment_date.slice(5, 7)) &&
          (!q.method || q.method === p.payment_method) &&
          (!q.from || q.from <= p.payment_date) &&
          (!q.to || q.to >= p.payment_date) &&
          (!q.status || ["all", "paid"].includes(q.status)) &&
          matches(p.client_name + p.client_email + p.id),
      ),
    );
  if (path === "/payments/revenue")
    return send({
      data: {
        totalRevenue: sum(annual),
        monthlyBreakdown: Array.from({ length: 12 }, (_, i) => {
          const rows = annual.filter(
            (p) => +p.payment_date.slice(5, 7) === i + 1,
          );
          return {
            month: i + 1,
            month_name: new Date(2020, i, 1).toLocaleString("en", {
              month: "long",
            }),
            total_revenue: sum(rows),
            transaction_count: rows.length,
          };
        }).filter((r) => r.transaction_count),
        planBreakdown: plans
          .map((p) => ({
            plan_name: p.name,
            total_revenue: sum(annual.filter((r) => r.plan_name === p.name)),
          }))
          .sort((a, b) => b.total_revenue - a.total_revenue),
      },
    });
  if (path === "/account")
    return send({
      gym: {
        name: "Summit Fitness",
        hours: "6 AM – 10 PM",
        contact: "Bengaluru",
      },
      sessions: [],
    });
  if (path === "/desk")
    return send({
      today,
      total: 42,
      due: members.filter((m) => m.remaining <= 7),
      visits: [42, 56, 60, 45, 43, 39, 55].map((total, i) => ({
        visit_day: date(-i),
        hr: 8,
        total,
      })),
      history: members
        .slice(1, 6)
        .map((m) => ({
          id: m.id,
          actor: user.name,
          action_name: "Checked in " + m.name,
          happened: today + " 08:30",
        })),
      quiet: members.slice(20, 23),
    });
  const m = members[Number(path.split("/").pop()) - 1];
  if (m && path.startsWith("/clients/"))
    return send({
      data: {
        ...m,
        subscriptions: [
          {
            ...m,
            start_date: date(m.remaining - 29),
            status: m.subscription_status,
          },
        ],
      },
    });
  if (m && path.startsWith("/payments/client/"))
    return send({
      data: { payments: payments.filter((p) => p.client_email === m.email) },
    });
  return send({ visits: [], data: [] });
}
