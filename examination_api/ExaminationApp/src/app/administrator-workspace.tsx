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
import { StaffRole, staffRoles } from "../data/eams";
import { getSession } from "../data/auth";
import {
  AdministratorAuditEntry,
  AdministratorWorkspace as AdministratorData,
  loadAdministratorAudit,
  loadAdministratorWorkspace,
  saveAdministratorRecord,
  saveAdministratorUser,
  toggleAdministratorUser,
} from "../data/subject-teacher-api";

type SetupTab = "Classes" | "Subjects" | "Terms";
type AuditFilter = "All" | "LOGIN" | "INSERT" | "UPDATE" | "DELETE" | "ACCESS";
type AccountRole = StaffRole | "Student";
const accountRoles: AccountRole[] = [
  ...staffRoles.map((profile) => profile.role),
  "Student",
];

const managedSections: Record<string, { summary: string; records: string[] }> =
  {
    "Manage students": {
      summary: "Review admissions, learner status, and class placement.",
      records: [
        "428 active learners",
        "12 recent admissions",
        "3 transfers awaiting review",
      ],
    },
    Examinations: {
      summary: "Control examination events and their operational status.",
      records: [
        "3 examinations this academic year",
        "42 papers configured",
        "1 examination awaiting timetable",
      ],
    },
    Timetable: {
      summary: "Monitor scheduled papers, venues, and invigilator coverage.",
      records: [
        "24 papers scheduled",
        "2 venue conflicts",
        "4 invigilators assigned",
      ],
    },
    "Marks and results": {
      summary: "Track mark entry, grading, positions, and result readiness.",
      records: [
        "86% marks entered",
        "18 result batches awaiting processing",
        "6 incomplete subject results",
      ],
    },
    "Report cards": {
      summary: "Monitor report-card preparation and publication.",
      records: [
        "410 report cards ready",
        "18 report cards pending",
        "0 publication failures",
      ],
    },
    "Malpractice cases": {
      summary: "Review examination irregularities and follow-up actions.",
      records: [
        "2 open cases",
        "5 resolved cases this year",
        "0 cases without an assigned reviewer",
      ],
    },
  };

