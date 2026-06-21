import React from "react";
const StatCard = ({ label, value, sub, subColor = "var(--success)", icon }) => (
  <div
    style={{
      background: "var(--bg-card)",
      border: "1px solid var(--border)",
      borderRadius: "12px",
      overflow: "hidden",
      position: "relative",
      padding: "18px",
    }}
  >
    <div
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        height: "2px",
        background: "linear-gradient(90deg, #F5A623, #D4890A)",
      }}
    />
    {icon && (
      <div
        style={{
          position: "absolute",
          top: "18px",
          right: "18px",
          background: "rgba(245,166,35,0.08)",
          borderRadius: "8px",
          width: "36px",
          height: "36px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <i
          className={`ti ${icon}`}
          style={{ fontSize: "18px", color: "var(--gold)" }}
          aria-hidden="true"
        />
      </div>
    )}
    <div
      style={{
        fontSize: "11px",
        color: "var(--text-muted)",
        textTransform: "uppercase",
        letterSpacing: "0.8px",
        marginBottom: "10px",
      }}
    >
      {label}
    </div>
    <div
      style={{
        fontSize: "28px",
        fontWeight: "700",
        color: "var(--text-primary)",
        lineHeight: 1,
      }}
    >
      {value}
    </div>
    {sub && (
      <div style={{ fontSize: "12px", marginTop: "6px", color: subColor }}>
        {sub}
      </div>
    )}
  </div>
);

export default StatCard;
