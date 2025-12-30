<?php
include 'includes/header.php';
$stats = getDashboardStats();
?>

<div class="mb-8">
    <h1 class="text-3xl font-black text-text-light dark:text-text-dark tracking-tight leading-none mb-2">Business Dashboard</h1>
    <p class="text-gray-500 dark:text-gray-400 font-medium">Welcome back, <span class="text-primary font-bold"><?php echo h($_SESSION['username']); ?></span>. Here's your store's performance.</p>
</div>

<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
    <div class="bg-card-light dark:bg-card-dark p-6 rounded-2xl border border-border-light dark:border-border-dark shadow-sm hover:shadow-md transition-shadow">
        <div class="text-[0.65rem] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-1 text-center lg:text-left">TODAY'S SALES</div>
        <div class="text-2xl font-black text-text-light dark:text-text-dark text-center lg:text-left"><?php echo formatCurrency($stats['todaySales']); ?></div>
        <div class="mt-4 flex items-center justify-center lg:justify-start gap-1 text-emerald-500 dark:text-emerald-400 font-bold text-xs bg-emerald-50 dark:bg-emerald-500/10 px-2 py-1 rounded-lg w-fit">
            <i data-lucide="trending-up" class="w-3 h-3"></i>
            <span>Daily Target</span>
        </div>
    </div>
    <div class="bg-card-light dark:bg-card-dark p-6 rounded-2xl border border-border-light dark:border-border-dark shadow-sm hover:shadow-md transition-shadow">
        <div class="text-[0.65rem] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-1 text-center lg:text-left">MONTHLY SALES</div>
        <div class="text-2xl font-black text-text-light dark:text-text-dark text-center lg:text-left"><?php echo formatCurrency($stats['monthSales']); ?></div>
        <div class="mt-4 flex items-center justify-center lg:justify-start gap-1 text-primary font-bold text-xs bg-indigo-50 dark:bg-primary/10 px-2 py-1 rounded-lg w-fit">
            <i data-lucide="activity" class="w-3 h-3"></i>
            <span>Projected Growth</span>
        </div>
    </div>
    <div class="bg-card-light dark:bg-card-dark p-6 rounded-2xl border border-border-light dark:border-border-dark shadow-sm hover:shadow-md transition-shadow">
        <div class="text-[0.65rem] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-1 text-center lg:text-left">ACTIVE PRODUCTS</div>
        <div class="text-2xl font-black text-text-light dark:text-text-dark text-center lg:text-left"><?php echo number_format($stats['activeProducts']); ?></div>
        <div class="mt-4 flex items-center justify-center lg:justify-start gap-1 text-gray-500 dark:text-gray-400 font-bold text-xs bg-gray-50 dark:bg-gray-800 px-2 py-1 rounded-lg w-fit">
            <i data-lucide="package" class="w-3 h-3"></i>
            <span>Stocking Items</span>
        </div>
    </div>
    <div class="bg-card-light dark:bg-card-dark p-6 rounded-2xl border border-border-light dark:border-border-dark shadow-sm hover:shadow-md transition-shadow">
        <div class="text-[0.65rem] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-1 text-center lg:text-left">TOTAL ORDERS</div>
        <div class="text-2xl font-black text-text-light dark:text-text-dark text-center lg:text-left"><?php echo number_format($stats['totalOrders']); ?></div>
        <div class="mt-4 flex items-center justify-center lg:justify-start gap-1 text-amber-500 dark:text-amber-400 font-bold text-xs bg-amber-50 dark:bg-amber-500/10 px-2 py-1 rounded-lg w-fit">
            <i data-lucide="shopping-bag" class="w-3 h-3"></i>
            <span>Transactions Today</span>
        </div>
    </div>
</div>

<div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
    <div class="lg:col-span-2 bg-card-light dark:bg-card-dark rounded-2xl border border-border-light dark:border-border-dark shadow-sm overflow-hidden">
        <div class="p-6 border-b border-border-light dark:border-border-dark flex justify-between items-center bg-gray-50/50 dark:bg-gray-800/25">
            <h3 class="font-black text-lg text-text-light dark:text-text-dark">Recent Transactions</h3>
            <a href="sales.php" class="text-primary hover:text-primary-hover font-bold text-sm transition-colors flex items-center gap-1">
                <span>View All</span>
                <i data-lucide="chevron-right" class="w-4 h-4"></i>
            </a>
        </div>
        <div class="overflow-x-auto">
            <table class="w-full">
                <thead class="bg-gray-50 dark:bg-gray-800">
                    <tr>
                        <th class="px-6 py-4 text-left text-[0.65rem] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest">ORDER ID</th>
                        <th class="px-6 py-4 text-left text-[0.65rem] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest">DATE</th>
                        <th class="px-6 py-4 text-left text-[0.65rem] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest">ITEMS</th>
                        <th class="px-6 py-4 text-left text-[0.65rem] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest">TOTAL</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-border-light dark:divide-border-dark">
                    <?php
                    $stmt = $pdo->query("SELECT s.*, (SELECT COUNT(*) FROM sale_items WHERE sale_id = s.id) as item_count 
                                         FROM sales s ORDER BY created_at DESC LIMIT 5");
                    $recentSales = $stmt->fetchAll();
                    if (empty($recentSales)): ?>
                        <tr>
                            <td colspan="4" class="text-center text-gray-400 dark:text-gray-500 py-12 italic">No recent transactions found.</td>
                        </tr>
                    <?php else:
                        foreach ($recentSales as $sale): ?>
                            <tr class="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                                <td class="px-6 py-4 font-bold text-text-light dark:text-text-dark">#<?php echo $sale['id']; ?></td>
                                <td class="px-6 py-4 text-sm text-gray-500 dark:text-gray-400"><?php echo date('M d, Y H:i', strtotime($sale['created_at'])); ?></td>
                                <td class="px-6 py-4 text-sm text-gray-500 dark:text-gray-400"><?php echo $sale['item_count']; ?> items</td>
                                <td class="px-6 py-4 font-black text-primary"><?php echo formatCurrency($sale['total_amount']); ?></td>
                            </tr>
                        <?php endforeach;
                    endif; ?>
                </tbody>
            </table>
        </div>
    </div>

    <div class="bg-card-light dark:bg-card-dark p-8 rounded-2xl border border-border-light dark:border-border-dark shadow-sm">
        <h3 class="font-black text-lg text-text-light dark:text-text-dark mb-6">Quick Actions</h3>
        <div class="flex flex-col gap-4">
            <a href="logbook.php" class="flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover text-white py-4 rounded-xl font-extrabold transition-all shadow-lg shadow-primary/25 active:scale-[0.98]">
                <i data-lucide="shopping-cart" class="w-5 h-5"></i>
                <span>New Sale</span>
            </a>
            <a href="inventory.php" class="flex items-center justify-center gap-2 bg-indigo-50 dark:bg-primary/10 hover:bg-indigo-100 dark:hover:bg-primary/20 text-primary py-4 rounded-xl font-extrabold transition-all active:scale-[0.98]">
                <i data-lucide="package" class="w-5 h-5"></i>
                <span>Add Product</span>
            </a>
            <a href="cash.php" class="flex items-center justify-center gap-2 bg-rose-50 dark:bg-rose-500/10 hover:bg-rose-100 dark:hover:bg-rose-500/20 text-rose-500 py-4 rounded-xl font-extrabold transition-all active:scale-[0.98]">
                <i data-lucide="dollar-sign" class="w-5 h-5"></i>
                <span>Cash Count</span>
            </a>
        </div>
    </div>
</div>

<?php include 'includes/footer.php'; ?>
