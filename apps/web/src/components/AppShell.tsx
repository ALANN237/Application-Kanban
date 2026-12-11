import { useCallback, useEffect, useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { api } from "../api/client";
import { useI18n } from "../i18n";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { logout } from "../store/authSlice";
import { AccountModal } from "./AccountModal";
import { Avatar } from "./Avatar";
import { IconBell, IconBoard, IconLogout } from "./Icons";

export function AppShell() {
  const { t, lang, setLang } = useI18n();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const user = useAppSelector((state) => state.auth.user);
  const [unread, setUnread] = useState(0);
  const [accountOpen, setAccountOpen] = useState(false);

  const refreshUnread = useCallback(async () => {
    try {
      const response = await api.notifications.unreadCount();
      setUnread(response.data.count);
    } catch {
      // Ignore polling errors; the next tick will retry.
    }
  }, []);

  useEffect(() => {
    void refreshUnread();
    const interval = window.setInterval(() => {
      void refreshUnread();
    }, 30_000);
    return () => window.clearInterval(interval);
  }, [refreshUnread]);

  const handleLogout = async () => {
    await dispatch(logout());
    navigate("/login");
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <Link to="/projects" className="brand" aria-label={t("appName")}>
          <span className="brand-mark" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          <span className="brand-name">{t("appName")}</span>
        </Link>

        <nav className="main-nav" aria-label="Navigation principale">
          <NavLink to="/projects" className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}>
            <IconBoard size={17} />
            <span>{t("projects")}</span>
          </NavLink>
        </nav>

        <div className="header-actions">
          <div className="lang-switch" role="group" aria-label={t("languageToggle")}>
            <button
              type="button"
              className={lang === "fr" ? "active" : ""}
              onClick={() => setLang("fr")}
              aria-pressed={lang === "fr"}
            >
              FR
            </button>
            <button
              type="button"
              className={lang === "en" ? "active" : ""}
              onClick={() => setLang("en")}
              aria-pressed={lang === "en"}
            >
              EN
            </button>
          </div>

          <Link
            to="/notifications"
            className="icon-button notification-button"
            aria-label={t("notifications")}
            title={t("notifications")}
          >
            <IconBell size={19} />
            {unread > 0 ? <span className="notification-badge">{unread > 9 ? "9+" : unread}</span> : null}
          </Link>

          {user ? (
            <button
              type="button"
              className="user-chip user-chip-button"
              title={t("myAccount")}
              onClick={() => setAccountOpen(true)}
            >
              <Avatar name={user.name} url={user.avatarUrl} size="sm" />
              <span className="user-meta">
                <strong>{user.name}</strong>
                <span>{user.role}</span>
              </span>
            </button>
          ) : null}

          <button
            type="button"
            className="icon-button"
            onClick={handleLogout}
            aria-label={t("logout")}
            title={t("logout")}
          >
            <IconLogout size={19} />
          </button>
        </div>
      </header>

      <main className="app-main">
        <Outlet />
      </main>

      {user && accountOpen ? <AccountModal user={user} onClose={() => setAccountOpen(false)} /> : null}
    </div>
  );
}
