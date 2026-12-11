import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { api } from "../api/client";
import { Avatar } from "../components/Avatar";
import { BoardActivityModal } from "../components/BoardActivityModal";
import { BoardSettingsModal } from "../components/BoardSettingsModal";
import { CardDetailModal } from "../components/CardDetailModal";
import {
  IconActivity,
  IconArrowLeft,
  IconCalendar,
  IconChart,
  IconChecklist,
  IconComment,
  IconEdit,
  IconPlus,
  IconTrash,
} from "../components/Icons";
import { ErrorState, Spinner } from "../components/Loading";
import { Modal } from "../components/Modal";
import { useToast } from "../components/Toast";
import { useI18n } from "../i18n";
import { useAppSelector } from "../store/hooks";
import type { Board, BoardColumn, CardSummary } from "../types";

type ColumnFormValues = { name: string; wipLimit: number | null; isDone: boolean };

function KanbanCard({
  card,
  isDone,
  onOpen,
}: {
  card: CardSummary;
  isDone: boolean;
  onOpen: (id: string) => void;
}) {
  const { t, lang } = useI18n();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: card.id,
    data: { type: "card", columnId: card.columnId },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const dueDate = card.dueDate ? new Date(card.dueDate) : null;
  const overdue = dueDate ? !isDone && dueDate.getTime() < Date.now() : false;

  return (
    <article
      ref={setNodeRef}
      style={style}
      className={`kanban-card ${isDragging ? "dragging" : ""}`}
      data-priority={card.priority}
    >
      <button type="button" className="card-open" onClick={() => onOpen(card.id)}>
        <div className="card-top">
          <span className={`priority-dot priority-${card.priority.toLowerCase()}`} title={card.priority} />
          <div className="card-tags">
            {card.tags.slice(0, 3).map((tag) => (
              <span key={tag} className="tag">
                {tag}
              </span>
            ))}
          </div>
        </div>
        <h4>{card.title}</h4>
        <div className="card-footer">
          {dueDate ? (
            <span className={`card-meta ${overdue ? "overdue" : ""}`}>
              <IconCalendar size={13} />
              {new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-US", {
                day: "2-digit",
                month: "short",
              }).format(dueDate)}
            </span>
          ) : (
            <span />
          )}
          <span className="card-meta-group">
            {card._count?.comments ? (
              <span className="card-meta">
                <IconComment size={13} />
                {card._count.comments}
              </span>
            ) : null}
            {card._count?.checklist ? (
              <span className="card-meta">
                <IconChecklist size={13} />
                {card._count.checklist}
              </span>
            ) : null}
            {card.assignee ? (
              <Avatar name={card.assignee.name} url={card.assignee.avatarUrl} size="sm" />
            ) : (
              <span className="avatar avatar-sm avatar-empty" aria-label={t("unassigned")}>
                ?
              </span>
            )}
          </span>
        </div>
      </button>
      <button
        type="button"
        className="card-drag-handle"
        aria-label={`${t("moveCard")} : ${card.title}`}
        {...attributes}
        {...listeners}
      >
        ⋮⋮
      </button>
    </article>
  );
}

