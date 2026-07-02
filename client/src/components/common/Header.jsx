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
      className="animate-rise"
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: "28px",
        gap: "16px",
      }}
    >
      <h1
        style={{
          fontFamily: "'Manrope', sans-serif",
          fontSize: "26px",
          fontWeight: "800",
          color: "var(--text-primary)",
          letterSpacing: "-0.02em",
        }}
      >
        {title}
      </h1>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "12px",
          background: "var(--glass-bg)",
          border: "1px solid var(--gold-border)",
          borderRadius: "14px",
          padding: "10px 16px",
          textAlign: "right",
          backdropFilter: "blur(var(--glass-blur)) saturate(160%)",
          WebkitBackdropFilter: "blur(var(--glass-blur)) saturate(160%)",
          boxShadow: "0 6px 20px rgba(0,0,0,0.25), inset 0 1px 0 var(--glass-highlight)",
        }}
      >
        <i
          className="ti ti-clock-hour-4"
          style={{ fontSize: "20px", color: "var(--gold)", opacity: 0.85 }}
          aria-hidden="true"
        />
        <div>
          <div
            style={{
              fontSize: "10.5px",
              color: "var(--text-muted)",
              letterSpacing: "0.8px",
              marginBottom: "2px",
              fontWeight: 600,
            }}
          >
            {formatDate(dateTime)}
          </div>
          <div
            style={{
              fontFamily: "'Manrope', sans-serif",
              fontSize: "19px",
              fontWeight: "800",
              color: "var(--gold)",
              letterSpacing: "0.5px",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {formatTime(dateTime)}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Header;
