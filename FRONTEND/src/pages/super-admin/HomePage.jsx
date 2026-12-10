import { useState } from "react";
import { motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Analytics02Icon,
  ArrowRight01Icon,
  BellDotIcon,
  Building02Icon,
  Calendar02Icon,
  CancelCircleIcon,
  CheckmarkCircle01Icon,
  Clock01Icon,
  EyeIcon,
  HourglassIcon,
  Medal01Icon,
} from "@hugeicons/core-free-icons";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { IMG, PHOTO, Panel, accepted } from "../../shared/appCommon.jsx";
import SwipeRow from "../../components/common/SwipeRow.jsx";
import {
  Badge,
  activityStatus,
  eventPhase,
  fmtDate,
  fullName,
  periodLabel,
  registrationLabel,
  registrationState,
  timeRange,
} from "../../utils/appUtils.jsx";
import { BlurText, CountUp } from "../../components/common/ReactBits.jsx";
import { MemoLinks } from "../../components/common/MemoLinks.jsx";
import ActivityTerrain from "../../components/common/ActivityTerrain.jsx";
import CardStack from "../../components/common/CardStack.jsx";
import MagicBento, { MagicBentoCard } from "../../components/analytics/MagicBento.jsx";

const MONTHS = (() => {
  const now = new Date();
  return Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1);
    return {
      key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`,
      label: date.toLocaleString("en-US", { month: "short" }),
    };
  });
})();

const pct = (value, total) =>
  total ? Math.round((Number(value) / Number(total)) * 100) : 0;
const fmtCount = (value) => Number(value || 0).toLocaleString();
const monthKey = (value) =>
  typeof value === "string" && value.length >= 7 ? value.slice(0, 7) : "";

function Highlight({ icon, accent, label, value, suffix = "", detail, progress, index = 0 }) {
  const tone = ["rose", "mute", "gold", "ok"][index] ?? "mute";
  return (
    <MagicBentoCard className={`ov-highlight ov-${tone}`} tone={tone === "mute" ? "muted" : tone}>
      <span className="ov-highlight-label">{label}</span>
      <strong className="ov-highlight-value">{value}{suffix}</strong>
      <span className="ov-highlight-detail">{detail}</span>
      {progress !== undefined && (
        <div className="sa-kpi-progress" aria-hidden="true">
          <span className="report-mini-bar">
            <span style={{ width: `${Math.min(100, Math.max(0, progress))}%` }} />
          </span>
          <small>{Math.round(progress)}%</small>
        </div>
      )}
    </MagicBentoCard>
  );
}

function Sparkline({ points }) {
  const data = points.map((point) => ({ month: point.label, hours: point.hours }));
  return (
    <div className="ov-spark-chart" role="img" aria-label="Verified service hours over the last six months">
      <ResponsiveContainer width="100%" height={190}>
        <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
          <defs>
            <linearGradient id="ovTrendFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#315a9b" stopOpacity={0.3} />
              <stop offset="100%" stopColor="#315a9b" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} strokeDasharray="3 6" stroke="currentColor" strokeOpacity={0.25} />
          <XAxis dataKey="month" tick={{ fontSize: 11, fill: "currentColor" }} axisLine={false} tickLine={false} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "currentColor" }} axisLine={false} tickLine={false} width={34} />
          <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} labelStyle={{ fontWeight: 700 }} />
          <Area type="monotone" dataKey="hours" name="Verified hours" stroke="#315a9b" strokeWidth={2.5} fill="url(#ovTrendFill)" dot={false} activeDot={{ r: 4, strokeWidth: 0 }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

function FunnelRow({ label, value, max, tone, index = 0 }) {
  return (
    <div className="ov-funnel-row sa-reveal" style={{ "--i": index }}>
      <span className="ov-funnel-label">{label}</span>
      <div className="ov-funnel-track">
        <i
          className={`ov-funnel-fill ov-funnel-${tone}`}
          style={{ width: `${(value / max) * 100}%` }}
        />
      </div>
      <strong>
        <CountUp value={value} />
      </strong>
    </div>
  );
}

export function PendingActivityTable({
  list,
  users,
  onDecide,
  onToggleMandatory,
  clockNow,
}) {
  const [selected, setSelected] = useState(null);
  function owner(activity) {
    return users.find((user) => user.id === activity.by);
  }

  return (
    <>
      {list.length > 0 && (
        <p className="sw-hint">
          Swipe a request left to reveal its actions — tap to review, approve,
          or reject. Swipe all the way to approve instantly.
        </p>
      )}
      {list.length ? (
        <div className="sw-list">
          {list.map((activity) => {
            const requester = owner(activity);
            return (
              <motion.div
                key={activity.id}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                transition={{ duration: 0.15 }}
                style={{
                  marginBottom: 10,
                  boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
                  borderRadius: 16,
                  background: "var(--card)",
                  overflow: "hidden",
                }}
              >
              <SwipeRow
                index={activity.id}
                actions={[
                  {
                    id: "approve",
                    label: "Approve",
                    icon: <HugeiconsIcon icon={CheckmarkCircle01Icon} size={20} />,
                  },
                  {
                    id: "review",
                    label: "Review",
                    icon: <HugeiconsIcon icon={EyeIcon} size={20} />,
                    color: "#7c3aed",
                  },
                  {
                    id: "reject",
                    label: "Reject",
                    icon: <HugeiconsIcon icon={CancelCircleIcon} size={20} color="#f3b7be" />,
                  },
                ]}
                onAction={(action) => {
                  if (action.id === "review") setSelected(activity);
                  else if (action.id === "approve") onDecide(activity.id, "Open");
                  else if (action.id === "reject") onDecide(activity.id, "Rejected");
                }}
                onCommit={() => onDecide(activity.id, "Open")}
                actionColor="#d97706"
                drawerColor="#3f3f46"
                rowColor="var(--card)"
                textColor="var(--ink)"
                height={78}
                radius={16}
                actionWidth={84}
                direction="left"
                drawer="all"
                fullSwipe
                style={{ marginBottom: 10 }}
              >
                <button
                  type="button"
                  className="sw-row-main"
                  onClick={() => setSelected(activity)}
                  aria-label={`Review ${activity.title}`}
                >
                  <span
                    className="sw-thumb"
                    aria-hidden="true"
                    style={{
                      backgroundImage: `url(${activity.images?.[0] || activity.image || PHOTO[activity.category] || IMG.campus})`,
                    }}
                  />
                  <span className="sw-text">
                    <strong>{activity.title}</strong>
                    <small>
                      {activity.category}
                      {requester
                        ? ` · ${requester.first || ""} ${requester.last || ""}`.trimEnd()
                        : ""}
                    </small>
                  </span>
                  <span className="sw-meta">
                    {activity.date} · {activity.time}
                    <small>{activity.location}</small>
                  </span>
                  <span className="sw-slots">
                    {activity.hours} h<small>{activity.slots} slots</small>
                  </span>
                </button>
              </SwipeRow>
            </motion.div>
          );
          })}
        </div>
      ) : (
        <div className="report-empty">
          No pending requests. You&apos;re all caught up.
        </div>
      )}
      {selected && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setSelected(null);
        }}>
          <section className="card activity-modal" role="dialog" aria-modal="true" aria-labelledby="approval-title">
            <div className="ph">
              <div><span className="eb">PENDING APPROVAL</span><h2 id="approval-title">{selected.title}</h2></div>
              <button type="button" className="tb" onClick={() => setSelected(null)}>Close</button>
            </div>
            <p className="modal-description">{selected.desc || "No event description was provided."}</p>
            <div className="detail-grid">
              <span><b>Category</b>{selected.category || "Not provided"}</span>
              <span><b>Academic period</b>{periodLabel(selected)}</span>
              <span><b>Requirement</b>{selected.mandatory ? <Badge s="Mandatory" /> : "Optional"}</span>
              <span><b>Current phase</b><Badge s={eventPhase(selected, clockNow)} /></span>
              <span><b>Pre-registration</b>{registrationLabel(selected)}</span>
              <span><b>Registration status</b>{registrationState(selected, clockNow).label}</span>
              <span><b>Requested by</b>{owner(selected) ? fullName(owner(selected)) : "Not available"}</span>
              <span><b>Office / college</b>{owner(selected)?.college || "Not available"}</span>
              <span><b>Contact email</b>{owner(selected)?.email || "Not available"}</span>
              <span><b>Date and time</b>{selected.date || "Date not set"} · {selected.time || "Time not set"}</span>
              <span><b>Location</b>{selected.location || "Not provided"}</span>
              <span><b>Service hours</b>{selected.hours ?? "Not provided"} hours</span>
              <span><b>Available slots</b>{selected.slots ?? "Not provided"}</span>
              <span className="w"><b>Eligible colleges</b>{selected.colleges?.length ? selected.colleges.join(", ") : "All eligible colleges"}</span>
            </div>
            <MemoLinks memo={selected.memo} />
            <div className="row" style={{ justifyContent: "flex-end", gap: 10 }}>
              {onToggleMandatory && (
                <button type="button" className="tb" onClick={() => onToggleMandatory(selected)}>
                  {selected.mandatory ? "Make optional" : "Mark mandatory"}
                </button>
              )}
              <button type="button" className="btn out sm" onClick={() => { onDecide(selected.id, "Rejected"); setSelected(null); }}>Reject request</button>
              <button type="button" className="btn sm" onClick={() => { onDecide(selected.id, "Open"); setSelected(null); }}>Approve activity</button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}

export default function SuperAdminHomePage({
  users,
  activities,
  enrollments = [],
  organizations = [],
  academicYears = [],
  pending,
  adminCount,
  studentCount,
  totalHours,
  onNavigate,
  onDecide,
  onToggleMandatory,
  onSelectActivity,
  clockNow,
}) {
  const [topRecentId, setTopRecentId] = useState(null);
  const activeYear = academicYears.find((year) => year.status === "Active");
  const verified = enrollments.filter((entry) => entry.attended && entry.verified);
  const studentsById = new Map(users.map((user) => [user.id, user]));
  const activeColleges = organizations.filter(
    (org) => org.type === "College" && org.status === "Active",
  );
  const staffedColleges = activeColleges.filter((org) =>
    users.some(
      (user) =>
        user.role === "Admin" &&
        user.status === "Active" &&
        user.college === org.name,
    ),
  );

  const mandatoryIds = new Set(
    activities.filter((activity) => activity.mandatory).map((activity) => activity.id),
  );
  const mandatoryEnrollments = enrollments.filter(
    (entry) =>
      mandatoryIds.has(entry.actId) && entry.status === "Accepted",
  );
  const mandatoryDone = mandatoryEnrollments.filter(
    (entry) => entry.attended && entry.verified,
  ).length;
  const activityById = new Map(activities.map((activity) => [String(activity.id), activity]));
  const verifiedByDay = new Map();
  for (const enrollment of verified) {
    const date = activityById.get(String(enrollment.actId))?.date?.slice?.(0, 10);
    if (date) verifiedByDay.set(date, (verifiedByDay.get(date) || 0) + 1);
  }
  const terrainDays = [...verifiedByDay.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, count]) => ({ date, count }));
  const terrainData = terrainDays.length ? terrainDays.map((row) => row.count) : [0];
  const terrainEndDate = terrainDays.at(-1)?.date || new Date().toISOString().slice(0, 10);

  const pipeline = [
    { label: "Requested", value: activities.filter((a) => a.status === "Pending").length, tone: "muted" },
    {
      label: "Published",
      value: activities.filter((a) => ["Open", "Ongoing", "Completed"].includes(a.status)).length,
      tone: "gold",
    },
    {
      label: "Ongoing",
      value: activities.filter((a) => a.status === "Ongoing").length,
      tone: "gold",
    },
    {
      label: "Completed",
      value: activities.filter(
        (a) => a.status === "Completed" || activityStatus(a) === "Completed",
      ).length,
      tone: "ok",
    },
  ];
  const maxPipeline = Math.max(1, ...pipeline.map((step) => step.value));

  const trend = MONTHS.map((month) => ({
    ...month,
    hours: verified
      .filter(
        (entry) =>
          monthKey(entry.logDate || entry.verifiedAt || entry.submittedAt) === month.key,
      )
      .reduce((sum, entry) => sum + Number(entry.hours || 0), 0),
  }));
  const trendTotal = trend.reduce((sum, month) => sum + month.hours, 0);
  const maxHours = Math.max(1, ...trend.map((month) => month.hours));

  const hoursByCollege = new Map();
  verified.forEach((entry) => {
    const college = studentsById.get(entry.userId)?.college;
    if (!college) return;
    hoursByCollege.set(
      college,
      (hoursByCollege.get(college) || 0) + Number(entry.hours || 0),
    );
  });
  const collegeLeaders = [...hoursByCollege.entries()]
    .map(([name, hours]) => ({ name, hours }))
    .sort((a, b) => b.hours - a.hours)
    .slice(0, 5);
  const maxCollegeHours = Math.max(1, ...collegeLeaders.map((row) => row.hours));

  const recent = activities
    .slice()
    .sort((a, b) =>
      String(b.createdAt || b.date || "").localeCompare(
        String(a.createdAt || a.date || ""),
      ),
    )
    .slice(0, 5);
  const topRecent =
    recent.find((activity) => activity.id === topRecentId) || recent[0];

  return (
    <>
      <section className="ov-hero ov-hero-banner" aria-label="Overview">
        <div className="ov-hero-main">
          <span className="eyebrow">SUPER ADMIN OVERVIEW</span>
          <h2>
            <BlurText text="Oversee every service, everywhere." />
          </h2>
          <p>
            Review activity requests, manage academic periods, and track
            volunteer impact across WMSU from one place.
          </p>
          <div className="ov-hero-meta">
            <span className="ov-meta-chip">
              <HugeiconsIcon icon={Calendar02Icon} size={14} strokeWidth={2} aria-hidden="true" />
              {activeYear
                ? `${activeYear.year} · ${activeYear.semester}`
                : "No active academic period"}
            </span>
            <span className={`ov-meta-chip${pending.length ? " is-alert" : ""}`}>
              <HugeiconsIcon icon={HourglassIcon} size={14} strokeWidth={2} aria-hidden="true" />
              <span>
                <strong>
                  <CountUp value={pending.length} />
                </strong>{" "}
                awaiting review
              </span>
            </span>
          </div>
          <div className="ov-hero-actions">
            <button
              type="button"
              className="btn sm"
              onClick={() => onNavigate("Approvals")}
            >
              Review requests
              <HugeiconsIcon icon={ArrowRight01Icon} size={15} strokeWidth={2.2} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="btn out sm"
              onClick={() => onNavigate("Reports & Analytics")}
            >
              <HugeiconsIcon icon={Analytics02Icon} size={15} strokeWidth={2} aria-hidden="true" />
              Open analytics
            </button>
          </div>
        </div>
        <div className="ov-hero-queue ov-queue-card">
          <div className="ov-queue-head">
            <h3>
              <HugeiconsIcon icon={BellDotIcon} size={16} strokeWidth={2} aria-hidden="true" />
              Awaiting approval
            </h3>
            <span className={`ov-queue-count${pending.length ? " is-hot" : ""}`}>
              <CountUp value={pending.length} />
            </span>
          </div>
          {pending.length ? (
            <ul className="ov-queue-list">
              {pending.slice(0, 3).map((activity, qi) => {
                const owner = users.find((user) => user.id === activity.by);
                return (
                  <li key={activity.id}>
                    <button
                      type="button"
                      className="ov-queue-item sa-reveal"
                      style={{ "--i": qi }}
                      onClick={() => onNavigate("Approvals")}
                    >
                      <span className="ov-queue-num" aria-hidden="true">
                        {qi + 1}
                      </span>
                      <span className="ov-queue-text">
                        <span className="ov-queue-title">{activity.title}</span>
                        <span className="ov-queue-sub">
                          {owner?.college || activity.category || "Office not set"}{" "}
                          · {fmtDate(activity.date)}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="ov-queue-calm">
              <HugeiconsIcon icon={CheckmarkCircle01Icon} size={18} strokeWidth={2} aria-hidden="true" />
              <span>
                <strong>All caught up.</strong>
                No pending requests right now.
              </span>
            </p>
          )}
          <button
            type="button"
            className="tb ov-queue-all"
            onClick={() => onNavigate("Approvals")}
          >
            Open approvals
            <HugeiconsIcon icon={ArrowRight01Icon} size={14} strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>
      </section>

      <MagicBento className="ov-highlights magic-bento--overview" aria-label="Key highlights">
        <Highlight
          index={0}
          icon={HourglassIcon}
          accent="#d7193f"
          label="Pending approvals"
          value={pending.length}
          detail="Activity requests waiting for a decision"
        />
        <Highlight
          index={1}
          icon={Building02Icon}
          accent="#4a7fc9"
          label="College coverage"
          value={staffedColleges.length}
          suffix={`/${activeColleges.length}`}
          detail="Active colleges with an Admin account"
          progress={pct(staffedColleges.length, activeColleges.length)}
        />
        <Highlight
          index={2}
          icon={Clock01Icon}
          accent="#b07a1e"
          label="Verified hours"
          value={totalHours}
          detail={`${verified.length} verified attendance records`}
        />
        <Highlight
          index={3}
          icon={Medal01Icon}
          accent="#405a78"
          label="Mandatory completion"
          value={pct(mandatoryDone, mandatoryEnrollments.length)}
          suffix="%"
          detail={`${mandatoryDone}/${mandatoryEnrollments.length} required activities completed`}
          progress={pct(mandatoryDone, mandatoryEnrollments.length)}
        />
      </MagicBento>

      <motion.section
        className="ov-command-bar"
        aria-label="Quick actions"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42, ease: "easeOut" }}
      >
        <div className="ov-command-copy">
          <span className="ov-command-kicker">CONTROL ROOM</span>
          <strong>Keep campus service moving.</strong>
          <span>{activeColleges.length} active colleges · {activities.length} total activities</span>
        </div>
        <div className="ov-command-actions">
          <button type="button" className="ov-command-action is-primary" onClick={() => onNavigate("Approvals")}>
            <HugeiconsIcon icon={BellDotIcon} size={16} strokeWidth={2} aria-hidden="true" />
            <span>Review approvals</span>
            <b>{pending.length}</b>
          </button>
          <button type="button" className="ov-command-action" onClick={() => onNavigate("Monitoring")}>
            <HugeiconsIcon icon={EyeIcon} size={16} strokeWidth={2} aria-hidden="true" />
            <span>Open monitoring</span>
          </button>
          <button type="button" className="ov-command-action" onClick={() => onNavigate("Reports & Analytics")}>
            <HugeiconsIcon icon={Analytics02Icon} size={16} strokeWidth={2} aria-hidden="true" />
            <span>View analytics</span>
          </button>
        </div>
      </motion.section>

      <section className="ov-activity-rings ov-campus-terrain card" aria-label="Overview analytics">
        <div className="ov-campus-terrain-head">
          <div>
            <p className="ov-campus-terrain-kicker">CAMPUS ANALYTICS</p>
            <h2>Daily verified participation</h2>
            <p>Drag the terrain to inspect verified participation by activity date.</p>
          </div>
        </div>
        <div className="campus-analytics-summary" aria-label="Campus Analytics summary">
          <div><span>Coverage</span><strong>{fmtCount(staffedColleges.length)} <small>of {fmtCount(activeColleges.length)} colleges</small></strong><em>{pct(staffedColleges.length, activeColleges.length)}%</em></div>
          <div><span>Verified</span><strong>{fmtCount(verified.length)} <small>of {fmtCount(enrollments.length)} records</small></strong><em>{pct(verified.length, enrollments.length)}%</em></div>
          <div><span>Mandatory</span><strong>{fmtCount(mandatoryDone)} <small>of {fmtCount(mandatoryEnrollments.length)} done</small></strong><em>{pct(mandatoryDone, mandatoryEnrollments.length)}%</em></div>
        </div>
        <ActivityTerrain
          title="Verified participation"
          data={terrainData}
          endDate={terrainEndDate}
          className="ov-campus-terrain-widget"
        />
      </section>

      <div className="ov-grid">
        <Panel
          eyebrow="ACTIVITY PIPELINE"
          title="From request to impact"
          sub="How activities move through review, publication and completion."
          className="ov-panel"
        >
          <div className="ov-funnel">
            {pipeline.map((step, index) => (
              <FunnelRow
                key={step.label}
                {...step}
                max={maxPipeline}
                index={index}
              />
            ))}
          </div>
          <div className="ov-funnel-foot">
            <span>
              <strong>{adminCount}</strong> Admin {adminCount === 1 ? "account" : "accounts"}
            </span>
            <span>
              <strong>{studentCount}</strong> registered students
            </span>
            <span>
              <strong>{activities.length}</strong> total activities
            </span>
          </div>
        </Panel>

        <Panel
          eyebrow="SERVICE HOURS"
          title="Verified hours trend"
          sub="Attendance verified by coordinators over the last six months."
          className="ov-panel"
          action={<span className="ov-trend-total">{trendTotal} h</span>}
        >
          <Sparkline points={trend} />
          <div className="ov-trend-list">
            {trend
              .slice()
              .reverse()
              .slice(0, 3)
              .map((month) => (
                <div key={month.key}>
                  <span>{month.label}</span>
                  <div className="ov-trend-bar">
                    <i style={{ width: `${(month.hours / maxHours) * 100}%` }} />
                  </div>
                  <strong>{month.hours} h</strong>
                </div>
              ))}
          </div>
        </Panel>
      </div>

      <div className="ov-grid">
        <Panel
          eyebrow="TOP OFFICES"
          title="Hours by college"
          sub="Colleges with the most verified volunteer hours."
          className="ov-panel"
        >
          <div className="ov-leaders">
            {collegeLeaders.map((row, index) => (
              <div className="ov-leader sa-reveal" style={{ "--i": index }} key={row.name}>
                <span className="ov-leader-rank">{index + 1}</span>
                <div className="ov-leader-main">
                  <span>{row.name}</span>
                  <div className="ov-leader-track">
                    <i style={{ width: `${(row.hours / maxCollegeHours) * 100}%` }} />
                  </div>
                </div>
                <strong>
                  <CountUp value={row.hours} /> h
                </strong>
              </div>
            ))}
            {collegeLeaders.length === 0 && (
              <p className="note">No verified hours recorded yet.</p>
            )}
          </div>
        </Panel>

        <Panel
          eyebrow="NEEDS YOUR ATTENTION"
          title="Awaiting approval"
          sub="New activity requests from campus offices."
          className="ov-panel"
          action={
            <button type="button" className="btn out sm" onClick={() => onNavigate("Approvals")}>
              Open approvals
            </button>
          }
        >
          <PendingActivityTable
            list={pending.slice(0, 3)}
            users={users}
            onDecide={onDecide}
            onToggleMandatory={onToggleMandatory}
            clockNow={clockNow}
          />
        </Panel>
      </div>

      <div className="ov-grid ov-grid-single">
        <Panel
          eyebrow="LATEST ACTIVITIES"
          title="Recently added"
          sub="The newest activities across all offices."
          className="ov-panel"
          action={
            <div className="ov-recent-actions">
              {topRecent && (
                <button
                  type="button"
                  className="btn out sm"
                  onClick={() => onSelectActivity?.(topRecent)}
                >
                  View details
                </button>
              )}
              <button type="button" className="tb" onClick={() => onNavigate("Monitoring")}>
                View all
              </button>
            </div>
          }
        >
          {recent.length > 0 ? (
            <CardStack
              className="ov-recent-stack"
              accent="#8b1a1a"
              actionLabel="View details"
              details={false}
              onChange={(card) => setTopRecentId(card?.id ?? null)}
              onAction={(card) => {
                const activity = recent.find((a) => a.id === card.id);
                if (activity) onSelectActivity?.(activity);
              }}
              cards={recent.map((activity) => {
                const participants = accepted(enrollments, activity);
                const verifiedCount = enrollments.filter(
                  (entry) => entry.actId === activity.id && entry.attended && entry.verified,
                ).length;
                const available = Math.max(Number(activity.slots || 0) - participants, 0);
                const photo =
                  activity.images?.[0] ||
                  activity.image ||
                  PHOTO[activity.category] ||
                  IMG.campus;
                const owner = users.find((user) => user.id === activity.by);
                const status = activityStatus(activity, clockNow);
                return {
                  id: activity.id,
                  title: activity.title,
                  tag: activity.category,
                  subtitle: `${activity.category} · ${fmtDate(activity.date)}`,
                  art: photo,
                  description: `${activity.location || "Location not set"} · ${periodLabel(activity)} · ${owner?.college || "Office not set"}. ${timeRange(activity)}.`,
                  specs: [
                    { label: "Status", value: status },
                    { label: "Accepted", value: `${participants} / ${activity.slots || 0}` },
                    { label: "Verified", value: `${verifiedCount}` },
                    { label: "Slots open", value: `${available}` },
                    { label: "Required", value: activity.mandatory ? "Mandatory" : "Optional" },
                    { label: "Office", value: owner?.college || "Not set" },
                  ],
                  price: status,
                };
              })}
            />
          ) : (
            <p className="ov-recent-empty">No activities have been added yet.</p>
          )}
        </Panel>
      </div>
    </>
  );
}

