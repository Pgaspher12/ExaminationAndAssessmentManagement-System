import { Fragment, useEffect, useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import {
  approveReport,
  assignClassTeacher,
  assignSubject,
  createExam,
  createPaper,
  createTimetableEntry,
  loadAdminAudit,
  loadAdminWorkspace,
  loadClassTeacherWorkspace,
  loadDirectorWorkspace,
  loadHeadTeacherWorkspace,
  loadStudentPortal,
  loadTeacherWorkspace,
  publishReport,
  reportDirectorMalpractice,
  reportTeacherMalpractice,
  resetAdminUserPassword,
  resolveMalpractice,
  saveAdminRecord,
  saveAdminUser,
  saveClassComment,
  saveMarks,
  saveHeadTeacherStaff,
  saveSubjectComment,
  setStaffStatus,
  signIn,
  toggleAdminUser,
  updateExamStatus,
} from "./api";
import type {
  AccountRole,
  AdminWorkspace,
  ClassTeacherWorkspace,
  DirectorWorkspace,
  HeadTeacherWorkspace,
  StudentPortal,
  TeacherWorkspace,
  UserSession,
} from "./api";
import "./App.css";

const roles: AccountRole[] = [
  "Administrator",
  "Head Teacher",
  "Director of Studies",
  "Subject Teacher",
  "Class Teacher",
  "Student",
];

const roleNavigation: Record<AccountRole, string[]> = {
  Administrator: [
    "Overview", "User accounts", "Students", "Staff", "Classes", "Subjects",
    "Terms", "Grading scales", "Exams", "Markbook", "Results", "Report cards",
    "Malpractice", "Audit log", "Database",
  ],
  "Head Teacher": [
    "Overview", "Staff", "Class assignments", "Subject assignments",
    "Approvals", "Report cards", "Performance",
  ],
  "Director of Studies": [
    "Overview", "Exams", "Papers", "Timetable", "Marking progress",
    "Results", "Malpractice",
  ],
  "Subject Teacher": [
    "Overview", "Assigned subjects", "Markbook", "Comments", "Results",
    "Malpractice",
  ],
  "Class Teacher": ["Overview", "My class", "Class results", "Report comments"],
  Student: ["Overview", "Timetable", "Results", "Report card"],
};

type Toast = { text: string; kind: "success" | "error" };

function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  const parsed = new Date(`${value.slice(0, 10)}T00:00:00`);
  return Number.isNaN(parsed.getTime())
    ? value
    : parsed.toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
}

function Metric({
  label,
  value,
  detail,
  tone = "green",
}: {
  label: string;
  value: string | number;
  detail: string;
  tone?: "green" | "gold" | "blue" | "coral";
}) {
  return (
    <article className={`metric-card tone-${tone}`}>
      <span className="metric-label">{label}</span>
      <strong className="metric-value">{value}</strong>
      <span className="metric-detail">{detail}</span>
    </article>
  );
}

function SectionHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="section-heading">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="section-description">{description}</p>
      </div>
      {action}
    </div>
  );
}

function EmptyState({ children }: { children: ReactNode }) {
  return <div className="empty-state">{children}</div>;
}

