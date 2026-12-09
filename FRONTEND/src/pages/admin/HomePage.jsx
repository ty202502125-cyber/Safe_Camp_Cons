import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import AnimBarChart from "../../components/common/AnimBarChart.jsx";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Activity01Icon,
  CheckmarkCircle01Icon,
  Clock01Icon,
  HourglassIcon,
  Medal01Icon,
  Ticket01Icon,
  UsersIcon,
} from "@hugeicons/core-free-icons";
import {
  Badge,
  IMG,
  PHOTO,
  Panel,
  accepted,
  displayName,
  fmtDate,
  initials,
  timeRange,
} from "../../shared/appCommon.jsx";
import MagicBento, { MagicBentoCard } from "../../components/analytics/MagicBento.jsx";

const PROGRAM_CATEGORY_ORDER = [
  "Community Service",
  "Environment",
  "Education",
  "Health and Wellness",
];

const PROGRAM_CATEGORY_COLORS = {
  "Community Service": "#b45309",
  Environment: "#315a9b",
  Education: "#2563eb",
  "Health and Wellness": "#b5122b",
};

export default function AdminHomePage({
  me,
  activities,
  enrollments,
  students = [],
  requests,
  loggedHours,
  onCreateActivity,
  onSelectActivity,
  getStatus,
}) {
  const activityIds = new Set(activities.map((activity) => activity.id));
  const myEnrollments = enrollments.filter((e) => activityIds.has(e.actId));
  const acceptedRows = myEnrollments.filter((e) => e.status === "Accepted");
  const pendingRows = myEnrollments.filter((e) => e.status === "Pending");
  const declinedRows = myEnrollments.filter((e) => e.status === "Declined");
  const attendedRows = acceptedRows.filter((e) => e.attended);
  const verifiedRows = acceptedRows.filter((e) => e.verified);
  const verifiedHours = verifiedRows.reduce(
    (sum, e) => sum + Number(e.hours || 0),
    0,
  );

  const activeStudents = students.filter((s) => s.status === "Active");
  const inactiveCount = students.length - activeStudents.length;
  const attendanceRate = acceptedRows.length
    ? Math.round((attendedRows.length / acceptedRows.length) * 100)
    : 0;
  const verificationRate = acceptedRows.length
    ? Math.round((verifiedRows.length / acceptedRows.length) * 100)
    : 0;

  const statusData = [
    { name: "Active", value: activeStudents.length, color: "#315a9b" },
    { name: "Inactive", value: inactiveCount, color: "#b5122b" },
  ].filter((item) => item.value > 0);

  const requestData = [
    { name: "Pending", value: pendingRows.length, color: "#d97706" },
    { name: "Accepted", value: acceptedRows.length, color: "#315a9b" },
    { name: "Declined", value: declinedRows.length, color: "#b5122b" },
  ].filter((item) => item.value > 0);

  const shortName = (title) =>
    title.length > 16 ? `${title.slice(0, 16)}…` : title;

  const activityData = activities
    .map((activity) => {
      const rows = acceptedRows.filter((e) => e.actId === activity.id);
      return {
        name: shortName(activity.title),
        Accepted: rows.length,
        Attended: rows.filter((e) => e.attended).length,
        Verified: rows.filter((e) => e.verified).length,
      };
    })
    .filter((row) => row.Accepted > 0)
    .sort((a, b) => b.Accepted - a.Accepted)
    .slice(0, 6);

  const hoursData = activities
    .map((activity) => ({
      name: shortName(activity.title),
      Hours: verifiedRows
        .filter((e) => e.actId === activity.id)
        .reduce((sum, e) => sum + Number(e.hours || 0), 0),
    }))
    .filter((row) => row.Hours > 0)
    .sort((a, b) => b.Hours - a.Hours)
    .slice(0, 6);

  const fillData = activities
    .map((activity) => {
      const participants = acceptedRows.filter((e) => e.actId === activity.id).length;
      const fill = activity.slots
        ? Math.min(100, Math.round((participants / activity.slots) * 100))
        : 0;
      return {
        label: `${activity.title}: ${participants}/${activity.slots} filled (${fill}%)`,
        name: shortName(activity.title),
        progress: fill,
        participants,
        slots: activity.slots,
      };
    })
    .filter((item) => item.slots > 0)
    .slice(0, 12);

  const requestAcceptanceRate = myEnrollments.length
    ? Math.round((acceptedRows.length / myEnrollments.length) * 100)
    : 0;
  const approvedActivityRate = activities.length
    ? Math.round(
        (activities.filter((a) => a.status === "Active").length / activities.length) *
          100,
      )
    : 0;
  const rateOverview = [
    {
      key: "Attendance",
      label: `Attendance rate ${attendanceRate}%`,
      progress: attendanceRate,
      color: "linear-gradient(180deg, #a9c3ed 0%, #315a9b 100%)",
      value: `${attendanceRate}%`,
    },
    {
      key: "Verification",
      label: `Verification rate ${verificationRate}%`,
      progress: verificationRate,
      color: "linear-gradient(180deg, #c6d5ef 0%, #405a78 100%)",
      value: `${verificationRate}%`,
    },
    {
      key: "Accepted requests",
      label: `Request acceptance ${requestAcceptanceRate}%`,
      progress: requestAcceptanceRate,
      color: "linear-gradient(180deg, #f6d487 0%, #d97706 100%)",
      value: `${requestAcceptanceRate}%`,
    },
    {
      key: "Approved activities",
      label: `Approved activities ${approvedActivityRate}%`,
      progress: approvedActivityRate,
      color: "linear-gradient(180deg, #f29b9b 0%, #b5122b 100%)",
      value: `${approvedActivityRate}%`,
    },
  ];

  const topStudents = activeStudents
    .map((student) => {
      const rows = verifiedRows.filter((e) => e.userId === student.id);
      return {
        student,
        attended: attendedRows.filter((e) => e.userId === student.id).length,
        hours: rows.reduce((sum, e) => sum + Number(e.hours || 0), 0),
      };
    })
    .filter((row) => row.hours > 0)
    .sort((a, b) => b.hours - a.hours)
    .slice(0, 5);

  const topHours = topStudents[0]?.hours ?? 0;

  const programGroups = (() => {
    const grouped = new Map();
    activities.forEach((activity, index) => {
      const category = activity.category || "Uncategorized";
      if (!grouped.has(category)) grouped.set(category, []);
      grouped.get(category).push({ activity, index });
    });
    const rank = (category) => {
      const known = PROGRAM_CATEGORY_ORDER.indexOf(category);
      return known === -1 ? PROGRAM_CATEGORY_ORDER.length : known;
    };
    return [...grouped.entries()]
      .sort(
        ([a], [b]) => rank(a) - rank(b) || a.localeCompare(b),
      )
      .map(([category, items]) => ({
        category,
        items: [...items].sort((x, y) =>
          String(x.activity.date || "").localeCompare(
            String(y.activity.date || ""),
          ),
        ),
      }));
  })();

  // Entrance animation delays
  const stagDelay = (index) => `${index * 0.08}s`;

  const stats = [
    {
      label: "My activities",
      value: activities.length,
      detail: "Posted by your office",
      key: "activities",
      icon: Activity01Icon,
      accent: "#2a7f8f",
    },
    {
      label: "Awaiting approval",
      value: activities.filter((activity) => activity.status === "Pending").length,
      detail: "Sent to Super Admin",
      key: "pending-activities",
      icon: HourglassIcon,
      accent: "#d7193f",
    },
    {
      label: "Student requests",
      value: requests.length,
      detail: "Waiting for your reply",
      key: "requests",
      icon: Ticket01Icon,
      accent: "#b07a1e",
    },
    {
      label: "Hours logged",
      value: loggedHours,
      detail: "Across your activities",
      key: "hours",
      icon: Clock01Icon,
      accent: "#8d5b08",
    },
    {
      label: "Active students",
      value: activeStudents.length,
      detail: `in ${me.college}`,
      key: "students",
      icon: UsersIcon,
      accent: "#4a7fc9",
    },
    {
      label: "Attendance rate",
      value: attendanceRate,
      suffix: "%",
      detail: "of accepted participants",
      key: "attendance",
      icon: CheckmarkCircle01Icon,
      accent: "#315a9b",
      progress: attendanceRate,
    },
    {
      label: "Verified rate",
      value: verificationRate,
      suffix: "%",
      detail: "hours confirmed",
      key: "verified",
      icon: Medal01Icon,
      accent: "#9a63b8",
      progress: verificationRate,
    },
  ];

  const ChartLegend = ({ items }) => (
    <div className="admin-dash-legend">
      {items.map((item) => (
        <span key={item.name}>
          <i style={{ background: item.color }} />
          {item.name}: <b>{item.value}</b>
        </span>
      ))}
    </div>
  );

  const AdminChartTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
      <div className="admin-chart-tooltip">
        {label && <strong>{label}</strong>}
        {payload.map((entry) => (
          <div key={entry.dataKey || entry.name}>
            <span>
              <i style={{ background: entry.color || entry.fill }} />
              {entry.name || entry.dataKey}
            </span>
            <b>{entry.value}</b>
          </div>
        ))}
      </div>
    );
  };

  return (
    <>
      <style>{`
        .admin-dash-legend span {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          font-size: 12px;
          color: var(--muted);
        }
        .admin-dash-legend i {
          width: 12px;
          height: 12px;
          border-radius: 50%;
          flex-shrink: 0;
        }
        .admin-chart-tooltip {
          position: absolute;
          background: var(--card);
          border: 1px solid var(--line);
          border-radius: 8px;
          padding: 8px 12px;
          font-size: 12px;
          z-index: 10;
          min-width: 140px;
        }
        .admin-chart-tooltip strong {
          display: block;
          margin-bottom: 4px;
          font-size: 13px;
          color: var(--ink);
        }
        .admin-dash-chart-card .admin-dash-chart-head h3 {
          font-size: 14px;
          font-weight: 600;
          color: var(--ink);
          margin-bottom: 4px;
        }
        .admin-dash-chart-card .admin-dash-chart-head span {
          font-size: 12px;
          color: var(--muted);
        }
        .admin-dash-empty {
          padding: 20px;
          text-align: center;
          color: var(--muted);
        }
        .admin-dash-top-empty {
          padding: 20px;
          text-align: center;
          color: var(--muted);
        }
        .admin-dash-section-head {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 12px;
        }
        .admin-dash-section-head-meta {
          font-size: 12px;
          color: var(--muted);
        }
        .admin-dash-student-row {
          display: flex;
          align-items: center;
          padding: 10px 0;
          border-bottom: 1px solid var(--line);
          transition: background 0.15s ease;
        }
        .admin-dash-student-row:hover {
          background: var(--soft);
        }
        .admin-dash-student-row.is-first {
          padding-top: 0;
        }
      `}</style>

      <section
        className="admin-dash-welcome"
        style={{
          animation: "fadeSlideUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards",
        }}
      >
        <style>{`
          @keyframes fadeSlideUp {
            from {
              opacity: 0;
              transform: translateY(20px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }
        `}</style>
        <div>
          <span className="eyebrow">ADMIN DASHBOARD</span>
          <h2>Welcome, {me.first}.</h2>
          <p>
            Create volunteer activities, accept student requests, and confirm
            attendance to log hours.
          </p>
        </div>
        <button type="button" className="btn sm" onClick={onCreateActivity}>
          Create an activity
        </button>
      </section>

      <MagicBento
        className="magic-bento--admin"
        items={stats.map((item, i) => ({
          label: item.label,
          value: item.value,
          hint: item.detail,
          visual:
            item.key === "hours" || item.key === "requests"
              ? "bars"
              : item.key === "pending-activities"
              ? "funnel"
              : "chart",
          tone:
            item.key === "verified"
              ? "ok"
              : item.key === "hours"
              ? "gold"
              : "rose",
        }))}
      />

      <Panel
        eyebrow="DEPARTMENT ANALYTICS"
        title="Students & attendance"
        sub={`A quick view of ${me.college} volunteers in your activities.`}
      >
        <MagicBento className="magic-bento--analytics">
          <MagicBentoCard className="admin-dash-chart-card" tone="ok">
            <div className="admin-dash-chart-head">
              <h3>Student status</h3>
              <span>{students.length} students</span>
            </div>
            {statusData.length ? (
              <>
                <div className="admin-dash-chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart
                      dataKey="value"
                      dataKey="value"
                      dataKey="name"
                      outerRadius={74}
                      innerRadius={52}
                      animationDuration={800}
                    >
                      {statusData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <ChartLegend items={statusData} />
              </>
            ) : (
              <p className="admin-dash-empty">No students in this college yet.</p>
            )}
          </MagicBentoCard>

          <MagicBentoCard className="admin-dash-chart-card" tone="rose">
            <div className="admin-dash-chart-head">
              <h3>Activity participation</h3>
              <span>{acceptedRows.length} accepted</span>
            </div>
            {activityData.length ? (
              <>
                <div className="admin-dash-chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={activityData} barGap={2}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="name" interval={0} tick={{ fontSize: 10 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                      <Tooltip content={<AdminChartTooltip />} />
                      <Bar dataKey="Accepted" fill="#b5122b" radius={[5, 5, 0, 0]} />
                      <Bar dataKey="Attended" fill="#d97706" radius={[5, 5, 0, 0]} />
                      <Bar dataKey="Verified" fill="#315a9b" radius={[5, 5, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <ChartLegend
                  items={[
                    { name: "Accepted", value: acceptedRows.length, color: "#b5122b" },
                    { name: "Attended", value: attendedRows.length, color: "#d97706" },
                    { name: "Verified", value: verifiedRows.length, color: "#315a9b" },
                  ]}
                />
              </>
            ) : (
              <p className="admin-dash-empty">No accepted participants yet.</p>
            )}
          </MagicBentoCard>

          <MagicBentoCard className="admin-dash-chart-card" tone="gold">
            <div className="admin-dash-chart-head">
              <h3>Request pipeline</h3>
              <span>{myEnrollments.length} total</span>
            </div>
            {requestData.length ? (
              <>
                <div className="admin-dash-chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={requestData} layout="vertical" margin={{ left: 12 }}>
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                      <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10 }} />
                      <YAxis type="category" dataKey="name" width={70} tick={{ fontSize: 10 }} />
                      <Tooltip content={<AdminChartTooltip />} />
                      <Bar dataKey="value" radius={[0, 5, 5, 0]}>
                        {requestData.map((item) => (
                          <Cell key={item.name} fill={item.color} />
                        ))}
                      </Bar>
                      <LabelList
                        dataKey="value"
                        position="right"
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          fill: "currentColor",
                        }}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <ChartLegend items={requestData} />
              </>
            ) : (
              <p className="admin-dash-empty">No student requests yet.</p>
            )}
          </MagicBentoCard>

          <MagicBentoCard className="admin-dash-chart-card" tone="ok">
            <div className="admin-dash-chart-head">
              <h3>Verified hours by activity</h3>
              <span>{verifiedHours} hours</span>
            </div>
            {hoursData.length ? (
              <>
                <div className="admin-dash-chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={hoursData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="name" interval={0} tick={{ fontSize: 10 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                      <Tooltip content={<AdminChartTooltip />} />
                      <Bar dataKey="Hours" fill="#701426" radius={[5, 5, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </>
            ) : (
              <p className="admin-dash-empty">No verified hours yet.</p>
            )}
          </MagicBentoCard>
        </MagicBento>

        <MagicBento className="magic-bento--analytics-single">
          <MagicBentoCard className="admin-dash-top" tone="muted">
            <div className="admin-dash-section-head">
              <h3>Most active students</h3>
              <span className="admin-dash-section-head-meta">
                Top 5 by verified hours
              </span>
            </div>
            {topStudents.length ? (
              <div className="admin-dash-student-list">
                {topStudents.map(({ student, attended, hours }, index) => (
                  <article
                    className={`admin-dash-student-row sa-reveal${
                      index === 0 ? " is-first" : ""
                    }`}
                    style={{ "--i": stagDelay(index) }}
                    key={student.id}
                  >
                    <span
                      className={`rp-medal rp-medal-${Math.min(index + 1, 3)}`}
                      aria-hidden="true"
                    >
                      {index + 1}
                    </span>
                    <span className="admin-dash-avatar">
                      {student.avatarData ? (
                        <img src={student.avatarData} alt="" />
                      ) : (
                        initials(student)
                      )}
                    </span>
                    <span className="admin-dash-student-name">
                      <b>
                        <span className="reg-sr-only">
                          Rank {index + 1}: </span
                        >
                        {displayName(student)}
                      </b>
                      <small>{student.idno}</small>
                    </span>
                    <span className="admin-dash-student-bar" aria-hidden="true">
                      <span
                        style={{
                          width:
                            topHours
                              ? Math.max(
                                  8,
                                  Math.round((hours / topHours) * 100),
                                )
                              : 0,
                        }}
                      />
                    </span>
                  <span className="admin-dash-student-number admin-dash-student-number--attended">
                    <b>{attended}</b>
                    <small>attended</small>
                  </span>
                  <span className="admin-dash-student-number admin-dash-student-number--hours">
                    <b>{hours}</b>
                    <small>hours</small>
                  </span>
                </article>
              ))}
              </div>
            ) : (
              <div className="admin-dash-top-empty">
                <span className="admin-dash-top-empty-icon" aria-hidden="true">
                  <HugeiconsIcon icon={Medal01Icon} size={20} strokeWidth={1.8} />
                </span>
                <strong>No verified hours yet</strong>
                <p>
                  Confirm attendance for an activity to see your most active
                  students here.
                </p>
              </div>
            )}
          </MagicBentoCard>
        </MagicBento>
      </Panel>

      <Panel
        eyebrow="YOUR PROGRAMS"
        title="Activity participation"
        sub="Activities grouped by category — select one to review its participants and available places."
      >
        <div className="admin-dash-activity-list">
          {programGroups.map(({ category, items }) => (
            <section
              key={category}
              className="admin-dash-program-group"
              style={{
                "--cat": PROGRAM_CATEGORY_COLORS[category] || "#8494a7",
              }}
              aria-label={`${category} activities`}
            >
              <div className="admin-dash-program-head">
                <span className="admin-dash-program-dot" aria-hidden="true" />
                <h4>{category}</h4>
                <span className="admin-dash-program-count">
                  {items.length}{" "}{items.length === 1 ? "activity" : "activities"}
                </span>
              </div>
              <div className="admin-dash-program-items">
                {items.map(({ activity, index }) => {
                  const participants = accepted(myEnrollments, activity);
                  const verified = myEnrollments.filter(
                    (e) => e.actId === activity.id && e.verified,
                  ).length;
                  const available = Math.max(activity.slots - participants, 0);
                  const fill = activity.slots
                    ? Math.min(100, Math.round((participants / activity.slots) * 100))
                    : 0;
                  const photo =
                    activity.images?.[0] ||
                    activity.image ||
                    PHOTO[activity.category] ||
                    IMG.campus;

                  return (
                    <button
                      key={activity.id}
                      type="button"
                      className="admin-dash-activity sa-reveal"
                      style={{ "--i": stagDelay(index) }}
                      aria-label={`${activity.title} — ${category}${activity.mandatory ? ", mandatory" : ""}`}
                      onClick={() => onSelectActivity(activity)}
                    >
                      <span
                        className="admin-dash-activity-cover"
                        style={{ backgroundImage: `url(${photo})` }}
                      />
                      <span className="admin-dash-activity-main">
                        <span className="admin-dash-activity-head">
                          <b>{activity.title}</b>
                          <Badge s={getStatus(activity)} />
                          <span className="admin-dash-activity-cat">
                            <i aria-hidden="true" />{category}
                          </span>
                          {activity.mandatory && (
                            <span className="admin-dash-activity-cat admin-dash-activity-cat--mandatory">
                              Mandatory
                            </span>
                          )}
                        </span>
                        <small>
                          {fmtDate(activity.date)} · {timeRange(activity)} ·{" "}{activity.location}
                        </small>
                        <span className="admin-dash-activity-bar">
                          <i style={{ width: `${fill}%` }} />
                        </span>
                      </span>
                      <span className="admin-dash-activity-metrics">
                        <span>
                          <strong>{participants}</strong>
                          <small>participants</small>
                        </span>
                        <span>
                          <strong>{available}</strong>
                          <small>slots open</small>
                        </span>
                        <span>
                          <strong>{verified}</strong>
                          <small>verified</small>
                        </span>
                        <span className="admin-dash-activity-link">View details</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
          {activities.length === 0 && (
            <p className="admin-dash-empty">
              Create an activity to begin tracking participants.
            </p>
          )}
        </div>
      </Panel>
    </>
  );
}
