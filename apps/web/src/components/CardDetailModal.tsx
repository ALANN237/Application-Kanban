import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { api } from "../api/client";
import { useI18n } from "../i18n";
import type { ActivityLog, CardDetail, Priority } from "../types";
import { Avatar } from "./Avatar";
import { IconChecklist, IconComment, IconTrash } from "./Icons";
import { Spinner } from "./Loading";
import { Modal } from "./Modal";
import { useToast } from "./Toast";

type CardDetailModalProps = {
  cardId: string;
  onClose: () => void;
  onChanged: () => void;
};

function toDateInput(value: string | null | undefined): string {
  if (!value) {
    return "";
  }
  return value.slice(0, 10);
}

export function CardDetailModal({ cardId, onClose, onChanged }: CardDetailModalProps) {
  const { t, lang } = useI18n();
  const toast = useToast();

  const [card, setCard] = useState<CardDetail | null>(null);
  const [activity, setActivity] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<Priority>("MEDIUM");
  const [dueDate, setDueDate] = useState("");
  const [assigneeId, setAssigneeId] = useState("");
  const [tags, setTags] = useState("");

  const [comment, setComment] = useState("");
  const [checklistText, setChecklistText] = useState("");

  const loadCard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.cards.get(cardId);
      const data = response.data;
      setCard(data);
      setTitle(data.title);
      setDescription(data.description ?? "");
      setPriority(data.priority);
      setDueDate(toDateInput(data.dueDate));
      setAssigneeId(data.assigneeId ?? "");
      setTags(data.tags.join(", "));
      try {
        const logs = await api.cards.activity(cardId);
        setActivity(logs.data);
      } catch {
        setActivity([]);
      }
    } catch (requestError) {
      setError((requestError as Error).message);
    } finally {
      setLoading(false);
    }
  }, [cardId]);

  useEffect(() => {
    void loadCard();
  }, [loadCard]);

  const assigneeOptions = useMemo(() => {
    if (!card) {
      return [];
    }
    const project = card.column.board.project;
    const entries = [
      { id: project.owner.id, name: project.owner.name, email: project.owner.email },
      ...project.members.map((member) => ({
        id: member.user.id,
        name: member.user.name,
        email: member.user.email,
      })),
    ];
    const unique = new Map(entries.map((entry) => [entry.id, entry]));
    return [...unique.values()];
  }, [card]);

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    if (!card) {
      return;
    }
    setSaving(true);
    try {
      await api.cards.update(card.id, {
        title: title.trim(),
        description: description.trim() ? description.trim() : null,
        priority,
        dueDate: dueDate ? new Date(`${dueDate}T12:00:00`).toISOString() : null,
        assigneeId: assigneeId || null,
        tags: tags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean)
          .filter((tag, index, list) => list.indexOf(tag) === index),
      });
      toast.push(t("cardUpdated"), "success");
      await loadCard();
      onChanged();
    } catch (requestError) {
      toast.push((requestError as Error).message, "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!card) {
      return;
    }
    if (!window.confirm(t("confirmDeleteCard"))) {
      return;
    }
    try {
      await api.cards.remove(card.id);
      toast.push(t("cardDeleted"), "success");
      onChanged();
      onClose();
    } catch (requestError) {
      toast.push((requestError as Error).message, "error");
    }
  };

  const handleAddComment = async (event: FormEvent) => {
    event.preventDefault();
    if (!card || !comment.trim()) {
      return;
    }
    try {
      await api.cards.addComment(card.id, comment.trim());
      setComment("");
      toast.push(t("commentAdded"), "success");
      await loadCard();
      onChanged();
    } catch (requestError) {
      toast.push((requestError as Error).message, "error");
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    try {
      await api.cards.deleteComment(commentId);
      await loadCard();
      onChanged();
    } catch (requestError) {
      toast.push((requestError as Error).message, "error");
    }
  };

  const handleAddChecklist = async (event: FormEvent) => {
    event.preventDefault();
    if (!card || !checklistText.trim()) {
      return;
    }
    try {
      await api.cards.addChecklist(card.id, checklistText.trim());
      setChecklistText("");
      toast.push(t("checklistAdded"), "success");
      await loadCard();
    } catch (requestError) {
      toast.push((requestError as Error).message, "error");
    }
  };

  const handleToggleChecklist = async (itemId: string, done: boolean) => {
    try {
      await api.cards.updateChecklist(itemId, { done });
      await loadCard();
    } catch (requestError) {
      toast.push((requestError as Error).message, "error");
    }
  };

  const handleDeleteChecklist = async (itemId: string) => {
    try {
      await api.cards.deleteChecklist(itemId);
      await loadCard();
    } catch (requestError) {
      toast.push((requestError as Error).message, "error");
    }
  };

  const doneCount = card?.checklist.filter((item) => item.done).length ?? 0;
  const checklistTotal = card?.checklist.length ?? 0;
  const progress = checklistTotal === 0 ? 0 : Math.round((doneCount / checklistTotal) * 100);

  const formatDateTime = (value: string) =>
    new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-US", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(value));

  return (
    <Modal
      open
      onClose={onClose}
      title={card ? card.title : t("details")}
      size="lg"
      footer={
        card ? (
          <>
            <button type="button" className="button button-danger-ghost" onClick={handleDelete}>
              <IconTrash size={16} />
              {t("deleteCard")}
            </button>
            <div className="footer-spacer" />
            <button type="button" className="button button-secondary" onClick={onClose}>
              {t("close")}
            </button>
            <button type="submit" form="card-edit-form" className="button button-primary" disabled={saving}>
              {saving ? t("saving") : t("saveChanges")}
            </button>
          </>
        ) : null
      }
    >
      {loading ? (
        <div className="modal-loading">
          <Spinner label={t("loading")} />
        </div>
      ) : error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : card ? (
        <div className="card-detail">
          <div className="card-detail-grid">
            <form id="card-edit-form" className="form card-detail-main" onSubmit={handleSave}>
              <label className="field">
                <span>{t("title")}</span>
                <input
                  className="input-title"
                  type="text"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  required
                  maxLength={200}
                />
              </label>

              <label className="field">
                <span>{t("description")}</span>
                <textarea
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  rows={6}
                  maxLength={10000}
                  placeholder={t("cardDescription")}
                />
              </label>

              <div className="form-row form-row-3">
                <label className="field">
                  <span>{t("priority")}</span>
                  <select
                    value={priority}
                    onChange={(event) => setPriority(event.target.value as Priority)}
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="URGENT">Urgent</option>
                  </select>
                </label>
                <label className="field">
                  <span>{t("dueDate")}</span>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(event) => setDueDate(event.target.value)}
                  />
                </label>
                <label className="field">
                  <span>{t("assignee")}</span>
                  <select value={assigneeId} onChange={(event) => setAssigneeId(event.target.value)}>
                    <option value="">{t("unassigned")}</option>
                    {assigneeOptions.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="field">
                <span>{t("tags")}</span>
                <input
                  type="text"
                  value={tags}
                  onChange={(event) => setTags(event.target.value)}
                  placeholder="design, urgent, client"
                />
                <small className="hint">
                  {lang === "fr" ? "Séparez les étiquettes par des virgules." : "Separate tags with commas."}
                </small>
              </label>

              <p className="meta-line">
                {lang === "fr" ? "Créée par" : "Created by"} <strong>{card.createdBy.name}</strong> ·{" "}
                {formatDateTime(card.createdAt)}
              </p>
            </form>

            <aside className="card-detail-side">
              <section className="side-section">
                <h3>
                  <IconChecklist size={17} /> {t("checklist")} ({doneCount}/{checklistTotal})
                </h3>
                <div
                  className="progress-bar"
                  role="progressbar"
                  aria-valuenow={progress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <span style={{ width: `${progress}%` }} />
                </div>
                <ul className="checklist">
                  {card.checklist.map((item) => (
                    <li key={item.id} className={item.done ? "done" : ""}>
                      <label className="checklist-label">
                        <input
                          type="checkbox"
                          checked={item.done}
                          onChange={(event) => void handleToggleChecklist(item.id, event.target.checked)}
                        />
                        <span>{item.text}</span>
                      </label>
                      <button
                        type="button"
                        className="icon-button icon-button-sm"
                        onClick={() => void handleDeleteChecklist(item.id)}
                        aria-label={t("delete")}
                      >
                        <IconTrash size={14} />
                      </button>
                    </li>
                  ))}
                </ul>
                <form className="inline-form" onSubmit={handleAddChecklist}>
                  <input
                    type="text"
                    value={checklistText}
                    onChange={(event) => setChecklistText(event.target.value)}
                    placeholder={t("checklistPlaceholder")}
                    maxLength={500}
                  />
                  <button type="submit" className="button button-secondary" disabled={!checklistText.trim()}>
                    {t("add")}
                  </button>
                </form>
              </section>

              <section className="side-section">
                <h3>{t("details")}</h3>
                <dl className="meta-list">
                  <div>
                    <dt>{t("board")}</dt>
                    <dd>{card.column.board.name}</dd>
                  </div>
                  <div>
                    <dt>{t("columns")}</dt>
                    <dd>{card.column.name}</dd>
                  </div>
                  <div>
                    <dt>{t("assignee")}</dt>
                    <dd>{card.assignee ? card.assignee.name : t("unassigned")}</dd>
                  </div>
                </dl>
              </section>
            </aside>
          </div>

          <section className="card-section">
            <h3>
              <IconComment size={17} /> {t("comments")} ({card.comments.length})
            </h3>
            <form className="comment-form" onSubmit={handleAddComment}>
              <textarea
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                rows={2}
                placeholder={t("commentPlaceholder")}
                maxLength={5000}
              />
              <button type="submit" className="button button-primary" disabled={!comment.trim()}>
                {t("addComment")}
              </button>
            </form>
            <ul className="comment-list">
              {card.comments.map((item) => (
                <li key={item.id}>
                  <Avatar name={item.author.name} url={item.author.avatarUrl} size="sm" />
                  <div className="comment-body">
                    <div className="comment-head">
                      <strong>{item.author.name}</strong>
                      <span className="muted">{formatDateTime(item.createdAt)}</span>
                      <button
                        type="button"
                        className="icon-button icon-button-sm"
                        onClick={() => void handleDeleteComment(item.id)}
                        aria-label={t("delete")}
                      >
                        <IconTrash size={13} />
                      </button>
                    </div>
                    <p>{item.body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className="card-section">
            <h3>{t("activity")}</h3>
            {activity.length === 0 ? (
              <p className="muted">{t("noActivity")}</p>
            ) : (
              <ul className="activity-list">
                {activity.slice(0, 12).map((log) => (
                  <li key={log.id}>
                    <Avatar name={log.actor.name} url={log.actor.avatarUrl} size="sm" />
                    <span>
                      <strong>{log.actor.name}</strong>{" "}
                      {t(`actions.${log.action}`) === `actions.${log.action}`
                        ? log.action
                        : t(`actions.${log.action}`)}
                    </span>
                    <span className="muted">{formatDateTime(log.createdAt)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      ) : null}
    </Modal>
  );
}
