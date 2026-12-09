import { useState } from "react";
import "./SuperStudentBoard.css";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Analytics02Icon,
  ArrowRight01Icon,
  BarChartIcon,
  Building02Icon,
  Clock01Icon,
  IdCardIcon,
  Mail01Icon,
  Medal01Icon,
  Search01Icon,
  Ticket01Icon,
  UsersIcon,
} from "@hugeicons/core-free-icons";
import BoardSelect from "../common/BoardSelect.jsx";
import ActivityTerrain from "../common/ActivityTerrain.jsx";
import { BlurText, CountUp } from "../common/ReactBits.jsx";
import {
  Badge,
  IMG,
  displayName,
  fullName,
  hoursOf,
  initials,
} from "../../shared/appCommon.jsx";

export default function SuperStudentBoard({
  students,
  enrollments,
  activities,
  organizations,
}) {
  const [query, setQuery] = useState("");
  const [college, setCollege] = useState("All");
  const [selected, setSelected] = useState(null);
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const accepted = enrollments.filter((e) => e.status === "Accepted");
  const activityStats = activities
    .map((activity) => ({
      activity,
      registered: accepted.filter((e) => e.actId === activity.id).length,
      attended: enrollments.filter(
        (e) => e.actId === activity.id && e.attended,
      ).length,
      verified: enrollments.filter(
        (e) => e.actId === activity.id && e.attended && e.verified,
      ).length,
    }))
    .sort((a, b) => b.registered - a.registered);
  const topRegistered = [...activityStats].sort(
    (a, b) => b.registered - a.registered || b.attended - a.attended,
  )[0];
  const topParticipated = [...activityStats].sort(
    (a, b) => b.attended - a.attended || b.verified - a.verified,
  )[0];
  const studentStats = students
    .map((student) => ({
      student,
      count: accepted.filter((e) => e.userId === student.id).length,
      hours: hoursOf(enrollments, student.id),
    }))
    .sort((a, b) => b.count - a.count || b.hours - a.hours);
  const topStudent = studentStats[0];

  const orgNames = organizations.map((org) => org.name);
  const extraColleges = Array.from(
    new Set(students.map((student) => student.college || "Unassigned")),
  )
    .filter((name) => !orgNames.includes(name))
    .sort((a, b) => a.localeCompare(b));
  const orderedColleges = [
    ...orgNames.filter((name) =>
      students.some((student) => student.college === name),
    ),
    ...extraColleges,
  ];

  const departments = orderedColleges
    .map((name) => {
      const inDepartment = students.filter(
        (student) => (student.college || "Unassigned") === name,
      );
      const ids = new Set(inDepartment.map((student) => student.id));
      const departmentEnrollments = accepted.filter((e) => ids.has(e.userId));
      return {
        name,
        students: inDepartment.length,
        registered: new Set(departmentEnrollments.map((e) => e.userId)).size,
        attended: enrollments.filter(
          (e) => ids.has(e.userId) && e.attended,
        ).length,
        hours: inDepartment.reduce(
          (sum, student) => sum + hoursOf(enrollments, student.id),
          0,
        ),
      };
    })
    .sort(
      (a, b) =>
        b.registered - a.registered || b.students - a.students,
    );

  /* ---- Analytics series (all derived from real records) ---- */
  const activityDateById = new Map(
    activities.map((activity) => [
      String(activity.id),
      String(activity.date || "").slice(0, 10),
    ]),
  );
  const [todayKey] = useState(() => new Date().toISOString().slice(0, 10));
  const dayISO = (date) => date.toISOString().slice(0, 10);
  const lastNDays = (n) => {
    const out = [];
    const base = new Date(`${todayKey}T00:00:00Z`);
    for (let i = n - 1; i >= 0; i--) {
      const day = new Date(base);
      day.setUTCDate(day.getUTCDate() - i);
      out.push(dayISO(day));
    }
    return out;
  };
  const shortDay = (iso) =>
    new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    });
  const acceptedByDay = new Map();
  const hoursByDay = new Map();
  for (const enrollment of accepted) {
    const key = activityDateById.get(String(enrollment.actId));
    if (!key) continue;
    acceptedByDay.set(key, (acceptedByDay.get(key) || 0) + 1);
    if (enrollment.attended && enrollment.verified)
      hoursByDay.set(
        key,
        (hoursByDay.get(key) || 0) + Number(enrollment.hours || 0),
      );
  }
  const sparkDays = lastNDays(30);
  const acceptedSpark = sparkDays.map((iso) => ({
    day: shortDay(iso),
    value: acceptedByDay.get(iso) || 0,
  }));
  const hoursSpark = sparkDays.map((iso) => ({
    day: shortDay(iso),
    value: hoursByDay.get(iso) || 0,
  }));
  const totalHours = enrollments
    .filter((e) => e.attended && e.verified)
    .reduce((sum, e) => sum + Number(e.hours || 0), 0);

  /* 3D terrain series for the most active student (daily accepted, 26 weeks). */
  const terrainDays = lastNDays(182);
  const spotlightMine = topStudent
    ? accepted.filter((e) => e.userId === topStudent.student.id)
    : [];
  const spotlightSeries = terrainDays.map(
    (iso) =>
      spotlightMine.filter(
        (e) => activityDateById.get(String(e.actId)) === iso,
      ).length,
  );
  const spotlightAttended = spotlightMine.filter((e) => e.attended).length;

  const topChart = activityStats
    .filter((row) => row.registered > 0 || row.attended > 0)
    .slice(0, 6)
    .map((row) => ({
      name:
        row.activity.title.length > 22
          ? `${row.activity.title.slice(0, 22)}…`
          : row.activity.title,
      Registered: row.registered,
      Attended: row.attended,
    }));

  const kpis = [
    {
      label: "Students",
      value: students.length,
      sub: `Across ${departments.length} colleges`,
      icon: UsersIcon,
      spark: null,
      accent: "#4a7fc9",
      sparkColor: "#4a7fc9",
    },
    {
      label: "Colleges",
      value: departments.length,
      sub: "With enrolled students",
      icon: Building02Icon,
      spark: null,
      accent: "#9a63b8",
      sparkColor: "#9a63b8",
    },
    {
      label: "Accepted registrations",
      value: accepted.length,
      sub: "All time",
      icon: Ticket01Icon,
      spark: acceptedSpark,
      accent: "#1f8f4d",
      sparkColor: "#1f8f4d",
    },
    {
      label: "Hours logged",
      value: totalHours,
      sub: "Verified hours",
      icon: Clock01Icon,
      spark: hoursSpark,
      accent: "#b07a1e",
      sparkColor: "#b07a1e",
    },
  ];

  const needle = query.trim().toLowerCase();
  const visibleStudents = students.filter((student) => {
    const matchesCollege =
      college === "All" || (student.college || "Unassigned") === college;
    const matchesQuery =
      !needle ||
      [displayName(student), student.idno, student.email, student.college].some(
        (field) => String(field || "").toLowerCase().includes(needle),
      );
    return matchesCollege && matchesQuery;
  });

  const totalPages = Math.max(1, Math.ceil(visibleStudents.length / pageSize));
  const safePage = Math.min(Math.max(page, 1), totalPages);
  const start = (safePage - 1) * pageSize;
  const end = start + pageSize;
  const pagedStudents = visibleStudents.slice(start, end);
  const pageRange = totalPages <= 10
    ? Array.from({ length: totalPages }, (_, i) => i + 1)
    : [
        1,
        "...",
        Math.max(1, safePage - 1),
        safePage,
        Math.min(totalPages, safePage + 1),
        "...",
        totalPages,
      ];

  const groups = orderedColleges
    .map((name) => ({
      name,
      students: pagedStudents.filter(
        (student) => (student.college || "Unassigned") === name,
      ),
    }))
    .filter((group) => group.students.length);
  let cardSerial = 0;

  return (
    <div className="super-students-board">
      <div className="sa-kpis">
        {kpis.map((kpi, i) => (
          <article
            className="sa-kpi sa-reveal"
            style={{ "--i": i, "--accent": kpi.accent }}
            key={kpi.label}
          >
            <span className="sa-kpi-icon" aria-hidden="true">
              <HugeiconsIcon icon={kpi.icon} size={20} strokeWidth={1.8} />
            </span>
            <div className="sa-kpi-body">
              <b>
                <CountUp value={kpi.value} />
              </b>
              <span>{kpi.label}</span>
              <small>{kpi.sub}</small>
            </div>
            {kpi.spark && (
              <div className="sa-spark" aria-hidden="true">
                <ResponsiveContainer width="100%" height={48}>
                  <AreaChart
                    data={kpi.spark}
                    margin={{ top: 4, right: 0, bottom: 0, left: 0 }}
                  >
                    <Area
                      type="monotone"
                      dataKey="value"
                      stroke={kpi.sparkColor}
                      strokeWidth={2}
                      fill={kpi.sparkColor}
                      fillOpacity={0.16}
                    />
                  </AreaChart>
                </ResponsiveContainer>
                <small>Last 30 days</small>
              </div>
            )}
          </article>
        ))}
      </div>

      {topStudent && (
        <section
          className="sa-spotlight sa-reveal"
          style={{ "--i": 1 }}
          aria-label="Most active student"
        >
          <div className="sa-spot-profile">
            <div className="sa-spot-title">
              <span className="sa-chart-icon" aria-hidden="true">
                <HugeiconsIcon icon={Medal01Icon} size={18} strokeWidth={1.8} />
              </span>
              <span className="eyebrow">MOST ACTIVE STUDENT</span>
            </div>
            <div className="sa-spot-person">
              <span className="sa-spot-avatar" aria-hidden="true">
                {topStudent.student.avatarData ? (
                  <img src={topStudent.student.avatarData} alt="" />
                ) : (
                  initials(topStudent.student)
                )}
              </span>
              <div>
                <h3>
                  <BlurText text={displayName(topStudent.student)} />
                </h3>
                <small>
                  {topStudent.student.college || "Unassigned"}
                  {topStudent.student.idno
                    ? ` · ID ${topStudent.student.idno}`
                    : ""}
                </small>
              </div>
            </div>
            <div className="sa-spot-stats">
              <div>
                <b>
                  <CountUp value={topStudent.count} />
                </b>
                <span>accepted</span>
              </div>
              <div>
                <b>
                  <CountUp value={spotlightAttended} />
                </b>
                <span>attended</span>
              </div>
              <div>
                <b>
                  <CountUp value={topStudent.hours} />
                </b>
                <span>hours</span>
              </div>
            </div>
            <button
              type="button"
              className="tb"
              onClick={() => setSelected(topStudent.student)}
            >
              View full profile
            </button>
            <small className="sa-spot-hint">
              Drag the terrain to rotate · scroll-free 3D view
            </small>
          </div>
          <ActivityTerrain
            title={`${displayName(topStudent.student)} · daily accepted`}
            data={spotlightSeries}
            endDate={todayKey}
          />
        </section>
      )}

      <div className="sa-charts">
        <article
          className="sa-chart-card sa-reveal"
          style={{ "--i": 2 }}
          aria-label="Top activities"
        >
          <div className="sa-chart-head">
            <span className="sa-chart-icon" aria-hidden="true">
              <HugeiconsIcon icon={BarChartIcon} size={18} strokeWidth={1.8} />
            </span>
            <div>
              <span className="eyebrow">TOP ACTIVITIES</span>
              <h3>Registered vs attended</h3>
            </div>
          </div>
          {topChart.length ? (
            <div className="sa-chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={topChart}
                  layout="vertical"
                  margin={{ top: 0, right: 12, bottom: 0, left: 0 }}
                  barGap={3}
                >
                  <CartesianGrid
                    horizontal={false}
                    strokeDasharray="3 6"
                    stroke="currentColor"
                    strokeOpacity={0.25}
                  />
                  <XAxis type="number" hide allowDecimals={false} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={120}
                    tick={{ fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: "currentColor", fillOpacity: 0.06 }}
                  />
                  <Bar
                    dataKey="Registered"
                    fill="#1f8f4d"
                    radius={[0, 6, 6, 0]}
                    barSize={12}
                  />
                  <Bar
                    dataKey="Attended"
                    fill="#c2d4ca"
                    radius={[0, 6, 6, 0]}
                    barSize={12}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="sa-chart-empty">No registrations yet.</p>
          )}
          {(topRegistered || topParticipated) && (
            <p className="sa-chart-foot">
              {topRegistered
                ? `Most registered: ${topRegistered.activity.title} (${topRegistered.registered})`
                : ""}
              {topRegistered && topParticipated ? " · " : ""}
              {topParticipated
                ? `Most attended: ${topParticipated.activity.title} (${topParticipated.attended})`
                : ""}
            </p>
          )}
        </article>

        <article
          className="sa-chart-card sa-reveal"
          style={{ "--i": 3 }}
          aria-label="Department leaderboard"
        >
          <div className="sa-chart-head">
            <span className="sa-chart-icon" aria-hidden="true">
              <HugeiconsIcon
                icon={Analytics02Icon}
                size={18}
                strokeWidth={1.8}
              />
            </span>
            <div>
              <span className="eyebrow">DEPARTMENT LEADERBOARD</span>
              <h3>Registrations by college</h3>
            </div>
          </div>
          <div className="sa-dept-list">
            {departments.length ? (
              departments.map((dept, i) => (
                <div
                  className="sa-dept-row"
                  style={{
                    "--i": i,
                    "--w": `${dept.students ? Math.min(100, (dept.registered / dept.students) * 100) : 0}%`,
                  }}
                  key={dept.name}
                >
                  <span className="sa-dept-rank" aria-hidden="true">
                    {i + 1}
                  </span>
                  <div className="sa-dept-info">
                    <div className="sa-dept-line">
                      <span>{dept.name}</span>
                      <b>
                        <CountUp value={dept.registered} />
                        <span className="sa-dept-total">/{dept.students}</span>
                      </b>
                    </div>
                    <div className="sa-dept-bar" aria-hidden="true">
                      <span />
                    </div>
                    <small>
                      {dept.attended} attended · {dept.hours} hours logged
                    </small>
                  </div>
                </div>
              ))
            ) : (
              <p className="sa-chart-empty">No students yet.</p>
            )}
          </div>
        </article>
      </div>

      <div className="sa-reg-toolbar sa-reveal" style={{ "--i": 4 }}>
        <div className="sa-reg-search">
          <HugeiconsIcon
            icon={Search01Icon}
            size={18}
            strokeWidth={1.8}
            aria-hidden="true"
          />
          <input
            aria-label="Search students"
            placeholder="Search name, ID, or email…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button
              type="button"
              className="sa-reg-clear"
              aria-label="Clear search"
              onClick={() => setQuery("")}
            >
              ×
            </button>
          )}
        </div>
        <BoardSelect
          label="College"
          value={college}
          onChange={setCollege}
          ariaLabel="Filter students by college"
          options={[
            { value: "All", label: "All colleges" },
            ...[...orgNames, ...extraColleges].map((name) => ({
              value: name,
              label: name,
            })),
          ]}
        />
      </div>
      <p className="sa-reg-countline">
        Showing <b>{visibleStudents.length}</b> of {students.length} students
        {college !== "All" ? ` · ${college}` : ""}
        {query ? ` · “${query.trim()}”` : ""}
      </p>
      <div className="sa-pagination">
        <button
          type="button"
          className="sa-page-btn sa-prev"
          onClick={() => setPage(Math.max(1, page - 1))}
          disabled={page === 1}
          aria-label="Previous page"
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} size={16} strokeWidth={2} aria-hidden="true" />
        </button>
        <span className="sa-page-info">{page} of {totalPages}</span>
        <button
          type="button"
          className="sa-page-btn sa-next"
          onClick={() => setPage(Math.min(totalPages, page + 1))}
          disabled={page === totalPages}
          aria-label="Next page"
        >
          <HugeiconsIcon icon={ArrowRight01Icon} size={16} strokeWidth={2} aria-hidden="true" />
        </button>
      </div>

      {groups.length ? (
        groups.map((group, gi) => (
          <section className="sa-reg-group" key={group.name}>
            <div
              className="sa-reg-group-head sa-reveal"
              style={{ "--i": gi }}
            >
              <span
                className="sa-reg-group-icon"
                aria-hidden="true"
              >
                <HugeiconsIcon
                  icon={Building02Icon}
                  size={18}
                  strokeWidth={1.8}
                />
              </span>
              <h3>{group.name}</h3>
              <span className="sa-reg-pill">
                {group.students.length}{" "}
                {group.students.length === 1 ? "student" : "students"}
              </span>
            </div>
            <div className="sa-reg-grid">
              {group.students.map((student) => {
                const mine = accepted.filter((e) => e.userId === student.id);
                const serial = cardSerial++;
                return (
                  <article
                    className="sa-reg-card sa-reveal"
                    style={{ "--i": serial }}
                    key={student.id}
                  >
                    <div className="sa-reg-top">
                      <button
                        type="button"
                        className="sa-reg-avatar"
                        onClick={() => setSelected(student)}
                        aria-label={`View ${displayName(student)}'s profile`}
                      >
                        {student.avatarData ? (
                          <img src={student.avatarData} alt="" />
                        ) : (
                          initials(student)
                        )}
                        <span
                          className={`sa-reg-dot ${student.status === "Active" ? "on" : ""}`}
                          aria-hidden="true"
                        />
                      </button>
                      <div className="sa-reg-id">
                        <button
                          type="button"
                          className="sa-reg-name"
                          onClick={() => setSelected(student)}
                        >
                          {displayName(student)}
                        </button>
                        <small>
                          <HugeiconsIcon
                            icon={Mail01Icon}
                            size={12}
                            strokeWidth={1.8}
                            aria-hidden="true"
                          />
                          {student.email || "No email"}
                        </small>
                      </div>
                      <span
                        className={`bd ${student.status === "Active" ? "ok" : "no"}`}
                      >
                        {student.status || "Inactive"}
                      </span>
                    </div>
                    <div className="sa-reg-meta">
                      <span>
                        <HugeiconsIcon
                          icon={IdCardIcon}
                          size={14}
                          strokeWidth={1.8}
                          aria-hidden="true"
                        />
                        {student.idno || "—"}
                      </span>
                      <span>
                        <HugeiconsIcon
                          icon={Building02Icon}
                          size={14}
                          strokeWidth={1.8}
                          aria-hidden="true"
                        />
                        {student.college || "Unassigned"}
                      </span>
                    </div>
                    <div className="sa-reg-stats">
                      <div>
                        <b>
                          <CountUp value={mine.length} />
                        </b>
                        <span>accepted</span>
                      </div>
                      <div>
                        <b>
                          <CountUp value={hoursOf(enrollments, student.id)} />
                        </b>
                        <span>hours</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="sa-reg-view"
                      onClick={() => setSelected(student)}
                    >
                      View profile
                      <HugeiconsIcon
                        icon={ArrowRight01Icon}
                        size={15}
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                    </button>
                  </article>
                );
              })}
            </div>
          </section>
        ))
      ) : (
        <div className="super-empty">No students found.</div>
      )}

      {selected && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(event) =>
            event.target === event.currentTarget && setSelected(null)
          }
        >
          <section
            className="card activity-modal student-modal super-profile-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="super-student-profile-title"
          >
            <div
              className="profile-cover"
              style={{
                backgroundImage: `url(${selected.coverData || IMG.campus})`,
              }}
            />
            <div className="super-profile-body">
              <div className="super-profile-head">
                {selected.avatarData ? (
                  <img
                    className="av lg"
                    src={selected.avatarData}
                    alt={`${fullName(selected)}'s profile picture`}
                  />
                ) : (
                  <span className="av lg">{initials(selected)}</span>
                )}
                <div>
                  <span className="eyebrow">STUDENT PROFILE</span>
                  <h2 id="super-student-profile-title">
                    {displayName(selected)}
                  </h2>
                  <Badge s={selected.status === "Active" ? "Open" : "Rejected"} />
                </div>
              </div>
              <dl className="profile-details">
                <div>
                  <dt>Full name</dt>
                  <dd>{fullName(selected)}</dd>
                </div>
                <div>
                  <dt>Nickname</dt>
                  <dd>{selected.nickname || "—"}</dd>
                </div>
                <div>
                  <dt>ID number</dt>
                  <dd>{selected.idno || "—"}</dd>
                </div>
                <div>
                  <dt>Email</dt>
                  <dd>{selected.email || "—"}</dd>
                </div>
                <div>
                  <dt>College</dt>
                  <dd>{selected.college || "Unassigned"}</dd>
                </div>
                <div>
                  <dt>Accepted activities</dt>
                  <dd>
                    {accepted.filter((e) => e.userId === selected.id).length}
                  </dd>
                </div>
                <div>
                  <dt>Hours logged</dt>
                  <dd>{hoursOf(enrollments, selected.id)}</dd>
                </div>
              </dl>
              <div className="row" style={{ gap: 8, justifyContent: "flex-end" }}>
                <button
                  type="button"
                  className="tb"
                  onClick={() => setSelected(null)}
                >
                  Close
                </button>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