function KanbanColumn({
  column,
  canManage,
  onOpenCard,
  onQuickAdd,
  onEditColumn,
  onDeleteColumn,
}: {
  column: BoardColumn;
  canManage: boolean;
  onOpenCard: (id: string) => void;
  onQuickAdd: (columnId: string, title: string) => Promise<boolean>;
  onEditColumn: () => void;
  onDeleteColumn: () => void;
}) {
  const { t } = useI18n();
  const { setNodeRef, isOver } = useDroppable({
    id: `column:${column.id}`,
    data: { type: "column", columnId: column.id },
  });
  const [quickTitle, setQuickTitle] = useState("");
  const [adding, setAdding] = useState(false);
  const [addingCard, setAddingCard] = useState(false);

  const wipReached = column.wipLimit !== null && column.cards.length >= column.wipLimit;

  const handleQuickAdd = async (event: FormEvent) => {
    event.preventDefault();
    if (!quickTitle.trim()) {
      return;
    }
    setAdding(true);
    const success = await onQuickAdd(column.id, quickTitle.trim());
    setAdding(false);
    if (success) {
      setQuickTitle("");
      setAddingCard(false);
    }
  };

  return (
    <section className={`kanban-column ${wipReached ? "wip-reached" : ""}`} aria-label={column.name}>
      <header className="column-header">
        <div className="column-title">
          <h3>{column.name}</h3>
          <span className={`count-badge ${wipReached ? "danger" : ""}`}>
            {column.cards.length}
            {column.wipLimit !== null ? `/${column.wipLimit}` : ""}
          </span>
          {column.isDone ? <span className="done-badge">{t("completed")}</span> : null}
        </div>
        {canManage ? (
          <button type="button" className="icon-button icon-button-sm" onClick={onEditColumn} aria-label={t("settings")}>
            <IconEdit size={15} />
          </button>
        ) : null}
      </header>

      <div ref={setNodeRef} className={`column-cards ${isOver ? "drop-target" : ""}`}>
        <SortableContext items={column.cards.map((card) => card.id)} strategy={verticalListSortingStrategy}>
          {column.cards.map((card) => (
            <KanbanCard key={card.id} card={card} isDone={column.isDone} onOpen={onOpenCard} />
          ))}
        </SortableContext>
        {column.cards.length === 0 ? <p className="column-empty">{t("noCards")}</p> : null}
      </div>

      {!column.isDone ? (
        addingCard ? (
          <form className="quick-add" onSubmit={handleQuickAdd}>
            <input
              type="text"
              value={quickTitle}
              onChange={(event) => setQuickTitle(event.target.value)}
              placeholder={t("quickAddPlaceholder")}
              autoFocus
              maxLength={200}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  setAddingCard(false);
                  setQuickTitle("");
                }
              }}
            />
            <div className="quick-add-actions">
              <button type="submit" className="button button-primary button-sm" disabled={adding || !quickTitle.trim()}>
                {adding ? t("saving") : t("add")}
              </button>
              <button
                type="button"
                className="button button-ghost button-sm"
                onClick={() => {
                  setAddingCard(false);
                  setQuickTitle("");
                }}
              >
                {t("cancel")}
              </button>
            </div>
          </form>
        ) : (
          <button type="button" className="quick-add-trigger" onClick={() => setAddingCard(true)}>
            <IconPlus size={16} />
            {t("addCard")}
          </button>
        )
      ) : null}

      {canManage ? (
        <button type="button" className="column-delete" onClick={onDeleteColumn} aria-label={t("deleteColumn")}>
          <IconTrash size={13} />
        </button>
      ) : null}
    </section>
  );
}

function ColumnModal({
  open,
  initial,
  onClose,
  onSubmit,
  onDelete,
}: {
  open: boolean;
  initial: BoardColumn | null;
  onClose: () => void;
  onSubmit: (values: ColumnFormValues) => Promise<void>;
  onDelete?: () => Promise<void>;
}) {
  const { t } = useI18n();
  const [name, setName] = useState("");
  const [wipLimit, setWipLimit] = useState("");
  const [isDone, setIsDone] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }
    setName(initial?.name ?? "");
    setWipLimit(initial?.wipLimit ? String(initial.wipLimit) : "");
    setIsDone(initial?.isDone ?? false);
  }, [open, initial]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      await onSubmit({
        name: name.trim(),
        wipLimit: wipLimit ? Number(wipLimit) : null,
        isDone,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? t("edit") + " · " + initial.name : t("addColumn")}
      size="sm"
      footer={
        <>
          {initial && onDelete ? (
            <button type="button" className="button button-danger-ghost" onClick={() => void onDelete()}>
              <IconTrash size={15} />
              {t("delete")}
            </button>
          ) : null}
          <div className="footer-spacer" />
          <button type="button" className="button button-secondary" onClick={onClose}>
            {t("cancel")}
          </button>
          <button type="submit" form="column-form" className="button button-primary" disabled={saving || !name.trim()}>
            {saving ? t("saving") : t("save")}
          </button>
        </>
      }
    >
      <form id="column-form" className="form" onSubmit={handleSubmit}>
        <label className="field">
          <span>{t("columnName")}</span>
          <input
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
            maxLength={60}
            autoFocus
          />
        </label>
        <label className="field">
          <span>{t("wipLimit")}</span>
          <input
            type="number"
            min={1}
            max={100}
            value={wipLimit}
            onChange={(event) => setWipLimit(event.target.value)}
            placeholder={t("none")}
          />
          <small className="hint">
            {t("wipLimit")} · {t("none")}
          </small>
        </label>
        <label className="checkbox-field">
          <input type="checkbox" checked={isDone} onChange={(event) => setIsDone(event.target.checked)} />
          <span>{t("doneColumn")}</span>
        </label>
      </form>
    </Modal>
  );
}

