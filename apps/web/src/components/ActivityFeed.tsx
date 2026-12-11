import { useI18n } from "../i18n";
import type { ActivityLog } from "../types";
import { Avatar } from "./Avatar";

export function ActivityFeed({ logs, limit = 50 }: { logs: ActivityLog[]; limit?: number }) {
  const { t, lang } = useI18n();

  if (logs.length === 0) {
    return <p className="muted">{t("noActivity")}</p>;
  }

  const format = (value: string) =>
    new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-US", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(value));

  return (
    <ul className="activity-list">
      {logs.slice(0, limit).map((log) => {
        const key = `actions.${log.action}`;
        const label = t(key);
        return (
          <li key={log.id}>
            <Avatar name={log.actor.name} url={log.actor.avatarUrl} size="sm" />
            <span>
              <strong>{log.actor.name}</strong> {label === key ? log.action : label}
            </span>
            <span className="muted">{format(log.createdAt)}</span>
          </li>
        );
      })}
    </ul>
  );
}
