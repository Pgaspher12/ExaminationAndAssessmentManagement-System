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

type Learner = {
  id: number;
  admissionNo: string;
  name: string;
  status: "Active" | "Transferred";
  average: number;
  position: number;
};

const initialLearners: Learner[] = [
  {
    id: 1,
    admissionNo: "STU001",
    name: "Student Name",
    status: "Active",
    average: 78.4,
    position: 8,
  },
  {
    id: 2,
    admissionNo: "STU002",
    name: "Amina Namusoke",
    status: "Active",
    average: 86.2,
    position: 2,
  },
  {
    id: 3,
    admissionNo: "STU003",
    name: "Brian Okello",
    status: "Active",
    average: 69.8,
    position: 19,
  },
  {
    id: 4,
    admissionNo: "STU004",
    name: "Grace Atim",
    status: "Active",
    average: 74.1,
    position: 12,
  },
];

const initialComments: Record<number, string> = {
  1: "A consistent learner who should keep working on revision habits.",
};

export default function ClassTeacherWorkspace() {
  const { section } = useLocalSearchParams<{ section?: string }>();
  const workspaceSection = Array.isArray(section) ? section[0] : section;
  const [learners, setLearners] = useState(initialLearners);
  const [comments, setComments] = useState(initialComments);
  const [selectedLearnerId, setSelectedLearnerId] = useState(1);
  const [admissionNo, setAdmissionNo] = useState("");
  const [learnerName, setLearnerName] = useState("");
  const [comment, setComment] = useState(initialComments[1]);
  const [resultFilter, setResultFilter] = useState<"All" | "Needs support">(
    "All",
  );
  const [message, setMessage] = useState("");

  const addLearner = () => {
    if (!admissionNo.trim() || !learnerName.trim()) {
      setMessage("Enter both an admission number and learner name.");
      return;
    }
    if (
      learners.some(
        (learner) =>
          learner.admissionNo.toLowerCase() ===
          admissionNo.trim().toLowerCase(),
      )
    ) {
      setMessage("That admission number is already in this class.");
      return;
    }

    setLearners((current) => [
      ...current,
      {
        id: Date.now(),
        admissionNo: admissionNo.trim(),
        name: learnerName.trim(),
        status: "Active",
        average: 0,
        position: current.length + 1,
      },
    ]);
    setAdmissionNo("");
    setLearnerName("");
    setMessage("Learner added to the class roster locally.");
  };

  const selectLearnerForComment = (learner: Learner) => {
    setSelectedLearnerId(learner.id);
    setComment(comments[learner.id] ?? "");
  };

  const saveComment = () => {
    if (!comment.trim()) {
      setMessage("Enter a class teacher comment before saving.");
      return;
    }
    setComments((current) => ({
      ...current,
      [selectedLearnerId]: comment.trim(),
    }));
    setMessage("Class teacher comment saved locally.");
  };

  const visibleResults = learners.filter(
    (learner) => resultFilter === "All" || learner.average < 70,
  );
  const selectedLearner =
    learners.find((learner) => learner.id === selectedLearnerId) ?? learners[0];

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.eyebrow}>CLASS TEACHER WORKSPACE</Text>
      <Text style={styles.title}>{workspaceSection ?? "Class Teacher"}</Text>
      <Text style={styles.subtitle}>
        Manage Senior 4 - East for {currentTerm.academicYear} ·{" "}
        {currentTerm.name}.
      </Text>

      {message ? <Text style={styles.message}>{message}</Text> : null}

      {!workspaceSection ? (
        <View>
          <Text style={styles.sectionTitle}>Choose a workflow</Text>
          {["My class", "Class results", "Report comments"].map((action) => (
            <TouchableOpacity
              key={action}
              style={styles.actionButton}
              onPress={() =>
                router.replace({
                  pathname: "/class-teacher-workspace",
                  params: { section: action },
                })
              }
            >
              <Text style={styles.actionText}>{action}</Text>
            </TouchableOpacity>
          ))}
        </View>
      ) : null}

      {workspaceSection === "My class" ? (
        <>
          <Text style={styles.sectionTitle}>Add learner to class</Text>
          <TextInput
            style={styles.input}
            placeholder="Admission number"
            value={admissionNo}
            onChangeText={setAdmissionNo}
            autoCapitalize="characters"
          />
          <TextInput
            style={styles.input}
            placeholder="Learner full name"
            value={learnerName}
            onChangeText={setLearnerName}
          />
          <TouchableOpacity style={styles.primaryButton} onPress={addLearner}>
            <Text style={styles.primaryButtonText}>Add learner</Text>
          </TouchableOpacity>

          <Text style={styles.sectionTitle}>
            Class roster · {learners.length} learners
          </Text>
          {learners.map((learner) => (
            <View key={learner.id} style={styles.card}>
              <View style={styles.learnerInfo}>
                <Text style={styles.cardTitle}>{learner.name}</Text>
                <Text style={styles.cardMeta}>
                  {learner.admissionNo} · {learner.status}
                </Text>
              </View>
              <Text style={styles.status}>
                {learner.average ? `${learner.average}%` : "New"}
              </Text>
            </View>
          ))}
        </>
      ) : null}

      {workspaceSection === "Class results" ? (
        <>
          <Text style={styles.sectionTitle}>Class performance</Text>
          <View style={styles.filterRow}>
            {(["All", "Needs support"] as const).map((filter) => (
              <TouchableOpacity
                key={filter}
                style={[
                  styles.filter,
                  resultFilter === filter && styles.selectedFilter,
                ]}
                onPress={() => setResultFilter(filter)}
              >
                <Text style={styles.filterText}>{filter}</Text>
              </TouchableOpacity>
            ))}
          </View>
          {visibleResults.map((learner) => (
            <View key={learner.id} style={styles.card}>
              <View style={styles.learnerInfo}>
                <Text style={styles.cardTitle}>{learner.name}</Text>
                <Text style={styles.cardMeta}>
                  Position {learner.position} of {learners.length}
                </Text>
              </View>
              <Text style={styles.resultScore}>{learner.average}%</Text>
            </View>
          ))}
        </>
      ) : null}

      {workspaceSection === "Report comments" ? (
        <>
          <Text style={styles.sectionTitle}>Select learner</Text>
          <View style={styles.filterRow}>
            {learners.map((learner) => (
              <TouchableOpacity
                key={learner.id}
                style={[
                  styles.filter,
                  selectedLearnerId === learner.id && styles.selectedFilter,
                ]}
                onPress={() => selectLearnerForComment(learner)}
              >
                <Text style={styles.filterText}>{learner.name}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.selectedLearner}>
            {selectedLearner.name} · {selectedLearner.admissionNo}
          </Text>
          <TextInput
            style={styles.commentInput}
            placeholder="Class teacher comment"
            value={comment}
            onChangeText={setComment}
            multiline
          />
          <TouchableOpacity style={styles.primaryButton} onPress={saveComment}>
            <Text style={styles.primaryButtonText}>Save report comment</Text>
          </TouchableOpacity>
          <Text style={styles.sectionTitle}>Saved comment</Text>
          <View style={styles.card}>
            <Text style={styles.cardMeta}>
              {comments[selectedLearnerId] ?? "No comment saved yet."}
            </Text>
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
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 14,
    fontSize: 14,
    marginBottom: 10,
  },
  primaryButton: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 14,
    marginTop: 6,
    marginBottom: 20,
  },
  primaryButtonText: { fontSize: 15, fontWeight: "800", textAlign: "center" },
  card: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 15,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  learnerInfo: { flex: 1 },
  cardTitle: { fontSize: 15, fontWeight: "800", marginBottom: 5 },
  cardMeta: { fontSize: 13, lineHeight: 19 },
  status: { fontSize: 12, fontWeight: "800" },
  filterRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 18,
  },
  filter: {
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 9,
    paddingHorizontal: 10,
  },
  selectedFilter: { borderWidth: 2 },
  filterText: { fontSize: 12, fontWeight: "700" },
  resultScore: { fontSize: 18, fontWeight: "800" },
  selectedLearner: { fontSize: 15, fontWeight: "800", marginBottom: 12 },
  commentInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 14,
    minHeight: 100,
    textAlignVertical: "top",
    fontSize: 14,
  },
  backButton: { borderWidth: 1, borderRadius: 8, padding: 15, marginTop: 22 },
  backText: { fontSize: 14, fontWeight: "800", textAlign: "center" },
});
