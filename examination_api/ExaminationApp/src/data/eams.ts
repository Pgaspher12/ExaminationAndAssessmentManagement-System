export type StaffRole =
  | "Administrator"
  | "Head Teacher"
  | "Director of Studies"
  | "Subject Teacher"
  | "Class Teacher";

export type RoleAction = {
  label: string;
  description: string;
};

export type RoleProfile = {
  role: StaffRole;
  summary: string;
  actions: RoleAction[];
};

export const staffRoles: RoleProfile[] = [
  {
    role: "Administrator",
    summary: "Manage accounts, school records, security, and audit activity.",
    actions: [
      {
        label: "Manage users",
        description: "Manage active system users and roles.",
      },
      {
        label: "Manage classes",
        description: "Create and maintain school classes and streams.",
      },
      {
        label: "Manage subjects",
        description: "Create and maintain the school's subject list.",
      },
      {
        label: "Manage academic terms",
        description:
          "Maintain academic years, terms, and current-term settings.",
      },
      {
        label: "Manage students",
        description:
          "Manage learner admissions, classes, status, and profiles.",
      },
      {
        label: "Examinations",
        description:
          "Oversee exams, papers, weightings, and examination status.",
      },
      {
        label: "Timetable",
        description:
          "Review paper schedules, venues, and invigilator assignments.",
      },
      {
        label: "Marks and results",
        description:
          "Monitor marks, grades, subject results, and term results.",
      },
      {
        label: "Manage staff",
        description:
          "Manage staff assignments, availability, duties, and subjects.",
      },
      {
        label: "Approve results",
        description: "Approve completed result batches before publication.",
      },
      {
        label: "Report cards",
        description: "Manage report-card readiness and publication status.",
      },
      {
        label: "Performance",
        description: "Review class and school performance analysis.",
      },
      {
        label: "Configure grading scales",
        description: "Configure grade boundaries for each school level.",
      },
      {
        label: "Malpractice cases",
        description:
          "Review examination irregularities and recorded penalties.",
      },
      {
        label: "View audit logs",
        description: "Review create, update, delete, and login activity.",
      },
      {
        label: "Manage system records",
        description: "Review completeness and consistency of school records.",
      },
      {
        label: "Manage system security/access",
        description:
          "Manage account access, security controls, and operational readiness.",
      },
      {
        label: "View assigned subjects",
        description: "Review subject assignments for staff accounts.",
      },
      {
        label: "View assigned exam papers",
        description:
          "Review assigned papers, classes, status, and mark limits.",
      },
      {
        label: "Enter marks",
        description:
          "Record marks for learners in assigned examination papers.",
      },
      {
        label: "Update marks",
        description:
          "Correct saved marks before examination results are published.",
      },
      {
        label: "Record absent students",
        description: "Record learner absences against examination papers.",
      },
      {
        label: "Apply/view grades",
        description:
          "Apply configured grading scales and review learner grades.",
      },
      {
        label: "Enter subject comments",
        description: "Save subject comments for individual learner results.",
      },
      {
        label: "View subject results",
        description: "Review saved subject scores, grades, and comments.",
      },
      {
        label: "Report malpractice",
        description: "Record examination malpractice cases for learners.",
      },
    ],
  },
  {
    role: "Head Teacher",
    summary:
      "Oversee publication, approvals, reports, and school-wide performance.",
    actions: [
      {
        label: "Staff management",
        description:
          "Review staff assignments, availability, and class responsibilities.",
      },
      {
        label: "Approve results",
        description: "Review marks and approve report publication.",
      },
      {
        label: "Report cards",
        description: "Publish learner reports after validation.",
      },
      {
        label: "Performance",
        description: "Review class and school result analysis.",
      },
    ],
  },
  {
    role: "Director of Studies",
    summary:
      "Coordinate examinations, papers, timetables, and academic results.",
    actions: [
      {
        label: "Manage examinations",
        description:
          "Create examinations and monitor their operational status.",
      },
      {
        label: "Create exam papers",
        description: "Create examination papers and set their maximum marks.",
      },
      {
        label: "Assign subjects to exams",
        description: "Connect subjects to the examination they belong to.",
      },
      {
        label: "Assign classes to exam papers",
        description: "Set which classes sit each examination paper.",
      },
      {
        label: "Prepare examination timetable",
        description: "Schedule papers by date, time, and venue.",
      },
      {
        label: "Assign invigilators",
        description: "Assign staff members to scheduled examination papers.",
      },
      {
        label: "Monitor examination status",
        description:
          "Track each examination from planning through publication.",
      },
      {
        label: "Monitor marking",
        description: "Review paper marking progress and outstanding work.",
      },
      {
        label: "Publish examination results",
        description: "Publish completed examination results for viewing.",
      },
      {
        label: "View examination results",
        description: "Review examination result summaries and learner marks.",
      },
      {
        label: "Manage malpractice cases",
        description:
          "Record, review, and resolve examination malpractice cases.",
      },
    ],
  },
  {
    role: "Subject Teacher",
    summary: "Enter marks, apply grades, and provide subject-level feedback.",
    actions: [
      {
        label: "View assigned subjects",
        description: "Review the subjects assigned to your staff account.",
      },
      {
        label: "View assigned exam papers",
        description: "Review papers, classes, exam status, and mark limits.",
      },
      {
        label: "Enter marks",
        description: "Enter scores for learners on assigned exam papers.",
      },
      {
        label: "Update marks",
        description: "Correct saved marks before results are published.",
      },
      {
        label: "Record absent students",
        description: "Record learner absences against assigned papers.",
      },
      {
        label: "Apply/view grades",
        description: "Apply configured grade scales and review learner grades.",
      },
      {
        label: "Enter subject comments",
        description:
          "Save a subject teacher comment for an individual learner.",
      },
      {
        label: "View subject results",
        description: "Review saved subject scores, grades, and comments.",
      },
      {
        label: "Report malpractice",
        description: "Record an examination malpractice case for a learner.",
      },
    ],
  },
  {
    role: "Class Teacher",
    summary:
      "Follow class progress, review marks, and contribute to report cards.",
    actions: [
      {
        label: "My class",
        description:
          "View learners assigned to your class and current details.",
      },
      {
        label: "Class results",
        description: "Review performance and class positions.",
      },
      {
        label: "Report comments",
        description: "Add class teacher comments to eligible learner reports.",
      },
    ],
  },
];

export const currentTerm = {
  academicYear: "2026",
  name: "Term 3",
  status: "Current",
};

export const dashboardStats = [
  { label: "Active learners", value: "428" },
  { label: "Examinations", value: "3" },
  { label: "Papers scheduled", value: "24" },
  { label: "Reports pending", value: "18" },
];
