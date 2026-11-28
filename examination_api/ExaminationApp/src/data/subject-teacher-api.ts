import Constants from "expo-constants";

export type DatabaseStaffRole = "Administrator" | "Subject Teacher";

export type DatabaseStaffLogin = {
  token: string;
  user: {
    user_id: number;
    staff_id: number | null;
    username: string;
    full_name: string;
    role: DatabaseStaffRole;
  };
};

export type DatabaseStudentLogin = {
  token: string;
  user: {
    student_id: number;
    username: string;
    full_name: string;
    admission_no: string;
    role: "Student";
  };
};

export type StudentPortalData = {
  student: {
    student_id: number;
    admission_no: string;
    full_name: string;
    class_name: string | null;
    stream: string | null;
    school_level: "Nursery" | "Primary" | "Secondary";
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
    status: "Planned" | "Ongoing" | "Marking" | "Published";
  }[];
  report_cards: {
    report_id: number;
    term_id: number;
    academic_year: string;
    term_name: "Term 1" | "Term 2" | "Term 3";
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
    result_id: string;
    term_id: number;
    academic_year: string;
    term_name: "Term 1" | "Term 2" | "Term 3";
    exam_name: string;
    subject_name: string;
    total_score: number | null;
    grade_symbol: string | null;
    subject_position: number | null;
    teacher_comment: string | null;
  }[];
};

export type TeacherStudent = {
  student_id: number;
  admission_no: string;
  learner: string;
  score: number | null;
  is_absent: boolean;
  grade_symbol: string | null;
};

export type TeacherGrade = {
  grade_symbol: string;
  lower_mark: string;
  upper_mark: string;
  grade_points: string | null;
  comment: string | null;
};

export type TeacherPaper = {
  paper_id: number;
  exam_id: number;
  exam_name: string;
  status: "Planned" | "Ongoing" | "Marking" | "Published" | "Archived";
  subject_id: number;
  subject_code: string;
  subject_name: string;
  class_id: number;
  class_name: string;
  stream: string | null;
  school_level: "Nursery" | "Primary" | "Secondary";
  paper_no: string | null;
  max_marks: number;
  pass_mark: number | null;
  students: TeacherStudent[];
  grading_scale: TeacherGrade[];
};

export type SubjectResult = {
  result_id: string;
  student_id: number;
  admission_no: string;
  learner: string;
  subject_id: number;
  subject_name: string;
  exam_id: number;
  exam_name: string;
  total_score: string | null;
  grade_symbol: string | null;
  subject_position: number | null;
  teacher_comment: string | null;
};

export type TeacherWorkspace = {
  papers: TeacherPaper[];
  subjects: {
    subject_id: number;
    subject_code: string;
    subject_name: string;
    school_level: TeacherPaper["school_level"];
  }[];
  subject_results: SubjectResult[];
};

export type AdministratorUser = {
  user_id: number;
  username: string;
  full_name: string;
  role:
    | DatabaseStaffRole
    | "Head Teacher"
    | "Director of Studies"
    | "Class Teacher"
    | "Student";
  linked_id: number | null;
  is_active: number;
  last_login: string | null;
};

export type AdministratorStaff = {
  staff_id: number;
  staff_no: string;
  first_name: string;
  last_name: string;
  gender: "Male" | "Female";
  phone: string | null;
  email: string | null;
  staff_type: "Teaching" | "Non-Teaching" | "Administration";
  status: "Active" | "On Leave" | "Suspended" | "Exited";
};

export type AdministratorStudent = {
  student_id: number;
  admission_no: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: "Male" | "Female";
  school_level: "Nursery" | "Primary" | "Secondary";
  class_id: number | null;
  status: "Active" | "Transferred" | "Graduated" | "Withdrawn";
  class_name: string | null;
  stream: string | null;
};

export type AdministratorWorkspace = {
  users: AdministratorUser[];
  staff: AdministratorStaff[];
  students: AdministratorStudent[];
  classes: {
    class_id: number;
    class_name: string;
    stream: string | null;
    school_level: "Nursery" | "Primary" | "Secondary";
    class_teacher_id: number | null;
    capacity: number | null;
  }[];
  subjects: {
    subject_id: number;
    subject_code: string;
    subject_name: string;
    school_level: "Nursery" | "Primary" | "Secondary";
    is_core: number;
  }[];
  terms: {
    term_id: number;
    academic_year: string;
    term_name: "Term 1" | "Term 2" | "Term 3";
    start_date: string;
    end_date: string;
    is_current: number;
  }[];
  grading_scales: {
    grade_id: number;
    school_level: "Nursery" | "Primary" | "Secondary";
    grade_symbol: string;
    lower_mark: string;
    upper_mark: string;
    grade_points: string | null;
    comment: string | null;
  }[];
  system_records: { table: string; count: number }[];
};

