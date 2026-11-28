import { router } from "expo-router";
import { useEffect } from "react";
import { getSession } from "../data/auth";

export default function ResultsScreen() {
  useEffect(() => {
    router.replace(
      getSession()?.kind === "student" ? "/student-dashboard" : "/student-login",
    );
  }, []);

  return null;
}
