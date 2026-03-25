import React from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useRole, Roles } from "../state/role";

function hasAccess(role, section) {
  if (section === "operator") return true; // everyone can view operator for now
  if (section === "supervisor") return role === Roles.SUPERVISOR || role === Roles.MANAGER;
  if (section === "manager") return role === Roles.MANAGER;
  return false;
}

function defaultPathForRole(role) {
  if (role === Roles.OPERATOR) return "/operator";
  if (role === Roles.SUPERVISOR) return "/supervisor";
  if (role === Roles.MANAGER) return "/manager";
  return "/operator";
}

// PUBLIC_INTERFACE
export default function RoleGuard({ section }) {
  /** Simple role-based route guard. */
  const { role } = useRole();
  const loc = useLocation();

  if (!hasAccess(role, section)) {
    return <Navigate to={defaultPathForRole(role)} replace state={{ from: loc.pathname }} />;
  }

  return <Outlet />;
}
