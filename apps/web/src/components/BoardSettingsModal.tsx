import { useState, type FormEvent } from "react";
import { api } from "../api/client";
import { useI18n } from "../i18n";
import type { Board } from "../types";
import { IconTrash } from "./Icons";
import { Modal } from "./Modal";
import { useToast } from "./Toast";

type BoardSettingsModalProps = {
  board: Board;
  onClose: () => void;
  onSaved: () => void;
  onDeleted: () => void;
};

export function BoardSettingsModal({ board, onClose, onSaved, onDeleted }: BoardSettingsModalProps) {
  const { t } = useI18n();
  const toast = useToast();
  const [name, setName] = useState(board.name);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      await api.boards.update(board.id, { name: name.trim() });
      toast.push(t("boardUpdated"), "success");
      onClose();
      onSaved();
    } catch (requestError) {
      toast.push((requestError as Error).message, "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(t("confirmDeleteBoard"))) {
      return;
    }
    setDeleting(true);
    try {
      await api.boards.remove(board.id);
      toast.push(t("boardDeleted"), "success");
      onDeleted();
    } catch (requestError) {
      toast.push((requestError as Error).message, "error");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={t("boardSettings")}
      size="sm"
      footer={
        <>
          <button type="button" className="button button-secondary" onClick={onClose}>
            {t("cancel")}
          </button>
          <div className="footer-spacer" />
          <button
            type="submit"
            form="board-settings-form"
            className="button button-primary"
            disabled={saving || !name.trim()}
          >
            {saving ? t("saving") : t("save")}
          </button>
        </>
      }
    >
      <form id="board-settings-form" className="form" onSubmit={handleSave}>
        <label className="field">
          <span>{t("boardName")}</span>
          <input
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
            minLength={2}
            maxLength={120}
            autoFocus
          />
        </label>
      </form>

      <section className="modal-section danger-zone">
        <h3>{t("dangerZone")}</h3>
        <button
          type="button"
          className="button button-danger-ghost"
          onClick={() => void handleDelete()}
          disabled={deleting}
        >
          <IconTrash size={15} />
          {t("deleteBoard")}
        </button>
      </section>
    </Modal>
  );
}
