<?php
/**
 * Format currency to PHP (Philippine Peso) format
 */
function formatCurrency($amount) {
    return '₱' . number_format($amount, 2);
}

/**
 * Sanitize output
 */
function h($string) {
    return htmlspecialchars($string, ENT_QUOTES, 'UTF-8');
}

/**
 * Get dashboard status
 */
function getDashboardStats() {
    global $pdo;
    
    // Today's Sales
    $today = date('Y-m-d');
    $stmt = $pdo->prepare("SELECT SUM(total_amount) as total FROM sales WHERE DATE(created_at) = ?");
    $stmt->execute([$today]);
    $todaySales = $stmt->fetch()['total'] ?? 0;

    // Monthly Sales
    $month = date('Y-m');
    $stmt = $pdo->prepare("SELECT SUM(total_amount) as total FROM sales WHERE DATE_FORMAT(created_at, '%Y-%m') = ?");
    $stmt->execute([$month]);
    $monthSales = $stmt->fetch()['total'] ?? 0;

    // Active Products
    $stmt = $pdo->query("SELECT COUNT(*) as count FROM products WHERE status = 'active'");
    $activeProducts = $stmt->fetch()['count'] ?? 0;

    // Total Orders Today
    $stmt = $pdo->prepare("SELECT COUNT(*) as count FROM sales WHERE DATE(created_at) = ?");
    $stmt->execute([$today]);
    $totalOrders = $stmt->fetch()['count'] ?? 0;

    return [
        'todaySales' => $todaySales,
        'monthSales' => $monthSales,
        'activeProducts' => $activeProducts,
        'totalOrders' => $totalOrders
    ];
}
?>
