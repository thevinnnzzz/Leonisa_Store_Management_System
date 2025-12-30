<?php
include 'includes/header.php';

$message = "";
$today = date('Y-m-d');

// Handle Cash Save
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['save_cash'])) {
    $denoms = [
        'p1000', 'p500', 'p200', 'p100', 'p50', 'p20', 'p10', 'p5', 'p1', 'cents'
    ];
    
    $funds_denoms = [];
    foreach ($denoms as $d) $funds_denoms[$d] = (int)($_POST['funds_'.$d] ?? 0);
    $funds_total = (float)$_POST['funds_total'];

    $coh_denoms = [];
    foreach ($denoms as $d) $coh_denoms[$d] = (int)($_POST['coh_'.$d] ?? 0);
    $coh_total = (float)$_POST['coh_total'];

    $net_coh = (float)$_POST['net_coh'];
    $total_ros = (float)$_POST['total_ros'];
    $variance = (float)$_POST['variance'];

    try {
        $stmt = $pdo->prepare("INSERT INTO cash_logs (date, funds_denominations, funds_total, coh_denominations, coh_total, net_coh, total_ros, variance, created_by) 
                               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) 
                               ON DUPLICATE KEY UPDATE 
                               funds_denominations = VALUES(funds_denominations), funds_total = VALUES(funds_total), 
                               coh_denominations = VALUES(coh_denominations), coh_total = VALUES(coh_total), 
                               net_coh = VALUES(net_coh), total_ros = VALUES(total_ros), variance = VALUES(variance)");
        $stmt->execute([
            $today, 
            json_encode($funds_denoms), $funds_total, 
            json_encode($coh_denoms), $coh_total, 
            $net_coh, $total_ros, $variance, 
            $_SESSION['user_id']
        ]);
        $message = "Cash log saved successfully for " . $today;
    } catch (Exception $e) {
        $message = "Error: " . $e->getMessage();
    }
}

// Fetch today's log if exists
$stmt = $pdo->prepare("SELECT * FROM cash_logs WHERE date = ?");
$stmt->execute([$today]);
$log = $stmt->fetch();

$funds = $log ? json_decode($log['funds_denominations'], true) : [];
$coh = $log ? json_decode($log['coh_denominations'], true) : [];

// Fetch today's sales for ROS
$stmt = $pdo->prepare("SELECT SUM(total_amount) as total FROM sales WHERE DATE(created_at) = ?");
$stmt->execute([$today]);
$today_ros = $stmt->fetch()['total'] ?? 0;
?>

