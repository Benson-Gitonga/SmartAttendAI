import { useCallback, useEffect, useRef, useState } from 'react';
import { useLiveRefresh } from './lib/liveUpdates';
import { AuthProvider, useAuth, AUTH_STATUS } from './auth/AuthContext';
import LoginScreen from './components/LoginScreen';
import { usePublicRoute } from './components/auth/publicRoute';
import PinUnlock from './components/PinUnlock';
import PinSetup from './components/PinSetup';
import ClassList from './components/ClassList';
import ClassSwitcher from './components/ClassSwitcher';
import AttendanceForm from './components/AttendanceForm';
import Heatmap from './components/Heatmap';
import Alerts from './components/Alerts';
import AtRiskCounter from './components/AtRiskCounter';
import Dashboard from './components/Dashboard';
import StudentProfile from './components/StudentProfile';
import BottomNav from './components/BottomNav';
import SideNav from './components/SideNav';
import AdminApp from './components/admin/AdminApp';
import ScanStation from './components/ScanStation';
import SystemAdminOverview from './components/SystemAdminOverview';
import SchoolStatusGate from './components/SchoolStatusGate';
import TopBar from './components/TopBar';
import AccountSheet from './components/AccountSheet';
import Toaster from './components/Toaster';
import ConfirmDialog from './components/ConfirmDialog';
import { LogOutIcon, SyncIcon, RosterIcon } from './components/icons';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { useHashRoute } from './hooks/useHashRoute';
import {
  countPendingSync, getClasses, classLabel, getStudentById, getStudentsByClass, getAttendanceForDate, todayISO,
} from './db/database';
import { isSchoolDay } from './lib/riskModel';
import { requestBackgroundSync } from './services/syncService';
import { syncAssignedClasses } from './services/teacherService';

const TITLES = {
  dashboard: 'Dashboard',
  attendance: 'Take Attendance',
  heatmap: 'Reports',
  alerts: 'At-risk Students',
  students: 'Students',
  scan: 'Scan station',
};

const ACTIVE_CLASS_KEY = 'smartattend:activeClass';
const readActiveClass = () => {
  try { return localStorage.getItem(ACTIVE_CLASS_KEY); } catch { return null; }
};
const writeActiveClass = (id) => {
  try { localStorage.setItem(ACTIVE_CLASS_KEY, id); } catch { /* private mode */ }
};

