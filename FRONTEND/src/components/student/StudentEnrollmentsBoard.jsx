import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  Badge,
  Empty,
  IMG,
  PHOTO,
  activityStatus,
  fmtDate,
  fmtTime,
  hasActivityEnded,
  registrationLabel,
  timeRange,
} from "../../shared/appCommon.jsx";
import BoardSelect from "../common/BoardSelect.jsx";

const FILTERS = ["All", "Pending", "Accepted", "Declined", "Completed"];

const STAT_ICONS = {
  total: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="5" y="4" width="14" height="16" rx="3" />
      <path d="M9 9h6M9 13h6M9 17h4" />
    </svg>
  ),
  pending: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="8" />
      <path d="M12 8v4l2.6 2.4" />
    </svg>
  ),
  accepted: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="8" />
      <path d="m8.6 12.2 2.3 2.3 4.5-4.9" />
    </svg>
  ),
  logged: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M8 4h8M8 20h8M8.5 4c0 3.5 3.5 4.7 3.5 8s-3.5 4.5-3.5 8M15.5 4c0 3.5-3.5 4.7-3.5 8s3.5 4.5 3.5 8" />
    </svg>
  ),
  cert: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="9" r="4.5" />
      <path d="m9.3 12.9-1.3 7 4-2.3 4 2.3-1.3-7" />
    </svg>
  ),
};

