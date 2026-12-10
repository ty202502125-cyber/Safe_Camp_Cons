import { motion, useReducedMotion } from "motion/react";
import {
  BCLS,
  Badge,
  accepted,
  activityStatus,
  eventPhase,
  fmtDate,
  registrationLabel,
  registrationState,
  timeRange,
} from "../../utils/appUtils.jsx";
import { IMG, PHOTO } from "../../data/appData.js";

function plural(count, word) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

const EASE_OUT = [0.16, 1, 0.3, 1];

export default function StudentActivityCard({
  activity,
  mine,
  enrollments,
  clockNow,
  onSelect,
  onEnroll,
  onCancel,
  hideCover = false,
}) {
  const reduce = useReducedMotion();
  const enrollment = mine.find((item) => item.actId === activity.id);
  const placesLeft = activity.slots - accepted(enrollments, activity);
  const registration = registrationState(activity, clockNow);
  const badgeLabels = [
    activityStatus(activity, clockNow),
    eventPhase(activity, clockNow),
    ...(activity.mandatory ? ["Mandatory"] : []),
  ];
  const cover =
    activity.images?.[0] ||
    activity.image ||
    PHOTO[activity.category] ||
    IMG.campus;

  return (
    <motion.article
      className={`card acard ${hideCover ? "no-cover" : ""}`}
      whileTap={reduce ? undefined : { scale: 0.985 }}
      transition={{ type: "spring", stiffness: 500, damping: 40 }}
    >
      {hideCover ? (
        <div className="acard-badges">
          {badgeLabels.map((s, i) => (
            <Badge key={`${s}-${i}`} s={s} />
          ))}
        </div>
      ) : (
        <motion.button
          type="button"
          className="aimg"
          onClick={() => onSelect(activity)}
          aria-label={`View ${activity.title} details`}
          initial={false}
          animate="rest"
          whileHover={reduce ? undefined : "hover"}
          whileTap={reduce ? undefined : { scale: 0.99 }}
        >
          {badgeLabels.map((s, index) => (
            <motion.span
              key={`${s}-${index}`}
              className={`bd ${BCLS[s] || ""}`}
              initial={reduce ? false : { opacity: 0, y: -10, scale: 0.8 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={
                reduce
                  ? { duration: 0 }
                  : {
                      type: "spring",
                      stiffness: 420,
                      damping: 26,
                      delay: 0.08 + index * 0.06,
                    }
              }
            >
              {s}
            </motion.span>
          ))}
          <motion.span
            className="aimg-media"
            aria-hidden="true"
            style={{ backgroundImage: `url(${cover})` }}
            variants={{ rest: { scale: 1 }, hover: { scale: 1.06 } }}
            transition={{ duration: 0.55, ease: EASE_OUT }}
          />
          <span className="aimg-shade" aria-hidden="true" />
        </motion.button>
      )}
      <div className="abody">
        <span className="eb">{activity.category}</span>
        <h3>
          <button
            type="button"
            className="activity-title"
            onClick={() => onSelect(activity)}
            aria-label={`View details for ${activity.title}`}
          >
            {activity.title}
          </button>
        </h3>
        <p>{activity.desc}</p>
        <div className="meta">
          <span>
            {fmtDate(activity.date)} · {timeRange(activity)}
          </span>
          <span>Pre-registration: {registrationLabel(activity)}</span>
          <span>{activity.location}</span>
          <span>
            {plural(activity.hours, "service hour")} · {Math.max(placesLeft, 0)}{" "}
            slot(s) left
          </span>
        </div>
        <div className="foot-row">
          <button
            type="button"
            className="tb"
            onClick={() => onSelect(activity)}
          >
            Coordinator & details
          </button>
          {activity.memo && (
            <button type="button" className="tb" onClick={() => onSelect(activity)}>
              Memo
            </button>
          )}
          {enrollment ? <Badge s={enrollment.status} /> : <span />}
          {enrollment ? (
            enrollment.status === "Pending" && (
              <button
                type="button"
                className="tb bad"
                onClick={() => onCancel(enrollment)}
              >
                Cancel
              </button>
            )
          ) : (
            <button
              type="button"
              className="btn sm"
              disabled={!registration.open || placesLeft <= 0}
              title={registration.label}
              onClick={() => onEnroll(activity)}
            >
              {!registration.open
                ? "Registration closed"
                : placesLeft <= 0
                ? "Full"
                : "Enroll"}
            </button>
          )}
        </div>
      </div>
    </motion.article>
  );
}
