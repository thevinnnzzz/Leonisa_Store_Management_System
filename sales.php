<?php
include 'includes/header.php';

$stmt = $pdo->query("SELECT s.*, u.username, 
                    (SELECT GROUP_CONCAT(CONCAT(p.name, ' (x', si.quantity, ')') SEPARATOR ', ') 
                     FROM sale_items si JOIN products p ON si.product_id = p.id 
                     WHERE si.sale_id = s.id) as item_details
                    FROM sales s 
                    JOIN users u ON s.created_by = u.id 
                    ORDER BY s.created_at DESC");
$sales = $stmt->fetchAll();
?>

<div class="space-y-8 animate-in fade-in duration-500 pb-20">
    <div>
        <h1 class="text-3xl font-black text-text-light dark:text-text-dark tracking-tight leading-none mb-2">Sales History</h1>
        <p class="text-gray-500 dark:text-gray-400 font-medium">Review all historical transactions and order details for Leonisa's Store.</p>
    </div>

    <div class="bg-card-light dark:bg-card-dark rounded-[2.5rem] shadow-sm border border-border-light dark:border-border-dark overflow-hidden transition-colors">
        <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
                <thead class="bg-gray-50 dark:bg-gray-800">
                    <tr class="text-gray-400 dark:text-gray-500 text-[0.65rem] font-black uppercase tracking-widest border-b border-border-light dark:border-border-dark">
                        <th class="px-8 py-5">Order ID</th>
                        <th class="px-8 py-5">Date & Time</th>
                        <th class="px-8 py-5">Cashier</th>
                        <th class="px-8 py-5">Items Sold</th>
                        <th class="px-8 py-5 text-right">Total Amount</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-border-light dark:divide-border-dark">
                    <?php if (empty($sales)): ?>
                        <tr>
                            <td colspan="5" class="py-24 text-center text-gray-400 dark:text-gray-500 font-medium italic">No transactions found in history.</td>
                        </tr>
                    <?php else:
                        foreach ($sales as $sale): ?>
                            <tr class="hover:bg-indigo-50/30 dark:hover:bg-indigo-900/10 transition-colors group">
                                <td class="px-8 py-6">
                                    <span class="text-[0.65rem] font-black text-gray-300 dark:text-gray-600 uppercase tracking-tighter">#</span>
                                    <span class="font-black text-gray-500 dark:text-gray-400 tracking-tight text-lg"><?php echo $sale['id']; ?></span>
                                </td>
                                <td class="px-8 py-6">
                                    <div class="font-bold text-gray-900 dark:text-white text-sm leading-tight"><?php echo date('M d, Y', strtotime($sale['created_at'])); ?></div>
                                    <div class="text-[0.65rem] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest mt-1"><?php echo date('H:i:s', strtotime($sale['created_at'])); ?></div>
                                </td>
                                <td class="px-8 py-6">
                                    <div class="flex items-center gap-3">
                                        <div class="w-8 h-8 bg-indigo-50 dark:bg-indigo-900/40 rounded-lg flex items-center justify-center text-primary dark:text-indigo-300 font-black text-[0.65rem] shadow-sm">
                                            <?php echo strtoupper(substr($sale['username'], 0, 1)); ?>
                                        </div>
                                        <span class="font-bold text-gray-700 dark:text-gray-300 text-sm"><?php echo h($sale['username']); ?></span>
                                    </div>
                                </td>
                                <td class="px-8 py-6">
                                    <div class="max-w-[300px] text-xs font-medium text-gray-500 dark:text-gray-400 leading-relaxed truncate group-hover:block transition-all" title="<?php echo h($sale['item_details']); ?>">
                                        <?php echo h($sale['item_details']); ?>
                                    </div>
                                </td>
                                <td class="px-8 py-6 text-right">
                                    <div class="font-black text-primary dark:text-indigo-400 text-xl tracking-tighter">
                                        <?php echo formatCurrency($sale['total_amount']); ?>
                                    </div>
                                </td>
                            </tr>
                        <?php endforeach;
                    endif; ?>
                </tbody>
            </table>
        </div>
    </div>
</div>

<?php include 'includes/footer.php'; ?>