export function BoardPage() {
  const { t } = useI18n();
  const toast = useToast();
  const { id: boardId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const currentUser = useAppSelector((state) => state.auth.user);
  const [searchParams, setSearchParams] = useSearchParams();

  const [board, setBoard] = useState<Board | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);
  const [columnModal, setColumnModal] = useState<{ mode: "create" } | { mode: "edit"; column: BoardColumn } | null>(
    null,
  );

  const selectedCardId = searchParams.get("card");

  const loadBoard = useCallback(
    async (silent = false) => {
      if (!boardId) {
        return;
      }
      if (!silent) {
        setLoading(true);
      }
      setError(null);
      try {
        const response = await api.boards.get(boardId);
        setBoard(response.data);
      } catch (requestError) {
        if (!silent) {
          setError((requestError as Error).message);
        }
      } finally {
        if (!silent) {
          setLoading(false);
        }
      }
    },
    [boardId],
  );

  useEffect(() => {
    void loadBoard();
  }, [loadBoard]);

  const canManage = useMemo(() => {
    if (!board || !currentUser) {
      return false;
    }
    if (currentUser.role === "ADMIN" || board.project.ownerId === currentUser.id) {
      return true;
    }
    const membership = board.project.members.find((member) => member.userId === currentUser.id);
    return membership?.role === "ADMIN" || membership?.role === "MANAGER";
  }, [board, currentUser]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const openCard = (cardId: string) => {
    setSearchParams({ card: cardId });
  };

  const closeCard = () => {
    setSearchParams({});
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    if (!board) {
      return;
    }
    const { active, over } = event;
    if (!over) {
      return;
    }

    const activeId = String(active.id);
    const overData = over.data.current as { type?: string; columnId?: string } | undefined;
    const activeData = active.data.current as { columnId?: string } | undefined;

    let targetColumnId: string | undefined;
    let position = 0;

    if (overData?.type === "column" && overData.columnId) {
      targetColumnId = overData.columnId;
      const targetColumn = board.columns.find((column) => column.id === targetColumnId);
      position = targetColumn ? targetColumn.cards.filter((card) => card.id !== activeId).length : 0;
    } else if (overData?.type === "card" && overData.columnId) {
      targetColumnId = overData.columnId;
      const targetColumn = board.columns.find((column) => column.id === targetColumnId);
      const cards = targetColumn?.cards ?? [];
      const overIndex = cards.findIndex((card) => card.id === over.id);
      position = overIndex >= 0 ? overIndex : cards.length;
    }

    if (!targetColumnId) {
      return;
    }
    if (activeData?.columnId === targetColumnId && activeId === String(over.id)) {
      return;
    }

    try {
      await api.cards.move(activeId, { columnId: targetColumnId, position });
      await loadBoard(true);
    } catch (requestError) {
      toast.push((requestError as Error).message, "error");
    }
  };

  const handleQuickAdd = async (columnId: string, title: string): Promise<boolean> => {
    if (!board) {
      return false;
    }
    try {
      await api.cards.create(board.id, { columnId, title });
      toast.push(t("cardCreated"), "success");
      await loadBoard(true);
      return true;
    } catch (requestError) {
      toast.push((requestError as Error).message, "error");
      return false;
    }
  };

  const handleColumnSubmit = async (values: ColumnFormValues) => {
    if (!board || !columnModal) {
      return;
    }
    try {
      if (columnModal.mode === "edit") {
        await api.boards.updateColumn(columnModal.column.id, values);
        toast.push(t("columnUpdated"), "success");
      } else {
        await api.boards.createColumn(board.id, values);
        toast.push(t("columnCreated"), "success");
      }
      setColumnModal(null);
      await loadBoard(true);
    } catch (requestError) {
      toast.push((requestError as Error).message, "error");
    }
  };

  const handleColumnDelete = async () => {
    if (!columnModal || columnModal.mode !== "edit") {
      return;
    }
    if (!window.confirm(t("confirmDeleteColumn"))) {
      return;
    }
    try {
      await api.boards.removeColumn(columnModal.column.id);
      toast.push(t("columnDeleted"), "success");
      setColumnModal(null);
      await loadBoard(true);
    } catch (requestError) {
      toast.push((requestError as Error).message, "error");
    }
  };

  if (loading) {
    return (
      <div className="page-loading">
        <Spinner label={t("loading")} />
      </div>
    );
  }

  if (error || !board) {
    return <ErrorState message={error ?? t("error")} onRetry={() => void loadBoard()} />;
  }

  return (
    <div className="board-page">
      <header className="board-header">
        <div className="board-title">
          <Link to="/projects" className="back-link">
            <IconArrowLeft size={16} />
            {t("backToProjects")}
          </Link>
          <h1>{board.name}</h1>
          <p className="muted">
            {board.project.name} · {t("dragHint")}
          </p>
        </div>
        <div className="board-actions">
          <div className="avatar-stack" aria-label={t("members")}>
            {board.project.members.slice(0, 4).map((member) => (
              <Avatar key={member.id} name={member.user.name} url={member.user.avatarUrl} size="sm" />
            ))}
          </div>
          <Link to={`/projects/${board.project.id}/report`} className="button button-secondary">
            <IconChart size={16} />
            {t("report")}
          </Link>
          <button type="button" className="button button-secondary" onClick={() => setActivityOpen(true)}>
            <IconActivity size={16} />
            {t("activity")}
          </button>
          {canManage ? (
            <button type="button" className="button button-secondary" onClick={() => setSettingsOpen(true)}>
              <IconEdit size={16} />
              {t("settings")}
            </button>
          ) : null}
          {canManage ? (
            <button type="button" className="button button-primary" onClick={() => setColumnModal({ mode: "create" })}>
              <IconPlus size={16} />
              {t("addColumn")}
            </button>
          ) : null}
        </div>
      </header>

      <DndContext sensors={sensors} collisionDetection={closestCorners} onDragEnd={handleDragEnd}>
        <div className="board-canvas">
          <div className="board-columns">
            {board.columns.map((column) => (
              <KanbanColumn
                key={column.id}
                column={column}
                canManage={canManage}
                onOpenCard={openCard}
                onQuickAdd={handleQuickAdd}
                onEditColumn={() => setColumnModal({ mode: "edit", column })}
                onDeleteColumn={() => {
                  setColumnModal({ mode: "edit", column });
                }}
              />
            ))}
            {canManage ? (
              <button
                type="button"
                className="add-column-tile"
                onClick={() => setColumnModal({ mode: "create" })}
              >
                <IconPlus size={18} />
                {t("addColumn")}
              </button>
            ) : null}
          </div>
        </div>
      </DndContext>

      {selectedCardId ? (
        <CardDetailModal
          cardId={selectedCardId}
          onClose={closeCard}
          onChanged={() => void loadBoard(true)}
        />
      ) : null}

      <ColumnModal
        open={columnModal !== null}
        initial={columnModal?.mode === "edit" ? columnModal.column : null}
        onClose={() => setColumnModal(null)}
        onSubmit={handleColumnSubmit}
        onDelete={columnModal?.mode === "edit" ? handleColumnDelete : undefined}
      />

      {settingsOpen ? (
        <BoardSettingsModal
          board={board}
          onClose={() => setSettingsOpen(false)}
          onSaved={() => void loadBoard(true)}
          onDeleted={() => navigate("/projects")}
        />
      ) : null}

      {activityOpen ? (
        <BoardActivityModal boardId={board.id} onClose={() => setActivityOpen(false)} />
      ) : null}
    </div>
  );
}
