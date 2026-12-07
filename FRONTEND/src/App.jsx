import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import "./App.css";
import {
  AuthScreen,
  seedActs,
  seedEnr,
  seedOrganizations,
  useStored,
} from "./shared/appCommon.jsx";
import SuperAdminPage from "./pages/super-admin/SuperAdminPage.jsx";
import AdminPage from "./pages/admin/AdminPage.jsx";
import StudentPage from "./pages/student/StudentPage.jsx";
import { authApi, userApi } from "./services/api.js";
import {
  AnimatedList,
  NotificationItem,
} from "./components/common/AnimatedList.jsx";
import { ConfirmDialog } from "./components/common/ConfirmDialog.jsx";

const EMPTY_ACADEMIC_YEARS = [];

export default function App() {
  const [users, setUsers] = useState([]);
  const [me, setMe] = useState(null);
  const [activities, setActivities] = useStored(
    "campus_serve_activities",
    seedActs,
    "activities",
    Boolean(me && !me.mustChangePassword),
  );
  const [enrollments, setEnrollments] = useStored(
    "campus_serve_enrollments",
    seedEnr,
    "enrollments",
    Boolean(me && !me.mustChangePassword),
  );
  const [organizations, setOrganizations] = useStored(
    "campus_serve_organizations",
    seedOrganizations,
    "organizations",
    Boolean(me && !me.mustChangePassword),
  );
  const [academicYears, setAcademicYears] = useStored(
    "campus_serve_academic_years",
    EMPTY_ACADEMIC_YEARS,
    "academicYears",
    Boolean(me && !me.mustChangePassword),
  );
  const [eligibleColleges, setEligibleColleges] = useState([]);
  const [booting, setBooting] = useState(true);
  const [theme, setTheme] = useStored("campus_serve_theme", "light");
  // Pop-up notifications, stacked and animated in sequence (AnimatedList).
  const [notices, setNotices] = useState([]);
  const noticeSeq = useRef(0);
  const noticeTimers = useRef(new Set());

  function later(fn, ms) {
    const timer = window.setTimeout(() => {
      noticeTimers.current.delete(timer);
      fn();
    }, ms);
    noticeTimers.current.add(timer);
    return timer;
  }

  useEffect(
    () => () => {
      noticeTimers.current.forEach((timer) => window.clearTimeout(timer));
      noticeTimers.current.clear();
    },
    [],
  );

  function dismissNotice(id) {
    setNotices((prev) =>
      prev.map((n) => (n.id === id ? { ...n, leaving: true } : n)),
    );
    later(
      () => setNotices((prev) => prev.filter((n) => n.id !== id)),
      320,
    );
  }

  function showNotice(message, isError = false) {
    const id = ++noticeSeq.current;
    // Keep at most the 4 most recent pop-ups.
    setNotices((prev) => [
      ...prev.slice(-3),
      { id, message, isError, leaving: false },
    ]);
    later(() => dismissNotice(id), 4200);
  }

  // Animated replacement for window.confirm, shared by all roles.
  const [confirmReq, setConfirmReq] = useState(null);
  const confirmResolve = useRef(null);

  function confirmAction(message) {
    return new Promise((resolve) => {
      if (confirmResolve.current) confirmResolve.current(false);
      confirmResolve.current = resolve;
      setConfirmReq({ message });
    });
  }

  function settleConfirm(value) {
    setConfirmReq(null);
    const resolve = confirmResolve.current;
    confirmResolve.current = null;
    if (resolve) resolve(value);
  }

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const refreshUsers = useCallback(async () => {
    try {
      const list = await userApi.list();
      setUsers(list);
      return list;
    } catch (error) {
      console.error("Could not load accounts:", error.message);
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const session = await authApi.me();
        if (active) {
          setMe(session.user);
          if (!session.user.mustChangePassword) await refreshUsers();
        }
      } catch {
        // No active session; the sign-in screen will be shown.
      }
      if (!active) return;
      try {
        setEligibleColleges(await userApi.eligibleColleges());
      } catch (error) {
        console.error("Could not load eligible colleges:", error.message);
      }
      if (active) setBooting(false);
    })();
    return () => {
      active = false;
    };
  }, [refreshUsers]);

  async function signIn(email, password) {
    const session = await authApi.login(email, password);
    setMe(session.user);
    if (!session.user.mustChangePassword) await refreshUsers();
    return session.user;
  }

  async function requestSignupCode(email) {
    return authApi.requestSignupCode(email);
  }

  async function register(details) {
    const session = await authApi.register(details);
    setMe(session.user);
    await refreshUsers();
    return session.user;
  }

  async function logout() {
    try {
      await authApi.logout();
    } catch (error) {
      console.error("Sign out failed:", error.message);
    }
    setMe(null);
    setUsers([]);
  }

  async function createUser(details) {
    const result = await userApi.create(details);
    await refreshUsers();
    return result;
  }

  async function resendAdminPassword(email, password) {
    return userApi.resendPassword(email, password);
  }

  async function updateProfile(details) {
    const result = await authApi.updateProfile(details);
    setMe(result.user);
    setUsers((current) =>
      current.map((user) => (user.id === result.user.id ? result.user : user)),
    );
    return result;
  }

  async function setUserStatus(id, status) {
    await userApi.updateStatus(id, status);
    await refreshUsers();
  }

  async function removeUser(id) {
    await userApi.remove(id);
    await refreshUsers();
  }

  const appData = {
    users,
    me,
    login: signIn,
    register,
    requestSignupCode,
    logout,
    changePassword: async (currentPassword, newPassword) => {
      const session = await authApi.changePassword(
        currentPassword,
        newPassword,
      );
      setMe(session.user);
      return session;
    },
    createUser,
    refreshUsers,
    resendAdminPassword,
    updateProfile,
    setUserStatus,
    removeUser,
    eligibleColleges,
    acts: activities,
    setActs: setActivities,
    enr: enrollments,
    setEnr: setEnrollments,
    organizations,
    setOrganizations,
    academicYears,
    setAcademicYears,
    flash: showNotice,
    confirm: confirmAction,
    theme,
    setTheme,
  };

  if (booting)
    return (
      <div className="auth">
        <p className="sub">Loading Campus Serve…</p>
      </div>
    );

  return (
    <>
      {notices.length > 0 && (
        <div className="toast-stack fx" role="status" aria-live="polite">
          <AnimatedList delay={90}>
            {notices.map((notice) => (
              <NotificationItem
                key={notice.id}
                message={notice.message}
                isError={notice.isError}
                leaving={notice.leaving}
                onClose={() => dismissNotice(notice.id)}
              />
            ))}
          </AnimatedList>
        </div>
      )}
      {confirmReq && (
        <ConfirmDialog
          message={confirmReq.message}
          onConfirm={() => settleConfirm(true)}
          onCancel={() => settleConfirm(false)}
        />
      )}
      {!me ? (
        <AuthScreen d={appData} />
      ) : me.mustChangePassword ? (
        // New Admins log in with the emailed temporary password and are
        // redirected to the sign-up page to set their new password there.
        <AuthScreen key="admin-signup-setup" d={appData} startView="register" />
      ) : me.role === "Super Admin" ? (
        <SuperAdminPage d={appData} />
      ) : me.role === "Admin" ? (
        <AdminPage d={appData} />
      ) : (
        <StudentPage d={appData} />
      )}
    </>
  );
}
