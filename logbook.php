<?php
include 'includes/header.php';

$message = "";

if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['complete_sale'])) {
    $product_ids = $_POST['product_ids'] ?? [];
    $quantities = $_POST['quantities'] ?? [];
    
    if (!empty($product_ids)) {
        try {
            $pdo->beginTransaction();
            
            $total_amount = 0;
            $sale_items = [];
            
            foreach ($product_ids as $index => $pid) {
                $qty = (int)$quantities[$index];
                if ($qty <= 0) continue;
                
                $stmt = $pdo->prepare("SELECT * FROM products WHERE id = ?");
                $stmt->execute([$pid]);
                $product = $stmt->fetch();
                
                if ($product) {
                    $item_total = $product['selling_price'] * $qty;
                    $total_amount += $item_total;
                    $sale_items[] = [
                        'product_id' => $pid,
                        'quantity' => $qty,
                        'selling_price' => $product['selling_price'],
                        'purchase_price' => $product['purchase_price'],
                        'line_total' => $item_total
                    ];
                }
            }
            
            if ($total_amount > 0) {
                $stmt = $pdo->prepare("INSERT INTO sales (total_amount, created_by) VALUES (?, ?)");
                $stmt->execute([$total_amount, $_SESSION['user_id']]);
                $sale_id = $pdo->lastInsertId();
                
                $stmt = $pdo->prepare("INSERT INTO sale_items (sale_id, product_id, quantity, price_at_sale, purchase_price_at_sale, line_total) VALUES (?, ?, ?, ?, ?, ?)");
                foreach ($sale_items as $item) {
                    $stmt->execute([
                        $sale_id,
                        $item['product_id'],
                        $item['quantity'],
                        $item['selling_price'],
                        $item['purchase_price'],
                        $item['line_total']
                    ]);
                }
                
                $pdo->commit();
                $message = "Sale recorded successfully! Total: " . formatCurrency($total_amount);
            } else {
                $pdo->rollBack();
                $message = "Error: No items selected.";
            }
        } catch (Exception $e) {
            $pdo->rollBack();
            $message = "Error: " . $e->getMessage();
        }
    }
}

$stmt = $pdo->query("SELECT * FROM products WHERE status = 'active' ORDER BY name ASC");
$products = $stmt->fetchAll();
?>

