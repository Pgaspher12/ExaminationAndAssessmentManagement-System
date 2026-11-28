import { router, useLocalSearchParams } from "expo-router";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { currentTerm, staffRoles, StaffRole } from "../data/eams";

function isStaffRole(value: string | string[] | undefined): value is StaffRole {
  return (
    typeof value === "string" &&
    staffRoles.some((profile) => profile.role === value)
  );
}

const workspaceDetails: Record<string, string> = {
  "User accounts":
    "Create and deactivate users, assign approved roles, and review account status.",
  "School setup":
    "Maintain the terms, classes, staff, subjects, and grading scales used by EAMS.",
  "Audit log":
    "Review changes to sensitive records with the responsible user and timestamp.",
  "Approve results":
    "Check that marks, grades, and subject results are complete before publication.",
  "Report cards":
    "Publish report cards only after the examination and result requirements are met.",
  Performance:
    "Compare learner, subject, class, and term performance after results are processed.",
  Examinations:
    "Create assessment events, assign papers, set weightings, and track exam status.",
  Timetable: "Schedule each paper with its date, time, venue, and invigilator.",
  "Result processing":
    "Monitor marks, grading, positions, and the transition from marking to publication.",
  "My papers":
    "Review the examination papers assigned to your subjects and classes.",
  "Enter marks":
    "Enter scores or absences for each learner, respecting the paper maximum marks.",
  "Subject results":
    "Review subject totals, grades, positions, and teacher comments.",
  "My class":
    "View learners assigned to your class and their current enrolment details.",
  "Class results":
    "Review class averages, positions, class size, and term performance.",
  "Report comments":
    "Add class teacher comments to eligible learner report cards.",
};

export default function StaffWorkspace() {
  const { role, section } = useLocalSearchParams<{
    role?: string;
    section?: string;
  }>();
  const activeRole: StaffRole = isStaffRole(role) ? role : "Administrator";
  const workspaceName = typeof section === "string" ? section : "Workspace";
  const profile = staffRoles.find((item) => item.role === activeRole);
  const description = workspaceDetails[workspaceName] ?? profile?.summary;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.eyebrow}>{activeRole.toUpperCase()}</Text>
      <Text style={styles.title}>{workspaceName}</Text>
      <Text style={styles.description}>{description}</Text>

      <View style={styles.periodCard}>
        <Text style={styles.periodLabel}>ACTIVE PERIOD</Text>
        <Text style={styles.periodValue}>
          {currentTerm.academicYear} · {currentTerm.name}
        </Text>
        <Text style={styles.periodNote}>
          Live records will appear here when the API is connected.
        </Text>
      </View>

      <Text style={styles.sectionTitle}>Next steps</Text>
      <View style={styles.stepCard}>
        <Text style={styles.stepNumber}>01</Text>
        <View style={styles.stepContent}>
          <Text style={styles.stepTitle}>Connect the data source</Text>
          <Text style={styles.stepText}>
            Load records from the matching EAMS table and apply this role&apos;s
            permissions.
          </Text>
        </View>
      </View>
      <View style={styles.stepCard}>
        <Text style={styles.stepNumber}>02</Text>
        <View style={styles.stepContent}>
          <Text style={styles.stepTitle}>Validate before saving</Text>
          <Text style={styles.stepText}>
            Enforce the database rules for marks, publication, and audit
            history.
          </Text>
        </View>
      </View>

      <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
        <Text style={styles.backText}>Back to dashboard</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 24,
    paddingTop: 44,
    paddingBottom: 48,
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1.4,
    marginBottom: 10,
  },
  title: {
    fontSize: 32,
    fontWeight: "800",
    marginBottom: 10,
  },
  description: {
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 26,
  },
  periodCard: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 16,
    marginBottom: 30,
  },
  periodLabel: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  periodValue: {
    fontSize: 18,
    fontWeight: "800",
    marginBottom: 8,
  },
  periodNote: {
    fontSize: 13,
    lineHeight: 18,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "800",
    marginBottom: 12,
  },
  stepCard: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 16,
    flexDirection: "row",
    marginBottom: 10,
  },
  stepNumber: {
    fontSize: 14,
    fontWeight: "800",
    marginRight: 16,
    paddingTop: 2,
  },
  stepContent: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 16,
    fontWeight: "800",
    marginBottom: 5,
  },
  stepText: {
    fontSize: 14,
    lineHeight: 20,
  },
  backButton: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 15,
    marginTop: 20,
  },
  backText: {
    fontSize: 15,
    fontWeight: "700",
    textAlign: "center",
  },
});