export default function AdministratorWorkspace() {
  const { section } = useLocalSearchParams<{ section?: string }>();
  const workspaceSection = Array.isArray(section) ? section[0] : section;
  const session = getSession();
  const token =
    session?.kind === "staff" && session.role === "Administrator"
      ? session.apiToken
      : undefined;
  const [workspace, setWorkspace] = useState<AdministratorData | null>(null);
  const [auditEntries, setAuditEntries] = useState<AdministratorAuditEntry[]>(
    [],
  );
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [reloadVersion, setReloadVersion] = useState(0);
  const [loadError, setLoadError] = useState("");
  const [setupTab, setSetupTab] = useState<SetupTab>(() =>
    workspaceSection === "Manage subjects"
      ? "Subjects"
      : workspaceSection === "Manage academic terms"
        ? "Terms"
        : "Classes",
  );
  const [auditFilter, setAuditFilter] = useState<AuditFilter>("All");
  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [selectedRole, setSelectedRole] =
    useState<AccountRole>("Class Teacher");
  const [linkedStaffId, setLinkedStaffId] = useState("");
  const [linkedStudentAdmissionNo, setLinkedStudentAdmissionNo] = useState("");
  const [recordForm, setRecordForm] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [studentClassId, setStudentClassId] = useState("");
  const [managedRecords, setManagedRecords] = useState<Record<string, boolean>>(
    {},
  );

  useEffect(() => {
    if (!token) return;
    let isCurrent = true;
    Promise.all([
      loadAdministratorWorkspace(token),
      loadAdministratorAudit(token, auditFilter),
    ])
      .then(([data, audit]) => {
        if (!isCurrent) return;
        setWorkspace(data);
        setAuditEntries(audit.entries);
        setLoadError("");
      })
      .catch((error: unknown) => {
        if (!isCurrent) return;
        setLoadError(
          error instanceof Error
            ? error.message
            : "Unable to load administrator records.",
        );
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false);
      });
    return () => {
      isCurrent = false;
    };
  }, [token, auditFilter, reloadVersion]);

  const refreshWorkspace = () => {
    setIsLoading(true);
    setReloadVersion((current) => current + 1);
  };

  const updateRecordField = (field: string, value: string) => {
    setRecordForm((current) => ({ ...current, [field]: value }));
  };

  const addAccount = async () => {
    if (!token || !username.trim() || !fullName.trim() || password.length < 8) {
      setMessage(
        "Enter a username, full name, and password of at least 8 characters.",
      );
      return;
    }
    const linkedStudent =
      selectedRole === "Student"
        ? workspace?.students.find(
            (student) =>
              student.status === "Active" &&
              student.admission_no.toLowerCase() ===
                linkedStudentAdmissionNo.trim().toLowerCase(),
          )
        : undefined;
    if (selectedRole === "Student" && !linkedStudent) {
      setMessage("Enter the admission number of an active student record.");
      return;
    }
    if (
      selectedRole !== "Administrator" &&
      selectedRole !== "Head Teacher" &&
      selectedRole !== "Student" &&
      !linkedStaffId.trim()
    ) {
      setMessage("Link this account to a staff record before creating it.");
      return;
    }
    setIsSaving(true);
    try {
      await saveAdministratorUser(token, {
        username: username.trim(),
        full_name: fullName.trim(),
        password,
        role: selectedRole,
        linked_id:
          selectedRole === "Student"
            ? linkedStudent?.student_id ?? null
            : linkedStaffId.trim()
              ? Number(linkedStaffId)
              : null,
      });
      setUsername("");
      setFullName("");
      setPassword("");
      setLinkedStaffId("");
      setLinkedStudentAdmissionNo("");
      setMessage("Database user account created.");
      refreshWorkspace();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Unable to create account.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const toggleAccount = async (id: number, isActive: boolean) => {
    if (!token) return;
    setIsSaving(true);
    try {
      await toggleAdministratorUser(token, id, !isActive);
      setMessage("Database account access updated.");
      refreshWorkspace();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Unable to update account.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const saveRecord = async (
    entity: string,
    values: Record<string, string | number | null>,
    id?: number,
  ) => {
    if (!token) return;
    setIsSaving(true);
    try {
      await saveAdministratorRecord(token, entity, values, id);
      setRecordForm({});
      setStudentClassId("");
      setMessage(`${entity.replaceAll("_", " ")} saved to the database.`);
      refreshWorkspace();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Unable to save record.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const reviewRecord = (sectionName: string, record: string) => {
    const key = `${sectionName}:${record}`;
    setManagedRecords((current) => ({ ...current, [key]: !current[key] }));
    setMessage(`${record} marked as reviewed locally.`);
  };

  const saveSetupRecord = () => {
    const entity =
      setupTab === "Classes"
        ? "classes"
        : setupTab === "Subjects"
          ? "subjects"
          : "terms";
    void saveRecord(entity, recordForm);
  };

  const administratorActions =
    staffRoles.find((profile) => profile.role === "Administrator")?.actions ??
    [];

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.eyebrow}>ADMINISTRATOR CONTROL CENTER</Text>
      <Text style={styles.title}>
        {workspaceSection ?? "Administrator workspace"}
      </Text>
      <Text style={styles.subtitle}>
        Manage the school records and security controls that support EAMS.
      </Text>

      {message ? <Text style={styles.message}>{message}</Text> : null}
      {!token ? (
        <Text style={styles.message}>
          Sign in with a database Administrator account to read and change
          school records.
        </Text>
      ) : null}
      {token && isLoading ? (
        <Text style={styles.message}>Loading records from MariaDB...</Text>
      ) : null}
      {loadError ? <Text style={styles.message}>{loadError}</Text> : null}
      {token && !isLoading && loadError ? (
        <TouchableOpacity
          style={styles.reviewButton}
          onPress={refreshWorkspace}
        >
          <Text style={styles.reviewButtonText}>Retry database connection</Text>
        </TouchableOpacity>
      ) : null}

      {!workspaceSection ? (
        <View>
          <Text style={styles.sectionTitle}>
            Choose an administrator action
          </Text>
          {administratorActions.map((action) => (
            <TouchableOpacity
              key={action.label}
              style={styles.actionButton}
              onPress={() =>
                router.replace({
                  pathname: "/administrator-workspace",
                  params: { section: action.label },
                })
              }
            >
              <Text style={styles.actionButtonText}>{action.label}</Text>
              <Text style={styles.actionButtonDescription}>
                {action.description}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      ) : null}

      {workspaceSection === "Manage users" ||
      workspaceSection === "Manage system security/access" ? (
        <>
          <Text style={styles.sectionTitle}>Add user account</Text>
          <TextInput
            style={styles.input}
            placeholder="Username"
            value={username}
            onChangeText={setUsername}
            autoCapitalize="none"
          />
          <TextInput
            style={styles.input}
            placeholder="Full name"
            value={fullName}
            onChangeText={setFullName}
          />
          <TextInput
            style={styles.input}
            placeholder="Initial password (at least 8 characters)"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />
          <Text style={styles.fieldLabel}>Role</Text>
          <View style={styles.chipRow}>
            {accountRoles.map((role) => (
              <TouchableOpacity
                key={role}
                style={[
                  styles.chip,
                  selectedRole === role && styles.selectedChip,
                ]}
                onPress={() => setSelectedRole(role)}
              >
                <Text style={styles.chipText}>{role}</Text>
              </TouchableOpacity>
            ))}
          </View>
          {selectedRole === "Student" ? (
            <>
              <TextInput
                style={styles.input}
                placeholder="Linked student admission number"
                value={linkedStudentAdmissionNo}
                onChangeText={setLinkedStudentAdmissionNo}
                autoCapitalize="characters"
              />
              <Text style={styles.listMeta}>
                The student must already be added in Manage students.
              </Text>
            </>
          ) : selectedRole !== "Administrator" &&
          selectedRole !== "Head Teacher" ? (
            <TextInput
              style={styles.input}
              placeholder="Linked staff ID"
              value={linkedStaffId}
              onChangeText={setLinkedStaffId}
              keyboardType="numeric"
            />
          ) : null}
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={addAccount}
            disabled={isSaving || !token}
          >
            <Text style={styles.primaryButtonText}>
              {isSaving ? "Saving..." : "Create database account"}
            </Text>
          </TouchableOpacity>

          <Text style={styles.sectionTitle}>Existing accounts</Text>
          {(workspace?.users ?? []).map((account) => (
            <View key={account.user_id} style={styles.listCard}>
              <View style={styles.listMain}>
                <Text style={styles.listTitle}>{account.full_name}</Text>
                <Text style={styles.listMeta}>
                  @{account.username} · {account.role}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() =>
                  toggleAccount(account.user_id, Boolean(account.is_active))
                }
                disabled={isSaving}
              >
                <Text
                  style={account.is_active ? styles.active : styles.inactive}
                >
                  {account.is_active ? "Active" : "Inactive"}
                </Text>
              </TouchableOpacity>
            </View>
          ))}
          {!workspace?.users.length && !isLoading ? (
            <Text style={styles.listMeta}>
              No database accounts have been created.
            </Text>
          ) : null}
        </>
      ) : null}

      {["Manage classes", "Manage subjects", "Manage academic terms"].includes(
        workspaceSection ?? "",
      ) ? (
        <>
          <View style={styles.tabRow}>
            {(["Classes", "Subjects", "Terms"] as SetupTab[]).map((tab) => (
              <TouchableOpacity
                key={tab}
                style={[styles.tab, setupTab === tab && styles.selectedTab]}
                onPress={() => setSetupTab(tab)}
              >
                <Text style={styles.tabText}>{tab}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.sectionTitle}>{setupTab}</Text>
          {setupTab === "Classes" ? (
            <>
              <TextInput
                style={styles.input}
                placeholder="Class name"
                value={recordForm.class_name ?? ""}
                onChangeText={(value) => updateRecordField("class_name", value)}
              />
              <TextInput
                style={styles.input}
                placeholder="Stream (optional)"
                value={recordForm.stream ?? ""}
                onChangeText={(value) => updateRecordField("stream", value)}
              />
              <TextInput
                style={styles.input}
                placeholder="School level: Nursery, Primary, Secondary"
                value={recordForm.school_level ?? ""}
                onChangeText={(value) =>
                  updateRecordField("school_level", value)
                }
              />
              <TextInput
                style={styles.input}
                placeholder="Capacity (optional)"
                keyboardType="numeric"
                value={recordForm.capacity ?? ""}
                onChangeText={(value) => updateRecordField("capacity", value)}
              />
              <TouchableOpacity
                style={styles.primaryButton}
                onPress={saveSetupRecord}
                disabled={isSaving || !token}
              >
                <Text style={styles.primaryButtonText}>
                  {isSaving ? "Saving..." : "Save class"}
                </Text>
              </TouchableOpacity>
              {(workspace?.classes ?? []).map((record) => (
                <View key={record.class_id} style={styles.listCard}>
                  <Text style={styles.listTitle}>
                    {record.class_name}
                    {record.stream ? ` · ${record.stream}` : ""}
                  </Text>
                  <Text style={styles.active}>{record.school_level}</Text>
                </View>
              ))}
            </>
          ) : null}
          {setupTab === "Subjects" ? (
            <>
              <TextInput
                style={styles.input}
                placeholder="Subject code"
                value={recordForm.subject_code ?? ""}
                onChangeText={(value) =>
                  updateRecordField("subject_code", value)
                }
              />
              <TextInput
                style={styles.input}
                placeholder="Subject name"
                value={recordForm.subject_name ?? ""}
                onChangeText={(value) =>
                  updateRecordField("subject_name", value)
                }
              />
              <TextInput
                style={styles.input}
                placeholder="School level: Nursery, Primary, Secondary"
                value={recordForm.school_level ?? ""}
                onChangeText={(value) =>
                  updateRecordField("school_level", value)
                }
              />
              <TouchableOpacity
                style={styles.primaryButton}
                onPress={() =>
                  void saveRecord("subjects", { ...recordForm, is_core: 1 })
                }
                disabled={isSaving || !token}
              >
                <Text style={styles.primaryButtonText}>
                  {isSaving ? "Saving..." : "Save subject"}
                </Text>
              </TouchableOpacity>
              {(workspace?.subjects ?? []).map((record) => (
                <View key={record.subject_id} style={styles.listCard}>
                  <Text style={styles.listTitle}>{record.subject_name}</Text>
                  <Text style={styles.active}>
                    {record.subject_code} · {record.school_level}
                  </Text>
                </View>
              ))}
            </>
          ) : null}
          {setupTab === "Terms" ? (
            <>
              <TextInput
                style={styles.input}
                placeholder="Academic year"
                value={recordForm.academic_year ?? ""}
                onChangeText={(value) =>
                  updateRecordField("academic_year", value)
                }
              />
              <TextInput
                style={styles.input}
                placeholder="Term name: Term 1, Term 2, Term 3"
                value={recordForm.term_name ?? ""}
                onChangeText={(value) => updateRecordField("term_name", value)}
              />
              <TextInput
                style={styles.input}
                placeholder="Start date (YYYY-MM-DD)"
                value={recordForm.start_date ?? ""}
                onChangeText={(value) => updateRecordField("start_date", value)}
              />
              <TextInput
                style={styles.input}
                placeholder="End date (YYYY-MM-DD)"
                value={recordForm.end_date ?? ""}
                onChangeText={(value) => updateRecordField("end_date", value)}
              />
              <TouchableOpacity
                style={styles.primaryButton}
                onPress={() =>
                  void saveRecord("terms", { ...recordForm, is_current: 0 })
                }
                disabled={isSaving || !token}
              >
                <Text style={styles.primaryButtonText}>
                  {isSaving ? "Saving..." : "Save term"}
                </Text>
              </TouchableOpacity>
              {(workspace?.terms ?? []).map((record) => (
                <View key={record.term_id} style={styles.listCard}>
                  <View style={styles.listMain}>
                    <Text style={styles.listTitle}>
                      {record.academic_year} · {record.term_name}
                    </Text>
                    <Text
                      style={
                        record.is_current ? styles.active : styles.listMeta
                      }
                    >
                      {record.start_date} to {record.end_date}
                      {record.is_current ? " · Current" : ""}
                    </Text>
                  </View>
                  {!record.is_current ? (
                    <TouchableOpacity
                      onPress={() =>
                        void saveRecord(
                          "terms",
                          { is_current: 1 },
                          record.term_id,
                        )
                      }
                      disabled={isSaving}
                    >
                      <Text style={styles.active}>Set current</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              ))}
            </>
          ) : null}
        </>
      ) : null}

      {workspaceSection === "Manage staff" ? (
        <>
          <Text style={styles.sectionTitle}>Add staff member</Text>
          <TextInput
            style={styles.input}
            placeholder="Staff number"
            value={recordForm.staff_no ?? ""}
            onChangeText={(value) => updateRecordField("staff_no", value)}
          />
          <TextInput
            style={styles.input}
            placeholder="First name"
            value={recordForm.first_name ?? ""}
            onChangeText={(value) => updateRecordField("first_name", value)}
          />
          <TextInput
            style={styles.input}
            placeholder="Last name"
            value={recordForm.last_name ?? ""}
            onChangeText={(value) => updateRecordField("last_name", value)}
          />
          <TextInput
            style={styles.input}
            placeholder="Gender: Male or Female"
            value={recordForm.gender ?? ""}
            onChangeText={(value) => updateRecordField("gender", value)}
          />
          <TextInput
            style={styles.input}
            placeholder="Staff type: Teaching, Non-Teaching, Administration"
            value={recordForm.staff_type ?? ""}
            onChangeText={(value) => updateRecordField("staff_type", value)}
          />
          <TextInput
            style={styles.input}
            placeholder="Phone (optional)"
            value={recordForm.phone ?? ""}
            onChangeText={(value) => updateRecordField("phone", value)}
          />
          <TextInput
            style={styles.input}
            placeholder="Email (optional)"
            value={recordForm.email ?? ""}
            onChangeText={(value) => updateRecordField("email", value)}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => void saveRecord("staff", recordForm)}
            disabled={isSaving || !token}
          >
            <Text style={styles.primaryButtonText}>
              {isSaving ? "Saving..." : "Save staff member"}
            </Text>
          </TouchableOpacity>
          {(workspace?.staff ?? []).map((member) => (
            <View key={member.staff_id} style={styles.listCard}>
              <View style={styles.listMain}>
                <Text style={styles.listTitle}>
                  {member.first_name} {member.last_name}
                </Text>
                <Text style={styles.listMeta}>
                  {member.staff_no} · {member.staff_type}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() =>
                  void saveRecord(
                    "staff",
                    {
                      status:
                        member.status === "Active" ? "On Leave" : "Active",
                    },
                    member.staff_id,
                  )
                }
              >
                <Text
                  style={
                    member.status === "Active" ? styles.active : styles.inactive
                  }
                >
                  {member.status}
                </Text>
              </TouchableOpacity>
            </View>
          ))}
        </>
      ) : null}

      {workspaceSection === "Manage students" ? (
        <>
          <Text style={styles.sectionTitle}>Add student</Text>
          <TextInput
            style={styles.input}
            placeholder="Admission number"
            value={recordForm.admission_no ?? ""}
            onChangeText={(value) => updateRecordField("admission_no", value)}
          />
          <TextInput
            style={styles.input}
            placeholder="First name"
            value={recordForm.first_name ?? ""}
            onChangeText={(value) => updateRecordField("first_name", value)}
          />
          <TextInput
            style={styles.input}
            placeholder="Last name"
            value={recordForm.last_name ?? ""}
            onChangeText={(value) => updateRecordField("last_name", value)}
          />
          <TextInput
            style={styles.input}
            placeholder="Date of birth (YYYY-MM-DD)"
            value={recordForm.date_of_birth ?? ""}
            onChangeText={(value) => updateRecordField("date_of_birth", value)}
          />
          <TextInput
            style={styles.input}
            placeholder="Gender: Male or Female"
            value={recordForm.gender ?? ""}
            onChangeText={(value) => updateRecordField("gender", value)}
          />
          <TextInput
            style={styles.input}
            placeholder="School level: Nursery, Primary, Secondary"
            value={recordForm.school_level ?? ""}
            onChangeText={(value) => updateRecordField("school_level", value)}
          />
          <Text style={styles.fieldLabel}>Class</Text>
          <View style={styles.chipRow}>
            {(workspace?.classes ?? []).map((schoolClass) => (
              <TouchableOpacity
                key={schoolClass.class_id}
                style={[
                  styles.chip,
                  studentClassId === String(schoolClass.class_id) &&
                    styles.selectedChip,
                ]}
                onPress={() => setStudentClassId(String(schoolClass.class_id))}
              >
                <Text style={styles.chipText}>
                  {schoolClass.class_name}
                  {schoolClass.stream ? ` · ${schoolClass.stream}` : ""}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() =>
              void saveRecord("students", {
                ...recordForm,
                class_id: studentClassId ? Number(studentClassId) : null,
              })
            }
            disabled={isSaving || !token}
          >
            <Text style={styles.primaryButtonText}>
              {isSaving ? "Saving..." : "Save student"}
            </Text>
          </TouchableOpacity>
          {(workspace?.students ?? []).map((student) => (
            <View key={student.student_id} style={styles.listCard}>
              <View style={styles.listMain}>
                <Text style={styles.listTitle}>
                  {student.first_name} {student.last_name}
                </Text>
                <Text style={styles.listMeta}>
                  {student.admission_no} · {student.class_name ?? "No class"} ·{" "}
                  {student.status}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() =>
                  void saveRecord(
                    "students",
                    {
                      status:
                        student.status === "Active" ? "Withdrawn" : "Active",
                    },
                    student.student_id,
                  )
                }
                disabled={isSaving}
              >
                <Text
                  style={
                    student.status === "Active"
                      ? styles.active
                      : styles.inactive
                  }
                >
                  {student.status === "Active" ? "Active" : "Restore"}
                </Text>
              </TouchableOpacity>
            </View>
          ))}
        </>
      ) : null}

      {workspaceSection === "Configure grading scales" ? (
        <>
          <Text style={styles.sectionTitle}>Add grading boundary</Text>
          <TextInput
            style={styles.input}
            placeholder="School level: Nursery, Primary, Secondary"
            value={recordForm.school_level ?? ""}
            onChangeText={(value) => updateRecordField("school_level", value)}
          />
          <TextInput
            style={styles.input}
            placeholder="Grade symbol"
            value={recordForm.grade_symbol ?? ""}
            onChangeText={(value) => updateRecordField("grade_symbol", value)}
          />
          <TextInput
            style={styles.input}
            placeholder="Lower mark"
            value={recordForm.lower_mark ?? ""}
            onChangeText={(value) => updateRecordField("lower_mark", value)}
            keyboardType="decimal-pad"
          />
          <TextInput
            style={styles.input}
            placeholder="Upper mark"
            value={recordForm.upper_mark ?? ""}
            onChangeText={(value) => updateRecordField("upper_mark", value)}
            keyboardType="decimal-pad"
          />
          <TextInput
            style={styles.input}
            placeholder="Grade points (optional)"
            value={recordForm.grade_points ?? ""}
            onChangeText={(value) => updateRecordField("grade_points", value)}
            keyboardType="decimal-pad"
          />
          <TextInput
            style={styles.input}
            placeholder="Comment (optional)"
            value={recordForm.comment ?? ""}
            onChangeText={(value) => updateRecordField("comment", value)}
          />
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => void saveRecord("grading_scales", recordForm)}
            disabled={isSaving || !token}
          >
            <Text style={styles.primaryButtonText}>
              {isSaving ? "Saving..." : "Save grade"}
            </Text>
          </TouchableOpacity>
          {(workspace?.grading_scales ?? []).map((grade) => (
            <View key={grade.grade_id} style={styles.listCard}>
              <Text style={styles.listTitle}>
                {grade.school_level} · {grade.grade_symbol}
              </Text>
              <Text style={styles.listMeta}>
                {grade.lower_mark}–{grade.upper_mark} ·{" "}
                {grade.comment ?? "No comment"}
              </Text>
            </View>
          ))}
        </>
      ) : null}

      {workspaceSection === "View audit logs" ? (
        <>
          <View style={styles.tabRow}>
            {(
              [
                "All",
                "LOGIN",
                "INSERT",
                "UPDATE",
                "DELETE",
                "ACCESS",
              ] as AuditFilter[]
            ).map((filter) => (
              <TouchableOpacity
                key={filter}
                style={[
                  styles.tab,
                  auditFilter === filter && styles.selectedTab,
                ]}
                onPress={() => setAuditFilter(filter)}
              >
                <Text style={styles.tabText}>{filter}</Text>
              </TouchableOpacity>
            ))}
          </View>
          {auditEntries.map((entry) => (
            <View key={entry.log_id} style={styles.listCard}>
              <View style={styles.listMain}>
                <Text style={styles.listTitle}>
                  {entry.action} · {entry.table_affected}
                </Text>
                <Text style={styles.listMeta}>
                  By {entry.username ?? "Unknown account"} · {entry.action_time}
                </Text>
                {entry.details ? (
                  <Text style={styles.listMeta}>{entry.details}</Text>
                ) : null}
              </View>
              <Text style={styles.auditId}>#{entry.log_id}</Text>
            </View>
          ))}
          {!auditEntries.length ? (
            <Text style={styles.listMeta}>No matching audit entries.</Text>
          ) : null}
        </>
      ) : null}

      {workspaceSection === "Manage system records" ? (
        <>
          <Text style={styles.sectionTitle}>Database record counts</Text>
          {(workspace?.system_records ?? []).map((record) => (
            <View key={record.table} style={styles.listCard}>
              <Text style={styles.listTitle}>
                {record.table.replaceAll("_", " ")}
              </Text>
              <Text style={styles.active}>{record.count}</Text>
            </View>
          ))}
        </>
      ) : null}

      {workspaceSection && managedSections[workspaceSection] ? (
        <>
          <Text style={styles.sectionTitle}>Management overview</Text>
          <Text style={styles.sectionDescription}>
            {managedSections[workspaceSection].summary}
          </Text>
          {managedSections[workspaceSection].records.map((record) => {
            const key = `${workspaceSection}:${record}`;
            const reviewed = managedRecords[key];
            return (
              <View key={record} style={styles.listCard}>
                <View style={styles.listMain}>
                  <Text style={styles.listTitle}>{record}</Text>
                  <Text style={styles.listMeta}>
                    Administrator control item
                  </Text>
                </View>
                <TouchableOpacity
                  style={reviewed ? styles.reviewedButton : styles.reviewButton}
                  onPress={() => reviewRecord(workspaceSection, record)}
                >
                  <Text style={styles.reviewButtonText}>
                    {reviewed ? "Reviewed" : "Review"}
                  </Text>
                </TouchableOpacity>
              </View>
            );
          })}
        </>
      ) : null}

      <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
        <Text style={styles.backText}>Back to administrator dashboard</Text>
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
  sectionDescription: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 14,
  },
  actionButton: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 15,
    marginBottom: 10,
  },
  actionButtonText: { fontSize: 15, fontWeight: "800" },
  actionButtonDescription: { fontSize: 13, lineHeight: 18, marginTop: 4 },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 14,
    fontSize: 15,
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
  listCard: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 9,
  },
  listMain: { flex: 1 },
  listTitle: { fontSize: 15, fontWeight: "800", marginBottom: 4 },
  listMeta: { fontSize: 13, lineHeight: 18 },
  active: { fontSize: 12, fontWeight: "800" },
  inactive: { fontSize: 12, fontWeight: "800" },
  tabRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 18 },
  tab: {
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  selectedTab: { borderWidth: 2 },
  tabText: { fontSize: 12, fontWeight: "800" },
  inlineForm: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 14,
  },
  inlineInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 13,
    fontSize: 14,
    flex: 1,
  },
  addButton: { borderWidth: 1, borderRadius: 8, padding: 13 },
  addButtonText: { fontWeight: "800" },
  auditId: { fontSize: 12, fontWeight: "800" },
  reviewButton: {
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  reviewedButton: {
    borderWidth: 2,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  reviewButtonText: { fontSize: 12, fontWeight: "800" },
  backButton: { borderWidth: 1, borderRadius: 8, padding: 15, marginTop: 22 },
  backText: { fontSize: 14, fontWeight: "800", textAlign: "center" },
});
