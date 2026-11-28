import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { currentTerm } from "../data/eams";
import { Colors } from "../constants/theme";
import { getSession } from "../data/auth";

type Approval = {
  id: number;
  exam: string;
  className: string;
  submitted: string;
  subjects: number;
  status: "Awaiting review" | "Approved";
};

type ReportCard = {
  id: number;
  learner: string;
  className: string;
  average: number;
  status: "Ready to publish" | "Published";
};

type ClassPerformance = {
  className: string;
  learners: number;
  average: number;
  passRate: number;
  topSubject: string;
};

type StaffMember = {
  id: number;
  name: string;
  staffNo: string;
  staffType: "Teaching" | "Non-Teaching" | "Administration";
  status: "Active" | "On Leave";
  assignment: string;
  subjects: string[];
};

const initialApprovals: Approval[] = [
  {
    id: 1,
    exam: "End of Term Examination",
    className: "Senior 4 - East",
    submitted: "Today, 09:15",
    subjects: 8,
    status: "Awaiting review",
  },
  {
    id: 2,
    exam: "End of Term Examination",
    className: "Senior 3 - West",
    submitted: "Yesterday, 15:40",
    subjects: 7,
    status: "Awaiting review",
  },
];

const initialReportCards: ReportCard[] = [
  {
    id: 1,
    learner: "Student Name",
    className: "Senior 4 - East",
    average: 78.4,
    status: "Ready to publish",
  },
  {
    id: 2,
    learner: "Amina Namusoke",
    className: "Senior 4 - East",
    average: 86.2,
    status: "Ready to publish",
  },
  {
    id: 3,
    learner: "Brian Okello",
    className: "Senior 3 - West",
    average: 69.8,
    status: "Published",
  },
];

const classPerformance: ClassPerformance[] = [
  {
    className: "All classes",
    learners: 428,
    average: 74.6,
    passRate: 82,
    topSubject: "English",
  },
  {
    className: "Senior 4 - East",
    learners: 42,
    average: 78.4,
    passRate: 90,
    topSubject: "Computer Science",
  },
  {
    className: "Senior 3 - West",
    learners: 38,
    average: 71.2,
    passRate: 79,
    topSubject: "Mathematics",
  },
  {
    className: "Primary 6",
    learners: 46,
    average: 76.8,
    passRate: 85,
    topSubject: "English",
  },
];

const initialStaff: StaffMember[] = [
  {
    id: 1,
    name: "Sarah Namanya",
    staffNo: "STF001",
    staffType: "Teaching",
    status: "Active",
    assignment: "Senior 4 - East",
    subjects: ["Computer Science"],
  },
  {
    id: 2,
    name: "Daniel Okello",
    staffNo: "STF002",
    staffType: "Teaching",
    status: "Active",
    assignment: "Senior 3 - West",
    subjects: ["Mathematics"],
  },
  {
    id: 3,
    name: "Martha Achieng",
    staffNo: "STF003",
    staffType: "Non-Teaching",
    status: "On Leave",
    assignment: "Examination office",
    subjects: [],
  },
];

const classAssignments = [
  "Senior 4 - East",
  "Senior 3 - West",
  "Primary 6",
  "Unassigned",
];

const subjects = [
  "Computer Science",
  "Database Management",
  "Mathematics",
  "English",
];

