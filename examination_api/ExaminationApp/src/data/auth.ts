import { StaffRole } from "./eams";

export type StaffSession = {
  kind: "staff";
  username: string;
  fullName: string;
  role: StaffRole;
  staffId?: number;
  apiToken?: string;
};

export type StudentSession = {
  kind: "student";
  username: string;
  fullName: string;
  admissionNo: string;
  studentId: number;
  apiToken: string;
};

export type AuthSession = StaffSession | StudentSession;

type StaffCredential = StaffSession & { password: string };

const staffCredentials: StaffCredential[] = [
  {
    kind: "staff",
    username: "admin",
    password: "admin123",
    fullName: "System Administrator",
    role: "Administrator",
  },
  {
    kind: "staff",
    username: "headteacher",
    password: "head123",
    fullName: "Head Teacher",
    role: "Head Teacher",
  },
  {
    kind: "staff",
    username: "dos",
    password: "dos123",
    fullName: "Director of Studies",
    role: "Director of Studies",
  },
  {
    kind: "staff",
    username: "subjectteacher",
    password: "subject123",
    fullName: "Subject Teacher",
    role: "Subject Teacher",
  },
  {
    kind: "staff",
    username: "classteacher",
    password: "class123",
    fullName: "Class Teacher",
    role: "Class Teacher",
  },
];

let activeSession: AuthSession | null = null;

export function authenticateStaff(
  username: string,
  password: string,
): StaffSession | null {
  const credential = staffCredentials.find(
    (item) =>
      item.role !== "Administrator" &&
      item.username.toLowerCase() === username.trim().toLowerCase() &&
      item.password === password,
  );

  if (!credential) return null;

  const { password: _password, ...session } = credential;
  activeSession = session;
  return session;
}

export function authenticateAdministrator(
  username: string,
  password: string,
): StaffSession | null {
  const credential = staffCredentials.find(
    (item) =>
      item.role === "Administrator" &&
      item.username.toLowerCase() === username.trim().toLowerCase() &&
      item.password === password,
  );

  if (!credential) return null;

  const { password: _password, ...session } = credential;
  activeSession = session;
  return session;
}

export function getSession() {
  return activeSession;
}

export function setSession(session: AuthSession) {
  activeSession = session;
}

export function clearSession() {
  activeSession = null;
}
