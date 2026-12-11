import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api/client";
import { IconBell, IconCheck } from "../components/Icons";
import { ErrorState, Spinner } from "../components/Loading";
import { useI18n } from "../i18n";
import type { AppNotification } from "../types";

export function NotificationsPage() {
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.notifications.list();
      setNotifications(response.data);
    } catch (requestError) {
      setError((requestError as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleOpen = async (notification: AppNotification) => {
    if (!notification.read) {
      try {
        await api.notifications.markRead(notification.id);
      } catch {
        // Navigation can continue even if the read marker fails.
      }
    }
    if (notification.link) {
      navigate(notification.link);
    } else {
      void load();
    }
  };

  const handleMarkAll = async () => {
    try {
      await api.notifications.markAllRead();
      await load();
    } catch (requestError) {
      setError((requestError as Error).message);
    }
  };

  if (loading) {
    return (
      <div className="page-loading">
        <Spinner label={t("loading")} />
      </div>
    );
  }

  return (
    <div className="page page-narrow">
      <div className="page-header">
        <div>
          <h1>{t("notifications")}</h1>
          <p className="muted">{t("recently")}</p>
        </div>
        <div className="page-actions">
          <button type="button" className="button button-secondary" onClick={() => void handleMarkAll()}>
            <IconCheck size={16} />
            {t("markAllRead")}
          </button>
        </div>
      </div>

      {error ? <ErrorState message={error} onRetry={() => void load()} /> : null}

      {notifications.length === 0 ? (
        <div className="empty-state">
          <IconBell size={40} />
          <p>{t("noNotifications")}</p>
        </div>
      ) : (
        <ul className="notification-list">
          {notifications.map((notification) => (
            <li key={notification.id}>
              <button
                type="button"
                className={`notification-item ${notification.read ? "" : "unread"}`}
                onClick={() => void handleOpen(notification)}
              >
                <span className="notification-dot" aria-hidden="true" />
                <span className="notification-content">
                  <span>{notification.message}</span>
                  <span className="muted">
                    {new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-US", {
                      day: "2-digit",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    }).format(new Date(notification.createdAt))}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
