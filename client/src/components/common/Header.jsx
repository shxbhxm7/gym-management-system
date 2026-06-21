import React from "react";
import { useState, useEffect } from "react";

const Header = ({ title }) => {
  const [dateTime, setDateTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setDateTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formatDate = (date) =>
    date
      .toLocaleDateString("en-IN", {
        weekday: "short",
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
      .toUpperCase();

  const formatTime = (date) =>
    date
      .toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
      })
      .toUpperCase();

  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: "28px",
      }}
    >
      <h1
        style={{
          fontSize: "22px",
          fontWeight: "700",
          color: "var(--text-primary)",
        }}
      >
        {title}
      </h1>
      <div
        style={{
          background: "rgba(245,166,35,0.08)",
          border: "1px solid rgba(245,166,35,0.2)",
          borderRadius: "10px",
          padding: "10px 16px",
          textAlign: "right",
        }}
      >
        <div
          style={{
            fontSize: "11px",
            color: "var(--gold)",
            letterSpacing: "0.5px",
            marginBottom: "2px",
          }}
        >
          {formatDate(dateTime)}
        </div>
        <div
          style={{
            fontSize: "18px",
            fontWeight: "700",
            color: "var(--gold)",
            letterSpacing: "1px",
          }}
        >
          {formatTime(dateTime)}
        </div>
      </div>
    </div>
  );
};

export default Header;
