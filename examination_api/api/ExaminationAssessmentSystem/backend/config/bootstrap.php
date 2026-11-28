<?php
declare(strict_types=1);

require_once __DIR__ . '/database.php';

$allowedOrigin = $_SERVER['HTTP_ORIGIN'] ?? '';
$allowed = ['http://localhost:5173', 'http://127.0.0.1:5173'];
if (in_array($allowedOrigin, $allowed, true)) {
    header("Access-Control-Allow-Origin: {$allowedOrigin}");
    header('Access-Control-Allow-Credentials: true');
    header('Vary: Origin');
}
header('Access-Control-Allow-Headers: Content-Type, X-Requested-With');
header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
header('Content-Type: application/json; charset=utf-8');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if (session_status() !== PHP_SESSION_ACTIVE) {
    session_set_cookie_params([
        'httponly' => true,
        'samesite' => 'Lax',
        'secure' => (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off'),
    ]);
    session_start();
}

function json_out(array $data, int $status = 200): never {
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

function request_data(): array {
    $raw = file_get_contents('php://input');
    if (!$raw) return $_POST;
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : $_POST;
}

function current_user(): ?array {
    return $_SESSION['user'] ?? null;
}

function require_auth(): array {
    $user = current_user();
    if (!$user) json_out(['error' => 'Authentication required. Please log in.'], 401);
    return $user;
}

function require_roles(array $roles): array {
    $user = require_auth();
    if (!in_array($user['role'], $roles, true)) {
        json_out(['error' => 'You do not have permission to perform this action.'], 403);
    }
    return $user;
}

function audit(PDO $pdo, ?int $userId, string $action, string $table, ?string $recordId, ?string $details = null): void {
    try {
        $stmt = $pdo->prepare('INSERT INTO audit_log (user_id, action, table_affected, record_id, details) VALUES (?, ?, ?, ?, ?)');
        $stmt->execute([$userId, $action, $table, $recordId, $details]);
    } catch (Throwable $e) {
        // Audit logging must not expose internal database details to API clients.
    }
}
