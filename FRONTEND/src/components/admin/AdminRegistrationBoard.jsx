import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  CATEGORIES,
  Empty,
  IMG,
  PHOTO,
  accepted,
  displayName,
  fmtDate,
} from "../../shared/appCommon.jsx";
import BoardSelect from "../common/BoardSelect.jsx";

const FILTERS = ["All", "Pending", "Accepted", "Declined"];

const STATUS_META = {
  Pending: { dot: "#d7193f", label: "Pending review" },
  Accepted: { dot: "#1f9d55", label: "Accepted" },
  Declined: { dot: "#8494a7", label: "Declined" },
};

const STATUS_RANK = { Pending: 0, Accepted: 1, Declined: 2 };

const EASE = [0.22, 1, 0.36, 1];
const ROSTER_PREVIEW = 6;

const CATEGORY_TONES = {
  "Community Service": { back: "#7a4a12", front: "#c2701d" },
  Environment: { back: "#14532d", front: "#1f8f4d" },
  Education: { back: "#1e4f8f", front: "#3b82c4" },
  "Health and Wellness": { back: "#8f1f2e", front: "#d7193f" },
};

function studentInitials(student) {
  if (!student) return "?";
  const value =
    `${student.first?.[0] || ""}${student.last?.[0] || ""}`.toUpperCase();
  return value || "?";
}

function StudentRosterRow({
  enrollment,
  student,
  index,
  reduce,
  onSelectStudent,
}) {
  const status = STATUS_META[enrollment.status];
  const label = student ? displayName(student) : "Unknown student";
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: reduce ? 0 : 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{
        opacity: 0,
        y: reduce ? 0 : 8,
        scale: reduce ? 1 : 0.97,
        transition: { duration: 0.18, ease: EASE },
      }}
      transition={{
        duration: 0.3,
        ease: EASE,
        delay: reduce ? 0 : Math.min(index, ROSTER_PREVIEW) * 0.045,
      }}
    >
      <button
        type="button"
        className={`reg-roster-row${
          enrollment.status === "Declined" ? " is-muted" : ""
        }`}
        style={{ "--dot": status?.dot || "#8494a7" }}
        onClick={() => {
          if (student) onSelectStudent({ student, enrollment });
        }}
        aria-label={`${label}, ${status?.label || enrollment.status}`}
      >
        <span className="reg-roster-avatar" aria-hidden="true">
          {studentInitials(student)}
          <i
            className={`reg-roster-dot${
              enrollment.status === "Pending" ? " is-pulse" : ""
            }`}
          />
        </span>
        <span className="reg-roster-text">
          <strong>{label}</strong>
          <small>{student?.idno || status?.label || enrollment.status}</small>
        </span>
        <span className="reg-roster-status">{enrollment.status}</span>
        <span className="reg-roster-arrow" aria-hidden="true">
          →
        </span>
      </button>
    </motion.li>
  );
}

function renderRosterRows(rows, stu, reduce, onSelectStudent) {
  return rows.map((enrollment, index) => (
    <StudentRosterRow
      key={enrollment.id}
      enrollment={enrollment}
      student={stu(enrollment.userId)}
      index={index}
      reduce={reduce}
      onSelectStudent={onSelectStudent}
    />
  ));
}

