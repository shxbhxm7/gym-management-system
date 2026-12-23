import { useState } from "react";

export default function PasswordField({name, ...props}) {
  const [visible, setVisible] = useState(false);
  const action = visible ? "Hide" : "Show";
  return <div className="password-field">
    <input {...props} name={name} id={name} type={visible ? "text" : "password"} />
    <button type="button" aria-label={action + (name === "confirmPassword" ? " confirmation" : " password")}
      onClick={() => setVisible(previous => !previous)}>
      <i aria-hidden="true" className={visible ? "ti ti-eye-off" : "ti ti-eye"}/>
    </button>
  </div>;
}