export default function HeadTeacherWorkspace() {
  const { section } = useLocalSearchParams<{ section?: string }>();
  const workspaceSection = Array.isArray(section) ? section[0] : section;
  const session = getSession();
  const isAdministrator =
    session?.kind === "staff" && session.role === "Administrator";
  const [approvals, setApprovals] = useState(initialApprovals);
  const [reportCards, setReportCards] = useState(initialReportCards);
  const [staff, setStaff] = useState(initialStaff);
  const [selectedClass, setSelectedClass] = useState("All classes");
  const [message, setMessage] = useState("");
  const [newStaffName, setNewStaffName] = useState("");
  const [newStaffNo, setNewStaffNo] = useState("");
  const [newStaffType, setNewStaffType] =
    useState<StaffMember["staffType"]>("Teaching");
  const [newStaffAssignment, setNewStaffAssignment] = useState("Unassigned");
  const [newStaffSubjects, setNewStaffSubjects] = useState<string[]>([]);

  const toggleStaffStatus = (id: number) => {
    setStaff((current) =>
      current.map((member) =>
        member.id === id
          ? {
              ...member,
              status: member.status === "Active" ? "On Leave" : "Active",
            }
          : member,
      ),
    );
    setMessage("Staff availability updated locally.");
  };

  const assignStaff = (id: number, assignment: string) => {
    setStaff((current) =>
      current.map((member) =>
        member.id === id ? { ...member, assignment } : member,
      ),
    );
    setMessage("Staff assignment updated locally.");
  };

  const toggleSubject = (id: number, subject: string) => {
    setStaff((current) =>
      current.map((member) =>
        member.id === id
          ? {
              ...member,
              subjects: member.subjects.includes(subject)
                ? member.subjects.filter((item) => item !== subject)
                : [...member.subjects, subject],
            }
          : member,
      ),
    );
    setMessage("Teaching subjects updated locally.");
  };

  const toggleNewStaffSubject = (subject: string) => {
    setNewStaffSubjects((current) =>
      current.includes(subject)
        ? current.filter((item) => item !== subject)
        : [...current, subject],
    );
  };

  const addStaffMember = () => {
    const name = newStaffName.trim();
    const staffNo = newStaffNo.trim();

    if (!name || !staffNo) {
      setMessage("Enter the staff member's name and staff number.");
      return;
    }

    if (newStaffType === "Teaching" && newStaffSubjects.length === 0) {
      setMessage("Select at least one subject for teaching staff.");
      return;
    }

    if (
      staff.some(
        (member) => member.staffNo.toLowerCase() === staffNo.toLowerCase(),
      )
    ) {
      setMessage("That staff number already exists.");
      return;
    }

    setStaff((current) => [
      ...current,
      {
        id: Date.now(),
        name,
        staffNo,
        staffType: newStaffType,
        status: "Active",
        assignment: newStaffAssignment,
        subjects: newStaffType === "Teaching" ? newStaffSubjects : [],
      },
    ]);
    setNewStaffName("");
    setNewStaffNo("");
    setNewStaffAssignment("Unassigned");
    setNewStaffSubjects([]);
    setMessage("New staff member added and assigned locally.");
  };

  const approveResults = (id: number) => {
    setApprovals((current) =>
      current.map((approval) =>
        approval.id === id ? { ...approval, status: "Approved" } : approval,
      ),
    );
    setMessage("Result batch approved locally. Publication can now proceed.");
  };

  const publishReportCard = (id: number) => {
    setReportCards((current) =>
      current.map((report) =>
        report.id === id ? { ...report, status: "Published" } : report,
      ),
    );
    setMessage(
      "Report card published locally and is now visible to the learner.",
    );
  };

  const selectedPerformance =
    classPerformance.find((item) => item.className === selectedClass) ??
    classPerformance[0];

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.eyebrow}>
        {isAdministrator
          ? "ADMINISTRATOR OVERSIGHT WORKSPACE"
          : "HEAD TEACHER WORKSPACE"}
      </Text>
      <Text style={styles.title}>
        {isAdministrator
          ? `Admin · ${workspaceSection ?? "Academic oversight"}`
          : (workspaceSection ?? "Head Teacher")}
      </Text>
      <Text style={styles.subtitle}>
        Review academic quality and authorize results for{" "}
        {currentTerm.academicYear} · {currentTerm.name}.
      </Text>

      {message ? <Text style={styles.message}>{message}</Text> : null}

      {!workspaceSection ? (
        <View>
          <Text style={styles.sectionTitle}>Choose a workflow</Text>
          {[
            "Staff management",
            "Approve results",
            "Report cards",
            "Performance",
          ].map((action) => (
            <TouchableOpacity
              key={action}
              style={styles.actionButton}
              onPress={() =>
                router.replace({
                  pathname: "/head-teacher-workspace",
                  params: { section: action },
                })
              }
            >
              <Text style={styles.actionText}>{action}</Text>
            </TouchableOpacity>
          ))}
        </View>
      ) : null}

      {workspaceSection === "Staff management" ? (
        <>
          <Text style={styles.sectionTitle}>Add staff member</Text>
          <TextInput
            style={styles.input}
            placeholder="Full name"
            value={newStaffName}
            onChangeText={setNewStaffName}
          />
          <TextInput
            style={styles.input}
            placeholder="Staff number"
            value={newStaffNo}
            onChangeText={setNewStaffNo}
            autoCapitalize="characters"
          />
          <Text style={styles.fieldLabel}>Staff type</Text>
          <View style={styles.filterRow}>
            {(["Teaching", "Non-Teaching", "Administration"] as const).map(
              (staffType) => (
                <TouchableOpacity
                  key={staffType}
                  style={[
                    styles.filter,
                    newStaffType === staffType && styles.selectedFilter,
                  ]}
                  onPress={() => setNewStaffType(staffType)}
                >
                  <Text style={styles.filterText}>{staffType}</Text>
                </TouchableOpacity>
              ),
            )}
          </View>
          <Text style={styles.fieldLabel}>Duty or class assignment</Text>
          <View style={styles.filterRow}>
            {classAssignments.map((assignment) => (
              <TouchableOpacity
                key={assignment}
                style={[
                  styles.filter,
                  newStaffAssignment === assignment && styles.selectedFilter,
                ]}
                onPress={() => setNewStaffAssignment(assignment)}
              >
                <Text style={styles.filterText}>{assignment}</Text>
              </TouchableOpacity>
            ))}
          </View>
          {newStaffType === "Teaching" ? (
            <>
              <Text style={[styles.fieldLabel, styles.subjectFieldLabel]}>
                Teaching subject
              </Text>
              <View style={styles.filterRow}>
                {subjects.map((subject) => (
                  <TouchableOpacity
                    key={subject}
                    style={[
                      styles.subjectFilter,
                      newStaffSubjects.includes(subject) &&
                        styles.selectedFilter,
                    ]}
                    onPress={() => toggleNewStaffSubject(subject)}
                  >
                    <Text style={styles.filterText}>{subject}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          ) : null}
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={addStaffMember}
          >
            <Text style={styles.primaryButtonText}>Add staff member</Text>
          </TouchableOpacity>

          <Text style={styles.sectionTitle}>Staff availability</Text>
          <Text style={styles.sectionDescription}>
            Review staff status and assign teaching staff to class
            responsibilities.
          </Text>
          {staff.map((member) => (
            <View key={member.id} style={styles.card}>
              <Text style={styles.cardTitle}>{member.name}</Text>
              <Text style={styles.cardMeta}>
                {member.staffNo} · {member.staffType}
              </Text>
              <View style={styles.cardFooter}>
                <Text
                  style={
                    member.status === "Active"
                      ? styles.approved
                      : styles.pending
                  }
                >
                  {member.status}
                </Text>
                <TouchableOpacity
                  style={styles.smallButton}
                  onPress={() => toggleStaffStatus(member.id)}
                >
                  <Text style={styles.smallButtonText}>
                    {member.status === "Active"
                      ? "Place on leave"
                      : "Mark active"}
                  </Text>
                </TouchableOpacity>
              </View>
              <Text style={styles.assignmentLabel}>
                Assignment: {member.assignment}
              </Text>
              <View style={styles.filterRow}>
                {classAssignments.map((assignment) => (
                  <TouchableOpacity
                    key={assignment}
                    style={[
                      styles.filter,
                      member.assignment === assignment && styles.selectedFilter,
                    ]}
                    onPress={() => assignStaff(member.id, assignment)}
                  >
                    <Text style={styles.filterText}>{assignment}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              {member.staffType === "Teaching" ? (
                <>
                  <View style={styles.subjectBanner}>
                    <Text style={styles.subjectLabel}>ASSIGNED SUBJECT</Text>
                    <Text style={styles.subjectValue}>
                      {member.subjects.length > 0
                        ? member.subjects.join("  ·  ")
                        : "No subject assigned"}
                    </Text>
                  </View>
                  <View style={styles.filterRow}>
                    {subjects.map((subject) => (
                      <TouchableOpacity
                        key={subject}
                        style={[
                          styles.subjectFilter,
                          member.subjects.includes(subject) &&
                            styles.selectedFilter,
                        ]}
                        onPress={() => toggleSubject(member.id, subject)}
                      >
                        <Text style={styles.filterText}>{subject}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </>
              ) : null}
            </View>
          ))}
        </>
      ) : null}

      {workspaceSection === "Approve results" ? (
        <>
          <Text style={styles.sectionTitle}>
            Result batches awaiting review
          </Text>
          {approvals.map((approval) => (
            <View key={approval.id} style={styles.card}>
              <Text style={styles.cardTitle}>{approval.exam}</Text>
              <Text style={styles.cardMeta}>{approval.className}</Text>
              <Text style={styles.cardMeta}>
                {approval.subjects} subjects · Submitted {approval.submitted}
              </Text>
              <View style={styles.cardFooter}>
                <Text
                  style={
                    approval.status === "Approved"
                      ? styles.approved
                      : styles.pending
                  }
                >
                  {approval.status}
                </Text>
                {approval.status === "Awaiting review" ? (
                  <TouchableOpacity
                    style={styles.smallButton}
                    onPress={() => approveResults(approval.id)}
                  >
                    <Text style={styles.smallButtonText}>Approve</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>
          ))}
        </>
      ) : null}

      {workspaceSection === "Report cards" ? (
        <>
          <Text style={styles.sectionTitle}>Report-card publication</Text>
          {reportCards.map((report) => (
            <View key={report.id} style={styles.card}>
              <Text style={styles.cardTitle}>{report.learner}</Text>
              <Text style={styles.cardMeta}>{report.className}</Text>
              <Text style={styles.cardMeta}>
                Average mark: {report.average}%
              </Text>
              <View style={styles.cardFooter}>
                <Text
                  style={
                    report.status === "Published"
                      ? styles.approved
                      : styles.pending
                  }
                >
                  {report.status}
                </Text>
                {report.status === "Ready to publish" ? (
                  <TouchableOpacity
                    style={styles.smallButton}
                    onPress={() => publishReportCard(report.id)}
                  >
                    <Text style={styles.smallButtonText}>Publish</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>
          ))}
        </>
      ) : null}

      {workspaceSection === "Performance" ? (
        <>
          <Text style={styles.sectionTitle}>Performance by class</Text>
          <View style={styles.filterRow}>
            {classPerformance.map((item) => (
              <TouchableOpacity
                key={item.className}
                style={[
                  styles.filter,
                  selectedClass === item.className && styles.selectedFilter,
                ]}
                onPress={() => setSelectedClass(item.className)}
              >
                <Text style={styles.filterText}>{item.className}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={styles.performanceCard}>
            <Text style={styles.performanceTitle}>
              {selectedPerformance.className}
            </Text>
            <Text style={styles.performanceMeta}>
              {selectedPerformance.learners} learners
            </Text>
            <View style={styles.metricRow}>
              <Text style={styles.metricLabel}>Average mark</Text>
              <Text style={styles.metricValue}>
                {selectedPerformance.average}%
              </Text>
            </View>
            <View style={styles.metricRow}>
              <Text style={styles.metricLabel}>Pass rate</Text>
              <Text style={styles.metricValue}>
                {selectedPerformance.passRate}%
              </Text>
            </View>
            <View style={styles.metricRow}>
              <Text style={styles.metricLabel}>Top subject</Text>
              <Text style={styles.metricValue}>
                {selectedPerformance.topSubject}
              </Text>
            </View>
          </View>
        </>
      ) : null}

      <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
        <Text style={styles.backText}>Back to staff dashboard</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, paddingTop: 42, paddingBottom: 48 },
  eyebrow: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.4,
    marginBottom: 9,
    color: Colors.light.coral,
  },
  title: {
    fontSize: 30,
    fontWeight: "800",
    marginBottom: 8,
    color: Colors.light.text,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 20,
    color: Colors.light.textSecondary,
  },
  message: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    backgroundColor: Colors.light.backgroundSelected,
    borderRadius: 8,
    padding: 12,
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 18,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "800",
    marginTop: 12,
    marginBottom: 12,
    color: Colors.light.text,
  },
  sectionDescription: { fontSize: 14, lineHeight: 20, marginBottom: 14 },
  input: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    backgroundColor: Colors.light.backgroundElement,
    borderRadius: 8,
    padding: 14,
    fontSize: 14,
    marginBottom: 10,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: "700",
    marginTop: 4,
    marginBottom: 8,
  },
  subjectFieldLabel: { color: Colors.light.primaryDark, fontSize: 14 },
  primaryButton: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 14,
    marginTop: 8,
    marginBottom: 20,
  },
  primaryButtonText: { fontSize: 15, fontWeight: "800", textAlign: "center" },
  actionButton: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 15,
    marginBottom: 10,
  },
  actionText: { fontSize: 15, fontWeight: "800" },
  card: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    backgroundColor: Colors.light.backgroundElement,
    borderRadius: 8,
    padding: 15,
    marginBottom: 10,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "800",
    marginBottom: 5,
    color: Colors.light.text,
  },
  cardMeta: { fontSize: 13, lineHeight: 19, color: Colors.light.textSecondary },
  assignmentLabel: {
    fontSize: 13,
    fontWeight: "700",
    marginTop: 14,
    marginBottom: 8,
  },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 13,
  },
  pending: { fontSize: 12, fontWeight: "800" },
  approved: { fontSize: 12, fontWeight: "800" },
  smallButton: {
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 9,
    paddingHorizontal: 13,
  },
  smallButtonText: { fontSize: 13, fontWeight: "800" },
  filterRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 18,
  },
  filter: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    backgroundColor: Colors.light.backgroundElement,
    borderRadius: 8,
    paddingVertical: 9,
    paddingHorizontal: 10,
  },
  selectedFilter: { borderWidth: 2 },
  filterText: { fontSize: 12, fontWeight: "700", color: Colors.light.text },
  subjectFilter: {
    borderWidth: 1,
    borderColor: Colors.light.primary,
    backgroundColor: Colors.light.backgroundSelected,
    borderRadius: 8,
    paddingVertical: 9,
    paddingHorizontal: 10,
  },
  subjectBanner: {
    borderLeftWidth: 4,
    borderLeftColor: Colors.light.primary,
    backgroundColor: Colors.light.backgroundSelected,
    borderRadius: 8,
    padding: 13,
    marginTop: 15,
    marginBottom: 10,
  },
  subjectLabel: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
    color: Colors.light.primaryDark,
    marginBottom: 4,
  },
  subjectValue: {
    fontSize: 18,
    fontWeight: "800",
    color: Colors.light.primaryDark,
  },
  performanceCard: { borderWidth: 1, borderRadius: 8, padding: 17 },
  performanceTitle: { fontSize: 19, fontWeight: "800", marginBottom: 4 },
  performanceMeta: { fontSize: 13, marginBottom: 17 },
  metricRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 11,
    borderTopWidth: 1,
  },
  metricLabel: { fontSize: 14 },
  metricValue: { fontSize: 14, fontWeight: "800" },
  backButton: { borderWidth: 1, borderRadius: 8, padding: 15, marginTop: 22 },
  backText: { fontSize: 14, fontWeight: "800", textAlign: "center" },
});
