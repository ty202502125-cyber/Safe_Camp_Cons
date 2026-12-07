import { useState } from "react";
import BoardSelect from "../common/BoardSelect.jsx";
import {
  Badge,
  IMG,
  displayName,
  fullName,
  hoursOf,
  initials,
} from "../../shared/appCommon.jsx";

export default function SuperStudentBoard({
  students,
  enrollments,
  activities,
  organizations,
}) {
  const [query, setQuery] = useState("");
  const [college, setCollege] = useState("All");
  const [selected, setSelected] = useState(null);

  const accepted = enrollments.filter((e) => e.status === "Accepted");
  const activityStats = activities
    .map((activity) => ({
      activity,
      registered: accepted.filter((e) => e.actId === activity.id).length,
      attended: enrollments.filter(
        (e) => e.actId === activity.id && e.attended,
      ).length,
      verified: enrollments.filter(
        (e) => e.actId === activity.id && e.attended && e.verified,
      ).length,
    }))
    .sort((a, b) => b.registered - a.registered);
  const topRegistered = [...activityStats].sort(
    (a, b) => b.registered - a.registered || b.attended - a.attended,
  )[0];
  const topParticipated = [...activityStats].sort(
    (a, b) => b.attended - a.attended || b.verified - a.verified,
  )[0];
  const studentStats = students
    .map((student) => ({
      student,
      count: accepted.filter((e) => e.userId === student.id).length,
      hours: hoursOf(enrollments, student.id),
    }))
    .sort((a, b) => b.count - a.count || b.hours - a.hours);
  const topStudent = studentStats[0];

  const orgNames = organizations.map((org) => org.name);
  const extraColleges = Array.from(
    new Set(students.map((student) => student.college || "Unassigned")),
  )
    .filter((name) => !orgNames.includes(name))
    .sort((a, b) => a.localeCompare(b));
  const orderedColleges = [
    ...orgNames.filter((name) =>
      students.some((student) => student.college === name),
    ),
    ...extraColleges,
  ];

  const departments = orderedColleges
    .map((name) => {
      const inDepartment = students.filter(
        (student) => (student.college || "Unassigned") === name,
      );
      const ids = new Set(inDepartment.map((student) => student.id));
      const departmentEnrollments = accepted.filter((e) => ids.has(e.userId));
      return {
        name,
        students: inDepartment.length,
        registered: new Set(departmentEnrollments.map((e) => e.userId)).size,
        attended: enrollments.filter(
          (e) => ids.has(e.userId) && e.attended,
        ).length,
        hours: inDepartment.reduce(
          (sum, student) => sum + hoursOf(enrollments, student.id),
          0,
        ),
      };
    })
    .sort(
      (a, b) =>
        b.registered - a.registered || b.students - a.students,
    );

  const needle = query.trim().toLowerCase();
  const visibleStudents = students.filter((student) => {
    const matchesCollege =
      college === "All" || (student.college || "Unassigned") === college;
    const matchesQuery =
      !needle ||
      [displayName(student), student.idno, student.email, student.college].some(
        (field) => String(field || "").toLowerCase().includes(needle),
      );
    return matchesCollege && matchesQuery;
  });
  const groups = orderedColleges
    .map((name) => ({
      name,
      students: visibleStudents.filter(
        (student) => (student.college || "Unassigned") === name,
      ),
    }))
    .filter((group) => group.students.length);

  return (
    <div className="super-students-board">
      <div className="reg-stats">
        <div className="reg-stat">
          <b>{students.length}</b>
          <span>Students</span>
        </div>
        <div className="reg-stat">
          <b>{departments.length}</b>
          <span>Colleges</span>
        </div>
        <div className="reg-stat accepted">
          <b>{accepted.length}</b>
          <span>Accepted registrations</span>
        </div>
        <div className="reg-stat verified">
          <b>{topStudent ? displayName(topStudent.student) : "—"}</b>
          <span>Most active student</span>
        </div>
      </div>

      <div className="super-analytics-grid">
        <article className="super-analytic-card">
          <span className="eyebrow">MOST REGISTERED ACTIVITY</span>
          <h3>{topRegistered?.activity.title || "No activities yet"}</h3>
          <b>{topRegistered?.registered || 0}</b>
          <p>
            students registered
            {topRegistered ? ` · ${topRegistered.activity.schoolYear || "No year"}` : ""}
          </p>
        </article>
        <article className="super-analytic-card">
          <span className="eyebrow">MOST PARTICIPANTS</span>
          <h3>{topParticipated?.activity.title || "No attendance yet"}</h3>
          <b>{topParticipated?.attended || 0}</b>
          <p>
            students attended
            {topParticipated ? ` · ${topParticipated.verified} verified` : ""}
          </p>
        </article>
        <article className="super-analytic-card">
          <span className="eyebrow">DEPARTMENT REGISTRATIONS</span>
          <div className="super-dept-list">
            {departments.length ? (
              departments.slice(0, 6).map((dept) => (
                <div className="super-dept-row" key={dept.name}>
                  <div className="super-dept-line">
                    <span>{dept.name}</span>
                    <b>
                      {dept.registered}/{dept.students}
                    </b>
                  </div>
                  <div className="super-dept-bar">
                    <span
                      style={{
                        width: `${dept.students ? (dept.registered / dept.students) * 100 : 0}%`,
                      }}
                    />
                  </div>
                  <small>{dept.hours} hours logged</small>
                </div>
              ))
            ) : (
              <p>No students yet.</p>
            )}
          </div>
        </article>
      </div>

      <div className="reg-toolbar super-student-toolbar">
        <div className="reg-search">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            aria-label="Search students"
            placeholder="Search students…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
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
          label="College"
          value={college}
          onChange={setCollege}
          ariaLabel="Filter students by college"
          options={[
            { value: "All", label: "All colleges" },
            ...[...orgNames, ...extraColleges].map((name) => ({
              value: name,
              label: name,
            })),
          ]}
        />
      </div>

      {groups.length ? (
        groups.map((group) => (
          <section className="super-college-group" key={group.name}>
            <div className="super-college-head">
              <h3>{group.name}</h3>
              <span>{group.students.length} students</span>
            </div>
            <div className="super-student-grid">
              {group.students.map((student) => {
                const mine = accepted.filter((e) => e.userId === student.id);
                return (
                  <article className="super-student-card" key={student.id}>
                    <div className="super-student-top">
                      <button
                        type="button"
                        className="super-student-avatar"
                        onClick={() => setSelected(student)}
                        aria-label={`View ${displayName(student)}'s profile`}
                      >
                        {student.avatarData ? (
                          <img src={student.avatarData} alt="" />
                        ) : (
                          initials(student)
                        )}
                      </button>
                      <div className="super-student-person">
                        <button
                          type="button"
                          className="activity-title"
                          onClick={() => setSelected(student)}
                        >
                          {displayName(student)}
                        </button>
                        <small>{student.email}</small>
                      </div>
                      <span
                        className={`bd ${student.status === "Active" ? "ok" : "no"}`}
                      >
                        {student.status || "Inactive"}
                      </span>
                    </div>
                    <div className="super-student-meta">
                      <span>ID: {student.idno || "—"}</span>
                      <span>College: {student.college || "Unassigned"}</span>
                    </div>
                    <div className="super-student-counts">
                      <span>
                        <b>{mine.length}</b> accepted
                      </span>
                      <span>
                        <b>{hoursOf(enrollments, student.id)}</b> hours
                      </span>
                    </div>
                    <div className="super-student-actions">
                      <button
                        type="button"
                        className="tb"
                        onClick={() => setSelected(student)}
                      >
                        View profile
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ))
      ) : (
        <div className="super-empty">No students found.</div>
      )}

      {selected && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(event) =>
            event.target === event.currentTarget && setSelected(null)
          }
        >
          <section
            className="card activity-modal student-modal super-profile-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="super-student-profile-title"
          >
            <div
              className="profile-cover"
              style={{
                backgroundImage: `url(${selected.coverData || IMG.campus})`,
              }}
            />
            <div className="super-profile-body">
              <div className="super-profile-head">
                {selected.avatarData ? (
                  <img
                    className="av lg"
                    src={selected.avatarData}
                    alt={`${fullName(selected)}'s profile picture`}
                  />
                ) : (
                  <span className="av lg">{initials(selected)}</span>
                )}
                <div>
                  <span className="eyebrow">STUDENT PROFILE</span>
                  <h2 id="super-student-profile-title">
                    {displayName(selected)}
                  </h2>
                  <Badge s={selected.status === "Active" ? "Open" : "Rejected"} />
                </div>
              </div>
              <dl className="profile-details">
                <div>
                  <dt>Full name</dt>
                  <dd>{fullName(selected)}</dd>
                </div>
                <div>
                  <dt>Nickname</dt>
                  <dd>{selected.nickname || "—"}</dd>
                </div>
                <div>
                  <dt>ID number</dt>
                  <dd>{selected.idno || "—"}</dd>
                </div>
                <div>
                  <dt>Email</dt>
                  <dd>{selected.email || "—"}</dd>
                </div>
                <div>
                  <dt>College</dt>
                  <dd>{selected.college || "Unassigned"}</dd>
                </div>
                <div>
                  <dt>Accepted activities</dt>
                  <dd>
                    {accepted.filter((e) => e.userId === selected.id).length}
                  </dd>
                </div>
                <div>
                  <dt>Hours logged</dt>
                  <dd>{hoursOf(enrollments, selected.id)}</dd>
                </div>
              </dl>
              <div className="row" style={{ gap: 8, justifyContent: "flex-end" }}>
                <button
                  type="button"
                  className="tb"
                  onClick={() => setSelected(null)}
                >
                  Close
                </button>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
