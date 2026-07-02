import React from "react";

const StatCard = ({ label, value, sub, subColor = "var(--success)", icon }) => (
  <div
    className="stat-card-glass"
    style={{
      position: "relative",
      background: "var(--glass-bg)",
      border: "1px solid var(--border)",
      borderRadius: "var(--radius-lg)",
      overflow: "hidden",
      padding: "20px",
      backdropFilter: "blur(var(--glass-blur)) saturate(160%)",
      WebkitBackdropFilter: "blur(var(--glass-blur)) saturate(160%)",
      boxShadow: "var(--shadow-card), inset 0 1px 0 var(--glass-highlight)",
      transition: "transform 0.28s var(--ease-smooth), border-color 0.28s var(--ease-smooth), box-shadow 0.28s var(--ease-smooth)",
    }}
    onMouseEnter={(e) => {
      e.currentTarget.style.transform = "translateY(-4px)";
      e.currentTarget.style.borderColor = "var(--gold-border)";
      e.currentTarget.style.boxShadow =
        "var(--shadow-card-hover), inset 0 1px 0 var(--glass-highlight)";
    }}
    onMouseLeave={(e) => {
      e.currentTarget.style.transform = "translateY(0)";
      e.currentTarget.style.borderColor = "var(--border)";
      e.currentTarget.style.boxShadow =
        "var(--shadow-card), inset 0 1px 0 var(--glass-highlight)";
    }}
  >
    <div
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        height: "2px",
        background: "linear-gradient(90deg, transparent, #F5A623, #D4890A, transparent)",
        opacity: 0.9,
      }}
    />
    {icon && (
      <div
        style={{
          position: "absolute",
          top: "18px",
          right: "18px",
          background: "rgba(245,166,35,0.12)",
          border: "1px solid var(--gold-border)",
          borderRadius: "10px",
          width: "38px",
          height: "38px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: "0 4px 14px rgba(245,166,35,0.18)",
        }}
      >
        <i
          className={`ti ${icon}`}
          style={{ fontSize: "19px", color: "var(--gold)" }}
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
        fontWeight: 600,
        marginBottom: "12px",
      }}
    >
      {label}
    </div>
    <div
      style={{
        fontFamily: "'Manrope', sans-serif",
        fontSize: "30px",
        fontWeight: "800",
        color: "var(--text-primary)",
        lineHeight: 1,
        letterSpacing: "-0.02em",
        fontVariantNumeric: "tabular-nums",
      }}
    >
      {value}
    </div>
    {sub && (
      <div style={{ fontSize: "12px", marginTop: "8px", color: subColor, fontWeight: 500 }}>
        {sub}
      </div>
    )}
  </div>
);

export default StatCard;
