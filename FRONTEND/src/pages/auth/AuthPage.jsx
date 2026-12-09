import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { FallingLeaves } from "falling-leaves/react";
import wmsuCampus from "../../assets/wmsu-campus.jpg";
import { Logo } from "../../components/common/SharedUi.jsx";
import { BlurText } from "../../components/common/ReactBits.jsx";
import RubberSegment from "../../components/common/RubberSegment.jsx";
import LoginForm from "./LoginForm.jsx";
import RegisterForm from "./RegisterForm.jsx";
import InitialPasswordForm from "./InitialPasswordForm.jsx";

export function AuthScreen({ d, startView }) {
  // Pre-created accounts that must change their temporary password are
  // redirected to the sign-up page (register tab) on first login; App.jsx
  // passes startView="register" with a distinct key so a fresh mount picks
  // it up as the initial tab.
  const [view, setView] = useState(startView || "login");
  const studentColleges = d.eligibleColleges;

  return (
    <div className="auth">
      <section className="auth-art photo">
        <div className="auth-leaves" aria-hidden="true">
          <FallingLeaves
            count={40}
            shapes={["maple", "oak", "ginkgo"]}
            colors={["#9bb45a", "#d4a24a", "#b8874a", "#ead07a", "#8fb06a"]}
            size={[10, 24]}
            speed={[0.35, 0.95]}
            wind={[-0.25, 0.8]}
            sway={[0.5, 1.4]}
            rotationSpeed={[-1.1, 1.1]}
            opacity={0.75}
            zIndex={0}
          />
        </div>
        <div className="auth-art-top">
          <div className="brand">
            <Logo />
            <div>
              <b>Campus Serve</b>
              <small>Western Mindanao State University • Zamboanga City</small>
            </div>
          </div>
        </div>

        <div className="auth-art-copy">
          <p className="auth-kicker">WMSU Community Service Platform</p>
          <h1>
            Serve with purpose.
            <br />
            Grow with your community.
          </h1>
        </div>

        <figure className="campus-feature">
          <div className="campus-photo">
            <img src={wmsuCampus} alt="WMSU academic hall with columns, palm trees, and green lawn" />
            <FallingLeaves
              count={28}
              shapes={["maple", "oak", "ginkgo"]}
              colors={["#7a8f3a", "#c48a2a", "#8a5a2b", "#d8bf63", "#6f8f4d"]}
              size={[10, 22]}
              speed={[0.45, 1.1]}
              wind={[-0.2, 0.7]}
              sway={[0.5, 1.3]}
              rotationSpeed={[-1.2, 1.2]}
              opacity={0.85}
              zIndex={2}
            />
          </div>
          <figcaption>
            <span className="campus-feature-label">WMSU Campus Environment</span>
            <strong>A greener campus built for learning, service, and community.</strong>
            <small>Main Campus, Zamboanga City</small>
          </figcaption>
        </figure>

        <small className="auth-tagline">
          A Smart Research University by 2040
        </small>
      </section>

      <section className="auth-side">
        <div className="card auth-box">
          <div className="auth-box-head">
            <p className="auth-box-kicker">
              <motion.span
                className="auth-kicker-dot"
                aria-hidden="true"
                animate={{ scale: [1, 1.45, 1], opacity: [1, 0.55, 1] }}
                transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
              />
              <BlurText text="Welcome to Campus Serve" delay={35} />
            </p>
          </div>
          <RubberSegment
            className="auth-segment"
            aria-label="Authentication mode"
            items={[
              { value: "login", label: "Log in" },
              { value: "register", label: "Student sign-up" },
            ]}
            value={view}
            onChange={(value) => setView(value)}
            trackColor="#edf8f2"
            thumbColor="#1f8f4d"
            textColor="#567263"
            activeTextColor="#ffffff"
            size="lg"
            radius={12}
            inset={4}
            equalSlots
          />
          <div className="auth-form-stage">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={view}
                initial={{ opacity: 0, y: 14, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.985 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              >
                {view === "login" ? (
                  <LoginForm d={d} />
                ) : d.me?.mustChangePassword ? (
                  <InitialPasswordForm d={d} />
                ) : (
                  <RegisterForm d={d} studentColleges={studentColleges} />
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </section>
    </div>
  );
}
