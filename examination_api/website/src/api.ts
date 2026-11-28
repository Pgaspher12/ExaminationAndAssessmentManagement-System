export type AccountRole =
  | "Administrator"
  | "Head Teacher"
  | "Director of Studies"
  | "Subject Teacher"
  | "Class Teacher"
  | "Student";

export type UserSession = {
  token: string;
  username: string;
  fullName: string;
  role: AccountRole;
  staffId: number | null;
  studentId: number | null;
  admissionNo?: string;
};

export type StudentPortal = {
  student: {
    student_id: number;
    admission_no: string;
    full_name: string;
    class_name: string | null;
    stream: string | null;
    school_level: string;
  };
  timetable: {
    timetable_id: number;
    exam_name: string;
    exam_type: string;
    subject_name: string;
    paper_no: string | null;
    exam_date: string;
    start_time: string;
    end_time: string;
    venue: string | null;
    status: string;
  }[];
  report_cards: {
    report_id: number;
    term_id: number;
    academic_year: string;
    term_name: string;
    total_marks: number | null;
    average_mark: number | null;
    aggregate: number | null;
    division: string | null;
    class_position: number | null;
    class_size: number | null;
    class_teacher_comment: string | null;
    head_teacher_comment: string | null;
    next_term_begins: string | null;
    issued_date: string | null;
  }[];
  subject_results: {
    result_id: number;
    term_id: number;
    academic_year: string;
    term_name: string;
    exam_name: string;
    subject_name: string;
    total_score: number | null;
    grade_symbol: string | null;
    subject_position: number | null;
    teacher_comment: string | null;
  }[];
};

export type TeacherPaper = {
  paper_id: number;
  exam_id: number;
  exam_name: string;
  status: string;
  subject_id: number;
  subject_code: string;
  subject_name: string;
  class_id: number;
  class_name: string;
  stream: string | null;
  school_level: string;
  paper_no: string | null;
  max_marks: number;
  pass_mark: number | null;
  students: {
    student_id: number;
    admission_no: string;
    learner: string;
    score: number | null;
    is_absent: boolean;
    grade_symbol: string | null;
  }[];
  grading_scale: {
    grade_symbol: string;
    lower_mark: string;
    upper_mark: string;
    grade_points: string | null;
    comment: string | null;
  }[];
};

export type TeacherWorkspace = {
  papers: TeacherPaper[];
  subjects: {
    subject_id: number;
    subject_code: string;
    subject_name: string;
    school_level: string;
  }[];
  subject_results: {
    result_id: number | string;
    student_id: number;
    admission_no: string;
    learner: string;
    subject_id: number;
    subject_name: string;
    exam_id: number;
    exam_name: string;
    total_score: string | number | null;
    grade_symbol: string | null;
    subject_position: number | null;
    teacher_comment: string | null;
  }[];
  malpractice_cases: MalpracticeCaseRecord[];
};

export type MalpracticeCaseRecord = {
  case_id: number;
  offence: string;
  penalty: string | null;
  case_date: string;
  case_status: "Open" | "Resolved";
  student_id?: number;
  admission_no: string;
  learner: string;
  paper_id?: number;
  exam_id?: number;
  exam_name: string;
  subject_name: string;
  class_name?: string;
  stream?: string | null;
  reported_by_name?: string | null;
};