<div class="space-y-8 animate-in fade-in duration-500 pb-20">
    <div>
        <h1 class="text-3xl font-black text-text-light dark:text-text-dark tracking-tight leading-none mb-2">New Transaction</h1>
        <p class="text-gray-500 dark:text-gray-400 font-medium">Record a manual sale and update inventory log for Leonisa's Store.</p>
    </div>

    <?php if ($message): ?>
        <div class="p-4 rounded-2xl <?php echo strpos($message, 'Error') === 0 ? 'bg-rose-50 dark:bg-rose-900/20 border-rose-100 dark:border-rose-500/20 text-rose-700 dark:text-rose-400' : 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-100 dark:border-emerald-500/20 text-emerald-700 dark:text-emerald-400'; ?> border font-bold flex items-center gap-3">
            <i data-lucide="<?php echo strpos($message, 'Error') === 0 ? 'alert-circle' : 'check-circle'; ?>" class="w-5 h-5"></i>
            <?php echo h($message); ?>
        </div>
    <?php endif; ?>

    <form method="POST" id="sale-form">
        <div class="grid grid-cols-1 xl:grid-cols-[1fr_400px] gap-8 items-start">
            <!-- Product List -->
            <div class="bg-card-light dark:bg-card-dark rounded-[2.5rem] shadow-sm border border-border-light dark:border-border-dark overflow-hidden transition-colors">
                <div class="p-8 border-b border-border-light dark:border-border-dark bg-gray-50/50 dark:bg-gray-800/25">
                    <h2 class="text-sm font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest">Available Products</h2>
                </div>
                
                <div class="overflow-x-auto">
                    <table class="w-full text-left border-collapse">
                        <thead class="bg-gray-50 dark:bg-gray-800">
                            <tr class="text-gray-400 dark:text-gray-500 text-[0.65rem] font-black uppercase tracking-widest border-b border-border-light dark:border-border-dark">
                                <th class="px-8 py-5 w-12 text-center"></th>
                                <th class="px-8 py-5">Product Details</th>
                                <th class="px-8 py-5 text-right">Unit Price</th>
                                <th class="px-8 py-5 text-center w-32">Quantity</th>
                                <th class="px-8 py-5 text-right">Line Total</th>
                            </tr>
                        </thead>
                        <tbody id="cart-tbody" class="divide-y divide-border-light dark:divide-border-dark">
                            <?php foreach ($products as $product): ?>
                                <tr class="hover:bg-indigo-50/30 dark:hover:bg-indigo-900/10 transition-colors group" data-price="<?php echo $product['selling_price']; ?>">
                                    <td class="px-8 py-5 text-center">
                                        <input type="checkbox" name="product_ids[]" value="<?php echo $product['id']; ?>" class="item-checkbox w-5 h-5 rounded-lg border-gray-300 text-primary focus:ring-primary accent-primary cursor-pointer transition-transform group-hover:scale-110">
                                    </td>
                                    <td class="px-8 py-5">
                                        <div class="font-bold text-gray-900 dark:text-white text-sm leading-tight mb-1"><?php echo h($product['name']); ?></div>
                                        <div class="text-[0.65rem] font-black text-gray-300 dark:text-gray-500 uppercase tracking-tighter">REF: <?php echo $product['id']; ?></div>
                                    </td>
                                    <td class="px-8 py-5 text-right font-bold text-gray-500 dark:text-gray-400">
                                        <?php echo formatCurrency($product['selling_price']); ?>
                                    </td>
                                    <td class="px-8 py-5">
                                        <input type="number" name="quantities[]" min="0" value="0" 
                                            class="w-full px-4 py-2 bg-white dark:bg-gray-900 border border-border-light dark:border-gray-700 rounded-xl text-center font-bold text-gray-900 dark:text-white focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none item-qty">
                                    </td>
                                    <td class="px-8 py-5 text-right font-black text-primary dark:text-indigo-400 item-total">₱0.00</td>
                                </tr>
                            <?php endforeach; ?>
                        </tbody>
                    </table>
                </div>
            </div>

            <!-- Cart Summary -->
            <div class="bg-card-light dark:bg-card-dark rounded-[2.5rem] shadow-2xl border border-primary/10 overflow-hidden transition-colors xl:sticky xl:top-8">
                <div class="p-8 border-b border-border-light dark:border-border-dark bg-primary text-white">
                    <div class="flex items-center gap-3">
                        <div class="p-2 bg-white/20 rounded-xl">
                            <i data-lucide="shopping-cart" class="w-6 h-6 text-white"></i>
                        </div>
                        <h3 class="text-xl font-black tracking-tight leading-none">Checkout Summary</h3>
                    </div>
                </div>
                
                <div class="p-10 space-y-8">
                    <div class="space-y-4">
                        <div class="flex justify-between items-center text-sm font-bold text-gray-500 dark:text-gray-400">
                            <span class="uppercase tracking-widest text-[0.65rem] font-black">Subtotal</span>
                            <span id="summary-subtotal" class="text-lg">₱0.00</span>
                        </div>
                        <div class="h-px bg-border-light dark:bg-border-dark"></div>
                        <div class="flex justify-between items-end">
                            <div class="space-y-1">
                                <span class="uppercase tracking-widest text-[0.65rem] font-black text-primary dark:text-indigo-400 italic">Total Payable</span>
                                <div class="text-4xl font-black text-text-light dark:text-white tracking-tighter" id="summary-total">₱0.00</div>
                            </div>
                        </div>
                    </div>
                    
                    <button type="submit" name="complete_sale" class="w-full py-5 bg-primary text-white rounded-[1.5rem] hover:bg-primary-hover font-black shadow-2xl shadow-primary/25 transition-all text-lg active:scale-[0.98] flex items-center justify-center gap-3 group">
                        <span>Finalize Transaction</span>
                        <i data-lucide="arrow-right" class="w-6 h-6 transition-transform group-hover:translate-x-1"></i>
                    </button>
                    
                    <p class="text-[0.6rem] font-black text-center text-gray-400 dark:text-gray-500 uppercase tracking-widest">Ensuring real-time inventory adjustments upon completion</p>
                </div>
            </div>
        </div>
    </form>
</div>

<script>
    const form = document.getElementById('sale-form');
    const table = document.getElementById('cart-tbody');
    const summaryTotal = document.getElementById('summary-total');
    const summarySubtotal = document.getElementById('summary-subtotal');

    function updateTotals() {
        let grandTotal = 0;
        table.querySelectorAll('tr').forEach(row => {
            const checkbox = row.querySelector('.item-checkbox');
            const qtyInput = row.querySelector('.item-qty');
            const price = parseFloat(row.dataset.price);
            const qty = parseInt(qtyInput.value) || 0;
            const lineTotal = price * qty;
            
            row.querySelector('.item-total').textContent = '₱' + lineTotal.toLocaleString(undefined, {minimumFractionDigits: 2});
            
            if (qty > 0) {
                checkbox.checked = true;
                grandTotal += lineTotal;
            } else {
                checkbox.checked = false;
            }
        });
        
        const formattedTotal = '₱' + grandTotal.toLocaleString(undefined, {minimumFractionDigits: 2});
        summaryTotal.textContent = formattedTotal;
        summarySubtotal.textContent = formattedTotal;
    }

    table.addEventListener('input', updateTotals);
</script>

<?php include 'includes/footer.php'; ?>
