import { useState } from "react";
import wmsuCampus from "../../assets/wmsu-campus.jpg";
import { Logo, ThemeToggle } from "../../components/common/SharedUi.jsx";
import LoginForm from "./LoginForm.jsx";
import RegisterForm from "./RegisterForm.jsx";

export function AuthScreen({ d }) {
  const [view, setView] = useState("login");
  const studentColleges = d.eligibleColleges;

  return (
    <div className="auth">
      <section className="auth-art photo">
        <div className="auth-art-top">
          <div className="brand">
            <Logo />
            <div>
              <b>Campus Serve</b>
              <small>Western Mindanao State University • Zamboanga City</small>
            </div>
          </div>
          <ThemeToggle theme={d.theme} setTheme={d.setTheme} />
        </div>

        <div className="auth-art-copy">
          <p className="auth-kicker">WMSU Community Service Platform</p>
          <h1>
            Serve with purpose.
            <br />
            Grow with your community.
          </h1>
          <p>
            Campus Serve connects WMSU students with meaningful campus and
            community service. Discover opportunities, track verified hours, and
            build a record of impact in a greener, more connected campus.
          </p>
          <div className="landing-points">
            <span>Discover approved opportunities</span>
            <span>Track service hours and attendance</span>
            <span>Earn certificates after verified completion</span>
          </div>
        </div>

        <figure className="campus-feature">
          <img src={wmsuCampus} alt="WMSU academic hall with columns, palm trees, and green lawn" />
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
            <p className="auth-box-kicker">Welcome to Campus Serve</p>
          </div>
          <div className="tabs">
            <button
              type="button"
              className={view === "login" ? "on" : ""}
              onClick={() => setView("login")}
            >
              Log in
            </button>
            <button
              type="button"
              className={view === "register" ? "on" : ""}
              onClick={() => setView("register")}
            >
              Student sign-up
            </button>
          </div>
          {view === "login" ? (
            <LoginForm d={d} />
          ) : (
            <RegisterForm d={d} studentColleges={studentColleges} />
          )}
        </div>
      </section>
    </div>
  );
}