function ActivityRosterCard({
  activity,
  rows,
  position,
  stu,
  onSelectStudent,
  onSelectActivity,
}) {
  const [expanded, setExpanded] = useState(false);
  const reduce = useReducedMotion();
  const pending = rows.filter((row) => row.status === "Pending").length;
  const ranked = [...rows].sort(
    (a, b) => (STATUS_RANK[a.status] ?? 9) - (STATUS_RANK[b.status] ?? 9),
  );
  const previewRows = ranked.slice(0, ROSTER_PREVIEW);
  const extraRows = ranked.slice(ROSTER_PREVIEW);
  const cover =
    activity.images?.[0] ||
    activity.image ||
    PHOTO[activity.category] ||
    IMG.campus;
  const meta = [
    activity.date ? fmtDate(activity.date) : null,
    activity.slots != null ? `${activity.slots} slots` : null,
    `${rows.length} joined`,
  ].filter(Boolean);

  return (
    <motion.article
      layout
      className="reg-activity-card"
      style={{ "--cat": CATEGORY_TONES[activity.category]?.front || "#64748b" }}
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={
        reduce
          ? { opacity: 0, transition: { duration: 0.15 } }
          : {
              opacity: 0,
              y: 12,
              scale: 0.97,
              transition: { duration: 0.2, ease: EASE },
            }
      }
      transition={{
        duration: 0.38,
        ease: EASE,
        delay: reduce ? 0 : Math.min(position, 6) * 0.06,
      }}
      whileHover={reduce ? undefined : { y: -3 }}
    >
      <div className="reg-activity-card__media">
        <img src={cover} alt="" loading="lazy" />
        <span className="reg-activity-card__index" aria-hidden="true">
          {String(position + 1).padStart(2, "0")}
        </span>
      </div>
      <div className="reg-activity-card__body">
        <div className="reg-activity-card__title-row">
          <h4>{activity.title}</h4>
          <button
            type="button"
            className="tb reg-activity-card__details"
            onClick={() => onSelectActivity(activity)}
          >
            View details →
          </button>
        </div>
        <p className="reg-activity-card__meta">{meta.join(" · ")}</p>
        {activity.desc && (
          <p className="reg-activity-card__desc">{activity.desc}</p>
        )}
        <div className="reg-activity-card__roster">
          <div className="reg-activity-card__roster-head">
            <span>Registered students</span>
            {pending > 0 && (
              <span className="reg-pending-chip">
                <i aria-hidden="true" />
                {pending} pending
              </span>
            )}
          </div>
          <ul className="reg-roster">
            <AnimatePresence initial={false}>
              {renderRosterRows(previewRows, stu, reduce, onSelectStudent)}
            </AnimatePresence>
          </ul>
          <AnimatePresence initial={false}>
            {expanded && extraRows.length > 0 && (
              <motion.div
                key="extra-students"
                className="reg-roster-more"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: reduce ? 0.15 : 0.35, ease: EASE }}
              >
                <ul className="reg-roster">
                  {renderRosterRows(
                    extraRows,
                    stu,
                    reduce,
                    onSelectStudent,
                  )}
                </ul>
              </motion.div>
            )}
          </AnimatePresence>
          {extraRows.length > 0 && (
            <button
              type="button"
              className="reg-roster-toggle"
              onClick={() => setExpanded((value) => !value)}
              aria-expanded={expanded}
            >
              {expanded
                ? "Show fewer students"
                : `Show ${extraRows.length} more student${
                    extraRows.length === 1 ? "" : "s"
                  }`}
              <span
                className={`reg-roster-toggle-chevron${
                  expanded ? " is-open" : ""
                }`}
                aria-hidden="true"
              >
                ⌄
              </span>
            </button>
          )}
        </div>
      </div>
    </motion.article>
  );
}

function CategoryRoster({
  category,
  groups,
  stu,
  onSelectStudent,
  onSelectActivity,
}) {
  const reduce = useReducedMotion();
  const pendingTotal = groups.reduce(
    (sum, group) =>
      sum + group.rows.filter((row) => row.status === "Pending").length,
    0,
  );
  return (
    <motion.section
      layout
      className="reg-category"
      style={{ "--cat": CATEGORY_TONES[category]?.front || "#64748b" }}
      aria-label={`${category} activities`}
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{
        opacity: 0,
        y: reduce ? 0 : 10,
        transition: { duration: 0.2, ease: EASE },
      }}
      transition={{ duration: 0.35, ease: EASE }}
    >
      <div className="reg-category-head">
        <span className="reg-category-dot" aria-hidden="true" />
        <h3>{category}</h3>
        <span className="sa-reg-pill">
          {groups.length} {groups.length === 1 ? "activity" : "activities"}
        </span>
        {pendingTotal > 0 && (
          <span className="reg-pending-chip">
            <i aria-hidden="true" />
            {pendingTotal} pending
          </span>
        )}
      </div>
      <div className="reg-category-divider" aria-hidden="true" />
      <motion.div layout className="reg-activity-grid">
        <AnimatePresence initial={false}>
          {groups.map(({ activity, rows }, position) => (
            <ActivityRosterCard
              key={activity.id}
              activity={activity}
              rows={rows}
              position={position}
              stu={stu}
              onSelectStudent={onSelectStudent}
              onSelectActivity={onSelectActivity}
            />
          ))}
        </AnimatePresence>
      </motion.div>
    </motion.section>
  );
}

