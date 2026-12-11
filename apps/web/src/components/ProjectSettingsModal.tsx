import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api/client";
import { useI18n } from "../i18n";
import type { ActivityLog, Project, Role, User, Visibility } from "../types";
import { ActivityFeed } from "./ActivityFeed";
import { Avatar } from "./Avatar";
import { IconPlus, IconTrash } from "./Icons";
import { Spinner } from "./Loading";
import { Modal } from "./Modal";
import { useToast } from "./Toast";

type ProjectSettingsModalProps = {
  projectId: string;
  currentUser: User;
  onClose: () => void;
  onChanged: () => void;
  onDeleted: () => void;
};

const ROLES: Role[] = ["ADMIN", "MANAGER", "MEMBER"];

export function ProjectSettingsModal({
  projectId,
  currentUser,
  onClose,
  onChanged,
  onDeleted,
}: ProjectSettingsModalProps) {
  const { t, lang } = useI18n();
  const toast = useToast();
  const navigate = useNavigate();

  const [project, setProject] = useState<Project | null>(null);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState<Visibility>("PRIVATE");

  const [memberEmail, setMemberEmail] = useState("");
  const [memberRole, setMemberRole] = useState<Role>("MEMBER");
  const [boardName, setBoardName] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.projects.get(projectId);
      const data = response.data;
      setProject(data);
      setName(data.name);
      setDescription(data.description ?? "");
      setVisibility(data.visibility);
      try {
        const activity = await api.projects.activity(projectId);
        setLogs(activity.data);
      } catch {
        setLogs([]);
      }
    } catch (requestError) {
      setError((requestError as Error).message);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    void load();
  }, [load]);

  const permissions = useMemo(() => {
    if (!project) {
      return { canManage: false, isOwner: false, canDelete: false };
    }
    const isOwner = project.ownerId === currentUser.id;
    const membership = project.members.find((member) => member.userId === currentUser.id);
    const canManage =
      currentUser.role === "ADMIN" ||
      isOwner ||
      membership?.role === "ADMIN" ||
      membership?.role === "MANAGER";
    return {
      canManage,
      isOwner,
      canDelete: currentUser.role === "ADMIN" || isOwner,
    };
  }, [project, currentUser]);

  const refresh = async () => {
    await load();
    onChanged();
  };

  const handleSaveProject = async (event: FormEvent) => {
    event.preventDefault();
    if (!project) {
      return;
    }
    setSaving(true);
    try {
      await api.projects.update(project.id, {
        name: name.trim(),
        description: description.trim() ? description.trim() : null,
        visibility,
      });
      toast.push(t("projectUpdated"), "success");
      await refresh();
    } catch (requestError) {
      toast.push((requestError as Error).message, "error");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleArchive = async () => {
    if (!project) {
      return;
    }
    setBusy(true);
    try {
      await api.projects.update(project.id, { archived: !project.archived });
      toast.push(project.archived ? t("projectUnarchived") : t("projectArchived"), "success");
      await refresh();
    } catch (requestError) {
      toast.push((requestError as Error).message, "error");
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteProject = async () => {
    if (!project) {
      return;
    }
    if (!window.confirm(t("confirmDeleteProject"))) {
      return;
    }
    setBusy(true);
    try {
      await api.projects.remove(project.id);
      toast.push(t("projectDeleted"), "success");
      onDeleted();
    } catch (requestError) {
      toast.push((requestError as Error).message, "error");
    } finally {
      setBusy(false);
    }
  };

  const handleAddMember = async (event: FormEvent) => {
    event.preventDefault();
    if (!project || !memberEmail.trim()) {
      return;
    }
    setBusy(true);
    try {
      await api.projects.addMember(project.id, {
        email: memberEmail.trim().toLowerCase(),
        role: memberRole,
      });
      toast.push(t("memberAdded"), "success");
      setMemberEmail("");
      setMemberRole("MEMBER");
      await refresh();
    } catch (requestError) {
      toast.push((requestError as Error).message, "error");
    } finally {
      setBusy(false);
    }
  };

  const handleRoleChange = async (userId: string, role: Role) => {
    if (!project) {
      return;
    }
    setBusy(true);
    try {
      await api.projects.addMember(project.id, { userId, role });
      toast.push(t("memberRoleUpdated"), "success");
      await refresh();
    } catch (requestError) {
      toast.push((requestError as Error).message, "error");
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveMember = async (userId: string) => {
    if (!project) {
      return;
    }
    if (!window.confirm(t("confirmRemoveMember"))) {
      return;
    }
    setBusy(true);
    try {
      await api.projects.removeMember(project.id, userId);
      toast.push(t("memberRemoved"), "success");
      await refresh();
    } catch (requestError) {
      toast.push((requestError as Error).message, "error");
    } finally {
      setBusy(false);
    }
  };

  const handleCreateBoard = async (event: FormEvent) => {
    event.preventDefault();
    if (!project || !boardName.trim()) {
      return;
    }
    setBusy(true);
    try {
      const response = await api.boards.create(project.id, { name: boardName.trim() });
      toast.push(t("boardCreated"), "success");
      setBoardName("");
      await refresh();
      onClose();
      navigate(`/boards/${response.data.id}`);
    } catch (requestError) {
      toast.push((requestError as Error).message, "error");
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteBoard = async (boardId: string) => {
    if (!project) {
      return;
    }
    if (!window.confirm(t("confirmDeleteBoard"))) {
      return;
    }
    setBusy(true);
    try {
      await api.boards.remove(boardId);
      toast.push(t("boardDeleted"), "success");
      await refresh();
    } catch (requestError) {
      toast.push((requestError as Error).message, "error");
    } finally {
      setBusy(false);
    }
  };

  const members = project
    ? project.members.filter((member) => member.userId !== project.ownerId)
    : [];

  return (
    <Modal
      open
      onClose={onClose}
      title={project ? `${t("projectSettings")} · ${project.name}` : t("projectSettings")}
      size="lg"
      footer={
        <>
          <button type="button" className="button button-secondary" onClick={onClose}>
            {t("close")}
          </button>
          <div className="footer-spacer" />
          <button
            type="submit"
            form="project-settings-form"
            className="button button-primary"
            disabled={saving || !permissions.canManage}
          >
            {saving ? t("saving") : t("saveChanges")}
          </button>
        </>
      }
    >
      {loading ? (
        <div className="modal-loading">
          <Spinner label={t("loading")} />
        </div>
      ) : error || !project ? (
        <p className="form-error" role="alert">
          {error ?? t("error")}
        </p>
      ) : (
        <div className="settings-stack">
          <section className="modal-section">
            <h3>{t("projectDetails")}</h3>
            <form id="project-settings-form" className="form" onSubmit={handleSaveProject}>
              <label className="field">
                <span>{t("projectName")}</span>
                <input
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  required
                  minLength={2}
                  maxLength={120}
                  disabled={!permissions.canManage}
                />
              </label>
              <label className="field">
                <span>{t("projectDescription")}</span>
                <textarea
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  rows={3}
                  maxLength={2000}
                  disabled={!permissions.canManage}
                />
              </label>
              <label className="field">
                <span>{t("projectVisibility")}</span>
                <select
                  value={visibility}
                  onChange={(event) => setVisibility(event.target.value as Visibility)}
                  disabled={!permissions.canManage}
                >
                  <option value="PRIVATE">{t("private")}</option>
                  <option value="PUBLIC">{t("public")}</option>
                </select>
              </label>
            </form>
          </section>

          <section className="modal-section">
            <h3>
              {t("members")} ({members.length + 1})
            </h3>
            <ul className="member-list">
              <li className="member-row">
                <Avatar name={project.owner.name} size="sm" />
                <div className="member-info">
                  <strong>{project.owner.name}</strong>
                  <span className="muted">{project.owner.email}</span>
                </div>
                <span className="badge badge-public">{t("owner")}</span>
              </li>
              {members.map((member) => (
                <li key={member.id} className="member-row">
                  <Avatar name={member.user.name} url={member.user.avatarUrl} size="sm" />
                  <div className="member-info">
                    <strong>{member.user.name}</strong>
                    <span className="muted">{member.user.email}</span>
                  </div>
                  <select
                    value={member.role}
                    onChange={(event) => void handleRoleChange(member.userId, event.target.value as Role)}
                    aria-label={t("memberRole")}
                    disabled={busy || !permissions.canManage}
                  >
                    {ROLES.map((role) => (
                      <option key={role} value={role}>
                        {role}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="icon-button icon-button-sm"
                    onClick={() => void handleRemoveMember(member.userId)}
                    aria-label={t("removeMember")}
                    disabled={busy || !permissions.canManage}
                  >
                    <IconTrash size={14} />
                  </button>
                </li>
              ))}
            </ul>
            <form className="inline-form member-add" onSubmit={handleAddMember}>
              <input
                type="email"
                value={memberEmail}
                onChange={(event) => setMemberEmail(event.target.value)}
                placeholder={t("memberEmailPlaceholder")}
                maxLength={120}
                disabled={busy || !permissions.canManage}
              />
              <select
                value={memberRole}
                onChange={(event) => setMemberRole(event.target.value as Role)}
                aria-label={t("memberRole")}
                disabled={busy || !permissions.canManage}
              >
                {ROLES.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="button button-secondary"
                disabled={busy || !memberEmail.trim() || !permissions.canManage}
              >
                <IconPlus size={15} />
                {t("add")}
              </button>
            </form>
          </section>

          <section className="modal-section">
            <h3>{t("projectActivity")}</h3>
            <ActivityFeed logs={logs} limit={10} />
          </section>

          <section className="modal-section">
            <h3>{t("boards")}</h3>
            <ul className="board-list">
              {project.boards.map((board) => (
                <li key={board.id} className="board-row">
                  <button
                    type="button"
                    className="button button-ghost button-sm"
                    onClick={() => {
                      onClose();
                      navigate(`/boards/${board.id}`);
                    }}
                  >
                    {board.name}
                    {typeof board._count?.columns === "number" ? (
                      <span className="muted">
                        {board._count.columns} {t("columns").toLowerCase()}
                      </span>
                    ) : null}
                  </button>
                  <button
                    type="button"
                    className="icon-button icon-button-sm"
                    onClick={() => void handleDeleteBoard(board.id)}
                    aria-label={t("deleteBoard")}
                    disabled={busy || !permissions.canManage}
                  >
                    <IconTrash size={14} />
                  </button>
                </li>
              ))}
            </ul>
            <form className="inline-form" onSubmit={handleCreateBoard}>
              <input
                type="text"
                value={boardName}
                onChange={(event) => setBoardName(event.target.value)}
                placeholder={t("boardName")}
                maxLength={120}
                disabled={busy || !permissions.canManage}
              />
              <button
                type="submit"
                className="button button-secondary"
                disabled={busy || !boardName.trim() || !permissions.canManage}
              >
                <IconPlus size={15} />
                {t("createBoard")}
              </button>
            </form>
          </section>

          <section className="modal-section danger-zone">
            <h3>{t("dangerZone")}</h3>
            <div className="danger-actions">
              <button
                type="button"
                className="button button-secondary"
                onClick={() => void handleToggleArchive()}
                disabled={busy || !permissions.canManage}
              >
                {project.archived ? t("unarchiveProject") : t("archiveProject")}
              </button>
              <button
                type="button"
                className="button button-danger-ghost"
                onClick={() => void handleDeleteProject()}
                disabled={busy || !permissions.canDelete}
              >
                <IconTrash size={15} />
                {t("deleteProject")}
              </button>
            </div>
            <p className="hint">
              {lang === "fr"
                ? "L'archivage masque le projet sans supprimer ses données. La suppression est définitive."
                : "Archiving hides the project without deleting its data. Deletion is permanent."}
            </p>
          </section>
        </div>
      )}
    </Modal>
  );
}
