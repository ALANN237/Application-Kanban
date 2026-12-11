import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api/client";
import { IconArrowLeft, IconBoard } from "../components/Icons";
import { ErrorState, Spinner } from "../components/Loading";
import { useI18n } from "../i18n";
import type { Report } from "../types";

export function ReportPage() {
  const { t, lang } = useI18n();
  const { id } = useParams<{ id: string }>();
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadReport = useCallback(async () => {
    if (!id) {
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const response = await api.projects.report(id);
      setReport(response.data);
    } catch (requestError) {
      setError((requestError as Error).message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadReport();
  }, [loadReport]);

  if (loading) {
    return (
      <div className="page-loading">
        <Spinner label={t("loading")} />
      </div>
    );
  }

  if (error || !report) {
    return <ErrorState message={error ?? t("error")} onRetry={() => void loadReport()} />;
  }

  const maxColumn = Math.max(1, ...report.byColumn.map((column) => column.count));
  const boardId = report.byColumn[0]?.boardId;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <Link to="/projects" className="back-link">
            <IconArrowLeft size={16} />
            {t("backToProjects")}
          </Link>
          <h1>{report.project.name}</h1>
          <p className="muted">{t("projectReport")}</p>
        </div>
        <div className="page-actions">
          {boardId ? (
            <Link to={`/boards/${boardId}`} className="button button-secondary">
              <IconBoard size={16} />
              {t("openBoard")}
            </Link>
          ) : null}
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <span>{t("totalCards")}</span>
          <strong>{report.totals.cards}</strong>
        </div>
        <div className="kpi-card">
          <span>{t("doneCards")}</span>
          <strong>{report.totals.done}</strong>
        </div>
        <div className="kpi-card">
          <span>{t("overdueCards")}</span>
          <strong className={report.totals.overdue > 0 ? "text-danger" : ""}>{report.totals.overdue}</strong>
        </div>
        <div className="kpi-card">
          <span>{t("completionRate")}</span>
          <strong>{report.totals.completionRate}%</strong>
          <div className="progress-bar">
            <span style={{ width: `${report.totals.completionRate}%` }} />
          </div>
        </div>
        <div className="kpi-card">
          <span>{t("avgLeadTime")}</span>
          <strong>
            {report.totals.averageLeadTimeHours === null
              ? "—"
              : `${report.totals.averageLeadTimeHours}${t("hours")}`}
          </strong>
        </div>
      </div>

      <div className="report-grid">
        <section className="panel">
          <h2>{t("byColumn")}</h2>
          <ul className="bar-list">
            {report.byColumn.map((column) => (
              <li key={column.id}>
                <div className="bar-label">
                  <span>
                    {column.name}
                    {column.isDone ? <em className="muted"> · {t("completed")}</em> : null}
                  </span>
                  <strong>
                    {column.count}
                    {column.wipLimit !== null ? ` / ${column.wipLimit}` : ""}
                  </strong>
                </div>
                <div className={`bar ${column.isDone ? "bar-done" : ""}`}>
                  <span style={{ width: `${Math.round((column.count / maxColumn) * 100)}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="panel">
          <h2>{t("byPriority")}</h2>
          <ul className="priority-list">
            {report.byPriority.map((item) => (
              <li key={item.priority}>
                <span className={`priority-dot priority-${item.priority.toLowerCase()}`} />
                <span>{item.priority}</span>
                <strong>{item.count}</strong>
              </li>
            ))}
          </ul>
        </section>

        <section className="panel panel-wide">
          <h2>{t("byAssignee")}</h2>
          <table className="table">
            <thead>
              <tr>
                <th>{t("assignee")}</th>
                <th>{t("totalCards")}</th>
                <th>{t("doneCards")}</th>
                <th>{t("overdueCards")}</th>
              </tr>
            </thead>
            <tbody>
              {report.byAssignee.map((row) => (
                <tr key={row.userId ?? "unassigned"}>
                  <td>{row.name}</td>
                  <td>{row.total}</td>
                  <td>{row.done}</td>
                  <td className={row.overdue > 0 ? "text-danger" : ""}>{row.overdue}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="panel panel-wide">
          <h2>{t("overdueCards")}</h2>
          {report.overdueCards.length === 0 ? (
            <p className="muted">{t("allCaughtUp")}</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>{t("title")}</th>
                  <th>{t("columns")}</th>
                  <th>{t("assignee")}</th>
                  <th>{t("dueDate")}</th>
                </tr>
              </thead>
              <tbody>
                {report.overdueCards.map((card) => (
                  <tr key={card.id}>
                    <td>{card.title}</td>
                    <td>{card.columnName}</td>
                    <td>{card.assignee ?? t("unassigned")}</td>
                    <td className="text-danger">
                      {new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-US", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      }).format(new Date(card.dueDate))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>
    </div>
  );
}