function TeacherApp() {
  const { user, pinState, signOut } = useAuth();
  const online = useOnlineStatus();
  const [route, navigate] = useHashRoute();

  const [refreshKey, setRefreshKey] = useState(0);
  // Students on the class's At-risk list, for the red count in the menu.
  const [atRisk, setAtRisk] = useState(0);
  const [pending, setPending] = useState(0);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [pinSetupOpen, setPinSetupOpen] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [studentNames, setStudentNames] = useState({});
  const [registerStatus, setRegisterStatus] = useState(null); // 'done' | 'due' | null
  // A past day picked on Reports; the register opens on it. null = today.
  const [registerDay, setRegisterDay] = useState(null);
  const [registerFilter, setRegisterFilter] = useState('all');
  const registerDirty = useRef(false);
  const setRegisterDirty = useCallback((dirty) => { registerDirty.current = dirty; }, []);
  const role = 'teacher';

  const [classes, setClasses] = useState(null); // null = still loading
  const [activeClassId, setActiveClassId] = useState(null);

  // The school admin assigns classes; download them whenever online, then
  // read them from the device so the app works offline.
  const [classSync, setClassSync] = useState('idle'); // idle | syncing | done | offline | error
  const username = user?.username;
  const syncClasses = useCallback(async () => {
    if (!username) return;
    setClassSync('syncing');
    const result = await syncAssignedClasses(username);
    if (result.status === 'unauthorized') {
      signOut();
      return;
    }
    setClassSync(result.status === 'ok' ? 'done' : result.status);
    setRefreshKey((k) => k + 1);
  }, [username, signOut]);
  useEffect(() => { if (online) syncClasses(); }, [online, syncClasses]);
  // The school admin changed a class in another tab: download the classes again.
  useLiveRefresh(syncClasses, { enabled: online });

  const loadClasses = useCallback(async () => {
    const list = await getClasses({ ownerUsername: user?.username, assignedOnly: true });
    setClasses(list);
    setActiveClassId((current) => {
      const stored = current ?? readActiveClass();
      const stillValid = list.some((c) => c.classGroupId === stored);
      return stillValid ? stored : (list[0]?.classGroupId ?? null);
    });
  }, [user?.username]);

  useEffect(() => { loadClasses(); }, [loadClasses, refreshKey]);

  const refreshPending = useCallback(async () => {
    setPending(await countPendingSync());
  }, []);
  useEffect(() => { refreshPending(); }, [refreshPending, refreshKey]);
  // Records are sent in the background (service worker, reconnect), so
  // recount now and then, and whenever the connection or the tab comes back.
  useEffect(() => {
    const recount = () => { refreshPending().catch(() => {}); };
    const timer = setInterval(recount, 15_000);
    const onVisible = () => { if (document.visibilityState === 'visible') recount(); };
    window.addEventListener('online', recount);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(timer);
      window.removeEventListener('online', recount);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [refreshPending]);

  // Has today's register been taken for the active class? Shown in the menu.
  useEffect(() => {
    if (!activeClassId) return undefined;
    let cancelled = false;
    const today = todayISO();
    Promise.all([getStudentsByClass(activeClassId), getAttendanceForDate(activeClassId, today)]).then(([roll, recs]) => {
      if (cancelled) return;
      const marked = new Set(recs.map((r) => r.studentId));
      const done = roll.length > 0 && roll.every((st) => marked.has(st.studentId));
      setRegisterStatus(done ? 'done' : isSchoolDay(today) && roll.length > 0 ? 'due' : null);
    });
    return () => { cancelled = true; };
  }, [activeClassId, refreshKey]);

  // Name for the breadcrumb on a student page.
  useEffect(() => {
    const id = route.studentId;
    if (!id) return undefined;
    let cancelled = false;
    getStudentById(id).then((s) => {
      if (!cancelled && s) setStudentNames((names) => ({ ...names, [id]: s.fullName }));
    });
    return () => { cancelled = true; };
  }, [route.studentId]);

  const bump = useCallback(() => setRefreshKey((k) => k + 1), []);

  const handleRecordsChanged = useCallback(() => {
    bump();
    requestBackgroundSync().catch(() => {});
  }, [bump]);

  const tab = TITLES[route.tab] ? route.tab : 'dashboard';

  // Leaving the register with unsaved ticks asks first.
  const go = useCallback((next, opts) => {
    if (registerDirty.current
      && !window.confirm('You have unsaved attendance changes. Leave this page without saving?')) return false;
    navigate(next, opts);
    return true;
  }, [navigate]);
  const goTab = useCallback((next, opts) => {
    if (go({ tab: next }, opts)) { setRegisterDay(null); setRegisterFilter('all'); }
  }, [go]);
  const openRegisterDay = useCallback((date, opts) => {
    if (go({ tab: 'attendance' }, opts)) { setRegisterDay(date); setRegisterFilter('all'); }
  }, [go]);
  /** Today's register showing only 'present' or 'absent' students. */
  const openRegisterFiltered = useCallback((filter, opts) => {
    if (go({ tab: 'attendance' }, opts)) { setRegisterDay(null); setRegisterFilter(filter); }
  }, [go]);
  // Pages opened from a dashboard card get a way back to it.
  const FROM_DASH = { via: 'dashboard' };
  const openProfile = useCallback((id) => go({ tab, studentId: id }), [go, tab]);

  const pickClass = useCallback((id) => {
    setSwitcherOpen(false);
    if (id === activeClassId) return;
    if (registerDirty.current
      && !window.confirm('You have unsaved attendance changes. Switch class without saving?')) return;
    setActiveClassId(id);
    writeActiveClass(id);
    if (route.studentId) navigate({ tab });
    bump();
  }, [activeClassId, bump, navigate, route.studentId, tab]);

  // Full-screen gates

  if (classes === null) return <div className="centered">Loading classes…</div>;

  if (classes.length === 0) {
    return <NoClassesYet syncing={classSync === 'syncing' || classSync === 'idle'} offline={classSync === 'offline'} onRetry={syncClasses} onSignOut={signOut} />;
  }

  const activeClass = classes.find((c) => c.classGroupId === activeClassId) ?? classes[0];
  const activeLabel = classLabel(activeClass);

  if (pinSetupOpen) {
    return (
      <PinSetup
        changing={pinState.enrolled}
        skipLabel="Cancel"
        onDone={() => setPinSetupOpen(false)}
        onSkip={() => setPinSetupOpen(false)}
      />
    );
  }

  // Breadcrumb: class > section > (student or class detail)
  let detail = null; // set on a student or class page below the section

  let body;
  if (route.studentId) {
    body = (
      <StudentProfile
        key={route.studentId}
        studentId={route.studentId}
        className={activeLabel}
        onOpenDay={openRegisterDay}
      />
    );
    detail = studentNames[route.studentId] ?? 'Student';
  } else if (tab === 'dashboard') {
    body = (
      <Dashboard
        key={`${activeClassId}-${refreshKey}`}
        classGroupId={activeClassId}
        className={activeLabel}
        onTakeAttendance={() => goTab('attendance', FROM_DASH)}
        onOpenAlerts={() => goTab('alerts', FROM_DASH)}
        onOpenRegisterDay={(date) => openRegisterDay(date, FROM_DASH)}
        onOpenRegisterFiltered={(filter) => openRegisterFiltered(filter, FROM_DASH)}
        onOpenProfile={openProfile}
        onOpenScanStation={() => goTab('scan', FROM_DASH)}
      />
    );
  } else if (tab === 'scan') {
    body = <ScanStation />;
  } else if (tab === 'heatmap') {
    body = (
      <Heatmap
        key={`${activeClassId}-${refreshKey}`}
        classGroupId={activeClassId}
        className={activeLabel}
        onOpenDay={openRegisterDay}
      />
    );
  } else if (tab === 'alerts') {
    body = <Alerts key={`${activeClassId}-${refreshKey}`} classGroupId={activeClassId} className={activeLabel} onOpenProfile={openProfile} />;
  } else if (tab === 'students') {
    body = (
      <ClassList key={activeClassId} classGroupId={activeClassId} className={activeLabel} onOpenProfile={openProfile} />
    );
  } else {
    body = (
      <AttendanceForm
        key={`${activeClassId}-${registerDay}-${registerFilter}`}
        classGroupId={activeClassId}
        initialDate={registerDay}
        initialFilter={registerFilter}
        pending={pending}
        onRecordsChanged={handleRecordsChanged}
        onOpenProfile={openProfile}
        onDirtyChange={setRegisterDirty}
      />
    );
  }

  // The current page is the last crumb and is not a link.
  const classCrumb = { label: activeLabel, onClick: () => setSwitcherOpen(true), picker: true };
  const dashCrumb = { label: TITLES.dashboard, onClick: () => go({ tab: 'dashboard' }, { up: true }) };
  // Opened from a dashboard card: "Dashboard" sits in the trail, so the top bar shows a Back button to it.
  const viaDashboard = tab !== 'dashboard' && window.history.state?.via === 'dashboard';
  const crumbs = detail
    ? [classCrumb, { label: TITLES[tab], onClick: () => go({ tab }, { up: true }) }, { label: detail }]
    : viaDashboard
      ? [classCrumb, dashCrumb, { label: TITLES[tab] }]
      : [classCrumb, { label: TITLES[tab] }];

  return (
    <div className="shell">
      <SideNav
        active={tab}
        onChange={goTab}
        role={role}
        classLabel={activeLabel}
        onSwitchClass={() => setSwitcherOpen(true)}
        user={user}
        online={online}
        pending={pending}
        registerStatus={registerStatus}
        alertCount={atRisk}
        onAccount={() => setSheetOpen(true)}
      />
      <div className="app">
        <TopBar
          crumbs={crumbs}
          online={online}
          pending={pending}
          onAccount={() => setSheetOpen(true)}
        />
        <div className="app__scroll">{body}</div>

        <BottomNav active={tab} onChange={goTab} role={role} registerStatus={registerStatus} alertCount={atRisk} />
      </div>
      {activeClassId && <AtRiskCounter key={`${activeClassId}-${refreshKey}`} classGroupId={activeClassId} onCount={setAtRisk} />}
      <Toaster />

      {switcherOpen && (
        <ClassSwitcher
          activeClassId={activeClassId}
          onPick={pickClass}
          onManageRoster={() => { setSwitcherOpen(false); goTab('students'); }}
          onClose={() => setSwitcherOpen(false)}
        />
      )}

      {sheetOpen && (
        <AccountSheet
          user={user}
          online={online}
          pending={pending}
          pinEnrolled={pinState.enrolled}
          onManagePin={() => { setSheetOpen(false); setPinSetupOpen(true); }}
          onManageRoster={() => { setSheetOpen(false); goTab('students'); }}
          onSignOut={() => { setSheetOpen(false); setConfirmSignOut(true); }}
          onClose={() => setSheetOpen(false)}
        />
      )}

      {confirmSignOut && (
        <ConfirmDialog
          tone="danger"
          Icon={LogOutIcon}
          title="Are you sure you want to sign out?"
          body={pending > 0
            ? `${pending} attendance record${pending === 1 ? ' has' : 's have'} not reached the server yet. They stay on this device and sync after you sign back in.`
            : 'You will need to be online to sign back in.'}
          confirmLabel="Yes, sign out"
          onCancel={() => setConfirmSignOut(false)}
          onConfirm={() => { setConfirmSignOut(false); signOut(); }}
        />
      )}
    </div>
  );
}

/** A teacher with no class yet: the school admin assigns classes. */
function NoClassesYet({ syncing, offline, onRetry, onSignOut }) {
  return (
    <div className="centered">
      <div className="auth__card ad-noclass">
        <div className="auth__logo"><RosterIcon size={24} /></div>
        <h1 className="auth__brand">{syncing ? 'Getting your classes…' : 'No class assigned yet'}</h1>
        <p className="auth__tagline">
          {offline
            ? 'You are offline. Connect once so SmartAttend can download the classes your school admin gave you.'
            : 'Your school admin sets up the classes and chooses who teaches each one. Ask them to assign you a class, then check again.'}
        </p>
        <div className="ad-noclass__actions">
          <button type="button" className="btn" onClick={onRetry} disabled={syncing}>
            <SyncIcon size={16} /> {syncing ? 'Checking…' : 'Check again'}
          </button>
          <button type="button" className="btn btn--ghost" onClick={onSignOut}>Sign out</button>
        </div>
      </div>
    </div>
  );
}

function AuthGate() {
  const { status, user } = useAuth();
  const publicRoute = usePublicRoute();

  if (status === AUTH_STATUS.LOADING) return <div className="centered">Loading SmartAttend…</div>;
  if (status === AUTH_STATUS.SIGNED_OUT) return <LoginScreen />;
  // A link from an email (confirm, set up, reset) or an invite code link opens
  // its page even on a device where someone is signed in: a new tab starts
  // from the last sign-in here, often the system admin who made the invite.
  if (publicRoute.page === 'verify' || publicRoute.page === 'setPassword' || publicRoute.page === 'join') return <LoginScreen />;
  // System admins have no school to check, and no PIN.
  if (user?.role === 'system_admin') return <SystemAdminOverview />;

  // School staff get in once their school is approved (and not disabled).
  // The school admin supervises the school; teachers run their classes.
  return (
    <SchoolStatusGate>
      {user?.role === 'admin' ? <AdminApp /> : <TeacherApp />}
      {/* Drawn over the app rather than instead of it, so an unsaved register survives the lock. */}
      {status === AUTH_STATUS.LOCKED && <div className="lock-overlay"><PinUnlock /></div>}
    </SchoolStatusGate>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AuthGate />
    </AuthProvider>
  );
}
