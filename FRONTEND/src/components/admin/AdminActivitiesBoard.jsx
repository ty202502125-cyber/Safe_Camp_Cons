import { useState } from "react";
import { motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Activity01Icon,
  CheckmarkBadge01Icon,
  CheckmarkCircle01Icon,
  GlobalEducationIcon,
  Grid02Icon,
  HandHeartIcon,
  HealthIcon,
  Leaf01Icon,
  Medal01Icon,
} from "@hugeicons/core-free-icons";
import {
  Badge,
  CATEGORIES,
  Empty,
  IMG,
  PHOTO,
  accepted,
  activityStatus,
  fmtDate,
  periodLabel,
  timeRange,
} from "../../shared/appCommon.jsx";
import { CountUp } from "../common/ReactBits.jsx";

const EASE = [0.22, 1, 0.36, 1];

const CATEGORY_META = {
  "Community Service": {
    icon: HandHeartIcon,
    tone: "#2a7f8f",
    blurb: "Outreach, civic drives, and community partnerships",
  },
  Environment: {
    icon: Leaf01Icon,
    tone: "#177b4b",
    blurb: "Clean-ups, conservation, and sustainability work",
  },
  Education: {
    icon: GlobalEducationIcon,
    tone: "#7c5cd6",
    blurb: "Tutoring, literacy, and learning support",
  },
  "Health and Wellness": {
    icon: HealthIcon,
    tone: "#d7193f",
    blurb: "Care, wellness, and community health programs",
  },
};

const FALLBACK_CATEGORY = {
  icon: Grid02Icon,
  tone: "#6b7280",
  blurb: "Other volunteer activities",
};

function ActivityCard({
  row,
  index,
  locked,
  onSelectActivity,
  onEditActivity,
  onStart,
  onComplete,
  onDelete,
}) {
  const {
    activity,
    registered,
    acceptedCount,
    attended,
    verified,
    eligible,
    completed,
    status,
  } = row;
  const isLocked = locked(activity);
  const photo =
    activity.images?.[0] ||
    activity.image ||
    PHOTO[activity.category] ||
    IMG.campus;
  const fill = activity.slots
    ? Math.min(100, Math.round((acceptedCount / activity.slots) * 100))
    : 0;
  const serial = Math.min(index, 7);

  return (
    <article
      className="admin-activity-card sa-reveal"
      style={{ "--i": serial }}
    >
      <button
        type="button"
        className="admin-activity-cover"
        style={{ backgroundImage: `url(${photo})` }}
        onClick={() => onSelectActivity(activity)}
        aria-label={`View details for ${activity.title}`}
      >
        <span className="admin-activity-cover-badges">
          <Badge s={status} />
          {activity.mandatory && <Badge s="Mandatory" />}
        </span>
        <span className="admin-activity-cover-hint">View details</span>
      </button>
      <div className="admin-activity-body">
        <div className="admin-activity-head">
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
        <p className="admin-activity-desc">{activity.desc}</p>
        <div className="admin-activity-meta">
          <span>{fmtDate(activity.date)} · {timeRange(activity)}</span>
          <span>{activity.location}</span>
          <span>{activity.hours} service hour(s)</span>
          <span>
            Pre-register: {activity.registrationStart || "—"} to{" "}
            {activity.registrationEnd || "—"}
          </span>
        </div>
        <div className="admin-activity-progress">
          <div style={{ width: `${fill}%` }} />
        </div>
        <div className="admin-activity-count">
          <b>
            {acceptedCount} / {activity.slots}
          </b>
          <span>
            accepted · {registered} requested · {attended} attended ·{" "}
            {verified} verified
          </span>
        </div>
        {activity.mandatory && (
          <div className="admin-activity-count">
            <b>
              {completed} / {eligible}
            </b>
            <span>mandatory completions</span>
          </div>
        )}
        <div className="admin-activity-actions">
          <button
            type="button"
            className="tb"
            onClick={() => onSelectActivity(activity)}
          >
            Details
          </button>
          {status === "Open" && (
            <button
              type="button"
              className="tb"
              disabled={isLocked}
              onClick={() => onStart(activity)}
            >
              Start
            </button>
          )}
          {status === "Ongoing" && (
            <button
              type="button"
              className="tb"
              disabled={isLocked}
              onClick={() => onComplete(activity)}
            >
              Complete
            </button>
          )}
          <button
            type="button"
            className="tb"
            disabled={isLocked}
            onClick={() => onEditActivity(activity)}
          >
            Edit
          </button>
          <button
            type="button"
            className="tb bad"
            disabled={isLocked}
            onClick={() => onDelete(activity)}
          >
            Delete
          </button>
        </div>
      </div>
    </article>
  );
}

