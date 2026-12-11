import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api/client";
import { Avatar } from "../components/Avatar";
import { IconBoard, IconChart, IconEdit, IconPlus, IconSearch } from "../components/Icons";
import { ErrorState, Spinner } from "../components/Loading";
import { Modal } from "../components/Modal";
import { ProjectSettingsModal } from "../components/ProjectSettingsModal";
import { useToast } from "../components/Toast";
import { useI18n } from "../i18n";
import { useAppSelector } from "../store/hooks";
import type { Project, Visibility } from "../types";

export function ProjectsPage() {
  const { t, lang } = useI18n();
  const toast = useToast();
  const navigate = useNavigate();
  const currentUser = useAppSelector((state) => state.auth.user);

  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [settingsProjectId, setSettingsProjectId] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState<Visibility>("PRIVATE");

  const loadProjects = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.projects.list(showArchived);
      setProjects(response.data);
    } catch (requestError) {
      setError((requestError as Error).message);
    } finally {
      setLoading(false);
    }
  }, [showArchived]);

  useEffect(() => {
    void loadProjects();
  }, [loadProjects]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) {
      return projects;
    }
    return projects.filter(
      (project) =>
        project.name.toLowerCase().includes(term) ||
        (project.description ?? "").toLowerCase().includes(term),
    );
  }, [projects, search]);

  const canManageProject = (project: Project): boolean => {
    if (!currentUser) {
      return false;
    }
    if (currentUser.role === "ADMIN" || project.ownerId === currentUser.id) {
      return true;
    }
    const membership = project.members.find((member) => member.userId === currentUser.id);
    return membership?.role === "ADMIN" || membership?.role === "MANAGER";
  };

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault();
    setCreating(true);
    try {
      const response = await api.projects.create({
        name: name.trim(),
        description: description.trim() || undefined,
        visibility,
      });
      toast.push(t("projectCreated"), "success");
      setCreateOpen(false);
      setName("");
      setDescription("");
      setVisibility("PRIVATE");
      setProjects((current) => [response.data, ...current]);
      if (response.data.boards[0]) {
        navigate(`/boards/${response.data.boards[0].id}`);
      }
    } catch (requestError) {
      toast.push((requestError as Error).message, "error");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>{t("projects")}</h1>
          <p className="muted">
            {lang === "fr"
              ? "Pilotez vos équipes et suivez l'avancement de chaque projet."
              : "Steer your teams and track progress across every project."}
          </p>
        </div>
        <div className="page-actions">
          <div className="search-field">
            <IconSearch size={17} />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t("searchPlaceholder")}
              aria-label={t("searchPlaceholder")}
            />
          </div>
          <label className="checkbox-field checkbox-inline">
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(event) => setShowArchived(event.target.checked)}
            />
            <span>{t("showArchived")}</span>
          </label>
          <button type="button" className="button button-primary" onClick={() => setCreateOpen(true)}>
            <IconPlus size={17} />
            {t("newProject")}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="page-loading">
          <Spinner label={t("loading")} />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadProjects()} />
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <IconBoard size={40} />
          <p>{search ? t("noResults") : t("noProjects")}</p>
          {!search ? (
            <button type="button" className="button button-primary" onClick={() => setCreateOpen(true)}>
              <IconPlus size={17} />
              {t("newProject")}
            </button>
          ) : null}
        </div>
      ) : (
        <div className="project-grid">
          {filtered.map((project) => {
            const primaryBoard = project.boards[0];
            const isOwner = project.ownerId === currentUser?.id;
            return (
              <article key={project.id} className="project-card">
                <div className="project-card-top">
                  <div className="project-icon" aria-hidden="true">
                    {project.name.slice(0, 1).toUpperCase()}
                  </div>
                  <div className="project-badges">
                    {project.archived ? (
                      <span className="badge badge-archived">{t("archived")}</span>
                    ) : null}
                    <span className={`badge badge-${project.visibility.toLowerCase()}`}>
                      {t(project.visibility === "PUBLIC" ? "public" : "private")}
                    </span>
                  </div>
                </div>

                <h2>{project.name}</h2>
                <p className="muted project-description">
                  {project.description || (lang === "fr" ? "Aucune description." : "No description.")}
                </p>

                <div className="project-boards">
                  {project.boards.length === 0 ? (
                    <span className="muted">{t("noCards")}</span>
                  ) : (
                    project.boards.map((board) => (
                      <Link key={board.id} to={`/boards/${board.id}`} className="board-chip">
                        <IconBoard size={15} />
                        {board.name}
                      </Link>
                    ))
                  )}
                </div>

                <div className="project-card-footer">
                  <div className="avatar-stack" aria-label={t("members")}>
                    {project.members.slice(0, 3).map((member) => (
                      <Avatar key={member.id} name={member.user.name} url={member.user.avatarUrl} size="sm" />
                    ))}
                    {project.members.length > 3 ? (
                      <span className="avatar avatar-sm avatar-more">+{project.members.length - 3}</span>
                    ) : null}
                    {project.members.length === 0 ? (
                      <span className="muted">{isOwner ? t("owner") : t("members")}</span>
                    ) : null}
                  </div>
                  <div className="project-links">
                    {primaryBoard ? (
                      <Link to={`/boards/${primaryBoard.id}`} className="text-link">
                        {t("openBoard")}
                      </Link>
                    ) : null}
                    <Link to={`/projects/${project.id}/report`} className="icon-link" title={t("viewReport")}>
                      <IconChart size={17} />
                    </Link>
                    {canManageProject(project) ? (
                      <button
                        type="button"
                        className="icon-link"
                        title={t("projectSettings")}
                        aria-label={t("projectSettings")}
                        onClick={() => setSettingsProjectId(project.id)}
                      >
                        <IconEdit size={17} />
                      </button>
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title={t("newProject")}
        footer={
          <>
            <button type="button" className="button button-secondary" onClick={() => setCreateOpen(false)}>
              {t("cancel")}
            </button>
            <button type="submit" form="create-project-form" className="button button-primary" disabled={creating}>
              {creating ? t("saving") : t("createProject")}
            </button>
          </>
        }
      >
        <form id="create-project-form" className="form" onSubmit={handleCreate}>
          <label className="field">
            <span>{t("projectName")}</span>
            <input
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              minLength={2}
              maxLength={120}
              placeholder={lang === "fr" ? "Lancement du produit" : "Product launch"}
              autoFocus
            />
          </label>
          <label className="field">
            <span>{t("projectDescription")}</span>
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={3}
              maxLength={2000}
              placeholder={lang === "fr" ? "Objectifs, périmètre, contexte…" : "Goals, scope, context…"}
            />
          </label>
          <label className="field">
            <span>{t("projectVisibility")}</span>
            <select value={visibility} onChange={(event) => setVisibility(event.target.value as Visibility)}>
              <option value="PRIVATE">{t("private")}</option>
              <option value="PUBLIC">{t("public")}</option>
            </select>
          </label>
          <p className="hint">
            {lang === "fr"
              ? "Un tableau principal avec des colonnes par défaut sera créé automatiquement."
              : "A main board with default columns will be created automatically."}
          </p>
        </form>
      </Modal>

      {currentUser && settingsProjectId ? (
        <ProjectSettingsModal
          projectId={settingsProjectId}
          currentUser={currentUser}
          onClose={() => setSettingsProjectId(null)}
          onChanged={() => void loadProjects()}
          onDeleted={() => {
            setSettingsProjectId(null);
            void loadProjects();
          }}
        />
      ) : null}
    </div>
  );
}
