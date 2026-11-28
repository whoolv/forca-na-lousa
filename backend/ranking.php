<?php
header('Content-Type: application/json');
require 'db.php';

$stmt = $pdo->query("
    SELECT u.username, AVG(r.time_seconds) as avg_time
    FROM results r
    JOIN users u ON u.id = r.user_id
    GROUP BY u.id
    ORDER BY avg_time ASC
    LIMIT 3
");

$ranking = $stmt->fetchAll();

echo json_encode($ranking);