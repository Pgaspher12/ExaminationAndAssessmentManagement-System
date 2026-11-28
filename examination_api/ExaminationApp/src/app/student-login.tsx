import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { router } from "expo-router";
import { useState } from "react";
import { setSession } from "../data/auth";
import { loginStudent } from "../data/subject-teacher-api";
import { Colors } from "../constants/theme";

export default function StudentLogin() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleLogin = async () => {
    if (!username.trim() || !password) {
      setError("Enter the username and password provided by your school.");
      return;
    }

    setIsSubmitting(true);
    setError("");
    try {
      const result = await loginStudent(username, password);
      setSession({
        kind: "student",
        username: result.user.username,
        fullName: result.user.full_name,
        admissionNo: result.user.admission_no,
        studentId: result.user.student_id,
        apiToken: result.token,
      });
      router.replace("/student-dashboard");
    } catch (loginError) {
      setError(
        loginError instanceof Error
          ? loginError.message
          : "Unable to sign in. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Student login</Text>

      <Text style={styles.message}>
        Sign in with the account created for you by your school to view your
        timetable and published results.
      </Text>

      <TextInput
        style={styles.input}
        placeholder="Username"
        autoCapitalize="none"
        autoCorrect={false}
        value={username}
        onChangeText={setUsername}
        editable={!isSubmitting}
        accessibilityLabel="Username"
      />
      <View style={styles.passwordField}>
        <TextInput
          style={styles.passwordInput}
          placeholder="Password"
          secureTextEntry={!showPassword}
          value={password}
          onChangeText={setPassword}
          editable={!isSubmitting}
          accessibilityLabel="Password"
        />
        <TouchableOpacity
          style={styles.passwordToggle}
          onPress={() => setShowPassword((visible) => !visible)}
          accessibilityRole="button"
          accessibilityLabel={showPassword ? "Hide password" : "Show password"}
        >
          <Text style={styles.passwordToggleText}>
            {showPassword ? "Hide" : "Show"}
          </Text>
        </TouchableOpacity>
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}

      <TouchableOpacity
        style={styles.button}
        onPress={handleLogin}
        disabled={isSubmitting}
      >
        <Text style={styles.buttonText}>
          {isSubmitting ? "Signing in..." : "Sign in"}
        </Text>
      </TouchableOpacity>

      <Text style={styles.hint}>
        Ask a staff member for an account if you have not received one.
      </Text>

      <TouchableOpacity onPress={() => router.replace("/")}>
        <Text style={styles.backText}>Back to home</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 25,
    backgroundColor: Colors.light.background,
  },

  title: {
    fontSize: 30,
    fontWeight: "bold",
    marginBottom: 20,
    color: Colors.light.text,
  },

  message: {
    fontSize: 17,
    textAlign: "center",
    marginBottom: 30,
    color: Colors.light.textSecondary,
  },

  input: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    backgroundColor: Colors.light.backgroundElement,
    borderRadius: 8,
    padding: 15,
    fontSize: 16,
    width: "90%",
    marginBottom: 12,
  },

  passwordField: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: Colors.light.border,
    backgroundColor: Colors.light.backgroundElement,
    borderRadius: 8,
    width: "90%",
    marginBottom: 12,
  },

  passwordInput: {
    flex: 1,
    padding: 15,
    fontSize: 16,
  },

  passwordToggle: {
    paddingHorizontal: 14,
    paddingVertical: 12,
  },

  passwordToggleText: {
    fontSize: 14,
    fontWeight: "700",
    color: Colors.light.primaryDark,
  },

  error: {
    fontSize: 14,
    width: "90%",
    marginBottom: 12,
    color: Colors.light.danger,
  },

  button: {
    backgroundColor: Colors.light.primary,
    borderRadius: 10,
    padding: 16,
    width: "90%",
    marginBottom: 20,
  },

  hint: {
    fontSize: 12,
    textAlign: "center",
    marginTop: 2,
    marginBottom: 24,
    color: Colors.light.textSecondary,
  },

  buttonText: {
    fontSize: 17,
    fontWeight: "bold",
    textAlign: "center",
    color: Colors.light.backgroundElement,
  },

  backText: {
    fontSize: 16,
    fontWeight: "bold",
    color: Colors.light.primaryDark,
  },
});
