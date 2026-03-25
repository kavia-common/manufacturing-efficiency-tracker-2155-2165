import React, { useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import "./App.css";
import { RoleProvider } from "./state/role";
import OperatorPage from "./pages/OperatorPage";
import SupervisorPage from "./pages/SupervisorPage";
import ManagerPage from "./pages/ManagerPage";
import RoleGuard from "./routes/RoleGuard";
import { getSocket } from "./realtime/socket";

/**
 * App entry: Role-based OEE dashboard SPA
 * - Operator: event logging
 * - Supervisor: live dashboard
 * - Manager: reports
 */

// PUBLIC_INTERFACE
function App() {
  /** Root SPA component. Establishes websocket connection and router. */
  useEffect(() => {
    // Ensure socket is created early for connection indicator and live updates.
    const socket = getSocket();
    return () => {
      // Do not hard-disconnect to allow fast navigation in dev;
      // socket wrapper exposes closeSocket if needed.
      socket.off();
    };
  }, []);

  return (
    <RoleProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/operator" replace />} />

          <Route path="/operator" element={<OperatorPage />} />

          <Route element={<RoleGuard section="supervisor" />}>
            <Route path="/supervisor" element={<SupervisorPage />} />
          </Route>

          <Route element={<RoleGuard section="manager" />}>
            <Route path="/manager" element={<ManagerPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/operator" replace />} />
        </Routes>
      </BrowserRouter>
    </RoleProvider>
  );
}

export default App;
