import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { BlurText } from "../../components/common/ReactBits.jsx";
import { authApi } from "../../services/api.js";
import {
  AuthLink,
  ErrorNote,
  PasswordField,
  SubmitButton,
} from "./AuthControls.jsx";
import { EASE, panelVariants, reveal } from "./authMotion.js";

export default function LoginForm({ d }) {
  const [error, setError] = useState("");
  const [mode, setMode] = useState("login");
  const [direction, setDirection] = useState("forward");
  const [email, setEmail] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const reduced = useReducedMotion();

  async function login(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setBusy(true);
    const form = Object.fromEntries(new FormData(event.currentTarget));
    try {
      await d.login(form.email.trim().toLowerCase(), form.pw);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function requestCode(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setBusy(true);
    const normalizedEmail = email.trim().toLowerCase();
    try {
      const result = await authApi.requestReset(normalizedEmail);
      setEmail(normalizedEmail);
      setCodeSent(true);
      setMessage(result.message);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function resetPassword(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setBusy(true);
    const form = Object.fromEntries(new FormData(event.currentTarget));
    if (form.password !== form.confirmPassword) {
      setBusy(false);
      setError("The passwords do not match.");
      return;
    }
    try {
      const result = await authApi.confirmReset(
        email,
        form.code.trim(),
        form.password,
      );
      setMode("login");
      setDirection("back");
      setCodeSent(false);
      setMessage("");
      setError("");
      d.flash(result.message, result.canSignIn === false);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  function backToLogin() {
    setMode("login");
    setDirection("back");
    setError("");
    setCodeSent(false);
    setMessage("");
  }

  return (
    <div className="auth-panel">
      <AnimatePresence
        mode="wait"
        initial={false}
        custom={reduced ? "none" : direction}
      >
        {mode === "forgot" ? (
          <motion.div
            key={`forgot-${codeSent ? "code" : "request"}`}
            custom={reduced ? "none" : direction}
            variants={panelVariants}
            initial={reduced ? false : "enter"}
            animate="center"
            exit="exit"
            transition={{ duration: 0.24, ease: EASE }}
          >
            <h2 className="auth-title">
              <BlurText text="Reset your password" delay={40} />
            </h2>
            <p className="sub">
              We’ll send a six-digit code to the email linked to your account.
            </p>
            {!codeSent ? (
              <form className="f" onSubmit={requestCode}>
                <motion.label className="w" {...reveal(0.1, reduced)}>
                  WMSU email
                  <input
                    name="email"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="name@wmsu.edu.ph"
                    autoComplete="username"
                    required
                  />
                </motion.label>
                <ErrorNote error={error} />
                <SubmitButton
                  busy={busy}
                  idle="Send reset code"
                  busyLabel="Sending"
                  delay={0.18}
                />
              </form>
            ) : (
              <form className="f" onSubmit={resetPassword}>
                <motion.p
                  className="sub"
                  style={{ gridColumn: "1 / -1" }}
                  {...reveal(0.1, reduced)}
                >
                  Code sent to <strong>{email}</strong>. It expires in 10
                  minutes.
                </motion.p>
                <motion.label className="w" {...reveal(0.14, reduced)}>
                  Six-digit code
                  <input
                    name="code"
                    inputMode="numeric"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    autoComplete="one-time-code"
                    required
                  />
                </motion.label>
                <PasswordField
                  label="New password"
                  name="password"
                  minLength={8}
                  autoComplete="new-password"
                  delay={0.18}
                  required
                />
                <PasswordField
                  label="Confirm new password"
                  name="confirmPassword"
                  minLength={8}
                  autoComplete="new-password"
                  delay={0.22}
                  required
                />
                <ErrorNote error={error} />
                <SubmitButton
                  busy={busy}
                  idle="Reset password"
                  busyLabel="Updating"
                  delay={0.26}
                />
                <motion.button
                  type="button"
                  className="tb w"
                  style={{ gridColumn: "1 / -1", justifySelf: "center" }}
                  disabled={busy}
                  onClick={() => {
                    setCodeSent(false);
                    setError("");
                    setMessage("");
                  }}
                  whileTap={{ scale: 0.98 }}
                  {...reveal(0.3, reduced)}
                >
                  Send a new code
                </motion.button>
              </form>
            )}
            {message && (
              <p className="sub" role="status">
                {message}
              </p>
            )}
            <AuthLink onClick={backToLogin} arrow="left">
              Back to log in
            </AuthLink>
          </motion.div>
        ) : (
          <motion.div
            key="login"
            custom={reduced ? "none" : direction}
            variants={panelVariants}
            initial={reduced ? false : "enter"}
            animate="center"
            exit="exit"
            transition={{ duration: 0.24, ease: EASE }}
          >
            <h2 className="auth-title">
              <BlurText text="Welcome back" delay={55} />
            </h2>
            <motion.p className="sub" {...reveal(0.08, reduced)}>
              Log in with your WMSU email. Your portal opens automatically.
            </motion.p>
            <form className="f" onSubmit={login}>
              <motion.label className="w" {...reveal(0.14, reduced)}>
                WMSU email
                <input
                  name="email"
                  type="email"
                  placeholder="name@wmsu.edu.ph"
                  autoComplete="username"
                  required
                />
              </motion.label>
              <PasswordField
                label="Password"
                name="pw"
                autoComplete="current-password"
                delay={0.2}
                required
              />
              <ErrorNote error={error} />
              {message && (
                <motion.p
                  className="sub"
                  role="status"
                  style={{ gridColumn: "1 / -1", margin: 0 }}
                  {...reveal(0.24, reduced)}
                >
                  {message}
                </motion.p>
              )}
              <SubmitButton
                busy={busy}
                idle="Log in"
                busyLabel="Logging in"
                delay={0.28}
              />
            </form>
            <AuthLink
              onClick={() => {
                setMode("forgot");
                setDirection("forward");
                setError("");
                setMessage("");
              }}
            >
              Forgot password?
            </AuthLink>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
