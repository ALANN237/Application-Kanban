import { useCallback, useEffect, useState } from "react";
import { api } from "../api/client";
import { useI18n } from "../i18n";
import type { ActivityLog } from "../types";
import { ActivityFeed } from "./ActivityFeed";
import { Spinner } from "./Loading";
import { Modal } from "./Modal";

export function BoardActivityModal({ boardId, onClose }: { boardId: string; onClose: () => void }) {
  const { t } = useI18n();
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.boards.activity(boardId);
      setLogs(response.data);
    } catch (requestError) {
      setError((requestError as Error).message);
    } finally {
      setLoading(false);
    }
  }, [boardId]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <Modal
      open
      onClose={onClose}
      title={t("boardActivity")}
      size="md"
      footer={
        <button type="button" className="button button-secondary" onClick={onClose}>
          {t("close")}
        </button>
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
      ) : (
        <ActivityFeed logs={logs} />
      )}
    </Modal>
  );
}
