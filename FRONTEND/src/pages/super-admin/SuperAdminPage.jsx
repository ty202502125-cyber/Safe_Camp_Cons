import { lazy, Suspense, useState } from "react";
import { motion } from "motion/react";
import SuperAdminHomePage, { PendingActivityTable } from "./HomePage.jsx";
import SuperStudentBoard from "../../components/super-admin/SuperStudentBoard.jsx";
import SuperSchoolEventsBoard from "../../components/super-admin/SuperSchoolEventsBoard.jsx";
import {
  fullName,
  displayName,
  initials,
  fmtDate,
  Badge,
  accepted,
  nid,
  activeAcademicYear,
  activityStatus,
  isArchivedActivity,
  periodLabel,
  Panel,
  Empty,
  Shell,
  Profile,
  ActivityDetails,
} from "../../shared/appCommon.jsx";
import api from "../../services/api.js";
import GlideSelect from "../../components/common/GlideSelect.jsx";
import SwipeRow from "../../components/common/SwipeRow.jsx";
import ScrollableAnimatedList from "../../components/common/ScrollableAnimatedList.jsx";
import { HugeiconsIcon } from "@hugeicons/react";
import { Delete02Icon, ViewIcon } from "@hugeicons/core-free-icons";

const ReportsPage = lazy(() => import("./ReportsPage.jsx"));
const isoNow = () => new Date().toISOString();
const academicDateLabel = (value) => {
  if (!value) return "—";
  const key = String(value).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return "—";
  const date = new Date(`${key}T00:00:00`);
  return Number.isNaN(date.getTime()) ? "—" : fmtDate(key);
};

