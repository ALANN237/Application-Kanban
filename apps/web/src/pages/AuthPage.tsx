import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useI18n } from "../i18n";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { clearError, login, register } from "../store/authSlice";

type AuthMode = "login" | "register";

export function AuthPage({ mode }: { mode: AuthMode }) {
  const { t, lang, setLang } = useI18n();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const user = useAppSelector((state) => state.auth.user);
  const status = useAppSelector((state) => state.auth.status);
  const error = useAppSelector((state) => state.auth.error);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ?? "/projects";

  useEffect(() => {
    dispatch(clearError());
    setSubmitting(false);
  }, [mode, dispatch]);

  useEffect(() => {
    if (user) {
      navigate(from, { replace: true });
    }
  }, [user, from, navigate]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      if (mode === "login") {
        await dispatch(login({ email, password })).unwrap();
      } else {
        await dispatch(register({ name, email, password })).unwrap();
      }
      navigate(from, { replace: true });
    } catch {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-layout">
      <section className="auth-hero">
        <div className="brand brand-inverse">
          <span className="brand-mark" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          <span className="brand-name">{t("appName")}</span>
        </div>
        <h1>{t("tagline")}</h1>
        <p>
          {lang === "fr"
            ? "Centralisez les tâches de vos équipes, visualisez le flux de travail et livrez plus vite."
            : "Centralize your team's tasks, visualize your workflow and ship faster."}
        </p>
        <ul className="auth-highlights">
          <li>{lang === "fr" ? "Tableaux Kanban en glisser-déposer" : "Drag-and-drop Kanban boards"}</li>
          <li>{lang === "fr" ? "Limites WIP et règles de flux" : "WIP limits and flow rules"}</li>
          <li>{lang === "fr" ? "Rapports et indicateurs de performance" : "Reports and performance metrics"}</li>
        </ul>
      </section>

      <section className="auth-panel">
        <div className="auth-card">
          <div className="auth-card-head">
            <div>
              <h2>{mode === "login" ? t("welcomeBack") : t("createAccount")}</h2>
              <p className="muted">
                {mode === "login" ? t("signIn") : t("register")} · {t("appName")}
              </p>
            </div>
            <div className="lang-switch" role="group" aria-label={t("languageToggle")}>
              <button
                type="button"
                className={lang === "fr" ? "active" : ""}
                onClick={() => setLang("fr")}
                aria-pressed={lang === "fr"}
              >
                FR
              </button>
              <button
                type="button"
                className={lang === "en" ? "active" : ""}
                onClick={() => setLang("en")}
                aria-pressed={lang === "en"}
              >
                EN
              </button>
            </div>
          </div>

          <form className="form" onSubmit={handleSubmit}>
            {mode === "register" ? (
              <label className="field">
                <span>{t("name")}</span>
                <input
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  required
                  minLength={2}
                  maxLength={80}
                  placeholder="Mia Membre"
                />
              </label>
            ) : null}

            <label className="field">
              <span>{t("email")}</span>
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
                placeholder="vous@exemple.com"
              />
            </label>

            <label className="field">
              <span>{t("password")}</span>
              <input
                type="password"
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                minLength={mode === "register" ? 8 : undefined}
                maxLength={72}
                placeholder="••••••••"
              />
              {mode === "register" ? (
                <small className="hint">
                  {lang === "fr"
                    ? "8 caractères minimum."
                    : "At least 8 characters."}
                </small>
              ) : null}
            </label>

            {error ? (
              <p className="form-error" role="alert">
                {error}
              </p>
            ) : null}

            <button type="submit" className="button button-primary button-block" disabled={submitting || status === "loading"}>
              {submitting || status === "loading"
                ? t("loading")
                : mode === "login"
                  ? t("signIn")
                  : t("createAccount")}
            </button>
          </form>

          <p className="auth-switch">
            {mode === "login" ? t("noAccount") : t("alreadyAccount")}{" "}
            <Link to={mode === "login" ? "/register" : "/login"}>
              {mode === "login" ? t("register") : t("signIn")}
            </Link>
          </p>

          {mode === "login" ? (
            <div className="demo-box">
              <strong>{t("demoAccounts")}</strong>
              <ul>
                <li>
                  <code>admin@kanban.local</code> / <code>Admin123!</code>
                </li>
                <li>
                  <code>manager@kanban.local</code> / <code>Manager123!</code>
                </li>
                <li>
                  <code>member@kanban.local</code> / <code>Member123!</code>
                </li>
              </ul>
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
