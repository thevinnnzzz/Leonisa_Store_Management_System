<?php
require_once '../includes/auth.php';
require_once '../includes/config.php';
require_once '../includes/functions.php';

// Ensure user is logged in
if (!isset($_SESSION['user_id'])) {
    header('Content-Type: application/json');
    echo json_encode(['success' => false, 'error' => 'Unauthorized']);
    exit;
}

$current_user_id = $_SESSION['user_id'];
$action = $_POST['action'] ?? $_GET['action'] ?? '';

header('Content-Type: application/json');

try {
    switch ($action) {
        case 'send_message':
            $receiver_id = (int)$_POST['receiver_id'];
            $message = trim($_POST['message'] ?? '');
            $file_path = null;
            $file_name = null;
            
            // Handle file upload
            if (isset($_FILES['file']) && $_FILES['file']['error'] === UPLOAD_ERR_OK) {
                $file = $_FILES['file'];
                $ext = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
                $allowed = ['pdf', 'xlsx', 'xls'];
                
                if (!in_array($ext, $allowed)) {
                    echo json_encode(['success' => false, 'error' => 'Allowed formats: PDF, Excel only.']);
                    break;
                }
                
                if ($file['size'] > 10 * 1024 * 1024) { // 10MB
                    echo json_encode(['success' => false, 'error' => 'File size must be less than 10MB.']);
                    break;
                }
                
                $upload_dir = '../uploads/chat/';
                if (!is_dir($upload_dir)) mkdir($upload_dir, 0777, true);
                
                $file_name = $file['name'];
                $safe_name = bin2hex(random_bytes(8)) . '.' . $ext;
                $file_path = 'uploads/chat/' . $safe_name;
                
                if (!move_uploaded_file($file['tmp_name'], '../' . $file_path)) {
                    echo json_encode(['success' => false, 'error' => 'Failed to save uploaded file.']);
                    break;
                }
            }

            if (empty($message) && !$file_path) {
                echo json_encode(['success' => false, 'error' => 'Message or file is required']);
                break;
            }

            $stmt = $pdo->prepare("INSERT INTO messages (sender_id, receiver_id, message, file_path, file_name) VALUES (?, ?, ?, ?, ?)");
            $stmt->execute([$current_user_id, $receiver_id, $message, $file_path, $file_name]);
            
            echo json_encode(['success' => true]);
            break;

        case 'fetch_messages':
            $contact_id = (int)$_GET['contact_id'];
            $last_id = (int)($_GET['last_id'] ?? 0);

            // Mark visible messages as read
            $stmt = $pdo->prepare("UPDATE messages SET is_read = 1 WHERE sender_id = ? AND receiver_id = ? AND is_read = 0");
            $stmt->execute([$contact_id, $current_user_id]);

            $stmt = $pdo->prepare("SELECT * FROM messages 
                                    WHERE ((sender_id = ? AND receiver_id = ?) 
                                    OR (sender_id = ? AND receiver_id = ?)) 
                                    AND id > ? 
                                    ORDER BY created_at ASC");
            $stmt->execute([$current_user_id, $contact_id, $contact_id, $current_user_id, $last_id]);
            $messages = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            echo json_encode(['success' => true, 'messages' => $messages]);
            break;

        case 'fetch_contacts':
            $stmt = $pdo->prepare("
                SELECT u.id, u.username, u.role,
                (SELECT COUNT(*) FROM messages WHERE sender_id = u.id AND receiver_id = ? AND is_read = 0) as unread_count,
                (SELECT message FROM messages 
                 WHERE (sender_id = u.id AND receiver_id = ?) OR (sender_id = ? AND receiver_id = u.id)
                 ORDER BY created_at DESC LIMIT 1) as last_message,
                (SELECT created_at FROM messages 
                 WHERE (sender_id = u.id AND receiver_id = ?) OR (sender_id = ? AND receiver_id = u.id)
                 ORDER BY created_at DESC LIMIT 1) as last_message_time
                FROM users u 
                WHERE u.id != ?
                ORDER BY last_message_time DESC
            ");
            $stmt->execute([$current_user_id, $current_user_id, $current_user_id, $current_user_id, $current_user_id, $current_user_id]);
            $contacts = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            echo json_encode(['success' => true, 'contacts' => $contacts]);
            break;

        default:
            echo json_encode(['success' => false, 'error' => 'Invalid action']);
    }
} catch (Exception $e) {
    echo json_encode(['success' => false, 'error' => $e->getMessage()]);
}