export function SuperAdminPage({ d, start }) {
  const {
    users,
    createUser,
    resendAdminPassword,
    setUserStatus,
    removeUser,
    acts,
    setActs,
    enr,
    setEnr,
    flash,
    confirm,
    refreshUsers,
    organizations,
    setOrganizations,
    academicYears,
    setAcademicYears,
  } = d;
  const [page, setPage] = useState(start || "Overview");
  const [clockNow] = useState(() => new Date());
  const [yearForm, setYearForm] = useState(() => {
    const year = new Date().getUTCFullYear();
    return {
      year: `${year}-${String(year + 1).slice(-2)}`,
      semester: "1st Semester",
    };
  });
  const [openOrgAction, setOpenOrgAction] = useState(null);
  const [orgQuery, setOrgQuery] = useState("");
  const [openAdminAction, setOpenAdminAction] = useState(null);
  const [creatingAdmin, setCreatingAdmin] = useState(false);
  const [temporaryPassword, setTemporaryPassword] = useState("");
  const [showTemporaryPassword, setShowTemporaryPassword] = useState(false);
  const [createdAdmin, setCreatedAdmin] = useState(null);
  const [resendingEmail, setResendingEmail] = useState(false);
  const [previewAdmin, setPreviewAdmin] = useState(null);
  const [previewActivity, setPreviewActivity] = useState(null);
  const [zoomedPhoto, setZoomedPhoto] = useState(null);
  const [monitoringFilter, setMonitoringFilter] = useState("All");
  const [monitoringQuery, setMonitoringQuery] = useState("");
  const admins = users.filter((u) => u.role === "Admin"),
    students = users.filter((u) => u.role === "User");
  const activeYear = activeAcademicYear(academicYears);

  async function persistAcademicYears(next, message) {
    setAcademicYears(next);
    try {
      // Write straight to PostgreSQL so the setting is never lost if the
      // delayed auto-save is interrupted by a refresh.
      await api.saveCollection("academicYears", next);
      flash(message);
    } catch (error) {
      setAcademicYears(academicYears);
      flash(`Could not save: ${error.message}`, true);
    }
  }
  // An organization stays assigned while its Admin is inactive; deleting that account frees it.
  const assignedOrganizations = new Set(admins.map((admin) => admin.college));
  const availableOrganizations = organizations.filter(
    (org) => org.status === "Active" && !assignedOrganizations.has(org.name),
  );
  const pending = acts.filter((a) => a.status === "Pending");
  const owner = (a) => users.find((u) => u.id === a.by);
  const totalHours = enr
    .filter((e) => e.attended && e.verified)
    .reduce((s, e) => s + Number(e.hours || 0), 0);
  const assignedOrgCount = organizations.filter((org) =>
    assignedOrganizations.has(org.name),
  ).length;
  const orgStats = {
    total: organizations.length,
    assigned: assignedOrgCount,
    unassigned: organizations.length - assignedOrgCount,
    open: organizations.filter((org) => org.status === "Active").length,
  };
  const activeAdminCount = admins.filter((admin) => admin.status === "Active").length;
  const inactiveAdminCount = admins.length - activeAdminCount;
  const filteredOrganizations = organizations.filter((org) => {
    const q = orgQuery.trim().toLowerCase();
    if (!q) return true;
    const adminNames = admins
      .filter((u) => u.college === org.name)
      .map((u) => displayName(u).toLowerCase());
    return (
      org.name.toLowerCase().includes(q) ||
      String(org.type || "")
        .toLowerCase()
        .includes(q) ||
      adminNames.some((n) => n.includes(q))
    );
  });
  const orgInitials = (name) =>
    String(name || "")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0])
      .join("")
      .toUpperCase() || "?";

  // Generate consistent but unique colors per organization
  const orgColorHash = (name) => {
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    // Generate a color from the hash
    const r = (hash & 0xff0000) >> 16;
    const g = (hash & 0x00ff00) >> 8;
    const b = hash & 0x0000ff;
    // Normalize to pleasant range and map to distinct hues
    const hue = ((r * 37 + g * 41 + b * 43) % 360 + 360) % 360;
    const saturation = 58 + (Math.abs(hash) % 18); // 58-75%
    const lightness = 42 + (Math.abs(hash) % 16); // 42-57%
    return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
  };

  function decide(id, status) {
    const activity = acts.find((a) => a.id === id);
    if (isArchivedActivity(activity, academicYears))
      return flash("Archived academic years are read-only.", true);
    setActs(
      acts.map((a) =>
        a.id === id
          ? {
              ...a,
              status,
              schoolYear: a.schoolYear || activeYear?.year,
              semester: a.semester || activeYear?.semester,
            }
          : a,
      ),
    );
    flash(
      status === "Open"
        ? "Activity approved and published to students."
        : "Activity request rejected.",
      status !== "Open",
    );
  }
  function toggleMandatory(activity) {
    if (isArchivedActivity(activity, academicYears))
      return flash("Archived academic years are read-only.", true);
    setActs(
      acts.map((a) =>
        a.id === activity.id ? { ...a, mandatory: !a.mandatory } : a,
      ),
    );
    flash(
      activity.mandatory
        ? "Activity is no longer mandatory."
        : "Activity marked mandatory — students must attend.",
    );
  }
  async function saveAcademicYear(e) {
    e.preventDefault();
    const year = yearForm.year.trim();
    if (!/^\d{4}-\d{2}$/.test(year))
      return flash("Use the YYYY-YY format, for example 2026-27.", true);
    if (academicYears.some((item) => item.year === year))
      return flash(`${year} already exists in the academic year list.`, true);
    const now = isoNow();
    await persistAcademicYears(
      [
        ...academicYears.map((item) =>
          item.status === "Active"
            ? { ...item, status: "Archived", archivedAt: now }
            : item,
        ),
        {
          id: nid(academicYears),
          year,
          semester: yearForm.semester,
          status: "Active",
          createdAt: now,
        },
      ],
      `${year} (${yearForm.semester}) is now the active academic period.`,
    );
  }
  async function archiveAcademicYear(year) {
    if (
      !(await confirm(
        `Archive ${year.year}? Its activities become read-only and remain available in Reports.`,
      ))
    )
      return;
    await persistAcademicYears(
      academicYears.map((item) =>
        item.id === year.id
          ? { ...item, status: "Archived", archivedAt: isoNow() }
          : item,
      ),
      `${year.year} archived. Set a new academic year to publish activities.`,
    );
  }
  async function activateAcademicYear(year) {
    const now = isoNow();
    await persistAcademicYears(
      academicYears.map((item) =>
        item.id === year.id
          ? { ...item, status: "Active", archivedAt: undefined }
          : item.status === "Active"
            ? { ...item, status: "Archived", archivedAt: now }
            : item,
      ),
      `${year.year} is active again. The previous year was archived.`,
    );
  }
  async function changeSemester(value) {
    if (!activeYear) return;
    await persistAcademicYears(
      academicYears.map((item) =>
        item.id === activeYear.id ? { ...item, semester: value } : item,
      ),
      `Current semester set to ${value}. New activities will use it.`,
    );
  }
  async function assignLegacyPeriods() {
    if (!activeYear) return;
    const count = acts.filter((a) => !a.schoolYear).length;
    if (!count) return flash("Every activity already has an academic period.");
    if (
      !(await confirm(
        `Assign ${count} older activity ${count === 1 ? "" : "ies"} to ${activeYear.year} (${activeYear.semester})?`,
      ))
    )
      return;
    setActs(
      acts.map((a) =>
        a.schoolYear
          ? a
          : {
              ...a,
              schoolYear: activeYear.year,
              semester: activeYear.semester,
            },
      ),
    );
    flash(`${count} activities assigned to ${activeYear.year}.`);
  }
  function generateTemporaryPassword() {
    const alphabet =
      "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
    try {
      const randomBytes = new Uint8Array(10);
      window.crypto.getRandomValues(randomBytes);
      setTemporaryPassword(
        Array.from(randomBytes, (byte) => alphabet[byte & 63]).join(""),
      );
      setShowTemporaryPassword(false);
    } catch {
      flash("Secure password generation is unavailable in this browser.", true);
    }
  }
  async function addAdmin(e) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    const email = f.email.trim().toLowerCase();
    const organization = organizations.find(
      (org) => org.name === f.organization && org.status === "Active",
    );
    if (!organization)
      return flash(
        "Choose an active college or office from the organization list.",
        true,
      );
    if (admins.some((admin) => admin.college === organization.name))
      return flash(`${organization.name} already has an Admin account.`, true);
    if (!/^[^\s@]+@wmsu\.edu\.ph$/.test(email))
      return flash("Use a WMSU email (name@wmsu.edu.ph).", true);
    if (users.some((u) => u.email.toLowerCase() === email))
      return flash("An account with this email already exists.", true);
    if (!temporaryPassword)
      return flash(
        "Generate a temporary password before creating the account.",
        true,
      );
    setCreatingAdmin(true);
    try {
      const result = await createUser({
        email,
        password: temporaryPassword,
        last: f.last.trim(),
        first: f.first.trim(),
        mi: f.mi.trim(),
        college: organization.name,
      });
      e.target.reset();
      // Keep the one generated copy on screen. Email can be delayed, filtered
      // or misconfigured, so the Super Admin must always be able to hand it over.
      setCreatedAdmin({
        email,
        password: temporaryPassword,
        emailed: result.emailSent !== false,
      });
      setTemporaryPassword("");
      setShowTemporaryPassword(false);
      if (result.emailSent !== false)
        flash(
          `Admin account created for ${organization.name}. The temporary password was emailed to ${email}; if it is not in the inbox, check Spam or copy it below.`,
        );
      else
        flash(
          `Account created, but the email could not be delivered. Copy the password below and give it to the Admin directly.`,
          true,
        );
    } catch (error) {
      flash(error.message, true);
    } finally {
      setCreatingAdmin(false);
    }
  }
  async function copyCreatedPassword() {
    try {
      await navigator.clipboard.writeText(createdAdmin.password);
      flash("Temporary password copied. Share it securely.");
    } catch {
      flash("Copy failed. Select the password and copy it manually.", true);
    }
  }
  async function resendCreatedPassword() {
    setResendingEmail(true);
    try {
      await resendAdminPassword(createdAdmin.email, createdAdmin.password);
      setCreatedAdmin((current) => ({ ...current, emailed: true }));
      flash(
        `Password emailed again to ${createdAdmin.email}. Check the inbox and Spam folder.`,
      );
    } catch (error) {
      flash(error.message, true);
    } finally {
      setResendingEmail(false);
    }
  }
  function addOrganization(e) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    const name = f.name.trim();
    if (!name) return flash("Enter a college or office name.", true);
    if (
      organizations.some((org) => org.name.toLowerCase() === name.toLowerCase())
    )
      return flash("That college or office already exists.", true);
    setOrganizations([
      ...organizations,
      { name, type: f.type, status: "Active" },
    ]);
    e.target.reset();
    flash(`${f.type} added. You can now assign an Admin account to it.`);
  }
  function toggleOrganization(name) {
    setOrganizations(
      organizations.map((org) =>
        org.name === name
          ? { ...org, status: org.status === "Active" ? "Inactive" : "Active" }
          : org,
      ),
    );
    flash("Organization status updated.");
  }
  async function deleteOrganization(name) {
    if (!organizations.some((org) => org.name === name)) return;
    // Use a fresh users list so Admins assigned since this page loaded
    // are found and deleted with the org instead of being orphaned.
    const freshUsers = (await refreshUsers().catch(() => null)) || users;
    const orgAdmins = freshUsers.filter(
      (u) => u.role === "Admin" && u.college === name,
    );
    const warning = orgAdmins.length
      ? ` This also permanently deletes ${orgAdmins.length} Admin account${orgAdmins.length === 1 ? "" : "s"} assigned to it.`
      : "";
    if (!(await confirm(`Permanently delete ${name}?${warning}`))) return;
    try {
      for (const admin of orgAdmins) await removeUser(admin.id);
      setOrganizations(organizations.filter((org) => org.name !== name));
      setOpenOrgAction(null);
      flash(
        `${name} deleted.${orgAdmins.length ? " Assigned Admin accounts were also removed." : ""}`,
      );
    } catch (error) {
      flash(error.message, true);
    }
  }
  async function toggle(id) {
    const account = users.find((u) => u.id === id);
    if (!account || account.role !== "Admin") return;
    const nextStatus = account.status === "Active" ? "Inactive" : "Active";
    try {
      await setUserStatus(id, nextStatus);
    } catch (error) {
      flash(error.message, true);
      return;
    }
    const isCollegeAdmin = organizations.some(
      (org) => org.name === account.college && org.type === "College",
    );
    if (
      account.role === "Admin" &&
      nextStatus === "Inactive" &&
      isCollegeAdmin &&
      !users.some(
        (u) =>
          u.id !== id &&
          u.role === "Admin" &&
          u.status === "Active" &&
          u.college === account.college,
      )
    ) {
      flash(
        `Admin deactivated. Students in ${account.college} can’t sign in until an active Admin is assigned.`,
      );
    } else flash("Account status updated.");
  }
  async function deleteAdmin(id) {
    const account = users.find((u) => u.id === id && u.role === "Admin");
    if (!account) return;
    if (
      !(await confirm(
        `Permanently delete ${displayName(account)} (${account.email})? This removes the Admin account.`,
      ))
    )
      return;
    try {
      await removeUser(id);
    } catch (error) {
      flash(error.message, true);
      return;
    }
    setOpenAdminAction(null);
    setOpenOrgAction(null);
    const anotherActiveAdmin = users.some(
      (u) =>
        u.id !== id &&
        u.role === "Admin" &&
        u.status === "Active" &&
        u.college === account.college,
    );
    const isCollegeAdmin = organizations.some(
      (org) => org.name === account.college && org.type === "College",
    );
    if (isCollegeAdmin && !anotherActiveAdmin)
      flash(
        `Admin deleted. Students in ${account.college} can’t sign in until an active Admin is assigned.`,
      );
    else flash("Admin account permanently deleted.");
  }
  return (
    <Shell
      d={d}
      page={page}
      setPage={setPage}
      nav={[
        ["Overview"],
        ["Approvals", pending.length],
        ["Academic Years"],
        ["School Events"],
        ["Colleges & Offices"],
        ["Admin Accounts"],
        ["Monitoring"],
        ["Reports & Analytics"],
        ["Students"],
        ["My Profile"],
      ]}
    >
      {page === "Overview" && (
        <SuperAdminHomePage
          key="overview"
          users={users}
          activities={acts}
          enrollments={enr}
          organizations={organizations}
          academicYears={academicYears}
          pending={pending}
          adminCount={admins.length}
          studentCount={students.length}
          totalHours={totalHours}
          clockNow={clockNow}
          onNavigate={setPage}
          onDecide={decide}
          onToggleMandatory={toggleMandatory}
          onSelectActivity={setPreviewActivity}
        />
      )}
      {page === "Approvals" && (
        <motion.div
          key="approvals"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="approvals-panel"
        >
          <Panel
            eyebrow="REVIEW QUEUE"
            title="Activity requests"
            sub="Approved activities are published so students can enroll."
          >
            <PendingActivityTable
              list={pending}
              users={users}
              onDecide={decide}
              onToggleMandatory={toggleMandatory}
              clockNow={clockNow}
            />
          </Panel>
        </motion.div>
      )}
      {page === "Academic Years" && (
        <>\n          key="academic-years"\n          <Panel
            eyebrow="ACADEMIC SETUP"
            title="Academic years & semesters"
            sub="Set the period that new activities belong to. When a year is done, archive it — its activities become read-only but stay in Reports."
          >
            <motion.div
              className="ay-current"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="ay-current-copy">
                <span className="eb">CURRENT PERIOD</span>
                <h3>
                  {activeYear
                    ? `${activeYear.year} · ${activeYear.semester}`
                    : "No active academic year"}
                </h3>
                <p>
                  {activeYear
                    ? "New activities are stamped with this year and semester. Changing the semester here does not move existing activities."
                    : "Set an academic year before offices submit new activities."}
                </p>
                {activeYear && <Badge s="Active" />}
              </div>
              {activeYear && (
                <label>
                  Current semester
                  <GlideSelect
                    value={activeYear.semester}
                    onChange={(value) => changeSemester(value)}
                    ariaLabel="Current semester"
                    options={["1st Semester", "2nd Semester"]}
                  />
                </label>
              )}
            </motion.div>
            <form className="form" onSubmit={saveAcademicYear}>
              <label>
                School year
                <input
                  value={yearForm.year}
                  onChange={(e) =>
                    setYearForm({ ...yearForm, year: e.target.value })
                  }
                  placeholder="2026-27"
                  required
                />
              </label>
              <label>
                Semester
                <GlideSelect
                  value={yearForm.semester}
                  onChange={(value) =>
                    setYearForm({ ...yearForm, semester: value })
                  }
                  ariaLabel="Semester"
                  options={["1st Semester", "2nd Semester"]}
                />
              </label>
              <button className="btn sm" type="submit">
                {activeYear ? "Set new active year" : "Set active year"}
              </button>
            </form>
            <p className="note">
              Setting a new active year automatically archives the current one.
            </p>
            {activeYear && (
              <button
                type="button"
                className="tb"
                onClick={assignLegacyPeriods}
              >
                Assign this period to older activities
              </button>
            )}
          </Panel>
          <Panel
            eyebrow="HISTORY"
            title="Academic year archive"
            sub="Archived years are read-only and still available in Reports and Analytics."
          >
            <div className="tw">
              <table>
                <thead>
                  <tr>
                    <th>SCHOOL YEAR</th>
                    <th>SEMESTER</th>
                    <th>STATUS</th>
                    <th>SET ON</th>
                    <th>ARCHIVED ON</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {academicYears
                    .slice()
                    .sort((a, b) => b.year.localeCompare(a.year))
                    .map((year) => (
                      <tr key={year.id}>
                        <td>
                          <strong>{year.year}</strong>
                        </td>
                        <td>{year.semester}</td>
                        <td>
                          <Badge s={year.status} />
                        </td>
                        <td>
                          {academicDateLabel(year.createdAt)}
                        </td>
                        <td>
                          {academicDateLabel(year.archivedAt)}
                        </td>
                        <td>
                          {year.status === "Active" ? (
                            <button
                              type="button"
                              className="tb bad"
                              onClick={() => archiveAcademicYear(year)}
                            >
                              Archive
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="tb"
                              onClick={() => activateAcademicYear(year)}
                            >
                              Set active
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  {academicYears.length === 0 && (
                    <Empty
                      cols={6}
                      text="No academic years set yet. Use the form above to start one."
                    />
                  )}
                </tbody>
              </table>
            </div>
          </Panel>
        </>
      )}
      {page === "Colleges & Offices" && (
        <Panel
          key="colleges-offices"
          eyebrow="ORGANIZATION DIRECTORY"
          title="Colleges and offices"
          sub="Create the campus directory, assign Admin accounts, and control which organizations are open for student sign-up."
        >
          <div className="org-directory">
            <div className="org-directory-head">
              <div>
                <span className="org-section-kicker">DIRECTORY CONTROLS</span>
                <h3>Build your campus directory</h3>
                <p>Add a college or office first, then assign its Admin account from Admin Accounts.</p>
              </div>
              <span className="org-directory-badge">{orgStats.total} organizations</span>
            </div>
            <motion.form
              className="form org-add-form"
              onSubmit={addOrganization}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
            >
              <label className="w">
                College or office name
                <input
                  name="name"
                  required
                  placeholder="e.g. College of Nursing"
                />
              </label>
              <label>
                Organization type
                <GlideSelect
                  name="type"
                  defaultValue="College"
                  ariaLabel="Organization type"
                  options={["College", "Office"]}
                />
              </label>
              <button className="btn sm org-add-btn" type="submit">
                Add organization
              </button>
            </motion.form>
            <div className="org-toolbar">
            <label className="org-search">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <input
                value={orgQuery}
                onChange={(event) => setOrgQuery(event.target.value)}
                placeholder="Search organizations or admins"
                aria-label="Search organizations or admins"
              />
              {orgQuery && (
                <button
                  type="button"
                  className="org-search-clear"
                  aria-label="Clear search"
                  onClick={() => setOrgQuery("")}
                >
                  ×
                </button>
              )}
            </label>
            <div className="org-chips" role="group" aria-label="Organization summary">
              <span className="org-chip">
                <i className="org-chip-dot dot-total" aria-hidden="true" />
                {orgStats.total} total
              </span>
              <span className="org-chip">
                <i className="org-chip-dot dot-assigned" aria-hidden="true" />
                {orgStats.assigned} assigned
              </span>
              <span className="org-chip">
                <i className="org-chip-dot dot-unassigned" aria-hidden="true" />
                {orgStats.unassigned} needs admin
              </span>
              <span className="org-chip">
                <i className="org-chip-dot dot-open" aria-hidden="true" />
                {orgStats.open} open
              </span>
            </div>
            </div>
            <div className="tw">
            <table>
              <thead>
                <tr>
                  <th>ORGANIZATION</th>
                  <th>TYPE</th>
                  <th>ADMIN STATUS</th>
                  <th>STATUS</th>
                  <th>ACTION</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrganizations.map((org, index) => {
                  const orgAdmins = admins.filter(
                    (u) => u.college === org.name,
                  );
                  return (
                    <motion.tr
                      key={org.name}
                      className="org-row"
                      style={{
                        "--i": index,
                        "--org-accent": orgColorHash(org.name),
                      }}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, delay: Math.min(index * 0.045, 0.3) }}
                      layout="position"
                    >
                      <td>
                        <div className="org-cell-name">
                          <span className="org-avatar" aria-hidden="true">
                            {orgInitials(org.name)}
                          </span>
                          <strong>{org.name}</strong>
                        </div>
                      </td>
                      <td>
                        <span className="org-type-chip">{org.type}</span>
                      </td>
                      <td>
                        {orgAdmins.length ? (
                          <div className="org-admin-cell">
                            <span className="org-admin-pill">
                              <span
                                className="org-admin-avatar"
                                aria-hidden="true"
                              >
                                {initials(orgAdmins[0])}
                              </span>
                              Assigned
                            </span>
                            <small>
                              {displayName(orgAdmins[0])}
                              {orgAdmins[0].status !== "Active" && (
                                <span className="org-inactive-note">
                                  {" "}
                                  · inactive
                                </span>
                              )}
                            </small>
                          </div>
                        ) : (
                          <div className="org-admin-cell">
                            <span className="org-admin-pill is-unassigned">
                              Unassigned
                            </span>
                            <small>Needs an Admin account</small>
                          </div>
                        )}
                      </td>
                      <td>
                        <span
                          className={`org-status ${
                            org.status === "Active" ? "is-open" : "is-closed"
                          }`}
                        >
                          <i aria-hidden="true" />
                          {org.status === "Active" ? "Open" : "Closed"}
                        </span>
                      </td>
                      <td>
                        {openOrgAction === org.name ? (
                          <motion.div
                            className="org-action-menu"
                            initial={{ opacity: 0, y: 6, scale: 0.98 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            transition={{
                              type: "spring",
                              stiffness: 420,
                              damping: 30,
                            }}
                          >
                            <div className="org-action-choices">
                              <div className="org-action-group">
                                <button
                                  type="button"
                                  className="tb"
                                  onClick={() => {
                                    toggleOrganization(org.name);
                                    setOpenOrgAction(null);
                                  }}
                                >
                                  {org.status === "Active"
                                    ? "Deactivate Org"
                                    : "Activate Org"}
                                </button>
                              </div>
                              {orgAdmins.map((admin) => (
                                <div
                                  className="org-action-group"
                                  key={admin.id}
                                >
                                  <button
                                    type="button"
                                    className="tb"
                                    onClick={() => {
                                      toggle(admin.id);
                                      setOpenOrgAction(null);
                                    }}
                                  >
                                    {admin.status === "Active"
                                      ? "Deactivate Admin"
                                      : "Activate Admin"}
                                  </button>
                                  <button
                                    type="button"
                                    className="tb bad"
                                    onClick={() => {
                                      deleteAdmin(admin.id);
                                      setOpenOrgAction(null);
                                    }}
                                  >
                                    Delete Admin
                                  </button>
                                </div>
                              ))}
                              <div className="org-action-group">
                                <button
                                  type="button"
                                  className="tb bad"
                                  onClick={() => deleteOrganization(org.name)}
                                >
                                  Delete Org
                                </button>
                              </div>
                              <div className="org-action-group">
                                <button
                                  type="button"
                                  className="tb"
                                  onClick={() => setOpenOrgAction(null)}
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                            {orgAdmins.length > 0 && (
                              <div className="org-action-owner">
                                <small>Assigned Admin</small>
                                {orgAdmins.map((admin) => (
                                  <strong key={admin.id}>
                                    {displayName(admin)}
                                  </strong>
                                ))}
                              </div>
                            )}
                          </motion.div>
                        ) : (
                          <motion.button
                            type="button"
                            className="tb org-actions-btn"
                            aria-haspopup="menu"
                            aria-expanded="false"
                            whileTap={{ scale: 0.96 }}
                            transition={{
                              type: "spring",
                              stiffness: 500,
                              damping: 30,
                            }}
                            onClick={() => setOpenOrgAction(org.name)}
                          >
                            Actions
                          </motion.button>
                        )}
                      </td>
                    </motion.tr>
                  );
                })}
                {!filteredOrganizations.length && (
                  <Empty
                    cols={5}
                    text={
                      orgQuery.trim()
                        ? `No organizations match "${orgQuery.trim()}".`
                        : "No colleges or offices have been added."
                    }
                  />
                )}
              </tbody>
            </table>
            </div>
          </div>
        </Panel>
      )}
      {page === "Admin Accounts" && (
        <Panel
          key="admin-accounts"
          eyebrow="SUPER ADMIN CONSOLE"
          title="Admin accounts"
          sub="Each college or office can have one Admin account. The Students column shows how many students are registered under that Admin’s college or office. A random 10-character temporary password is shown here once and emailed to the Admin (email address and password only, no link), who logs in and is redirected to the sign-up page to change it at first sign-in. Deactivating suspends access but keeps the organization assigned; deleting the account makes it available again."
        >
          <div className="sa-admin-accounts">
            <div className="sa-admin-head">
              <div>
                <span className="sa-admin-kicker">ACCESS DIRECTORY</span>
                <h3>Provision and manage campus admins</h3>
                <p>Create an account, assign its organization, then use the table below for quick access and ownership checks.</p>
              </div>
              <div className="sa-admin-stat-grid" aria-label="Admin account summary">
                <div className="sa-admin-stat"><strong>{admins.length}</strong><span>Total admins</span></div>
                <div className="sa-admin-stat is-active"><strong>{activeAdminCount}</strong><span>Active</span></div>
                <div className="sa-admin-stat is-muted"><strong>{inactiveAdminCount}</strong><span>Inactive</span></div>
                <div className="sa-admin-stat is-open"><strong>{availableOrganizations.length}</strong><span>Open slots</span></div>
              </div>
            </div>
          <motion.form
            className="form sa-admin-form"
            onSubmit={addAdmin}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
          >
            <div className="sa-admin-form-title">
              <span>NEW ACCOUNT</span>
              <strong>Create an Admin account</strong>
              <small>Generate a one-time password and send the sign-in details securely.</small>
            </div>
            <label>
              Last name
              <input name="last" required />
            </label>
            <label>
              First name
              <input name="first" required />
            </label>
            <label>
              Middle initial (optional)
              <input name="mi" maxLength={2} />
            </label>
            <label className="w">
              Assigned college or office
              <GlideSelect
                name="organization"
                defaultValue=""
                placeholder="Select an organization"
                required
                disabled={!availableOrganizations.length}
                ariaLabel="Assigned college or office"
                options={availableOrganizations.map((org) => ({
                  value: org.name,
                  label: `${org.name} · ${org.type}`,
                }))}
              >
                <option value="">
                  {availableOrganizations.length
                    ? "Select an organization"
                    : "All active colleges and offices have an Admin"}
                </option>
                {availableOrganizations.map((org) => (
                  <option key={org.name} value={org.name}>
                    {org.name} · {org.type}
                  </option>
                ))}
              </GlideSelect>
              {!availableOrganizations.length && (
                <small>
                  Add a new college or office, or delete an Admin account to
                  make an organization available again.
                </small>
              )}
            </label>
            <label>
              WMSU email
              <input
                name="email"
                type="email"
                required
                placeholder="office@wmsu.edu.ph"
              />
            </label>
            <p className="sub w">
              Generate a 10-character temporary password, then send it to the
              Admin’s email. They must change it at first sign-in.
            </p>
            <label className="w">
              Temporary password
              <div className="row" style={{ gap: 8 }}>
                <input
                  type={showTemporaryPassword ? "text" : "password"}
                  value={temporaryPassword}
                  readOnly
                  placeholder="Generate a password first"
                  autoComplete="new-password"
                />
                <button
                  className="tb"
                  type="button"
                  onClick={generateTemporaryPassword}
                  disabled={creatingAdmin}
                >
                  Generate
                </button>
                {temporaryPassword && (
                  <button
                    className="tb"
                    type="button"
                    onClick={() =>
                      setShowTemporaryPassword((visible) => !visible)
                    }
                    disabled={creatingAdmin}
                  >
                    {showTemporaryPassword ? "Hide" : "Show"}
                  </button>
                )}
              </div>
            </label>
            <button
              className="btn sm"
              type="submit"
              disabled={creatingAdmin || !temporaryPassword}
            >
              {creatingAdmin ? "Creating…" : "Create Admin"}
            </button>
          </motion.form>
          {createdAdmin && (
            <motion.div
              className="card w sa-created-admin"
              style={{ marginTop: 16 }}
              initial={{ opacity: 0, y: 8, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.28, ease: "easeOut" }}
            >
              <strong>
                One-time temporary password for {createdAdmin.email}
              </strong>
              <p className="sub">
                {createdAdmin.emailed
                  ? "This was also emailed to the Admin. If it is not in the inbox, check Spam or use Resend email."
                  : "Email delivery failed. Use Resend email, or copy this password and give it to the Admin another way."}{" "}
                They must change it at first sign-in.
              </p>
              <div className="row" style={{ gap: 8, alignItems: "center" }}>
                <code
                  style={{
                    flex: 1,
                    padding: "8px 10px",
                    wordBreak: "break-all",
                    background: "var(--soft, #f4f4f5)",
                    borderRadius: 6,
                  }}
                >
                  {createdAdmin.password}
                </code>
                <button
                  className="tb"
                  type="button"
                  onClick={copyCreatedPassword}
                >
                  Copy
                </button>
                <button
                  className="tb"
                  type="button"
                  onClick={resendCreatedPassword}
                  disabled={resendingEmail}
                >
                  {resendingEmail ? "Sending…" : "Resend email"}
                </button>
                <button
                  className="tb"
                  type="button"
                  onClick={() => setCreatedAdmin(null)}
                >
                  Done
                </button>
              </div>
            </motion.div>
          )}
          <div className="sa-admin-table-head">
            <div>
              <span className="sa-admin-kicker">ACCOUNT DIRECTORY</span>
              <strong>Current Admin accounts</strong>
            </div>
            <span>{admins.length} {admins.length === 1 ? "account" : "accounts"}</span>
          </div>
          <div className="tw sa-admin-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ADMIN</th>
                  <th>COLLEGE / OFFICE</th>
                  <th>STUDENTS</th>
                  <th>ACTIVITIES</th>
                  <th>STATUS</th>
                  <th>ACCOUNT ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {admins.map((u, index) => {
                  const managedStudents = students.filter(
                    (student) => student.college === u.college,
                  );
                  return (
                    <motion.tr
                      key={u.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, delay: Math.min(index * 0.045, 0.3) }}
                      layout="position"
                    >
                      <td>
                        <button
                          type="button"
                          className="person-cell student-detail-link"
                          title="Preview Admin profile"
                          onClick={() => setPreviewAdmin(u)}
                        >
                          {u.avatarData && <img src={u.avatarData} alt="" />}
                          <div>
                            <strong>{displayName(u)}</strong>
                            <small>{u.email}</small>
                          </div>
                        </button>
                      </td>
                      <td>{u.college}</td>
                      <td>
                        <strong>{managedStudents.length}</strong>
                        <small>
                          {
                            managedStudents.filter(
                              (student) => student.status === "Active",
                            ).length
                          }{" "}
                          active
                        </small>
                      </td>
                      <td>{acts.filter((a) => a.by === u.id).length}</td>
                      <td>
                        <Badge
                          s={u.status === "Active" ? "Open" : "Rejected"}
                        />
                      </td>
                      <td>
                        {openAdminAction === u.id ? (
                          <div className="org-action-menu">
                            <div className="org-action-choices">
                              <div className="org-action-group">
                                <button
                                  type="button"
                                  className="tb"
                                  onClick={() => {
                                    toggle(u.id);
                                    setOpenAdminAction(null);
                                  }}
                                >
                                  {u.status === "Active"
                                    ? "Deactivate"
                                    : "Activate"}
                                </button>
                              </div>
                              <div className="org-action-group">
                                <button
                                  type="button"
                                  className="tb bad"
                                  onClick={() => deleteAdmin(u.id)}
                                >
                                  Delete
                                </button>
                              </div>
                              <div className="org-action-group">
                                <button
                                  type="button"
                                  className="tb"
                                  onClick={() => setOpenAdminAction(null)}
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                            <div className="org-action-owner">
                              <small>Admin</small>
                              <strong>{displayName(u)}</strong>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            className="tb"
                            onClick={() => setOpenAdminAction(u.id)}
                          >
                            Actions
                          </button>
                        )}
                      </td>
                    </motion.tr>
                  );
                })}
                {admins.length === 0 && (
                  <Empty cols={6} text="No admin accounts yet." />
                )}
              </tbody>
            </table>
          </div>
          </div>
        </Panel>
      )}
      {page === "Monitoring" && (
        <Panel
          key="monitoring"
          className="monitoring-panel"
          eyebrow="LIVE MONITORING"
          title="All volunteer activities"
          sub="Track status, enrollment and attendance for every office. Mark an activity mandatory to require student participation."
          action={
            <span className="live-pill" role="status" aria-live="polite">
              <motion.span
                className="live-dot"
                animate={{ scale: [1, 1.9, 1], opacity: [1, 0.35, 1] }}
                transition={{
                  duration: 1.8,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              />
              <span>LIVE</span>
            </span>
          }
        >
          {(() => {
            const statusOf = (activity) => activityStatus(activity, clockNow);
            const liveCount = acts.filter((activity) => ["Open", "Ongoing"].includes(statusOf(activity))).length;
            const mandatoryCount = acts.filter((activity) => activity.mandatory).length;
            const enrolledCount = acts.reduce((sum, activity) => sum + accepted(enr, activity), 0);
            const attendedTotal = acts.reduce(
              (sum, activity) => sum + enr.filter((entry) => entry.actId === activity.id && entry.attended).length,
              0,
            );
            const query = monitoringQuery.trim().toLowerCase();
            const visibleActs = acts.filter((activity) => {
              const matchesQuery = !query || [activity.title, activity.category, owner(activity)?.college]
                .some((value) => String(value || "").toLowerCase().includes(query));
              const matchesFilter = monitoringFilter === "All"
                || (monitoringFilter === "Mandatory" && activity.mandatory)
                || statusOf(activity) === monitoringFilter;
              return matchesQuery && matchesFilter;
            });
            return (
              <>
                <div className="monitoring-summary" aria-label="Monitoring summary">
                  <div className="monitoring-summary-item monitoring-summary-live"><span className="summary-icon"><span /></span><div><strong>{liveCount}</strong><span>live now</span></div></div>
                  <div className="monitoring-summary-item"><span className="summary-icon summary-icon-blue">↗</span><div><strong>{enrolledCount}</strong><span>enrolled</span></div></div>
                  <div className="monitoring-summary-item"><span className="summary-icon summary-icon-amber">✓</span><div><strong>{attendedTotal}</strong><span>attended</span></div></div>
                  <div className="monitoring-summary-item"><span className="summary-icon summary-icon-purple">!</span><div><strong>{mandatoryCount}</strong><span>mandatory</span></div></div>
                </div>
                <div className="monitoring-toolbar">
                  <label className="monitoring-search"><span className="search-glyph">⌕</span><span className="sr-only">Search activities</span><input value={monitoringQuery} onChange={(event) => setMonitoringQuery(event.target.value)} placeholder="Search activity, category or office" /></label>
                  <div className="monitoring-filters" role="group" aria-label="Filter activities">
                    {["All", "Open", "Ongoing", "Completed", "Mandatory"].map((filter) => <button key={filter} type="button" className={monitoringFilter === filter ? "is-active" : ""} onClick={() => setMonitoringFilter(filter)}>{filter}</button>)}
                  </div>
                </div>
                <div className="monitoring-legend" aria-label="Event classification legend">
                  <span className="monitoring-legend-title">Event classification</span>
                  {["Community Service", "Environment", "Education", "Health and Wellness"].map((category) => (
                    <span className="monitoring-legend-item" key={category}>
                      <span className={`monitoring-category-dot category-${category.toLowerCase().replace(/[^a-z]+/g, "-")}`} aria-hidden="true" />
                      {category}
                    </span>
                  ))}
                </div>
                <div className="monitoring-list-head"><span>{visibleActs.length} of {acts.length} activities</span><span className="monitoring-list-hint">Swipe a row for actions</span></div>
          <div className="monitoring-swipe-list">
            {visibleActs.length > 0 && (
              <ScrollableAnimatedList
                items={visibleActs}
                onItemSelect={(a) => setPreviewActivity(a)}
                renderItem={(a) => {
                  const locked = isArchivedActivity(a, academicYears);
                  const attendedCount = enr.filter(
                    (e) => e.actId === a.id && e.attended,
                  ).length;
                  return (
                    <SwipeRow
                      key={a.id}
                      className="monitoring-card"
                      label={a.title}
                      height={76}
                      radius={14}
                      actionWidth={88}
                      rowColor="var(--panel, #ffffff)"
                      textColor="var(--ink, #1f2937)"
                      drawerColor="#475569"
                      actionColor="#dc2626"
                      fullSwipe
                      actions={[
                        {
                          id: "delete",
                          label: "Delete",
                          icon: <HugeiconsIcon icon={Delete02Icon} size={20} />,
                          dismiss: true,
                        },
                        {
                          id: "mandatory",
                          label: a.mandatory ? "Optional" : "Mandatory",
                          color: "#7a1f1f",
                          onSelect: () => toggleMandatory(a),
                        },
                        {
                          id: "preview",
                          label: "Preview",
                          icon: <HugeiconsIcon icon={ViewIcon} size={20} />,
                          color: "#334155",
                          onSelect: () => setPreviewActivity(a),
                        },
                      ]}
                      onCommit={(action) => {
                        if (action.id === "delete") {
                          if (locked) {
                            flash(
                              "Archived academic years are read-only.",
                              true,
                            );
                            return;
                          }
                          setActs((prev) => prev.filter((x) => x.id !== a.id));
                          flash("Activity deleted.");
                        }
                      }}
                    >
                      <span className={`monitoring-category-dot category-${a.category.toLowerCase().replace(/[^a-z]+/g, "-")}`} aria-hidden="true" />
                      <div className="monitoring-card-main"
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          minWidth: 0,
                          flex: 1,
                        }}
                      >
                        <strong
                          className="monitoring-title"
                          style={{
                            fontSize: 14,
                            lineHeight: 1.2,
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {a.title}
                        </strong>
                        <small
                          className="monitoring-sub"
                          style={{
                            opacity: 0.75,
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {a.category} · {owner(a)?.college || "—"} ·{" "}
                          {fmtDate(a.date)} · {periodLabel(a)}
                        </small>
                      </div>
                      <div
                        className="monitoring-stats"
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 10,
                          marginLeft: "auto",
                          flexShrink: 0,
                        }}
                      >
                        <span style={{ opacity: 0.8 }}>
                          {accepted(enr, a)}/{a.slots}
                        </span>
                        <span style={{ opacity: 0.8 }}>
                          {attendedCount} attended
                        </span>
                        {a.mandatory ? (
                          <Badge s="Mandatory" />
                        ) : (
                          <small style={{ opacity: 0.7 }}>Optional</small>
                        )}
                        <Badge s={activityStatus(a)} />
                      </div>
                    </SwipeRow>
                  );
                }}
                itemClassName="monitoring-row"
                theme="light"
                frame={false}
                animation="pop"
                stagger={0.04}
                width="100%"
                maxHeight={640}
                gap={10}
                radius={14}
                fadeSize={48}
                showGradients
                ariaLabel="Event classification activities"
              />
            )}
            {acts.length === 0 && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35 }}
              >
                No activities yet.
              </motion.div>
            )}
            {acts.length > 0 && visibleActs.length === 0 && (
              <div className="monitoring-empty-filter"><strong>No activities match this view</strong><span>Try another status or clear the search.</span></div>
            )}
          </div>
              </>
            );
          })()}
        </Panel>
      )}
      {page === "Reports & Analytics" && (
        <Suspense
          fallback={
            <Panel
              key="reports-analytics"
              eyebrow="REPORTS"
              title="Loading reports…"
              sub="Preparing the analytics dashboard."
            >
              <p className="sub">Please wait…</p>
            </Panel>
          }
        >
          <ReportsPage academicYears={academicYears} />
        </Suspense>
      )}
      {page === "Students" && (
        <Panel
          key="students"
          eyebrow="VOLUNTEER REGISTRY"
          title="Students"
          sub="All student users, grouped by college. Open a profile to see more."
        >
          <SuperStudentBoard
            students={students}
            enrollments={enr}
            activities={acts}
            organizations={organizations}
          />
        </Panel>
      )}
      {page === "School Events" && (
        <Panel
          key="school-events"
          eyebrow="YEARLY SCHOOL EVENTS"
          title="School Events"
          sub="Add, edit or reuse school events. These are real activities students can join."
        >
          <SuperSchoolEventsBoard
            activities={acts}
            setActs={setActs}
            enrollments={enr}
            setEnr={setEnr}
            academicYears={academicYears}
            organizations={organizations}
            adminColleges={admins
              .filter((admin) => admin.status !== "Inactive")
              .map((admin) => admin.college)}
            me={d.me}
            flash={flash}
            confirm={confirm}
            clockNow={clockNow}
            onPreview={setPreviewActivity}
          />
        </Panel>
      )}
      {page === "My Profile" && <Profile d={d} />}
      {previewAdmin && (
        <motion.div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(event) =>
            event.target === event.currentTarget && setPreviewAdmin(null)
          }
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 400, damping: 30 }}
        >
          <section
            className="card activity-modal student-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-preview-title"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
          >
            <div className="ph">
              <div>
                <span className="eyebrow">ADMIN PROFILE</span>
                <h2 id="admin-preview-title">{displayName(previewAdmin)}</h2>
              </div>
              <button
                className="tb"
                type="button"
                onClick={() => setPreviewAdmin(null)}
              >
                Close
              </button>
            </div>

            <div className="student-popup-body">
              <div className="student-popup-photo">
                {previewAdmin.coverData && (
                  <div
                    className="pbanner"
                    style={{
                      backgroundImage: `url(${previewAdmin.coverData})`,
                    }}
                  />
                )}
                {previewAdmin.avatarData ? (
                  <button
                    type="button"
                    className="student-photo-button"
                    title="Enlarge profile picture"
                    onClick={() => setZoomedPhoto(previewAdmin.avatarData)}
                  >
                    <img
                      src={previewAdmin.avatarData}
                      alt={`${fullName(previewAdmin)}'s profile picture`}
                      className="student-photo-large"
                    />
                    <span className="student-photo-hint">Click to enlarge</span>
                  </button>
                ) : (
                  <div className="av lg">{initials(previewAdmin)}</div>
                )}
              </div>

              <div className="detail-grid">
                <div>
                  <span>Full name</span>
                  <b>{fullName(previewAdmin)}</b>
                </div>
                <div>
                  <span>Nickname</span>
                  <b>{previewAdmin.nickname || "—"}</b>
                </div>
                <div>
                  <span>ID number</span>
                  <b>{previewAdmin.idno || "—"}</b>
                </div>
                <div>
                  <span>Email</span>
                  <b>{previewAdmin.email}</b>
                </div>
                <div>
                  <span>College / office</span>
                  <b>{previewAdmin.college}</b>
                </div>
                <div>
                  <span>Status</span>
                  <b>{previewAdmin.status}</b>
                </div>
                <div>
                  <span>Students managed</span>
                  <b>
                    {
                      students.filter(
                        (student) => student.college === previewAdmin.college,
                      ).length
                    }
                  </b>
                </div>
                <div>
                  <span>Activities created</span>
                  <b>{acts.filter((a) => a.by === previewAdmin.id).length}</b>
                </div>
              </div>
            </div>
          </section>
        </motion.div>
      )}
      {previewActivity && (
        <ActivityDetails
          activity={previewActivity}
          status={activityStatus(previewActivity, clockNow)}
          clockNow={clockNow}
          users={users}
          enrollments={enr}
          organizations={organizations}
          close={() => setPreviewActivity(null)}
        />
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
            <img src={zoomedPhoto} alt="Enlarged Admin profile picture" />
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
    </Shell>
  );
}

export default SuperAdminPage;
