import React from "react";
import { useLocation,BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/common/ProtectedRoute";

import RegisterGym from "./pages/auth/RegisterGym";
import Login from "./pages/auth/Login";
import Ridges from "./components/common/Ridges";
import SetPassword from "./pages/auth/SetPassword";
const Dashboard = React.lazy(() => import("./pages/admin/Dashboard"));
const Clients = React.lazy(() => import("./pages/admin/Clients"));
const Plans = React.lazy(() => import("./pages/admin/Plans"));
const Payments = React.lazy(() => import("./pages/admin/Payments"));
const ClientDashboard = React.lazy(() => import("./pages/client/ClientDashboard"));
const PaymentHistory = React.lazy(() => import("./pages/client/PaymentHistory"));

import Account,{Recovery} from "./pages/Account";
import Desk from "./pages/Desk";
function SearchPage({Page}){
  const {search}=useLocation();
  return <Page key={search}/>;
}
function App() {
  return (
    <BrowserRouter>
      <Ridges />
      <AuthProvider>
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: "#1a1a1a",
              color: "#f0f0f0",
              border: "1px solid rgba(255,255,255,0.1)",
            },
          }}
        />
        <React.Suspense fallback={<div role="status" className="route-loader">Loading…</div>}>
        <Routes>
          <Route path="/forgot" element={<Recovery/>}/>
          <Route path="/reset" element={<Recovery reset/>}/>
          <Route path="/settings" element={<ProtectedRoute><Account/></ProtectedRoute>}/>
          <Route path="/admin/desk" element={<ProtectedRoute requiredRole="admin"><Desk/></ProtectedRoute>}/>
          <Route path="/" element={<Navigate to={localStorage.getItem("gfRole")==="client"?"/client/login":"/admin/login"} replace />} />
          <Route path="/admin/login" element={<Login key="admin" />} />
          <Route path="/admin/register" element={<RegisterGym />} />
          <Route path="/client/login" element={<Login key="member" member />} />
          <Route path="/set-password" element={<SetPassword />} />

          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute requiredRole="admin">
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/clients"
            element={
              <ProtectedRoute requiredRole="admin">
                <SearchPage Page={Clients}/>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/plans"
            element={
              <ProtectedRoute requiredRole="admin">
                <Plans />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/payments"
            element={
              <ProtectedRoute requiredRole="admin">
                <SearchPage Page={Payments}/>
              </ProtectedRoute>
            }
          />

          <Route
            path="/client/dashboard"
            element={
              <ProtectedRoute requiredRole="client">
                <ClientDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/client/payments"
            element={
              <ProtectedRoute requiredRole="client">
                <PaymentHistory />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/admin/login" replace />} />
        </Routes>
        </React.Suspense>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
