import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { EASE, reveal } from "./authMotion.js";

/* Shared animated controls for the auth screens. These wrap Motion for
   React primitives so the login and sign-up panels stay visually
   consistent while keeping their existing form logic untouched. */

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

export function PasswordField({
  label,
  name,
  delay = 0,
  wide = true,
  children,
  ...inputProps
}) {
  const [visible, setVisible] = useState(false);
  const reduced = useReducedMotion();
  return (
    <motion.label className={wide ? "w" : ""} {...reveal(delay, reduced)}>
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
      {children}
    </motion.label>
  );
}

export function ErrorNote({ error }) {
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

export function SubmitButton({
  busy,
  idle,
  busyLabel,
  delay = 0.3,
  wrapperStyle,
}) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className="auth-submit-wrap"
      style={{ gridColumn: "1 / -1", ...wrapperStyle }}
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

export function AuthLink({
  children,
  onClick,
  delay = 0.34,
  arrow = "right",
  inline = false,
}) {
  const reduced = useReducedMotion();
  const shift = arrow === "left" ? -3 : 3;
  return (
    <motion.div
      className={`auth-alt-row${inline ? " auth-alt-row--inline" : ""}`}
      {...reveal(delay, reduced)}
    >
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