<div class="space-y-8 animate-in fade-in duration-500">
    <div>
        <h1 class="text-3xl font-black text-text-light dark:text-text-dark tracking-tight leading-none mb-2">Cash Desk Management</h1>
        <p class="text-gray-500 dark:text-gray-400 font-medium">Verify daily cash on hand and calculate variances for Leonisa's Store.</p>
    </div>

    <?php if ($message): ?>
        <div class="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-500/20 text-emerald-700 dark:text-emerald-400 font-bold flex items-center gap-3">
            <i data-lucide="check-circle" class="w-5 h-5"></i>
            <?php echo h($message); ?>
        </div>
    <?php endif; ?>

    <form method="POST" id="cash-form" class="space-y-8">
        <input type="hidden" name="total_ros" id="total_ros" value="<?php echo $today_ros; ?>">
        
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <!-- Beginning Funds -->
            <div class="bg-card-light dark:bg-card-dark rounded-[2.5rem] shadow-sm border border-border-light dark:border-border-dark overflow-hidden transition-colors p-8">
                <div class="flex items-center gap-3 mb-8">
                    <div class="w-12 h-12 bg-indigo-50 dark:bg-indigo-900/30 rounded-xl flex items-center justify-center text-primary dark:text-indigo-400">
                        <i data-lucide="wallet" class="w-6 h-6"></i>
                    </div>
                    <h3 class="text-xl font-black text-text-light dark:text-text-dark tracking-tight leading-none">Beginning Funds</h3>
                </div>
                
                <div class="overflow-hidden border border-border-light dark:border-border-dark rounded-2xl">
                    <table class="w-full text-left text-sm">
                        <thead class="bg-gray-50 dark:bg-gray-800">
                            <tr class="text-gray-400 dark:text-gray-500 text-[0.65rem] font-black uppercase tracking-widest border-b border-border-light dark:border-border-dark">
                                <th class="px-6 py-4">Denomination</th>
                                <th class="px-6 py-4 text-center">Qty</th>
                                <th class="px-6 py-4 text-right">Subtotal</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-border-light dark:divide-border-dark">
                            <?php 
                            $values = ['p1000'=>1000, 'p500'=>500, 'p200'=>200, 'p100'=>100, 'p50'=>50, 'p20'=>20, 'p10'=>10, 'p5'=>5, 'p1'=>1, 'cents'=>0.01];
                            foreach ($values as $key => $val): ?>
                                <tr class="hover:bg-gray-50/50 dark:hover:bg-gray-800/20 transition-colors">
                                    <td class="px-6 py-4 font-bold text-gray-500 dark:text-gray-400 uppercase tracking-tighter"><?php echo strtoupper($key); ?> (<?php echo $val; ?>)</td>
                                    <td class="px-6 py-4">
                                        <input type="number" name="funds_<?php echo $key; ?>" 
                                            class="w-20 mx-auto px-3 py-2 bg-white dark:bg-gray-900 border border-border-light dark:border-gray-700 rounded-xl text-center font-bold text-gray-900 dark:text-white focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none fund-qty" 
                                            data-val="<?php echo $val; ?>" value="<?php echo $funds[$key] ?? 0; ?>">
                                    </td>
                                    <td class="px-6 py-4 text-right font-black text-primary dark:text-indigo-400 fund-subtotal">₱0.00</td>
                                </tr>
                            <?php endforeach; ?>
                        </tbody>
                    </table>
                </div>
                
                <div class="mt-8 flex justify-end items-center gap-4">
                    <span class="text-[0.65rem] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest">Calculated Balance</span>
                    <div class="text-3xl font-black text-text-light dark:text-text-dark tracking-tighter" id="funds-total-display">₱0.00</div>
                    <input type="hidden" name="funds_total" id="funds_total_input" value="0">
                </div>
            </div>

            <!-- Cash on Hand -->
            <div class="bg-card-light dark:bg-card-dark rounded-[2.5rem] shadow-sm border border-border-light dark:border-border-dark overflow-hidden transition-colors p-8">
                <div class="flex items-center gap-3 mb-8">
                    <div class="w-12 h-12 bg-indigo-50 dark:bg-indigo-900/30 rounded-xl flex items-center justify-center text-primary dark:text-indigo-400">
                        <i data-lucide="banknote" class="w-6 h-6"></i>
                    </div>
                    <h3 class="text-xl font-black text-text-light dark:text-text-dark tracking-tight leading-none">Cash on Hand</h3>
                </div>
                
                <div class="overflow-hidden border border-border-light dark:border-border-dark rounded-2xl">
                    <table class="w-full text-left text-sm">
                        <thead class="bg-gray-50 dark:bg-gray-800">
                            <tr class="text-gray-400 dark:text-gray-500 text-[0.65rem] font-black uppercase tracking-widest border-b border-border-light dark:border-border-dark">
                                <th class="px-6 py-4">Denomination</th>
                                <th class="px-6 py-4 text-center">Qty</th>
                                <th class="px-6 py-4 text-right">Subtotal</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-border-light dark:divide-border-dark">
                            <?php foreach ($values as $key => $val): ?>
                                <tr class="hover:bg-gray-50/50 dark:hover:bg-gray-800/20 transition-colors">
                                    <td class="px-6 py-4 font-bold text-gray-500 dark:text-gray-400 uppercase tracking-tighter"><?php echo strtoupper($key); ?> (<?php echo $val; ?>)</td>
                                    <td class="px-6 py-4">
                                        <input type="number" name="coh_<?php echo $key; ?>" 
                                            class="w-20 mx-auto px-3 py-2 bg-white dark:bg-gray-900 border border-border-light dark:border-gray-700 rounded-xl text-center font-bold text-gray-900 dark:text-white focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none coh-qty" 
                                            data-val="<?php echo $val; ?>" value="<?php echo $coh[$key] ?? 0; ?>">
                                    </td>
                                    <td class="px-6 py-4 text-right font-black text-primary dark:text-indigo-400 coh-subtotal">₱0.00</td>
                                </tr>
                            <?php endforeach; ?>
                        </tbody>
                    </table>
                </div>
                
                <div class="mt-8 flex justify-end items-center gap-4">
                    <span class="text-[0.65rem] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest">Calculated Balance</span>
                    <div class="text-3xl font-black text-text-light dark:text-text-dark tracking-tighter" id="coh-total-display">₱0.00</div>
                    <input type="hidden" name="coh_total" id="coh_total_input" value="0">
                </div>
            </div>
        </div>

        <!-- Summary Box -->
        <div class="bg-card-light dark:bg-card-dark rounded-[2.5rem] shadow-sm border border-border-light dark:border-border-dark overflow-hidden transition-colors p-10">
            <div class="flex items-center gap-3 mb-10">
                <div class="w-14 h-14 bg-primary rounded-[1.25rem] flex items-center justify-center text-white shadow-lg shadow-primary/20">
                    <i data-lucide="bar-chart-3" class="w-7 h-7"></i>
                </div>
                <div>
                    <h3 class="text-2xl font-black text-text-light dark:text-text-dark tracking-tight leading-none mb-1">Variance Analysis</h3>
                    <p class="text-[0.65rem] font-black text-gray-400 uppercase tracking-widest">Final Report for <?php echo date('F j, Y', strtotime($today)); ?></p>
                </div>
            </div>
            
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
                <div class="space-y-2">
                    <p class="text-[0.65rem] font-black text-gray-400 uppercase tracking-widest">Net Cash On Hand</p>
                    <div class="text-2xl font-black text-text-light dark:text-white tracking-tighter" id="net-coh-display">₱0.00</div>
                    <input type="hidden" name="net_coh" id="net_coh_input" value="0">
                </div>
                <div class="space-y-2">
                    <p class="text-[0.65rem] font-black text-gray-400 uppercase tracking-widest">Total ROS (Sales)</p>
                    <div class="text-2xl font-black text-text-light dark:text-white tracking-tighter"><?php echo formatCurrency($today_ros); ?></div>
                </div>
                <div class="space-y-2">
                    <p class="text-[0.65rem] font-black text-gray-400 uppercase tracking-widest">Variance</p>
                    <div class="text-2xl font-black transition-colors tracking-tighter" id="variance-display">₱0.00</div>
                    <input type="hidden" name="variance" id="variance_input" value="0">
                </div>
                <div class="flex items-center lg:justify-end">
                    <button type="submit" name="save_cash" class="w-full lg:w-auto px-10 py-5 bg-primary hover:bg-primary-hover text-white rounded-[1.5rem] font-black shadow-2xl shadow-primary/25 transition-all text-lg active:scale-[0.98] flex items-center justify-center gap-3">
                        <i data-lucide="save" class="w-6 h-6"></i>
                        <span>Save Cash Log</span>
                    </button>
                </div>
            </div>
        </div>
    </form>
