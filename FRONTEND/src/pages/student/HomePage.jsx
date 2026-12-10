import {
  activityStatus,
  fmtDate,
  Stat,
  timeRange,
} from "../../shared/appCommon.jsx";
import { IMG, PHOTO } from "../../data/appData.js";
import CircularGallery from "../../components/common/CircularGallery.jsx";

const greetingFor = (now) => {
  const hour = now.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
};

const localDateKey = (now) =>
  [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");

export default function StudentHomePage({
  me,
  totalHours,
  activitiesJoined,
  pendingRequests,
  certificateCount,
  visibleActivities,
  mine,
  clockNow,
  onNavigate,
  onSelectActivity,
}) {
  const openActivities = visibleActivities.filter(
    (activity) => activityStatus(activity, clockNow) === "Open",
  );
  const nextActivity = mine
    .filter((enrollment) => enrollment.status === "Accepted")
    .map((enrollment) =>
      visibleActivities.find((activity) => activity.id === enrollment.actId),
    )
    .filter((activity) => activity?.date)
    .sort((a, b) => String(a.date).localeCompare(String(b.date)))[0];
  const nextLabel = nextActivity?.date
    ? fmtDate(nextActivity.date)
    : "Date to be set";
  const nextTime = nextActivity ? timeRange(nextActivity) : "";
  const featured = openActivities.slice(0, 8);

  return (
    <>
      <section className="stu-dash-welcome">
        <div className="stu-welcome-main">
          <div className="stu-welcome-copy">
            <h1>
              {greetingFor(clockNow)}, {me.first}.
            </h1>
            <p>
              Your service, in one place. Find an activity, join it, then log
              your hours when you finish.
            </p>
          </div>
          <div className="stu-welcome-signals">
            <span className={`stu-signal ${openActivities.length ? "live" : ""}`}>
              <i aria-hidden="true" />{openActivities.length
                ? `${openActivities.length} open now`
                : "No open activities yet"}
            </span>
            <span className="stu-signal">{fmtDate(localDateKey(clockNow))}</span>
            {nextActivity && (
              <span className="stu-signal">
                Next up: {nextLabel}
                {nextTime ? `, ${nextTime}` : ""}
              </span>
            )}
          </div>
        </div>
        <div className="stu-welcome-side">
          <span className="stu-welcome-side-label">Your next move</span>
          <strong>{openActivities.length ? "Find a service activity" : "Check back soon"}</strong>
          <button
            type="button"
            className="btn sm"
            onClick={() => onNavigate("Activities")}
          >
            Find an activity
          </button>
        </div>
      </section>

      <section className="stats" aria-label="Your service summary">
        <Stat
          label="Hours logged"
          value={totalHours}
          detail="Your recorded service"
        />
        <Stat
          label="Activities joined"
          value={activitiesJoined}
          detail="Accepted enrollments"
        />
        <Stat
          label="Pending requests"
          value={pendingRequests}
          detail="Waiting for approval"
        />
        <Stat
          label="Certificates"
          value={certificateCount}
          detail="Released automatically"
        />
      </section>

      <section className="sh">
        <div className="stu-section-head">
          <div>
            <h2 className="featured-heading">Featured activities</h2>
            <p>Open now and ready for volunteers.</p>
          </div>
          <div className="stu-featured-tools">
            <span>{featured.length} available</span>
            <button
              type="button"
              className="tb"
              onClick={() => onNavigate("Activities")}
            >
              See all
            </button>
          </div>
        </div>
        {featured.length ? (
          <div className="featured-gallery">
            <CircularGallery
              items={featured.map((activity) => ({
                image:
                  activity.images?.[0] ||
                  activity.image ||
                  PHOTO[activity.category] ||
                  IMG.campus,
                text: activity.title,
                description: `${activity.category} · ${fmtDate(activity.date)} · ${activity.location}`,
                activity,
              }))}
              bend={3}
              textColor="#172033"
              borderRadius={0.05}
              font="bold 30px Inter"
              scrollEase={0.05}
              onItemClick={(item) => onSelectActivity(item.activity)}
              itemSize={1}
              itemAspect={0.78}
              gap={0.26}
              wave={1}
              fadeEdges={0.12}
              shadow={0.25}
              scrollSpeed={2}
              autoScroll={0}
              snap
              grayscale={false}
              showTitles
              openOnClick={false}
              intro
            />
          </div>
        ) : (
          <p className="note">No open activities right now. Check back soon.</p>
        )}
      </section>
    </>
  );
}
