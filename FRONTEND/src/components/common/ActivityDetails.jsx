import { useState } from "react";
import { IMG, PHOTO } from "../../data/appData.js";
import {
  Badge,
  collegeHasActiveAdmin,
  eventPhase,
  fullName,
  displayName,
  fmtDate,
  initials,
  periodLabel,
  registrationLabel,
  registrationState,
  timeRange,
} from "../../utils/appUtils.jsx";
import { Empty } from "./EmptyTableRow.jsx";
import { MemoLinks } from "./MemoLinks.jsx";

export function ActivityDetails({
  activity,
  users,
  enrollments,
  organizations,
  status,
  clockNow,
  close,
  showParticipants = true,
}) {
  const [zoomedPhoto, setZoomedPhoto] = useState(null);
  if (!activity) return null;
  const now = clockNow;
  const photos = Array.isArray(activity.images) && activity.images.length
    ? activity.images
    : activity.image
      ? [activity.image]
      : [];
  const coordinator = users.find((u) => u.id === activity.by);
  const participants = enrollments.filter(
    (e) => e.actId === activity.id && e.status === "Accepted",
  );
  const configuredColleges = organizations
    .filter((org) => collegeHasActiveAdmin(org.name, users, organizations))
    .map((org) => org.name);
  const activityColleges = (
    activity.colleges?.length ? activity.colleges : configuredColleges
  ).filter((name) => configuredColleges.includes(name));
  const colleges = [
    ...new Set([
      ...(configuredColleges.includes(coordinator?.college)
        ? [coordinator.college]
        : []),
      ...activityColleges,
    ]),
  ];
  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <section
        className="card activity-modal ad-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="activity-details-title"
      >
        <div
          className="ad-hero"
          style={{
            backgroundImage: `url(${photos[0] || PHOTO[activity.category] || IMG.campus})`,
          }}
          role="img"
          aria-label={`${activity.title} event photo`}
        >
          <button type="button" className="ad-close" onClick={close} aria-label="Close details">
            ×
          </button>
          <div className="ad-hero-badges">
            <Badge s={status || activity.status} />
            <Badge s={eventPhase(activity, now)} />
            {activity.mandatory && <Badge s="Mandatory" />}
          </div>
          <div className="ad-hero-text">
            <span className="eb eb-light">ACTIVITY DETAILS</span>
            <h2 id="activity-details-title">{activity.title}</h2>
            <p>
              {activity.category} · {fmtDate(activity.date)} · {activity.location || "Location not set"}
            </p>
          </div>
        </div>
        {photos.length > 1 && (
          <div className="activity-photo-gallery">
            {photos.map((photo, index) => (
              <button
                type="button"
                className="activity-photo-thumb"
                key={index}
                title={`View photo ${index + 1}`}
                onClick={() => setZoomedPhoto(photo)}
              >
                <img src={photo} alt={`${activity.title} photo ${index + 1}`} />
              </button>
            ))}
          </div>
        )}
        <p className="modal-description">{activity.desc}</p>
        <div className="detail-grid">
          <span>
            <b>Status</b>
            <Badge s={status || activity.status} />
          </span>
          <span>
            <b>Academic period</b>
            {periodLabel(activity)}
          </span>
          <span>
            <b>Requirement</b>
            {activity.mandatory ? <Badge s="Mandatory" /> : "Optional"}
          </span>
          <span>
            <b>Current phase</b>
            <Badge s={eventPhase(activity, now)} />
          </span>
          <span>
            <b>Pre-registration</b>
            {registrationLabel(activity)}
          </span>
          <span>
            <b>Registration status</b>
            {registrationState(activity, now).label}
          </span>
          <span>
            <b>Coordinator</b>
            {coordinator ? fullName(coordinator) : "Not available"}
          </span>
          <span>
            <b>Office</b>
            {coordinator?.college || "Not available"}
          </span>
          <span>
            <b>Email</b>
            {coordinator?.email || "Not available"}
          </span>
          <span>
            <b>Schedule</b>
            {fmtDate(activity.date)} · {timeRange(activity)}
          </span>
          <span>
            <b>Location</b>
            {activity.location}
          </span>
          <span>
            <b>Capacity</b>
            {participants.length} / {activity.slots} slots filled (
            {Math.max(activity.slots - participants.length, 0)} available)
            <span className="ad-capbar" aria-hidden="true">
              <i
                style={{
                  width: `${activity.slots ? Math.min(100, Math.round((participants.length / activity.slots) * 100)) : 0}%`,
                }}
              />
            </span>
          </span>
          <span className="w">
            <b>Eligible colleges</b>
            {configuredColleges.length > 0 &&
            colleges.length === configuredColleges.length
              ? "All colleges"
              : colleges.join(", ") || "No active colleges selected"}
          </span>
        </div>
        {coordinator && (
          <div className="ad-coord">
            <span className="av" aria-hidden="true">
              {coordinator.avatarData ? (
                <img src={coordinator.avatarData} alt="" className="av-photo" />
              ) : (
                initials(coordinator)
              )}
            </span>
            <div>
              <b>{displayName(coordinator)}</b>
              <small>
                Coordinator · {coordinator.college || "No office"} ·{" "}
                {coordinator.email || "No email"}
              </small>
            </div>
          </div>
        )}
        <MemoLinks memo={activity.memo} />
        {showParticipants && (
          <div className="tw participant-table">
          <table>
            <thead>
              <tr>
                <th>PARTICIPANT</th>
                <th>COLLEGE</th>
                <th>ATTENDANCE</th>
                <th>HOURS</th>
              </tr>
            </thead>
            <tbody>
              {participants.map((e) => {
                const student = users.find((u) => u.id === e.userId);
                if (!student) return null;
                return (
                  <tr key={e.id}>
                    <td>
                      <strong>{displayName(student)}</strong>
                      <small>{student.idno}</small>
                    </td>
                    <td>{student.college}</td>
                    <td>
                      {e.verified
                        ? "Verified"
                        : e.attended
                          ? "Awaiting review"
                          : "Not logged"}
                    </td>
                    <td>
                      {e.attended ? `${e.hours} / ${activity.hours} h` : "—"}
                    </td>
                  </tr>
                );
              })}
              {!participants.length && (
                <Empty cols={4} text="No approved participants yet." />
              )}
            </tbody>
          </table>
        </div>
        )}
        {zoomedPhoto && (
          <div
            className="modal-backdrop photo-zoom-backdrop"
            role="presentation"
            onMouseDown={(event) =>
              event.target === event.currentTarget && setZoomedPhoto(null)
            }
          >
            <div className="photo-zoom-box" role="dialog" aria-modal="true">
              <img src={zoomedPhoto} alt="Enlarged activity photo" />
              <button
                className="tb"
                type="button"
                onClick={() => setZoomedPhoto(null)}
              >
                Close picture
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
