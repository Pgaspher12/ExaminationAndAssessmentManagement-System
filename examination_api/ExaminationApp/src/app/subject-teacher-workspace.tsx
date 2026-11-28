import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { staffRoles } from "../data/eams";
import { getSession } from "../data/auth";
import {
  loadTeacherWorkspace,
  reportTeacherMalpractice,
  saveTeacherComment,
  saveTeacherMarks,
  TeacherGrade,
  TeacherWorkspace,
} from "../data/subject-teacher-api";

export default function SubjectTeacherWorkspace() {
  const { section } = useLocalSearchParams<{ section?: string }>();
  const workspaceSection = Array.isArray(section) ? section[0] : section;
  const session = getSession();
  const token = session?.kind === "staff" ? session.apiToken : undefined;
  const isAdministrator =
    session?.kind === "staff" && session.role === "Administrator";
  const [activeSection, setActiveSection] = useState(workspaceSection ?? "");
  const [showWorkflowMenu, setShowWorkflowMenu] = useState(!workspaceSection);
  const [workspace, setWorkspace] = useState<TeacherWorkspace | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [reloadVersion, setReloadVersion] = useState(0);
  const [selectedPaperId, setSelectedPaperId] = useState(0);
  const [markDrafts, setMarkDrafts] = useState<
    Record<number, Record<number, { score: string; absent: boolean }>>
  >({});
  const [comment, setComment] = useState("");
  const [commentStudentId, setCommentStudentId] = useState<number | null>(null);
  const [malpracticePaperId, setMalpracticePaperId] = useState(0);
  const [malpracticeStudentId, setMalpracticeStudentId] = useState<
    number | null
  >(null);
  const [offence, setOffence] = useState("");
  const [penalty, setPenalty] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!token) return;
    let isCurrent = true;
    loadTeacherWorkspace(token)
      .then((data) => {
        if (!isCurrent) return;
        setWorkspace(data);
        setSelectedPaperId((current) =>
          data.papers.some((paper) => paper.paper_id === current)
            ? current
            : (data.papers[0]?.paper_id ?? 0),
        );
        setMalpracticePaperId((current) =>
          data.papers.some((paper) => paper.paper_id === current)
            ? current
            : (data.papers[0]?.paper_id ?? 0),
        );
        setError("");
      })
      .catch((loadError: unknown) => {
        if (!isCurrent) return;
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Unable to load Subject Teacher records.",
        );
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false);
      });
    return () => {
      isCurrent = false;
    };
  }, [token, reloadVersion]);

  const workflowSections =
    staffRoles
      .find((profile) => profile.role === "Subject Teacher")
      ?.actions.map((action) => action.label) ?? [];
  const papers = workspace?.papers ?? [];
  const selectedPaper =
    papers.find((paper) => paper.paper_id === selectedPaperId) ?? papers[0];
  const selectedMarks =
    selectedPaper?.students.map((student) => {
      const draft = markDrafts[selectedPaper.paper_id]?.[student.student_id];
      return {
        ...student,
        score:
          draft?.score ?? (student.score === null ? "" : String(student.score)),
        absent: draft?.absent ?? student.is_absent,
      };
    }) ?? [];
  const commentTargetId =
    commentStudentId ?? selectedPaper?.students[0]?.student_id ?? null;
  const malpracticePaper =
    papers.find((paper) => paper.paper_id === malpracticePaperId) ?? papers[0];

  const refreshWorkspace = () => {
    setIsLoading(true);
    setReloadVersion((current) => current + 1);
  };

  const updateScore = (studentId: number, score: string) => {
    if (!selectedPaper || (score && !/^\d*(\.\d{0,2})?$/.test(score))) return;
    setMarkDrafts((current) => ({
      ...current,
      [selectedPaper.paper_id]: {
        ...current[selectedPaper.paper_id],
        [studentId]: { score, absent: false },
      },
    }));
  };

  const toggleAbsence = (studentId: number) => {
    if (!selectedPaper) return;
    const currentMark = selectedMarks.find(
      (mark) => mark.student_id === studentId,
    );
    const absent = !currentMark?.absent;
    setMarkDrafts((current) => ({
      ...current,
      [selectedPaper.paper_id]: {
        ...current[selectedPaper.paper_id],
        [studentId]: {
          score: absent ? "" : (currentMark?.score ?? ""),
          absent,
        },
      },
    }));
  };

  const saveMarks = async () => {
    if (!token || !selectedPaper) return;
    const invalidMark = selectedMarks.find((mark) => {
      if (mark.absent || mark.score === "") return false;
      const score = Number(mark.score);
      return score < 0 || score > selectedPaper.max_marks;
    });

    if (invalidMark) {
      setMessage(`Scores must be between 0 and ${selectedPaper.max_marks}.`);
      return;
    }

    const incomplete = selectedMarks.some(
      (mark) => !mark.absent && mark.score === "",
    );
    if (incomplete) {
      setMessage("Enter a score or mark every missing learner as absent.");
      return;
    }

    setIsSaving(true);
    setMessage("");
    try {
      const result = await saveTeacherMarks(
        token,
        selectedPaper.paper_id,
        selectedMarks.map((mark) => ({
          student_id: mark.student_id,
          score: mark.absent ? null : Number(mark.score),
          is_absent: mark.absent,
        })),
      );
      setMarkDrafts((current) => {
        const next = { ...current };
        delete next[selectedPaper.paper_id];
        return next;
      });
      setMessage(`${result.saved} learner records saved to the database.`);
      refreshWorkspace();
    } catch (saveError) {
      setMessage(
        saveError instanceof Error
          ? saveError.message
          : "Unable to save marks.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const saveComment = async () => {
    if (!comment.trim()) {
      setMessage("Enter a teacher comment before saving.");
      return;
    }
    if (!token || !selectedPaper || !commentTargetId) {
      setMessage("Choose an assigned paper and learner first.");
      return;
    }

    setIsSaving(true);
    try {
      await saveTeacherComment(
        token,
        selectedPaper.paper_id,
        commentTargetId,
        comment.trim(),
      );
      setComment("");
      setMessage("Subject comment saved to the database.");
      refreshWorkspace();
    } catch (saveError) {
      setMessage(
        saveError instanceof Error
          ? saveError.message
          : "Unable to save the subject comment.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const submitMalpractice = async () => {
    if (
      !token ||
      !malpracticePaper ||
      !malpracticeStudentId ||
      !offence.trim()
    ) {
      setMessage("Choose a paper and learner, then enter the offence details.");
      return;
    }

    setIsSaving(true);
    try {
      const result = await reportTeacherMalpractice(
        token,
        malpracticePaper.paper_id,
        malpracticeStudentId,
        offence.trim(),
        penalty.trim(),
      );
      setOffence("");
      setPenalty("");
      setMessage(`Malpractice case ${result.case_id} saved to the database.`);
    } catch (saveError) {
      setMessage(
        saveError instanceof Error
          ? saveError.message
          : "Unable to report malpractice.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const gradeForScale = (
    score: number | null,
    absent: boolean,
    gradingScale: TeacherGrade[],
  ) => {
    if (absent) return "X";
    if (score === null) return "-";
    return (
      gradingScale.find(
        (grade) =>
          score >= Number(grade.lower_mark) &&
          score <= Number(grade.upper_mark),
      )?.grade_symbol ?? "-"
    );
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.eyebrow}>
        {isAdministrator
          ? "ADMINISTRATOR EXAMINATION WORKSPACE"
          : "SUBJECT TEACHER WORKSPACE"}
      </Text>
      <Text style={styles.title}>{activeSection || "Subject Teacher"}</Text>
      <Text style={styles.subtitle}>
        {isAdministrator
          ? "Manage examination papers, marks, results, and malpractice across the school."
          : "Assigned subjects, examination papers, marks, and subject results."}
      </Text>

      {!token ? (
        <Text style={styles.message}>
          Sign in with an active database{" "}
          {isAdministrator ? "Administrator" : "Subject Teacher"} account to
          access these records.
        </Text>
      ) : null}
      {token && isLoading ? (
        <Text style={styles.message}>Loading database records...</Text>
      ) : null}
      {error ? <Text style={styles.message}>{error}</Text> : null}
      {message ? <Text style={styles.message}>{message}</Text> : null}

      <TouchableOpacity
        style={styles.actionButton}
        onPress={() => setShowWorkflowMenu((shown) => !shown)}
      >
        <Text style={styles.actionText}>
          {showWorkflowMenu ? "Hide workflows" : "Switch workflow"}
        </Text>
      </TouchableOpacity>

      {showWorkflowMenu ? (
        <View>
          <Text style={styles.sectionTitle}>Choose a workflow</Text>
          {workflowSections.map((action) => (
            <TouchableOpacity
              key={action}
              style={styles.actionButton}
              onPress={() => {
                setActiveSection(action);
                setShowWorkflowMenu(false);
                setMessage("");
              }}
            >
              <Text style={styles.actionText}>{action}</Text>
            </TouchableOpacity>
          ))}
        </View>
      ) : null}

      {activeSection === "View assigned subjects" ? (
        <>
          <Text style={styles.sectionTitle}>Assigned subjects</Text>
          {workspace?.subjects.length ? (
            workspace.subjects.map((subject) => (
              <View key={subject.subject_id} style={styles.card}>
                <Text style={styles.cardTitle}>{subject.subject_name}</Text>
                <Text style={styles.cardMeta}>
                  {subject.subject_code} · {subject.school_level}
                </Text>
              </View>
            ))
          ) : (
            <Text style={styles.cardMeta}>
              No subjects are assigned to your exam papers yet.
            </Text>
          )}
        </>
      ) : null}

      {activeSection === "View assigned exam papers" ? (
        <>
          <Text style={styles.sectionTitle}>Assigned examination papers</Text>
          {papers.length ? (
            papers.map((paper) => (
              <View key={paper.paper_id} style={styles.card}>
                <Text style={styles.cardTitle}>{paper.subject_name}</Text>
                <Text style={styles.cardMeta}>
                  {paper.exam_name} · {paper.class_name}
                  {paper.stream ? ` · ${paper.stream}` : ""}
                </Text>
                <Text style={styles.cardMeta}>
                  Maximum: {paper.max_marks}
                  {paper.pass_mark !== null
                    ? ` · Pass mark: ${paper.pass_mark}`
                    : ""}
                </Text>
                <View style={styles.cardFooter}>
                  <Text style={styles.status}>{paper.status}</Text>
                  <TouchableOpacity
                    style={styles.smallButton}
                    onPress={() => setSelectedPaperId(paper.paper_id)}
                  >
                    <Text style={styles.smallButtonText}>Select paper</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))
          ) : (
            <Text style={styles.cardMeta}>
              No examination papers are assigned to your account.
            </Text>
          )}
        </>
      ) : null}

      {["Enter marks", "Update marks", "Record absent students"].includes(
        activeSection,
      ) ? (
        <>
          <Text style={styles.sectionTitle}>Select paper</Text>
          <View style={styles.chipRow}>
            {papers.map((paper) => (
              <TouchableOpacity
                key={paper.paper_id}
                style={[
                  styles.chip,
                  selectedPaper?.paper_id === paper.paper_id &&
                    styles.selectedChip,
                ]}
                onPress={() => setSelectedPaperId(paper.paper_id)}
              >
                <Text style={styles.chipText}>
                  {paper.subject_name} · {paper.class_name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          {selectedPaper ? (
            <>
              <Text style={styles.selectedPaper}>
                {selectedPaper.subject_name} · {selectedPaper.exam_name} ·
                Maximum {selectedPaper.max_marks}
              </Text>
              {selectedPaper.students.length ? (
                <>
                  <Text style={styles.sectionTitle}>Learner marks</Text>
                  {selectedMarks.map((mark) => (
                    <View key={mark.student_id} style={styles.markCard}>
                      <View style={styles.learnerInfo}>
                        <Text style={styles.cardTitle}>{mark.learner}</Text>
                        <Text style={styles.cardMeta}>{mark.admission_no}</Text>
                      </View>
                      <TextInput
                        style={[
                          styles.scoreInput,
                          mark.absent && styles.disabledInput,
                        ]}
                        placeholder="Score"
                        value={mark.score}
                        onChangeText={(score) =>
                          updateScore(mark.student_id, score)
                        }
                        keyboardType="decimal-pad"
                        editable={!mark.absent}
                      />
                      <TouchableOpacity
                        style={styles.absentButton}
                        onPress={() => toggleAbsence(mark.student_id)}
                      >
                        <Text style={styles.absentText}>
                          {mark.absent ? "Absent" : "Mark absent"}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                  <TouchableOpacity
                    style={styles.primaryButton}
                    onPress={saveMarks}
                    disabled={isSaving}
                  >
                    <Text style={styles.primaryButtonText}>
                      {isSaving ? "Saving..." : "Save marks and absences"}
                    </Text>
                  </TouchableOpacity>
                </>
              ) : (
                <Text style={styles.cardMeta}>
                  No active learners are enrolled in this paper&apos;s class.
                </Text>
              )}
            </>
          ) : (
            <Text style={styles.cardMeta}>
              No assigned papers are available.
            </Text>
          )}
        </>
      ) : null}

      {activeSection === "Apply/view grades" ? (
        <>
          <Text style={styles.sectionTitle}>Grades by assigned paper</Text>
          {papers.length ? (
            papers.map((paper) => (
              <View key={paper.paper_id} style={styles.card}>
                <Text style={styles.cardTitle}>
                  {paper.subject_name} · {paper.class_name}
                </Text>
                <Text style={styles.cardMeta}>{paper.exam_name}</Text>
                {paper.students.map((student) => (
                  <View key={student.student_id} style={styles.resultRow}>
                    <View style={styles.learnerInfo}>
                      <Text style={styles.listTitle}>{student.learner}</Text>
                      <Text style={styles.cardMeta}>
                        {student.is_absent
                          ? "Absent"
                          : student.score === null
                            ? "No mark"
                            : `${student.score} / ${paper.max_marks}`}
                      </Text>
                    </View>
                    <Text style={styles.grade}>
                      {gradeForScale(
                        student.score,
                        student.is_absent,
                        paper.grading_scale,
                      )}
                    </Text>
                  </View>
                ))}
                <Text style={styles.cardMeta}>
                  Grades use the class&apos;s configured database grading scale
                  when marks are saved.
                </Text>
                <TouchableOpacity
                  style={styles.smallButton}
                  onPress={() => setActiveSection("Enter marks")}
                >
                  <Text style={styles.smallButtonText}>
                    Apply grades through mark entry
                  </Text>
                </TouchableOpacity>
              </View>
            ))
          ) : (
            <Text style={styles.cardMeta}>
              No assigned papers have grade records.
            </Text>
          )}
        </>
      ) : null}

      {activeSection === "Enter subject comments" ? (
        <>
          <Text style={styles.sectionTitle}>Select paper</Text>
          <View style={styles.chipRow}>
            {papers.map((paper) => (
              <TouchableOpacity
                key={paper.paper_id}
                style={[
                  styles.chip,
                  selectedPaper?.paper_id === paper.paper_id &&
                    styles.selectedChip,
                ]}
                onPress={() => setSelectedPaperId(paper.paper_id)}
              >
                <Text style={styles.chipText}>
                  {paper.subject_name} · {paper.class_name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.sectionTitle}>Select learner</Text>
          <View style={styles.chipRow}>
            {selectedPaper?.students.map((student) => (
              <TouchableOpacity
                key={student.student_id}
                style={[
                  styles.chip,
                  commentTargetId === student.student_id && styles.selectedChip,
                ]}
                onPress={() => setCommentStudentId(student.student_id)}
              >
                <Text style={styles.chipText}>{student.learner}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <TextInput
            style={styles.commentInput}
            placeholder="Subject comment (up to 150 characters)"
            value={comment}
            onChangeText={setComment}
            maxLength={150}
            multiline
          />
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={saveComment}
            disabled={isSaving}
          >
            <Text style={styles.primaryButtonText}>
              {isSaving ? "Saving..." : "Save subject comment"}
            </Text>
          </TouchableOpacity>
        </>
      ) : null}

      {activeSection === "View subject results" ? (
        <>
          <Text style={styles.sectionTitle}>Saved subject results</Text>
          {workspace?.subject_results.length ? (
            workspace.subject_results.map((result) => (
              <View key={result.result_id} style={styles.card}>
                <Text style={styles.cardTitle}>{result.learner}</Text>
                <Text style={styles.cardMeta}>{result.admission_no}</Text>
                <Text style={styles.cardMeta}>
                  {result.subject_name} · {result.exam_name}
                </Text>
                <View style={styles.resultRow}>
                  <Text style={styles.cardMeta}>
                    {result.total_score ?? "No score recorded"}
                    {result.subject_position
                      ? ` · Position ${result.subject_position}`
                      : ""}
                  </Text>
                  <Text style={styles.grade}>{result.grade_symbol ?? "-"}</Text>
                </View>
                {result.teacher_comment ? (
                  <Text style={styles.cardMeta}>{result.teacher_comment}</Text>
                ) : null}
              </View>
            ))
          ) : (
            <Text style={styles.cardMeta}>
              No subject results have been saved for your assigned papers.
            </Text>
          )}
        </>
      ) : null}

      {activeSection === "Report malpractice" ? (
        <>
          <Text style={styles.sectionTitle}>Assigned paper</Text>
          <View style={styles.chipRow}>
            {papers.map((paper) => (
              <TouchableOpacity
                key={paper.paper_id}
                style={[
                  styles.chip,
                  malpracticePaper?.paper_id === paper.paper_id &&
                    styles.selectedChip,
                ]}
                onPress={() => {
                  setMalpracticePaperId(paper.paper_id);
                  setMalpracticeStudentId(null);
                }}
              >
                <Text style={styles.chipText}>
                  {paper.subject_name} · {paper.class_name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.sectionTitle}>Learner</Text>
          <View style={styles.chipRow}>
            {malpracticePaper?.students.map((student) => (
              <TouchableOpacity
                key={student.student_id}
                style={[
                  styles.chip,
                  malpracticeStudentId === student.student_id &&
                    styles.selectedChip,
                ]}
                onPress={() => setMalpracticeStudentId(student.student_id)}
              >
                <Text style={styles.chipText}>{student.learner}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <TextInput
            style={styles.commentInput}
            placeholder="Offence details"
            value={offence}
            onChangeText={setOffence}
            maxLength={200}
            multiline
          />
          <TextInput
            style={styles.commentInput}
            placeholder="Penalty or follow-up (optional)"
            value={penalty}
            onChangeText={setPenalty}
            maxLength={150}
          />
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={submitMalpractice}
            disabled={isSaving}
          >
            <Text style={styles.primaryButtonText}>
              {isSaving ? "Submitting..." : "Report malpractice"}
            </Text>
          </TouchableOpacity>
        </>
      ) : null}

      {token && !isLoading && error ? (
        <TouchableOpacity style={styles.smallButton} onPress={refreshWorkspace}>
          <Text style={styles.smallButtonText}>Retry database connection</Text>
        </TouchableOpacity>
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
  },
  title: { fontSize: 30, fontWeight: "800", marginBottom: 8 },
  subtitle: { fontSize: 15, lineHeight: 22, marginBottom: 20 },
  message: {
    borderWidth: 1,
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
  },
  actionButton: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 15,
    marginBottom: 10,
  },
  actionText: { fontSize: 15, fontWeight: "800" },
  card: { borderWidth: 1, borderRadius: 8, padding: 15, marginBottom: 10 },
  cardTitle: { fontSize: 16, fontWeight: "800", marginBottom: 5 },
  cardMeta: { fontSize: 13, lineHeight: 19 },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 13,
  },
  status: { fontSize: 12, fontWeight: "800" },
  smallButton: {
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 9,
    paddingHorizontal: 13,
  },
  smallButtonText: { fontSize: 13, fontWeight: "800" },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 9,
    paddingHorizontal: 10,
  },
  selectedChip: { borderWidth: 2 },
  chipText: { fontSize: 12, fontWeight: "700" },
  selectedPaper: { fontSize: 15, fontWeight: "800", marginTop: 16 },
  markCard: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 9,
  },
  learnerInfo: { flex: 1 },
  scoreInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    width: 70,
    textAlign: "center",
    marginRight: 8,
  },
  disabledInput: { opacity: 0.5 },
  absentButton: {
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  absentText: { fontSize: 11, fontWeight: "800" },
  primaryButton: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 14,
    marginTop: 16,
    marginBottom: 20,
  },
  primaryButtonText: { fontSize: 15, fontWeight: "800", textAlign: "center" },
  resultRow: {
    borderTopWidth: 1,
    paddingVertical: 11,
    flexDirection: "row",
    alignItems: "center",
  },
  listTitle: { fontSize: 14, fontWeight: "800", marginBottom: 4 },
  grade: { fontSize: 20, fontWeight: "800", minWidth: 25, textAlign: "center" },
  commentInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 14,
    minHeight: 90,
    textAlignVertical: "top",
    fontSize: 14,
  },
  backButton: { borderWidth: 1, borderRadius: 8, padding: 15, marginTop: 22 },
  backText: { fontSize: 14, fontWeight: "800", textAlign: "center" },
});
