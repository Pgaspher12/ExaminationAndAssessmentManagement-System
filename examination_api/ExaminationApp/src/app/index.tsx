import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { router } from "expo-router";
import { Colors } from "../constants/theme";

export default function HomeScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.eyebrow}>EAMS</Text>
      <Text style={styles.title}>Examination and Assessment Management</Text>

      <Text style={styles.subtitle}>
        Students can view their timetable and published results. Staff manage
        student records and the examination process.
      </Text>

      <TouchableOpacity
        style={styles.button}
        onPress={() => router.push("/student-login")}
      >
        <Text style={styles.buttonText}>Student portal</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.staffButton}
        onPress={() => router.push("/admin-login")}
      >
        <Text style={styles.staffButtonText}>Staff portal</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.adminButton}
        onPress={() => router.push("/administrator-login")}
      >
        <Text style={styles.adminButtonText}>Administrator Login</Text>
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
    fontWeight: "800",
    textAlign: "center",
    marginBottom: 15,
    color: Colors.light.text,
  },

  eyebrow: {
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: 2,
    textAlign: "center",
    marginBottom: 10,
    color: Colors.light.coral,
  },

  subtitle: {
    fontSize: 17,
    textAlign: "center",
    lineHeight: 24,
    marginBottom: 35,
    color: Colors.light.textSecondary,
  },

  button: {
    width: "90%",
    backgroundColor: Colors.light.primary,
    borderRadius: 10,
    padding: 16,
    marginBottom: 15,
  },

  buttonText: {
    fontSize: 17,
    fontWeight: "bold",
    textAlign: "center",
    color: Colors.light.backgroundElement,
  },

  staffButton: {
    width: "90%",
    borderWidth: 1,
    borderColor: Colors.light.primary,
    borderRadius: 10,
    padding: 16,
    marginBottom: 15,
  },

  staffButtonText: {
    fontSize: 17,
    fontWeight: "bold",
    textAlign: "center",
    color: Colors.light.primaryDark,
  },

  adminButton: {
    width: "90%",
    borderWidth: 1,
    borderColor: Colors.light.coral,
    borderRadius: 10,
    padding: 16,
    marginBottom: 15,
  },

  adminButtonText: {
    fontSize: 17,
    fontWeight: "bold",
    textAlign: "center",
    color: Colors.light.coral,
  },
});
