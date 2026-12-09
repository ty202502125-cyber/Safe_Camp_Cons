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
import { CountUp } from "../../components/common/ReactBits.jsx";

function DashTip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="report-tip">
      {label != null && label !== "" && <strong>{label}</strong>}
      {payload.map((entry, index) => (
        <div className="report-tip-row" key={`${entry.dataKey ?? index}-${entry.name ?? ""}`}>
          <span>
            <i style={{ background: entry.color || entry.fill || "var(--c)" }} />
            {entry.name || entry.dataKey}
          </span>
          <b>{entry.value}</b>
        </div>
      ))}
    </div>
  );
}

function ChartLegend({ items }) {
  return (
    <div className="admin-dash-legend">
      {items.map((item) => (
        <span key={item.name}>
          <i style={{ background: item.color }} />
          {item.name}: <b>{item.value}</b>
        </span>
      ))}
    </div>
  );
}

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
    { name: "Active", value: activeStudents.length, color: "#177b4b" },
    { name: "Inactive", value: inactiveCount, color: "#b5122b" },
  ].filter((item) => item.value > 0);

  const requestData = [
    { name: "Pending", value: pendingRows.length, color: "#d97706" },
    { name: "Accepted", value: acceptedRows.length, color: "#177b4b" },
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
    ? Math.round((activities.filter((a) => a.status === "Active").length / activities.length) * 100)
    : 0;
  const rateOverview = [
    {
      key: "Attendance",
      label: `Attendance rate ${attendanceRate}%`,
      progress: attendanceRate,
      color: "linear-gradient(180deg, #7ee8b0 0%, #1f8f4d 100%)",
      value: `${attendanceRate}%`,
    },
    {
      key: "Verification",
      label: `Verification rate ${verificationRate}%`,
      progress: verificationRate,
      color: "linear-gradient(180deg, #a7f3c8 0%, #177b4b 100%)",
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
      accent: "#177b4b",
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

  return (
    <>
      <section className="admin-dash-welcome">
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

      <div className="sa-kpis admin-dash-kpis">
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
              <small>{item.detail}</small>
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

      <Panel
        eyebrow="DEPARTMENT ANALYTICS"
        title="Students & attendance"
        sub={`A quick view of ${me.college} volunteers in your activities.`}
      >
        <div className="admin-dash-analytics">
          <article className="admin-dash-chart-card admin-dash-chart-card--wide">
            <div className="admin-dash-chart-head">
              <h3>Engagement overview</h3>
              <span>Key performance rates</span>
            </div>
            <div className="admin-dash-rate-chart">
              <AnimBarChart items={rateOverview} className="admin-dash-anim-bars" />
              <div className="admin-dash-rate-labels">
                {rateOverview.map((item) => (
                  <div className="admin-dash-rate-label" key={item.key}>
                    <span className="admin-dash-rate-swatch" style={{ background: item.color }} />
                    <span className="admin-dash-rate-name">{item.key}</span>
                    <b className="admin-dash-rate-value">{item.value}</b>
                  </div>
                ))}
              </div>
            </div>
          </article>

          <article className="admin-dash-chart-card admin-dash-chart-card--wide">
            <div className="admin-dash-chart-head">
              <h3>Activity slot fill</h3>
              <span>{fillData.length ? `${fillData.length} activities` : "No slot data"}</span>
            </div>
            {fillData.length ? (
              <div className="admin-dash-fill-chart">
                <AnimBarChart
                  items={fillData.map((item) => ({
                    ...item,
                    color:
                      item.progress >= 100
                        ? "linear-gradient(180deg, #7ee8b0 0%, #177b4b 100%)"
                        : item.progress >= 50
                          ? "linear-gradient(180deg, #9cf5c8 0%, #2fbe6f 100%)"
                          : "linear-gradient(180deg, #f6d487 0%, #d97706 100%)",
                  }))}
                  className="admin-dash-anim-bars"
                />
                <div className="admin-dash-fill-labels">
                  {fillData.map((item) => (
                    <div className="admin-dash-fill-label" key={`${item.name}-${item.label}`} title={item.label}>
                      <span className="admin-dash-fill-name">{item.name}</span>
                      <b>{item.progress}%</b>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="admin-dash-empty">No activity slot data yet.</p>
            )}
          </article>

          <article className="admin-dash-chart-card">
            <div className="admin-dash-chart-head">
              <h3>Student status</h3>
              <span>{students.length} students</span>
            </div>
            {statusData.length ? (
              <>
                <div className="admin-dash-chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={statusData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={52}
                        outerRadius={74}
                        paddingAngle={3}
                        cornerRadius={6}
                        stroke="none"
                        animationDuration={800}
                      >
                        {statusData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <text x="50%" y="47%" textAnchor="middle" dominantBaseline="middle" className="report-pie-total">{students.length}</text>
                      <text x="50%" y="58%" textAnchor="middle" dominantBaseline="middle" className="report-pie-label">students</text>
                      <Tooltip content={<DashTip />} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <ChartLegend items={statusData} />
              </>
            ) : (
              <p className="admin-dash-empty">No students in this college yet.</p>
            )}
          </article>

          <article className="admin-dash-chart-card">
            <div className="admin-dash-chart-head">
              <h3>Activity participation</h3>
              <span>{acceptedRows.length} accepted</span>
            </div>
            {activityData.length ? (
              <>
                <div className="admin-dash-chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={activityData} barGap={3}>
                      <defs>
                        <linearGradient id="adAccepted" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#d7193f" />
                          <stop offset="100%" stopColor="#b5122b" stopOpacity={0.6} />
                        </linearGradient>
                        <linearGradient id="adAttended" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#e09a3c" />
                          <stop offset="100%" stopColor="#d97706" stopOpacity={0.6} />
                        </linearGradient>
                        <linearGradient id="adVerified" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#2fbe6f" />
                          <stop offset="100%" stopColor="#177b4b" stopOpacity={0.6} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="currentColor" strokeOpacity={0.25} />
                      <XAxis dataKey="name" interval={0} tick={{ fontSize: 10, fill: "currentColor" }} axisLine={false} tickLine={false} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "currentColor" }} axisLine={false} tickLine={false} width={30} />
                      <Tooltip content={<DashTip />} cursor={{ fill: "currentColor", fillOpacity: 0.06 }} />
                      <Bar dataKey="Accepted" fill="url(#adAccepted)" radius={[7, 7, 3, 3]} maxBarSize={30} animationDuration={700}>
                        <LabelList dataKey="Accepted" position="top" style={{ fontSize: 10, fontWeight: 700, fill: "currentColor" }} />
                      </Bar>
                      <Bar dataKey="Attended" fill="url(#adAttended)" radius={[7, 7, 3, 3]} maxBarSize={30} animationDuration={700}>
                        <LabelList dataKey="Attended" position="top" style={{ fontSize: 10, fontWeight: 700, fill: "currentColor" }} />
                      </Bar>
                      <Bar dataKey="Verified" fill="url(#adVerified)" radius={[7, 7, 3, 3]} maxBarSize={30} animationDuration={700}>
                        <LabelList dataKey="Verified" position="top" style={{ fontSize: 10, fontWeight: 700, fill: "currentColor" }} />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <ChartLegend
                  items={[
                    { name: "Accepted", value: acceptedRows.length, color: "#b5122b" },
                    { name: "Attended", value: attendedRows.length, color: "#d97706" },
                    { name: "Verified", value: verifiedRows.length, color: "#177b4b" },
                  ]}
                />
              </>
            ) : (
              <p className="admin-dash-empty">No accepted participants yet.</p>
            )}
          </article>

          <article className="admin-dash-chart-card">
            <div className="admin-dash-chart-head">
              <h3>Request pipeline</h3>
              <span>{myEnrollments.length} total</span>
            </div>
            {requestData.length ? (
              <>
                <div className="admin-dash-chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={requestData} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 12 }}>
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="currentColor" strokeOpacity={0.25} />
                      <XAxis type="number" hide allowDecimals={false} />
                      <YAxis type="category" dataKey="name" width={72} tick={{ fontSize: 11, fill: "currentColor" }} axisLine={false} tickLine={false} />
                      <Tooltip content={<DashTip />} cursor={{ fill: "currentColor", fillOpacity: 0.06 }} />
                      <Bar dataKey="value" radius={[0, 8, 8, 0]} barSize={20} animationDuration={700}>
                        {requestData.map((item) => (
                          <Cell key={item.name} fill={item.color} />
                        ))}
                        <LabelList dataKey="value" position="right" style={{ fontSize: 11, fontWeight: 700, fill: "currentColor" }} />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <ChartLegend items={requestData} />
              </>
            ) : (
              <p className="admin-dash-empty">No student requests yet.</p>
            )}
          </article>

          <article className="admin-dash-chart-card">
            <div className="admin-dash-chart-head">
              <h3>Verified hours by activity</h3>
              <span>{verifiedHours} hours</span>
            </div>
            {hoursData.length ? (
              <div className="admin-dash-chart">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={hoursData} barGap={4}>
                    <defs>
                      <linearGradient id="adHours" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#8d5b08" />
                        <stop offset="100%" stopColor="#b07a1e" stopOpacity={0.55} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="currentColor" strokeOpacity={0.25} />
                    <XAxis dataKey="name" interval={0} tick={{ fontSize: 10, fill: "currentColor" }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "currentColor" }} axisLine={false} tickLine={false} width={30} />
                    <Tooltip content={<DashTip />} cursor={{ fill: "currentColor", fillOpacity: 0.06 }} />
                    <Bar dataKey="Hours" fill="url(#adHours)" radius={[7, 7, 3, 3]} maxBarSize={32} animationDuration={700}>
                      <LabelList dataKey="Hours" position="top" style={{ fontSize: 10, fontWeight: 700, fill: "currentColor" }} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="admin-dash-empty">No verified hours yet.</p>
            )}
          </article>
        </div>

        <div className="admin-dash-top">
          <div className="admin-dash-section-head">
            <h3>Most active students</h3>
            <span>Top 5 by verified hours</span>
          </div>
          {topStudents.length ? (
            <div className="admin-dash-student-list">
              {topStudents.map(({ student, attended, hours }, index) => (
                <article className="admin-dash-student-row sa-reveal" style={{ "--i": index }} key={student.id}>
                  <span className={`rp-medal rp-medal-${Math.min(index + 1, 3)}`} aria-hidden="true">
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
                    <b>{displayName(student)}</b>
                    <small>{student.idno}</small>
                  </span>
                  <span className="admin-dash-student-number">
                    <b>{attended}</b>
                    <small>attended</small>
                  </span>
                  <span className="admin-dash-student-number">
                    <b>{hours}</b>
                    <small>hours</small>
                  </span>
                </article>
              ))}
            </div>
          ) : (
            <p className="admin-dash-empty">
              No verified hours yet. Confirm attendance to see your most active
              students here.
            </p>
          )}
        </div>
      </Panel>

      <Panel
        eyebrow="YOUR PROGRAMS"
        title="Activity participation"
        sub="Select an activity to review its participants and available places."
      >
        <div className="admin-dash-activity-list">
          {activities.map((activity, index) => {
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
                style={{ "--i": Math.min(index, 7) }}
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
                  </span>
                  <small>
                    {fmtDate(activity.date)} · {timeRange(activity)} ·{" "}
                    {activity.location}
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