export type AdministratorAuditEntry = {
  log_id: number;
  action: string;
  table_affected: string;
  record_id: string | null;
  details: string | null;
  action_time: string;
  username: string | null;
};

const expoHost = Constants.expoConfig?.hostUri?.split(":")[0];
const apiBaseUrl = (
  process.env.EXPO_PUBLIC_API_URL ||
  `http://${expoHost || "localhost"}/examination_api/api`
).replace(/\/$/, "");

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string,
): Promise<T> {
  const response = await fetch(`${apiBaseUrl}/subject-teacher.php${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const body = (await response.json()) as T & { error?: string };
  if (!response.ok) {
    throw new Error(body.error || `Request failed (${response.status}).`);
  }
  return body;
}

export function loginSubjectTeacher(
  username: string,
  password: string,
): Promise<DatabaseStaffLogin> {
  return request("?action=login", {
    method: "POST",
    body: JSON.stringify({ username, password, role: "Subject Teacher" }),
  });
}

export function loginAdministrator(
  username: string,
  password: string,
): Promise<DatabaseStaffLogin> {
  return request("?action=login", {
    method: "POST",
    body: JSON.stringify({ username, password, role: "Administrator" }),
  });
}

export function loginStudent(
  username: string,
  password: string,
): Promise<DatabaseStudentLogin> {
  return request("?action=login", {
    method: "POST",
    body: JSON.stringify({ username, password, role: "Student" }),
  });
}

export function loadStudentPortal(token: string) {
  return request<StudentPortalData>("?action=student-portal", {}, token);
}

export function loadTeacherWorkspace(token: string) {
  return request<TeacherWorkspace>("?action=workspace", {}, token);
}

export function saveTeacherMarks(
  token: string,
  paperId: number,
  marks: { student_id: number; score: number | null; is_absent: boolean }[],
) {
  return request<{ saved: number }>(
    "?action=save-marks",
    {
      method: "POST",
      body: JSON.stringify({ paper_id: paperId, marks }),
    },
    token,
  );
}

export function saveTeacherComment(
  token: string,
  paperId: number,
  studentId: number,
  comment: string,
) {
  return request<{ saved: boolean }>(
    "?action=save-comment",
    {
      method: "POST",
      body: JSON.stringify({
        paper_id: paperId,
        student_id: studentId,
        comment,
      }),
    },
    token,
  );
}

export function reportTeacherMalpractice(
  token: string,
  paperId: number,
  studentId: number,
  offence: string,
  penalty: string,
) {
  return request<{ case_id: number }>(
    "?action=report-malpractice",
    {
      method: "POST",
      body: JSON.stringify({
        paper_id: paperId,
        student_id: studentId,
        offence,
        penalty,
      }),
    },
    token,
  );
}

export function loadAdministratorWorkspace(token: string) {
  return request<AdministratorWorkspace>("?action=admin-workspace", {}, token);
}

export function loadAdministratorAudit(
  token: string,
  filter: string,
): Promise<{ entries: AdministratorAuditEntry[] }> {
  return request(
    `?action=admin-audit&filter=${encodeURIComponent(filter)}`,
    {},
    token,
  );
}

export function saveAdministratorUser(
  token: string,
  user: {
    user_id?: number;
    username: string;
    full_name: string;
    role: string;
    linked_id: number | null;
    password?: string;
  },
) {
  return request<{ user_id: number }>(
    "?action=admin-save-user",
    { method: "POST", body: JSON.stringify(user) },
    token,
  );
}

export function toggleAdministratorUser(
  token: string,
  userId: number,
  isActive: boolean,
) {
  return request<{ updated: boolean }>(
    "?action=admin-toggle-user",
    {
      method: "POST",
      body: JSON.stringify({ user_id: userId, is_active: isActive }),
    },
    token,
  );
}

export function saveAdministratorRecord(
  token: string,
  entity: string,
  values: Record<string, string | number | null>,
  id?: number,
) {
  return request<{ id: number }>(
    "?action=admin-save-record",
    {
      method: "POST",
      body: JSON.stringify({ entity, ...values, ...(id ? { id } : {}) }),
    },
    token,
  );
}
