import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import GlideSelect from "../../components/common/GlideSelect.jsx";
import { BlurText } from "../../components/common/ReactBits.jsx";
import {
  ErrorNote,
  PasswordField,
  SubmitButton,
} from "./AuthControls.jsx";
import { EASE, panelVariants, reveal } from "./authMotion.js";

const WMSU_EMAIL = /^[^\s@]+@wmsu\.edu\.ph$/i;

function CheckIcon({ size = 12 }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 6L9 17l-5-5" />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="3" />
      <path d="m3 7 9 6 9-6" />
    </svg>
  );
}

function RefreshIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 12a9 9 0 1 1-3.5-7.1" />
      <path d="M21 3v6h-6" />
    </svg>
  );
}

function BackIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M19 12H5" />
      <path d="M12 19l-7-7 7-7" />
    </svg>
  );
}

function getStrength(password) {
  if (!password) return null;
  if (password.length < 8) {
    const left = 8 - password.length;
    return {
      label: `${left} more character${left === 1 ? "" : "s"}`,
      pct: Math.max(8, (password.length / 8) * 30),
      color: "#d99a1f",
    };
  }
  let score = 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password) || password.length >= 12) score += 1;
  return {
    1: { label: "Weak", pct: 25, color: "#e2534b" },
    2: { label: "Fair", pct: 50, color: "#d99a1f" },
    3: { label: "Good", pct: 75, color: "#35b86a" },
    4: { label: "Strong", pct: 100, color: "var(--c)" },
  }[score];
}