export type AdminWorkspace = {
  users: {
    user_id: number;
    username: string;
    full_name: string;
    role: AccountRole;
    linked_id: number | null;
    is_active: number;
  }[];
  staff: {
    staff_id: number;
    staff_no: string;
    first_name: string;
    last_name: string;
    gender: string;
    phone: string | null;
    email: string | null;
    staff_type: string;
    status: string;
  }[];
  students: {
    student_id: number;
    admission_no: string;
    first_name: string;
    last_name: string;
    date_of_birth: string;
    gender: string;
    school_level: string;
    class_id: number | null;
    class_name: string | null;
    stream: string | null;
    status: string;
  }[];
  classes: {
    class_id: number;
    class_name: string;
    stream: string | null;
    school_level: string;
    class_teacher_id: number | null;
    capacity: number | null;
  }[];
  subjects: {
    subject_id: number;
    subject_code: string;
    subject_name: string;
    school_level: string;
    is_core: number;
  }[];
  terms: {
    term_id: number;
    academic_year: string;
    term_name: string;
    start_date: string;
    end_date: string;
    is_current: number;
  }[];
  grading_scales: {
    grade_id: number;
    school_level: string;
    grade_symbol: string;
    lower_mark: number;
    upper_mark: number;
    grade_points: number | null;
    comment: string | null;
  }[];
  exams: {
    exam_id: number;
    exam_name: string;
    exam_type: string;
    term_id: number;
    start_date: string;
    end_date: string;
    weight_percent: number;
    status: string;
  }[];
  papers: {
    paper_id: number;
    exam_id: number;
    subject_id: number;
    class_id: number;
    paper_no: string | null;
    max_marks: number;
    pass_mark: number | null;
    setter_id: number | null;
    exam_name: string;
    status: string;
    subject_name: string;
    class_name: string;
    stream: string | null;
  }[];
  timetable: {
    timetable_id: number;
    paper_id: number;
    exam_id: number;
    exam_date: string;
    start_time: string;
    end_time: string;
    venue: string | null;
    exam_name: string;
    subject_name: string;
    class_name: string;
    stream: string | null;
    invigilator_name: string | null;
  }[];
  subject_results: {
    result_id: number;
    student_id: number;
    exam_id: number;
    subject_id: number;
    total_score: number | null;
    subject_position: number | null;
    teacher_comment: string | null;
    admission_no: string;
    learner: string;
    exam_name: string;
    subject_name: string;
    grade_symbol: string | null;
  }[];
  term_results: {
    term_result_id: number;
    student_id: number;
    term_id: number;
    class_id: number;
    total_marks: number | null;
    average_mark: number | null;
    aggregate: number | null;
    division: string | null;
    class_position: number | null;
    class_size: number | null;
    admission_no: string;
    learner: string;
    class_name: string;
    academic_year: string;
    term_name: string;
  }[];
  report_cards: {
    report_id: number;
    student_id: number;
    term_id: number;
    class_teacher_comment: string | null;
    head_teacher_comment: string | null;
    is_approved: number;
    is_published: number;
    issued_date: string | null;
    admission_no: string;
    learner: string;
    class_name: string | null;
    academic_year: string;
    term_name: string;
  }[];
  malpractice_cases: MalpracticeCaseRecord[];
  staff_subjects: {
    staff_id: number;
    subject_id: number;
    staff_name: string;
    subject_name: string;
  }[];
  system_records: { table: string; count: number }[];
};

export type DirectorWorkspace = {
  exams: {
    exam_id: number;
    exam_name: string;
    exam_type: string;
    term_id: number;
    start_date: string;
    end_date: string;
    weight_percent: number;
    status: string;
    academic_year: string;
    term_name: string;
  }[];
  papers: {
    paper_id: number;
    exam_id: number;
    exam_name: string;
    status: string;
    subject_id: number;
    subject_name: string;
    class_id: number;
    class_name: string;
    stream: string | null;
    paper_no: string | null;
    max_marks: number;
    pass_mark: number | null;
    setter_id: number | null;
    setter_name: string | null;
    roster_count: number;
    marks_entered: number;
  }[];
  timetable: {
    timetable_id: number;
    paper_id: number;
    exam_date: string;
    start_time: string;
    end_time: string;
    venue: string | null;
    exam_name: string;
    subject_name: string;
    class_name: string;
    stream: string | null;
    invigilator_name: string | null;
  }[];
  terms: { term_id: number; academic_year: string; term_name: string }[];
  subjects: {
    subject_id: number;
    subject_name: string;
    subject_code: string;
    school_level: string;
  }[];
  classes: {
    class_id: number;
    class_name: string;
    stream: string | null;
    school_level: string;
  }[];
  staff: { staff_id: number; full_name: string; staff_type: string }[];
  students: {
    student_id: number;
    admission_no: string;
    learner: string;
    class_id: number;
  }[];
  results: {
    result_id: number;
    total_score: number | null;
    subject_position: number | null;
    teacher_comment: string | null;
    admission_no: string;
    learner: string;
    exam_name: string;
    exam_id: number;
    subject_name: string;
    grade_symbol: string | null;
  }[];
  malpractice_cases: MalpracticeCaseRecord[];
};

