import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { BlurText } from "../../components/common/ReactBits.jsx";
import { authApi } from "../../services/api.js";

const EASE = [0.22, 1, 0.36, 1];

const panelVariants = {
  enter: (direction) => ({
    opacity: 0,
    x: direction === "forward" ? 18 : direction === "back" ? -18 : 0,
  }),
  center: { opacity: 1, x: 0 },
  exit: (direction) => ({
    opacity: 0,
    x: direction === "forward" ? -14 : direction === "back" ? 14 : 0,
  }),
};

function reveal(delay = 0, reduced = false) {
  return {
    initial: reduced ? false : { opacity: 0, y: 12 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.4, delay, ease: EASE },
  };
}

function EyeIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M1 12s3-8 11-8 11 8 11 8-3 8-11 8S1 12 1 12z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-10-8-10-8a21.77 21.77 0 0 1 5.06-6.94" />
      <path d="M1 1l22 22" />
      <path d="M9.9 4.24A10.94 10.94 0 0 1 12 4c7 0 10 8 10 8a21.8 21.8 0 0 1-4.17 5.19" />
      <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
    </svg>
  );
}

function PasswordField({ label, name, delay = 0, ...inputProps }) {
  const [visible, setVisible] = useState(false);
  const reduced = useReducedMotion();
  return (
    <motion.label className="w" {...reveal(delay, reduced)}>
      {label}
      <div style={{ position: "relative" }}>
        <input
          name={name}
          type={visible ? "text" : "password"}
          style={{ paddingRight: "44px" }}
          {...inputProps}
        />
        <button
          type="button"
          className="tb auth-eye"
          onClick={() => setVisible((value) => !value)}
          aria-label={visible ? "Hide password" : "Show password"}
          title={visible ? "Hide password" : "Show password"}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={visible ? "visible" : "hidden"}
              initial={{ opacity: 0, scale: 0.6, rotate: -25 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              exit={{ opacity: 0, scale: 0.6, rotate: 25 }}
              transition={{ duration: 0.16, ease: EASE }}
              style={{ display: "flex" }}
            >
              {visible ? <EyeOffIcon /> : <EyeIcon />}
            </motion.span>
          </AnimatePresence>
        </button>
      </div>
    </motion.label>
  );
}

function ErrorNote({ error }) {
  return (
    <AnimatePresence initial={false}>
      {error && (
        <motion.div
          className="err"
          role="alert"
          initial={{ opacity: 0, height: 0, y: -4 }}
          animate={{ opacity: 1, height: "auto", y: 0 }}
          exit={{ opacity: 0, height: 0, y: -4 }}
          transition={{ duration: 0.2, ease: EASE }}
          style={{ overflow: "hidden" }}
        >
          {error}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function SubmitButton({ busy, idle, busyLabel, delay = 0.3 }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className="auth-submit-wrap"
      style={{ gridColumn: "1 / -1" }}
      {...reveal(delay, reduced)}
    >
      <motion.button
        className="btn full auth-submit"
        disabled={busy}
        aria-busy={busy}
        whileHover={busy ? undefined : { y: -2 }}
        whileTap={busy ? undefined : { scale: 0.985 }}
        transition={{ type: "spring", stiffness: 420, damping: 24 }}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={busy ? "busy" : "idle"}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16, ease: EASE }}
          >
            {busy ? busyLabel : idle}
          </motion.span>
        </AnimatePresence>
        {busy && (
          <motion.span
            className="auth-spin"
            aria-hidden="true"
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 0.8, ease: "linear" }}
          />
        )}
      </motion.button>
    </motion.div>
  );
}

function AuthLink({ children, onClick, delay = 0.34, arrow = "right" }) {
  const reduced = useReducedMotion();
  const shift = arrow === "left" ? -3 : 3;
  return (
    <motion.div className="auth-alt-row" {...reveal(delay, reduced)}>
      <motion.button
        type="button"
        className="tb auth-forgot"
        onClick={onClick}
        whileHover="hover"
        whileTap={{ scale: 0.97 }}
      >
        {arrow === "left" && (
          <motion.span
            className="auth-forgot-arrow"
            variants={{ hover: { x: shift } }}
            transition={{ type: "spring", stiffness: 500, damping: 28 }}
            aria-hidden="true"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 12H5" />
              <path d="M12 19l-7-7 7-7" />
            </svg>
          </motion.span>
        )}
        {children}
        {arrow === "right" && (
          <motion.span
            className="auth-forgot-arrow"
            variants={{ hover: { x: shift } }}
            transition={{ type: "spring", stiffness: 500, damping: 28 }}
            aria-hidden="true"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14" />
              <path d="M12 5l7 7-7 7" />
            </svg>
          </motion.span>
        )}
      </motion.button>
    </motion.div>
  );
}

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
