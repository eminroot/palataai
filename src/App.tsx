import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { BrowserRouter, Navigate, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { WardProvider } from "@/contexts/WardContext";
import { LangKey, LangProvider } from "@/i18n";
import { AdminOnly, ProtectedRoute } from "@/components/ProtectedRoute";
import { TourProvider } from "@/components/tour/Tour";
import AppLayout from "@/components/layout/AppLayout";
import { AssistantLauncher } from "@/components/assistant/AssistantLauncher";
import ScrollToTop from "./components/ScrollToTop";

import Landing from "./pages/Landing";
import Detections from "./pages/Detections";
import DetectionPage from "./pages/Detection";
import HowItWorks from "./pages/HowItWorks";
import ForHospitals from "./pages/ForHospitals";
import About from "./pages/About";
import { Terms, Privacy } from "./pages/Legal";
import NotFound from "./pages/NotFound";

import Login from "./pages/Login";
import SignUp from "./pages/SignUp";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";

import Dashboard from "./pages/Dashboard";
import Live from "./pages/Live";
import CameraView from "./pages/CameraView";
import Alerts from "./pages/Alerts";
import Patients from "./pages/Patients";
import PatientPage from "./pages/Patient";
import WardPlan from "./pages/WardPlan";
import Cameras from "./pages/Cameras";
import Setup from "./pages/Setup";
import Settings from "./pages/Settings";
import Assistant from "./pages/Assistant";

// The design language, ported from Veritas (MuhAI through BestByte). Order matters only
// between the two that share selectors: the console skin after the auth field rules it
// overrides inside `.app-shell`. The hospital pieces come last.
import "./styles/landing.css";
import "./styles/auth.css";
import "./styles/console.css";
import "./styles/tour.css";
import "./styles/veritas.css";
import "./styles/palata.css";
import "./styles/palata-pages.css";
import "./styles/theme.css";
import "./styles/console-pages.css";

const App = () => (
  <LangProvider>
  <AuthProvider>
    <TooltipProvider>
      <Toaster />
      <Sonner position="top-right" closeButton />
      <BrowserRouter>
        <WardProvider>
          <TourProvider>
            <ScrollToTop />
            <LangKey>
            <Routes>
              {/* Public site */}
              <Route path="/" element={<Landing />} />
              <Route path="/detections" element={<Detections />} />
              <Route path="/detections/:kind" element={<DetectionPage />} />
              <Route path="/how-it-works" element={<HowItWorks />} />
              <Route path="/hospitals" element={<ForHospitals />} />
              <Route path="/about" element={<About />} />
              <Route path="/terms" element={<Terms />} />
              <Route path="/privacy" element={<Privacy />} />

              {/* Accounts */}
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<SignUp />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/onboarding" element={<Navigate to="/dashboard" replace />} />

              {/* The signed-in console */}
              <Route
                element={
                  <ProtectedRoute>
                    <AppLayout />
                  </ProtectedRoute>
                }
              >
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/live" element={<Live />} />
                <Route path="/live/:cameraId" element={<CameraView />} />
                <Route path="/alerts" element={<Alerts />} />
                <Route path="/patients" element={<Patients />} />
                <Route path="/patients/:patientId" element={<PatientPage />} />
                <Route path="/ward-map" element={<WardPlan />} />
                <Route
                  path="/cameras"
                  element={
                    <AdminOnly>
                      <Cameras />
                    </AdminOnly>
                  }
                />
                <Route
                  path="/setup"
                  element={
                    <AdminOnly>
                      <Setup />
                    </AdminOnly>
                  }
                />
                <Route path="/settings" element={<Settings />} />
                <Route path="/assistant" element={<Assistant />} />
              </Route>

              <Route path="*" element={<NotFound />} />
            </Routes>
            <AssistantLauncher />
            </LangKey>
          </TourProvider>
        </WardProvider>
      </BrowserRouter>
    </TooltipProvider>
  </AuthProvider>
  </LangProvider>
);

export default App;
