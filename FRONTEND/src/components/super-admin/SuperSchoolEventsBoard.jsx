import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import BoardSelect from "../common/BoardSelect.jsx";
import ExpandableCards from "../common/ExpandableCards.jsx";
import {
  Badge,
  CATEGORIES,
  COLLEGES,
  IMG,
  PHOTO,
  activeAcademicYear,
  activityStatus,
  calcHours,
  dateKey,
  fmtDate,
  hasActivityEnded,
  isArchivedActivity,
  nid,
  periodLabel,
  timeRange,
} from "../../shared/appCommon.jsx";

const blankEvent = (defaultColleges = []) => ({
  title: "",
  desc: "",
  category: CATEGORIES[0],
  date: "",
  time: "",
  endTime: "",
  location: "",
  hours: 3,
  slots: 50,
  colleges: [...defaultColleges],
  registrationStart: dateKey(),
  registrationEnd: "",
  mandatory: false,
});

export default function SuperSchoolEventsBoard({
  activities,
  setActs,
  enrollments,
  setEnr,
  academicYears,
  organizations,
  adminColleges = [],
  me,
  flash,
  confirm,
  clockNow,
  onPreview,
}) {
  const [form, setForm] = useState(null);
  const [editId, setEditId] = useState(null);
  const [editSource, setEditSource] = useState(null);
  const [query, setQuery] = useState("");
  const [year, setYear] = useState("All");
  const reduce = useReducedMotion();

  const activeYear = activeAcademicYear(academicYears);
  const schoolEvents = activities.filter((activity) => activity.schoolEvent);
  const adminCollegeKeys = new Set(
    (adminColleges || [])
      .filter(Boolean)
      .map((name) => String(name).trim().toUpperCase()),
  );
  const collegeByKey = new Map();
  [
    ...organizations.map((org) => org.name),
    ...COLLEGES,
    ...schoolEvents.flatMap((event) => event.colleges || []),
  ].forEach((name) => {
    if (!name) return;
    const key = String(name).trim().toUpperCase();
    if (key && !collegeByKey.has(key)) collegeByKey.set(key, name);
  });
  const collegeOptions = [...collegeByKey.values()].filter((name) =>
    adminCollegeKeys.has(String(name).trim().toUpperCase()),
  );
  const canonicalColleges = (list = []) => {
    const keys = new Set(
      (list || []).map((name) => String(name).trim().toUpperCase()),
    );
    return collegeOptions.filter((name) =>
      keys.has(String(name).trim().toUpperCase()),
    );
  };
  const years = Array.from(
    new Set(schoolEvents.map((event) => event.schoolYear || "No year")),
  ).sort((a, b) => b.localeCompare(a));

  const needle = query.trim().toLowerCase();
  const visible = schoolEvents
    .filter((event) => year === "All" || (event.schoolYear || "No year") === year)
    .filter((event) =>
      !needle ||
      [event.title, event.category, event.location, event.desc].some((field) =>
        String(field || "").toLowerCase().includes(needle),
      ),
    )
    .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
  const grouped = years
    .map((name) => ({
      name,
      events: visible.filter(
        (event) => (event.schoolYear || "No year") === name,
      ),
    }))
    .filter((group) => group.events.length);

  const setField = (key) => (event) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));
  const toggleCollege = (name) =>
    setForm((current) => ({
      ...current,
      colleges: current.colleges.includes(name)
        ? current.colleges.filter((item) => item !== name)
        : [...current.colleges, name],
    }));
  const allCollegesSelected =
    Boolean(form) &&
    collegeOptions.length > 0 &&
    collegeOptions.every((name) => form.colleges.includes(name));
  const toggleAllColleges = () =>
    setForm((current) => ({
      ...current,
      colleges: allCollegesSelected ? [] : [...collegeOptions],
    }));

  function startNew() {
    setForm(blankEvent(collegeOptions));
    setEditId(null);
    setEditSource(null);
  }

  function startEdit(event) {
    if (isArchivedActivity(event, academicYears)) return;
    setForm({
      ...blankEvent(),
      ...event,
      colleges: canonicalColleges(
        Array.isArray(event.colleges) ? event.colleges : collegeOptions,
      ),
    });
    setEditId(event.id);
    setEditSource(event);
  }

  function reuseEvent(event) {
    setForm({
      ...blankEvent(),
      ...event,
      date: "",
      registrationStart: dateKey(),
      registrationEnd: "",
      colleges: canonicalColleges(
        Array.isArray(event.colleges) ? event.colleges : collegeOptions,
      ),
      mandatory: Boolean(event.mandatory),
    });
    setEditId(null);
    setEditSource(null);
  }

  function save(event) {
    event.preventDefault();
    if (!activeYear) {
      flash("Create an active academic year before adding a school event.", true);
      return;
    }
    if (!form.title.trim() || !form.date || !form.time || !form.location) {
      flash("Complete the title, date, time and place.", true);
      return;
    }
    if (!form.registrationStart || !form.registrationEnd) {
      flash("Set the start and end dates for pre-registration.", true);
      return;
    }
    if (form.registrationEnd >= form.date) {
      flash("Pre-registration must end before the event date.", true);
      return;
    }
    if (!form.colleges.length) {
      flash("Choose at least one college.", true);
      return;
    }
    const computedHours = calcHours(form.time, form.endTime);
    const next = {
      ...form,
      id: editId || nid(),
      title: form.title.trim(),
      desc: form.desc.trim(),
      hours: computedHours || Number(form.hours) || 3,
      slots: Math.max(1, Number(form.slots) || 50),
      images: Array.isArray(form.images) ? form.images : [],
      mandatory: Boolean(form.mandatory),
      schoolEvent: true,
      status: "Open",
      schoolYear: activeYear.year,
      semester: activeYear.semester,
      by: me.id,
      createdAt: editSource?.createdAt || new Date().toISOString(),
      memo: editSource?.memo || null,
    };
    setActs(
      editId
        ? activities.map((activity) => (activity.id === editId ? next : activity))
        : [...activities, next],
    );
    flash(editId ? "School event updated." : "School event added as an activity.");
    setForm(null);
    setEditId(null);
    setEditSource(null);
  }

  function toggleMandatory(event) {
    if (isArchivedActivity(event, academicYears)) return;
    setActs(
      activities.map((activity) =>
        activity.id === event.id
          ? { ...activity, mandatory: !activity.mandatory }
          : activity,
      ),
    );
    flash(
      event.mandatory
        ? "School event is now optional."
        : "School event is now mandatory.",
    );
  }

  async function removeEvent(event) {
    if (isArchivedActivity(event, academicYears)) return;
    if (
      !(await confirm(
        `Delete "${event.title}" and all its student registrations? This cannot be undone.`,
      ))
    )
      return;
    setActs(activities.filter((activity) => activity.id !== event.id));
    setEnr(enrollments.filter((enrollment) => enrollment.actId !== event.id));
    if (editId === event.id) {
      setForm(null);
      setEditId(null);
      setEditSource(null);
    }
    flash("School event deleted.");
  }

  return (
    <div className="super-events-board">
      <motion.div
        className="super-event-intro"
        initial={{ opacity: 0, y: reduce ? 0 : 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      >
        <div>
          <span className="eyebrow">EVERY YEAR</span>
          <h2>School events</h2>
          <p>
            These become real activities. Students can join them, and they stay
            here after the event so you can use them again.
          </p>
          <div className="super-event-context">
            <span className="super-event-context-dot" aria-hidden="true" />
            <span>Current period</span>
            <strong>{activeYear ? `${activeYear.year} · ${activeYear.semester}` : "No active academic year"}</strong>
          </div>
        </div>
        <button type="button" className="btn sm" onClick={startNew}>
          {form ? "Cancel" : "Add school event"}
        </button>
      </motion.div>

      <motion.div
        className="reg-stats super-event-stats"
        initial="hidden"
        animate="visible"
        variants={{ visible: { transition: { staggerChildren: reduce ? 0 : 0.06 } } }}
      >
        <motion.div className="reg-stat" variants={{ hidden: { opacity: 0, y: reduce ? 0 : 8 }, visible: { opacity: 1, y: 0 } }}>
          <b>{schoolEvents.length}</b>
          <span>School events</span>
        </motion.div>
        <motion.div className="reg-stat accepted" variants={{ hidden: { opacity: 0, y: reduce ? 0 : 8 }, visible: { opacity: 1, y: 0 } }}>
          <b>{schoolEvents.filter((event) => event.mandatory).length}</b>
          <span>Mandatory</span>
        </motion.div>
        <motion.div className="reg-stat verified" variants={{ hidden: { opacity: 0, y: reduce ? 0 : 8 }, visible: { opacity: 1, y: 0 } }}>
          <b>
            {schoolEvents.filter((event) => {
              const status = activityStatus(event, clockNow);
              return status === "Completed" || hasActivityEnded(event, clockNow);
            }).length}
          </b>
          <span>Completed</span>
        </motion.div>
      </motion.div>

      <AnimatePresence initial={false}>
      {form && (
        <motion.form
          className="form super-event-form"
          onSubmit={save}
          initial={{ opacity: 0, height: 0, y: reduce ? 0 : -8 }}
          animate={{ opacity: 1, height: "auto", y: 0 }}
          exit={{ opacity: 0, height: 0, y: reduce ? 0 : -8 }}
          transition={{ duration: reduce ? 0 : 0.3, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="w">
            <label>
              <span>Event name</span>
              <input
                value={form.title}
                onChange={setField("title")}
                placeholder="e.g. Foundation Day"
                required
              />
            </label>
          </div>
          <div className="w">
            <label>
              <span>Description</span>
              <textarea
                value={form.desc}
                onChange={setField("desc")}
                placeholder="What will students do?"
                rows="3"
              />
            </label>
          </div>
          <div>
            <label>
              <span>Category</span>
              <select value={form.category} onChange={setField("category")}>
                {CATEGORIES.map((category) => (
                  <option key={category}>{category}</option>
                ))}
              </select>
            </label>
          </div>
          <div>
            <label>
              <span>Place</span>
              <input
                value={form.location}
                onChange={setField("location")}
                placeholder="e.g. Gymnasium"
                required
              />
            </label>
          </div>
          <div>
            <label>
              <span>Date</span>
              <input
                type="date"
                value={form.date}
                onChange={setField("date")}
                required
              />
            </label>
          </div>
          <div>
            <label>
              <span>Start time</span>
              <input
                type="time"
                value={form.time}
                onChange={setField("time")}
                required
              />
            </label>
          </div>
          <div>
            <label>
              <span>End time</span>
              <input
                type="time"
                value={form.endTime}
                onChange={setField("endTime")}
              />
            </label>
          </div>
          <div>
            <label>
              <span>Slots</span>
              <input
                type="number"
                min="1"
                value={form.slots}
                onChange={setField("slots")}
              />
            </label>
          </div>
          <div>
            <label>
              <span>Pre-registration starts</span>
              <input
                type="date"
                value={form.registrationStart}
                onChange={setField("registrationStart")}
                required
              />
            </label>
          </div>
          <div>
            <label>
              <span>Pre-registration ends</span>
              <input
                type="date"
                value={form.registrationEnd}
                onChange={setField("registrationEnd")}
                required
              />
            </label>
          </div>
          <fieldset className="w super-event-colleges">
            <legend>Colleges</legend>
            <div className="super-event-colleges-tools">
              <span className="super-event-colleges-count">
                {form.colleges.length} of {collegeOptions.length} selected
              </span>
              <button
                type="button"
                className="super-event-selectall"
                disabled={collegeOptions.length === 0}
                onClick={toggleAllColleges}
              >
                {allCollegesSelected ? "Clear all" : "Select all colleges"}
              </button>
            </div>
            {collegeOptions.length > 0 ? (
              <div className="chips">
                {collegeOptions.map((name) => (
                  <button
                    type="button"
                    key={name}
                    aria-pressed={form.colleges.includes(name)}
                    className={`chip ${form.colleges.includes(name) ? "on" : ""}`}
                    onClick={() => toggleCollege(name)}
                  >
                    {name}
                  </button>
                ))}
              </div>
            ) : (
              <p className="super-event-no-colleges">
                Colleges appear here once they have an assigned Admin. Create an
                Admin for a college first, then it can be chosen here.
              </p>
            )}
          </fieldset>
          <label className="super-event-check w">
            <input
              type="checkbox"
              checked={form.mandatory}
              onChange={(e) =>
                setForm((current) => ({
                  ...current,
                  mandatory: e.target.checked,
                }))
              }
            />
            <span>Make this event mandatory for the chosen colleges.</span>
          </label>
          <div className="w super-event-save">
            <button className="btn sm" type="submit">
              {editId ? "Save event" : "Add event"}
            </button>
          </div>
        </motion.form>
      )}
      </AnimatePresence>

      <div className="reg-toolbar">
        <div className="reg-search">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            aria-label="Search school events"
            placeholder="Search school events…"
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
          label="School year"
          value={year}
          onChange={setYear}
          ariaLabel="Filter school events by year"
          options={[
            { value: "All", label: "All years" },
            ...years.map((name) => ({ value: name, label: name })),
          ]}
        />
      </div>

      {grouped.length ? (
        grouped.map((group) => (
          <section className="super-event-group" key={group.name}>
            <div className="super-event-group-head">
              <h3>{group.name}</h3>
              <span>{group.events.length} event(s)</span>
            </div>
            <ExpandableCards
              items={group.events}
              listClassName="super-event-grid"
              renderCollapsed={(event) => {
                const status = activityStatus(event, clockNow);
                const photo =
                  event.images?.[0] ||
                  event.image ||
                  PHOTO[event.category] ||
                  IMG.campus;
                return (
                  <article className="super-event-card xp-collapsed">
                    <div
                      className="super-event-cover xp-collapsed-cover"
                      style={{ backgroundImage: `url(${photo})` }}
                    >
                      <div className="super-event-cover-badges">
                        <Badge s={status} />
                        {event.mandatory && <Badge s="Mandatory" />}
                      </div>
                      <span className="xp-expand-hint" aria-hidden="true">
                        Click to expand
                      </span>
                    </div>
                    <div className="super-event-body">
                      <div className="super-event-head">
                        <span className="eb">{event.category}</span>
                        <span>{periodLabel(event)}</span>
                      </div>
                      <h4>{event.title}</h4>
                      <p>{event.desc || "No description yet."}</p>
                    </div>
                  </article>
                );
              }}
              renderExpanded={(event, { close }) => {
                const locked = isArchivedActivity(event, academicYears);
                const status = activityStatus(event, clockNow);
                const ended =
                  status === "Completed" || hasActivityEnded(event, clockNow);
                const photo =
                  event.images?.[0] ||
                  event.image ||
                  PHOTO[event.category] ||
                  IMG.campus;
                const registered = enrollments.filter(
                  (e) => e.actId === event.id && e.status === "Accepted",
                ).length;
                const attended = enrollments.filter(
                  (e) => e.actId === event.id && e.attended,
                ).length;
                return (
                  <>
                    <div
                      className="xp-modal-photo"
                      style={{ backgroundImage: `url(${photo})` }}
                    />
                    <div className="xp-modal-body">
                      <div className="xp-modal-badges">
                        <Badge s={status} />
                        <span className="bd school">School event</span>
                        {event.mandatory && <Badge s="Mandatory" />}
                        {ended && <span className="bd ok">Back in list</span>}
                      </div>
                      <h3>{event.title}</h3>
                      <p className="xp-modal-sub">
                        {event.category} · {periodLabel(event)}
                      </p>
                      <p className="xp-modal-desc">
                        {event.desc || "No description yet."}
                      </p>
                      <div className="xp-modal-grid">
                        <div>
                          <span>Schedule</span>
                          <b>
                            {fmtDate(event.date)} · {timeRange(event)}
                          </b>
                        </div>
                        <div>
                          <span>Location</span>
                          <b>{event.location || "Not set"}</b>
                        </div>
                        <div>
                          <span>Slots</span>
                          <b>{event.slots}</b>
                        </div>
                        <div>
                          <span>Colleges</span>
                          <b>
                            {event.colleges?.length
                              ? event.colleges.length
                              : "All eligible"}
                          </b>
                        </div>
                      </div>
                      <div className="xp-modal-stats">
                        <div>
                          <b>{registered}</b>
                          <span>registered</span>
                        </div>
                        <div>
                          <b>{attended}</b>
                          <span>attended</span>
                        </div>
                        <div>
                          <b>{event.slots}</b>
                          <span>slots</span>
                        </div>
                      </div>
                      <div className="xp-modal-actions">
                        <button
                          type="button"
                          className="tb"
                          onClick={() => {
                            close();
                            onPreview(event);
                          }}
                        >
                          Full details
                        </button>
                        {ended && (
                          <button
                            type="button"
                            className="tb"
                            onClick={() => {
                              reuseEvent(event);
                              close();
                            }}
                          >
                            Use again
                          </button>
                        )}
                        <button
                          type="button"
                          className="tb"
                          disabled={locked}
                          onClick={() => {
                            startEdit(event);
                            close();
                          }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="tb"
                          disabled={locked}
                          onClick={() => toggleMandatory(event)}
                        >
                          {event.mandatory ? "Make optional" : "Make mandatory"}
                        </button>
                        <button
                          type="button"
                          className="tb bad"
                          disabled={locked}
                          onClick={() => {
                            removeEvent(event);
                            close();
                          }}
                        >
                          Delete
                        </button>
                      </div>
                      {locked && (
                        <p className="xp-modal-foot">
                          Archived activities are read-only.
                        </p>
                      )}
                    </div>
                  </>
                );
              }}
            />
          </section>
        ))
      ) : (
        <motion.div
          className="super-empty super-events-empty"
          initial={{ opacity: 0, y: reduce ? 0 : 8 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <span className="super-empty-mark" aria-hidden="true">+</span>
          <strong>No school events found</strong>
          <span>Start a yearly campus activity that students can join and reuse later.</span>
          <button type="button" className="btn sm" onClick={startNew}>Add your first school event</button>
        </motion.div>
      )}
      <p className="super-event-note">
        New events use the active academic year: {activeYear?.year || "none"}{" "}
        {activeYear?.semester || ""}. Pre-registration must end before the event
        date.
      </p>
    </div>
  );
}
