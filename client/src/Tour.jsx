import {HashRouter, Routes, Route, Navigate, Link, useLocation} from "react-router-dom";
import {Toaster} from "react-hot-toast";
import {AuthProvider} from "./context/AuthContext";
import Brand from "./components/common/Brand";
import Ridges from "./components/common/Ridges";
import LiftArtwork from "./pages/auth/LiftArtwork";
import Dashboard from "./pages/admin/Dashboard";
import Clients from "./pages/admin/Clients";
import Plans from "./pages/admin/Plans";
import Payments from "./pages/admin/Payments";
import Desk from "./pages/Desk";
import Sidebar from "./components/common/Sidebar";
function Intro(){
  return <main className="access"><Brand/><LiftArtwork/>
    <section className="tour">
      <div className="kicker">Interactive demo</div>
      <h1>Your gym.<br/><span>One dashboard.</span></h1>
      <p>See who checked in, which memberships need renewing and how much the gym earned this month.</p>
      <Link className="btn-primary" style={{width:"100%",padding:"16px"}} to="/admin/dashboard">Explore GymFlow <i className="ti ti-arrow-up-right" aria-hidden="true"/></Link>
      <small>150 sample members · Read-only · No sign-in</small>
    </section>
  </main>;
}
function Pages(){
  const {search}=useLocation();
  return <Routes>
    <Route path="/" element={<Intro/>}/>
    <Route path="/admin/dashboard" element={<Dashboard/>}/>
    <Route path="/admin/clients" element={<Clients key={search}/>}/>
    <Route path="/admin/plans" element={<Plans/>}/>
    <Route path="/admin/payments" element={<Payments key={search}/>}/>
    <Route path="/admin/desk" element={<Desk/>}/>
    <Route path="/settings" element={<div className="app-layout"><Sidebar/><main className="main-content"><h1 className="page-title">Gym profile</h1><section className="panel desk"><h2>Summit Fitness</h2><p>Bengaluru · 6 AM – 10 PM</p><p>This public tour uses fictional records. Account settings, cameras and email are disabled.</p></section></main></div>}/>
    <Route path="*" element={<Navigate replace to="/"/>}/>
  </Routes>;
}
export default function Tour(){
  return <HashRouter><Ridges/><AuthProvider><Toaster/><Pages/></AuthProvider></HashRouter>;
}