export default function AdminActivitiesBoard({
  activities,
  enrollments,
  users,
  clockNow,
  onSelectActivity,
  onEditActivity,
  onStart,
  onComplete,
  onDelete,
  locked,
}) {
  const [activeCategory, setActiveCategory] = useState("All");
  const rows = activities.map((activity) => {
    const registered = enrollments.filter((e) => e.actId === activity.id);
    const acceptedCount = accepted(enrollments, activity);
    const attended = registered.filter((e) => e.attended).length;
    const verified = registered.filter((e) => e.attended && e.verified).length;
    const eligible = users.filter(
      (u) =>
        u.role === "User" &&
        (!activity.colleges?.length || activity.colleges.includes(u.college)),
    );
    const verifiedIds = new Set(
      registered.filter((e) => e.attended && e.verified).map((e) => e.userId),
    );
    const completed = eligible.filter((u) => verifiedIds.has(u.id)).length;
    return {
      activity,
      registered: registered.length,
      acceptedCount,
      attended,
      verified,
      eligible: eligible.length,
      completed,
      status: activityStatus(activity, clockNow),
    };
  });

  const categoryNames = Array.from(
    new Set([
      ...CATEGORIES,
      ...rows.map((row) => row.activity.category || "Uncategorized"),
    ]),
  );
  const groups = categoryNames
    .map((name) => {
      const groupRows = rows.filter(
        (row) => (row.activity.category || "Uncategorized") === name,
      );
      return {
        name,
        rows: groupRows,
        meta: CATEGORY_META[name] ||
          (name === "Uncategorized"
            ? { ...FALLBACK_CATEGORY, blurb: "Activities without a category" }
            : FALLBACK_CATEGORY),
        accepted: groupRows.reduce((sum, row) => sum + row.acceptedCount, 0),
        verified: groupRows.reduce((sum, row) => sum + row.verified, 0),
      };
    })
    .filter((group) => group.rows.length);
  const activeFilter = groups.some((group) => group.name === activeCategory)
    ? activeCategory
    : "All";
  const visibleGroups =
    activeFilter === "All"
      ? groups
      : groups.filter((group) => group.name === activeFilter);

  const activityKpis = [
    {
      label: "Activities",
      value: rows.length,
      sub: "Posted by your office",
      icon: Activity01Icon,
      accent: "#2a7f8f",
    },
    {
      label: "Accepted",
      value: rows.reduce((sum, row) => sum + row.acceptedCount, 0),
      sub: "Approved participants",
      icon: CheckmarkBadge01Icon,
      accent: "#d7193f",
    },
    {
      label: "Verified",
      value: rows.reduce((sum, row) => sum + row.verified, 0),
      sub: "Confirmed attendance",
      icon: CheckmarkCircle01Icon,
      accent: "#177b4b",
    },
    {
      label: "Mandatory",
      value: rows.filter((row) => row.activity.mandatory).length,
      sub: "Required activities",
      icon: Medal01Icon,
      accent: "#b07a1e",
    },
  ];

  return (
    <>
      <div className="sa-kpis">
        {activityKpis.map((item, index) => (
          <article
            className="sa-kpi sa-reveal"
            style={{ "--i": index, "--accent": item.accent }}
            key={item.label}
          >
            <span className="sa-kpi-icon" aria-hidden="true">
              <HugeiconsIcon icon={item.icon} size={20} strokeWidth={1.8} />
            </span>
            <div className="sa-kpi-body">
              <b>
                <CountUp value={item.value} />
              </b>
              <span>{item.label}</span>
              <small>{item.sub}</small>
            </div>
          </article>
        ))}
      </div>

      {rows.length ? (
        <>
          <div
            className="act-filterbar"
            role="group"
            aria-label="Filter activities by category"
          >
            <button
              type="button"
              className={`act-filter${activeFilter === "All" ? " on" : ""}`}
              style={{ "--cat": "#1f8f4d" }}
              onClick={() => setActiveCategory("All")}
              aria-pressed={activeFilter === "All"}
            >
              <span className="act-filter-icon" aria-hidden="true">
                <HugeiconsIcon icon={Grid02Icon} size={15} strokeWidth={1.9} />
              </span>
              All activities
              <span className="act-filter-count">{rows.length}</span>
            </button>
            {groups.map((group) => (
              <button
                type="button"
                className={`act-filter${activeFilter === group.name ? " on" : ""}`}
                style={{ "--cat": group.meta.tone }}
                onClick={() => setActiveCategory(group.name)}
                aria-pressed={activeFilter === group.name}
                key={group.name}
              >
                <span className="act-filter-icon" aria-hidden="true">
                  <HugeiconsIcon
                    icon={group.meta.icon}
                    size={15}
                    strokeWidth={1.9}
                  />
                </span>
                {group.name}
                <span className="act-filter-count">{group.rows.length}</span>
              </button>
            ))}
          </div>

          <motion.div
            className="act-groups"
            key={activeFilter}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: EASE }}
          >
            {visibleGroups.map((group) => (
              <section
                className="act-category"
                style={{ "--cat": group.meta.tone }}
                key={group.name}
              >
                <header className="act-category-head">
                  <span className="act-category-icon" aria-hidden="true">
                    <HugeiconsIcon
                      icon={group.meta.icon}
                      size={21}
                      strokeWidth={1.8}
                    />
                  </span>
                  <div className="act-category-copy">
                    <div className="act-category-title">
                      <h3>{group.name}</h3>
                      <span className="act-category-count">
                        {group.rows.length}{" "}
                        {group.rows.length === 1 ? "activity" : "activities"}
                      </span>
                    </div>
                    <p>{group.meta.blurb}</p>
                  </div>
                  <div className="act-category-stats">
                    <span>
                      <b>{group.accepted}</b>
                      <small>accepted</small>
                    </span>
                    <span>
                      <b>{group.verified}</b>
                      <small>verified</small>
                    </span>
                  </div>
                </header>
                <div className="admin-activity-grid">
                  {group.rows.map((row, index) => (
                    <ActivityCard
                      row={row}
                      index={index}
                      locked={locked}
                      onSelectActivity={onSelectActivity}
                      onEditActivity={onEditActivity}
                      onStart={onStart}
                      onComplete={onComplete}
                      onDelete={onDelete}
                      key={row.activity.id}
                    />
                  ))}
                </div>
              </section>
            ))}
          </motion.div>
        </>
      ) : (
        <Empty cols={9} text="No activities found." />
      )}
    </>
  );
}
