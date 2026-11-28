import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ScrollView,
} from "react-native";
import { useEffect, useState } from "react";
import { router } from "expo-router";
import { getSession } from "../data/auth";

const questions = [
  {
    question: "Which of the following is an input device?",
    options: ["Monitor", "Keyboard", "Printer", "Speaker"],
    answer: "Keyboard",
  },
  {
    question: "Which component is known as the brain of the computer?",
    options: ["RAM", "Hard Disk", "CPU", "Monitor"],
    answer: "CPU",
  },
  {
    question: "What does ICT stand for?",
    options: [
      "Information and Communication Technology",
      "Internet Computer Technology",
      "Information Computer Technology",
      "International Communication Tool",
    ],
    answer: "Information and Communication Technology",
  },
  {
    question: "Which of the following is used to store data permanently?",
    options: ["RAM", "Hard Disk", "CPU", "Keyboard"],
    answer: "Hard Disk",
  },
  {
    question: "Which software is used to browse the internet?",
    options: ["Microsoft Word", "Google Chrome", "Calculator", "Notepad"],
    answer: "Google Chrome",
  },
];

export default function ExamScreen() {
  const isStudent = getSession()?.kind === "student";
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [timeRemaining, setTimeRemaining] = useState(60 * 60);

  const question = questions[currentQuestion];

  useEffect(() => {
    if (isStudent) {
      router.replace("/student-dashboard");
    }
  }, [isStudent]);

  useEffect(() => {
    if (isStudent || timeRemaining <= 0) {
      if (!isStudent) router.replace("/results");
      return;
    }

    const timer = setInterval(() => {
      setTimeRemaining((remaining) => remaining - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [isStudent, timeRemaining]);

  if (isStudent) return null;

  const formattedTime = `${Math.floor(timeRemaining / 60)
    .toString()
    .padStart(2, "0")}:${(timeRemaining % 60).toString().padStart(2, "0")}`;

  const nextQuestion = () => {
    if (!selectedAnswer) {
      return;
    }

    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
      setSelectedAnswer(null);
    } else {
      router.push("/results" as any);
    }
  };

  const previousQuestion = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(currentQuestion - 1);
      setSelectedAnswer(null);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Computer Science Examination</Text>

      <View style={styles.timerBox}>
        <Text style={styles.timerText}>Time Remaining: {formattedTime}</Text>
      </View>

      <Text style={styles.questionNumber}>
        Question {currentQuestion + 1} of {questions.length}
      </Text>

      <View style={styles.questionCard}>
        <Text style={styles.question}>{question.question}</Text>

        {question.options.map((option) => (
          <TouchableOpacity
            key={option}
            style={[
              styles.option,
              selectedAnswer === option && styles.selectedOption,
            ]}
            onPress={() => setSelectedAnswer(option)}
          >
            <Text style={styles.optionText}>{option}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.navigation}>
        <TouchableOpacity
          style={styles.navigationButton}
          onPress={previousQuestion}
          disabled={currentQuestion === 0}
        >
          <Text style={styles.buttonText}>Previous</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navigationButton}
          onPress={nextQuestion}
          disabled={!selectedAnswer}
        >
          <Text style={styles.buttonText}>
            {currentQuestion === questions.length - 1 ? "Submit Exam" : "Next"}
          </Text>
        </TouchableOpacity>
      </View>

      {!selectedAnswer && (
        <Text style={styles.validationText}>Select an answer to continue.</Text>
      )}

      <TouchableOpacity
        style={styles.exitButton}
        onPress={() => router.replace("/student-dashboard" as any)}
      >
        <Text style={styles.exitText}>Exit Examination</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    paddingBottom: 40,
  },

  title: {
    fontSize: 25,
    fontWeight: "bold",
    textAlign: "center",
    marginTop: 25,
    marginBottom: 20,
  },

  timerBox: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 15,
    marginBottom: 25,
  },

  timerText: {
    fontSize: 18,
    fontWeight: "bold",
    textAlign: "center",
  },

  questionNumber: {
    fontSize: 17,
    fontWeight: "bold",
    marginBottom: 15,
  },

  questionCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 18,
  },

  question: {
    fontSize: 19,
    fontWeight: "bold",
    lineHeight: 27,
    marginBottom: 20,
  },

  option: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 15,
    marginBottom: 12,
  },

  selectedOption: {
    borderWidth: 3,
  },

  optionText: {
    fontSize: 16,
  },

  navigation: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 25,
  },

  navigationButton: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 14,
    minWidth: 120,
  },

  buttonText: {
    fontSize: 15,
    fontWeight: "bold",
    textAlign: "center",
  },

  validationText: {
    fontSize: 13,
    textAlign: "center",
    marginTop: 12,
  },

  exitButton: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 14,
    marginTop: 25,
  },

  exitText: {
    fontSize: 15,
    fontWeight: "bold",
    textAlign: "center",
  },
});
