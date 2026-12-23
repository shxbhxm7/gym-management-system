export default function Header({ title }) {
  const date = new Date().toLocaleDateString("en-IN", { weekday:"short", day:"numeric", month:"short", year:"numeric" });
  return <header className="page-header">
    <h1 className="page-title">{title}</h1>
    <span className="today"><i className="ti ti-calendar" aria-hidden="true" />{date}</span>
  </header>;
}