</div>

<script>
    function calculate() {
        let fundsTotal = 0;
        document.querySelectorAll('.fund-qty').forEach(input => {
            const val = parseFloat(input.dataset.val);
            const qty = parseInt(input.value) || 0;
            const sub = val * qty;
            input.closest('tr').querySelector('.fund-subtotal').textContent = '₱' + sub.toFixed(2);
            fundsTotal += sub;
        });
        document.getElementById('funds-total-display').textContent = '₱' + fundsTotal.toFixed(2);
        document.getElementById('funds_total_input').value = fundsTotal;

        let cohTotal = 0;
        document.querySelectorAll('.coh-qty').forEach(input => {
            const val = parseFloat(input.dataset.val);
            const qty = parseInt(input.value) || 0;
            const sub = val * qty;
            input.closest('tr').querySelector('.coh-subtotal').textContent = '₱' + sub.toFixed(2);
            cohTotal += sub;
        });
        document.getElementById('coh-total-display').textContent = '₱' + cohTotal.toFixed(2);
        document.getElementById('coh_total_input').value = cohTotal;

        const netCoh = cohTotal - fundsTotal;
        document.getElementById('net-coh-display').textContent = '₱' + netCoh.toFixed(2);
        document.getElementById('net_coh_input').value = netCoh;

        const ros = parseFloat(document.getElementById('total_ros').value);
        const variance = netCoh - ros;
        const varDisplay = document.getElementById('variance-display');
        varDisplay.textContent = '₱' + variance.toFixed(2);
        varDisplay.style.color = variance < 0 ? '#ef4444' : (variance > 0 ? '#10b981' : 'inherit');
        document.getElementById('variance_input').value = variance;
    }

    document.getElementById('cash-form').addEventListener('input', calculate);
    calculate(); // Initial call
</script>

<?php include 'includes/footer.php'; ?>
