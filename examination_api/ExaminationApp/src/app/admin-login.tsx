import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  View,
} from "react-native";
import { router } from "expo-router";
import { useState } from "react";
import { authenticateStaff, clearSession, setSession } from "../data/auth";
import { loginSubjectTeacher } from "../data/subject-teacher-api";
import { Colors } from "../constants/theme";

export default function AdminLogin() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleLogin = async () => {
    setIsSubmitting(true);
    setError("");
    let databaseError = "";

    try {
      const result = await loginSubjectTeacher(username, password);
      const session = {
        kind: "staff" as const,
        username: result.user.username,
        fullName: result.user.full_name,
        role: "Subject Teacher" as const,
        staffId: result.user.staff_id ?? undefined,
        apiToken: result.token,
      };
      setSession(session);
      router.replace({
        pathname: "/staff-dashboard",
        params: { role: session.role },
      });
      return;
    } catch (loginError) {
      databaseError =
        loginError instanceof Error
          ? loginError.message
          : "Database sign-in failed.";
    }

    const localSession = authenticateStaff(username, password);
    if (localSession?.role === "Subject Teacher") {
      clearSession();
      setError(
        `Subject Teacher access requires an active database account. ${databaseError}`,
      );
      setIsSubmitting(false);
      return;
    }
    if (!localSession) {
      setError(
        databaseError.includes("Failed to fetch")
          ? "Cannot reach the school database API. Check that XAMPP is running and the phone and computer share a network."
          : "Invalid staff credentials. Administrators must use Administrator Login.",
      );
      setIsSubmitting(false);
      return;
    }

    router.replace({
      pathname: "/staff-dashboard",
      params: { role: localSession.role },
    });
    setIsSubmitting(false);
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.eyebrow}>EAMS STAFF PORTAL</Text>
      <Text style={styles.title}>Staff Login</Text>

      <Text style={styles.subtitle}>
        Sign in with your staff account. Your role determines the workspace you
        can access.
      </Text>

      <TextInput
        style={styles.input}
        placeholder="Username"
        autoCapitalize="none"
        value={username}
        onChangeText={setUsername}
      />

      <View style={styles.passwordField}>
        <TextInput
          style={styles.passwordInput}
          placeholder="Password"
          secureTextEntry={!showPassword}
          value={password}
          onChangeText={setPassword}
        />
        <TouchableOpacity
          style={styles.passwordToggle}
          onPress={() => setShowPassword((visible) => !visible)}
          accessibilityRole="button"
          accessibilityLabel={showPassword ? "Hide password" : "Show password"}
        >
          <Text style={styles.eyeIcon}>👁</Text>
        </TouchableOpacity>
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <TouchableOpacity style={styles.button} onPress={handleLogin}>
        <Text style={styles.buttonText}>
          {isSubmitting ? "Signing in..." : "Sign in"}
        </Text>
      </TouchableOpacity>

      <Text style={styles.hint}>
        Demo accounts: headteacher/head123, dos/dos123, classteacher/class123.
        Subject Teacher access requires a database account.
      </Text>

      <TouchableOpacity
        style={styles.adminLink}
        onPress={() => router.replace("/administrator-login")}
      >
        <Text style={styles.adminLinkText}>Administrator Login</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
        <Text style={styles.backText}>Back to Home</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 24,
    paddingTop: 56,
    paddingBottom: 40,
    backgroundColor: Colors.light.background,
  },

  eyebrow: {
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1.5,
    marginBottom: 10,
    color: Colors.light.coral,
  },

  title: {
    fontSize: 34,
    fontWeight: "bold",
    marginBottom: 10,
    color: Colors.light.text,
  },

  subtitle: {
    fontSize: 16,
    lineHeight: 23,
    marginBottom: 28,
    color: Colors.light.textSecondary,
  },

  input: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    backgroundColor: Colors.light.backgroundElement,
    borderRadius: 8,
    padding: 15,
    fontSize: 16,
    marginBottom: 15,
  },

  passwordField: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: Colors.light.border,
    backgroundColor: Colors.light.backgroundElement,
    borderRadius: 8,
    marginBottom: 15,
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

  eyeIcon: {
    fontSize: 19,
  },

  button: {
    backgroundColor: Colors.light.primary,
    borderRadius: 8,
    padding: 16,
    marginTop: 24,
  },

  buttonText: {
    fontSize: 17,
    fontWeight: "bold",
    textAlign: "center",
    color: Colors.light.backgroundElement,
  },

  error: {
    fontSize: 14,
    marginBottom: 4,
    color: Colors.light.danger,
  },

  hint: {
    fontSize: 12,
    lineHeight: 18,
    marginTop: 14,
    color: Colors.light.textSecondary,
  },

  adminLink: {
    borderWidth: 1,
    borderColor: Colors.light.coral,
    borderRadius: 8,
    padding: 14,
    marginTop: 22,
  },

  adminLinkText: {
    fontSize: 15,
    fontWeight: "700",
    textAlign: "center",
    color: Colors.light.coral,
  },

  backButton: {
    marginTop: 20,
  },

  backText: {
    fontSize: 16,
    textAlign: "center",
    color: Colors.light.primaryDark,
  },
});
