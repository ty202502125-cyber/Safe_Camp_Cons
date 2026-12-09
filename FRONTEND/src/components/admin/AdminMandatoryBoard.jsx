import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Activity01Icon,
  CheckmarkCircle01Icon,
  Medal01Icon,
  UsersIcon,
} from "@hugeicons/core-free-icons";
import {
  Badge,
  Empty,
  IMG,
  PHOTO,
  activityStatus,
  displayName,
  fmtDate,
  initials,
  periodLabel,
  timeRange,
} from "../../shared/appCommon.jsx";
import { CountUp } from "../common/ReactBits.jsx";

export default function AdminMandatoryBoard({
  activities,
  students,
  enrollments,
  clockNow,
  onSelectActivity,
  onSelectStudent,
  onEditActivity,
  onToggleMandatory,
  locked,
}) {
  const [query, setQuery] = useState("");

  const rows = activities.map((activity) => {
    const eligible = students.filter(
      (student) =>
        !activity.colleges?.length ||
        activity.colleges.includes(student.college),
    );
    const verifiedIds = new Set(
      enrollments
        .filter(
          (e) =>
            e.actId === activity.id && e.attended && e.verified,
        )
        .map((e) => e.userId),
    );
    const completed = eligible.filter((student) => verifiedIds.has(student.id));
    const pending = eligible.filter((student) => !verifiedIds.has(student.id));
    const rate = eligible.length
      ? Math.round((completed.length / eligible.length) * 100)
      : 0;
    return { activity, eligible, completed, pending, rate };
  });

  const filtered = rows.filter(({ activity, pending }) => {
    if (!query.trim()) return true;
    const text = [activity.title, activity.category, activity.location]
      .concat(pending.map((student) => displayName(student)))
      .join(" ")
      .toLowerCase();
    return text.includes(query.trim().toLowerCase());
  });
  const categoryGroups = [...new Set(filtered.map(({ activity }) => activity.category || "Other services"))]
    .map((category) => ({
      category,
      rows: filtered.filter(({ activity }) => (activity.category || "Other services") === category),
    }));

  const totalEligible = rows.reduce((sum, row) => sum + row.eligible.length, 0);
  const totalCompleted = rows.reduce((sum, row) => sum + row.completed.length, 0);
  const overallRate = totalEligible
    ? Math.round((totalCompleted / totalEligible) * 100)
    : 0;

  const stats = [
    { label: "Mandatory", value: rows.length, key: "total", icon: Medal01Icon, accent: "#d7193f", sub: "Required activities" },
    { label: "Students", value: totalEligible, key: "students", icon: UsersIcon, accent: "#4a7fc9", sub: "Eligible volunteers" },
    { label: "Completed", value: totalCompleted, key: "done", icon: CheckmarkCircle01Icon, accent: "#177b4b", sub: "Verified completions" },
    { label: "Completion rate", value: overallRate, suffix: "%", key: "rate", icon: Activity01Icon, accent: "#2a7f8f", sub: "Overall progress", progress: overallRate },
  ];

  return (
    <>
      <div className="sa-kpis">
        {stats.map((item, index) => (
          <article
            className="sa-kpi sa-reveal"
            style={{ "--i": index, "--accent": item.accent }}
            key={item.key}
          >
            <span className="sa-kpi-icon" aria-hidden="true">
              <HugeiconsIcon icon={item.icon} size={20} strokeWidth={1.8} />
            </span>
            <div className="sa-kpi-body">
              <b>
                <CountUp value={item.value} />
                {item.suffix || ""}
              </b>
              <span>{item.label}</span>
              <small>{item.sub}</small>
            </div>
            {item.progress != null && (
              <div className="sa-kpi-progress" aria-hidden="true">
                <span className="report-mini-bar">
                  <span style={{ width: `${Math.min(100, Math.max(0, item.progress))}%` }} />
                </span>
                <small>{Math.round(item.progress)}%</small>
              </div>
            )}
          </article>
        ))}
      </div>

      <div className="mandatory-admin-toolbar">
        <div className="reg-search">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search activity or student"
            aria-label="Search mandatory activities"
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
        <span className="mandatory-admin-note">
          Completion counts only attendance that has been verified.
        </span>
      </div>

      {filtered.length ? (
        <div className="mandatory-category-groups">
          {categoryGroups.map(({ category, rows: categoryItems }) => (
            <section className="mandatory-category-group" key={category}>
              <header className="reg-category-head mandatory-category-head">
                <span className={`service-category-dot service-category-${category.toLowerCase().replace(/[^a-z]+/g, "-")}`} aria-hidden="true" />
                <strong>{category}</strong>
                <span>{categoryItems.length} {categoryItems.length === 1 ? "activity" : "activities"}</span>
              </header>
              <div className="mandatory-admin-grid">
          {categoryItems.map(({ activity, eligible, completed, pending, rate }) => (
            <article className="admin-mandatory-card" key={activity.id}>
              <button
                type="button"
                className="admin-mandatory-cover"
                style={{
                  backgroundImage: `url(${activity.images?.[0] || activity.image || PHOTO[activity.category] || IMG.campus})`,
                }}
                title="View activity details"
                onClick={() => onSelectActivity(activity)}
              >
                <span className="admin-mandatory-cover-badges">
                  <Badge s="Mandatory" />
                  <Badge s={activityStatus(activity, clockNow)} />
                </span>
                <span className="admin-mandatory-cover-hint">View details</span>
              </button>

              <div className="admin-mandatory-body">
                <div className="admin-mandatory-head">
                  <span className="eb">{activity.category}</span>
                  <span>{periodLabel(activity)}</span>
                </div>
                <h3>
                  <button
                    type="button"
                    className="activity-title"
                    onClick={() => onSelectActivity(activity)}
                  >
                    {activity.title}
                  </button>
                </h3>
                <p className="admin-mandatory-meta">
                  {fmtDate(activity.date)} · {timeRange(activity)} ·{" "}
                  {activity.location}
                </p>

                <div className="admin-mandatory-progress">
                  <span style={{ width: `${rate}%` }} />
                </div>
                <div className="admin-mandatory-count">
                  <b>
                    {completed.length} / {eligible.length}
                  </b>
                  <span>completed · {rate}%</span>
                </div>

                <div className="admin-mandatory-people">
                  <span className="admin-mandatory-people-title">
                    Not yet completed
                  </span>
                  {pending.length ? (
                    <div className="admin-mandatory-people-list">
                      {pending.slice(0, 5).map((student) => (
                        <button
                          type="button"
                          key={student.id}
                          className="admin-mandatory-person"
                          title="View student details"
                          onClick={() =>
                            onSelectStudent({
                              student,
                              enrollment:
                                enrollments.find(
                                  (e) =>
                                    e.actId === activity.id &&
                                    e.userId === student.id,
                                ) || null,
                            })
                          }
                        >
                          <span className="reg-avatar">
                            {student.avatarData ? (
                              <img src={student.avatarData} alt="" />
                            ) : (
                              initials(student)
                            )}
                          </span>
                          <span>{displayName(student)}</span>
                        </button>
                      ))}
                      {pending.length > 5 && (
                        <span className="admin-mandatory-more">
                          +{pending.length - 5} more
                        </span>
                      )}
                    </div>
                  ) : (
                    <p className="admin-mandatory-done">
                      Everyone has completed this activity.
                    </p>
                  )}
                </div>

                <div className="admin-mandatory-actions">
                  <button
                    type="button"
                    className="tb"
                    disabled={locked(activity)}
                    onClick={() => onEditActivity(activity)}
                  >
                    Edit activity
                  </button>
                  <button
                    type="button"
                    className="tb bad"
                    disabled={locked(activity)}
                    onClick={() => onToggleMandatory(activity)}
                  >
                    Make optional
                  </button>
                </div>
              </div>
            </article>
          ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <Empty
          cols={4}
          text={
            rows.length
              ? "No mandatory activities match this search."
              : "No mandatory activities yet. Tick 'Mandatory' when creating or editing an activity."
          }
        />
      )}
    </>
  );
}
