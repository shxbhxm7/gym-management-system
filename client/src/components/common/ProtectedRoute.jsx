import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

const ProtectedRoute = ({ children, requiredRole }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          height: "100vh",
          background: "var(--bg-primary)",
        }}
      >
        <div className="spinner" style={{ width: "40px", height: "40px" }} />
      </div>
    );
  }

  if (!user) return <Navigate to={requiredRole === "client" ? "/client/login" : "/admin/login"} replace />;
  if (requiredRole && user.role !== requiredRole)
    return <Navigate to={user.role === "client" ? "/client/dashboard" : "/admin/dashboard"} replace />;

  return children;
};

export default ProtectedRoute;
