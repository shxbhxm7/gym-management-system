import SpotlightCard from "../react-bits/SpotlightCard";
import CountUp from "../react-bits/CountUp";

export default function StatCard({label, value, sub, subColor, icon}) {
  return <SpotlightCard className="metric" spotlightColor="#c2fc48" intensity={0.09} flare={false}>
    <div>{label}<i className={"ti " + icon} aria-hidden="true" /></div>
    <strong>{Number.isSafeInteger(value) && value > 0
      ? <CountUp key={value} to={value} duration={0.48} />
      : value}</strong>
    {sub && <small style={{color:subColor}}>{sub}</small>}
  </SpotlightCard>;
}
