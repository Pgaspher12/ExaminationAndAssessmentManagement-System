import { router, Stack, useLocalSearchParams } from "expo-router";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import {
  dashboardStats,
  currentTerm,
  staffRoles,
  StaffRole,
} from "../data/eams";
import { clearSession, getSession } from "../data/auth";
import { useEffect } from "react";
import { Colors } from "../constants/theme";

function isStaffRole(value: string | string[] | undefined): value is StaffRole {
  return (
    typeof value === "string" &&
    staffRoles.some((profile) => profile.role === value)
  );
}

export default function StaffDashboard() {
  const { role } = useLocalSearchParams<{ role?: string }>();
  const session = getSession();
  const sessionRole = session?.kind === "staff" ? session.role : undefined;
  const activeRole: StaffRole = sessionRole ?? "Administrator";
  const isAdministrator = activeRole === "Administrator";
  const profile =
    staffRoles.find((item) => item.role === activeRole) ?? staffRoles[0];

  useEffect(() => {
    if (!session || session.kind !== "staff") {
      router.replace("/admin-login");
    }
  }, [session]);

  const requestedRole = typeof role === "string" ? role : undefined;
  const headTeacherWorkflows = new Set([
    "Staff management",
    "Approve results",
    "Report cards",
    "Performance",
  ]);
  const adminExaminationWorkflows = new Set([
    "View assigned subjects",
    "View assigned exam papers",
    "Enter marks",
    "Update marks",
    "Record absent students",
    "Apply/view grades",
    "Enter subject comments",
    "View subject results",
    "Report malpractice",
  ]);

  return (
    <>
      <Stack.Screen
        options={{
          title: isAdministrator
            ? "Administrator Control Center"
            : `${activeRole} Dashboard`,
        }}
      />
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <Text style={styles.eyebrow}>
            {isAdministrator ? "EAMS ADMINISTRATION" : "EAMS STAFF PORTAL"}
          </Text>
          <Text style={styles.title}>
            {isAdministrator ? "Administrator Control Center" : activeRole}
          </Text>
          <Text style={styles.subtitle}>
            {session?.kind === "staff" ? `Welcome, ${session.fullName}. ` : ""}
            {profile.summary}
          </Text>
          {requestedRole && requestedRole !== activeRole ? (
            <Text style={styles.sessionNote}>
              Your account is restricted to the {activeRole} workspace.
            </Text>
          ) : null}
        </View>

        <View style={styles.termBar}>
          <View>
            <Text style={styles.termLabel}>CURRENT ACADEMIC PERIOD</Text>
            <Text style={styles.termValue}>
              {currentTerm.academicYear} · {currentTerm.name}
            </Text>
          </View>
          <Text style={styles.termStatus}>{currentTerm.status}</Text>
        </View>

        <Text style={styles.sectionTitle}>System overview</Text>
        <View style={styles.statsGrid}>
          {dashboardStats.map((stat) => (
            <View key={stat.label} style={styles.statCard}>
              <Text style={styles.statValue}>{stat.value}</Text>
              <Text style={styles.statLabel}>{stat.label}</Text>
            </View>
          ))}
        </View>

        <Text style={styles.sectionTitle}>Your workspace</Text>
        {profile.actions.map((action) => (
          <TouchableOpacity
            key={action.label}
            style={styles.actionCard}
            onPress={() =>
              router.push({
                pathname:
                  activeRole === "Administrator" &&
                  headTeacherWorkflows.has(action.label)
                    ? "/head-teacher-workspace"
                    : activeRole === "Administrator" &&
                        adminExaminationWorkflows.has(action.label)
                      ? "/subject-teacher-workspace"
                      : activeRole === "Administrator"
                        ? "/administrator-workspace"
                        : activeRole === "Head Teacher"
                          ? "/head-teacher-workspace"
                          : activeRole === "Director of Studies"
                            ? "/director-studies-workspace"
                            : activeRole === "Subject Teacher"
                              ? "/subject-teacher-workspace"
                              : activeRole === "Class Teacher"
                                ? "/class-teacher-workspace"
                                : "/staff-workspace",
                params: {
                  role: activeRole,
                  section:
                    activeRole === "Administrator" &&
                    action.label === "Manage staff"
                      ? "Staff management"
                      : action.label,
                },
              })
            }
          >
            <Text style={styles.actionLabel}>{action.label}</Text>
            <Text style={styles.actionDescription}>{action.description}</Text>
            <Text style={styles.actionArrow}>Open workspace</Text>
          </TouchableOpacity>
        ))}

        <TouchableOpacity
          style={styles.switchButton}
          onPress={() =>
            router.replace(
              isAdministrator ? "/administrator-login" : "/admin-login",
            )
          }
        >
          <Text style={styles.switchText}>Switch account</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.logoutButton}
          onPress={() => {
            clearSession();
            router.replace("/");
          }}
        >
          <Text style={styles.logoutText}>Log out</Text>
        </TouchableOpacity>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 24,
    paddingTop: 42,
    paddingBottom: 48,
    backgroundColor: Colors.light.background,
  },
  header: {
    marginBottom: 24,
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1.5,
    marginBottom: 10,
    color: Colors.light.coral,
  },
  title: {
    fontSize: 32,
    fontWeight: "800",
    marginBottom: 8,
    color: Colors.light.text,
  },
  subtitle: {
    fontSize: 16,
    lineHeight: 23,
    color: Colors.light.textSecondary,
  },
  sessionNote: {
    fontSize: 13,
    marginTop: 8,
    color: Colors.light.coral,
  },
  termBar: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    backgroundColor: Colors.light.backgroundElement,
    borderRadius: 8,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 28,
  },
  termLabel: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.8,
    marginBottom: 5,
    color: Colors.light.textSecondary,
  },
  termValue: {
    fontSize: 17,
    fontWeight: "700",
    color: Colors.light.text,
  },
  termStatus: {
    fontSize: 13,
    fontWeight: "700",
    color: Colors.light.gold,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "800",
    marginBottom: 12,
    color: Colors.light.text,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 28,
  },
  statCard: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    backgroundColor: Colors.light.backgroundElement,
    borderRadius: 8,
    padding: 14,
    width: "48%",
    minHeight: 88,
  },
  statValue: {
    fontSize: 26,
    fontWeight: "800",
    marginBottom: 4,
    color: Colors.light.primaryDark,
  },
  statLabel: {
    fontSize: 13,
    lineHeight: 17,
    color: Colors.light.textSecondary,
  },
  actionCard: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    backgroundColor: Colors.light.backgroundElement,
    borderRadius: 8,
    padding: 16,
    marginBottom: 10,
  },
  actionLabel: {
    fontSize: 17,
    fontWeight: "800",
    marginBottom: 5,
    color: Colors.light.text,
  },
  actionDescription: {
    fontSize: 14,
    lineHeight: 19,
    marginBottom: 12,
    color: Colors.light.textSecondary,
  },
  actionArrow: {
    fontSize: 13,
    fontWeight: "700",
    color: Colors.light.primary,
  },
  switchButton: {
    borderWidth: 1,
    borderColor: Colors.light.coral,
    borderRadius: 8,
    padding: 15,
    marginTop: 18,
  },
  switchText: {
    fontSize: 15,
    fontWeight: "700",
    textAlign: "center",
    color: Colors.light.coral,
  },
  logoutButton: {
    padding: 15,
    marginTop: 8,
  },
  logoutText: {
    fontSize: 15,
    fontWeight: "700",
    textAlign: "center",
    color: Colors.light.textSecondary,
  },
});