export default function StudentEnrollmentsBoard({
  enrollments,
  activities,
  clockNow,
  done,
  onSelect,
  onCancel,
  onLog,
  onCertificate,
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [activityId, setActivityId] = useState("All");
  const reduceMotion = useReducedMotion();

  const act = (id) => activities.find((a) => a.id === id);
  const rows = enrollments
    .filter((e) => act(e.actId))
    .map((e) => ({ enrollment: e, activity: act(e.actId) }));
  const activityOptions = [
    ...new Map(rows.map(({ activity: a }) => [a.id, a])).values(),
  ];
  const activitySelectOptions = [
    { value: "All", label: "All activities" },
    ...activityOptions.map((a) => ({ value: a.id, label: a.title })),
  ];

  const visible = rows.filter(({ enrollment: e, activity: a }) => {
    if (activityId !== "All" && String(e.actId) !== activityId) return false;
    if (filter === "Completed") {
      if (!done(e)) return false;
    } else if (filter !== "All" && e.status !== filter) {
      return false;
    }
    if (!query.trim()) return true;
    return [a.title, a.desc, a.category, a.location]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase());
  });

  const count = (status) =>
    rows.filter(({ enrollment: e }) => e.status === status).length;
  const loggedCount = rows.filter(({ enrollment: e }) => e.attended).length;
  const releasedCount = rows.filter(({ enrollment: e }) => done(e)).length;

  const stats = [
    {
      label: "Enrollments",
      value: rows.length,
      detail: "Total requests",
      key: "total",
      icon: STAT_ICONS.total,
    },
    {
      label: "Pending",
      value: count("Pending"),
      detail: "Awaiting review",
      key: "pending",
      icon: STAT_ICONS.pending,
    },
    {
      label: "Accepted",
      value: count("Accepted"),
      detail: "Ready to serve",
      key: "accepted",
      icon: STAT_ICONS.accepted,
    },
    {
      label: "Attendance",
      value: loggedCount,
      detail: "Hours submitted",
      key: "logged",
      icon: STAT_ICONS.logged,
    },
    {
      label: "Certificates",
      value: releasedCount,
      detail: "Ready to view",
      key: "cert",
      icon: STAT_ICONS.cert,
    },
  ];

  const emptyText = rows.length
    ? "No enrollments match your search."
    : "You haven’t enrolled in any activity yet.";

  return (
    <>
      <div className="reg-stats stu-record-stats">
        {stats.map((item, index) => (
          <motion.article
            className={`reg-stat ${item.key}`}
            key={item.key}
            initial={reduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={reduceMotion ? { duration: 0 } : { duration: 0.28, delay: index * 0.04 }}
          >
            <span className="reg-stat-icon" aria-hidden="true">
              {item.icon}
            </span>
            <span className="reg-stat-label">{item.label}</span>
            <b>{item.value}</b>
            <small>{item.detail}</small>
          </motion.article>
        ))}
      </div>

      <div className="reg-toolbar stu-record-toolbar">
        <div className="reg-search">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search your activities"
            aria-label="Search enrollments"
          />
          {query && (
            <button
              type="button"
              className="reg-search-clear"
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
          ariaLabel="Filter enrollments by activity"
        />
        <div className="reg-filters" role="group" aria-label="Filter enrollments">
          {FILTERS.map((status) => (
            <button
              type="button"
              key={status}
              className={`reg-filter ${filter === status ? "on" : ""}`}
              onClick={() => setFilter(status)}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {visible.length ? (
        <div className="stu-record-grid">
          {visible.map(({ enrollment: e, activity: a }, index) => {
            const canLog =
              e.status === "Accepted" && hasActivityEnded(a, clockNow);
            const loggedHours = e.attended ? Number(e.hours) || 0 : 0;
            const requiredHours = Number(a.hours) || 0;
            const hoursWidth = requiredHours
              ? Math.min(100, Math.round((loggedHours / requiredHours) * 100))
              : 0;
            const photo =
              a.images?.[0] || a.image || PHOTO[a.category] || IMG.campus;

            return (
              <motion.article
                className="stu-record-card"
                key={e.id}
                data-enrollment-status={e.status.toLowerCase()}
                data-complete={done(e) || undefined}
                initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={reduceMotion ? { duration: 0 } : { duration: 0.3, delay: Math.min(index, 5) * 0.04 }}
              >
                <button
                  type="button"
                  className="stu-record-cover"
                  style={{ backgroundImage: `url(${photo})` }}
                  onClick={() => onSelect(a)}
                  aria-label={`View details for ${a.title}`}
                >
                  <span className="stu-record-cover-badges">
                    <Badge s={e.status} />
                    <Badge s={activityStatus(a, clockNow)} />
                    {a.mandatory && <Badge s="Mandatory" />}
                  </span>
                  <span className="stu-record-cover-hint">View details</span>
                </button>

                <div className="stu-record-body">
                  <div className="stu-record-head">
                    <span className="eb">{a.category}</span>
                    <span>
                      {e.attended
                        ? e.verified
                          ? "Verified"
                          : "Awaiting review"
                        : "No log yet"}
                    </span>
                  </div>
                  <h3>
                    <button
                      type="button"
                      className="activity-title"
                      onClick={() => onSelect(a)}
                    >
                      {a.title}
                    </button>
                  </h3>
                  <p className="stu-record-desc">{a.desc}</p>
                  <div className="stu-record-meta">
                    <span>
                      {fmtDate(a.date)} · {timeRange(a)}
                    </span>
                    <span>{a.location}</span>
                    <span>{a.hours} service hour(s)</span>
                    <span>Pre-registration: {registrationLabel(a)}</span>
                  </div>

                  <div className="stu-record-progress">
                    <div
                      role="progressbar"
                      aria-label={`${loggedHours} of ${requiredHours} hours logged`}
                      aria-valuenow={loggedHours}
                      aria-valuemin={0}
                      aria-valuemax={requiredHours}
                    >
                      <span style={{ width: `${hoursWidth}%` }} />
                    </div>
                    <div className="stu-record-count">
                      <b>
                        {loggedHours} / {requiredHours} h
                      </b>
                      <span>
                        {e.attended ? `Logged ${safeDate(e.logDate)}` : "Not submitted"}
                      </span>
                    </div>
                  </div>

                  <div className="stu-record-statusline">
                    <span className="stu-record-next-label">Next step</span>
                    <Badge s={e.status} />
                    {done(e) ? (
                      <span className="bd ok stu-record-next-step">Certificate released</span>
                    ) : e.status === "Accepted" ? (
                      <span className="stu-record-next-step">
                        {e.attended && !e.verified
                          ? "Awaiting coordinator verification"
                          : "Full hours + verification required"}
                      </span>
                    ) : (
                      <span className="stu-record-next-step">Waiting for coordinator review</span>
                    )}
                  </div>

                  <div className="stu-record-actions">
                    <button
                      type="button"
                      className="tb"
                      onClick={() => onSelect(a)}
                    >
                      Details
                    </button>
                    {e.status === "Pending" && (
                      <button
                        type="button"
                        className="tb bad"
                        onClick={() => onCancel(e)}
                      >
                        Cancel
                      </button>
                    )}
                    {e.status === "Accepted" && canLog && !e.verified && (
                      <button
                        type="button"
                      className="tb stu-record-primary-action"
                        onClick={() => onLog(e)}
                      >
                        {e.attended ? "Edit hours" : "Submit attendance"}
                      </button>
                    )}
                    {e.status === "Accepted" && !canLog && (
                      <span className="stu-record-note">
                        Opens after {fmtTime(a.endTime)} on {fmtDate(a.date)}
                      </span>
                    )}
                    {done(e) && (
                      <button
                        type="button"
                      className="tb stu-record-primary-action"
                        onClick={() => onCertificate(e)}
                      >
                        View certificate
                      </button>
                    )}
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      ) : (
        <Empty cols={6} text={emptyText} />
      )}
    </>
  );
}

function safeDate(value) {
  return value ? fmtDate(String(value).slice(0, 10)) : "—";
}
