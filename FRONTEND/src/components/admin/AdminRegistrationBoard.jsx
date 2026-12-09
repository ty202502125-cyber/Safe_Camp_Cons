import { useEffect, useId, useState } from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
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
  Badge,
  Empty,
  IMG,
  PHOTO,
  accepted,
  activityStatus,
  displayName,
  fmtDate,
  initials,
} from "../../shared/appCommon.jsx";
import BoardSelect from "../common/BoardSelect.jsx";

const FILTERS = ["All", "Pending", "Accepted", "Declined"];

const EASE = [0.22, 1, 0.36, 1];

const STATUS_META = {
  Pending: { dot: "#d7193f" },
  Accepted: { dot: "#1f9d55" },
  Declined: { dot: "#8494a7" },
};

function AnimatedNumber({ value }) {
  const reduce = useReducedMotion();
  const mv = useMotionValue(reduce ? value : 0);
  const rounded = useTransform(mv, (v) => Math.round(v).toLocaleString());
  useEffect(() => {
    if (reduce) {
      mv.set(value);
      return undefined;
    }
    const controls = animate(mv, value, { duration: 0.65, ease: EASE });
    return () => controls.stop();
  }, [value, reduce, mv]);
  return (
    <>
      <motion.span aria-hidden="true">{rounded}</motion.span>
      <span className="reg-sr-only">{value}</span>
    </>
  );
}

