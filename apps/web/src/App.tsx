import { useEffect } from "react";
import { Link, Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { AppShell } from "./components/AppShell";
import { LoadingScreen } from "./components/Loading";
import { useI18n } from "./i18n";
import { AuthPage } from "./pages/AuthPage";
import { BoardPage } from "./pages/BoardPage";
import { NotificationsPage } from "./pages/NotificationsPage";
import { ProjectsPage } from "./pages/ProjectsPage";
import { ReportPage } from "./pages/ReportPage";
import { initializeAuth, logout } from "./store/authSlice";
import { useAppDispatch, useAppSelector } from "./store/hooks";

function RequireAuth() {
  const user = useAppSelector((state) => state.auth.user);
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  return <Outlet />;
}

function GuestOnly() {
  const user = useAppSelector((state) => state.auth.user);
  if (user) {
    return <Navigate to="/projects" replace />;
  }
  return <Outlet />;
}

function NotFound() {
  const { t } = useI18n();
  return (
    <div className="empty-state page">
      <h1>404</h1>
      <p>{t("error")}</p>
      <Link to="/projects" className="button button-primary">
        {t("backToProjects")}
      </Link>
    </div>
  );
}

export default function App() {
  const dispatch = useAppDispatch();
  const initialized = useAppSelector((state) => state.auth.initialized);
  const { t } = useI18n();

  useEffect(() => {
    void dispatch(initializeAuth());
  }, [dispatch]);

  useEffect(() => {
    const handleUnauthorized = () => {
      void dispatch(logout());
    };
    window.addEventListener("kanban:unauthorized", handleUnauthorized);
    return () => window.removeEventListener("kanban:unauthorized", handleUnauthorized);
  }, [dispatch]);

  if (!initialized) {
    return (
      <div className="splash">
        <LoadingScreen label={t("loading")} />
      </div>
    );
  }

  return (
    <Routes>
      <Route element={<GuestOnly />}>
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/register" element={<AuthPage mode="register" />} />
      </Route>

      <Route element={<RequireAuth />}>
        <Route element={<AppShell />}>
          <Route path="/" element={<Navigate to="/projects" replace />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/projects/:id/report" element={<ReportPage />} />
          <Route path="/boards/:id" element={<BoardPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
