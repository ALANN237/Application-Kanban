import { useState, type FormEvent } from "react";
import { api } from "../api/client";
import { useI18n } from "../i18n";
import { updateUser } from "../store/authSlice";
import { useAppDispatch } from "../store/hooks";
import type { User } from "../types";
import { Avatar } from "./Avatar";
import { Modal } from "./Modal";
import { useToast } from "./Toast";

export function AccountModal({ user, onClose }: { user: User; onClose: () => void }) {
  const { t } = useI18n();
  const toast = useToast();
  const dispatch = useAppDispatch();

  const [name, setName] = useState(user.name);
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl ?? "");
  const [profileSaving, setProfileSaving] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);

  const handleProfile = async (event: FormEvent) => {
    event.preventDefault();
    setProfileSaving(true);
    try {
      const response = await api.users.updateMe({
        name: name.trim(),
        avatarUrl: avatarUrl.trim() ? avatarUrl.trim() : null,
      });
      dispatch(updateUser(response.data));
      toast.push(t("profileUpdated"), "success");
    } catch (requestError) {
      toast.push((requestError as Error).message, "error");
    } finally {
      setProfileSaving(false);
    }
  };

  const handlePassword = async (event: FormEvent) => {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.push(t("passwordMismatch"), "error");
      return;
    }
    setPasswordSaving(true);
    try {
      await api.auth.changePassword({ currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.push(t("passwordChanged"), "success");
    } catch (requestError) {
      toast.push((requestError as Error).message, "error");
    } finally {
      setPasswordSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={t("myAccount")}
      size="sm"
      footer={
        <button type="button" className="button button-secondary" onClick={onClose}>
          {t("close")}
        </button>
      }
    >
      <div className="settings-stack">
        <section className="modal-section">
          <h3>{t("profile")}</h3>
          <form className="form" onSubmit={handleProfile}>
            <div className="profile-preview">
              <Avatar name={name || user.name} url={avatarUrl || null} size="lg" />
              <div className="member-info">
                <strong>{name || user.name}</strong>
                <span className="muted">{user.email}</span>
              </div>
            </div>
            <label className="field">
              <span>{t("name")}</span>
              <input
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
                minLength={2}
                maxLength={80}
              />
            </label>
            <label className="field">
              <span>{t("avatarUrl")}</span>
              <input
                type="url"
                value={avatarUrl}
                onChange={(event) => setAvatarUrl(event.target.value)}
                placeholder="https://…"
              />
            </label>
            <button
              type="submit"
              className="button button-primary"
              disabled={profileSaving || !name.trim()}
            >
              {profileSaving ? t("saving") : t("saveProfile")}
            </button>
          </form>
        </section>

        <section className="modal-section">
          <h3>{t("changePassword")}</h3>
          <form className="form" onSubmit={handlePassword}>
            <label className="field">
              <span>{t("currentPassword")}</span>
              <input
                type="password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                required
                autoComplete="current-password"
                maxLength={72}
              />
            </label>
            <label className="field">
              <span>{t("newPassword")}</span>
              <input
                type="password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                required
                minLength={8}
                maxLength={72}
                autoComplete="new-password"
              />
            </label>
            <label className="field">
              <span>{t("confirmPassword")}</span>
              <input
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                required
                minLength={8}
                maxLength={72}
                autoComplete="new-password"
              />
            </label>
            <button
              type="submit"
              className="button button-secondary"
              disabled={passwordSaving || !currentPassword || newPassword.length < 8}
            >
              {passwordSaving ? t("saving") : t("updatePassword")}
            </button>
          </form>
        </section>
      </div>
    </Modal>
  );
}
