import { Stack } from "expo-router";

export default function RootLayout() {
  return (
    <Stack>
      <Stack.Screen
        name="index"
        options={{
          title: "Online Examination System",
        }}
      />

      <Stack.Screen
        name="student-login"
        options={{
          title: "Student Login",
        }}
      />

      <Stack.Screen
        name="student-dashboard"
        options={{
          title: "Student Portal",
        }}
      />

      <Stack.Screen
        name="admin-login"
        options={{
          title: "Staff Login",
        }}
      />

      <Stack.Screen
        name="administrator-login"
        options={{
          title: "Administrator Login",
        }}
      />

      <Stack.Screen
        name="staff-dashboard"
        options={{
          title: "Staff Dashboard",
        }}
      />

      <Stack.Screen
        name="staff-workspace"
        options={{
          title: "Workspace",
        }}
      />

      <Stack.Screen
        name="administrator-workspace"
        options={{
          title: "Administrator Workspace",
        }}
      />

      <Stack.Screen
        name="head-teacher-workspace"
        options={{
          title: "Head Teacher Workspace",
        }}
      />

      <Stack.Screen
        name="director-studies-workspace"
        options={{
          title: "Director of Studies Workspace",
        }}
      />

      <Stack.Screen
        name="subject-teacher-workspace"
        options={{
          title: "Subject Teacher Workspace",
        }}
      />

      <Stack.Screen
        name="class-teacher-workspace"
        options={{
          title: "Class Teacher Workspace",
        }}
      />

      <Stack.Screen
        name="exam"
        options={{
          title: "Examination",
        }}
      />

      <Stack.Screen
        name="results"
        options={{
          title: "Term Results",
        }}
      />

      <Stack.Screen
        name="explore"
        options={{
          title: "Explore",
        }}
      />
    </Stack>
  );
}
