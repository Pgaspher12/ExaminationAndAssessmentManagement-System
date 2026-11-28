import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { clearSession, getSession } from "../data/auth";
import {
  loadStudentPortal,
  StudentPortalData,
} from "../data/subject-teacher-api";
import { Colors } from "../constants/theme";

type StudentView = "Timetable" | "Results" | "Report card";

const studentViews: StudentView[] = ["Timetable", "Results", "Report card"];

export default function StudentDashboard() {
  const session = getSession();
  const [activeView, setActiveView] = useState<StudentView>("Timetable");
  const [portal, setPortal] = useState<StudentPortalData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!session || session.kind !== "student") {
      router.replace("/student-login");
      return;
    }

    let isCurrent = true;
    loadStudentPortal(session.apiToken)
      .then((data) => {
        if (isCurrent) setPortal(data);
      })
      .catch((loadError: unknown) => {
        if (!isCurrent) return;
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Unable to load your student records.",
        );
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [session]);

  if (!session || session.kind !== "student") return null;

  const signOut = () => {
    clearSession();
    router.replace("/");
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>STUDENT PORTAL</Text>
        <Text style={styles.title}>Hello, {session.fullName}</Text>
        <Text style={styles.subtitle}>
          Admission number: {session.admissionNo}
        </Text>
      </View>

      <View style={styles.tabRow}>
        {studentViews.map((view) => (
          <TouchableOpacity
            key={view}
            style={[styles.tab, activeView === view && styles.activeTab]}
            onPress={() => setActiveView(view)}
            accessibilityRole="button"
            accessibilityState={{ selected: activeView === view }}
          >
            <Text
              style={[
                styles.tabText,
                activeView === view && styles.activeTabText,
              ]}
            >
              {view}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {portal ? (
        <View style={styles.studentCard}>
          <Text style={styles.studentInfo}>
            Class: {portal.student.class_name ?? "Not assigned"}
            {portal.student.stream ? ` · ${portal.student.stream}` : ""}
          </Text>
          <Text style={styles.studentInfo}>
            School level: {portal.student.school_level}
          </Text>
        </View>
      ) : null}

      {isLoading ? <Text style={styles.notice}>Loading your records...</Text> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}

      {!isLoading && !error && portal && activeView === "Timetable" ? (
        <View>
          <Text style={styles.sectionTitle}>Examination timetable</Text>
          {portal.timetable.length ? (
            portal.timetable.map((paper) => (
              <View key={paper.timetable_id} style={styles.card}>
                <Text style={styles.cardTitle}>{paper.subject_name}</Text>
                <Text style={styles.cardMeta}>
                  {paper.exam_name} · {paper.exam_type}
                </Text>
                {paper.paper_no ? (
                  <Text style={styles.cardMeta}>Paper {paper.paper_no}</Text>
                ) : null}
                <Text style={styles.cardMeta}>
                  {paper.exam_date} · {paper.start_time.slice(0, 5)}–{paper.end_time.slice(0, 5)}
                </Text>
                <Text style={styles.cardMeta}>
                  Venue: {paper.venue ?? "To be announced"}
                </Text>
                <Text style={styles.cardMeta}>Status: {paper.status}</Text>
              </View>
            ))
          ) : (
            <Text style={styles.notice}>No examination timetable is available yet.</Text>
          )}
        </View>
      ) : null}

      {!isLoading && !error && portal && activeView === "Results" ? (
        <View>
          <Text style={styles.sectionTitle}>Published subject results</Text>
          {portal.subject_results.length ? (
            portal.subject_results.map((result) => (
              <View key={result.result_id} style={styles.card}>
                <Text style={styles.cardTitle}>{result.subject_name}</Text>
                <Text style={styles.cardMeta}>
                  {result.academic_year} · {result.term_name} · {result.exam_name}
                </Text>
                <Text style={styles.score}>
                  {result.total_score === null ? "—" : `${result.total_score}%`}
                  {result.grade_symbol ? ` · Grade ${result.grade_symbol}` : ""}
                </Text>
                {result.subject_position ? (
                  <Text style={styles.cardMeta}>
                    Subject position: {result.subject_position}
                  </Text>
                ) : null}
                {result.teacher_comment ? (
                  <Text style={styles.cardMeta}>{result.teacher_comment}</Text>
                ) : null}
              </View>
            ))
          ) : (
            <Text style={styles.notice}>There are no published results yet.</Text>
          )}
        </View>
      ) : null}

      {!isLoading && !error && portal && activeView === "Report card" ? (
        <View>
          <Text style={styles.sectionTitle}>Published report cards</Text>
          {portal.report_cards.length ? (
            portal.report_cards.map((reportCard) => (
              <View key={reportCard.report_id} style={styles.card}>
                <Text style={styles.cardTitle}>
                  {reportCard.academic_year} · {reportCard.term_name}
                </Text>
                {reportCard.average_mark !== null ? (
                  <Text style={styles.cardMeta}>
                    Average: {reportCard.average_mark}%
                  </Text>
                ) : null}
                {reportCard.total_marks !== null ? (
                  <Text style={styles.cardMeta}>
                    Total marks: {reportCard.total_marks}
                  </Text>
                ) : null}
                {reportCard.aggregate !== null ? (
                  <Text style={styles.cardMeta}>
                    Aggregate: {reportCard.aggregate}
                  </Text>
                ) : null}
                {reportCard.division ? (
                  <Text style={styles.cardMeta}>
                    Division: {reportCard.division}
                  </Text>
                ) : null}
                {reportCard.class_position !== null &&
                reportCard.class_size !== null ? (
                  <Text style={styles.cardMeta}>
                    Class position: {reportCard.class_position}/
                    {reportCard.class_size}
                  </Text>
                ) : null}
                {reportCard.class_teacher_comment ? (
                  <Text style={styles.comment}>
                    Class teacher: {reportCard.class_teacher_comment}
                  </Text>
                ) : null}
                {reportCard.head_teacher_comment ? (
                  <Text style={styles.comment}>
                    Head teacher: {reportCard.head_teacher_comment}
                  </Text>
                ) : null}
                {reportCard.next_term_begins ? (
                  <Text style={styles.cardMeta}>
                    Next term begins: {reportCard.next_term_begins}
                  </Text>
                ) : null}
                {reportCard.issued_date ? (
                  <Text style={styles.cardMeta}>
                    Issued: {reportCard.issued_date}
                  </Text>
                ) : null}
              </View>
            ))
          ) : (
            <Text style={styles.notice}>There are no published report cards yet.</Text>
          )}
        </View>
      ) : null}

      <TouchableOpacity style={styles.signOutButton} onPress={signOut}>
        <Text style={styles.signOutText}>Sign out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    paddingTop: 32,
    paddingBottom: 48,
    backgroundColor: Colors.light.background,
  },
  header: {
    marginBottom: 22,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.3,
    marginBottom: 8,
    color: Colors.light.primaryDark,
  },
  title: {
    fontSize: 27,
    fontWeight: "800",
    marginBottom: 5,
    color: Colors.light.text,
  },
  subtitle: {
    fontSize: 14,
    color: Colors.light.textSecondary,
  },
  tabRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 16,
  },
  tab: {
    flex: 1,
    alignItems: "center",
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 8,
    paddingVertical: 11,
    paddingHorizontal: 5,
  },
  activeTab: {
    borderColor: Colors.light.primary,
    backgroundColor: Colors.light.primary,
  },
  tabText: {
    fontSize: 12,
    fontWeight: "700",
    color: Colors.light.textSecondary,
    textAlign: "center",
  },
  activeTabText: {
    color: Colors.light.backgroundElement,
  },
  studentCard: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    backgroundColor: Colors.light.backgroundElement,
    borderRadius: 10,
    padding: 14,
    marginBottom: 20,
  },
  studentInfo: {
    fontSize: 14,
    marginBottom: 4,
    color: Colors.light.textSecondary,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "800",
    marginBottom: 12,
    color: Colors.light.text,
  },
  card: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    backgroundColor: Colors.light.backgroundElement,
    borderRadius: 10,
    padding: 15,
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: "800",
    marginBottom: 6,
    color: Colors.light.text,
  },
  cardMeta: {
    fontSize: 13,
    lineHeight: 19,
    color: Colors.light.textSecondary,
  },
  score: {
    fontSize: 16,
    fontWeight: "800",
    marginVertical: 7,
    color: Colors.light.primaryDark,
  },
  comment: {
    fontSize: 13,
    lineHeight: 19,
    marginTop: 8,
    color: Colors.light.textSecondary,
  },
  notice: {
    fontSize: 14,
    lineHeight: 20,
    color: Colors.light.textSecondary,
    marginBottom: 18,
  },
  error: {
    fontSize: 14,
    lineHeight: 20,
    color: Colors.light.danger,
    marginBottom: 18,
  },
  signOutButton: {
    borderWidth: 1,
    borderColor: Colors.light.coral,
    borderRadius: 8,
    padding: 14,
    marginTop: 18,
  },
  signOutText: {
    fontSize: 15,
    fontWeight: "700",
    textAlign: "center",
    color: Colors.light.coral,
  },
});