export default function AdminRegistrationBoard({
  activities,
  registrations,
  users,
  clockNow,
  onRespond,
  onSelectStudent,
  onSelectActivity,
}) {
  const [filter, setFilter] = useState("All");
  const [activityId, setActivityId] = useState("All");
  const [query, setQuery] = useState("");
  const reduce = useReducedMotion();
  const filterPillId = useId().replace(/:/g, "");

  const act = (id) => activities.find((a) => a.id === id);
  const stu = (id) => users.find((u) => u.id === id);

  const count = (status) =>
    registrations.filter((e) => e.status === status).length;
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
  const categoryGroups = [...new Set(groups.map(({ activity }) => activity.category || "Other services"))]
    .map((category) => ({
      category,
      groups: groups.filter(({ activity }) => (activity.category || "Other services") === category),
    }));

  const attendanceLabel = (e) => {
    if (e.verified) return "Verified";
    if (e.attended) return "Awaiting review";
    return "Not attended";
  };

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
          ? `${activity.title.slice(0, 16)}ΓÇª`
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
            <b>
              <AnimatedNumber value={item.value} />
            </b>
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
                  <Bar dataKey="Accepted" fill="#1f9d55" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="reg-chart-empty">No activities with registrations yet.</p>
          )}
        </div>
      </div>

      <AnimatePresence initial={false}>
        {count("Pending") > 0 && filter !== "Pending" && (
          <motion.button
            key="pending-callout"
            type="button"
            className="reg-pending-callout"
            initial={{ opacity: 0, y: reduce ? 0 : -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{
              opacity: 0,
              y: reduce ? 0 : -8,
              scale: reduce ? 1 : 0.985,
              transition: { duration: 0.18, ease: EASE },
            }}
            transition={{ duration: 0.3, ease: EASE }}
            onClick={() => setFilter("Pending")}
            aria-label={`${count("Pending")} pending requests. Show only pending students.`}
          >
            <span className="reg-pending-beacon" aria-hidden="true" />
            <span>
              <strong>
                <AnimatedNumber value={count("Pending")} /> pending{" "}
                {count("Pending") === 1 ? "request" : "requests"}
              </strong>{" "}
              waiting for review
            </span>
            <span className="reg-pending-action" aria-hidden="true">
              Review pending →
            </span>
          </motion.button>
        )}
      </AnimatePresence>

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
              ├ù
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
              className={`reg-filter reg-filter--motion ${
                filter === status ? "on" : ""
              }`}
              aria-pressed={filter === status}
              onClick={() => setFilter(status)}
            >
              {filter === status && (
                <motion.span
                  layoutId={`reg-filter-pill-${filterPillId}`}
                  className="reg-filter-active"
                  aria-hidden="true"
                  transition={
                    reduce
                      ? { duration: 0 }
                      : { type: "spring", stiffness: 500, damping: 38, mass: 0.6 }
                  }
                />
              )}
              {status !== "All" && (
                <i
                  className="reg-filter-dot"
                  aria-hidden="true"
                  style={{ "--dot": STATUS_META[status]?.dot }}
                />
              )}
              <span className="reg-filter-label">{status}</span>
            </button>
          ))}
        </div>
      </div>

      {registrations.length > 0 && (
        <p className="reg-result-count" role="status">
          Showing{" "}
          <motion.strong
            key={visible.length}
            initial={{ opacity: 0, y: reduce ? 0 : 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: EASE }}
          >
            {visible.length}
          </motion.strong>{" "}
          of {registrations.length} registrations
          {filter !== "All" ? ` · ${filter}` : ""}
          {activityId !== "All" ? " · selected activity" : ""}
        </p>
      )}

      {groups.length ? (
        <div className="reg-category-groups">
          {categoryGroups.map(({ category, groups: categoryItems }) => (
            <section className="reg-category-group" key={category}>
              <header className="reg-category-head">
                <span className={`service-category-dot service-category-${category.toLowerCase().replace(/[^a-z]+/g, "-")}`} aria-hidden="true" />
                <strong>{category}</strong>
                <span>{categoryItems.length} {categoryItems.length === 1 ? "activity" : "activities"}</span>
              </header>
              <div className="reg-groups">
                <AnimatePresence initial={false}>
          {categoryItems.map(({ activity, rows }, groupIndex) => {
            const acceptedCount = accepted(registrations, activity);
            const progressPct = `${Math.min(100, Math.round((acceptedCount / Math.max(1, activity.slots)) * 100))}%`;
            return (
              <motion.section
                className="reg-group"
                key={activity.id}
                layout
                initial={{ opacity: 0, y: reduce ? 0 : 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{
                  opacity: 0,
                  scale: reduce ? 1 : 0.98,
                  transition: { duration: 0.18, ease: EASE },
                }}
                transition={{
                  duration: 0.35,
                  ease: EASE,
                  delay: reduce ? 0 : Math.min(groupIndex * 0.05, 0.2),
                }}
              >
                <header className="reg-group-head">
                  <button
                    type="button"
                    className="reg-group-cover"
                    title="View activity details"
                    aria-label={`View ${activity.title}`}
                    style={{
                      backgroundImage: `url(${activity.images?.[0] || activity.image || PHOTO[activity.category] || IMG.campus})`,
                    }}
                    onClick={() => onSelectActivity(activity)}
                  />
                  <div className="reg-group-info">
                    <button
                      type="button"
                      className="reg-group-title"
                      onClick={() => onSelectActivity(activity)}
                    >
                      {activity.title}
                    </button>
                    <div className="reg-group-meta">
                      <span>{fmtDate(activity.date)}</span>
                      <span>{rows.length} registered</span>
                      <span>
                        {acceptedCount} / {activity.slots} accepted
                      </span>
                    </div>
                    <div
                      className="reg-progress"
                      role="progressbar"
                      aria-label={`${acceptedCount} of ${activity.slots} places filled`}
                      aria-valuenow={acceptedCount}
                      aria-valuemin={0}
                      aria-valuemax={activity.slots}
                    >
                      <motion.span
                        initial={{ width: reduce ? progressPct : "0%" }}
                        animate={{ width: progressPct }}
                        transition={{ duration: reduce ? 0 : 0.7, ease: EASE }}
                      />
                    </div>
                  </div>
                  <Badge s={activityStatus(activity, clockNow)} />
                </header>
                <div className="reg-list">
                  <AnimatePresence initial={false}>
                  {rows.map((e, rowIndex) => {
                    const student = stu(e.userId);
                    if (!student) return null;
                    return (
                      <motion.article
                        className="reg-card"
                        key={e.id}
                        layout
                        initial={{ opacity: 0, y: reduce ? 0 : 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{
                          opacity: 0,
                          scale: reduce ? 1 : 0.98,
                          transition: { duration: 0.15, ease: EASE },
                        }}
                        transition={{
                          duration: 0.3,
                          ease: EASE,
                          delay: reduce ? 0 : Math.min(rowIndex * 0.03, 0.24),
                        }}
                      >
                        <button
                          type="button"
                          className="reg-person"
                          title="View student details"
                          onClick={() =>
                            onSelectStudent({ student, enrollment: e })
                          }
                        >
                          <span className="reg-avatar">
                            {student.avatarData ? (
                              <img src={student.avatarData} alt="" />
                            ) : (
                              initials(student)
                            )}
                          </span>
                          <span>
                            <strong>{displayName(student)}</strong>
                            <small>
                              {student.idno} · {student.college}
                            </small>
                          </span>
                        </button>
                        <div className="reg-status">
                          <Badge s={e.status} />
                          <span className="reg-chip">{attendanceLabel(e)}</span>
                        </div>
                        <div className="reg-actions">
                          {e.status === "Pending" ? (
                            <>
                              <button
                                type="button"
                                className="tb"
                                onClick={() => onRespond(e, "Accepted")}
                              >
                                Accept
                              </button>
                              <button
                                type="button"
                                className="tb bad"
                                onClick={() => onRespond(e, "Declined")}
                              >
                                Decline
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              className="tb"
                              onClick={() =>
                                onSelectStudent({ student, enrollment: e })
                              }
                            >
                              Details
                            </button>
                          )}
                        </div>
                      </motion.article>
                    );
                  })}
                  </AnimatePresence>
                </div>
              </motion.section>
            );
          })}
                </AnimatePresence>
              </div>
            </section>
          ))}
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
