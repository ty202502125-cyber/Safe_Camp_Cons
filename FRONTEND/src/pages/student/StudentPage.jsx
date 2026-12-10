import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import StudentHomePage from "./HomePage.jsx";
import MandatoryActivityCard from "../../components/student/MandatoryActivityCard.jsx";
import StudentEnrollmentsBoard from "../../components/student/StudentEnrollmentsBoard.jsx";
import StudentHoursBoard from "../../components/student/StudentHoursBoard.jsx";
import CertificateFolders from "../../components/student/CertificateFolders.jsx";
import BoardSelect from "../../components/common/BoardSelect.jsx";
import DatePicker from "../../components/common/DatePicker.jsx";
import StudentActivityCard from "../../components/student/StudentActivityCard.jsx";
import { CountUp } from "../../components/common/ReactBits.jsx";
import { StudentMobileNav } from "../../components/student/StudentMobileNav.jsx";
import {
  CATEGORIES,
  nid,
  fullName,
  initials,
  fmtDate,
  fmtTime,
  hasActivityEnded,
  isRegistrationOpen,
  registrationLabel,
  registrationState,
  activityStatus,
  Logo,
  ActivityDetails,
  Panel,
  Empty,
  pdfFromCanvas,
  drawCertificate,
  saveBlob,
  Profile,
} from "../../shared/appCommon.jsx";

