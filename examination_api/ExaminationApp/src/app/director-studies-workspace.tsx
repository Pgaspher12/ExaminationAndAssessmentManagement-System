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
import { currentTerm, staffRoles } from "../data/eams";

type ExamStatus = "Planned" | "Ongoing" | "Marking" | "Published";
type ExamType = "Continuous Assessment" | "Mid Term" | "End of Term" | "Mock";

type Exam = {
  id: number;
  name: string;
  type: ExamType;
  dates: string;
  status: ExamStatus;
  papers: number;
};

type TimetableEntry = {
  id: number;
  subject: string;
  className: string;
  date: string;
  time: string;
  venue: string;
  invigilator: string;
};

type ExamPaper = {
  id: number;
  exam: string;
  subject: string;
  className: string;
  maxMarks: number;
  marking: "Not started" | "In progress" | "Complete";
};

type MalpracticeCase = {
  id: number;
  learner: string;
  paper: string;
  details: string;
  status: "Open" | "Resolved";
};

const statusOrder: ExamStatus[] = [
  "Planned",
  "Ongoing",
  "Marking",
  "Published",
];

const initialExams: Exam[] = [
  {
    id: 1,
    name: "End of Term Examination",
    type: "End of Term",
    dates: "12 - 22 Oct 2026",
    status: "Planned",
    papers: 24,
  },
  {
    id: 2,
    name: "Mid Term Assessment",
    type: "Mid Term",
    dates: "18 - 22 Aug 2026",
    status: "Marking",
    papers: 18,
  },
];

const initialTimetable: TimetableEntry[] = [
  {
    id: 1,
    subject: "Computer Science",
    className: "Senior 4 - East",
    date: "12 Oct 2026",
    time: "09:00 - 11:00",
    venue: "Room 4",
    invigilator: "Unassigned",
  },
  {
    id: 2,
    subject: "Mathematics",
    className: "Senior 4 - East",
    date: "14 Oct 2026",
    time: "09:00 - 11:00",
    venue: "Main Hall",
    invigilator: "Unassigned",
  },
  {
    id: 3,
    subject: "English",
    className: "Senior 3 - West",
    date: "15 Oct 2026",
    time: "14:00 - 16:00",
    venue: "Room 2",
    invigilator: "Unassigned",
  },
];

const initialPapers: ExamPaper[] = [
  {
    id: 1,
    exam: "End of Term Examination",
    subject: "Computer Science",
    className: "Senior 4 - East",
    maxMarks: 100,
    marking: "In progress",
  },
  {
    id: 2,
    exam: "End of Term Examination",
    subject: "Mathematics",
    className: "Senior 4 - East",
    maxMarks: 100,
    marking: "Not started",
  },
  {
    id: 3,
    exam: "Mid Term Assessment",
    subject: "English",
    className: "Senior 3 - West",
    maxMarks: 100,
    marking: "Complete",
  },
];

const initialMalpracticeCases: MalpracticeCase[] = [
  {
    id: 1,
    learner: "STU014",
    paper: "Mathematics · Senior 4 - East",
    details: "Unauthorized notes reported by an invigilator.",
    status: "Open",
  },
];

const directorWorkflowSections =
  staffRoles
    .find((profile) => profile.role === "Director of Studies")
    ?.actions.map((action) => action.label) ?? [];