function PasswordMeter({ value }) {
  const strength = getStrength(value);
  return (
    <AnimatePresence initial={false}>
      {strength && (
        <motion.div
          className="pw-meter"
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.2, ease: EASE }}
          style={{ overflow: "hidden" }}
        >
          <span className="pw-meter-track">
            <motion.span
              className="pw-meter-fill"
              initial={false}
              animate={{
                width: `${strength.pct}%`,
                backgroundColor: strength.color,
              }}
              transition={{ duration: 0.3, ease: EASE }}
            />
          </span>
          <span className="pw-meter-label" style={{ color: strength.color }}>
            {strength.label}
          </span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function MatchHint({ password, confirm }) {
  const match = password === confirm;
  return (
    <AnimatePresence initial={false} mode="wait">
      {confirm && (
        <motion.span
          key={match ? "match" : "mismatch"}
          className={`pw-match ${match ? "ok" : "bad"}`}
          initial={{ opacity: 0, y: -3 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 3 }}
          transition={{ duration: 0.16, ease: EASE }}
          role="status"
        >
          <motion.span
            initial={{ scale: 0.5 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 500, damping: 22 }}
            style={{ display: "inline-flex" }}
            aria-hidden="true"
          >
            {match ? <CheckIcon size={11} /> : "×"}
          </motion.span>
          {match ? "Passwords match" : "Passwords don’t match yet"}
        </motion.span>
      )}
    </AnimatePresence>
  );
}

function EmailHint({ value }) {
  const email = value.trim();
  const valid = WMSU_EMAIL.test(email);
  return (
    <AnimatePresence initial={false} mode="wait">
      {email && (
        <motion.span
          key={valid ? "valid" : "invalid"}
          className={`signup-hint ${valid ? "ok" : "warn"}`}
          initial={{ opacity: 0, y: -3 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 3 }}
          transition={{ duration: 0.16, ease: EASE }}
        >
          {valid ? (
            <>
              <CheckIcon size={11} />
              WMSU email
            </>
          ) : (
            "Use your @wmsu.edu.ph email"
          )}
        </motion.span>
      )}
    </AnimatePresence>
  );
}

function SignupSteps({ stage }) {
  const verify = stage === "verify";
  const reduced = useReducedMotion();
  return (
    <div
      className="signup-steps"
      role="group"
      aria-label={`Step ${verify ? 2 : 1} of 2`}
    >
      <div className="signup-step" data-state={verify ? "done" : "active"}>
        <span className="signup-step-dot" aria-hidden="true">
          {verify ? <CheckIcon size={11} /> : "1"}
        </span>
        Your details
      </div>
      <span className="signup-step-track" aria-hidden="true">
        <motion.span
          initial={false}
          animate={{ scaleX: verify ? 1 : 0 }}
          transition={{ duration: reduced ? 0 : 0.35, ease: EASE }}
        />
      </span>
      <div className="signup-step" data-state={verify ? "active" : "todo"}>
        <span className="signup-step-dot" aria-hidden="true">
          2
        </span>
        Verify email
      </div>
    </div>
  );
}

function OtpInput({ value, onChange, disabled }) {
  const [slots, setSlots] = useState(() =>
    Array.from({ length: 6 }, (_, index) => value[index] ?? ""),
  );
  const refs = useRef([]);
  const reduced = useReducedMotion();

  useEffect(() => {
    const frame = requestAnimationFrame(() => refs.current[0]?.focus());
    return () => cancelAnimationFrame(frame);
  }, []);

  function commit(next) {
    setSlots(next);
    onChange(next.join(""));
  }

  function handleChange(index, rawValue) {
    const raw = rawValue.replace(/\D/g, "");
    const next = [...slots];
    if (!raw) {
      next[index] = "";
      commit(next);
      return;
    }
    raw
      .slice(0, 6 - index)
      .split("")
      .forEach((digit, offset) => {
        next[index + offset] = digit;
      });
    commit(next);
    refs.current[Math.min(index + raw.length, 5)]?.focus();
  }

  function handleKeyDown(index, event) {
    if (event.key === "Backspace") {
      event.preventDefault();
      const next = [...slots];
      if (next[index]) {
        next[index] = "";
        commit(next);
      } else if (index > 0) {
        next[index - 1] = "";
        commit(next);
        refs.current[index - 1]?.focus();
      }
      return;
    }
    if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      refs.current[index - 1]?.focus();
    }
    if (event.key === "ArrowRight" && index < 5) {
      event.preventDefault();
      refs.current[index + 1]?.focus();
    }
  }

  function handlePaste(event) {
    const digits = event.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, 6);
    if (!digits) return;
    event.preventDefault();
    const next = Array.from({ length: 6 }, (_, index) => digits[index] ?? "");
    commit(next);
    refs.current[Math.max(0, digits.length - 1)]?.focus();
  }

  return (
    <div
      className="otp-grid"
      role="group"
      aria-label="Six-digit verification code"
    >
      {slots.map((digit, index) => (
        <motion.input
          key={index}
          ref={(node) => {
            refs.current[index] = node;
          }}
          className="otp-box"
          value={digit}
          onChange={(event) => handleChange(index, event.target.value)}
          onKeyDown={(event) => handleKeyDown(index, event)}
          onPaste={handlePaste}
          onFocus={(event) => event.target.select()}
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={1}
          autoComplete={index === 0 ? "one-time-code" : "off"}
          aria-label={`Digit ${index + 1}`}
          disabled={disabled}
          data-filled={digit ? "" : undefined}
          initial={reduced ? false : { opacity: 0, y: 7, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{
            duration: 0.26,
            delay: reduced ? 0 : index * 0.035,
            ease: EASE,
          }}
        />
      ))}
    </div>
  );
}

export default function RegisterForm({ d, studentColleges }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState("details");
  const [direction, setDirection] = useState("forward");
  const [pending, setPending] = useState(null);
  const [code, setCode] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const reduced = useReducedMotion();

  async function register(event) {
    event.preventDefault();
    setError("");
    const form = Object.fromEntries(new FormData(event.currentTarget));
    const normalizedEmail = form.email.trim().toLowerCase();

    if (!WMSU_EMAIL.test(normalizedEmail)) {
      setError("Please use your WMSU email address.");
      return;
    }
    if (!studentColleges.includes(form.college)) {
      setError("Choose a college with an active Admin.");
      return;
    }
    if (form.pw !== form.pw2) {
      setError("The passwords do not match.");
      return;
    }

    setBusy(true);
    try {
      const result = await d.requestSignupCode(normalizedEmail);
      setPending({
        email: normalizedEmail,
        password: form.pw,
        last: form.last.trim(),
        first: form.first.trim(),
        mi: form.mi.trim(),
        idno: form.idno.trim(),
        college: form.college,
      });
      setCode("");
      setDirection("forward");
      setStage("verify");
      d.flash(result.message);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function verify(event) {
    event.preventDefault();
    setError("");
    if (!/^\d{6}$/.test(code)) {
      setError("Enter the six-digit code sent to your email.");
      return;
    }
    setBusy(true);
    try {
      await d.register({ ...pending, code });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function resendCode() {
    setError("");
    setBusy(true);
    try {
      const result = await d.requestSignupCode(pending.email);
      d.flash(result.message);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  function backToDetails() {
    setStage("details");
    setDirection("back");
    setPending(null);
    setCode("");
    setError("");
  }

  return (
    <div className="signup-panel">
      <SignupSteps stage={stage} />
      <AnimatePresence
        mode="wait"
        initial={false}
        custom={reduced ? "none" : direction}
      >
        {stage === "details" ? (
          <motion.div
            key="details"
            custom={reduced ? "none" : direction}
            variants={panelVariants}
            initial={reduced ? false : "enter"}
            animate="center"
            exit="exit"
            transition={{ duration: 0.24, ease: EASE }}
          >
            <h2 className="auth-title">
              <BlurText text="Create your student account" delay={45} />
            </h2>
            <motion.p className="sub" {...reveal(0.06, reduced)}>
              Set up your student portal and pick your college to see its
              activities and announcements.
            </motion.p>
            <form className="f" onSubmit={register}>
              <motion.p
                className="signup-section"
                {...reveal(0.1, reduced)}
              >
                Personal information
              </motion.p>

              <motion.label {...reveal(0.13, reduced)}>
                Last name
                <input
                  name="last"
                  required
                  placeholder="Dela Cruz"
                  autoComplete="family-name"
                />
              </motion.label>
              <motion.label {...reveal(0.16, reduced)}>
                First name
                <input
                  name="first"
                  required
                  placeholder="Juan"
                  autoComplete="given-name"
                />
              </motion.label>
              <motion.label {...reveal(0.19, reduced)}>
                Middle initial
                <input name="mi" placeholder="M." maxLength={3} />
              </motion.label>
              <motion.label {...reveal(0.22, reduced)}>
                ID number
                <input name="idno" required placeholder="e.g. 2026-00123" />
              </motion.label>

              <motion.p
                className="signup-section"
                {...reveal(0.26, reduced)}
              >
                Account &amp; college
              </motion.p>

              <motion.label className="w" {...reveal(0.29, reduced)}>
                WMSU email
                <input
                  name="email"
                  type="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="name@wmsu.edu.ph"
                  autoComplete="email"
                />
                <EmailHint value={email} />
              </motion.label>

              <motion.label className="w" {...reveal(0.32, reduced)}>
                College
                <GlideSelect
                  name="college"
                  defaultValue=""
                  placeholder={
                    studentColleges.length
                      ? "Select your college"
                      : "No colleges have an active Admin yet"
                  }
                  required
                  disabled={!studentColleges.length}
                  options={[
                    {
                      value: "",
                      label: studentColleges.length
                        ? "Select your college"
                        : "No colleges have an active Admin yet",
                    },
                    ...studentColleges.map((value) => ({
                      value,
                      label: value,
                    })),
                  ]}
                  ariaLabel="College"
                />
                <span className="signup-hint">
                  Colleges appear once a Super Admin assigns an Admin.
                </span>
              </motion.label>

              <PasswordField
                label="Password"
                name="pw"
                wide={false}
                minLength={8}
                required
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                delay={0.35}
              >
                <PasswordMeter value={password} />
              </PasswordField>
              <PasswordField
                label="Confirm password"
                name="pw2"
                wide={false}
                minLength={8}
                required
                autoComplete="new-password"
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
                delay={0.38}
              >
                <MatchHint password={password} confirm={confirm} />
              </PasswordField>

              <motion.p
                className="signup-note"
                {...reveal(0.42, reduced)}
              >
                We’ll send a six-digit code to your WMSU email in the next
                step.
              </motion.p>
              <ErrorNote error={error} />
              <SubmitButton
                busy={busy}
                idle="Send verification code"
                busyLabel="Sending code"
                delay={0.46}
              />
            </form>
          </motion.div>
        ) : (
          <motion.div
            key="verify"
            className="signup-verify"
            custom={reduced ? "none" : direction}
            variants={panelVariants}
            initial={reduced ? false : "enter"}
            animate="center"
            exit="exit"
            transition={{ duration: 0.24, ease: EASE }}
          >
            <motion.div
              className="signup-mail"
              initial={reduced ? false : { opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.32, ease: EASE }}
            >
              {!reduced && (
                <motion.span
                  className="signup-mail-ring"
                  aria-hidden="true"
                  animate={{ scale: [1, 1.65], opacity: [0.45, 0] }}
                  transition={{
                    duration: 2.2,
                    repeat: Infinity,
                    ease: "easeOut",
                  }}
                />
              )}
              <MailIcon />
            </motion.div>
            <h2 className="auth-title">
              <BlurText text="Verify your WMSU email" delay={35} />
            </h2>
            <motion.p className="sub" {...reveal(0.06, reduced)}>
              We sent a six-digit code to <b>{pending.email}</b>. It expires in
              10 minutes — check Spam if you don’t see it.
            </motion.p>
            <form className="f signup-verify-form" onSubmit={verify}>
              <motion.div className="w" {...reveal(0.1, reduced)}>
                <OtpInput value={code} onChange={setCode} disabled={busy} />
              </motion.div>
              <ErrorNote error={error} />
              <SubmitButton
                busy={busy}
                idle="Verify & create account"
                busyLabel="Creating account"
                delay={0.18}
              />
              <motion.div
                className="signup-actions-row"
                {...reveal(0.24, reduced)}
              >
                <motion.button
                  type="button"
                  className="tb auth-forgot"
                  onClick={resendCode}
                  disabled={busy}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                >
                  <RefreshIcon />
                  Resend code
                </motion.button>
                <span className="signup-actions-sep" aria-hidden="true">
                  ·
                </span>
                <motion.button
                  type="button"
                  className="tb auth-forgot"
                  onClick={backToDetails}
                  disabled={busy}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                >
                  <BackIcon />
                  Change email
                </motion.button>
              </motion.div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
