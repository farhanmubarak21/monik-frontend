//ProtectedRoute.jsx
import React from "react";
import { Navigate } from "react-router-dom";

export default function ProtectedRoute({ children, role }) {
  const token = localStorage.getItem("token") || sessionStorage.getItem("token");
  const userRole = localStorage.getItem("role") || sessionStorage.getItem("role");

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  const allowedRoles = Array.isArray(role) ? role : role ? [role] : [];

  if (allowedRoles.length > 0 && !allowedRoles.includes(userRole)) {
    
    return <Navigate to="/login" replace />;
  }

  return children;
}