export default function AdminRegistrationBoard({
  activities,
  registrations,
  users,
  onSelectStudent,
  onSelectActivity,
}) {
  const [filter, setFilter] = useState("All");
  const [activityId, setActivityId] = useState("All");
  const [query, setQuery] = useState("");

  const act = (id) => activities.find((a) => a.id === id);
  const stu = (id) => users.find((u) => u.id === id);

  const count = (status) =>
    registrations.filter((e) => e.status === status).length;
  const pendingTotal = count("Pending");
  const attendedCount = registrations.filter((e) => e.attended).length;
  const verifiedCount = registrations.filter((e) => e.verified).length;
  const activitySelectOptions = [
    { value: "All", label: "All activities" },
    ...activities.map((activity) => ({
      value: activity.id,
      label: activity.title,
    })),
  ];

  const visible = registrations.filter((e) => {
    if (activityId !== "All" && String(e.actId) !== activityId) return false;
    if (filter !== "All" && e.status !== filter) return false;
    if (!query.trim()) return true;
    const student = stu(e.userId);
    const activity = act(e.actId);
    return [
      student?.first,
      student?.last,
      student?.nickname,
      student?.idno,
      student?.email,
      activity?.title,
    ]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase());
  });

  const groups = activities
    .map((activity) => ({
      activity,
      rows: visible.filter((e) => e.actId === activity.id),
    }))
    .filter((group) => group.rows.length);

  const orderedCategories = [
    ...CATEGORIES.filter((name) =>
      groups.some((group) => group.activity.category === name),
    ),
    ...Array.from(
      new Set(
        groups.map((group) => group.activity.category || "Uncategorized"),
      ),
    ).filter((name) => !CATEGORIES.includes(name)),
  ];

  const stats = [
    { label: "Registered", value: registrations.length, key: "total" },
    { label: "Pending", value: count("Pending"), key: "pending" },
    { label: "Accepted", value: count("Accepted"), key: "accepted" },
    { label: "Declined", value: count("Declined"), key: "declined" },
    { label: "Attended", value: attendedCount, key: "attended" },
    { label: "Verified", value: verifiedCount, key: "verified" },
  ];

  const statusData = [
    { name: "Pending", value: count("Pending"), color: "#d7193f" },
    { name: "Accepted", value: count("Accepted"), color: "#1f9d55" },
    { name: "Declined", value: count("Declined"), color: "#8494a7" },
  ].filter((item) => item.value > 0);

  const activityData = activities
    .map((activity) => ({
      name:
        activity.title.length > 16
          ? `${activity.title.slice(0, 16)}…`
          : activity.title,
      Registered: registrations.filter((e) => e.actId === activity.id).length,
      Accepted: accepted(registrations, activity),
    }))
    .filter((item) => item.Registered > 0)
    .sort((a, b) => b.Registered - a.Registered)
    .slice(0, 6);

  return (
    <>
      <div className="reg-stats">
        {stats.map((item) => (
          <div className={`reg-stat ${item.key}`} key={item.key}>
            <b>{item.value}</b>
            <span>{item.label}</span>
          </div>
        ))}
      </div>

      <div className="reg-analytics">
        <div className="reg-chart-card">
          <h3>Registration status</h3>
          {statusData.length ? (
            <div className="reg-chart">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={52}
                    outerRadius={78}
                    paddingAngle={3}
                  >
                    {statusData.map((item) => (
                      <Cell key={item.name} fill={item.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="reg-chart-empty">No registrations yet.</p>
          )}
          <div className="reg-chart-legend">
            {statusData.map((item) => (
              <span key={item.name}>
                <i style={{ background: item.color }} /> {item.name}: {item.value}
              </span>
            ))}
          </div>
        </div>

        <div className="reg-chart-card">
          <h3>Registrations by activity</h3>
          {activityData.length ? (
            <div className="reg-chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={activityData} barGap={2}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" interval={0} tick={{ fontSize: 10 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Bar dataKey="Registered" fill="#701426" radius={[5, 5, 0, 0]} />
                  <Bar dataKey="Accepted" fill="#177b4b" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="reg-chart-empty">No activities with registrations yet.</p>
          )}
        </div>
      </div>

      {pendingTotal > 0 && filter !== "Pending" && (
        <button
          type="button"
          className="reg-pending-callout"
          onClick={() => setFilter("Pending")}
          aria-label={`${pendingTotal} pending requests. Show only pending students.`}
        >
          <span className="reg-pending-beacon" aria-hidden="true" />
          <span>
            <strong>
              {pendingTotal} pending{" "}
              {pendingTotal === 1 ? "request" : "requests"}
            </strong>{" "}
            waiting for review
          </span>
          <span className="reg-pending-action" aria-hidden="true">
            Review pending →
          </span>
        </button>
      )}

      <div className="reg-toolbar">
        <div className="reg-search">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search student, ID or activity"
            aria-label="Search registrations"
          />
          {query && (
            <button
              className="reg-search-clear"
              type="button"
              aria-label="Clear search"
              onClick={() => setQuery("")}
            >
              ×
            </button>
          )}
        </div>
        <BoardSelect
          label="Activity"
          value={activityId}
          onChange={setActivityId}
          options={activitySelectOptions}
          ariaLabel="Filter registrations by activity"
        />
        <div className="reg-filters" role="group" aria-label="Filter by status">
          {FILTERS.map((status) => (
            <button
              type="button"
              key={status}
              className={`reg-filter ${filter === status ? "on" : ""}`}
              onClick={() => setFilter(status)}
            >
              {status !== "All" && (
                <i
                  className="reg-filter-dot"
                  aria-hidden="true"
                  style={{ "--dot": STATUS_META[status]?.dot }}
                />
              )}
              {status}
            </button>
          ))}
        </div>
      </div>

      {groups.length ? (
        <div className="reg-board">
          <AnimatePresence initial={false}>
            {orderedCategories.map((category) => (
              <CategoryRoster
                key={category}
                category={category}
                groups={groups.filter(
                  (g) => (g.activity.category || "Uncategorized") === category,
                )}
                stu={stu}
                onSelectStudent={onSelectStudent}
                onSelectActivity={onSelectActivity}
              />
            ))}
          </AnimatePresence>
        </div>
      ) : (
        <Empty
          cols={3}
          text={
            registrations.length
              ? "No registrations match these filters."
              : "No student registrations yet."
          }
        />
      )}
    </>
  );
}