export type HeadTeacherWorkspace = {
  reports: {
    report_id: number;
    student_id: number;
    admission_no: string;
    learner: string;
    class_name: string | null;
    stream: string | null;
    term_id: number;
    academic_year: string;
    term_name: string;
    average_mark: number | null;
    class_position: number | null;
    class_size: number | null;
    class_teacher_comment: string | null;
    head_teacher_comment: string | null;
    is_approved: number;
    is_published: number;
  }[];
  staff: AdminWorkspace["staff"];
  classes: (AdminWorkspace["classes"][number] & {
    class_teacher_name: string | null;
  })[];
  subjects: AdminWorkspace["subjects"];
  subject_assignments: {
    staff_id: number;
    subject_id: number;
    staff_name: string;
    subject_name: string;
  }[];
  performance: {
    class_id: number;
    class_name: string;
    stream: string | null;
    learners: number;
    terms_recorded: number;
    average_mark: number | null;
  }[];
};

export type ClassTeacherWorkspace = {
  learners: {
    class_id: number;
    class_name: string;
    stream: string | null;
    school_level: string;
    student_id: number | null;
    admission_no: string | null;
    learner: string | null;
    report_id: number | null;
    term_id: number | null;
    academic_year: string | null;
    term_name: string | null;
    average_mark: number | null;
    class_position: number | null;
    class_size: number | null;
    class_teacher_comment: string | null;
    is_published: number | null;
  }[];
};

const configuredApiBase = import.meta.env.VITE_API_BASE_URL?.trim();
const apiBaseUrl = (
  configuredApiBase ||
  (import.meta.env.DEV
    ? "/api"
    : new URL("../../api", window.location.href).toString())
).replace(/\/$/, "");

async function request<T>(
  action: string,
  token?: string,
  body?: Record<string, unknown>,
  query?: Record<string, string>,
): Promise<T> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 20000);
  let response: Response;

  try {
    response = await fetch(
      `${apiBaseUrl}/subject-teacher.php?action=${encodeURIComponent(action)}${
        query ? `&${new URLSearchParams(query).toString()}` : ""
      }`,
      {
        method: body ? "POST" : "GET",
        headers: {
          Accept: "application/json",
          ...(body ? { "Content-Type": "application/json" } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      },
    );
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new Error("The school server took too long to respond. Check the connection and try again.");
    }
    throw new Error("Cannot reach the school server. Check Apache and your network connection.");
  } finally {
    window.clearTimeout(timeoutId);
  }

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new Error(`The school server returned an invalid response (${response.status}).`);
  }
  if (!response.ok) {
    const message =
      typeof data === "object" &&
      data !== null &&
      "error" in data &&
      typeof data.error === "string"
        ? data.error
        : `Request failed (${response.status}).`;
    throw new Error(message);
  }
  return data as T;
}

export async function signIn(
  username: string,
  password: string,
  role: AccountRole,
): Promise<UserSession> {
  const result = await request<{
    token: string;
    user: {
      username: string;
      full_name: string;
      role: AccountRole;
      staff_id?: number | null;
      student_id?: number;
      admission_no?: string;
    };
  }>("login", undefined, { username, password, role });
  return {
    token: result.token,
    username: result.user.username,
    fullName: result.user.full_name,
    role: result.user.role,
    staffId: result.user.staff_id ?? null,
    studentId: result.user.student_id ?? null,
    admissionNo: result.user.admission_no,
  };
}

export const loadStudentPortal = (token: string) =>
  request<StudentPortal>("student-portal", token);
export const loadTeacherWorkspace = (token: string) =>
  request<TeacherWorkspace>("workspace", token);
export const loadAdminWorkspace = (token: string) =>
  request<AdminWorkspace>("admin-workspace", token);
export const loadAdminAudit = (token: string, filter: string) =>
  request<{
    entries: {
      log_id: number;
      action: string;
      table_affected: string;
      record_id: string | null;
      details: string;
      action_time: string;
      username: string | null;
    }[];
  }>("admin-audit", token, undefined, { filter });
export const loadDirectorWorkspace = (token: string) =>
  request<DirectorWorkspace>("director-workspace", token);
export const loadHeadTeacherWorkspace = (token: string) =>
  request<HeadTeacherWorkspace>("head-teacher-workspace", token);
export const loadClassTeacherWorkspace = (token: string) =>
  request<ClassTeacherWorkspace>("class-teacher-workspace", token);

