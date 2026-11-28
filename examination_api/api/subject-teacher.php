<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');

require_once __DIR__ . '/ExaminationAssessmentSystem/backend/config/database.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

function out(int $status, array $data): never
{
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function rows(PDO $pdo, string $sql, array $params = []): array
{
    $statement = $pdo->prepare($sql);
    $statement->execute($params);
    return $statement->fetchAll();
}

function row(PDO $pdo, string $sql, array $params = []): array|false
{
    $statement = $pdo->prepare($sql);
    $statement->execute($params);
    return $statement->fetch();
}

function input(): array
{
    $data = json_decode(file_get_contents('php://input') ?: '', true);
    if (!is_array($data)) {
        out(400, ['error' => 'Request body must be a JSON object.']);
    }
    return $data;
}

function b64url(string $value): string
{
    return rtrim(strtr(base64_encode($value), '+/', '-_'), '=');
}

function unb64url(string $value): string|false
{
    return base64_decode(strtr($value, '-_', '+/'), true);
}

function tokenFor(array $user): string
{
    $head = b64url((string) json_encode(['alg' => 'HS256', 'typ' => 'JWT']));
    $payload = b64url((string) json_encode([
        'sub' => (int) $user['user_id'],
        'exp' => time() + 43200,
    ]));
    $base = $head . '.' . $payload;
    return $base . '.' . b64url(hash_hmac('sha256', $base, $user['password_hash'], true));
}

function auth(PDO $pdo): array
{
    $headers = function_exists('getallheaders') ? getallheaders() : [];
    $header = $_SERVER['HTTP_AUTHORIZATION'] ?? $headers['Authorization'] ?? '';
    if (!preg_match('/^Bearer\s+(.+)$/i', $header, $match)) {
        out(401, ['error' => 'Sign in with an active account.']);
    }
    $parts = explode('.', $match[1]);
    $payload = count($parts) === 3 ? unb64url($parts[1]) : false;
    $claims = $payload === false ? null : json_decode($payload, true);
    if (!is_array($claims) || (int) ($claims['exp'] ?? 0) < time()) {
        out(401, ['error' => 'Session expired. Sign in again.']);
    }
    $user = row(
        $pdo,
        "SELECT u.user_id, u.username, u.password_hash, u.full_name, u.role,
                u.linked_id, u.is_active,
                s.status AS staff_status, s.staff_type, st.status AS student_status
         FROM users u
         LEFT JOIN staff s ON s.staff_id = u.linked_id AND u.role <> 'Student'
         LEFT JOIN students st ON st.student_id = u.linked_id AND u.role = 'Student'
         WHERE u.user_id = :id LIMIT 1",
        ['id' => (int) ($claims['sub'] ?? 0)],
    );
    if (!$user || !(int) $user['is_active']) {
        out(401, ['error' => 'This account is inactive or no longer exists.']);
    }
    $base = $parts[0] . '.' . $parts[1];
    $signature = b64url(hash_hmac('sha256', $base, $user['password_hash'], true));
    if (!hash_equals($signature, $parts[2])) {
        out(401, ['error' => 'Invalid session. Sign in again.']);
    }
    if ($user['role'] === 'Student') {
        if ($user['student_status'] !== 'Active') {
            out(403, ['error' => 'Only active students can sign in.']);
        }
        $user['student_id'] = (int) $user['linked_id'];
        $user['staff_id'] = null;
    } else {
        $user['staff_id'] = $user['linked_id'] === null ? null : (int) $user['linked_id'];
        $user['student_id'] = null;
        if ($user['staff_id'] && $user['staff_status'] !== 'Active') {
            out(403, ['error' => 'This staff account is not active.']);
        }
    }
    return $user;
}

function needRole(array $user, array $roles): void
{
    if (!in_array($user['role'], $roles, true)) {
        out(403, ['error' => 'Your account role cannot perform this action.']);
    }
}

function audit(PDO $pdo, array $user, string $action, string $table, ?int $id, string $details): void
{
    $statement = $pdo->prepare(
        'INSERT INTO audit_log (user_id, action, table_affected, record_id, details)
         VALUES (:user_id, :action, :table_name, :record_id, :details)',
    );
    $statement->execute([
        'user_id' => $user['user_id'],
        'action' => $action,
        'table_name' => $table,
        'record_id' => $id === null ? null : (string) $id,
        'details' => $details,
    ]);
}

function cases(PDO $pdo): array
{
    return $pdo->query(
        "SELECT mc.case_id, mc.offence, mc.penalty, mc.case_date, mc.case_status,
                st.student_id, st.admission_no,
                CONCAT_WS(' ', st.first_name, st.last_name) AS learner,
                ep.paper_id, ep.exam_id, e.exam_name, sub.subject_name,
                c.class_name, c.stream,
                CONCAT_WS(' ', reporter.first_name, reporter.last_name) AS reported_by_name
         FROM malpractice_cases mc
         INNER JOIN students st ON st.student_id = mc.student_id
         INNER JOIN exam_papers ep ON ep.paper_id = mc.paper_id
         INNER JOIN exams e ON e.exam_id = ep.exam_id
         INNER JOIN subjects sub ON sub.subject_id = ep.subject_id
         INNER JOIN classes c ON c.class_id = ep.class_id
         LEFT JOIN staff reporter ON reporter.staff_id = mc.reported_by
         ORDER BY mc.case_status, mc.case_date DESC, mc.case_id DESC",
    )->fetchAll();
}

function adminWorkspace(PDO $pdo): array
{
    $queries = [
        'users' => 'SELECT user_id, username, full_name, role, linked_id, is_active, last_login, created_at FROM users ORDER BY full_name',
        'staff' => 'SELECT staff_id, staff_no, first_name, last_name, gender, phone, email, staff_type, status FROM staff ORDER BY last_name, first_name',
        'students' => 'SELECT s.student_id, s.admission_no, s.first_name, s.last_name, s.date_of_birth, s.gender, s.school_level, s.class_id, s.status, c.class_name, c.stream FROM students s LEFT JOIN classes c ON c.class_id = s.class_id ORDER BY s.last_name, s.first_name',
        'classes' => 'SELECT class_id, class_name, stream, school_level, class_teacher_id, capacity FROM classes ORDER BY school_level, class_name, stream',
        'subjects' => 'SELECT subject_id, subject_code, subject_name, school_level, is_core FROM subjects ORDER BY school_level, subject_name',
        'terms' => 'SELECT term_id, academic_year, term_name, start_date, end_date, is_current FROM terms ORDER BY academic_year DESC, term_id DESC',
        'grading_scales' => 'SELECT grade_id, school_level, grade_symbol, lower_mark, upper_mark, grade_points, comment FROM grading_scales ORDER BY school_level, lower_mark DESC',
        'exams' => 'SELECT exam_id, exam_name, exam_type, term_id, start_date, end_date, weight_percent, status FROM exams ORDER BY start_date DESC',
        'papers' => 'SELECT ep.paper_id, ep.exam_id, ep.subject_id, ep.class_id, ep.paper_no, ep.max_marks, ep.pass_mark, ep.setter_id, e.exam_name, e.status, sub.subject_name, c.class_name, c.stream FROM exam_papers ep JOIN exams e ON e.exam_id=ep.exam_id JOIN subjects sub ON sub.subject_id=ep.subject_id JOIN classes c ON c.class_id=ep.class_id ORDER BY e.start_date DESC, sub.subject_name',
        'timetable' => 'SELECT tt.timetable_id, tt.paper_id, tt.exam_date, tt.start_time, tt.end_time, tt.venue, ep.exam_id, e.exam_name, sub.subject_name, c.class_name, c.stream, CONCAT_WS(" ", s.first_name, s.last_name) AS invigilator_name FROM exam_timetable tt JOIN exam_papers ep ON ep.paper_id=tt.paper_id JOIN exams e ON e.exam_id=ep.exam_id JOIN subjects sub ON sub.subject_id=ep.subject_id JOIN classes c ON c.class_id=ep.class_id LEFT JOIN staff s ON s.staff_id=tt.invigilator_id ORDER BY tt.exam_date, tt.start_time',
        'subject_results' => 'SELECT sr.result_id, sr.student_id, sr.exam_id, sr.subject_id, sr.total_score, sr.subject_position, sr.teacher_comment, st.admission_no, CONCAT_WS(" ", st.first_name, st.last_name) AS learner, e.exam_name, sub.subject_name, gs.grade_symbol FROM subject_results sr JOIN students st ON st.student_id=sr.student_id JOIN exams e ON e.exam_id=sr.exam_id JOIN subjects sub ON sub.subject_id=sr.subject_id LEFT JOIN grading_scales gs ON gs.grade_id=sr.grade_id ORDER BY e.start_date DESC, sub.subject_name',
        'term_results' => 'SELECT tr.term_result_id, tr.student_id, tr.term_id, tr.class_id, tr.total_marks, tr.average_mark, tr.aggregate, tr.division, tr.class_position, tr.class_size, st.admission_no, CONCAT_WS(" ", st.first_name, st.last_name) AS learner, c.class_name, t.academic_year, t.term_name FROM term_results tr JOIN students st ON st.student_id=tr.student_id JOIN classes c ON c.class_id=tr.class_id JOIN terms t ON t.term_id=tr.term_id ORDER BY t.academic_year DESC, t.term_id DESC, c.class_name',
        'report_cards' => 'SELECT rc.report_id, rc.student_id, rc.term_id, rc.class_teacher_comment, rc.head_teacher_comment, rc.is_approved, rc.is_published, rc.issued_date, st.admission_no, CONCAT_WS(" ", st.first_name, st.last_name) AS learner, c.class_name, t.academic_year, t.term_name FROM report_cards rc JOIN students st ON st.student_id=rc.student_id LEFT JOIN classes c ON c.class_id=st.class_id JOIN terms t ON t.term_id=rc.term_id ORDER BY t.academic_year DESC, t.term_id DESC',
        'staff_subjects' => 'SELECT ss.staff_id, ss.subject_id, CONCAT_WS(" ", s.first_name, s.last_name) AS staff_name, sub.subject_name FROM staff_subjects ss JOIN staff s ON s.staff_id=ss.staff_id JOIN subjects sub ON sub.subject_id=ss.subject_id ORDER BY staff_name, sub.subject_name',
    ];
    $data = [];
    foreach ($queries as $key => $sql) {
        $data[$key] = $pdo->query($sql)->fetchAll();
    }
    $data['malpractice_cases'] = cases($pdo);
    $data['system_records'] = [];
    foreach (['users','staff','students','classes','subjects','terms','exams','exam_papers','exam_timetable','marks','subject_results','term_results','report_cards','grading_scales','malpractice_cases','staff_subjects'] as $table) {
        $data['system_records'][] = ['table' => $table, 'count' => (int) $pdo->query("SELECT COUNT(*) FROM `{$table}`")->fetchColumn()];
    }
    return $data;
}

function directorWorkspace(PDO $pdo): array
{
    return [
        'exams' => $pdo->query('SELECT e.exam_id,e.exam_name,e.exam_type,e.term_id,e.start_date,e.end_date,e.weight_percent,e.status,t.academic_year,t.term_name FROM exams e JOIN terms t ON t.term_id=e.term_id ORDER BY e.start_date DESC')->fetchAll(),
        'papers' => $pdo->query("SELECT ep.paper_id,ep.exam_id,e.exam_name,e.status,ep.subject_id,sub.subject_name,ep.class_id,c.class_name,c.stream,ep.paper_no,ep.max_marks,ep.pass_mark,ep.setter_id,(SELECT COUNT(*) FROM students st WHERE st.class_id=ep.class_id AND st.status='Active') AS roster_count,(SELECT COUNT(DISTINCT m.student_id) FROM marks m WHERE m.paper_id=ep.paper_id) AS marks_entered,CONCAT_WS(' ',s.first_name,s.last_name) AS setter_name FROM exam_papers ep JOIN exams e ON e.exam_id=ep.exam_id JOIN subjects sub ON sub.subject_id=ep.subject_id JOIN classes c ON c.class_id=ep.class_id LEFT JOIN staff s ON s.staff_id=ep.setter_id ORDER BY e.start_date DESC,sub.subject_name")->fetchAll(),
        'timetable' => $pdo->query("SELECT tt.timetable_id,tt.paper_id,tt.exam_date,tt.start_time,tt.end_time,tt.venue,ep.exam_id,e.exam_name,sub.subject_name,c.class_name,c.stream,CONCAT_WS(' ',s.first_name,s.last_name) AS invigilator_name FROM exam_timetable tt JOIN exam_papers ep ON ep.paper_id=tt.paper_id JOIN exams e ON e.exam_id=ep.exam_id JOIN subjects sub ON sub.subject_id=ep.subject_id JOIN classes c ON c.class_id=ep.class_id LEFT JOIN staff s ON s.staff_id=tt.invigilator_id ORDER BY tt.exam_date,tt.start_time")->fetchAll(),
        'terms' => $pdo->query('SELECT term_id,academic_year,term_name,is_current FROM terms ORDER BY academic_year DESC,term_id DESC')->fetchAll(),
        'subjects' => $pdo->query('SELECT subject_id,subject_name,subject_code,school_level FROM subjects ORDER BY subject_name')->fetchAll(),
        'classes' => $pdo->query('SELECT class_id,class_name,stream,school_level FROM classes ORDER BY school_level,class_name,stream')->fetchAll(),
        'staff' => $pdo->query("SELECT staff_id,CONCAT_WS(' ',first_name,last_name) AS full_name,staff_type FROM staff WHERE status='Active' ORDER BY last_name,first_name")->fetchAll(),
        'students' => $pdo->query("SELECT student_id,admission_no,CONCAT_WS(' ',first_name,last_name) AS learner,class_id FROM students WHERE status='Active' ORDER BY last_name,first_name")->fetchAll(),
        'results' => $pdo->query("SELECT sr.result_id,sr.total_score,sr.subject_position,sr.teacher_comment,st.admission_no,CONCAT_WS(' ',st.first_name,st.last_name) AS learner,e.exam_name,e.exam_id,sub.subject_name,gs.grade_symbol FROM subject_results sr JOIN students st ON st.student_id=sr.student_id JOIN exams e ON e.exam_id=sr.exam_id JOIN subjects sub ON sub.subject_id=sr.subject_id LEFT JOIN grading_scales gs ON gs.grade_id=sr.grade_id ORDER BY e.start_date DESC,sub.subject_name")->fetchAll(),
        'malpractice_cases' => cases($pdo),
    ];
}

function headWorkspace(PDO $pdo): array
{
    return [
        'reports' => $pdo->query("SELECT rc.report_id,rc.student_id,st.admission_no,CONCAT_WS(' ',st.first_name,st.last_name) AS learner,c.class_name,c.stream,t.term_id,t.academic_year,t.term_name,tr.average_mark,tr.class_position,tr.class_size,rc.class_teacher_comment,rc.head_teacher_comment,rc.is_approved,rc.is_published FROM report_cards rc JOIN students st ON st.student_id=rc.student_id LEFT JOIN classes c ON c.class_id=st.class_id JOIN terms t ON t.term_id=rc.term_id LEFT JOIN term_results tr ON tr.student_id=rc.student_id AND tr.term_id=rc.term_id ORDER BY rc.is_published,t.academic_year DESC,t.term_id DESC")->fetchAll(),
        'staff' => $pdo->query('SELECT staff_id,staff_no,first_name,last_name,gender,phone,email,staff_type,status FROM staff ORDER BY last_name,first_name')->fetchAll(),
        'classes' => $pdo->query("SELECT c.class_id,c.class_name,c.stream,c.school_level,c.class_teacher_id,CONCAT_WS(' ',s.first_name,s.last_name) AS class_teacher_name FROM classes c LEFT JOIN staff s ON s.staff_id=c.class_teacher_id ORDER BY c.school_level,c.class_name")->fetchAll(),
        'subjects' => $pdo->query('SELECT subject_id,subject_code,subject_name,school_level,is_core FROM subjects ORDER BY subject_name')->fetchAll(),
        'subject_assignments' => $pdo->query("SELECT ss.staff_id,ss.subject_id,CONCAT_WS(' ',s.first_name,s.last_name) AS staff_name,sub.subject_name FROM staff_subjects ss JOIN staff s ON s.staff_id=ss.staff_id JOIN subjects sub ON sub.subject_id=ss.subject_id ORDER BY staff_name,sub.subject_name")->fetchAll(),
        'performance' => $pdo->query('SELECT c.class_id,c.class_name,c.stream,COUNT(DISTINCT tr.student_id) AS learners,COUNT(DISTINCT tr.term_id) AS terms_recorded,AVG(tr.average_mark) AS average_mark FROM classes c LEFT JOIN term_results tr ON tr.class_id=c.class_id GROUP BY c.class_id,c.class_name,c.stream ORDER BY c.school_level,c.class_name')->fetchAll(),
    ];
}

function classWorkspace(PDO $pdo, array $user): array
{
    if (!$user['staff_id']) out(403, ['error' => 'Class Teacher access is required.']);
    return ['learners' => rows($pdo, "SELECT c.class_id,c.class_name,c.stream,c.school_level,s.student_id,s.admission_no,CONCAT_WS(' ',s.first_name,s.last_name) AS learner,rc.report_id,t.term_id,t.academic_year,t.term_name,tr.average_mark,tr.class_position,tr.class_size,rc.class_teacher_comment,rc.is_published FROM classes c LEFT JOIN students s ON s.class_id=c.class_id AND s.status='Active' LEFT JOIN report_cards rc ON rc.student_id=s.student_id LEFT JOIN terms t ON t.term_id=rc.term_id LEFT JOIN term_results tr ON tr.student_id=s.student_id AND tr.term_id=rc.term_id WHERE c.class_teacher_id=:staff_id ORDER BY c.class_name,s.last_name,t.academic_year DESC", ['staff_id' => $user['staff_id']])];
}

function teacherWorkspace(PDO $pdo, array $user): array
{
    $wide = in_array($user['role'], ['Administrator','Head Teacher','Director of Studies'], true);
    $papers = rows($pdo, "SELECT ep.paper_id,ep.exam_id,e.exam_name,e.status,ep.subject_id,sub.subject_code,sub.subject_name,ep.class_id,c.class_name,c.stream,c.school_level,ep.paper_no,ep.max_marks,ep.pass_mark FROM exam_papers ep JOIN exams e ON e.exam_id=ep.exam_id JOIN subjects sub ON sub.subject_id=ep.subject_id JOIN classes c ON c.class_id=ep.class_id " . ($wide ? '' : 'WHERE ep.setter_id=:staff_id ') . 'ORDER BY e.start_date DESC,sub.subject_name', $wide ? [] : ['staff_id' => $user['staff_id']]);
    $subjects = [];
    foreach ($papers as &$paper) {
        $paper['students'] = rows($pdo, "SELECT s.student_id,s.admission_no,CONCAT_WS(' ',s.first_name,s.last_name) AS learner,m.score,m.is_absent,gs.grade_symbol FROM students s LEFT JOIN marks m ON m.student_id=s.student_id AND m.paper_id=:paper_id LEFT JOIN grading_scales gs ON gs.grade_id=m.grade_id WHERE s.class_id=:class_id AND s.status='Active' ORDER BY s.last_name,s.first_name", ['paper_id' => $paper['paper_id'], 'class_id' => $paper['class_id']]);
        $paper['grading_scale'] = rows($pdo, 'SELECT grade_symbol,lower_mark,upper_mark,grade_points,comment FROM grading_scales WHERE school_level=:level ORDER BY lower_mark DESC', ['level' => $paper['school_level']]);
        $subjects[(string) $paper['subject_id']] = ['subject_id' => (int) $paper['subject_id'], 'subject_code' => $paper['subject_code'], 'subject_name' => $paper['subject_name'], 'school_level' => $paper['school_level']];
    }
    unset($paper);
    if ($user['role'] === 'Subject Teacher' && $user['staff_id']) {
        foreach (rows($pdo, 'SELECT s.subject_id,s.subject_code,s.subject_name,s.school_level FROM staff_subjects ss JOIN subjects s ON s.subject_id=ss.subject_id WHERE ss.staff_id=:id', ['id' => $user['staff_id']]) as $subject) $subjects[(string) $subject['subject_id']] = $subject;
    }
    $results = rows($pdo, "SELECT sr.result_id,sr.student_id,st.admission_no,CONCAT_WS(' ',st.first_name,st.last_name) AS learner,sr.subject_id,sub.subject_name,sr.exam_id,e.exam_name,sr.total_score,gs.grade_symbol,sr.subject_position,sr.teacher_comment FROM subject_results sr JOIN students st ON st.student_id=sr.student_id JOIN subjects sub ON sub.subject_id=sr.subject_id JOIN exams e ON e.exam_id=sr.exam_id LEFT JOIN grading_scales gs ON gs.grade_id=sr.grade_id " . ($wide ? '' : 'WHERE EXISTS (SELECT 1 FROM exam_papers ep WHERE ep.exam_id=sr.exam_id AND ep.subject_id=sr.subject_id AND ep.setter_id=:staff_id) ') . 'ORDER BY e.start_date DESC,sub.subject_name,st.last_name', $wide ? [] : ['staff_id' => $user['staff_id']]);
    $cases = $user['staff_id'] ? rows($pdo, "SELECT mc.case_id,mc.offence,mc.penalty,mc.case_date,mc.case_status,st.admission_no,CONCAT_WS(' ',st.first_name,st.last_name) AS learner,sub.subject_name,e.exam_name FROM malpractice_cases mc JOIN students st ON st.student_id=mc.student_id JOIN exam_papers ep ON ep.paper_id=mc.paper_id JOIN subjects sub ON sub.subject_id=ep.subject_id JOIN exams e ON e.exam_id=ep.exam_id WHERE mc.reported_by=:id ORDER BY mc.case_date DESC", ['id' => $user['staff_id']]) : [];
    return ['papers' => $papers, 'subjects' => array_values($subjects), 'subject_results' => $results, 'malpractice_cases' => $cases];
}

function studentPortal(PDO $pdo, array $user): array
{
    $student = row($pdo, "SELECT s.student_id,s.admission_no,CONCAT_WS(' ',s.first_name,s.last_name) AS full_name,c.class_name,c.stream,s.school_level FROM students s LEFT JOIN classes c ON c.class_id=s.class_id WHERE s.student_id=:id", ['id' => $user['student_id']]);
    if (!$student) out(404, ['error' => 'Student record not found.']);
    $timetable = rows($pdo, "SELECT tt.timetable_id,e.exam_name,e.exam_type,sub.subject_name,ep.paper_no,tt.exam_date,tt.start_time,tt.end_time,tt.venue,e.status FROM exam_timetable tt JOIN exam_papers ep ON ep.paper_id=tt.paper_id JOIN exams e ON e.exam_id=ep.exam_id JOIN subjects sub ON sub.subject_id=ep.subject_id JOIN students s ON s.class_id=ep.class_id WHERE s.student_id=:id AND e.status<>'Archived' ORDER BY tt.exam_date,tt.start_time", ['id' => $user['student_id']]);
    $reports = rows($pdo, "SELECT rc.report_id,t.term_id,t.academic_year,t.term_name,tr.total_marks,tr.average_mark,tr.aggregate,tr.division,tr.class_position,tr.class_size,rc.class_teacher_comment,rc.head_teacher_comment,rc.next_term_begins,rc.issued_date FROM report_cards rc JOIN terms t ON t.term_id=rc.term_id LEFT JOIN term_results tr ON tr.student_id=rc.student_id AND tr.term_id=rc.term_id WHERE rc.student_id=:id AND rc.is_published=1 ORDER BY t.academic_year DESC,t.term_id DESC", ['id' => $user['student_id']]);
    $results = rows($pdo, "SELECT sr.result_id,t.term_id,t.academic_year,t.term_name,e.exam_name,sub.subject_name,sr.total_score,gs.grade_symbol,sr.subject_position,sr.teacher_comment FROM subject_results sr JOIN exams e ON e.exam_id=sr.exam_id JOIN terms t ON t.term_id=e.term_id JOIN subjects sub ON sub.subject_id=sr.subject_id LEFT JOIN grading_scales gs ON gs.grade_id=sr.grade_id WHERE sr.student_id=:id AND EXISTS (SELECT 1 FROM report_cards rc WHERE rc.student_id=sr.student_id AND rc.term_id=e.term_id AND rc.is_published=1) ORDER BY t.academic_year DESC,e.start_date DESC,sub.subject_name", ['id' => $user['student_id']]);
    return ['student' => $student, 'timetable' => $timetable, 'report_cards' => $reports, 'subject_results' => $results];
}

function saveRecord(PDO $pdo, array $user, array $body): array
{
    needRole($user, ['Administrator']);
    $schemas = [
        'staff' => ['staff_id', ['staff_no','first_name','last_name','gender','phone','email','staff_type','status'], ['staff_no','first_name','last_name','gender','staff_type']],
        'students' => ['student_id', ['admission_no','first_name','last_name','date_of_birth','gender','school_level','class_id','status'], ['admission_no','first_name','last_name','date_of_birth','gender','school_level']],
        'classes' => ['class_id', ['class_name','stream','school_level','class_teacher_id','capacity'], ['class_name','school_level']],
        'subjects' => ['subject_id', ['subject_code','subject_name','school_level','is_core'], ['subject_code','subject_name','school_level']],
        'terms' => ['term_id', ['academic_year','term_name','start_date','end_date','is_current'], ['academic_year','term_name','start_date','end_date']],
        'grading_scales' => ['grade_id', ['school_level','grade_symbol','lower_mark','upper_mark','grade_points','comment'], ['school_level','grade_symbol','lower_mark','upper_mark']],
    ];
    $entity = (string) ($body['entity'] ?? '');
    if (!isset($schemas[$entity])) out(400, ['error' => 'Unsupported system record type.']);
    [$primary, $allowed, $required] = $schemas[$entity];
    $values = [];
    foreach ($allowed as $column) {
        if (!array_key_exists($column, $body)) continue;
        $value = $body[$column];
        if (in_array($column, ['class_id','class_teacher_id','capacity'], true)) {
            $value = $value === '' || $value === null ? null : filter_var($value, FILTER_VALIDATE_INT);
            if ($value === false) out(400, ['error' => "{$column} must be a whole number."]);
        }
        if (in_array($column, ['is_core','is_current'], true)) {
            $value = filter_var($value, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
            if ($value === null) out(400, ['error' => "{$column} must be true or false."]);
            $value = $value ? 1 : 0;
        }
        $values[$column] = is_string($value) ? trim($value) : $value;
    }
    foreach ($required as $column) if (!isset($values[$column]) || $values[$column] === '') out(400, ['error' => "{$column} is required."]);
    $id = filter_var($body['id'] ?? null, FILTER_VALIDATE_INT);
    if ($entity === 'terms' && (isset($values['start_date'], $values['end_date']) && $values['start_date'] > $values['end_date'])) out(400, ['error' => 'The term end date must follow its start date.']);
    if ($entity === 'grading_scales' && isset($values['lower_mark'], $values['upper_mark']) && (float)$values['lower_mark'] > (float)$values['upper_mark']) out(400, ['error' => 'The lower mark cannot exceed the upper mark.']);
    if ($entity === 'terms' && (int)($values['is_current'] ?? 0) === 1) $pdo->exec('UPDATE terms SET is_current=0 WHERE is_current=1');
    if ($id) {
        if (!$values) out(400, ['error' => 'Provide at least one field to update.']);
        $set = implode(',', array_map(static fn(string $key): string => "`{$key}`=:{$key}", array_keys($values)));
        $values['id'] = $id;
        $pdo->prepare("UPDATE `{$entity}` SET {$set},updated_at=NOW() WHERE `{$primary}`=:id")->execute($values);
        $saved = $id;
        $action = 'UPDATE';
    } else {
        $cols = array_keys($values);
        $sql = "INSERT INTO `{$entity}` (`" . implode('`,`', $cols) . '`) VALUES (:' . implode(',:', $cols) . ')';
        $pdo->prepare($sql)->execute($values);
        $saved = (int)$pdo->lastInsertId();
        $action = 'INSERT';
    }
    audit($pdo, $user, $action, $entity, $saved, "{$action} {$entity} record");
    return ['id' => $saved];
}

function assignedPaper(PDO $pdo, array $user, int $paperId): array
{
    $filter = $user['role'] === 'Administrator' ? '' : ' AND ep.setter_id=:staff_id';
    $params = ['paper_id' => $paperId];
    if ($user['role'] !== 'Administrator') $params['staff_id'] = $user['staff_id'];
    $paper = row($pdo, "SELECT ep.paper_id,ep.exam_id,ep.subject_id,ep.class_id,ep.max_marks,ep.pass_mark,e.status,c.school_level FROM exam_papers ep JOIN exams e ON e.exam_id=ep.exam_id JOIN classes c ON c.class_id=ep.class_id WHERE ep.paper_id=:paper_id{$filter} LIMIT 1", $params);
    if (!$paper) out(404, ['error' => 'That paper is not assigned to your account.']);
    return $paper;
}

function saveMarksAction(PDO $pdo, array $user, array $body): array
{
    needRole($user, ['Administrator','Subject Teacher']);
    $paperId = filter_var($body['paper_id'] ?? null, FILTER_VALIDATE_INT);
    $marks = $body['marks'] ?? null;
    if (!$paperId || !is_array($marks) || !$marks) out(400, ['error' => 'Choose a paper and provide learner marks.']);
    $paper = assignedPaper($pdo, $user, $paperId);
    if (!in_array($paper['status'], ['Ongoing','Marking'], true)) out(409, ['error' => 'Marks can only be entered while the exam is ongoing or marking.']);
    $pdo->beginTransaction();
    try {
        $saved = 0;
        $seen = [];
        foreach ($marks as $mark) {
            $studentId = filter_var($mark['student_id'] ?? null, FILTER_VALIDATE_INT);
            $absent = filter_var($mark['is_absent'] ?? false, FILTER_VALIDATE_BOOLEAN);
            if (!$studentId || isset($seen[$studentId])) out(400, ['error' => 'A learner is missing or listed more than once.']);
            $seen[$studentId] = true;
            $student = row($pdo, "SELECT student_id,school_level FROM students WHERE student_id=:id AND class_id=:class_id AND status='Active'", ['id' => $studentId, 'class_id' => $paper['class_id']]);
            if (!$student) out(403, ['error' => 'One or more learners are not in this paper class.']);
            $score = null;
            $gradeId = null;
            if (!$absent) {
                if (!is_numeric($mark['score'] ?? null)) out(400, ['error' => 'Enter a score or record the learner as absent.']);
                $score = (float)$mark['score'];
                if ($score < 0 || $score > (float)$paper['max_marks']) out(400, ['error' => 'A score is outside the paper mark range.']);
                $gradeId = row($pdo, 'SELECT grade_id FROM grading_scales WHERE school_level=:level AND lower_mark<=:score AND upper_mark>=:score ORDER BY lower_mark DESC LIMIT 1', ['level' => $student['school_level'], 'score' => $score])['grade_id'] ?? null;
            }
            $existing = row($pdo, 'SELECT mark_id FROM marks WHERE student_id=:student AND paper_id=:paper ORDER BY mark_id DESC LIMIT 1', ['student' => $studentId, 'paper' => $paperId]);
            $values = ['score' => $score, 'grade' => $gradeId, 'absent' => $absent ? 1 : 0, 'by' => $user['staff_id'], 'student' => $studentId, 'paper' => $paperId];
            if ($existing) {
                $values['id'] = $existing['mark_id'];
                $pdo->prepare('UPDATE marks SET score=:score,grade_id=:grade,is_absent=:absent,entered_by=:by,entered_at=NOW(),updated_at=NOW() WHERE mark_id=:id')->execute($values);
            } else {
                $pdo->prepare('INSERT INTO marks (student_id,paper_id,score,grade_id,is_absent,entered_by,entered_at) VALUES (:student,:paper,:score,:grade,:absent,:by,NOW())')->execute($values);
            }
            $saved++;
        }
        $pdo->commit();
        return ['saved' => $saved];
    } catch (Throwable $error) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        throw $error;
    }
}

function saveSubjectComment(PDO $pdo, array $user, array $body): array
{
    needRole($user, ['Administrator','Subject Teacher']);
    $paperId = filter_var($body['paper_id'] ?? null, FILTER_VALIDATE_INT);
    $studentId = filter_var($body['student_id'] ?? null, FILTER_VALIDATE_INT);
    $comment = trim((string)($body['comment'] ?? ''));
    if (!$paperId || !$studentId || $comment === '' || strlen($comment) > 150) out(400, ['error' => 'Enter a learner and a comment of 1 to 150 characters.']);
    $paper = assignedPaper($pdo, $user, $paperId);
    $student = row($pdo, "SELECT student_id FROM students WHERE student_id=:student AND class_id=:class_id AND status='Active'", ['student' => $studentId, 'class_id' => $paper['class_id']]);
    if (!$student) out(403, ['error' => 'That learner is not in this paper class.']);
    $result = row($pdo, 'SELECT result_id FROM subject_results WHERE student_id=:student AND subject_id=:subject AND exam_id=:exam ORDER BY result_id DESC LIMIT 1', ['student' => $studentId, 'subject' => $paper['subject_id'], 'exam' => $paper['exam_id']]);
    if ($result) $pdo->prepare('UPDATE subject_results SET teacher_comment=:comment,updated_at=NOW() WHERE result_id=:id')->execute(['comment' => $comment, 'id' => $result['result_id']]);
    else $pdo->prepare('INSERT INTO subject_results (student_id,subject_id,exam_id,teacher_comment) VALUES (:student,:subject,:exam,:comment)')->execute(['student' => $studentId, 'subject' => $paper['subject_id'], 'exam' => $paper['exam_id'], 'comment' => $comment]);
    return ['saved' => true];
}

function createMalpractice(PDO $pdo, array $user, array $body, bool $director): array
{
    needRole($user, $director ? ['Administrator','Director of Studies'] : ['Administrator','Subject Teacher']);
    $paperId = filter_var($body['paper_id'] ?? null, FILTER_VALIDATE_INT);
    $studentId = filter_var($body['student_id'] ?? null, FILTER_VALIDATE_INT);
    $offence = trim((string)($body['offence'] ?? ''));
    $penalty = trim((string)($body['penalty'] ?? ''));
    if (!$paperId || !$studentId || $offence === '' || strlen($offence) > 200 || strlen($penalty) > 150) out(400, ['error' => 'Choose a learner and paper, then enter offence details.']);
    $paper = $director ? row($pdo, 'SELECT paper_id,class_id FROM exam_papers WHERE paper_id=:id', ['id' => $paperId]) : assignedPaper($pdo, $user, $paperId);
    if (!$paper || !row($pdo, "SELECT student_id FROM students WHERE student_id=:student AND class_id=:class_id AND status='Active'", ['student' => $studentId, 'class_id' => $paper['class_id']])) out(400, ['error' => 'That learner is not in the selected paper class.']);
    $pdo->prepare('INSERT INTO malpractice_cases (student_id,paper_id,offence,reported_by,penalty,case_date) VALUES (:student,:paper,:offence,:staff,:penalty,CURRENT_DATE())')->execute(['student' => $studentId, 'paper' => $paperId, 'offence' => $offence, 'staff' => $user['staff_id'], 'penalty' => $penalty ?: null]);
    $id = (int)$pdo->lastInsertId();
    audit($pdo, $user, 'INSERT', 'malpractice_cases', $id, 'Reported malpractice incident');
    return ['case_id' => $id];
}

function saveReportComment(PDO $pdo, array $user, array $body): array
{
    needRole($user, ['Class Teacher']);
    $student = filter_var($body['student_id'] ?? null, FILTER_VALIDATE_INT);
    $term = filter_var($body['term_id'] ?? null, FILTER_VALIDATE_INT);
    $comment = trim((string)($body['comment'] ?? ''));
    if (!$student || !$term || $comment === '' || strlen($comment) > 255) out(400, ['error' => 'Select a learner and term, then enter a comment up to 255 characters.']);
    $report = row($pdo, "SELECT rc.report_id FROM report_cards rc JOIN students st ON st.student_id=rc.student_id JOIN classes c ON c.class_id=st.class_id WHERE rc.student_id=:student AND rc.term_id=:term AND rc.is_published=0 AND c.class_teacher_id=:staff LIMIT 1", ['student' => $student, 'term' => $term, 'staff' => $user['staff_id']]);
    if (!$report) out(403, ['error' => 'No unpublished report card is assigned to this learner and term.']);
    $pdo->prepare('UPDATE report_cards SET class_teacher_comment=:comment,updated_at=NOW() WHERE report_id=:id')->execute(['comment' => $comment, 'id' => $report['report_id']]);
    audit($pdo, $user, 'UPDATE', 'report_cards', (int)$report['report_id'], 'Updated class teacher comment');
    return ['saved' => true];
}

try {
    $action = (string)($_GET['action'] ?? '');
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    if ($action === 'health' && $method === 'GET') {
        db()->query('SELECT 1');
        out(200, ['status' => 'ok']);
    }
    if (!in_array($method, ['GET','POST'], true)) out(405, ['error' => 'Method not allowed.']);
    $pdo = db();
    if ($action === 'login' && $method === 'POST') {
        $body = input();
        $username = trim((string)($body['username'] ?? ''));
        $password = (string)($body['password'] ?? '');
        $role = (string)($body['role'] ?? '');
        if ($username === '' || $password === '' || $role === '') out(400, ['error' => 'Enter your username, password, and role.']);
        $user = row($pdo, "SELECT u.user_id,u.username,u.password_hash,u.full_name,u.role,u.linked_id,u.is_active,s.status AS staff_status,st.status AS student_status,st.admission_no FROM users u LEFT JOIN staff s ON s.staff_id=u.linked_id AND u.role<>'Student' LEFT JOIN students st ON st.student_id=u.linked_id AND u.role='Student' WHERE u.username=:username LIMIT 1", ['username' => $username]);
        if (!$user || !(int)$user['is_active'] || !password_verify($password, $user['password_hash']) || $user['role'] !== $role) out(401, ['error' => 'Invalid database credentials for the selected role.']);
        if ($role === 'Student' && $user['student_status'] !== 'Active') out(403, ['error' => 'Only active students can sign in.']);
        if ($role !== 'Student' && $user['linked_id'] !== null && $user['staff_status'] !== 'Active') out(403, ['error' => 'This staff account is not active.']);
        $token = tokenFor($user);
        $userData = [
            'username' => $user['username'],
            'full_name' => $user['full_name'],
            'role' => $user['role'],
        ];
        if ($role === 'Student') {
            $userData['student_id'] = (int)$user['linked_id'];
            $userData['admission_no'] = $user['admission_no'];
        } else {
            $userData['staff_id'] = $user['linked_id'] === null ? null : (int)$user['linked_id'];
        }
        $pdo->prepare('UPDATE users SET last_login=NOW() WHERE user_id=:id')->execute(['id' => $user['user_id']]);
        audit($pdo, $user, 'LOGIN', 'users', (int)$user['user_id'], 'User logged in');
        out(200, ['token' => $token, 'user' => $userData]);
    }
    $user = auth($pdo);
    if ($user['role'] === 'Student') {
        if ($method !== 'GET' || $action !== 'student-portal') out(403, ['error' => 'Students can only view their timetable and published results.']);
        out(200, studentPortal($pdo, $user));
    }
    if (str_starts_with($action, 'admin-')) needRole($user, ['Administrator']);
    if ($method === 'GET') {
        if ($action === 'workspace') out(200, teacherWorkspace($pdo, $user));
        if ($action === 'student-portal') out(403, ['error' => 'Student access is required.']);
        if ($action === 'admin-workspace') out(200, adminWorkspace($pdo));
        if ($action === 'director-workspace') {
            needRole($user, ['Administrator','Director of Studies']);
            out(200, directorWorkspace($pdo));
        }
        if ($action === 'head-teacher-workspace') {
            needRole($user, ['Administrator','Head Teacher']);
            out(200, headWorkspace($pdo));
        }
        if ($action === 'class-teacher-workspace') {
            needRole($user, ['Class Teacher']);
            out(200, classWorkspace($pdo, $user));
        }
        if ($action === 'admin-audit') {
            $filter = (string)($_GET['filter'] ?? 'All');
            if (!in_array($filter, ['All','LOGIN','INSERT','UPDATE','DELETE','ACCESS'], true)) out(400, ['error' => 'Invalid audit-log filter.']);
            $where = $filter === 'All' ? '' : 'WHERE a.action=:action';
            $entries = rows($pdo, "SELECT a.log_id,a.action,a.table_affected,a.record_id,a.details,a.action_time,u.username FROM audit_log a LEFT JOIN users u ON u.user_id=a.user_id {$where} ORDER BY a.action_time DESC,a.log_id DESC LIMIT 500", $filter === 'All' ? [] : ['action' => $filter]);
            out(200, ['entries' => $entries]);
        }
        out(404, ['error' => 'Unknown action.']);
    }

    $body = input();
    if ($action === 'admin-save-record') out(200, saveRecord($pdo, $user, $body));
    if ($action === 'admin-save-user') {
        needRole($user, ['Administrator']);
        $username = trim((string)($body['username'] ?? ''));
        $name = trim((string)($body['full_name'] ?? ''));
        $password = (string)($body['password'] ?? '');
        $role = (string)($body['role'] ?? '');
        $linkedId = isset($body['linked_id']) ? filter_var($body['linked_id'], FILTER_VALIDATE_INT) : null;
        $roles = ['Administrator','Head Teacher','Director of Studies','Subject Teacher','Class Teacher','Student'];
        if ($username === '' || $name === '' || strlen($password) < 8 || !in_array($role, $roles, true)) out(400, ['error' => 'Enter a username, full name, valid role, and password of at least 8 characters.']);
        if (in_array($role, ['Director of Studies','Subject Teacher','Class Teacher'], true) && !$linkedId) out(400, ['error' => 'Link staff accounts to an existing staff record.']);
        if ($role === 'Student' && !$linkedId) out(400, ['error' => 'Link the account to a student record.']);
        if ($role === 'Student' && !row($pdo, "SELECT student_id FROM students WHERE student_id=:id AND status='Active'", ['id' => $linkedId])) out(400, ['error' => 'Select an active student record.']);
        if ($role !== 'Student' && $linkedId && !row($pdo, "SELECT staff_id FROM staff WHERE staff_id=:id AND status='Active'", ['id' => $linkedId])) out(400, ['error' => 'Select an active staff record.']);
        $pdo->prepare('INSERT INTO users (username,password_hash,full_name,role,linked_id) VALUES (:username,:hash,:name,:role,:linked)')->execute(['username' => $username, 'hash' => password_hash($password, PASSWORD_DEFAULT), 'name' => $name, 'role' => $role, 'linked' => $linkedId]);
        $id = (int)$pdo->lastInsertId();
        audit($pdo, $user, 'INSERT', 'users', $id, 'Created user account');
        out(201, ['user_id' => $id]);
    }
    if ($action === 'admin-toggle-user') {
        needRole($user, ['Administrator']);
        $id = filter_var($body['user_id'] ?? null, FILTER_VALIDATE_INT);
        $active = filter_var($body['is_active'] ?? null, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
        if (!$id || $active === null) out(400, ['error' => 'Choose an account and valid access state.']);
        $pdo->prepare('UPDATE users SET is_active=:active,updated_at=NOW() WHERE user_id=:id')->execute(['active' => $active ? 1 : 0, 'id' => $id]);
        audit($pdo, $user, 'ACCESS', 'users', $id, $active ? 'Activated account' : 'Deactivated account');
        out(200, ['updated' => true]);
    }
    if ($action === 'admin-reset-password') {
        needRole($user, ['Administrator']);
        $id = filter_var($body['user_id'] ?? null, FILTER_VALIDATE_INT);
        $password = (string)($body['password'] ?? '');
        if (!$id || strlen($password) < 10 || strlen($password) > 255) {
            out(400, ['error' => 'Choose an account and enter a password between 10 and 255 characters.']);
        }
        $target = row($pdo, 'SELECT username FROM users WHERE user_id=:id LIMIT 1', ['id' => $id]);
        if (!$target) out(404, ['error' => 'The selected account does not exist.']);
        $pdo->prepare('UPDATE users SET password_hash=:hash,updated_at=NOW() WHERE user_id=:id')->execute([
            'hash' => password_hash($password, PASSWORD_DEFAULT),
            'id' => $id,
        ]);
        audit($pdo, $user, 'UPDATE', 'users', $id, 'Administrator reset password for ' . $target['username']);
        out(200, ['updated' => true]);
    }
    if ($action === 'save-marks') out(200, saveMarksAction($pdo, $user, $body));
    if ($action === 'save-comment') out(200, saveSubjectComment($pdo, $user, $body));
    if ($action === 'report-malpractice') out(201, createMalpractice($pdo, $user, $body, false));
    if ($action === 'director-report-malpractice') out(201, createMalpractice($pdo, $user, $body, true));
    if ($action === 'class-teacher-save-comment') out(200, saveReportComment($pdo, $user, $body));

    if (in_array($action, ['director-create-exam','director-create-paper','director-create-timetable','director-update-exam','director-resolve-malpractice'], true)) {
        needRole($user, ['Administrator','Director of Studies']);
        if ($action === 'director-create-exam') {
            $term = filter_var($body['term_id'] ?? null, FILTER_VALIDATE_INT);
            $name = trim((string)($body['exam_name'] ?? ''));
            $type = (string)($body['exam_type'] ?? '');
            $start = (string)($body['start_date'] ?? '');
            $end = (string)($body['end_date'] ?? '');
            $weight = filter_var($body['weight_percent'] ?? 100, FILTER_VALIDATE_FLOAT);
            if (!$term || $name === '' || !in_array($type, ['Continuous Assessment','Beginning of Term','Mid Term','End of Term','Mock','National'], true) || !$start || !$end || $start > $end || $weight === false || $weight <= 0 || $weight > 100) out(400, ['error' => 'Enter valid examination details and dates.']);
            $pdo->prepare('INSERT INTO exams (exam_name,exam_type,term_id,start_date,end_date,weight_percent) VALUES (:name,:type,:term,:start,:end,:weight)')->execute(['name' => $name, 'type' => $type, 'term' => $term, 'start' => $start, 'end' => $end, 'weight' => $weight]);
            $id = (int)$pdo->lastInsertId();
            audit($pdo, $user, 'INSERT', 'exams', $id, 'Created examination');
            out(201, ['exam_id' => $id]);
        }
        if ($action === 'director-create-paper') {
            $exam = filter_var($body['exam_id'] ?? null, FILTER_VALIDATE_INT);
            $subject = filter_var($body['subject_id'] ?? null, FILTER_VALIDATE_INT);
            $class = filter_var($body['class_id'] ?? null, FILTER_VALIDATE_INT);
            $setter = empty($body['setter_id']) ? null : filter_var($body['setter_id'], FILTER_VALIDATE_INT);
            $max = filter_var($body['max_marks'] ?? null, FILTER_VALIDATE_FLOAT);
            $pass = ($body['pass_mark'] ?? null) === null || $body['pass_mark'] === '' ? null : filter_var($body['pass_mark'], FILTER_VALIDATE_FLOAT);
            if (!$exam || !$subject || !$class || $max === false || $max <= 0 || ($pass !== null && ($pass === false || $pass < 0 || $pass > $max))) out(400, ['error' => 'Choose an exam, subject, class, and valid mark range.']);
            $pdo->prepare('INSERT INTO exam_papers (exam_id,subject_id,class_id,paper_no,max_marks,pass_mark,setter_id) VALUES (:exam,:subject,:class,:paper_no,:max,:pass,:setter)')->execute(['exam' => $exam, 'subject' => $subject, 'class' => $class, 'paper_no' => trim((string)($body['paper_no'] ?? '')) ?: null, 'max' => $max, 'pass' => $pass, 'setter' => $setter]);
            $id = (int)$pdo->lastInsertId();
            audit($pdo, $user, 'INSERT', 'exam_papers', $id, 'Created examination paper');
            out(201, ['paper_id' => $id]);
        }
        if ($action === 'director-create-timetable') {
            $paper = filter_var($body['paper_id'] ?? null, FILTER_VALIDATE_INT);
            $date = (string)($body['exam_date'] ?? '');
            $start = (string)($body['start_time'] ?? '');
            $end = (string)($body['end_time'] ?? '');
            $invigilator = empty($body['invigilator_id']) ? null : filter_var($body['invigilator_id'], FILTER_VALIDATE_INT);
            if (!$paper || !$date || !$start || !$end || $start >= $end) out(400, ['error' => 'Enter a paper, date, and valid start/end times.']);
            $pdo->prepare('INSERT INTO exam_timetable (paper_id,exam_date,start_time,end_time,venue,invigilator_id) VALUES (:paper,:date,:start,:end,:venue,:invigilator)')->execute(['paper' => $paper, 'date' => $date, 'start' => $start, 'end' => $end, 'venue' => trim((string)($body['venue'] ?? '')) ?: null, 'invigilator' => $invigilator]);
            $id = (int)$pdo->lastInsertId();
            audit($pdo, $user, 'INSERT', 'exam_timetable', $id, 'Scheduled examination paper');
            out(201, ['timetable_id' => $id]);
        }
        if ($action === 'director-update-exam') {
            $id = filter_var($body['exam_id'] ?? null, FILTER_VALIDATE_INT);
            $status = (string)($body['status'] ?? '');
            $current = $id ? row($pdo, 'SELECT status FROM exams WHERE exam_id=:id', ['id' => $id]) : false;
            $next = ['Planned' => 'Ongoing', 'Ongoing' => 'Marking', 'Marking' => 'Published'];
            if (!$current || ($next[$current['status']] ?? null) !== $status) out(409, ['error' => 'Advance exams from Planned to Ongoing, Marking, then Published.']);
            if ($status === 'Published') {
                if (!(int)row($pdo, 'SELECT COUNT(*) AS n FROM exam_papers WHERE exam_id=:id', ['id' => $id])['n']) out(409, ['error' => 'Add at least one paper before publishing.']);
                $missing = row($pdo, "SELECT COUNT(*) AS n FROM exam_papers ep JOIN students st ON st.class_id=ep.class_id AND st.status='Active' LEFT JOIN marks m ON m.paper_id=ep.paper_id AND m.student_id=st.student_id WHERE ep.exam_id=:id AND (m.mark_id IS NULL OR (m.score IS NULL AND m.is_absent=0))", ['id' => $id]);
                if ((int)$missing['n'] > 0) out(409, ['error' => 'Every active learner needs a mark or absence record before publishing.']);
            }
            $pdo->prepare('UPDATE exams SET status=:status,updated_at=NOW() WHERE exam_id=:id')->execute(['status' => $status, 'id' => $id]);
            audit($pdo, $user, 'UPDATE', 'exams', $id, 'Changed exam status to ' . $status);
            out(200, ['status' => $status]);
        }
        $id = filter_var($body['case_id'] ?? null, FILTER_VALIDATE_INT);
        if (!$id) out(400, ['error' => 'Select a malpractice case.']);
        $update = $pdo->prepare("UPDATE malpractice_cases SET case_status='Resolved',updated_at=NOW() WHERE case_id=:id AND case_status='Open'");
        $update->execute(['id' => $id]);
        if (!$update->rowCount()) out(409, ['error' => 'Case is already resolved or does not exist.']);
        audit($pdo, $user, 'UPDATE', 'malpractice_cases', $id, 'Resolved malpractice case');
        out(200, ['resolved' => true]);
    }

    if (in_array($action, ['head-teacher-approve-report','head-teacher-publish-report','head-teacher-create-staff','head-teacher-set-staff-status','head-teacher-assign-class','head-teacher-assign-subject'], true)) {
        needRole($user, ['Administrator','Head Teacher']);
        if ($action === 'head-teacher-approve-report' || $action === 'head-teacher-publish-report') {
            $id = filter_var($body['report_id'] ?? null, FILTER_VALIDATE_INT);
            if (!$id) out(400, ['error' => 'Select a valid report card.']);
            if ($action === 'head-teacher-approve-report') {
                $ready = row($pdo, 'SELECT rc.report_id FROM report_cards rc JOIN term_results tr ON tr.student_id=rc.student_id AND tr.term_id=rc.term_id WHERE rc.report_id=:id AND rc.is_approved=0 AND rc.is_published=0', ['id' => $id]);
                if (!$ready) out(409, ['error' => 'The report needs term results and must not already be approved or published.']);
                $pdo->prepare('UPDATE report_cards SET is_approved=1,updated_at=NOW() WHERE report_id=:id')->execute(['id' => $id]);
                audit($pdo, $user, 'UPDATE', 'report_cards', $id, 'Approved report results');
                out(200, ['approved' => true]);
            }
            $ready = row($pdo, 'SELECT rc.report_id FROM report_cards rc JOIN term_results tr ON tr.student_id=rc.student_id AND tr.term_id=rc.term_id WHERE rc.report_id=:id AND rc.is_approved=1 AND rc.is_published=0', ['id' => $id]);
            if (!$ready) out(409, ['error' => 'Approve this report and ensure term results exist before publishing.']);
            $pdo->prepare('UPDATE report_cards SET is_published=1,issued_date=CURDATE(),updated_at=NOW() WHERE report_id=:id')->execute(['id' => $id]);
            audit($pdo, $user, 'UPDATE', 'report_cards', $id, 'Published report card');
            out(200, ['published' => true]);
        }
        if ($action === 'head-teacher-create-staff') {
            $body['entity'] = 'staff';
            out(201, saveRecord($pdo, $user, $body));
        }
        if ($action === 'head-teacher-set-staff-status') {
            $id = filter_var($body['staff_id'] ?? null, FILTER_VALIDATE_INT);
            $status = (string)($body['status'] ?? '');
            if (!$id || !in_array($status, ['Active','On Leave','Suspended','Exited'], true)) out(400, ['error' => 'Choose a staff member and valid status.']);
            $pdo->prepare('UPDATE staff SET status=:status,updated_at=NOW() WHERE staff_id=:id')->execute(['status' => $status, 'id' => $id]);
            audit($pdo, $user, 'UPDATE', 'staff', $id, 'Changed staff status');
            out(200, ['updated' => true]);
        }
        if ($action === 'head-teacher-assign-class') {
            $class = filter_var($body['class_id'] ?? null, FILTER_VALIDATE_INT);
            $staff = empty($body['staff_id']) ? null : filter_var($body['staff_id'], FILTER_VALIDATE_INT);
            if (!$class || $staff === false) out(400, ['error' => 'Choose a valid class and staff member.']);
            if ($staff && !row($pdo, "SELECT staff_id FROM staff WHERE staff_id=:id AND staff_type='Teaching' AND status='Active'", ['id' => $staff])) out(400, ['error' => 'Class teachers must be active Teaching staff.']);
            $pdo->prepare('UPDATE classes SET class_teacher_id=:staff,updated_at=NOW() WHERE class_id=:class')->execute(['staff' => $staff, 'class' => $class]);
            audit($pdo, $user, 'UPDATE', 'classes', $class, 'Updated class teacher assignment');
            out(200, ['updated' => true]);
        }
        $staff = filter_var($body['staff_id'] ?? null, FILTER_VALIDATE_INT);
        $subject = filter_var($body['subject_id'] ?? null, FILTER_VALIDATE_INT);
        $assigned = filter_var($body['assigned'] ?? null, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
        if (!$staff || !$subject || $assigned === null) out(400, ['error' => 'Choose a teacher, subject, and assignment action.']);
        if (!row($pdo, "SELECT staff_id FROM staff WHERE staff_id=:id AND staff_type='Teaching' AND status='Active'", ['id' => $staff])) out(400, ['error' => 'Subjects can only be assigned to active Teaching staff.']);
        if ($assigned) $pdo->prepare('INSERT IGNORE INTO staff_subjects (staff_id,subject_id) VALUES (:staff,:subject)')->execute(['staff' => $staff, 'subject' => $subject]);
        else $pdo->prepare('DELETE FROM staff_subjects WHERE staff_id=:staff AND subject_id=:subject')->execute(['staff' => $staff, 'subject' => $subject]);
        audit($pdo, $user, $assigned ? 'INSERT' : 'DELETE', 'staff_subjects', $staff, 'Changed subject assignment');
        out(200, ['assigned' => $assigned]);
    }
    out(404, ['error' => 'Unknown action.']);
} catch (Throwable $error) {
    error_log($error->getMessage());
    out(500, ['error' => 'Database request failed. Check the API and database configuration.']);
}
