<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/bootstrap.php';

try {
    $pdo = db();
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    $action = $_GET['action'] ?? '';
    $user = current_user();

    if ($action === 'login' && $method === 'POST') {
        $data = request_data();
        $username = trim((string)($data['username'] ?? ''));
        $password = (string)($data['password'] ?? '');
        if ($username === '' || $password === '') json_out(['error' => 'Enter username and password.'], 422);

        $stmt = $pdo->prepare('SELECT user_id, username, password_hash, full_name, role, is_active FROM users WHERE username = ? LIMIT 1');
        $stmt->execute([$username]);
        $row = $stmt->fetch();
        if (!$row || !(int)$row['is_active'] || !password_verify($password, $row['password_hash'])) {
            json_out(['error' => 'Invalid login details or inactive account.'], 401);
        }
        session_regenerate_id(true);
        unset($row['password_hash']);
        $_SESSION['user'] = $row;
        $pdo->prepare('UPDATE users SET last_login = NOW() WHERE user_id = ?')->execute([$row['user_id']]);
        audit($pdo, (int)$row['user_id'], 'LOGIN', 'users', (string)$row['user_id'], 'User logged in');
        json_out(['user' => $row]);
    }

    if ($action === 'logout' && $method === 'POST') {
        if ($user) audit($pdo, (int)$user['user_id'], 'LOGOUT', 'users', (string)$user['user_id'], 'User logged out');
        $_SESSION = [];
        if (ini_get('session.use_cookies')) {
            $params = session_get_cookie_params();
            setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'], $params['secure'], $params['httponly']);
        }
        session_destroy();
        json_out(['message' => 'Logged out.']);
    }

    if ($action === 'me' && $method === 'GET') {
        json_out(['user' => require_auth()]);
    }

    $user = require_auth();

    if ($action === 'dashboard' && $method === 'GET') {
        $counts = [];
        foreach (['students','staff','classes','subjects','exams','exam_papers','marks','report_cards'] as $table) {
            $counts[$table] = (int)$pdo->query("SELECT COUNT(*) FROM `$table`")->fetchColumn();
        }
        $counts['active_students'] = (int)$pdo->query("SELECT COUNT(*) FROM students WHERE status='Active'")->fetchColumn();
        $counts['published_reports'] = (int)$pdo->query("SELECT COUNT(*) FROM report_cards WHERE is_published=1")->fetchColumn();
        $recent = $pdo->query("SELECT action, table_affected, record_id, details, action_time FROM audit_log ORDER BY action_time DESC LIMIT 8")->fetchAll();
        json_out(['counts' => $counts, 'recent_activity' => $recent]);
    }

    // Resource allowlist: only these tables and columns can be accessed through the generic CRUD API.
    $resources = [
      'users' => ['table'=>'users','pk'=>'user_id','roles'=>['Administrator'],'columns'=>['username','password_hash','full_name','role','linked_id','is_active'],'required'=>['username','full_name','role']],
      'staff' => ['table'=>'staff','pk'=>'staff_id','roles'=>['Administrator'],'columns'=>['staff_no','first_name','last_name','gender','phone','email','staff_type','status'],'required'=>['staff_no','first_name','last_name','gender','staff_type']],
      'students' => ['table'=>'students','pk'=>'student_id','roles'=>['Administrator','Director of Studies','Class Teacher'],'columns'=>['admission_no','first_name','last_name','date_of_birth','gender','school_level','class_id','status'],'required'=>['admission_no','first_name','last_name','date_of_birth','gender','school_level']],
      'classes' => ['table'=>'classes','pk'=>'class_id','roles'=>['Administrator','Director of Studies'],'columns'=>['class_name','stream','school_level','class_teacher_id','capacity'],'required'=>['class_name','school_level']],
      'subjects' => ['table'=>'subjects','pk'=>'subject_id','roles'=>['Administrator','Director of Studies'],'columns'=>['subject_code','subject_name','school_level','is_core'],'required'=>['subject_code','subject_name','school_level']],
      'terms' => ['table'=>'terms','pk'=>'term_id','roles'=>['Administrator','Director of Studies'],'columns'=>['academic_year','term_name','start_date','end_date','is_current'],'required'=>['academic_year','term_name','start_date','end_date']],
      'grading_scales' => ['table'=>'grading_scales','pk'=>'grade_id','roles'=>['Administrator','Director of Studies'],'columns'=>['school_level','grade_symbol','lower_mark','upper_mark','grade_points','comment'],'required'=>['school_level','grade_symbol','lower_mark','upper_mark']],
      'exams' => ['table'=>'exams','pk'=>'exam_id','roles'=>['Administrator','Director of Studies'],'columns'=>['exam_name','exam_type','term_id','start_date','end_date','weight_percent','status'],'required'=>['exam_name','exam_type','term_id','start_date','end_date']],
      'exam_papers' => ['table'=>'exam_papers','pk'=>'paper_id','roles'=>['Administrator','Director of Studies'],'columns'=>['exam_id','subject_id','class_id','paper_no','max_marks','pass_mark','setter_id'],'required'=>['exam_id','subject_id','class_id','max_marks']],
      'exam_timetable' => ['table'=>'exam_timetable','pk'=>'timetable_id','roles'=>['Administrator','Director of Studies'],'columns'=>['paper_id','exam_date','start_time','end_time','venue','invigilator_id'],'required'=>['paper_id','exam_date','start_time','end_time']],
      'marks' => ['table'=>'marks','pk'=>'mark_id','roles'=>['Administrator','Director of Studies','Subject Teacher'],'columns'=>['student_id','paper_id','score','grade_id','is_absent','entered_by'],'required'=>['student_id','paper_id']],
      'subject_results' => ['table'=>'subject_results','pk'=>'result_id','roles'=>['Administrator','Director of Studies','Subject Teacher','Class Teacher','Head Teacher'],'columns'=>['student_id','subject_id','exam_id','total_score','grade_id','subject_position','teacher_comment'],'required'=>['student_id','subject_id','exam_id']],
      'term_results' => ['table'=>'term_results','pk'=>'term_result_id','roles'=>['Administrator','Director of Studies','Class Teacher','Head Teacher'],'columns'=>['student_id','term_id','class_id','total_marks','average_mark','aggregate','division','class_position','class_size'],'required'=>['student_id','term_id','class_id']],
      'report_cards' => ['table'=>'report_cards','pk'=>'report_id','roles'=>['Administrator','Class Teacher','Head Teacher'],'columns'=>['student_id','term_id','class_teacher_comment','head_teacher_comment','next_term_begins','issued_date','is_published'],'required'=>['student_id','term_id']],
      'malpractice_cases' => ['table'=>'malpractice_cases','pk'=>'case_id','roles'=>['Administrator','Director of Studies','Subject Teacher','Head Teacher'],'columns'=>['student_id','paper_id','offence','reported_by','penalty','case_date'],'required'=>['student_id','paper_id','offence','case_date']],
      'audit_log' => ['table'=>'audit_log','pk'=>'log_id','roles'=>['Administrator','Head Teacher'],'columns'=>[],'required'=>[]],
    ];

    $resource = $_GET['resource'] ?? '';
    if (!isset($resources[$resource])) json_out(['error'=>'Unknown API action or resource.'], 404);
    $cfg = $resources[$resource];
    if (!in_array($user['role'], $cfg['roles'], true)) json_out(['error'=>'Your role cannot access this module.'], 403);

    $table = $cfg['table']; $pk = $cfg['pk'];
    if ($method === 'GET') {
        $id = $_GET['id'] ?? null;
        if ($id !== null) {
            $stmt = $pdo->prepare("SELECT * FROM `$table` WHERE `$pk` = ?");
            $stmt->execute([$id]);
            $record = $stmt->fetch();
            if (!$record) json_out(['error'=>'Record not found.'], 404);
            if ($resource === 'users') unset($record['password_hash']);
            json_out(['data'=>$record]);
        }
        $limit = max(1, min(500, (int)($_GET['limit'] ?? 200)));
        $stmt = $pdo->query("SELECT * FROM `$table` ORDER BY `$pk` DESC LIMIT {$limit}");
        $records = $stmt->fetchAll();
        if ($resource === 'users') {
            foreach ($records as &$record) unset($record['password_hash']);
            unset($record);
        }
        json_out(['data'=>$records]);
    }

    if ($resource === 'audit_log') json_out(['error'=>'Audit logs are read-only.'], 405);

    if ($method === 'POST') {
        $data = request_data();
        $payload = [];
        foreach ($cfg['columns'] as $col) {
            if (array_key_exists($col, $data)) $payload[$col] = $data[$col] === '' ? null : $data[$col];
        }
        foreach ($cfg['required'] as $col) {
            if (!isset($payload[$col]) || $payload[$col] === '') json_out(['error'=>"The field {$col} is required."], 422);
        }
        if ($resource === 'users' && !empty($payload['password_hash'])) {
            $payload['password_hash'] = password_hash((string)$payload['password_hash'], PASSWORD_DEFAULT);
        } elseif ($resource === 'users') {
            json_out(['error'=>'A password is required when creating a user.'], 422);
        }
        if ($resource === 'marks') {
            $payload['entered_by'] = $user['user_id'] ?? null;
            if (!empty($payload['is_absent'])) $payload['score'] = null;
        }
        if (!$payload) json_out(['error'=>'No valid fields were supplied.'], 422);
        $cols = array_keys($payload);
        $quoted = array_map(fn($c)=>"`{$c}`", $cols);
        $sql = "INSERT INTO `$table` (".implode(',', $quoted).") VALUES (".implode(',', array_fill(0,count($cols),'?')).")";
        $stmt = $pdo->prepare($sql); $stmt->execute(array_values($payload));
        $id = (string)$pdo->lastInsertId();
        audit($pdo, (int)$user['user_id'], 'CREATE', $table, $id, 'Record created');
        json_out(['message'=>'Record created successfully.','id'=>$id], 201);
    }

    if ($method === 'PUT' || $method === 'PATCH') {
        $id = $_GET['id'] ?? null;
        if (!$id) json_out(['error'=>'Record ID is required.'], 422);
        $data = request_data(); $payload = [];
        foreach ($cfg['columns'] as $col) {
            if (array_key_exists($col, $data)) $payload[$col] = $data[$col] === '' ? null : $data[$col];
        }
        if ($resource === 'users' && isset($payload['password_hash'])) {
            if ($payload['password_hash'] === null || $payload['password_hash'] === '') {
                unset($payload['password_hash']); // Blank password means keep the existing password.
            } else {
                $payload['password_hash'] = password_hash((string)$payload['password_hash'], PASSWORD_DEFAULT);
            }
        }
        if ($resource === 'marks') {
            $payload['entered_by'] = $user['user_id'] ?? null;
            if (!empty($payload['is_absent'])) $payload['score'] = null;
        }
        if (!$payload) json_out(['error'=>'No editable fields were supplied.'], 422);
        $sets = array_map(fn($c)=>"`{$c}` = ?", array_keys($payload));
        $stmt = $pdo->prepare("UPDATE `$table` SET ".implode(',', $sets)." WHERE `$pk` = ?");
        $stmt->execute([...array_values($payload), $id]);
        audit($pdo, (int)$user['user_id'], 'UPDATE', $table, (string)$id, 'Record updated');
        json_out(['message'=>'Record updated successfully.']);
    }

    if ($method === 'DELETE') {
        if (!in_array($user['role'], ['Administrator'], true)) json_out(['error'=>'Only an Administrator can delete records.'], 403);
        $id = $_GET['id'] ?? null;
        if (!$id) json_out(['error'=>'Record ID is required.'], 422);
        $stmt = $pdo->prepare("DELETE FROM `$table` WHERE `$pk` = ?");
        $stmt->execute([$id]);
        audit($pdo, (int)$user['user_id'], 'DELETE', $table, (string)$id, 'Record deleted');
        json_out(['message'=>'Record deleted successfully.']);
    }

    json_out(['error'=>'Method not allowed.'], 405);
} catch (PDOException $e) {
    $message = 'Database operation failed. Check required fields, foreign keys and unique values.';
    json_out(['error'=>$message], 400);
} catch (Throwable $e) {
    json_out(['error'=>'Server error. Check the PHP/Apache error log for details.'], 500);
}
