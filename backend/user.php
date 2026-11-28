<?php
header('Content-Type: application/json');
require 'db.php';

$action = $_POST['action'] ?? '';

if ($action === 'register') {
    $username = $_POST['username'] ?? '';
    $password = $_POST['password'] ?? '';

    if (!$username || !$password) {
        echo json_encode(['error' => 'Preencha todos os campos']);
        exit;
    }

    // Verifica se usuário existe
    $stmt = $pdo->prepare("SELECT id FROM users WHERE username = ?");
    $stmt->execute([$username]);
    if ($stmt->fetch()) {
        echo json_encode(['error' => 'Usuário já existe']);
        exit;
    }

    // Criptografa senha
    $hash = password_hash($password, PASSWORD_DEFAULT);

    $stmt = $pdo->prepare("INSERT INTO users (username, password) VALUES (?, ?)");
    $stmt->execute([$username, $hash]);

    echo json_encode(['success' => 'Usuário registrado']);
    exit;
}

if ($action === 'login') {
    $username = $_POST['username'] ?? '';
    $password = $_POST['password'] ?? '';

    if (!$username || !$password) {
        echo json_encode(['error' => 'Preencha todos os campos']);
        exit;
    }

    $stmt = $pdo->prepare("SELECT id, password FROM users WHERE username = ?");
    $stmt->execute([$username]);
    $user = $stmt->fetch();

    if (!$user || !password_verify($password, $user['password'])) {
        echo json_encode(['error' => 'Usuário ou senha inválidos']);
        exit;
    }

    // Retorna id e username para frontend
    echo json_encode(['success' => 'Login realizado', 'user' => ['id' => $user['id'], 'username' => $username]]);
    exit;
}

echo json_encode(['error' => 'Ação inválida']);