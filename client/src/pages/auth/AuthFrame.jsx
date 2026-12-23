import Brand from "../../components/common/Brand";

export default function AuthFrame({title, description, member = false, artwork, children}) {
  return <main className="access">
    <Brand />
    {artwork ?? <div className="slogan"><p>
      {member ? "Your pace." : "Less admin."}<br />
      <span>{member ? "Your progress." : "More coaching."}</span>
    </p></div>}
    <section>
      <h1>{title}</h1>
      <p>{description}</p>
      {children}
    </section>
  </main>;
}
