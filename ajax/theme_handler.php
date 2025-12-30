<?php
/**
 * AJAX handler for theme preference
 * Saves user's theme choice to session
 */

session_start();

header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(['success' => false, 'message' => 'Invalid request method']);
    exit;
}

$theme = $_POST['theme'] ?? '';

// Validate theme value
if (!in_array($theme, ['light', 'dark'])) {
    echo json_encode(['success' => false, 'message' => 'Invalid theme value']);
    exit;
}

// Save to session
$_SESSION['theme'] = $theme;

echo json_encode(['success' => true, 'theme' => $theme]);
