export default function MemberStatusBadge({ client }) {
  if (!client.is_active) return <span className="badge badge-neutral">Inactive</span>;
  switch (client.subscription_status) {
    case "frozen": return <span className="badge badge-neutral">Frozen</span>;
    case "expired": return <span className="badge badge-expired">Expired</span>;
    case "upcoming": return <span className="badge badge-neutral">Upcoming</span>;
    case "active": {
      const daysLeft = Math.max(0, Math.ceil((Date.parse(client.subscription_end_date) - Date.parse(new Date().toLocaleDateString("sv-SE",{timeZone:"Asia/Kolkata"}))) / 86400000));
      return daysLeft <= 7
        ? <span className="badge badge-expiring">{daysLeft}d left</span>
        : <span className="badge badge-active">Active</span>;
    }
    default: return <span className="badge badge-neutral">No plan</span>;
  }
}