function App() {
  const [session, setSession] = useState<UserSession | null>(null);
  const [role, setRole] = useState<AccountRole>("Student");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState<Toast | null>(null);
  const [workspace, setWorkspace] = useState<
    | AdminWorkspace
    | ClassTeacherWorkspace
    | DirectorWorkspace
    | HeadTeacherWorkspace
    | StudentPortal
    | TeacherWorkspace
    | null
  >(null);
  const [activeSection, setActiveSection] = useState("Overview");
  const [reloadVersion, setReloadVersion] = useState(0);

  useEffect(() => {
    if (!session) return;
    let active = true;
    const request =
      session.role === "Student"
        ? loadStudentPortal(session.token)
        : session.role === "Administrator"
          ? loadAdminWorkspace(session.token)
          : session.role === "Director of Studies"
            ? loadDirectorWorkspace(session.token)
            : session.role === "Head Teacher"
              ? loadHeadTeacherWorkspace(session.token)
              : session.role === "Class Teacher"
                ? loadClassTeacherWorkspace(session.token)
                : loadTeacherWorkspace(session.token);

    request
      .then((result) => {
        if (active) setWorkspace(result);
      })
      .catch((loadError: unknown) => {
        if (!active) return;
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Unable to load records from the school database.",
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [session, reloadVersion]);

  const navigation = useMemo(
    () => (session ? roleNavigation[session.role] : []),
    [session],
  );

  const notify = (text: string, kind: Toast["kind"] = "success") => {
    setToast({ text, kind });
  };

  const refresh = () => {
    setError("");
    setIsLoading(true);
    setReloadVersion((version) => version + 1);
  };

  const handleSignIn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!username.trim() || !password) {
      setError("Enter your username and password to continue.");
      return;
    }
    setIsSigningIn(true);
    setError("");
    try {
      const signedIn = await signIn(username.trim(), password, role);
      setIsLoading(true);
      setSession(signedIn);
      setActiveSection("Overview");
      setPassword("");
    } catch (signInError) {
      setError(
        signInError instanceof Error
          ? signInError.message
          : "Unable to sign in. Please try again.",
      );
    } finally {
      setIsSigningIn(false);
    }
  };

  const signOut = (message?: string) => {
    setSession(null);
    setWorkspace(null);
    setActiveSection("Overview");
    setUsername("");
    setPassword("");
    setError(message ?? "");
    setToast(null);
  };

  if (!session) {
    return (
      <main className="login-page">
        <section className="login-visual">
          <div className="brand brand-light">
            <span className="brand-mark">E</span>
            <span>Examination &amp; Academic Management</span>
          </div>
          <div className="login-message">
            <p className="eyebrow">ONE SCHOOL. ONE RECORD.</p>
            <h1>Better visibility for every stage of learning.</h1>
            <p>
              A shared workspace for school leaders, teachers, and learners.
              Your records stay connected to the school database.
            </p>
          </div>
          <div className="login-visual-footer">
            <span>Secure school access</span>
            <span>Administrator · Staff · Student</span>
          </div>
        </section>

        <section className="login-panel">
          <div className="login-panel-inner">
            <div className="brand brand-mobile">
              <span className="brand-mark">E</span>
              <span>EAMS</span>
            </div>
            <p className="eyebrow">WELCOME BACK</p>
            <h2>Sign in to your portal</h2>
            <p className="login-intro">
              Use the account and role provided by your school.
            </p>

            <form className="form-stack login-form" onSubmit={handleSignIn}>
              <label>
                Portal
                <select
                  value={role}
                  onChange={(event) => setRole(event.target.value as AccountRole)}
                  disabled={isSigningIn}
                >
                  {roles.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Username
                <input
                  autoComplete="username"
                  autoCapitalize="none"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  placeholder="Enter your username"
                  disabled={isSigningIn}
                />
              </label>
              <label>
                Password
                <input
                  autoComplete="current-password"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  disabled={isSigningIn}
                />
              </label>
              {error ? <p className="inline-alert alert-error">{error}</p> : null}
              <button className="button button-primary button-wide" disabled={isSigningIn}>
                {isSigningIn ? (
                  <>
                    <span className="spinner" /> Signing in…
                  </>
                ) : (
                  "Sign in"
                )}
              </button>
            </form>

            <div className="login-help">
              <span className="help-icon">i</span>
              <p>
                If you do not have an account, contact your school
                administrator. Student accounts can only view published
                results.
              </p>
            </div>
            <p className="login-footer">Examination &amp; Academic Management System</p>
          </div>
        </section>
      </main>
    );
  }

  const renderWorkspace = () => {
    if (!workspace) return null;
    if (session.role === "Student") {
      return (
        <StudentView
          data={workspace as StudentPortal}
          section={activeSection}
        />
      );
    }
    if (session.role === "Administrator") {
      return (
        <AdministratorView
          data={workspace as AdminWorkspace}
          fullName={session.fullName}
          username={session.username}
          section={activeSection}
          token={session.token}
          refresh={refresh}
          notify={notify}
          onSelfPasswordReset={() => signOut("Your password was reset. Sign in again with your new password.")}
        />
      );
    }
    if (session.role === "Director of Studies") {
      return (
        <DirectorView
          data={workspace as DirectorWorkspace}
          section={activeSection}
          token={session.token}
          refresh={refresh}
          notify={notify}
        />
      );
    }
    if (session.role === "Head Teacher") {
      return (
        <HeadTeacherView
          data={workspace as HeadTeacherWorkspace}
          section={activeSection}
          token={session.token}
          refresh={refresh}
          notify={notify}
        />
      );
    }
    if (session.role === "Class Teacher") {
      return (
        <ClassTeacherView
          data={workspace as ClassTeacherWorkspace}
          section={activeSection}
          token={session.token}
          refresh={refresh}
          notify={notify}
        />
      );
    }
    return (
      <SubjectTeacherView
        data={workspace as TeacherWorkspace}
        section={activeSection}
        token={session.token}
        refresh={refresh}
        notify={notify}
      />
    );
  };

  return (
    <div className="portal-shell">
      <aside className="sidebar">
        <a className="brand sidebar-brand" href="#" onClick={(event) => event.preventDefault()}>
          <span className="brand-mark">E</span>
          <span className="brand-copy">
            <strong>EAMS</strong>
            <small>School portal</small>
          </span>
        </a>
        <div className="sidebar-label">WORKSPACE</div>
        <nav className="side-nav" aria-label="Workspace sections">
          {navigation.map((item, index) => (
            <button
              className={`nav-item ${activeSection === item ? "nav-item-active" : ""}`}
              key={item}
              onClick={() => {
                setActiveSection(item);
                setToast(null);
              }}
            >
              <span className="nav-icon">{["⌂", "▤", "◫", "◷"][index % 4]}</span>
              {item}
              {activeSection === item ? <span className="nav-current" /> : null}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="connection-indicator">
            <span className={`connection-dot ${error ? "connection-dot-offline" : ""}`} />
              {error ? "Database unavailable" : isLoading ? "Loading database" : "Database connected"}
          </div>
          <div className="sidebar-user">
            <span className="avatar">{session.fullName.slice(0, 1).toUpperCase()}</span>
            <span className="sidebar-user-copy">
              <strong>{session.fullName}</strong>
              <small>{session.role}</small>
            </span>
            <button className="icon-button" onClick={() => signOut()} title="Sign out" aria-label="Sign out">
              ↗
            </button>
          </div>
        </div>
      </aside>

      <main className="main-panel">
        <header className="topbar">
          <div>
            <span className="breadcrumb">Portal</span>
            <span className="breadcrumb-divider">/</span>
            <strong>{activeSection}</strong>
          </div>
          <div className="topbar-right">
            <button className="profile-chip" onClick={() => signOut()}>
              <span className="avatar avatar-small">{session.fullName.slice(0, 1).toUpperCase()}</span>
              <span>{session.fullName}</span>
              <span className="chevron">⌄</span>
            </button>
          </div>
        </header>

        <div className="content-area">
          {toast ? (
            <div className={`toast ${toast.kind === "error" ? "toast-error" : ""}`} role="status">
              <span>{toast.kind === "error" ? "!" : "✓"}</span>
              {toast.text}
              <button onClick={() => setToast(null)} aria-label="Dismiss">×</button>
            </div>
          ) : null}
          {error ? (
            <div className="load-error" role="alert">
              <div>
                <strong>Could not load your workspace</strong>
                <p>{error}</p>
              </div>
              <button className="button button-outline" onClick={refresh}>
                Try again
              </button>
            </div>
          ) : isLoading ? (
            <div className="loading-panel">
              <span className="spinner spinner-dark" />
              <strong>Connecting to the school database…</strong>
              <span>Loading your role-specific workspace</span>
            </div>
          ) : (
            renderWorkspace()
          )}
        </div>
      </main>
    </div>
  );
}

function AdministratorView({
  data,
  fullName,
  username,
  section,
  token,
  refresh,
  notify,
  onSelfPasswordReset,
}: {
  data: AdminWorkspace;
  fullName: string;
  username: string;
  section: string;
  token: string;
  refresh: () => void;
  notify: (text: string, kind?: Toast["kind"]) => void;
  onSelfPasswordReset: () => void;
}) {
  const [directorData, setDirectorData] = useState<DirectorWorkspace | null>(null);
  const [teacherData, setTeacherData] = useState<TeacherWorkspace | null>(null);
  const [relatedError, setRelatedError] = useState("");
  const [relatedVersion, setRelatedVersion] = useState(0);
  const [examSection, setExamSection] = useState("Exams");
  const [recordIds, setRecordIds] = useState<Partial<Record<AdminRecordSection, string>>>({});
  const [recordValues, setRecordValues] = useState<
    Partial<Record<AdminRecordSection, Record<string, string>>>
  >({});
  const [recordSaving, setRecordSaving] = useState<
    Partial<Record<AdminRecordSection, boolean>>
  >({});
  const [auditFilter, setAuditFilter] = useState("All");
  const [auditEntries, setAuditEntries] = useState<
    Awaited<ReturnType<typeof loadAdminAudit>>["entries"]
  >([]);
  const [auditError, setAuditError] = useState("");

  useEffect(() => {
    let active = true;
    if (section === "Exams") {
      loadDirectorWorkspace(token)
        .then((result) => {
          if (active) {
            setDirectorData(result);
            setRelatedError("");
          }
        })
        .catch((loadError: unknown) => {
          if (active) setRelatedError(loadError instanceof Error ? loadError.message : "Unable to load examination data.");
        });
    } else if (section === "Markbook") {
      loadTeacherWorkspace(token)
        .then((result) => {
          if (active) {
            setTeacherData(result);
            setRelatedError("");
          }
        })
        .catch((loadError: unknown) => {
          if (active) setRelatedError(loadError instanceof Error ? loadError.message : "Unable to load markbook data.");
        });
    }
    return () => {
      active = false;
    };
  }, [relatedVersion, section, token]);

  const refreshRelated = () => {
    refresh();
    setRelatedVersion((version) => version + 1);
  };

  useEffect(() => {
    if (section !== "Audit log") return;
    let active = true;
    loadAdminAudit(token, auditFilter)
      .then((result) => {
        if (active) {
          setAuditEntries(result.entries);
          setAuditError("");
        }
      })
      .catch((loadError: unknown) => {
        if (active) {
          setAuditError(loadError instanceof Error ? loadError.message : "Unable to load the audit log.");
        }
      });
    return () => {
      active = false;
    };
  }, [auditFilter, section, token]);

  if (section === "User accounts") {
    return (
      <AccountManagement
        data={data}
        token={token}
        refresh={refresh}
        notify={notify}
        currentUsername={username}
        onSelfPasswordReset={onSelfPasswordReset}
      />
    );
  }
  if (isAdminRecordSection(section)) {
    const setRecordId = (value: string) =>
      setRecordIds((current) => ({ ...current, [section]: value }));
    const setValues = (
      value:
        | Record<string, string>
        | ((current: Record<string, string>) => Record<string, string>),
    ) =>
      setRecordValues((current) => {
        const existing = current[section] ?? {};
        return {
          ...current,
          [section]: typeof value === "function" ? value(existing) : value,
        };
      });
    const setSaving = (value: boolean) =>
      setRecordSaving((current) => ({ ...current, [section]: value }));
    return renderAdminRecordManager({
      data,
      section,
      token,
      refresh,
      notify,
      recordId: recordIds[section] ?? "",
      setRecordId,
      values: recordValues[section] ?? {},
      setValues,
      saving: recordSaving[section] ?? false,
      setSaving,
    });
  }
  if (section === "Exams") {
    if (!directorData) {
      return relatedError
        ? <div className="load-error"><div><strong>Could not load examination data</strong><p>{relatedError}</p></div><button className="button button-outline" onClick={refreshRelated}>Try again</button></div>
        : <div className="loading-panel"><span className="spinner spinner-dark" /><strong>Loading examination records…</strong></div>;
    }
    return (
      <>
        <div className="section-tabs" role="tablist" aria-label="Examination tools">
          {["Exams", "Papers", "Timetable"].map((item) => <button key={item} className={examSection === item ? "section-tab-active" : ""} onClick={() => setExamSection(item)}>{item}</button>)}
        </div>
        <DirectorView data={directorData} section={examSection} token={token} refresh={refreshRelated} notify={notify} />
      </>
    );
  }
  if (section === "Markbook") {
    if (!teacherData) {
      return relatedError
        ? <div className="load-error"><div><strong>Could not load markbook data</strong><p>{relatedError}</p></div><button className="button button-outline" onClick={refreshRelated}>Try again</button></div>
        : <div className="loading-panel"><span className="spinner spinner-dark" /><strong>Loading all examination papers…</strong></div>;
    }
    return <SubjectTeacherView data={teacherData} section="Markbook" token={token} refresh={refreshRelated} notify={notify} />;
  }
  if (section === "Results") {
    return (
      <>
        <SectionHeading eyebrow="ACADEMIC RECORDS" title="Results" description="Review saved subject results and term summaries from the shared database." />
        <section className="surface-card">
          <div className="card-heading"><div><h2>Subject results</h2><p>Individual examination outcomes.</p></div><span className="badge">{data.subject_results.length} results</span></div>
          {data.subject_results.length ? <div className="table-scroll"><table><thead><tr><th>Learner</th><th>Exam</th><th>Subject</th><th>Score</th><th>Grade</th></tr></thead><tbody>
            {data.subject_results.map((result) => <tr key={result.result_id}><td><strong>{result.learner}</strong><small>{result.admission_no}</small></td><td>{result.exam_name}</td><td>{result.subject_name}</td><td>{result.total_score ?? "—"}</td><td>{result.grade_symbol ?? "—"}</td></tr>)}
          </tbody></table></div> : <EmptyState>No subject results are recorded yet.</EmptyState>}
        </section>
        <section className="surface-card">
          <div className="card-heading"><div><h2>Term results</h2><p>Calculated learner averages and class positions.</p></div><span className="badge">{data.term_results.length} results</span></div>
          {data.term_results.length ? <div className="table-scroll"><table><thead><tr><th>Learner</th><th>Class / term</th><th>Average</th><th>Position</th><th>Division</th></tr></thead><tbody>
            {data.term_results.map((result) => <tr key={result.term_result_id}><td><strong>{result.learner}</strong><small>{result.admission_no}</small></td><td>{result.class_name}<small>{result.academic_year} · {result.term_name}</small></td><td>{result.average_mark === null ? "—" : `${Number(result.average_mark).toFixed(1)}%`}</td><td>{result.class_position && result.class_size ? `${result.class_position} / ${result.class_size}` : "—"}</td><td>{result.division ?? "—"}</td></tr>)}
          </tbody></table></div> : <EmptyState>No term results are recorded yet.</EmptyState>}
        </section>
      </>
    );
  }
  if (section === "Report cards") {
    return (
      <>
        <SectionHeading eyebrow="LEARNER REPORTS" title="Report cards" description="Track approval and publication status for every prepared report." />
        <section className="surface-card"><div className="table-scroll"><table><thead><tr><th>Learner</th><th>Term</th><th>Class</th><th>Approval</th><th>Publication</th><th>Comments</th></tr></thead><tbody>
          {data.report_cards.map((report) => <tr key={report.report_id}><td><strong>{report.learner}</strong><small>{report.admission_no}</small></td><td>{report.academic_year} · {report.term_name}</td><td>{report.class_name ?? "—"}</td><td><span className={`status-pill ${report.is_approved ? "status-live" : "status-warn"}`}>{report.is_approved ? "Approved" : "Pending"}</span></td><td><span className={`status-pill ${report.is_published ? "status-live" : "status-warn"}`}>{report.is_published ? "Published" : "Unpublished"}</span></td><td>{report.class_teacher_comment || report.head_teacher_comment ? "Added" : "None"}</td></tr>)}
        </tbody></table></div>{!data.report_cards.length ? <EmptyState>No report cards have been prepared yet.</EmptyState> : null}</section>
      </>
    );
  }
  if (section === "Malpractice") {
    return <MalpracticeManagement cases={data.malpractice_cases} token={token} refresh={refresh} notify={notify} />;
  }
  if (section === "Audit log") {
    return (
      <>
        <SectionHeading eyebrow="SYSTEM HISTORY" title="Audit log" description="Recent access and record changes by authenticated users." />
        <section className="surface-card">
          <div className="card-heading"><div><h2>Audit events</h2><p>Up to 500 latest entries.</p></div>
            <label className="compact-select">Action
              <select value={auditFilter} onChange={(event) => setAuditFilter(event.target.value)}>
                {["All", "LOGIN", "INSERT", "UPDATE", "DELETE", "ACCESS"].map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
          </div>
          {auditError ? <p className="inline-alert alert-error">{auditError}</p> : null}
          {auditEntries.length ? <div className="table-scroll"><table><thead><tr><th>Time</th><th>User</th><th>Action</th><th>Record</th><th>Details</th></tr></thead><tbody>
            {auditEntries.map((entry) => <tr key={entry.log_id}><td>{entry.action_time}</td><td>{entry.username ?? "Unknown"}</td><td><span className="role-tag">{entry.action}</span></td><td>{entry.table_affected}{entry.record_id ? ` #${entry.record_id}` : ""}</td><td>{entry.details}</td></tr>)}
          </tbody></table></div> : <EmptyState>{auditError ? "Unable to load audit entries." : "No audit entries match this filter."}</EmptyState>}
        </section>
      </>
    );
  }
  if (section === "Database") {
    return (
      <>
        <SectionHeading
          eyebrow="SCHOOL RECORDS"
          title="Database overview"
          description="A live summary of the records currently stored in the shared school database."
        />
        <div className="metric-grid">
          {data.system_records.map((record, index) => (
            <Metric
              key={record.table}
              label={record.table.replaceAll("_", " ")}
              value={record.count}
              detail="records in database"
              tone={(["green", "blue", "gold", "coral"] as const)[index % 4]}
            />
          ))}
        </div>
      </>
    );
  }

  type AdminRecordSection =
    | "Students"
    | "Staff"
    | "Classes"
    | "Subjects"
    | "Terms"
    | "Grading scales";

  function isAdminRecordSection(value: string): value is AdminRecordSection {
    return ["Students", "Staff", "Classes", "Subjects", "Terms", "Grading scales"].includes(value);
  }

  type RecordField = {
    key: string;
    label: string;
    type: "text" | "date" | "number" | "select" | "checkbox";
    required?: boolean;
    nullable?: boolean;
    numeric?: boolean;
    options?: { value: string; label: string }[];
  };

  function renderAdminRecordManager({
    data,
    section,
    token,
    refresh,
    notify,
    recordId,
    setRecordId,
    values,
    setValues,
    saving,
    setSaving,
  }: {
    data: AdminWorkspace;
    section: AdminRecordSection;
    token: string;
    refresh: () => void;
    notify: (text: string, kind?: Toast["kind"]) => void;
    recordId: string;
    setRecordId: (value: string) => void;
    values: Record<string, string>;
    setValues: (
      value:
        | Record<string, string>
        | ((current: Record<string, string>) => Record<string, string>),
    ) => void;
    saving: boolean;
    setSaving: (value: boolean) => void;
  }) {
    const entityBySection: Record<AdminRecordSection, string> = {
      Students: "students",
      Staff: "staff",
      Classes: "classes",
      Subjects: "subjects",
      Terms: "terms",
      "Grading scales": "grading_scales",
    };
    const fields: Record<AdminRecordSection, RecordField[]> = {
      Students: [
        { key: "admission_no", label: "Admission number", type: "text", required: true },
        { key: "first_name", label: "First name", type: "text", required: true },
        { key: "last_name", label: "Last name", type: "text", required: true },
        { key: "date_of_birth", label: "Date of birth", type: "date", required: true },
        { key: "gender", label: "Gender", type: "select", required: true, options: ["Male", "Female"].map((value) => ({ value, label: value })) },
        { key: "school_level", label: "School level", type: "select", required: true, options: ["Nursery", "Primary", "Secondary"].map((value) => ({ value, label: value })) },
        { key: "class_id", label: "Class", type: "select", numeric: true, nullable: true, options: [{ value: "", label: "Not assigned" }, ...data.classes.map((item) => ({ value: String(item.class_id), label: `${item.class_name}${item.stream ? ` · ${item.stream}` : ""}` }))] },
        { key: "status", label: "Status", type: "select", required: true, options: ["Active", "Transferred", "Graduated", "Withdrawn"].map((value) => ({ value, label: value })) },
      ],
      Staff: [
        { key: "staff_no", label: "Staff number", type: "text", required: true },
        { key: "first_name", label: "First name", type: "text", required: true },
        { key: "last_name", label: "Last name", type: "text", required: true },
        { key: "gender", label: "Gender", type: "select", required: true, options: ["Male", "Female"].map((value) => ({ value, label: value })) },
        { key: "phone", label: "Phone", type: "text" },
        { key: "email", label: "Email", type: "text" },
        { key: "staff_type", label: "Staff type", type: "select", required: true, options: ["Teaching", "Non-Teaching", "Administration"].map((value) => ({ value, label: value })) },
        { key: "status", label: "Status", type: "select", required: true, options: ["Active", "On Leave", "Suspended", "Exited"].map((value) => ({ value, label: value })) },
      ],
      Classes: [
        { key: "class_name", label: "Class name", type: "text", required: true },
        { key: "stream", label: "Stream", type: "text" },
        { key: "school_level", label: "School level", type: "select", required: true, options: ["Nursery", "Primary", "Secondary"].map((value) => ({ value, label: value })) },
        { key: "class_teacher_id", label: "Class teacher", type: "select", numeric: true, nullable: true, options: [{ value: "", label: "Unassigned" }, ...data.staff.filter((item) => item.staff_type === "Teaching" && item.status === "Active").map((item) => ({ value: String(item.staff_id), label: `${item.first_name} ${item.last_name}` }))] },
        { key: "capacity", label: "Capacity", type: "number", numeric: true, nullable: true },
      ],
      Subjects: [
        { key: "subject_code", label: "Subject code", type: "text", required: true },
        { key: "subject_name", label: "Subject name", type: "text", required: true },
        { key: "school_level", label: "School level", type: "select", required: true, options: ["Nursery", "Primary", "Secondary"].map((value) => ({ value, label: value })) },
        { key: "is_core", label: "Core subject", type: "checkbox" },
      ],
      Terms: [
        { key: "academic_year", label: "Academic year", type: "text", required: true },
        { key: "term_name", label: "Term", type: "select", required: true, options: ["Term 1", "Term 2", "Term 3"].map((value) => ({ value, label: value })) },
        { key: "start_date", label: "Start date", type: "date", required: true },
        { key: "end_date", label: "End date", type: "date", required: true },
        { key: "is_current", label: "Current term", type: "checkbox" },
      ],
      "Grading scales": [
        { key: "school_level", label: "School level", type: "select", required: true, options: ["Nursery", "Primary", "Secondary"].map((value) => ({ value, label: value })) },
        { key: "grade_symbol", label: "Grade symbol", type: "text", required: true },
        { key: "lower_mark", label: "Lower mark", type: "number", required: true, numeric: true },
        { key: "upper_mark", label: "Upper mark", type: "number", required: true, numeric: true },
        { key: "grade_points", label: "Grade points", type: "number", numeric: true, nullable: true },
        { key: "comment", label: "Grade comment", type: "text" },
      ],
    };
    const idBySection: Record<AdminRecordSection, string> = {
      Students: "student_id",
      Staff: "staff_id",
      Classes: "class_id",
      Subjects: "subject_id",
      Terms: "term_id",
      "Grading scales": "grade_id",
    };
    const rows: Record<string, unknown>[] = section === "Students"
      ? data.students.map((row) => ({ ...row }))
      : section === "Staff"
        ? data.staff.map((row) => ({ ...row }))
        : section === "Classes"
          ? data.classes.map((row) => ({ ...row }))
          : section === "Subjects"
            ? data.subjects.map((row) => ({ ...row }))
            : section === "Terms"
              ? data.terms.map((row) => ({ ...row }))
              : data.grading_scales.map((row) => ({ ...row }));
    const activeFields = fields[section];
    const reset = () => {
      setRecordId("");
      setValues({});
    };
    const save = async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const record: Record<string, unknown> = {};
      for (const field of activeFields) {
        const value = values[field.key] ?? (field.type === "checkbox" ? "false" : "");
        if (field.type === "checkbox") record[field.key] = value === "true";
        else if (field.numeric) record[field.key] = value === "" && field.nullable ? null : Number(value);
        else record[field.key] = value;
      }
      if (recordId) record.id = Number(recordId);
      setSaving(true);
      try {
        await saveAdminRecord(token, entityBySection[section], record);
        notify(`${section.slice(0, -1)} record ${recordId ? "updated" : "created"}.`);
        reset();
        refresh();
      } catch (saveError) {
        notify(saveError instanceof Error ? saveError.message : "Unable to save this record.", "error");
      } finally {
        setSaving(false);
      }
    };
    const edit = (row: Record<string, unknown>) => {
      setRecordId(String(row[idBySection[section]]));
      setValues(Object.fromEntries(activeFields.map((field) => [
        field.key,
        field.type === "checkbox"
          ? String(Boolean(row[field.key]))
          : row[field.key] === null || row[field.key] === undefined
            ? ""
            : String(row[field.key]),
      ])));
    };

    return (
      <>
        <SectionHeading eyebrow="SCHOOL RECORDS" title={section} description={`Create and update ${section.toLowerCase()} stored in the shared school database.`} />
        <div className="two-column-layout">
          <section className="surface-card form-card">
            <div className="card-heading"><div><h2>{recordId ? "Update record" : `Add ${section.toLowerCase().replace(/s$/, "")}`}</h2><p>Changes are saved to the database.</p></div></div>
            <form className="form-stack" onSubmit={(event) => void save(event)}>
              {activeFields.map((field) => (
                field.type === "checkbox" ? (
                  <label className="checkbox-label" key={field.key}>
                    <input type="checkbox" checked={(values[field.key] ?? "false") === "true"} onChange={(event) => setValues((current) => ({ ...current, [field.key]: String(event.target.checked) }))} />
                    {field.label}
                  </label>
                ) : (
                  <label key={field.key}>
                    {field.label}
                    {field.type === "select" ? (
                      <select required={field.required} value={values[field.key] ?? ""} onChange={(event) => setValues((current) => ({ ...current, [field.key]: event.target.value }))}>
                        <option value="">Select {field.label.toLowerCase()}</option>
                        {field.options?.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}
                      </select>
                    ) : (
                      <input type={field.type} required={field.required} value={values[field.key] ?? ""} onChange={(event) => setValues((current) => ({ ...current, [field.key]: event.target.value }))} />
                    )}
                  </label>
                )
              ))}
              <div className="button-row">
                <button className="button button-primary" disabled={saving}>{saving ? "Saving…" : recordId ? "Save changes" : "Create record"}</button>
                {recordId ? <button className="button button-outline" type="button" onClick={reset}>Cancel edit</button> : null}
              </div>
            </form>
          </section>
          <section className="surface-card">
            <div className="card-heading"><div><h2>Current records</h2><p>Select a record to edit it.</p></div><span className="badge">{rows.length} records</span></div>
            {rows.length ? <div className="table-scroll"><table><thead><tr><th>Record</th><th>Details</th><th>Status</th><th /></tr></thead><tbody>
              {rows.map((row) => {
                const label = String(row[activeFields[0].key] ?? "Record");
                const detail = activeFields.slice(1, 3).map((field) => String(row[field.key] ?? "")).filter(Boolean).join(" · ");
                return <tr key={String(row[idBySection[section]])}><td><strong>{label}</strong><small>#{String(row[idBySection[section]])}</small></td><td>{detail || "—"}</td><td>{String(row.status ?? (row.is_current ? "Current" : row.is_approved ? "Approved" : ""))}</td><td className="table-action"><button className="text-button" onClick={() => edit(row)}>Edit</button></td></tr>;
              })}
            </tbody></table></div> : <EmptyState>No records are available yet.</EmptyState>}
          </section>
        </div>
      </>
    );
  }
  return (
    <>
      <SectionHeading
        eyebrow="ADMINISTRATOR OVERVIEW"
        title={`Good day, ${fullName}`}
        description="Manage school access and keep an eye on the records powering the examination system."
        action={
          <button className="button button-primary" onClick={() => notify("Choose User accounts to add a database-backed login.")}>
            + Create account
          </button>
        }
      />
      <div className="metric-grid">
        <Metric label="User accounts" value={data.users.length} detail="across all roles" />
        <Metric label="Active learners" value={data.students.filter((item) => item.status === "Active").length} detail="student records" tone="blue" />
        <Metric label="Staff members" value={data.staff.length} detail="school staff records" tone="gold" />
        <Metric label="Classes" value={data.classes.length} detail="registered classes" tone="coral" />
      </div>
      <section className="surface-card">
        <div className="card-heading">
          <div>
            <h2>Recent user accounts</h2>
            <p>Accounts and assigned roles from the live database.</p>
          </div>
          <span className="badge">{data.users.length} total</span>
        </div>
        <UserTable users={data.users.slice(0, 6)} token={token} refresh={refresh} notify={notify} />
      </section>
    </>
  );
}

function AccountManagement({
  data,
  token,
  refresh,
  notify,
  currentUsername,
  onSelfPasswordReset,
}: {
  data: AdminWorkspace;
  token: string;
  refresh: () => void;
  notify: (text: string, kind?: Toast["kind"]) => void;
  currentUsername: string;
  onSelfPasswordReset: () => void;
}) {
  const [accountRole, setAccountRole] = useState<AccountRole>("Subject Teacher");
  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [linkedId, setLinkedId] = useState("");
  const [saving, setSaving] = useState(false);
  const needsStudent = accountRole === "Student";
  const needsStaff =
    accountRole !== "Student" &&
    accountRole !== "Administrator" &&
    accountRole !== "Head Teacher";

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!username.trim() || !fullName.trim() || password.length < 8) {
      notify("Enter a username, full name, and password with at least 8 characters.", "error");
      return;
    }
    if ((needsStudent || needsStaff) && !linkedId) {
      notify("Link this account to an existing student or staff record.", "error");
      return;
    }
    setSaving(true);
    try {
      await saveAdminUser(token, {
        username: username.trim(),
        full_name: fullName.trim(),
        password,
        role: accountRole,
        linked_id: linkedId ? Number(linkedId) : null,
      });
      setUsername("");
      setFullName("");
      setPassword("");
      setLinkedId("");
      notify("User account created in the shared database.");
      refresh();
    } catch (saveError) {
      notify(saveError instanceof Error ? saveError.message : "Unable to create account.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <SectionHeading
        eyebrow="ACCESS CONTROL"
        title="User accounts"
        description="Create database-backed accounts and manage access for staff and learners."
      />
      <div className="two-column-layout">
        <section className="surface-card form-card">
          <div className="card-heading">
            <div>
              <h2>Create account</h2>
              <p>Credentials are stored securely as a password hash.</p>
            </div>
            <span className="card-icon">＋</span>
          </div>
          <form className="form-stack" onSubmit={submit}>
            <div className="form-row">
              <label>
                Full name
                <input value={fullName} onChange={(event) => setFullName(event.target.value)} required maxLength={100} />
              </label>
              <label>
                Username
                <input value={username} onChange={(event) => setUsername(event.target.value)} required maxLength={50} autoCapitalize="none" />
              </label>
            </div>
            <label>
              Initial password
              <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={8} autoComplete="new-password" />
              <small>Use at least 8 characters.</small>
            </label>
            <label>
              Account role
              <select value={accountRole} onChange={(event) => { setAccountRole(event.target.value as AccountRole); setLinkedId(""); }}>
                {roles.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            {needsStaff ? (
              <label>
                Link staff record
                <select value={linkedId} onChange={(event) => setLinkedId(event.target.value)} required>
                  <option value="">Select a staff member</option>
                  {data.staff.filter((staff) => staff.status === "Active").map((staff) => (
                    <option value={staff.staff_id} key={staff.staff_id}>
                      {staff.first_name} {staff.last_name} · {staff.staff_no}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
            {needsStudent ? (
              <label>
                Link active student
                <select value={linkedId} onChange={(event) => setLinkedId(event.target.value)} required>
                  <option value="">Select a student</option>
                  {data.students.filter((student) => student.status === "Active").map((student) => (
                    <option value={student.student_id} key={student.student_id}>
                      {student.first_name} {student.last_name} · {student.admission_no}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
            <button className="button button-primary" disabled={saving}>
              {saving ? "Creating account…" : "Create database account"}
            </button>
          </form>
        </section>
        <section className="surface-card">
          <div className="card-heading">
            <div>
              <h2>Account access</h2>
              <p>Deactivate access without removing the account history.</p>
            </div>
            <span className="badge">{data.users.length} accounts</span>
          </div>
          <UserTable
            users={data.users}
            token={token}
            refresh={refresh}
            notify={notify}
            currentUsername={currentUsername}
            onSelfPasswordReset={onSelfPasswordReset}
            showPasswordReset
          />
        </section>
      </div>
    </>
  );
}

function UserTable({
  users,
  token,
  refresh,
  notify,
  currentUsername,
  onSelfPasswordReset,
  showPasswordReset = false,
}: {
  users: AdminWorkspace["users"];
  token: string;
  refresh: () => void;
  notify: (text: string, kind?: Toast["kind"]) => void;
  currentUsername?: string;
  onSelfPasswordReset?: () => void;
  showPasswordReset?: boolean;
}) {
  const [busyId, setBusyId] = useState<number | null>(null);
  const [passwordUserId, setPasswordUserId] = useState<number | null>(null);
  const [passwordSavingId, setPasswordSavingId] = useState<number | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const toggle = async (userId: number, active: boolean) => {
    setBusyId(userId);
    try {
      await toggleAdminUser(token, userId, !active);
      notify(active ? "Account access deactivated." : "Account access restored.");
      refresh();
    } catch (toggleError) {
      notify(toggleError instanceof Error ? toggleError.message : "Unable to update account.", "error");
    } finally {
      setBusyId(null);
    }
  };

  const resetPassword = async (
    event: FormEvent<HTMLFormElement>,
    user: AdminWorkspace["users"][number],
  ) => {
    event.preventDefault();
    if (newPassword.length < 10) {
      notify("Use a password with at least 10 characters.", "error");
      return;
    }
    if (newPassword !== confirmPassword) {
      notify("The password entries do not match.", "error");
      return;
    }
    setPasswordSavingId(user.user_id);
    try {
      await resetAdminUserPassword(token, user.user_id, newPassword);
      setPasswordUserId(null);
      setNewPassword("");
      setConfirmPassword("");
      if (user.username === currentUsername) {
        onSelfPasswordReset?.();
        return;
      }
      notify(`Password updated for ${user.username}. Their current sessions are now invalid.`);
      refresh();
    } catch (resetError) {
      notify(resetError instanceof Error ? resetError.message : "Unable to reset the password.", "error");
    } finally {
      setPasswordSavingId(null);
    }
  };

  if (!users.length) return <EmptyState>No user accounts are available yet.</EmptyState>;
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr><th>Account</th><th>Role</th><th>Status</th><th>Actions</th></tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <Fragment key={user.user_id}>
              <tr>
                <td>
                  <strong>{user.full_name}</strong>
                  <small>@{user.username}</small>
                </td>
                <td><span className="role-tag">{user.role}</span></td>
                <td><span className={`status-pill ${user.is_active ? "status-live" : "status-off"}`}>{user.is_active ? "Active" : "Inactive"}</span></td>
                <td className="table-action">
                  <div className="account-actions">
                    <button
                      className="text-button"
                      disabled={busyId === user.user_id || passwordSavingId === user.user_id}
                      onClick={() => void toggle(user.user_id, Boolean(user.is_active))}
                    >
                      {busyId === user.user_id ? "Saving…" : user.is_active ? "Deactivate" : "Activate"}
                    </button>
                    {showPasswordReset ? (
                      <button
                        className="text-button"
                        type="button"
                        disabled={passwordSavingId === user.user_id}
                        aria-expanded={passwordUserId === user.user_id}
                        onClick={() => {
                          setPasswordUserId(passwordUserId === user.user_id ? null : user.user_id);
                          setNewPassword("");
                          setConfirmPassword("");
                        }}
                      >
                        {passwordUserId === user.user_id ? "Cancel reset" : "Reset password"}
                      </button>
                    ) : null}
                  </div>
                </td>
              </tr>
              {showPasswordReset && passwordUserId === user.user_id ? (
                <tr className="account-password-row">
                  <td colSpan={4}>
                    <form className="form-stack account-password-form" onSubmit={(event) => void resetPassword(event, user)}>
                      <div className="form-row">
                        <label>
                          New password
                          <input
                            type="password"
                            value={newPassword}
                            onChange={(event) => setNewPassword(event.target.value)}
                            minLength={10}
                            maxLength={255}
                            autoComplete="new-password"
                            required
                          />
                        </label>
                        <label>
                          Confirm new password
                          <input
                            type="password"
                            value={confirmPassword}
                            onChange={(event) => setConfirmPassword(event.target.value)}
                            minLength={10}
                            maxLength={255}
                            autoComplete="new-password"
                            required
                          />
                        </label>
                      </div>
                      <p className="account-password-note">
                        Passwords are never displayed. Resetting one signs that user out of existing sessions.
                      </p>
                      <div className="account-password-actions">
                        <button className="button button-primary" disabled={passwordSavingId === user.user_id}>
                          {passwordSavingId === user.user_id ? "Updating…" : "Update password"}
                        </button>
                      </div>
                    </form>
                  </td>
                </tr>
              ) : null}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function MalpracticeManagement({
  cases,
  token,
  refresh,
  notify,
}: {
  cases: AdminWorkspace["malpractice_cases"];
  token: string;
  refresh: () => void;
  notify: (text: string, kind?: Toast["kind"]) => void;
}) {
  const [busyId, setBusyId] = useState<number | null>(null);
  const resolve = async (caseId: number) => {
    setBusyId(caseId);
    try {
      await resolveMalpractice(token, caseId);
      notify("Malpractice case marked as resolved.");
      refresh();
    } catch (resolveError) {
      notify(resolveError instanceof Error ? resolveError.message : "Unable to resolve this case.", "error");
    } finally {
      setBusyId(null);
    }
  };
  return (
    <section className="surface-card">
      <div className="card-heading"><div><h2>Malpractice register</h2><p>Reported incidents and current resolution status.</p></div><span className="badge">{cases.length} cases</span></div>
      {cases.length ? <div className="table-scroll"><table><thead><tr><th>Learner</th><th>Exam / paper</th><th>Offence</th><th>Penalty</th><th>Date</th><th>Status</th><th /></tr></thead><tbody>
        {cases.map((item) => <tr key={item.case_id}><td><strong>{item.learner}</strong><small>{item.admission_no}</small></td><td>{item.exam_name}<small>{item.subject_name}{item.class_name ? ` · ${item.class_name}` : ""}</small></td><td>{item.offence}</td><td>{item.penalty ?? "—"}</td><td>{formatDate(item.case_date)}</td><td><span className={`status-pill ${item.case_status === "Open" ? "status-warn" : "status-live"}`}>{item.case_status}</span></td><td className="table-action">{item.case_status === "Open" ? <button className="text-button" disabled={busyId === item.case_id} onClick={() => void resolve(item.case_id)}>{busyId === item.case_id ? "Saving…" : "Resolve"}</button> : "—"}</td></tr>)}
      </tbody></table></div> : <EmptyState>No malpractice cases have been reported.</EmptyState>}
    </section>
  );
}

function DirectorView({
  data,
  section,
  token,
  refresh,
  notify,
}: {
  data: DirectorWorkspace;
  section: string;
  token: string;
  refresh: () => void;
  notify: (text: string, kind?: Toast["kind"]) => void;
}) {
  const [saving, setSaving] = useState(false);
  const [examName, setExamName] = useState("");
  const [examType, setExamType] = useState("End of Term");
  const [termId, setTermId] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [examId, setExamId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [classId, setClassId] = useState("");
  const [paperNo, setPaperNo] = useState("");
  const [maxMarks, setMaxMarks] = useState("100");
  const [passMark, setPassMark] = useState("");
  const [setterId, setSetterId] = useState("");
  const [paperId, setPaperId] = useState("");
  const [examDate, setExamDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [venue, setVenue] = useState("");
  const [invigilatorId, setInvigilatorId] = useState("");
  const [statusBusyId, setStatusBusyId] = useState<number | null>(null);
  const [casePaperId, setCasePaperId] = useState("");
  const [caseStudentId, setCaseStudentId] = useState("");
  const [offence, setOffence] = useState("");
  const [penalty, setPenalty] = useState("");

  const save = async (
    event: FormEvent<HTMLFormElement>,
    operation: () => Promise<unknown>,
    success: string,
  ) => {
    event.preventDefault();
    setSaving(true);
    try {
      await operation();
      notify(success);
      refresh();
    } catch (saveError) {
      notify(saveError instanceof Error ? saveError.message : "Unable to save this record.", "error");
    } finally {
      setSaving(false);
    }
  };
  const advanceExam = async (id: number, status: string) => {
    setStatusBusyId(id);
    try {
      await updateExamStatus(token, id, status);
      notify(`Examination status changed to ${status}.`);
      refresh();
    } catch (statusError) {
      notify(statusError instanceof Error ? statusError.message : "Unable to update examination status.", "error");
    } finally {
      setStatusBusyId(null);
    }
  };

  if (section === "Exams") {
    return (
      <>
        <SectionHeading eyebrow="ACADEMIC PLANNING" title="Examinations" description="Create examination events and manage their academic period." />
        <section className="surface-card form-card">
          <h2>Create examination</h2>
          <form className="form-stack" onSubmit={(event) => void save(event, () => createExam(token, {
            exam_name: examName.trim(),
            exam_type: examType,
            term_id: Number(termId),
            start_date: startDate,
            end_date: endDate,
            weight_percent: 100,
          }), "Examination created in the shared database.")}>
            <div className="form-row">
              <label>Examination name<input value={examName} onChange={(event) => setExamName(event.target.value)} required maxLength={80} /></label>
              <label>Type<select value={examType} onChange={(event) => setExamType(event.target.value)}>
                {["Continuous Assessment", "Beginning of Term", "Mid Term", "End of Term", "Mock", "National"].map((item) => <option key={item}>{item}</option>)}
              </select></label>
            </div>
            <label>Academic term<select value={termId} onChange={(event) => setTermId(event.target.value)} required>
              <option value="">Select a term</option>
              {data.terms.map((term) => <option key={term.term_id} value={term.term_id}>{term.academic_year} · {term.term_name}</option>)}
            </select></label>
            <div className="form-row">
              <label>Start date<input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} required /></label>
              <label>End date<input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} required /></label>
            </div>
            <button className="button button-primary" disabled={saving || !data.terms.length}>{saving ? "Saving…" : "Create examination"}</button>
          </form>
        </section>
        <section className="surface-card">
          <div className="card-heading"><div><h2>Examination register</h2><p>Current and previous examination events.</p></div><span className="badge">{data.exams.length} exams</span></div>
          <div className="table-scroll"><table><thead><tr><th>Examination</th><th>Term</th><th>Dates</th><th>Status</th><th /></tr></thead><tbody>
            {data.exams.map((exam) => {
              const nextStatus = exam.status === "Planned" ? "Ongoing" : exam.status === "Ongoing" ? "Marking" : exam.status === "Marking" ? "Published" : null;
              return <tr key={exam.exam_id}><td><strong>{exam.exam_name}</strong><small>{exam.exam_type}</small></td><td>{exam.academic_year} · {exam.term_name}</td><td>{formatDate(exam.start_date)} – {formatDate(exam.end_date)}</td><td><span className="status-pill status-live">{exam.status}</span></td><td className="table-action">{nextStatus ? <button className="text-button" disabled={statusBusyId === exam.exam_id} onClick={() => void advanceExam(exam.exam_id, nextStatus)}>{statusBusyId === exam.exam_id ? "Saving…" : `Set ${nextStatus}`}</button> : "—"}</td></tr>;
            })}
          </tbody></table></div>
        </section>
      </>
    );
  }

  if (section === "Papers") {
    return (
      <>
        <SectionHeading eyebrow="PAPER SETUP" title="Examination papers" description="Assign a subject and class to an examination, then choose the setter." />
        <section className="surface-card form-card">
          <h2>Create paper assignment</h2>
          <form className="form-stack" onSubmit={(event) => void save(event, () => createPaper(token, {
            exam_id: Number(examId),
            subject_id: Number(subjectId),
            class_id: Number(classId),
            paper_no: paperNo.trim(),
            max_marks: Number(maxMarks),
            pass_mark: passMark ? Number(passMark) : null,
            setter_id: setterId ? Number(setterId) : null,
          }), "Examination paper created.")}>
            <div className="form-row">
              <label>Examination<select value={examId} onChange={(event) => setExamId(event.target.value)} required><option value="">Select exam</option>{data.exams.map((exam) => <option key={exam.exam_id} value={exam.exam_id}>{exam.exam_name}</option>)}</select></label>
              <label>Subject<select value={subjectId} onChange={(event) => setSubjectId(event.target.value)} required><option value="">Select subject</option>{data.subjects.map((subject) => <option key={subject.subject_id} value={subject.subject_id}>{subject.subject_name}</option>)}</select></label>
            </div>
            <div className="form-row">
              <label>Class<select value={classId} onChange={(event) => setClassId(event.target.value)} required><option value="">Select class</option>{data.classes.map((schoolClass) => <option key={schoolClass.class_id} value={schoolClass.class_id}>{schoolClass.class_name}{schoolClass.stream ? ` · ${schoolClass.stream}` : ""}</option>)}</select></label>
              <label>Paper number<input value={paperNo} onChange={(event) => setPaperNo(event.target.value)} maxLength={10} placeholder="Optional" /></label>
            </div>
            <div className="form-row">
              <label>Maximum marks<input type="number" min="1" value={maxMarks} onChange={(event) => setMaxMarks(event.target.value)} required /></label>
              <label>Pass mark<input type="number" min="0" value={passMark} onChange={(event) => setPassMark(event.target.value)} placeholder="Optional" /></label>
            </div>
            <label>Paper setter<select value={setterId} onChange={(event) => setSetterId(event.target.value)}><option value="">Unassigned</option>{data.staff.filter((staff) => staff.staff_type === "Teaching").map((staff) => <option key={staff.staff_id} value={staff.staff_id}>{staff.full_name}</option>)}</select></label>
            <button className="button button-primary" disabled={saving || !data.exams.length || !data.subjects.length || !data.classes.length}>{saving ? "Saving…" : "Create paper"}</button>
          </form>
        </section>
        <section className="surface-card"><div className="card-heading"><div><h2>Paper register</h2><p>Paper assignments from the shared database.</p></div><span className="badge">{data.papers.length} papers</span></div>
          <div className="table-scroll"><table><thead><tr><th>Paper</th><th>Class</th><th>Maximum</th><th>Setter</th></tr></thead><tbody>
            {data.papers.map((paper) => <tr key={paper.paper_id}><td><strong>{paper.subject_name}</strong><small>{paper.exam_name}{paper.paper_no ? ` · Paper ${paper.paper_no}` : ""}</small></td><td>{paper.class_name}{paper.stream ? ` · ${paper.stream}` : ""}</td><td>{paper.max_marks}</td><td>{paper.setter_name ?? "Unassigned"}</td></tr>)}
          </tbody></table></div>
        </section>
      </>
    );
  }

  if (section === "Timetable") {
    return (
      <>
        <SectionHeading eyebrow="EXAMINATION SCHEDULE" title="Timetable" description="Schedule papers and assign active staff as invigilators." />
        <section className="surface-card form-card">
          <h2>Schedule a paper</h2>
          <form className="form-stack" onSubmit={(event) => void save(event, () => createTimetableEntry(token, {
            paper_id: Number(paperId),
            exam_date: examDate,
            start_time: startTime,
            end_time: endTime,
            venue: venue.trim(),
            invigilator_id: invigilatorId ? Number(invigilatorId) : null,
          }), "Paper added to the examination timetable.")}>
            <label>Paper<select value={paperId} onChange={(event) => setPaperId(event.target.value)} required><option value="">Select paper</option>{data.papers.map((paper) => <option key={paper.paper_id} value={paper.paper_id}>{paper.exam_name} · {paper.subject_name} · {paper.class_name}</option>)}</select></label>
            <div className="form-row">
              <label>Exam date<input type="date" value={examDate} onChange={(event) => setExamDate(event.target.value)} required /></label>
              <label>Venue<input value={venue} onChange={(event) => setVenue(event.target.value)} maxLength={60} /></label>
            </div>
            <div className="form-row">
              <label>Start time<input type="time" value={startTime} onChange={(event) => setStartTime(event.target.value)} required /></label>
              <label>End time<input type="time" value={endTime} onChange={(event) => setEndTime(event.target.value)} required /></label>
            </div>
            <label>Invigilator<select value={invigilatorId} onChange={(event) => setInvigilatorId(event.target.value)}><option value="">Unassigned</option>{data.staff.map((staff) => <option key={staff.staff_id} value={staff.staff_id}>{staff.full_name}</option>)}</select></label>
            <button className="button button-primary" disabled={saving || !data.papers.length}>{saving ? "Saving…" : "Add to timetable"}</button>
          </form>
        </section>
        <section className="surface-card"><div className="card-heading"><div><h2>Scheduled papers</h2><p>Upcoming and recorded examination sessions.</p></div><span className="badge">{data.timetable.length} scheduled</span></div>
          <div className="table-scroll"><table><thead><tr><th>Paper</th><th>Date &amp; time</th><th>Venue</th><th>Invigilator</th></tr></thead><tbody>
            {data.timetable.map((item) => <tr key={item.timetable_id}><td><strong>{item.subject_name}</strong><small>{item.exam_name} · {item.class_name}</small></td><td>{formatDate(item.exam_date)}<small>{item.start_time.slice(0, 5)} – {item.end_time.slice(0, 5)}</small></td><td>{item.venue ?? "TBC"}</td><td>{item.invigilator_name ?? "Unassigned"}</td></tr>)}
          </tbody></table></div>
        </section>
      </>
    );
  }

  if (section === "Marking progress") {
    return (
      <>
        <SectionHeading eyebrow="MARKING CONTROL" title="Marking progress" description="Track saved marks against active learners in each examination paper." />
        <section className="surface-card"><div className="table-scroll"><table><thead><tr><th>Exam / paper</th><th>Class</th><th>Progress</th><th>Exam status</th></tr></thead><tbody>
          {data.papers.map((paper) => {
            const entered = Number(paper.marks_entered);
            const roster = Number(paper.roster_count);
            return <tr key={paper.paper_id}><td><strong>{paper.subject_name}</strong><small>{paper.exam_name}{paper.paper_no ? ` · Paper ${paper.paper_no}` : ""}</small></td><td>{paper.class_name}{paper.stream ? ` · ${paper.stream}` : ""}</td><td>{entered} / {roster} learners</td><td><span className="status-pill status-live">{paper.status}</span></td></tr>;
          })}
        </tbody></table></div>{!data.papers.length ? <EmptyState>No papers are available to track.</EmptyState> : null}</section>
      </>
    );
  }

  if (section === "Results") {
    return (
      <>
        <SectionHeading eyebrow="EXAMINATION RESULTS" title="Published and saved results" description="Review subject results recorded for all examinations." />
        {data.results.length ? <section className="surface-card"><div className="table-scroll"><table><thead><tr><th>Learner</th><th>Examination</th><th>Subject</th><th>Score</th><th>Grade</th><th>Position</th><th>Teacher comment</th></tr></thead><tbody>
          {data.results.map((result) => <tr key={result.result_id}><td><strong>{result.learner}</strong><small>{result.admission_no}</small></td><td>{result.exam_name}</td><td>{result.subject_name}</td><td>{result.total_score ?? "—"}</td><td>{result.grade_symbol ?? "—"}</td><td>{result.subject_position ?? "—"}</td><td>{result.teacher_comment ?? "—"}</td></tr>)}
        </tbody></table></div></section> : <EmptyState>No subject results are available.</EmptyState>}
      </>
    );
  }

  if (section === "Malpractice") {
    const selectedPaper = data.papers.find((item) => String(item.paper_id) === casePaperId);
    const eligibleStudents = selectedPaper
      ? data.students.filter((student) => student.class_id === selectedPaper.class_id)
      : [];
    return (
      <>
        <SectionHeading eyebrow="EXAM INTEGRITY" title="Malpractice register" description="Record examination incidents and track their resolution." />
        <section className="surface-card form-card">
          <h2>Report an incident</h2>
          <form className="form-stack" onSubmit={(event) => void save(event, () => reportDirectorMalpractice(token, {
            paper_id: Number(casePaperId),
            student_id: Number(caseStudentId),
            offence: offence.trim(),
            penalty: penalty.trim(),
          }), "Malpractice case recorded.")}>
            <label>Paper<select value={casePaperId} onChange={(event) => { setCasePaperId(event.target.value); setCaseStudentId(""); }} required><option value="">Select paper</option>{data.papers.map((item) => <option key={item.paper_id} value={item.paper_id}>{item.exam_name} · {item.subject_name} · {item.class_name}</option>)}</select></label>
            <label>Learner<select value={caseStudentId} onChange={(event) => setCaseStudentId(event.target.value)} required disabled={!eligibleStudents.length}><option value="">Select learner</option>{eligibleStudents.map((student) => <option key={student.student_id} value={student.student_id}>{student.learner} · {student.admission_no}</option>)}</select></label>
            <label>Offence details<input value={offence} onChange={(event) => setOffence(event.target.value)} maxLength={200} required /></label>
            <label>Penalty or action<input value={penalty} onChange={(event) => setPenalty(event.target.value)} maxLength={150} /></label>
            <button className="button button-primary" disabled={saving}>{saving ? "Saving…" : "Record incident"}</button>
          </form>
        </section>
        <MalpracticeManagement cases={data.malpractice_cases} token={token} refresh={refresh} notify={notify} />
      </>
    );
  }

  return (
    <>
      <SectionHeading eyebrow="DIRECTOR OF STUDIES" title="Academic operations" description="Coordinate examinations, papers, and schedules using the live school records." />
      <div className="metric-grid">
        <Metric label="Examinations" value={data.exams.length} detail="in the register" />
        <Metric label="Exam papers" value={data.papers.length} detail="assigned to classes" tone="blue" />
        <Metric label="Scheduled" value={data.timetable.length} detail="timetable entries" tone="gold" />
        <Metric label="Available staff" value={data.staff.length} detail="active staff members" tone="coral" />
      </div>
      <section className="surface-card"><h2>Next scheduled papers</h2><div className="schedule-list">
        {data.timetable.slice(0, 5).map((item) => <div className="schedule-row" key={item.timetable_id}><span className="schedule-date">{formatDate(item.exam_date)}</span><div><strong>{item.subject_name}</strong><small>{item.exam_name} · {item.class_name}</small></div><span className="schedule-time">{item.start_time.slice(0, 5)}</span></div>)}
        {!data.timetable.length ? <EmptyState>No papers have been scheduled yet.</EmptyState> : null}
      </div></section>
    </>
  );
}

function HeadTeacherView({
  data,
  section,
  token,
  refresh,
  notify,
}: {
  data: HeadTeacherWorkspace;
  section: string;
  token: string;
  refresh: () => void;
  notify: (text: string, kind?: Toast["kind"]) => void;
}) {
  const [busyKey, setBusyKey] = useState("");
  const [staffNo, setStaffNo] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [gender, setGender] = useState("Female");
  const [staffType, setStaffType] = useState("Teaching");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [staffSaving, setStaffSaving] = useState(false);
  const pendingApproval = data.reports.filter((report) => !report.is_approved && !report.is_published);
  const approvedReports = data.reports.filter((report) => report.is_approved && !report.is_published);
  const approve = async (reportId: number) => {
    setBusyKey(`approve-${reportId}`);
    try {
      await approveReport(token, reportId);
      notify("Results approved for publication.");
      refresh();
    } catch (approveError) {
      notify(approveError instanceof Error ? approveError.message : "Unable to approve results.", "error");
    } finally {
      setBusyKey("");
    }
  };
  const publish = async (reportId: number) => {
    setBusyKey(`publish-${reportId}`);
    try {
      await publishReport(token, reportId);
      notify("Approved report card published to the learner.");
      refresh();
    } catch (publishError) {
      notify(publishError instanceof Error ? publishError.message : "Unable to publish report.", "error");
    } finally {
      setBusyKey("");
    }
  };
  const saveStaff = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStaffSaving(true);
    try {
      await saveHeadTeacherStaff(token, {
        staff_no: staffNo.trim(),
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        gender,
        staff_type: staffType,
        phone: phone.trim(),
        email: email.trim(),
      });
      setStaffNo("");
      setFirstName("");
      setLastName("");
      setPhone("");
      setEmail("");
      notify("Staff record created.");
      refresh();
    } catch (saveError) {
      notify(saveError instanceof Error ? saveError.message : "Unable to create staff record.", "error");
    } finally {
      setStaffSaving(false);
    }
  };
  const updateStaffStatus = async (staffId: number, status: string) => {
    setBusyKey(`staff-${staffId}`);
    try {
      await setStaffStatus(token, staffId, status);
      notify("Staff status updated.");
      refresh();
    } catch (statusError) {
      notify(statusError instanceof Error ? statusError.message : "Unable to update staff status.", "error");
    } finally {
      setBusyKey("");
    }
  };
  const updateClassTeacher = async (classId: number, value: string) => {
    setBusyKey(`class-${classId}`);
    try {
      await assignClassTeacher(token, classId, value ? Number(value) : null);
      notify("Class teacher assignment updated.");
      refresh();
    } catch (assignmentError) {
      notify(assignmentError instanceof Error ? assignmentError.message : "Unable to update class assignment.", "error");
    } finally {
      setBusyKey("");
    }
  };
  const updateSubjectAssignment = async (staffId: number, subjectId: number, assigned: boolean) => {
    const key = `subject-${staffId}-${subjectId}`;
    setBusyKey(key);
    try {
      await assignSubject(token, staffId, subjectId, assigned);
      notify(assigned ? "Subject assigned to teacher." : "Subject assignment removed.");
      refresh();
    } catch (assignmentError) {
      notify(assignmentError instanceof Error ? assignmentError.message : "Unable to update subject assignment.", "error");
    } finally {
      setBusyKey("");
    }
  };

  if (section === "Staff") {
    return (
      <>
        <SectionHeading eyebrow="STAFF MANAGEMENT" title="Staff directory" description="Create staff records and maintain employment status. Create staff login accounts separately in the Administrator portal." />
        <div className="two-column-layout">
          <section className="surface-card form-card">
            <h2>Add staff member</h2>
            <form className="form-stack" onSubmit={(event) => void saveStaff(event)}>
              <div className="form-row"><label>Staff number<input value={staffNo} onChange={(event) => setStaffNo(event.target.value)} maxLength={20} required /></label><label>Gender<select value={gender} onChange={(event) => setGender(event.target.value)}><option>Female</option><option>Male</option></select></label></div>
              <div className="form-row"><label>First name<input value={firstName} onChange={(event) => setFirstName(event.target.value)} maxLength={50} required /></label><label>Last name<input value={lastName} onChange={(event) => setLastName(event.target.value)} maxLength={50} required /></label></div>
              <label>Staff type<select value={staffType} onChange={(event) => setStaffType(event.target.value)}><option>Teaching</option><option>Non-Teaching</option><option>Administration</option></select></label>
              <div className="form-row"><label>Phone<input value={phone} onChange={(event) => setPhone(event.target.value)} maxLength={20} /></label><label>Email<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} maxLength={100} /></label></div>
              <button className="button button-primary" disabled={staffSaving}>{staffSaving ? "Saving…" : "Create staff record"}</button>
            </form>
          </section>
          <section className="surface-card">
            <div className="card-heading"><div><h2>Staff records</h2><p>Change staff availability without deleting history.</p></div><span className="badge">{data.staff.length} staff</span></div>
            {data.staff.length ? <div className="table-scroll"><table><thead><tr><th>Staff member</th><th>Type</th><th>Status</th></tr></thead><tbody>
              {data.staff.map((staff) => <tr key={staff.staff_id}><td><strong>{staff.first_name} {staff.last_name}</strong><small>{staff.staff_no}</small></td><td>{staff.staff_type}</td><td><select value={staff.status} disabled={busyKey === `staff-${staff.staff_id}`} onChange={(event) => void updateStaffStatus(staff.staff_id, event.target.value)}>{["Active", "On Leave", "Suspended", "Exited"].map((item) => <option key={item}>{item}</option>)}</select></td></tr>)}
            </tbody></table></div> : <EmptyState>No staff records are available.</EmptyState>}
          </section>
        </div>
      </>
    );
  }
  if (section === "Class assignments") {
    const teachers = data.staff.filter((staff) => staff.staff_type === "Teaching" && staff.status === "Active");
    return (
      <>
        <SectionHeading eyebrow="CLASS OWNERSHIP" title="Class assignments" description="Assign each class to an active Teaching staff member." />
        <section className="surface-card"><div className="table-scroll"><table><thead><tr><th>Class</th><th>Level</th><th>Current class teacher</th></tr></thead><tbody>
          {data.classes.map((schoolClass) => <tr key={schoolClass.class_id}><td><strong>{schoolClass.class_name}{schoolClass.stream ? ` · ${schoolClass.stream}` : ""}</strong></td><td>{schoolClass.school_level}</td><td><select value={schoolClass.class_teacher_id ?? ""} disabled={busyKey === `class-${schoolClass.class_id}`} onChange={(event) => void updateClassTeacher(schoolClass.class_id, event.target.value)}><option value="">Unassigned</option>{teachers.map((teacher) => <option key={teacher.staff_id} value={teacher.staff_id}>{teacher.first_name} {teacher.last_name}</option>)}</select></td></tr>)}
        </tbody></table></div>{!data.classes.length ? <EmptyState>No classes are available to assign.</EmptyState> : null}</section>
      </>
    );
  }
  if (section === "Subject assignments") {
    const teachers = data.staff.filter((staff) => staff.staff_type === "Teaching" && staff.status === "Active");
    return (
      <>
        <SectionHeading eyebrow="TEACHING ASSIGNMENTS" title="Subject assignments" description="Manage the subjects that appear in each Subject Teacher workspace." />
        {teachers.length && data.subjects.length ? <section className="surface-card"><div className="table-scroll"><table><thead><tr><th>Teacher</th>{data.subjects.map((subject) => <th key={subject.subject_id}>{subject.subject_name}</th>)}</tr></thead><tbody>
          {teachers.map((teacher) => <tr key={teacher.staff_id}><td><strong>{teacher.first_name} {teacher.last_name}</strong><small>{teacher.staff_no}</small></td>{data.subjects.map((subject) => {
            const assigned = data.subject_assignments.some((item) => item.staff_id === teacher.staff_id && item.subject_id === subject.subject_id);
            return <td key={subject.subject_id}><input type="checkbox" checked={assigned} disabled={busyKey === `subject-${teacher.staff_id}-${subject.subject_id}`} onChange={(event) => void updateSubjectAssignment(teacher.staff_id, subject.subject_id, event.target.checked)} aria-label={`${subject.subject_name} assigned to ${teacher.first_name} ${teacher.last_name}`} /></td>;
          })}</tr>)}
        </tbody></table></div></section> : <EmptyState>Add active Teaching staff and subjects before assigning teaching loads.</EmptyState>}
      </>
    );
  }
  if (section === "Performance") {
    return (
      <>
        <SectionHeading eyebrow="SCHOOL PERFORMANCE" title="Class performance" description="Class-level averages and term-result coverage from saved database records." />
        <section className="surface-card"><div className="table-scroll"><table><thead><tr><th>Class</th><th>Learners with results</th><th>Terms recorded</th><th>Average</th></tr></thead><tbody>
          {data.performance.map((item) => <tr key={item.class_id}><td><strong>{item.class_name}{item.stream ? ` · ${item.stream}` : ""}</strong></td><td>{item.learners}</td><td>{item.terms_recorded}</td><td>{item.average_mark === null ? "—" : `${Number(item.average_mark).toFixed(1)}%`}</td></tr>)}
        </tbody></table></div>{!data.performance.length ? <EmptyState>No class performance records are available.</EmptyState> : null}</section>
      </>
    );
  }

  const reportsToShow = section === "Approvals"
    ? pendingApproval
    : section === "Report cards"
      ? data.reports
      : data.reports.slice(0, 8);
  return (
    <>
      <SectionHeading
        eyebrow="HEAD TEACHER"
        title={section === "Approvals" ? "Result approvals" : section === "Report cards" ? "Report cards" : "School oversight"}
        description="Review term performance, approve complete results, and publish report cards for learners."
      />
      <div className="metric-grid">
        <Metric label="Awaiting approval" value={pendingApproval.length} detail="calculated reports" tone="gold" />
        <Metric label="Ready to publish" value={approvedReports.length} detail="approved reports" />
        <Metric label="Published reports" value={data.reports.filter((report) => report.is_published).length} detail="visible to learners" tone="blue" />
        <Metric label="Report records" value={data.reports.length} detail="in the system" tone="blue" />
      </div>
      <section className="surface-card">
        <div className="card-heading"><div><h2>{section === "Overview" ? "Latest report cards" : section === "Approvals" ? "Approve term results" : "Review and publish"}</h2><p>Results must exist before approval; approved reports can then be published.</p></div><span className="badge">{pendingApproval.length} pending</span></div>
        {reportsToShow.length ? (
          <div className="table-scroll"><table><thead><tr><th>Learner</th><th>Term</th><th>Average</th><th>Class teacher comment</th><th>Status</th><th /></tr></thead><tbody>
            {reportsToShow.map((report) => <tr key={report.report_id}>
              <td><strong>{report.learner}</strong><small>{report.admission_no} · {report.class_name ?? "No class"}</small></td>
              <td>{report.academic_year} · {report.term_name}</td>
              <td>{report.average_mark === null ? "—" : `${Number(report.average_mark).toFixed(1)}%`}</td>
              <td className="comment-cell">{report.class_teacher_comment ?? "No comment"}</td>
              <td><span className={`status-pill ${report.is_published || report.is_approved ? "status-live" : "status-warn"}`}>{report.is_published ? "Published" : report.is_approved ? "Approved" : "Awaiting approval"}</span></td>
              <td className="table-action">
                {!report.is_published && !report.is_approved ? <button className="text-button" disabled={busyKey === `approve-${report.report_id}` || report.average_mark === null} onClick={() => void approve(report.report_id)}>{busyKey === `approve-${report.report_id}` ? "Approving…" : "Approve"}</button>
                  : !report.is_published && report.is_approved ? <button className="text-button" disabled={busyKey === `publish-${report.report_id}`} onClick={() => void publish(report.report_id)}>{busyKey === `publish-${report.report_id}` ? "Publishing…" : "Publish"}</button>
                    : "—"}
              </td>
            </tr>)}
          </tbody></table></div>
        ) : <EmptyState>{section === "Approvals" ? "No calculated reports are awaiting approval." : "No report-card records have been prepared yet."}</EmptyState>}
      </section>
      {section === "Overview" ? <section className="surface-card"><div className="card-heading"><div><h2>Class performance</h2><p>Average marks from recorded terms.</p></div></div><div className="table-scroll"><table><thead><tr><th>Class</th><th>Learners with results</th><th>Average</th></tr></thead><tbody>
        {data.performance.slice(0, 8).map((item) => <tr key={item.class_id}><td>{item.class_name}{item.stream ? ` · ${item.stream}` : ""}</td><td>{item.learners}</td><td>{item.average_mark === null ? "—" : `${Number(item.average_mark).toFixed(1)}%`}</td></tr>)}
      </tbody></table></div></section> : null}
    </>
  );
}

function ClassTeacherView({
  data,
  section,
  token,
  refresh,
  notify,
}: {
  data: ClassTeacherWorkspace;
  section: string;
  token: string;
  refresh: () => void;
  notify: (text: string, kind?: Toast["kind"]) => void;
}) {
  const learners = data.learners.filter((item) => item.student_id !== null);
  const commentRecords = learners.filter((item) => item.term_id && !item.is_published);
  const [selectedKey, setSelectedKey] = useState("");
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);
  const selected = commentRecords.find(
    (item) => `${item.student_id}:${item.term_id}` === selectedKey,
  );
  const classes = new Map(learners.map((item) => [item.class_id, item]));
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selected?.student_id || !selected.term_id || !comment.trim()) {
      notify("Select an unpublished learner report and enter a comment.", "error");
      return;
    }
    setSaving(true);
    try {
      await saveClassComment(token, selected.student_id, selected.term_id, comment.trim());
      setComment("");
      notify("Class teacher comment saved to the shared database.");
      refresh();
    } catch (saveError) {
      notify(saveError instanceof Error ? saveError.message : "Unable to save comment.", "error");
    } finally {
      setSaving(false);
    }
  };
  if (section === "Class results") {
    return (
      <>
        <SectionHeading eyebrow="CLASS RESULTS" title="Class results" description="Review term averages and class positions for learners in your assigned classes." />
        {learners.length ? <section className="surface-card"><div className="table-scroll"><table><thead><tr><th>Learner</th><th>Class</th><th>Term</th><th>Average</th><th>Position</th><th>Report</th></tr></thead><tbody>
          {learners.map((item, index) => <tr key={`${item.student_id}-${item.term_id ?? index}`}><td><strong>{item.learner}</strong><small>{item.admission_no}</small></td><td>{item.class_name}{item.stream ? ` · ${item.stream}` : ""}</td><td>{item.academic_year ? `${item.academic_year} · ${item.term_name}` : "No report"}</td><td>{item.average_mark === null ? "—" : `${Number(item.average_mark).toFixed(1)}%`}</td><td>{item.class_position && item.class_size ? `${item.class_position} / ${item.class_size}` : "—"}</td><td><span className={`status-pill ${item.is_published ? "status-live" : "status-warn"}`}>{item.is_published ? "Published" : "In review"}</span></td></tr>)}
        </tbody></table></div></section> : <EmptyState>No class results are available.</EmptyState>}
      </>
    );
  }
  if (section === "Report comments") {
    return (
      <>
        <SectionHeading eyebrow="REPORT COMMENTS" title="Class teacher comments" description="Add comments to existing unpublished reports for learners in your assigned class." />
        {commentRecords.length ? <section className="surface-card form-card">
          <form className="form-stack" onSubmit={(event) => void save(event)}>
            <label>Learner and term<select value={selectedKey} onChange={(event) => setSelectedKey(event.target.value)} required><option value="">Select report card</option>
              {commentRecords.map((item, index) => <option key={`${item.student_id}-${item.term_id}-${index}`} value={`${item.student_id}:${item.term_id}`}>{item.learner} · {item.academic_year} {item.term_name}</option>)}
            </select></label>
            <label>Teacher comment<textarea rows={5} maxLength={255} value={comment} onChange={(event) => setComment(event.target.value)} required /></label>
            <button className="button button-primary" disabled={saving}>{saving ? "Saving…" : "Save comment"}</button>
          </form>
        </section> : <EmptyState>There are no unpublished report cards available for commenting.</EmptyState>}
      </>
    );
  }
  return (
    <>
      <SectionHeading eyebrow="CLASS TEACHER" title={section === "My class" ? "My class" : "Class overview"} description="Review the roster for your assigned class." />
      <div className="metric-grid">
        <Metric label="Assigned classes" value={classes.size} detail="linked to your account" />
        <Metric label="Learners" value={new Set(learners.map((item) => item.student_id)).size} detail="active learners" tone="blue" />
        <Metric label="Reports to comment" value={commentRecords.length} detail="unpublished reports" tone="gold" />
        <Metric label="School level" value={[...classes.values()].map((item) => item.school_level).filter((value, index, list) => list.indexOf(value) === index).join(", ") || "—"} detail="assigned class levels" tone="coral" />
      </div>
      <section className="surface-card">
        <div className="card-heading"><div><h2>Class register</h2><p>Current learners and their available term results.</p></div></div>
        {learners.length ? <div className="table-scroll"><table><thead><tr><th>Learner</th><th>Class</th><th>Term result</th><th>Position</th></tr></thead><tbody>
          {learners.map((item, index) => <tr key={`${item.student_id}-${item.term_id ?? index}`}><td><strong>{item.learner}</strong><small>{item.admission_no}</small></td><td>{item.class_name}{item.stream ? ` · ${item.stream}` : ""}</td><td>{item.average_mark === null ? "—" : `${Number(item.average_mark).toFixed(1)}%`}</td><td>{item.class_position && item.class_size ? `${item.class_position} / ${item.class_size}` : "—"}</td></tr>)}
        </tbody></table></div> : <EmptyState>No class is assigned to this account yet.</EmptyState>}
      </section>
    </>
  );
}

function SubjectTeacherView({
  data,
  section,
  token,
  refresh,
  notify,
}: {
  data: TeacherWorkspace;
  section: string;
  token: string;
  refresh: () => void;
  notify: (text: string, kind?: Toast["kind"]) => void;
}) {
  const [paperId, setPaperId] = useState("");
  const [drafts, setDrafts] = useState<Record<number, { score: string; absent: boolean }>>({});
  const [saving, setSaving] = useState(false);
  const [commentStudentId, setCommentStudentId] = useState("");
  const [subjectComment, setSubjectComment] = useState("");
  const [caseStudentId, setCaseStudentId] = useState("");
  const [offence, setOffence] = useState("");
  const [penalty, setPenalty] = useState("");
  const paper = data.papers.find((item) => String(item.paper_id) === paperId) ?? data.papers[0];
  const markRows = paper?.students.map((student) => {
    const draft = drafts[student.student_id];
    return {
      ...student,
      score: draft?.score ?? (student.score === null ? "" : String(student.score)),
      absent: draft?.absent ?? student.is_absent,
    };
  }) ?? [];
  const savedMarks = data.papers.reduce(
    (count, item) => count + item.students.filter((student) => student.score !== null || student.is_absent).length,
    0,
  );
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!paper) return;
    const invalid = markRows.find((row) => !row.absent && row.score !== "" && (Number(row.score) < 0 || Number(row.score) > paper.max_marks));
    if (invalid) {
      notify(`Scores must be between 0 and ${paper.max_marks}.`, "error");
      return;
    }
    if (markRows.some((row) => !row.absent && row.score === "")) {
      notify("Enter a score or record each learner as absent.", "error");
      return;
    }
    setSaving(true);
    try {
      const result = await saveMarks(token, paper.paper_id, markRows.map((row) => ({
        student_id: row.student_id,
        score: row.absent ? null : Number(row.score),
        is_absent: row.absent,
      })));
      setDrafts({});
      notify(`${result.saved} learner marks saved to the database.`);
      refresh();
    } catch (saveError) {
      notify(saveError instanceof Error ? saveError.message : "Unable to save marks.", "error");
    } finally {
      setSaving(false);
    }
  };
  const saveAction = async (
    event: FormEvent<HTMLFormElement>,
    operation: () => Promise<unknown>,
    success: string,
  ) => {
    event.preventDefault();
    setSaving(true);
    try {
      await operation();
      notify(success);
      refresh();
    } catch (saveError) {
      notify(saveError instanceof Error ? saveError.message : "Unable to save this record.", "error");
    } finally {
      setSaving(false);
    }
  };

  if (section === "Assigned subjects") {
    return (
      <>
        <SectionHeading eyebrow="TEACHING ASSIGNMENTS" title="Assigned subjects" description="Subjects assigned to you by the Head Teacher, alongside subjects with examination papers." />
        {data.subjects.length ? <section className="surface-card"><div className="table-scroll"><table><thead><tr><th>Subject</th><th>Code</th><th>School level</th><th>Assigned papers</th></tr></thead><tbody>
          {data.subjects.map((subject) => <tr key={subject.subject_id}><td><strong>{subject.subject_name}</strong></td><td>{subject.subject_code}</td><td>{subject.school_level}</td><td>{data.papers.filter((item) => item.subject_id === subject.subject_id).length}</td></tr>)}
        </tbody></table></div></section> : <EmptyState>No subjects have been assigned to your account.</EmptyState>}
      </>
    );
  }

  if (section === "Results") {
    return (
      <>
        <SectionHeading eyebrow="ACADEMIC RESULTS" title="Subject results" description="Review saved subject scores and grades for your assigned examination papers." />
        {data.subject_results.length ? <section className="surface-card"><div className="table-scroll"><table><thead><tr><th>Learner</th><th>Exam</th><th>Subject</th><th>Score</th><th>Grade</th><th>Comment</th></tr></thead><tbody>
          {data.subject_results.map((result) => <tr key={result.result_id}><td><strong>{result.learner}</strong><small>{result.admission_no}</small></td><td>{result.exam_name}</td><td>{result.subject_name}</td><td>{result.total_score ?? "—"}</td><td>{result.grade_symbol ?? "—"}</td><td className="comment-cell">{result.teacher_comment ?? "—"}</td></tr>)}
        </tbody></table></div></section> : <EmptyState>No subject results are available for your assigned papers.</EmptyState>}
      </>
    );
  }
  if (section === "Comments") {
    const commentPaper = paper;
    const existing = commentPaper
      ? data.subject_results.filter((item) => item.exam_id === commentPaper.exam_id && item.subject_id === commentPaper.subject_id)
      : [];
    return (
      <>
        <SectionHeading eyebrow="SUBJECT COMMENTS" title="Learner comments" description="Save subject comments to the examination result record for an assigned paper." />
        {commentPaper ? <>
          <section className="surface-card markbook-toolbar">
            <label>Assigned paper<select value={paperId || String(commentPaper.paper_id)} onChange={(event) => { setPaperId(event.target.value); setCommentStudentId(""); }}>
              {data.papers.map((item) => <option key={item.paper_id} value={item.paper_id}>{item.exam_name} · {item.subject_name} · {item.class_name}</option>)}
            </select></label>
          </section>
          <section className="surface-card form-card">
            <form className="form-stack" onSubmit={(event) => void saveAction(event, () => saveSubjectComment(token, commentPaper.paper_id, Number(commentStudentId), subjectComment.trim()), "Subject comment saved.")}>
              <label>Learner<select value={commentStudentId} onChange={(event) => setCommentStudentId(event.target.value)} required><option value="">Select learner</option>{commentPaper.students.map((student) => <option key={student.student_id} value={student.student_id}>{student.learner} · {student.admission_no}</option>)}</select></label>
              <label>Comment<textarea rows={4} maxLength={150} value={subjectComment} onChange={(event) => setSubjectComment(event.target.value)} required /></label>
              <button className="button button-primary" disabled={saving}>{saving ? "Saving…" : "Save comment"}</button>
            </form>
          </section>
          <section className="surface-card"><div className="card-heading"><div><h2>Existing comments</h2><p>{commentPaper.exam_name} · {commentPaper.subject_name}</p></div></div>
            {existing.length ? <div className="table-scroll"><table><thead><tr><th>Learner</th><th>Score</th><th>Comment</th></tr></thead><tbody>{existing.map((item) => <tr key={item.result_id}><td><strong>{item.learner}</strong><small>{item.admission_no}</small></td><td>{item.total_score ?? "—"}</td><td>{item.teacher_comment ?? "—"}</td></tr>)}</tbody></table></div> : <EmptyState>No result comments have been recorded for this paper.</EmptyState>}
          </section>
        </> : <EmptyState>No assigned papers are available for commenting.</EmptyState>}
      </>
    );
  }
  if (section === "Malpractice") {
    const casePaper = paper;
    return (
      <>
        <SectionHeading eyebrow="EXAM INTEGRITY" title="Report malpractice" description="Submit an incident for a learner on one of your assigned papers." />
        {casePaper ? <>
          <section className="surface-card markbook-toolbar">
            <label>Assigned paper<select value={paperId || String(casePaper.paper_id)} onChange={(event) => { setPaperId(event.target.value); setCaseStudentId(""); }}>
              {data.papers.map((item) => <option key={item.paper_id} value={item.paper_id}>{item.exam_name} · {item.subject_name} · {item.class_name}</option>)}
            </select></label>
          </section>
          <section className="surface-card form-card">
            <form className="form-stack" onSubmit={(event) => void saveAction(event, () => reportTeacherMalpractice(token, {
              paper_id: casePaper.paper_id,
              student_id: Number(caseStudentId),
              offence: offence.trim(),
              penalty: penalty.trim(),
            }), "Malpractice incident reported.")}>
              <label>Learner<select value={caseStudentId} onChange={(event) => setCaseStudentId(event.target.value)} required><option value="">Select learner</option>{casePaper.students.map((student) => <option key={student.student_id} value={student.student_id}>{student.learner} · {student.admission_no}</option>)}</select></label>
              <label>Offence details<input value={offence} onChange={(event) => setOffence(event.target.value)} maxLength={200} required /></label>
              <label>Penalty or action<input value={penalty} onChange={(event) => setPenalty(event.target.value)} maxLength={150} /></label>
              <button className="button button-primary" disabled={saving}>{saving ? "Submitting…" : "Report incident"}</button>
            </form>
          </section>
        </> : <EmptyState>No assigned papers are available for reporting.</EmptyState>}
        <section className="surface-card"><div className="card-heading"><div><h2>Cases you reported</h2><p>Resolution status is maintained by school leadership.</p></div><span className="badge">{data.malpractice_cases.length} cases</span></div>
          {data.malpractice_cases.length ? <div className="table-scroll"><table><thead><tr><th>Learner</th><th>Exam / subject</th><th>Offence</th><th>Date</th><th>Status</th></tr></thead><tbody>
            {data.malpractice_cases.map((item) => <tr key={item.case_id}><td><strong>{item.learner}</strong><small>{item.admission_no}</small></td><td>{item.exam_name}<small>{item.subject_name}</small></td><td>{item.offence}</td><td>{formatDate(item.case_date)}</td><td><span className={`status-pill ${item.case_status === "Open" ? "status-warn" : "status-live"}`}>{item.case_status}</span></td></tr>)}
          </tbody></table></div> : <EmptyState>You have not reported any cases.</EmptyState>}
        </section>
      </>
    );
  }
  if (section === "Markbook") {
    return (
      <>
        <SectionHeading eyebrow="MARK ENTRY" title="Paper markbook" description="Enter scores or mark learners absent. Saved marks are written to the shared school database." />
        {data.papers.length ? (
          <>
            <section className="surface-card markbook-toolbar">
              <label>Assigned paper<select value={paperId || String(data.papers[0].paper_id)} onChange={(event) => { setPaperId(event.target.value); setDrafts({}); }}>
                {data.papers.map((item) => <option key={item.paper_id} value={item.paper_id}>{item.exam_name} · {item.subject_name} · {item.class_name}</option>)}
              </select></label>
              {paper ? <div className="paper-facts"><span>{paper.students.length} learners</span><span>Maximum {paper.max_marks} marks</span><span>{paper.status}</span></div> : null}
            </section>
            {paper ? <form className="surface-card" onSubmit={(event) => void save(event)}>
              <div className="card-heading"><div><h2>{paper.subject_name} · {paper.class_name}</h2><p>{paper.exam_name}{paper.paper_no ? ` · Paper ${paper.paper_no}` : ""}</p></div><span className="badge">{savedMarks} marks saved</span></div>
              <div className="table-scroll"><table className="mark-table"><thead><tr><th>Learner</th><th>Admission no.</th><th>Score / {paper.max_marks}</th><th>Grade</th><th>Absent</th></tr></thead><tbody>
                {markRows.map((student) => {
                  const grade = student.absent
                    ? "X"
                    : paper.grading_scale.find((item) => Number(student.score) >= Number(item.lower_mark) && Number(student.score) <= Number(item.upper_mark))?.grade_symbol ?? "—";
                  return <tr key={student.student_id}><td><strong>{student.learner}</strong></td><td>{student.admission_no}</td><td><input className="score-input" type="number" min="0" max={paper.max_marks} step="0.01" value={student.absent ? "" : student.score} disabled={student.absent} onChange={(event) => setDrafts((current) => ({ ...current, [student.student_id]: { score: event.target.value, absent: false } }))} aria-label={`Score for ${student.learner}`} /></td><td><span className="grade-chip">{grade}</span></td><td><input type="checkbox" checked={student.absent} onChange={(event) => setDrafts((current) => ({ ...current, [student.student_id]: { score: "", absent: event.target.checked } }))} aria-label={`${student.learner} absent`} /></td></tr>;
                })}
              </tbody></table></div>
              <div className="table-footer"><span>Changes are not saved until you submit.</span><button className="button button-primary" disabled={saving}>{saving ? "Saving marks…" : "Save marks"}</button></div>
            </form> : null}
          </>
        ) : <EmptyState>No examination papers are assigned to this account.</EmptyState>}
      </>
    );
  }
  return (
    <>
      <SectionHeading eyebrow="SUBJECT TEACHER" title="Teaching workspace" description="Your assigned papers, learners, and mark-entry progress." />
      <div className="metric-grid">
        <Metric label="Assigned papers" value={data.papers.length} detail="available in markbook" />
        <Metric label="Learners" value={data.papers.reduce((sum, item) => sum + item.students.length, 0)} detail="across assigned papers" tone="blue" />
        <Metric label="Marks entered" value={savedMarks} detail="saved mark records" tone="gold" />
        <Metric label="Subjects" value={data.subjects.length} detail="in your workspace" tone="coral" />
      </div>
      <section className="surface-card"><div className="card-heading"><div><h2>Assigned papers</h2><p>Select Markbook to enter or update scores.</p></div></div>
        {data.papers.length ? <div className="table-scroll"><table><thead><tr><th>Examination</th><th>Subject</th><th>Class</th><th>Progress</th></tr></thead><tbody>{data.papers.map((item) => {
          const entered = item.students.filter((student) => student.score !== null || student.is_absent).length;
          return <tr key={item.paper_id}><td><strong>{item.exam_name}</strong><small>{item.status}</small></td><td>{item.subject_name}</td><td>{item.class_name}{item.stream ? ` · ${item.stream}` : ""}</td><td>{entered} / {item.students.length} learners</td></tr>;
        })}</tbody></table></div> : <EmptyState>No papers are currently assigned.</EmptyState>}
      </section>
    </>
  );
}

function StudentView({ data, section }: { data: StudentPortal; section: string }) {
  const upcoming = data.timetable;
  if (section === "Timetable") {
    return (
      <>
        <SectionHeading eyebrow="STUDENT PORTAL" title="Examination timetable" description="Your scheduled papers and examination details." />
        <div className="metric-grid">
          <Metric label="Upcoming papers" value={upcoming.length} detail="on your timetable" />
          <Metric label="Published subjects" value={data.subject_results.length} detail="results available" tone="blue" />
          <Metric label="Report cards" value={data.report_cards.length} detail="published to you" tone="gold" />
          <Metric label="Class" value={data.student.class_name ?? "—"} detail={data.student.stream ?? data.student.school_level} tone="coral" />
        </div>
        <section className="surface-card"><div className="card-heading"><div><h2>Scheduled examinations</h2><p>{data.student.full_name} · {data.student.admission_no}</p></div><span className="badge">{data.timetable.length} papers</span></div>
          {data.timetable.length ? <div className="table-scroll"><table><thead><tr><th>Subject</th><th>Examination</th><th>Date &amp; time</th><th>Venue</th><th>Status</th></tr></thead><tbody>{data.timetable.map((paper) => <tr key={paper.timetable_id}><td><strong>{paper.subject_name}</strong><small>{paper.paper_no ? `Paper ${paper.paper_no}` : data.student.class_name}</small></td><td>{paper.exam_name}<small>{paper.exam_type}</small></td><td>{formatDate(paper.exam_date)}<small>{paper.start_time.slice(0, 5)} – {paper.end_time.slice(0, 5)}</small></td><td>{paper.venue ?? "To be announced"}</td><td><span className="status-pill status-live">{paper.status}</span></td></tr>)}</tbody></table></div> : <EmptyState>No examination timetable is available yet.</EmptyState>}
        </section>
      </>
    );
  }
  if (section === "Results") {
    return (
      <>
        <SectionHeading eyebrow="MY LEARNING" title="Published results" description="Subject marks and grades from published examination reports." />
        {data.subject_results.length ? <section className="surface-card"><div className="table-scroll"><table><thead><tr><th>Subject</th><th>Examination</th><th>Term</th><th>Score</th><th>Grade</th><th>Teacher comment</th></tr></thead><tbody>{data.subject_results.map((result) => <tr key={result.result_id}><td><strong>{result.subject_name}</strong></td><td>{result.exam_name}</td><td>{result.academic_year} · {result.term_name}</td><td>{result.total_score === null ? "—" : `${result.total_score}%`}</td><td><span className="grade-chip">{result.grade_symbol ?? "—"}</span></td><td className="comment-cell">{result.teacher_comment ?? "—"}</td></tr>)}</tbody></table></div></section> : <EmptyState>There are no published subject results yet.</EmptyState>}
      </>
    );
  }
  if (section === "Report card") {
    return (
      <>
        <SectionHeading eyebrow="MY LEARNING" title="Report cards" description="Term summaries published by your school." />
        {data.report_cards.length ? <div className="report-grid">{data.report_cards.map((report) => <article className="report-card" key={report.report_id}>
          <div className="report-card-top"><div><p className="eyebrow">{report.academic_year}</p><h2>{report.term_name}</h2></div><span className="status-pill status-live">Published</span></div>
          <div className="report-score">{report.average_mark === null ? "—" : `${Number(report.average_mark).toFixed(1)}%`}<small>average mark</small></div>
          <div className="report-details"><span>Class position<strong>{report.class_position && report.class_size ? `${report.class_position} of ${report.class_size}` : "—"}</strong></span><span>Division<strong>{report.division ?? "—"}</strong></span></div>
          <p className="report-comment"><strong>Class teacher</strong>{report.class_teacher_comment ?? "No comment"}</p>
          <p className="report-comment"><strong>Head teacher</strong>{report.head_teacher_comment ?? "No comment"}</p>
          <small className="muted">Issued {formatDate(report.issued_date)}</small>
        </article>)}</div> : <EmptyState>No report cards have been published yet.</EmptyState>}
      </>
    );
  }
  return (
    <>
      <SectionHeading eyebrow="STUDENT PORTAL" title={`Welcome, ${data.student.full_name}`} description="A quick view of your schedule and academic progress." />
      <div className="student-profile-card"><div className="student-initial">{data.student.full_name.slice(0, 1)}</div><div><strong>{data.student.full_name}</strong><span>{data.student.admission_no} · {data.student.class_name ?? "Class not assigned"}{data.student.stream ? ` · ${data.student.stream}` : ""}</span></div><span className="status-pill status-live">Active</span></div>
      <div className="metric-grid">
        <Metric label="Upcoming papers" value={upcoming.length} detail="in your timetable" />
        <Metric label="Results" value={data.subject_results.length} detail="published subject scores" tone="blue" />
        <Metric label="Report cards" value={data.report_cards.length} detail="published terms" tone="gold" />
        <Metric label="School level" value={data.student.school_level} detail="current student record" tone="coral" />
      </div>
      <section className="surface-card"><div className="card-heading"><div><h2>Next examination papers</h2><p>Use your timetable to plan ahead.</p></div><span className="badge">{data.timetable.length} total</span></div>
        {upcoming.slice(0, 4).map((paper) => <div className="schedule-row" key={paper.timetable_id}><span className="schedule-date">{formatDate(paper.exam_date)}</span><div><strong>{paper.subject_name}</strong><small>{paper.exam_name} · {paper.start_time.slice(0, 5)} · {paper.venue ?? "Venue TBC"}</small></div><span className="status-pill status-live">{paper.status}</span></div>)}
        {!upcoming.length ? <EmptyState>No upcoming papers are scheduled.</EmptyState> : null}
      </section>
    </>
  );
}

export default App;