export default function DirectorStudiesWorkspace() {
  const { section } = useLocalSearchParams<{ section?: string }>();
  const workspaceSection = Array.isArray(section) ? section[0] : section;
  const [activeSection, setActiveSection] = useState(workspaceSection ?? "");
  const [showWorkflowMenu, setShowWorkflowMenu] = useState(!workspaceSection);
  const [exams, setExams] = useState(initialExams);
  const [timetable, setTimetable] = useState(initialTimetable);
  const [papers, setPapers] = useState(initialPapers);
  const [malpracticeCases, setMalpracticeCases] = useState(
    initialMalpracticeCases,
  );
  const [examName, setExamName] = useState("");
  const [selectedType, setSelectedType] = useState<ExamType>("End of Term");
  const [subject, setSubject] = useState("");
  const [className, setClassName] = useState("");
  const [examDate, setExamDate] = useState("");
  const [examTime, setExamTime] = useState("");
  const [venue, setVenue] = useState("");
  const [paperExam, setPaperExam] = useState("");
  const [paperSubject, setPaperSubject] = useState("");
  const [paperClass, setPaperClass] = useState("");
  const [maxMarks, setMaxMarks] = useState("100");
  const [assignmentExam, setAssignmentExam] = useState("");
  const [assignmentSubject, setAssignmentSubject] = useState("");
  const [assignmentPaper, setAssignmentPaper] = useState("");
  const [assignmentClass, setAssignmentClass] = useState("");
  const [assignmentInvigilator, setAssignmentInvigilator] = useState("");
  const [caseLearner, setCaseLearner] = useState("");
  const [casePaper, setCasePaper] = useState("");
  const [caseDetails, setCaseDetails] = useState("");
  const [message, setMessage] = useState("");

  const addExam = () => {
    if (!examName.trim()) {
      setMessage("Enter an examination name before creating it.");
      return;
    }

    setExams((current) => [
      ...current,
      {
        id: Date.now(),
        name: examName.trim(),
        type: selectedType,
        dates: "Dates to be scheduled",
        status: "Planned",
        papers: 0,
      },
    ]);
    setExamName("");
    setMessage("Examination created in Planned status.");
  };

  const advanceExam = (id: number) => {
    setExams((current) =>
      current.map((exam) => {
        if (exam.id !== id) return exam;
        const currentIndex = statusOrder.indexOf(exam.status);
        const nextStatus =
          statusOrder[Math.min(currentIndex + 1, statusOrder.length - 2)];
        return { ...exam, status: nextStatus };
      }),
    );
    setMessage("Examination status advanced locally.");
  };

  const addPaper = () => {
    const parsedMaxMarks = Number(maxMarks);
    if (
      !paperExam.trim() ||
      !paperSubject.trim() ||
      !paperClass.trim() ||
      !Number.isFinite(parsedMaxMarks) ||
      parsedMaxMarks <= 0
    ) {
      setMessage("Enter an exam, subject, class, and valid maximum mark.");
      return;
    }
    if (!exams.some((exam) => exam.name === paperExam.trim())) {
      setMessage("Create the examination before adding a paper to it.");
      return;
    }
    setPapers((current) => [
      ...current,
      {
        id: Date.now(),
        exam: paperExam.trim(),
        subject: paperSubject.trim(),
        className: paperClass.trim(),
        maxMarks: parsedMaxMarks,
        marking: "Not started",
      },
    ]);
    setExams((current) =>
      current.map((exam) =>
        exam.name === paperExam.trim()
          ? { ...exam, papers: exam.papers + 1 }
          : exam,
      ),
    );
    setPaperExam("");
    setPaperSubject("");
    setPaperClass("");
    setMaxMarks("100");
    setMessage("Exam paper created and added to the register.");
  };

  const assignSubject = () => {
    if (!assignmentExam.trim() || !assignmentSubject.trim()) {
      setMessage("Enter both an examination and a subject to assign.");
      return;
    }
    if (
      !exams.some(
        (exam) =>
          exam.name.toLowerCase() === assignmentExam.trim().toLowerCase(),
      )
    ) {
      setMessage("Select an examination that exists in the register.");
      return;
    }
    setPapers((current) => [
      ...current,
      {
        id: Date.now(),
        exam: assignmentExam.trim(),
        subject: assignmentSubject.trim(),
        className: "Not assigned",
        maxMarks: 100,
        marking: "Not started",
      },
    ]);
    setExams((current) =>
      current.map((exam) =>
        exam.name === assignmentExam.trim()
          ? { ...exam, papers: exam.papers + 1 }
          : exam,
      ),
    );
    setAssignmentExam("");
    setAssignmentSubject("");
    setMessage("Subject assigned to the examination.");
  };

  const assignClass = () => {
    if (
      !assignmentExam.trim() ||
      !assignmentPaper.trim() ||
      !assignmentClass.trim()
    ) {
      setMessage("Enter the examination, paper subject, and class.");
      return;
    }
    const matchingPapers = papers.filter(
      (paper) =>
        paper.exam.toLowerCase() === assignmentExam.trim().toLowerCase() &&
        paper.subject.toLowerCase() === assignmentPaper.trim().toLowerCase(),
    );
    if (matchingPapers.length === 0) {
      setMessage(
        "No matching paper found. Create or assign its subject first.",
      );
      return;
    }
    setPapers((current) =>
      current.map((paper) =>
        paper.exam.toLowerCase() === assignmentExam.trim().toLowerCase() &&
        paper.subject.toLowerCase() === assignmentPaper.trim().toLowerCase()
          ? { ...paper, className: assignmentClass.trim() }
          : paper,
      ),
    );
    setAssignmentExam("");
    setAssignmentPaper("");
    setAssignmentClass("");
    setMessage("Class assigned to the examination paper.");
  };

  const assignInvigilator = () => {
    if (
      !assignmentPaper.trim() ||
      !assignmentClass.trim() ||
      !assignmentInvigilator.trim()
    ) {
      setMessage("Enter the scheduled paper, class, and invigilator name.");
      return;
    }
    const matchingEntries = timetable.filter(
      (entry) =>
        entry.subject.toLowerCase() === assignmentPaper.trim().toLowerCase() &&
        entry.className.toLowerCase() === assignmentClass.trim().toLowerCase(),
    );
    if (matchingEntries.length === 0) {
      setMessage("No scheduled paper matches that subject.");
      return;
    }
    setTimetable((current) =>
      current.map((entry) =>
        entry.subject.toLowerCase() === assignmentPaper.trim().toLowerCase() &&
        entry.className.toLowerCase() === assignmentClass.trim().toLowerCase()
          ? { ...entry, invigilator: assignmentInvigilator.trim() }
          : entry,
      ),
    );
    setAssignmentPaper("");
    setAssignmentClass("");
    setAssignmentInvigilator("");
    setMessage("Invigilator assigned to the scheduled paper.");
  };

  const addMalpracticeCase = () => {
    if (!caseLearner.trim() || !casePaper.trim() || !caseDetails.trim()) {
      setMessage("Enter the learner, paper, and case details.");
      return;
    }
    setMalpracticeCases((current) => [
      ...current,
      {
        id: Date.now(),
        learner: caseLearner.trim(),
        paper: casePaper.trim(),
        details: caseDetails.trim(),
        status: "Open",
      },
    ]);
    setCaseLearner("");
    setCasePaper("");
    setCaseDetails("");
    setMessage("Malpractice case recorded.");
  };

  const publishResults = (id: number) => {
    const exam = exams.find((item) => item.id === id);
    const examPapers = papers.filter((paper) => paper.exam === exam?.name);
    if (
      !exam ||
      examPapers.length === 0 ||
      examPapers.some((paper) => paper.marking !== "Complete")
    ) {
      setMessage("Complete marking for every paper before publishing results.");
      return;
    }
    setExams((current) =>
      current.map((exam) =>
        exam.id === id && exam.status === "Marking"
          ? { ...exam, status: "Published" }
          : exam,
      ),
    );
    setMessage("Results published locally for the selected examination.");
  };

  const updateMarkingStatus = (id: number) => {
    setPapers((current) =>
      current.map((paper) => {
        if (paper.id !== id) return paper;
        const nextStatus =
          paper.marking === "Not started"
            ? "In progress"
            : paper.marking === "In progress"
              ? "Complete"
              : "Complete";
        return { ...paper, marking: nextStatus };
      }),
    );
    setMessage("Paper marking progress updated locally.");
  };

  const resolveMalpracticeCase = (id: number) => {
    setMalpracticeCases((current) =>
      current.map((caseRecord) =>
        caseRecord.id === id
          ? { ...caseRecord, status: "Resolved" }
          : caseRecord,
      ),
    );
    setMessage("Malpractice case marked as resolved.");
  };

  const addTimetableEntry = () => {
    if (
      !subject.trim() ||
      !className.trim() ||
      !examDate.trim() ||
      !examTime.trim() ||
      !venue.trim()
    ) {
      setMessage(
        "Complete subject, class, date, time, and venue before scheduling.",
      );
      return;
    }

    setTimetable((current) => [
      ...current,
      {
        id: Date.now(),
        subject: subject.trim(),
        className: className.trim(),
        date: examDate.trim(),
        time: examTime.trim(),
        venue: venue.trim(),
        invigilator: "Unassigned",
      },
    ]);
    setSubject("");
    setClassName("");
    setExamDate("");
    setExamTime("");
    setVenue("");
    setMessage("Paper added to the timetable locally.");
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.eyebrow}>DIRECTOR OF STUDIES WORKSPACE</Text>
      <Text style={styles.title}>{activeSection || "Director of Studies"}</Text>
      <Text style={styles.subtitle}>
        Coordinate examinations and academic results for{" "}
        {currentTerm.academicYear} · {currentTerm.name}.
      </Text>

      {message ? <Text style={styles.message}>{message}</Text> : null}

      <TouchableOpacity
        style={styles.actionButton}
        onPress={() => setShowWorkflowMenu((isShown) => !isShown)}
      >
        <Text style={styles.actionText}>
          {showWorkflowMenu ? "Hide workflows" : "Switch workflow"}
        </Text>
      </TouchableOpacity>

      {showWorkflowMenu ? (
        <View>
          <Text style={styles.sectionTitle}>Choose a workflow</Text>
          {directorWorkflowSections.map((action) => (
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

      {activeSection === "Manage examinations" ? (
        <>
          <Text style={styles.sectionTitle}>Create examination</Text>
          <TextInput
            style={styles.input}
            placeholder="Examination name"
            value={examName}
            onChangeText={setExamName}
          />
          <Text style={styles.fieldLabel}>Examination type</Text>
          <View style={styles.chipRow}>
            {(
              [
                "Continuous Assessment",
                "Mid Term",
                "End of Term",
                "Mock",
              ] as ExamType[]
            ).map((type) => (
              <TouchableOpacity
                key={type}
                style={[
                  styles.chip,
                  selectedType === type && styles.selectedChip,
                ]}
                onPress={() => setSelectedType(type)}
              >
                <Text style={styles.chipText}>{type}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <TouchableOpacity style={styles.primaryButton} onPress={addExam}>
            <Text style={styles.primaryButtonText}>Create examination</Text>
          </TouchableOpacity>

          <Text style={styles.sectionTitle}>Examination register</Text>
          {exams.map((exam) => (
            <View key={exam.id} style={styles.card}>
              <Text style={styles.cardTitle}>{exam.name}</Text>
              <Text style={styles.cardMeta}>
                {exam.type} · {exam.dates}
              </Text>
              <Text style={styles.cardMeta}>{exam.papers} papers</Text>
              <View style={styles.cardFooter}>
                <Text style={styles.status}>{exam.status}</Text>
                {statusOrder.indexOf(exam.status) < 2 ? (
                  <TouchableOpacity
                    style={styles.smallButton}
                    onPress={() => advanceExam(exam.id)}
                  >
                    <Text style={styles.smallButtonText}>Advance status</Text>
                  </TouchableOpacity>
                ) : exam.status === "Marking" ? (
                  <Text style={styles.published}>
                    {papers.some(
                      (paper) =>
                        paper.exam === exam.name &&
                        paper.marking !== "Complete",
                    )
                      ? "Marking in progress"
                      : "Ready to publish"}
                  </Text>
                ) : null}
              </View>
            </View>
          ))}
        </>
      ) : null}

      {activeSection === "Create exam papers" ? (
        <>
          <Text style={styles.sectionTitle}>Create an examination paper</Text>
          <TextInput
            style={styles.input}
            placeholder="Examination name"
            value={paperExam}
            onChangeText={setPaperExam}
          />
          <TextInput
            style={styles.input}
            placeholder="Subject"
            value={paperSubject}
            onChangeText={setPaperSubject}
          />
          <TextInput
            style={styles.input}
            placeholder="Class or stream"
            value={paperClass}
            onChangeText={setPaperClass}
          />
          <TextInput
            style={styles.input}
            placeholder="Maximum marks"
            keyboardType="numeric"
            value={maxMarks}
            onChangeText={setMaxMarks}
          />
          <TouchableOpacity style={styles.primaryButton} onPress={addPaper}>
            <Text style={styles.primaryButtonText}>Create paper</Text>
          </TouchableOpacity>
          <Text style={styles.sectionTitle}>Exam papers</Text>
          {papers.map((paper) => (
            <View key={paper.id} style={styles.card}>
              <Text style={styles.cardTitle}>{paper.subject}</Text>
              <Text style={styles.cardMeta}>{paper.exam}</Text>
              <Text style={styles.cardMeta}>
                {paper.className} · Maximum {paper.maxMarks} marks
              </Text>
            </View>
          ))}
        </>
      ) : null}

      {activeSection === "Assign subjects to exams" ? (
        <>
          <Text style={styles.sectionTitle}>Assign a subject to an exam</Text>
          <TextInput
            style={styles.input}
            placeholder="Examination name"
            value={assignmentExam}
            onChangeText={setAssignmentExam}
          />
          <TextInput
            style={styles.input}
            placeholder="Subject"
            value={assignmentSubject}
            onChangeText={setAssignmentSubject}
          />
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={assignSubject}
          >
            <Text style={styles.primaryButtonText}>Assign subject</Text>
          </TouchableOpacity>
          {papers.map((paper) => (
            <View key={paper.id} style={styles.card}>
              <Text style={styles.cardTitle}>{paper.subject}</Text>
              <Text style={styles.cardMeta}>{paper.exam}</Text>
            </View>
          ))}
        </>
      ) : null}

      {activeSection === "Assign classes to exam papers" ? (
        <>
          <Text style={styles.sectionTitle}>Assign a class to a paper</Text>
          <TextInput
            style={styles.input}
            placeholder="Examination name"
            value={assignmentExam}
            onChangeText={setAssignmentExam}
          />
          <TextInput
            style={styles.input}
            placeholder="Paper subject"
            value={assignmentPaper}
            onChangeText={setAssignmentPaper}
          />
          <TextInput
            style={styles.input}
            placeholder="Class or stream"
            value={assignmentClass}
            onChangeText={setAssignmentClass}
          />
          <TouchableOpacity style={styles.primaryButton} onPress={assignClass}>
            <Text style={styles.primaryButtonText}>Assign class</Text>
          </TouchableOpacity>
          {papers.map((paper) => (
            <View key={paper.id} style={styles.card}>
              <Text style={styles.cardTitle}>{paper.subject}</Text>
              <Text style={styles.cardMeta}>
                {paper.exam} · {paper.className}
              </Text>
            </View>
          ))}
        </>
      ) : null}

      {activeSection === "Prepare examination timetable" ? (
        <>
          <Text style={styles.sectionTitle}>Schedule a paper</Text>
          <TextInput
            style={styles.input}
            placeholder="Subject"
            value={subject}
            onChangeText={setSubject}
          />
          <TextInput
            style={styles.input}
            placeholder="Class or stream"
            value={className}
            onChangeText={setClassName}
          />
          <TextInput
            style={styles.input}
            placeholder="Exam date, e.g. 20 Oct 2026"
            value={examDate}
            onChangeText={setExamDate}
          />
          <TextInput
            style={styles.input}
            placeholder="Time, e.g. 09:00 - 11:00"
            value={examTime}
            onChangeText={setExamTime}
          />
          <TextInput
            style={styles.input}
            placeholder="Venue"
            value={venue}
            onChangeText={setVenue}
          />
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={addTimetableEntry}
          >
            <Text style={styles.primaryButtonText}>Add to timetable</Text>
          </TouchableOpacity>

          <Text style={styles.sectionTitle}>Scheduled papers</Text>
          {timetable.map((entry) => (
            <View key={entry.id} style={styles.card}>
              <Text style={styles.cardTitle}>{entry.subject}</Text>
              <Text style={styles.cardMeta}>
                {entry.className} · {entry.date}
              </Text>
              <Text style={styles.cardMeta}>
                {entry.time} · {entry.venue}
              </Text>
              <Text style={styles.cardMeta}>
                Invigilator: {entry.invigilator}
              </Text>
            </View>
          ))}
        </>
      ) : null}

      {activeSection === "Assign invigilators" ? (
        <>
          <Text style={styles.sectionTitle}>Assign an invigilator</Text>
          <TextInput
            style={styles.input}
            placeholder="Scheduled paper subject"
            value={assignmentPaper}
            onChangeText={setAssignmentPaper}
          />
          <TextInput
            style={styles.input}
            placeholder="Class or stream"
            value={assignmentClass}
            onChangeText={setAssignmentClass}
          />
          <TextInput
            style={styles.input}
            placeholder="Invigilator name"
            value={assignmentInvigilator}
            onChangeText={setAssignmentInvigilator}
          />
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={assignInvigilator}
          >
            <Text style={styles.primaryButtonText}>Assign invigilator</Text>
          </TouchableOpacity>
          {timetable.map((entry) => (
            <View key={entry.id} style={styles.card}>
              <Text style={styles.cardTitle}>{entry.subject}</Text>
              <Text style={styles.cardMeta}>
                {entry.className} · {entry.date} · {entry.time}
              </Text>
              <Text style={styles.cardMeta}>
                Invigilator: {entry.invigilator}
              </Text>
            </View>
          ))}
        </>
      ) : null}

      {activeSection === "Monitor examination status" ? (
        <>
          <Text style={styles.sectionTitle}>Examination status</Text>
          {exams.map((exam) => (
            <View key={exam.id} style={styles.card}>
              <Text style={styles.cardTitle}>{exam.name}</Text>
              <Text style={styles.cardMeta}>
                {exam.papers} papers · {exam.dates}
              </Text>
              <View style={styles.pipeline}>
                {statusOrder.map((status) => (
                  <View
                    key={status}
                    style={[
                      styles.pipelineStep,
                      statusOrder.indexOf(status) <=
                        statusOrder.indexOf(exam.status) &&
                        styles.completedStep,
                    ]}
                  >
                    <Text style={styles.pipelineText}>{status}</Text>
                  </View>
                ))}
              </View>
              {exam.status !== "Published" && exam.status !== "Marking" ? (
                <TouchableOpacity
                  style={styles.smallButton}
                  onPress={() => advanceExam(exam.id)}
                >
                  <Text style={styles.smallButtonText}>Move to next stage</Text>
                </TouchableOpacity>
              ) : exam.status === "Marking" ? (
                <Text style={styles.published}>
                  {papers.some(
                    (paper) =>
                      paper.exam === exam.name && paper.marking !== "Complete",
                  )
                    ? "Complete marking before publication"
                    : "Ready to publish"}
                </Text>
              ) : (
                <Text style={styles.published}>Results published</Text>
              )}
            </View>
          ))}
        </>
      ) : null}

      {activeSection === "Monitor marking" ? (
        <>
          <Text style={styles.sectionTitle}>Paper marking progress</Text>
          {papers.map((paper) => (
            <View key={paper.id} style={styles.card}>
              <Text style={styles.cardTitle}>{paper.subject}</Text>
              <Text style={styles.cardMeta}>
                {paper.exam} · {paper.className}
              </Text>
              <View style={styles.cardFooter}>
                <Text style={styles.status}>{paper.marking}</Text>
                {paper.marking !== "Complete" ? (
                  <TouchableOpacity
                    style={styles.smallButton}
                    onPress={() => updateMarkingStatus(paper.id)}
                  >
                    <Text style={styles.smallButtonText}>Update progress</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>
          ))}
        </>
      ) : null}

      {activeSection === "Publish examination results" ? (
        <>
          <Text style={styles.sectionTitle}>Ready-to-publish examinations</Text>
          {exams.map((exam) => (
            <View key={exam.id} style={styles.card}>
              <Text style={styles.cardTitle}>{exam.name}</Text>
              <Text style={styles.cardMeta}>
                Status: {exam.status} · {exam.papers} papers
              </Text>
              {exam.status === "Marking" &&
              papers.some((paper) => paper.exam === exam.name) &&
              papers
                .filter((paper) => paper.exam === exam.name)
                .every((paper) => paper.marking === "Complete") ? (
                <TouchableOpacity
                  style={styles.smallButton}
                  onPress={() => publishResults(exam.id)}
                >
                  <Text style={styles.smallButtonText}>Publish results</Text>
                </TouchableOpacity>
              ) : (
                <Text style={styles.published}>
                  {exam.status === "Published"
                    ? "Results are published"
                    : "Move the examination to Marking before publishing"}
                </Text>
              )}
            </View>
          ))}
        </>
      ) : null}

      {activeSection === "View examination results" ? (
        <>
          <Text style={styles.sectionTitle}>Published examination results</Text>
          {exams.filter((exam) => exam.status === "Published").length === 0 ? (
            <Text style={styles.cardMeta}>
              No examination results have been published yet.
            </Text>
          ) : (
            exams
              .filter((exam) => exam.status === "Published")
              .map((exam) => (
                <View key={exam.id} style={styles.card}>
                  <Text style={styles.cardTitle}>{exam.name}</Text>
                  <Text style={styles.cardMeta}>
                    Sample learner results · {exam.type}
                  </Text>
                  {[
                    ["STU014", "A", "86%"],
                    ["STU027", "B+", "78%"],
                    ["STU103", "B", "71%"],
                  ].map(([learner, grade, score]) => (
                    <Text key={learner} style={styles.cardMeta}>
                      {learner} · {score} · Grade {grade}
                    </Text>
                  ))}
                </View>
              ))
          )}
        </>
      ) : null}

      {activeSection === "Manage malpractice cases" ? (
        <>
          <Text style={styles.sectionTitle}>Record a malpractice case</Text>
          <TextInput
            style={styles.input}
            placeholder="Learner admission number"
            value={caseLearner}
            onChangeText={setCaseLearner}
          />
          <TextInput
            style={styles.input}
            placeholder="Paper and class"
            value={casePaper}
            onChangeText={setCasePaper}
          />
          <TextInput
            style={styles.input}
            placeholder="Case details"
            value={caseDetails}
            onChangeText={setCaseDetails}
            multiline
          />
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={addMalpracticeCase}
          >
            <Text style={styles.primaryButtonText}>Record case</Text>
          </TouchableOpacity>
          <Text style={styles.sectionTitle}>Case register</Text>
          {malpracticeCases.map((caseRecord) => (
            <View key={caseRecord.id} style={styles.card}>
              <Text style={styles.cardTitle}>{caseRecord.learner}</Text>
              <Text style={styles.cardMeta}>{caseRecord.paper}</Text>
              <Text style={styles.cardMeta}>{caseRecord.details}</Text>
              <View style={styles.cardFooter}>
                <Text style={styles.status}>{caseRecord.status}</Text>
                {caseRecord.status === "Open" ? (
                  <TouchableOpacity
                    style={styles.smallButton}
                    onPress={() => resolveMalpracticeCase(caseRecord.id)}
                  >
                    <Text style={styles.smallButtonText}>Resolve case</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>
          ))}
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
  fieldLabel: {
    fontSize: 13,
    fontWeight: "700",
    marginTop: 4,
    marginBottom: 8,
  },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 9,
    paddingHorizontal: 10,
  },
  selectedChip: { borderWidth: 2 },
  chipText: { fontSize: 12, fontWeight: "700" },
  primaryButton: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 14,
    marginTop: 16,
    marginBottom: 20,
  },
  primaryButtonText: { fontSize: 15, fontWeight: "800", textAlign: "center" },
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
    marginTop: 13,
  },
  smallButtonText: { fontSize: 13, fontWeight: "800" },
  pipeline: { gap: 6, marginTop: 14 },
  pipelineStep: { borderWidth: 1, borderRadius: 6, padding: 8 },
  completedStep: { borderWidth: 2 },
  pipelineText: { fontSize: 12, fontWeight: "700" },
  published: { fontSize: 12, fontWeight: "800", marginTop: 13 },
  backButton: { borderWidth: 1, borderRadius: 8, padding: 15, marginTop: 22 },
  backText: { fontSize: 14, fontWeight: "800", textAlign: "center" },
});