export const saveAdminUser = (
  token: string,
  user: {
    username: string;
    full_name: string;
    password: string;
    role: AccountRole;
    linked_id: number | null;
  },
) => request<{ user_id: number }>("admin-save-user", token, user);

export const toggleAdminUser = (
  token: string,
  userId: number,
  isActive: boolean,
) =>
  request<{ updated: boolean }>("admin-toggle-user", token, {
    user_id: userId,
    is_active: isActive,
  });

export const resetAdminUserPassword = (
  token: string,
  userId: number,
  password: string,
) =>
  request<{ updated: boolean }>("admin-reset-password", token, {
    user_id: userId,
    password,
  });

export const saveAdminRecord = (
  token: string,
  entity: string,
  values: Record<string, unknown>,
) =>
  request<{ id: number }>("admin-save-record", token, { entity, ...values });

export const approveReport = (token: string, reportId: number) =>
  request<{ approved: boolean }>("head-teacher-approve-report", token, {
    report_id: reportId,
  });

export const saveHeadTeacherStaff = (
  token: string,
  values: Record<string, unknown>,
) => request<{ id: number }>("head-teacher-create-staff", token, values);

export const setStaffStatus = (token: string, staffId: number, status: string) =>
  request<{ updated: boolean }>("head-teacher-set-staff-status", token, {
    staff_id: staffId,
    status,
  });

export const assignClassTeacher = (
  token: string,
  classId: number,
  staffId: number | null,
) =>
  request<{ updated: boolean }>("head-teacher-assign-class", token, {
    class_id: classId,
    staff_id: staffId,
  });

export const assignSubject = (
  token: string,
  staffId: number,
  subjectId: number,
  assigned: boolean,
) =>
  request<{ assigned: boolean }>("head-teacher-assign-subject", token, {
    staff_id: staffId,
    subject_id: subjectId,
    assigned,
  });

export const saveMarks = (
  token: string,
  paperId: number,
  marks: { student_id: number; score: number | null; is_absent: boolean }[],
) => request<{ saved: number }>("save-marks", token, { paper_id: paperId, marks });

export const publishReport = (token: string, reportId: number) =>
  request<{ published: boolean }>("head-teacher-publish-report", token, {
    report_id: reportId,
  });

export const updateExamStatus = (
  token: string,
  examId: number,
  status: string,
) =>
  request<{ status: string }>("director-update-exam", token, {
    exam_id: examId,
    status,
  });

export const reportDirectorMalpractice = (
  token: string,
  values: { paper_id: number; student_id: number; offence: string; penalty: string },
) => request<{ case_id: number }>("director-report-malpractice", token, values);

export const resolveMalpractice = (token: string, caseId: number) =>
  request<{ resolved: boolean }>("director-resolve-malpractice", token, {
    case_id: caseId,
  });

export const saveSubjectComment = (
  token: string,
  paperId: number,
  studentId: number,
  comment: string,
) =>
  request<{ saved: boolean }>("save-comment", token, {
    paper_id: paperId,
    student_id: studentId,
    comment,
  });

export const reportTeacherMalpractice = (
  token: string,
  values: { paper_id: number; student_id: number; offence: string; penalty: string },
) => request<{ case_id: number }>("report-malpractice", token, values);

export const saveClassComment = (
  token: string,
  studentId: number,
  termId: number,
  comment: string,
) =>
  request<{ saved: boolean }>("class-teacher-save-comment", token, {
    student_id: studentId,
    term_id: termId,
    comment,
  });

export const createExam = (
  token: string,
  values: {
    exam_name: string;
    exam_type: string;
    term_id: number;
    start_date: string;
    end_date: string;
    weight_percent: number;
  },
) => request<{ exam_id: number }>("director-create-exam", token, values);

export const createPaper = (
  token: string,
  values: {
    exam_id: number;
    subject_id: number;
    class_id: number;
    paper_no: string;
    max_marks: number;
    pass_mark: number | null;
    setter_id: number | null;
  },
) => request<{ paper_id: number }>("director-create-paper", token, values);

export const createTimetableEntry = (
  token: string,
  values: {
    paper_id: number;
    exam_date: string;
    start_time: string;
    end_time: string;
    venue: string;
    invigilator_id: number | null;
  },
) =>
  request<{ timetable_id: number }>(
    "director-create-timetable",
    token,
    values,
  );
