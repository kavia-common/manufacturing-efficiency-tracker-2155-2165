import React, { createContext, useContext, useEffect, useMemo, useState } from "react";

const ROLE_STORAGE_KEY = "oee.role";

export const Roles = Object.freeze({
  OPERATOR: "operator",
  SUPERVISOR: "supervisor",
  MANAGER: "manager",
});

const RoleContext = createContext(null);

function getInitialRole() {
  const raw = (window.localStorage.getItem(ROLE_STORAGE_KEY) || "").toLowerCase();
  if (raw === Roles.SUPERVISOR || raw === Roles.MANAGER || raw === Roles.OPERATOR) return raw;
  return Roles.OPERATOR;
}

// PUBLIC_INTERFACE
export function RoleProvider({ children }) {
  /** Provides selected role to the app; persists to localStorage. */
  const [role, setRole] = useState(getInitialRole);

  useEffect(() => {
    window.localStorage.setItem(ROLE_STORAGE_KEY, role);
  }, [role]);

  const value = useMemo(() => ({ role, setRole, Roles }), [role]);

  return <RoleContext.Provider value={value}>{children}</RoleContext.Provider>;
}

// PUBLIC_INTERFACE
export function useRole() {
  /** Hook to access current role and update it. */
  const ctx = useContext(RoleContext);
  if (!ctx) throw new Error("useRole must be used within RoleProvider");
  return ctx;
}
