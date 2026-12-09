import { useState } from "react";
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
} from "../../shared/appCommon.jsx";
import BoardSelect from "../common/BoardSelect.jsx";
import FolderFloat from "../common/FolderFloat.jsx";

const FILTERS = ["All", "Pending", "Accepted", "Declined"];

const FOLDER_TONES = {
  "Community Service": { back: "#7a4a12", front: "#c2701d" },
  Environment: { back: "#14532d", front: "#1f8f4d" },
  Education: { back: "#1e4f8f", front: "#3b82c4" },
  "Health and Wellness": { back: "#8f1f2e", front: "#d7193f" },
};

function CategoryFolderRow({
  category,
  groups,
  stu,
  onSelectStudent,
  onSelectActivity,
}) {
  const [previewId, setPreviewId] = useState(groups[0]?.activity.id ?? null);
  const preview =
    groups.find((g) => g.activity.id === previewId)?.activity ??
    groups[0]?.activity;
  return (
    <section
      className="reg-folder-row sa-reveal"
      style={{ "--cat": FOLDER_TONES[category]?.front || "#64748b" }}
      aria-label={`${category} activities`}
    >
      <div className="reg-folder-row-head">
        <span className="reg-folder-col-dot" aria-hidden="true" />
        <h3>{category}</h3>
        <span className="sa-reg-pill">{groups.length} activities</span>
      </div>
      <div className="reg-folder-divider" aria-hidden="true" />
      <div className="reg-folder-stack">
        {groups.map(({ activity, rows }, position) => (
          <div
            className="reg-folder-cell"
            key={activity.id}
            onMouseEnter={() => setPreviewId(activity.id)}
            onFocus={() => setPreviewId(activity.id)}
          >
            <FolderFloat
              label={activity.title}
              badge={String(position + 1).padStart(2, "0")}
              glass={activity.category === "Environment"}
              cover={
                activity.images?.[0] ||
                activity.image ||
                PHOTO[activity.category] ||
                IMG.campus
              }
              sublabel={`${rows.length} joined`}
              folderColor={
                FOLDER_TONES[activity.category]?.back || "#3f3f46"
              }
              frontColor={
                FOLDER_TONES[activity.category]?.front || "#52525b"
              }
              spread={150}
              lift={24}
              items={rows.slice(0, 6).map((e) => {
                const student = stu(e.userId);
                return {
                  label: student ? displayName(student) : "Unknown student",
                  value: String(e.userId),
                };
              })}
              trigger="hover"
              closeOnSelect
              physics
              onSelect={(userId) => {
                const enrollment = rows.find(
                  (r) => String(r.userId) === String(userId),
                );
                const student = stu(
                  enrollment ? enrollment.userId : userId,
                );
                if (student) onSelectStudent({ student, enrollment });
              }}
            />
          </div>
        ))}
      </div>
      {preview && (
        <div className="reg-folder-preview">
          <div>
            <strong>{preview.title}</strong>
            <p className="reg-folder-desc">
              {preview.desc || "No description yet."}
            </p>
          </div>
          <button
            type="button"
            className="tb"
            onClick={() => onSelectActivity(preview)}
          >
            View details →
          </button>
        </div>
      )}
    </section>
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
    { name: "Pending", value: count("Pending"), color: "#d97706" },
    { name: "Accepted", value: count("Accepted"), color: "#177b4b" },
    { name: "Declined", value: count("Declined"), color: "#b5122b" },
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
              {status}
            </button>
          ))}
        </div>
      </div>

      {groups.length ? (
        <div className="reg-folder-board">
          {orderedCategories.map((category) => (
            <CategoryFolderRow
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
