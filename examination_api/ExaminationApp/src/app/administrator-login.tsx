import { router } from "expo-router";
import { useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { setSession } from "../data/auth";
import { loginAdministrator } from "../data/subject-teacher-api";
import { Colors } from "../constants/theme";

export default function AdministratorLogin() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleLogin = async () => {
    setIsSubmitting(true);
    setError("");

    try {
      const result = await loginAdministrator(username, password);
      const session = {
        kind: "staff" as const,
        username: result.user.username,
        fullName: result.user.full_name,
        role: "Administrator" as const,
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
      const databaseError =
        loginError instanceof Error
          ? loginError.message
          : "Database sign-in failed.";
      setError(
        /failed to fetch|network request failed/i.test(databaseError)
          ? "Cannot reach the school database API. Check that XAMPP is running and the phone and computer share a network."
          : databaseError || "Administrator credentials are invalid.",
      );
      setIsSubmitting(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.eyebrow}>EAMS ADMINISTRATION</Text>
      <Text style={styles.title}>Administrator Login</Text>
      <Text style={styles.subtitle}>
        Access the system control center for users, records, examinations,
        results, and security.
      </Text>

      <TextInput
        style={styles.input}
        placeholder="Administrator username"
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

      <TouchableOpacity
        style={styles.button}
        onPress={handleLogin}
        disabled={isSubmitting}
      >
        <Text style={styles.buttonText}>
          {isSubmitting ? "Signing in..." : "Enter control center"}
        </Text>
      </TouchableOpacity>

      <Text style={styles.hint}>
        Sign in with an active database Administrator account to manage users
        and school records.
      </Text>

      <TouchableOpacity
        style={styles.secondaryButton}
        onPress={() => router.replace("/admin-login")}
      >
        <Text style={styles.secondaryText}>Go to Staff Portal</Text>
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
    fontWeight: "800",
    letterSpacing: 1.5,
    marginBottom: 10,
    color: Colors.light.coral,
  },
  title: {
    fontSize: 34,
    fontWeight: "800",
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
  eyeIcon: { fontSize: 19 },
  error: {
    fontSize: 14,
    marginBottom: 4,
    color: Colors.light.danger,
  },
  button: {
    backgroundColor: Colors.light.primaryDark,
    borderRadius: 8,
    padding: 16,
    marginTop: 24,
  },
  buttonText: {
    fontSize: 17,
    fontWeight: "800",
    textAlign: "center",
    color: Colors.light.backgroundElement,
  },
  hint: {
    fontSize: 12,
    marginTop: 14,
    color: Colors.light.textSecondary,
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: Colors.light.primary,
    borderRadius: 8,
    padding: 14,
    marginTop: 24,
  },
  secondaryText: {
    fontSize: 15,
    fontWeight: "700",
    textAlign: "center",
    color: Colors.light.primaryDark,
  },
});
