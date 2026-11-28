<?php
header('Content-Type: application/json');
require 'db.php';

$user_id = $_POST['user_id'] ?? null;
$time = $_POST['time'] ?? null;

if (!$user_id || !$time) {
    echo json_encode(['error' => 'Parâmetros inválidos']);
    exit;
}

$time = floatval($time);

$stmt = $pdo->prepare("INSERT INTO results (user_id, time_seconds) VALUES (?, ?)");
$stmt->execute([$user_id, $time]);

echo json_encode(['success' => 'Resultado salvo']);