<?php
declare(strict_types=1);
require_once __DIR__ . '/config/database.php';

if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit("Run this script from the command line only.\n");
}
if ($argc < 4) {
    exit("Usage: php create_admin.php <username> <password> <full name>\n");
}
[$script, $username, $password, $fullName] = $argv;
if (strlen($password) < 10) exit("Use a password of at least 10 characters.\n");

$pdo = db();
$check = $pdo->prepare('SELECT user_id FROM users WHERE username = ?');
$check->execute([$username]);
if ($check->fetch()) exit("That username already exists.\n");

$stmt = $pdo->prepare("INSERT INTO users (username,password_hash,full_name,role,is_active) VALUES (?,?,?,?,1)");
$stmt->execute([$username, password_hash($password, PASSWORD_DEFAULT), $fullName, 'Administrator']);
echo "Administrator account created successfully. Keep the password private.\n";