export function StudentPage({ d, start }) {
  const { acts, enr, setEnr, flash, me, users, organizations } = d;
  const [page, setPage] = useState(start || "Home");
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("All");
  const [st, setSt] = useState("All");
  const [logId, setLogId] = useState(null);
  const [log, setLog] = useState({ date: "", hours: "" });
  const [clockNow, setClockNow] = useState(() => new Date());
  const [certKey, setCertKey] = useState(undefined);
  const [selectedActivity, setSelectedActivity] = useState(null);
  const [shownByCat, setShownByCat] = useState({});
  const [activityPageSize, setActivityPageSize] = useState(9);
  const reduceMotion = useReducedMotion();
  useEffect(() => {
    const timer = window.setInterval(() => setClockNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    const media = window.matchMedia("(max-width: 640px)");
    const syncActivityPageSize = () =>
      setActivityPageSize(media.matches ? 4 : 9);
    syncActivityPageSize();
    media.addEventListener?.("change", syncActivityPageSize);
    return () => media.removeEventListener?.("change", syncActivityPageSize);
  }, []);
  const act = (id) => acts.find((a) => a.id === id);
  const studentCollegeActive = organizations.some(
    (org) =>
      org.name === me.college &&
      org.type === "College" &&
      org.status === "Active",
  );
  const canAccessActivity = (activity) => {
    const owner = users.find((user) => user.id === activity.by);
    return (
      studentCollegeActive &&
      (owner?.college === me.college ||
        !activity.colleges?.length ||
        activity.colleges.includes(me.college))
    );
  };
  const mine = enr.filter((e) => e.userId === me.id && act(e.actId));
  const visible = acts.filter(
    (a) =>
      ["Open", "Ongoing"].includes(activityStatus(a, clockNow)) &&
      !hasActivityEnded(a, clockNow) &&
      canAccessActivity(a),
  );
  const mandatoryVisible = visible.filter((a) => a.mandatory);
  const requirementStatus = (activity) => {
    const enrollment = mine.find((e) => e.actId === activity.id);
    if (!enrollment) return "Not enrolled";
    if (enrollment.status === "Pending") return "Pending approval";
    if (enrollment.status === "Declined") return "Request declined";
    if (!enrollment.attended) return "Not attended yet";
    return enrollment.verified ? "Completed" : "Awaiting verification";
  };
  const logged = mine.filter((e) => e.attended);
  const total = logged.reduce((s, e) => s + Number(e.hours || 0), 0);
  const done = (e) => {
    const a = act(e.actId);
    return (
      e.status === "Accepted" &&
      e.attended &&
      e.verified &&
      activityStatus(a, clockNow) === "Completed" &&
      e.hours >= a.hours
    );
  };
  const released = mine.filter(done);
  const doneHours = released.reduce((s, e) => s + Number(e.hours), 0);
  const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
  const certs = [
    ...released.map((e) => {
      const a = act(e.actId);
      return {
        key: "e" + e.id,
        label: a.title,
        category: a.category || "Uncategorized",
        hours: e.hours,
        heading: "Certificate of Completion",
        body: `has successfully completed the volunteer activity “${a.title}”, rendering ${plural(e.hours, "hour")} of service on ${fmtDate(e.logDate || a.date)}.`,
      };
    }),
    ...(released.length
      ? [
          {
            key: "all",
            label: `Accumulated hours (${doneHours} h)`,
            category: "All Activities",
            hours: doneHours,
            heading: "Certificate of Volunteer Service",
            body: `has rendered ${plural(doneHours, "hour")} of volunteer and community service across ${plural(released.length, "completed activity").replace("activitys", "activities")}.`,
          },
        ]
      : []),
  ];
  const cert =
    certs.find((c) => c.key === certKey) ||
    (certKey === undefined ? certs[0] : null);
  const list = visible.filter(
    (a) =>
      (cat === "All" || a.category === cat) &&
      (st === "All" || activityStatus(a, clockNow) === st) &&
      [a.title, a.desc, a.location].some((f) =>
        f.toLowerCase().includes(q.trim().toLowerCase()),
      ),
  );

  const categoryTones = {
    "Community Service": "#c2701d",
    Environment: "#1f8f4d",
    Education: "#3b82c4",
    "Health and Wellness": "#d7193f",
  };
  const certGroups = [...new Set(certs.map((c) => c.category))].map(
    (category) => ({
      category,
      tone: categoryTones[category] || "#8b1a1a",
      items: certs.filter((c) => c.category === category),
    }),
  );
  const orderedServiceCats = [
    ...CATEGORIES.filter((name) => list.some((a) => a.category === name)),
    ...Array.from(
      new Set(list.map((a) => a.category || "Uncategorized")),
    ).filter((name) => !CATEGORIES.includes(name)),
  ];

  function enroll(a) {
    if (!canAccessActivity(a))
      return flash("This activity is not open to your college.", true);
    if (hasActivityEnded(a))
      return flash(
        "This activity has ended and is no longer open for enrollment.",
        true,
      );
    if (!isRegistrationOpen(a, clockNow))
      return flash(
        `Pre-registration is required. ${registrationState(a, clockNow).label}. Window: ${registrationLabel(a)}.`,
        true,
      );
    if (mine.some((e) => e.actId === a.id))
      return flash(
        "You already have an enrollment request for this activity.",
        true,
      );
    setEnr([
      ...enr,
      {
        id: nid(enr),
        actId: a.id,
        userId: me.id,
        status: "Pending",
        attended: false,
        hours: 0,
      },
    ]);
    flash("Request sent! The office will review your enrollment.");
  }
  function cancel(e) {
    setEnr(enr.filter((x) => x.id !== e.id));
    flash("Enrollment request cancelled.");
  }
  function openLog(e) {
    const a = act(e.actId);
    if (e.status !== "Accepted")
      return flash(
        "Your enrollment must be approved before you can submit hours.",
        true,
      );
    if (!hasActivityEnded(a))
      return flash(
        `Attendance can be submitted after the activity ends at ${fmtTime(a.endTime)} on ${fmtDate(a.date)}.`,
        true,
      );
    setLogId(e.id);
    setLog({ date: a.date, hours: e.attended ? e.hours : a.hours });
  }
  function submitLog(ev) {
    ev.preventDefault();
    const e = enr.find((x) => x.id === logId),
      a = act(e.actId),
      h = Number(log.hours);
    if (e.status !== "Accepted")
      return flash(
        "Your enrollment must be approved before you can submit hours.",
        true,
      );
    if (!hasActivityEnded(a))
      return flash(
        "You can submit attendance after the activity's scheduled end time.",
        true,
      );
    if (log.date !== a.date)
      return flash("Attendance must be recorded for the activity date.", true);
    if (!log.date || !(h > 0))
      return flash(
        "Enter the date you attended and the hours you worked.",
        true,
      );
    if (h > a.hours)
      return flash(
        `Hours can’t exceed the activity’s ${a.hours} service hour(s).`,
        true,
      );
    setEnr(
      enr.map((x) =>
        x.id === e.id
          ? {
              ...x,
              attended: true,
              hours: h,
              logDate: log.date,
              submittedAt: x.submittedAt || new Date().toISOString(),
              updatedAt: new Date().toISOString(),
              verified: false,
              verifiedAt: null,
              verifiedBy: null,
            }
          : x,
      ),
    );
    setLogId(null);
    flash(
      "Attendance and hours submitted. Your coordinator must verify them before a certificate can be released.",
    );
  }
  async function pdf() {
    const c = await drawCertificate(
      fullName(me),
      me.college,
      cert.heading,
      cert.body,
    );
    saveBlob(
      pdfFromCanvas(c),
      `WMSU-${cert.key}-${me.last}-${me.first}.pdf`.replace(/[^\w.-]+/g, "_"),
    );
    flash("Certificate PDF downloaded.");
  }

  const logE = logId && enr.find((x) => x.id === logId);
  const logA = logE && act(logE.actId);

  return (
    <div className="stu">
      <nav className="snav noprint" aria-label="Main navigation">
        <button
          type="button"
          className="brand brand-link"
          aria-label="Go to home"
          onClick={() => setPage("Home")}
        >
          <Logo />
          <span>
            <b>Campus Serve</b>
            <small>Student Portal</small>
          </span>
        </button>
        <div className="tabsbar">
          {[
            "Home",
            "Activities",
            "Mandatory",
            "My Enrollments",
            "Hours & Certificate",
            "My Profile",
          ].map((label, index) => (
            <button
              key={label}
              type="button"
              className={`ni ${page === label ? "on" : ""}`}
              style={{ "--nav-i": index }}
              aria-current={page === label ? "page" : undefined}
              onClick={(e) => {
                setPage(label);
                e.currentTarget.scrollIntoView({
                  inline: "center",
                  block: "nearest",
                  behavior: window.matchMedia("(prefers-reduced-motion: reduce)")
                    .matches
                    ? "auto"
                    : "smooth",
                });
              }}
            >
              <span className="ni-label">{label}</span>
            </button>
          ))}
        </div>
        <button
          type="button"
          className="av avbtn"
          title="My profile"
          onClick={() => setPage("My Profile")}
        >
          {me.avatarData ? (
            <img src={me.avatarData} alt="" className="av-photo" />
          ) : (
            initials(me)
          )}
        </button>
        <button type="button" className="btn out sm" onClick={d.logout}>
          Log out
        </button>
      </nav>
      <StudentMobileNav page={page} setPage={setPage} logout={d.logout} />
      <main className="stu-main">
        <div className="page-enter" key={page}>
        {page === "Home" && (
          <StudentHomePage
            me={me}
            totalHours={total}
            activitiesJoined={
              mine.filter((enrollment) => enrollment.status === "Accepted")
                .length
            }
            pendingRequests={
              mine.filter((enrollment) => enrollment.status === "Pending")
                .length
            }
            certificateCount={released.length}
            visibleActivities={visible}
            mine={mine}
            enrollments={enr}
            clockNow={clockNow}
            onNavigate={setPage}
            onSelectActivity={setSelectedActivity}
            onEnroll={enroll}
            onCancel={cancel}
          />
        )}
        {page === "Activities" && (
          <Panel
            eyebrow="VOLUNTEER OPPORTUNITIES"
            title="Browse activities"
            sub="Search and filter, then enroll in the services you want to join."
          >
            <div className="reg-toolbar act-toolbar">
              <div className="reg-search">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" />
                </svg>
                <input
                  aria-label="Search activities"
                  placeholder="Search by title, description or location…"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                />
                {q && (
                  <button
                    type="button"
                    className="reg-search-clear"
                    aria-label="Clear search"
                    onClick={() => setQ("")}
                  >
                    ×
                  </button>
                )}
              </div>
              <BoardSelect
                label="Category"
                value={cat}
                onChange={setCat}
                options={["All", ...CATEGORIES].map((c) => ({
                  value: c,
                  label: c === "All" ? "All categories" : c,
                }))}
                ariaLabel="Category"
              />
              <BoardSelect
                label="Status"
                value={st}
                onChange={setSt}
                options={["All", "Open", "Ongoing", "Completed"].map((c) => ({
                  value: c,
                  label: c === "All" ? "All statuses" : c,
                }))}
                ariaLabel="Status"
              />
            </div>
            <div className="stu-activity-summary" aria-live="polite">
              <span>
                <b>{list.length}</b> activities found
              </span>
              <span>Showing {Math.min(list.length, activityPageSize)} per category</span>
            </div>
            <div className="reg-folder-board">
              {orderedServiceCats.map((category) => {
                const items = list.filter(
                  (a) => (a.category || "Uncategorized") === category,
                );
                const shown = Math.min(
                  shownByCat[category] ?? activityPageSize,
                  items.length,
                );
                const remaining = items.length - shown;
                return (
                  <section
                    className="reg-folder-row"
                    style={{
                      "--cat": categoryTones[category] || "#64748b",
                    }}
                    key={category}
                  >
                    <div className="reg-folder-row-head">
                      <span className="reg-folder-col-dot" aria-hidden="true" />
                      <h3>{category}</h3>
                      <span className="sa-reg-pill">
                        <CountUp value={items.length} duration={500} />{" "}
                        {items.length === 1 ? "service" : "services"}
                      </span>
                    </div>
                    <div className="reg-folder-divider" aria-hidden="true" />
                    <motion.div className="acts" layout>
                      <AnimatePresence mode="popLayout">
                        {items.slice(0, shown).map((a, index) => (
                          <motion.div
                            key={a.id}
                            layout
                            className="acts-item"
                            initial={
                              reduceMotion
                                ? false
                                : { opacity: 0, y: 18, scale: 0.97 }
                            }
                            whileInView={{ opacity: 1, y: 0, scale: 1 }}
                            viewport={{ once: true, amount: 0.15 }}
                            exit={
                              reduceMotion
                                ? undefined
                                : {
                                    opacity: 0,
                                    scale: 0.96,
                                    transition: { duration: 0.15 },
                                  }
                            }
                            transition={
                              reduceMotion
                                ? { duration: 0 }
                                : {
                                    type: "spring",
                                    stiffness: 320,
                                    damping: 30,
                                    delay: Math.min(index, 6) * 0.04,
                                  }
                            }
                          >
                            <StudentActivityCard
                              activity={a}
                              mine={mine}
                              enrollments={enr}
                              clockNow={clockNow}
                              onSelect={setSelectedActivity}
                              onEnroll={enroll}
                              onCancel={cancel}
                            />
                          </motion.div>
                        ))}
                      </AnimatePresence>
                    </motion.div>
                    {remaining > 0 && (
                      <motion.button
                        type="button"
                        layout
                        className="acts-more"
                        initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        whileHover={reduceMotion ? undefined : { y: -1 }}
                        whileTap={reduceMotion ? undefined : { scale: 0.98 }}
                        onClick={() =>
                          setShownByCat((prev) => ({
                            ...prev,
                            [category]: shown + activityPageSize,
                          }))
                        }
                      >
                        Show {Math.min(remaining, activityPageSize)} more
                        <span>{remaining} remaining</span>
                      </motion.button>
                    )}
                  </section>
                );
              })}
            </div>
            {list.length === 0 && (
              <p className="note">No activities match your filters.</p>
            )}
          </Panel>
        )}
        {page === "Mandatory" && (
          <Panel
            eyebrow="REQUIRED PARTICIPATION"
            title="Mandatory activities"
            sub="These activities are required for students in your college. Enroll, attend, and log your hours to complete them."
          >
            {mandatoryVisible.length ? (
              <div className="mandatory-grid">
                {mandatoryVisible.map((a) => (
                  <MandatoryActivityCard
                    key={a.id}
                    activity={a}
                    mine={mine}
                    enrollments={enr}
                    clockNow={clockNow}
                    status={requirementStatus(a)}
                    onSelect={setSelectedActivity}
                    onEnroll={enroll}
                    onCancel={cancel}
                    onLog={(e) => {
                      setPage("My Enrollments");
                      openLog(e);
                    }}
                  />
                ))}
              </div>
            ) : (
              <Empty
                cols={4}
                text="No mandatory activities are open to you right now."
              />
            )}
          </Panel>
        )}
        {page === "My Enrollments" && (
          <Panel
            eyebrow="MY SERVICES"
            title="My enrollments"
            sub="After your request is approved and the activity ends, enter the accumulated hours you worked. The coordinator reviews your attendance before a certificate can be released."
          >
            {logE && (
              <form className="form" onSubmit={submitLog}>
                <label className="w">
                  Logging attendance for
                  <input value={logA.title} disabled />
                </label>
                <label>
                  Date attended
                  <DatePicker value={log.date} disabled ariaLabel="Date attended" />
                </label>
                <label>
                  Accumulated hours worked (max {logA.hours})
                  <input
                    type="number"
                    min="0.5"
                    max={logA.hours}
                    step="0.5"
                    value={log.hours}
                    onChange={(e) => setLog({ ...log, hours: e.target.value })}
                  />
                </label>
                <p className="attendance-help w">
                  Submit your total hours after the scheduled end time. Your
                  activity coordinator must verify the entry.
                </p>
                <button className="btn sm" type="submit">
                  Save attendance
                </button>
                <button
                  className="btn out sm"
                  type="button"
                  onClick={() => setLogId(null)}
                >
                  Cancel
                </button>
              </form>
            )}
            <StudentEnrollmentsBoard
              enrollments={mine}
              activities={acts}
              clockNow={clockNow}
              done={done}
              onSelect={setSelectedActivity}
              onCancel={cancel}
              onLog={openLog}
              onCertificate={(e) => {
                setCertKey("e" + e.id);
                setPage("Hours & Certificate");
              }}
            />
          </Panel>
        )}
        {page === "Hours & Certificate" && (
          <Panel
            eyebrow="COMPLETION RECORDS"
            title="Hours report & certificates"
            sub={`Total logged: ${plural(total, "hour")} across ${plural(logged.length, "activity").replace("activitys", "activities")}. Certificates use the name and college saved in your profile.`}
          >
            <div className="noprint stu-hours-board">
              <StudentHoursBoard
                logs={logged}
                activities={acts}
                done={done}
                onSelect={setSelectedActivity}
                onCertificate={(e) => setCertKey("e" + e.id)}
              />
            </div>
            {certs.length ? (
              <>
                <div className="noprint">
                  <CertificateFolders
                    groups={certGroups}
                    activeKey={cert?.key}
                    onSelect={setCertKey}
                  />
                </div>
                {cert ? (
                  <>
                    <div className="cert-bar noprint">
                      <div className="cert-actions">
                        <button
                          type="button"
                          className="btn sm"
                          onClick={() => window.print()}
                        >
                          Print
                        </button>
                        <button
                          type="button"
                          className="btn out sm"
                          onClick={pdf}
                        >
                          Download PDF
                        </button>
                      </div>
                    </div>
                    <div className="cert" id="certificate">
                      <div className="wm">WMSU</div>
                      <Logo big />
                      <span className="eb">
                        WESTERN MINDANAO STATE UNIVERSITY
                      </span>
                      <h2>{cert.heading}</h2>
                      <p>Presented to</p>
                      <div className="nm">{fullName(me)}</div>
                      <p>
                        {me.college}
                        <br />
                        {cert.body}
                      </p>
                      <p>
                        Issued on{" "}
                        {new Date().toLocaleDateString("en-PH", {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        })}
                      </p>
                      <div className="line">Authorized Signature</div>
                    </div>
                    <p className="note noprint">
                      Use Print and choose “Save as PDF”, or download the PDF
                      directly.
                    </p>
                  </>
                ) : (
                  <p className="note noprint" style={{ marginTop: 18 }}>
                    Open a folder and pick a certificate to preview, print or
                    download it.
                  </p>
                )}
              </>
            ) : (
              <p className="note" style={{ marginTop: 18 }}>
                Certificates are released only after an approved participant
                records the full scheduled hours, the coordinator verifies
                attendance, and the activity is marked completed.
              </p>
            )}
          </Panel>
        )}
        {page === "My Profile" && (
          <div className="student-profile">
            <Profile d={d} />
          </div>
        )}
        </div>
        {selectedActivity && (
          <ActivityDetails
            activity={selectedActivity}
            status={activityStatus(selectedActivity, clockNow)}
            clockNow={clockNow}
            users={d.users}
            enrollments={enr}
            organizations={d.organizations}
            showParticipants={false}
            close={() => setSelectedActivity(null)}
          />
        )}
      </main>
    </div>
  );
}

export default StudentPage;
