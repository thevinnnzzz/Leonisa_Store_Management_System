<?php
include 'includes/header.php';

// Handle Product Operations (POST)
$message = "";
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (isset($_POST['save_product'])) {
        $id = $_POST['id'] ?? null;
        $name = $_POST['name'];
        $s_price = $_POST['selling_price'];
        $p_price = $_POST['purchase_price'];
        $category = $_POST['category'];
        $status = $_POST['status'] ?? 'active';

        if ($id) {
            $stmt = $pdo->prepare("UPDATE products SET name = ?, selling_price = ?, purchase_price = ?, category = ?, status = ? WHERE id = ?");
            $stmt->execute([$name, $s_price, $p_price, $category, $status, $id]);
        } else {
            $stmt = $pdo->prepare("INSERT INTO products (name, selling_price, purchase_price, category, status) VALUES (?, ?, ?, ?, ?)");
            $stmt->execute([$name, $s_price, $p_price, $category, $status]);
        }
    } elseif (isset($_POST['bulk_update'])) {
        $ids = json_decode($_POST['ids']);
        $updates = json_decode($_POST['updates'], true);
        if (!empty($ids) && !empty($updates)) {
            $set_part = [];
            $params = [];
            foreach ($updates as $col => $val) {
                $set_part[] = "$col = ?";
                $params[] = $val;
            }
            $query = "UPDATE products SET " . implode(", ", $set_part) . " WHERE id IN (" . implode(",", array_fill(0, count($ids), "?")) . ")";
            $stmt = $pdo->prepare($query);
            $stmt->execute(array_merge($params, $ids));
        }
    } elseif (isset($_POST['delete_product'])) {
        $id = $_POST['id'];
        $stmt = $pdo->prepare("UPDATE products SET status = 'inactive' WHERE id = ?");
        $stmt->execute([$id]);
    } elseif (isset($_POST['import_data'])) {
        $data = json_decode($_POST['data'], true);
        if (!empty($data)) {
            foreach ($data as $item) {
                $stmt = $pdo->prepare("INSERT INTO products (id, name, selling_price, purchase_price, category, status) 
                                       VALUES (?, ?, ?, ?, ?, ?) 
                                       ON DUPLICATE KEY UPDATE 
                                       name = VALUES(name), selling_price = VALUES(selling_price), 
                                       purchase_price = VALUES(purchase_price), category = VALUES(category), 
                                       status = VALUES(status)");
                $stmt->execute([
                    $item['id'] ?? null,
                    $item['name'],
                    $item['selling_price'],
                    $item['purchase_price'],
                    $item['category'],
                    $item['status'] ?? 'active'
                ]);
            }
        }
    }
}

// Fetch filter values
$categories = $pdo->query("SELECT DISTINCT category FROM products ORDER BY category ASC")->fetchAll(PDO::FETCH_COLUMN);
$sellingPrices = $pdo->query("SELECT DISTINCT selling_price FROM products ORDER BY selling_price ASC")->fetchAll(PDO::FETCH_COLUMN);
$purchaseCosts = $pdo->query("SELECT DISTINCT purchase_price FROM products ORDER BY purchase_price ASC")->fetchAll(PDO::FETCH_COLUMN);

// Fetch products with search/filters
$search = $_GET['search'] ?? '';
$f_cat = $_GET['category'] ?? 'all';
$f_price = $_GET['price'] ?? 'all';
$f_cost = $_GET['cost'] ?? 'all';

$query = "SELECT * FROM products WHERE 1=1";
$params = [];

if ($search) {
    $query .= " AND (name LIKE ? OR category LIKE ?)";
    $params[] = "%$search%";
    $params[] = "%$search%";
}
if ($f_cat !== 'all') {
    $query .= " AND category = ?";
    $params[] = $f_cat;
}
if ($f_price !== 'all') {
    $query .= " AND selling_price = ?";
    $params[] = (float)$f_price;
}
if ($f_cost !== 'all') {
    $query .= " AND purchase_price = ?";
    $params[] = (float)$f_cost;
}

$query .= " ORDER BY name ASC";
$stmt = $pdo->prepare($query);
$stmt->execute($params);
$products = $stmt->fetchAll();
?>

<div class="space-y-8 pb-32">
    <!-- Header -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
            <h1 class="text-3xl font-black text-text-light dark:text-text-dark tracking-tight leading-none mb-2">Inventory</h1>
            <p class="text-gray-500 dark:text-gray-400 font-medium">Advanced stock management for Leonisa's Store.</p>
        </div>
        <div class="flex flex-wrap items-center gap-3">
            <input type="file" id="fileInput" accept=".xlsx, .xls, .csv" class="hidden">
            <button onclick="downloadTemplate()" class="flex items-center gap-2 px-5 py-3 rounded-xl border border-border-light bg-card-light text-gray-500 hover:text-primary hover:bg-indigo-50 dark:bg-card-dark dark:border-border-dark dark:text-gray-400 dark:hover:text-indigo-300 dark:hover:bg-gray-800 transition-all shadow-sm">
                <i data-lucide="file-text" class="text-emerald-500 w-5 h-5"></i>
                <span class="font-bold text-sm hidden lg:inline">Template</span>
            </button>
            <button onclick="document.getElementById('fileInput').click()" class="flex items-center gap-2 px-5 py-3 rounded-xl border border-border-light bg-card-light text-gray-500 hover:text-primary hover:bg-indigo-50 dark:bg-card-dark dark:border-border-dark dark:text-gray-400 dark:hover:text-indigo-300 dark:hover:bg-gray-800 transition-all shadow-sm">
                <i data-lucide="upload" class="w-5 h-5"></i>
                <span class="font-bold text-sm hidden sm:inline">Import</span>
            </button>
            <button onclick="location.reload()" class="p-3 rounded-xl border border-border-light bg-card-light text-gray-500 hover:text-primary hover:bg-indigo-50 dark:bg-card-dark dark:border-border-dark dark:text-gray-400 dark:hover:text-indigo-300 dark:hover:bg-gray-800 transition-all shadow-sm">
                <i data-lucide="refresh-cw" class="w-5 h-5"></i>
            </button>
            <button onclick="openEditModal({})" class="flex items-center gap-2 bg-primary hover:bg-primary-hover text-white px-6 py-3 rounded-xl shadow-lg shadow-primary/25 transition-all font-extrabold active:scale-[0.98]">
                <i data-lucide="plus" class="w-5 h-5"></i>
                <span>New Item</span>
            </button>
        </div>
    </div>

    <!-- Main Container -->
    <div class="bg-card-light dark:bg-card-dark rounded-[2.5rem] shadow-sm border border-border-light dark:border-border-dark overflow-hidden transition-colors">
        <!-- Search and Toggle Filter -->
        <div class="p-8 border-b border-border-light dark:border-border-dark flex flex-col md:flex-row gap-6 bg-gray-50/50 dark:bg-gray-800/25">
            <div class="relative flex-1">
                <i data-lucide="search" class="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500 w-5 h-5"></i>
                <input
                    type="text"
                    id="searchInput"
                    placeholder="Search by name..."
                    value="<?php echo h($search); ?>"
                    class="w-full pl-14 pr-6 py-4 bg-white dark:bg-gray-900 border border-transparent dark:border-gray-700 rounded-2xl focus:ring-2 focus:ring-primary/20 focus:border-primary text-gray-900 dark:text-white shadow-sm transition-all outline-none font-medium"
                >
            </div>
            <button
                onclick="toggleFilters()"
                id="filterToggle"
                class="flex items-center gap-2 px-8 py-4 rounded-2xl font-black transition-all bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400 border border-border-light dark:border-gray-700 hover:bg-gray-50 uppercase text-xs tracking-widest shadow-sm"
            >
                <i data-lucide="filter" class="w-4 h-4"></i>
                <span>Advanced Filters</span>
            </button>
        </div>

        <!-- Advanced Filter Bar -->
        <div id="filterBar" class="p-8 bg-gray-50/50 dark:bg-gray-900/10 border-b border-border-light dark:border-border-dark hidden grid-cols-1 md:grid-cols-4 gap-6">
            <div>
                <label class="block text-[0.65rem] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-3">Category</label>
                <select id="filterCategory" class="w-full px-4 py-3 bg-white dark:bg-gray-800 border border-border-light dark:border-gray-700 rounded-xl font-bold text-sm focus:ring-2 focus:ring-primary/20 outline-none">
                    <option value="all">All Categories</option>
                    <?php foreach ($categories as $cat): ?>
                        <option value="<?php echo h($cat); ?>" <?php echo $f_cat == $cat ? 'selected' : ''; ?>><?php echo h($cat); ?></option>
                    <?php endforeach; ?>
                </select>
            </div>
            <div>
                <label class="block text-[0.65rem] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-3">Selling Price</label>
                <select id="filterPrice" class="w-full px-4 py-3 bg-white dark:bg-gray-800 border border-border-light dark:border-gray-700 rounded-xl font-bold text-sm focus:ring-2 focus:ring-primary/20 outline-none">
                    <option value="all">All Prices</option>
                    <?php foreach ($sellingPrices as $p): ?>
                        <option value="<?php echo $p; ?>" <?php echo (string)$f_price == (string)$p ? 'selected' : ''; ?>>₱<?php echo number_format($p, 2); ?></option>
                    <?php endforeach; ?>
                </select>
            </div>
            <div>
                <label class="block text-[0.65rem] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-3">Purchase Cost</label>
                <select id="filterCost" class="w-full px-4 py-3 bg-white dark:bg-gray-800 border border-border-light dark:border-gray-700 rounded-xl font-bold text-sm focus:ring-2 focus:ring-primary/20 outline-none">
                    <option value="all">All Costs</option>
                    <?php foreach ($purchaseCosts as $c): ?>
                        <option value="<?php echo $c; ?>" <?php echo (string)$f_cost == (string)$c ? 'selected' : ''; ?>>₱<?php echo number_format($c, 2); ?></option>
                    <?php endforeach; ?>
                </select>
            </div>
            <div class="flex items-end">
                <button onclick="resetAllFilters()" class="w-full py-3 bg-white dark:bg-gray-800 border border-border-light dark:border-gray-700 text-gray-500 hover:text-primary dark:text-gray-400 dark:hover:text-indigo-300 font-bold rounded-xl hover:bg-gray-50 transition-all text-sm flex items-center justify-center gap-2">
                    <i data-lucide="refresh-cw" class="w-4 h-4"></i>
                    <span>Reset All</span>
                </button>
            </div>
        </div>

        <!-- Table -->
        <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
                <thead class="bg-gray-50 dark:bg-gray-800">
                    <tr class="text-gray-400 dark:text-gray-500 text-[0.65rem] font-black uppercase tracking-widest border-b border-border-light dark:border-border-dark">
                        <th class="px-8 py-5 w-12 text-center">
                            <button onclick="toggleSelectAll()" class="text-primary dark:text-indigo-400 hover:scale-110 transition-transform">
                                <i data-lucide="square" id="selectAllIcon" class="w-5 h-5"></i>
                            </button>
                        </th>
                        <th class="px-8 py-5">Product Details</th>
                        <th class="px-8 py-5">Collection</th>
                        <th class="px-8 py-5 text-right">Purchase (Cost)</th>
                        <th class="px-8 py-5 text-right">Selling (Retail)</th>
                        <th class="px-8 py-5">Status</th>
                        <th class="px-8 py-5 text-right">Actions</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-border-light dark:divide-border-dark">
                    <?php if (empty($products)): ?>
                        <tr>
                            <td colspan="7" class="py-24 text-center text-gray-400 dark:text-gray-500 font-medium italic">No results found matching your filters.</td>
                        </tr>
                    <?php else: ?>
                        <?php foreach ($products as $p): ?>
                            <tr class="hover:bg-indigo-50/30 dark:hover:bg-indigo-900/10 transition-colors group product-row" data-id="<?php echo $p['id']; ?>">
                                <td class="px-8 py-6 text-center">
                                    <button onclick="toggleSelect(<?php echo $p['id']; ?>)" class="text-gray-300 dark:text-gray-600 hover:text-primary transition-all">
                                        <i data-lucide="square" class="item-select-icon w-5 h-5"></i>
                                    </button>
                                </td>
                                <td class="px-8 py-6">
                                    <div class="font-bold text-gray-900 dark:text-white text-sm leading-tight mb-1"><?php echo h($p['name']); ?></div>
                                    <div class="text-[0.6rem] font-black text-gray-300 dark:text-gray-500 uppercase tracking-tighter">REF: <?php echo $p['id']; ?></div>
                                </td>
                                <td class="px-8 py-6">
                                    <span class="bg-indigo-50 dark:bg-indigo-900/40 text-primary dark:text-indigo-300 px-3 py-1 rounded-lg text-xs font-black uppercase tracking-wider">
                                        <?php echo h($p['category']); ?>
                                    </span>
                                </td>
                                <td class="px-8 py-6 font-bold text-gray-500 dark:text-gray-400 text-right text-xs">
                                    ₱<?php echo number_format($p['purchase_price'], 2); ?>
                                </td>
                                <td class="px-8 py-6 font-black text-primary dark:text-indigo-400 text-right">
                                    ₱<?php echo number_format($p['selling_price'], 2); ?>
                                </td>
                                <td class="px-8 py-6">
                                    <?php if ($p['status'] === 'active'): ?>
                                        <span class="px-3 py-1 rounded-lg text-[0.65rem] font-black uppercase tracking-widest bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400 border border-emerald-200/50 dark:border-emerald-500/20">Active</span>
                                    <?php else: ?>
                                        <span class="px-3 py-1 rounded-lg text-[0.65rem] font-black uppercase tracking-widest bg-rose-100 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400 border border-rose-200/50 dark:border-rose-500/20">Archived</span>
                                    <?php endif; ?>
                                </td>
                                <td class="px-8 py-6 text-right">
                                    <div class="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button onclick="openEditModal(<?php echo h(json_encode($p)); ?>)" class="p-2 text-gray-400 hover:text-primary bg-white dark:bg-gray-800 shadow-sm border border-border-light dark:border-border-dark rounded-xl transition-all hover:border-primary/30">
                                            <i data-lucide="edit-2" class="w-4 h-4"></i>
                                        </button>
                                        <button onclick="confirmArchive(<?php echo $p['id']; ?>)" class="p-2 text-gray-400 hover:text-rose-500 bg-white dark:bg-gray-800 shadow-sm border border-border-light dark:border-border-dark rounded-xl transition-all hover:border-rose-500/30">
                                            <i data-lucide="trash-2" class="w-4 h-4"></i>
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        <?php endforeach; ?>
                    <?php endif; ?>
                </tbody>
            </table>
        </div>
    </div>
</div>

<!-- Bulk Action Bar -->
<div id="bulkBar" class="fixed bottom-8 left-1/2 -translate-x-1/2 bg-gray-900 dark:bg-indigo-950 text-white px-8 py-4 rounded-[2rem] hidden items-center gap-8 shadow-2xl border border-primary/20 z-50 animate-in fade-in slide-in-from-bottom-4 duration-300">
    <div class="flex items-center gap-4 pr-8 border-r border-white/10">
        <div id="selectedCount" class="w-10 h-10 bg-primary rounded-xl flex items-center justify-center font-black text-lg shadow-lg shadow-primary/25">0</div>
        <div>
            <p class="text-[0.6rem] font-black uppercase tracking-widest text-gray-400">Items Selected</p>
            <button onclick="clearSelection()" class="text-[0.65rem] font-bold text-indigo-300 hover:text-white uppercase transition-colors">Cancel</button>
        </div>
    </div>
    <div class="flex items-center gap-4">
        <button onclick="openBulkEditModal()" class="flex items-center gap-2 px-6 py-3 bg-white text-gray-900 rounded-xl font-black text-[0.65rem] uppercase hover:bg-indigo-50 transition-all active:scale-[0.98]">
            <i data-lucide="edit-2" class="w-4 h-4"></i>
            <span>Bulk Edit</span>
        </button>
        <button onclick="bulkArchive()" class="flex items-center gap-2 px-6 py-3 bg-rose-500/20 text-rose-300 rounded-xl font-black text-[0.65rem] uppercase hover:bg-rose-500 hover:text-white transition-all border border-rose-500/30 active:scale-[0.98]">
            <i data-lucide="archive" class="w-4 h-4"></i>
            <span>Archive Selected</span>
        </button>
    </div>
</div>

<!-- Modals -->
<div id="editModal" class="fixed inset-0 bg-black/60 backdrop-blur-sm hidden items-center justify-center z-[100] p-6">
    <div class="bg-card-light dark:bg-card-dark rounded-[2.5rem] w-full max-w-xl overflow-hidden shadow-2xl border border-border-light dark:border-border-dark animate-in zoom-in-95 duration-200">
        <div class="p-8 border-b border-border-light dark:border-border-dark flex justify-between items-center bg-gray-50/50 dark:bg-gray-800/50">
            <h3 id="modalTitle" class="text-2xl font-black text-text-light dark:text-text-dark tracking-tight">New Product</h3>
            <button onclick="closeModal('editModal')" class="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400 transition-colors"><i data-lucide="x" class="w-6 h-6"></i></button>
        </div>
        <form method="POST" class="p-8 space-y-8">
            <input type="hidden" name="id" id="editId">
            <input type="hidden" name="save_product" value="1">
            <div>
                <label class="block text-[0.65rem] font-black text-gray-400 uppercase tracking-widest mb-3">Display Name</label>
                <input name="name" id="editName" required placeholder="Enter product name..." 
                    class="w-full p-4 bg-gray-50 dark:bg-gray-900 border border-transparent dark:border-gray-700 rounded-2xl font-bold focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none text-text-light dark:text-text-dark transition-all">
            </div>
            <div class="grid grid-cols-2 gap-8">
                <div>
                    <label class="block text-[0.65rem] font-black text-gray-400 uppercase tracking-widest mb-3">Purchase Price (₱)</label>
                    <input name="purchase_price" id="editPurchase" type="number" step="0.01" required placeholder="0.00" 
                        class="w-full p-4 bg-gray-50 dark:bg-gray-900 border border-transparent dark:border-gray-700 rounded-2xl font-bold focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none text-text-light dark:text-text-dark transition-all text-center">
                </div>
                <div>
                    <label class="block text-[0.65rem] font-black text-gray-400 uppercase tracking-widest mb-3">Selling Price (₱)</label>
                    <input name="selling_price" id="editSelling" type="number" step="0.01" required placeholder="0.00" 
                        class="w-full p-4 bg-gray-50 dark:bg-gray-900 border border-transparent dark:border-gray-700 rounded-2xl font-bold focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none text-text-light dark:text-text-dark transition-all text-center">
                </div>
            </div>
            <div>
                <label class="block text-[0.65rem] font-black text-gray-400 uppercase tracking-widest mb-3">Collection / Category</label>
                <input name="category" id="editCategory" required placeholder="e.g. Traditional, Premium..." 
                    class="w-full p-4 bg-gray-50 dark:bg-gray-900 border border-transparent dark:border-gray-700 rounded-2xl font-bold focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none text-text-light dark:text-text-dark transition-all">
            </div>
            <div class="relative">
                <label class="block text-[0.65rem] font-black text-gray-400 uppercase tracking-widest mb-3">Status</label>
                <select name="status" id="editStatus" class="w-full p-4 bg-gray-50 dark:bg-gray-900 border border-transparent dark:border-gray-700 rounded-2xl font-black appearance-none text-text-light dark:text-text-dark focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all">
                    <option value="active">Active Listing</option>
                    <option value="inactive">Archived Item</option>
                </select>
                <i data-lucide="chevron-down" class="absolute right-4 bottom-4 w-5 h-5 text-gray-400 pointer-events-none"></i>
            </div>
            <button type="submit" class="w-full py-5 bg-primary text-white rounded-[1.5rem] hover:bg-primary-hover font-black shadow-xl shadow-primary/25 transition-all text-lg active:scale-[0.98]">Save Changes</button>
        </form>
    </div>
</div>

<!-- Bulk Edit Modal -->
<div id="bulkEditModal" class="fixed inset-0 bg-black/60 backdrop-blur-sm hidden items-center justify-center z-[100] p-6">
    <div class="bg-card-light dark:bg-card-dark rounded-[2.5rem] w-full max-w-2xl overflow-hidden shadow-2xl border border-border-light dark:border-border-dark animate-in zoom-in-95 duration-200">
        <div class="p-10 border-b border-white/10 flex justify-between items-center bg-primary text-white">
            <div>
                <h3 class="text-3xl font-black tracking-tight">Bulk Management</h3>
                <p class="text-white/70 font-bold text-[0.65rem] uppercase tracking-widest mt-1">Editing Selected Items</p>
            </div>
            <button onclick="closeModal('bulkEditModal')" class="bg-white/10 hover:bg-white/20 p-3 rounded-2xl transition-all shadow-sm"><i data-lucide="x" class="w-6 h-6"></i></button>
        </div>
        <form id="bulkEditForm" method="POST" class="p-10 space-y-10">
            <input type="hidden" name="bulk_update" value="1">
            <input type="hidden" name="ids" id="bulkIds">
            <input type="hidden" name="updates" id="bulkUpdatesJson">
            
            <p class="text-[0.65rem] text-gray-400 dark:text-gray-500 font-black uppercase tracking-widest text-center">Enable checkboxes next to fields to bulk update them</p>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div class="bg-gray-50 dark:bg-gray-900/50 p-8 rounded-[2rem] border border-border-light dark:border-border-dark">
                    <label class="flex items-center gap-3 text-[0.65rem] font-black text-gray-400 uppercase tracking-widest mb-4 cursor-pointer">
                        <input type="checkbox" onchange="toggleBulkInput('bulk_category', this)" class="w-5 h-5 rounded-lg border-gray-300 text-primary focus:ring-primary accent-primary">
                        <span>Collection / Category</span>
                    </label>
                    <input id="bulk_category" disabled class="w-full p-4 bg-white dark:bg-gray-800 border-none rounded-2xl font-bold opacity-30 transition-opacity outline-none ring-1 ring-gray-100 dark:ring-gray-700">
                </div>
                <div class="bg-gray-50 dark:bg-gray-900/50 p-8 rounded-[2rem] border border-border-light dark:border-border-dark">
                    <label class="flex items-center gap-3 text-[0.65rem] font-black text-gray-400 uppercase tracking-widest mb-4 cursor-pointer">
                        <input type="checkbox" onchange="toggleBulkInput('bulk_status', this)" class="w-5 h-5 rounded-lg border-gray-300 text-primary focus:ring-primary accent-primary">
                        <span>Visibility Status</span>
                    </label>
                    <select id="bulk_status" disabled class="w-full p-4 bg-white dark:bg-gray-800 border-none rounded-2xl font-black appearance-none opacity-30 transition-opacity outline-none ring-1 ring-gray-100 dark:ring-gray-700">
                        <option value="active">Active Listing</option>
                        <option value="inactive">Archived Item</option>
                    </select>
                </div>
                <div class="bg-gray-50 dark:bg-gray-900/50 p-8 rounded-[2rem] border border-border-light dark:border-border-dark">
                    <label class="flex items-center gap-3 text-[0.65rem] font-black text-gray-400 uppercase tracking-widest mb-4 cursor-pointer">
                        <input type="checkbox" onchange="toggleBulkInput('bulk_purchase', this)" class="w-5 h-5 rounded-lg border-gray-300 text-primary focus:ring-primary accent-primary">
                        <span>Purchase Cost (₱)</span>
                    </label>
                    <input id="bulk_purchase" disabled type="number" step="0.01" class="w-full p-4 bg-white dark:bg-gray-800 border-none rounded-2xl font-bold opacity-30 transition-opacity outline-none ring-1 ring-gray-100 dark:ring-gray-700">
                </div>
                <div class="bg-gray-50 dark:bg-gray-900/50 p-8 rounded-[2rem] border border-border-light dark:border-border-dark">
                    <label class="flex items-center gap-3 text-[0.65rem] font-black text-gray-400 uppercase tracking-widest mb-4 cursor-pointer">
                        <input type="checkbox" onchange="toggleBulkInput('bulk_selling', this)" class="w-5 h-5 rounded-lg border-gray-300 text-primary focus:ring-primary accent-primary">
                        <span>Selling Price (₱)</span>
                    </label>
                    <input id="bulk_selling" disabled type="number" step="0.01" class="w-full p-4 bg-white dark:bg-gray-800 border-none rounded-2xl font-bold opacity-30 transition-opacity outline-none ring-1 ring-gray-100 dark:ring-gray-700">
                </div>
            </div>

            <div class="flex flex-col sm:flex-row gap-4 pt-6">
                <button type="button" onclick="closeModal('bulkEditModal')" class="flex-1 py-5 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 font-bold rounded-[1.5rem] hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors">Cancel</button>
                <button type="button" onclick="submitBulkEdit()" class="flex-[2] py-5 bg-primary text-white rounded-[1.5rem] font-black shadow-2xl shadow-primary/25 flex items-center justify-center gap-3 hover:bg-primary-hover transition-all active:scale-[0.98]">
                    <i data-lucide="save" class="w-6 h-6"></i>
                    <span class="text-lg">Apply Bulk Changes</span>
                </button>
            </div>
        </form>
    </div>
</div>

<!-- Import Modal -->
<div id="importModal" class="fixed inset-0 bg-black/60 backdrop-blur-sm hidden items-center justify-center z-[100] p-6">
    <div class="bg-card-light dark:bg-card-dark rounded-[2.5rem] w-full max-w-3xl overflow-hidden shadow-2xl border border-border-light dark:border-border-dark animate-in zoom-in-95 duration-200">
        <div class="p-10 border-b border-border-light dark:border-border-dark flex justify-between items-center bg-gray-50/50 dark:bg-gray-800/50">
            <div class="flex items-center gap-6">
                <div class="w-16 h-16 bg-primary rounded-[1.5rem] flex items-center justify-center text-white shadow-lg shadow-primary/20">
                    <i data-lucide="file-down" class="w-8 h-8"></i>
                </div>
                <div>
                    <h3 class="text-2xl font-black text-text-light dark:text-text-dark tracking-tight leading-none mb-1">Data Import Preview</h3>
                    <p id="importCount" class="text-primary font-black text-[0.65rem] uppercase tracking-widest italic">0 valid items found</p>
                </div>
            </div>
            <button onclick="closeModal('importModal')" class="p-3 bg-white dark:bg-gray-900 border border-border-light dark:border-gray-700 rounded-2xl text-gray-400 hover:text-rose-500 transition-all shadow-sm">
                <i data-lucide="x" class="w-6 h-6"></i>
            </button>
        </div>

        <div class="p-10 max-h-[55vh] overflow-y-auto bg-white/40 dark:bg-gray-900/10">
            <div id="importErrors" class="bg-rose-50/50 dark:bg-rose-900/20 rounded-[2rem] p-8 mb-10 border border-rose-100 dark:border-rose-500/20 hidden">
                <div class="flex items-center gap-3 text-rose-600 dark:text-rose-400 mb-6 font-black text-[0.65rem] uppercase tracking-widest">
                    <i data-lucide="alert-triangle" class="w-5 h-5"></i>
                    <span>Incomplete or Invalid Data Detected</span>
                </div>
                <div id="errorList" class="space-y-3 pl-8 list-disc text-xs font-semibold text-rose-500 dark:text-rose-400/80 italic"></div>
            </div>

            <div class="space-y-6">
                <p class="text-[0.65rem] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-6">Previewing Entries To Import</p>
                <div id="importPreviewList" class="grid grid-cols-1 md:grid-cols-2 gap-4"></div>
            </div>
        </div>

        <div class="p-10 border-t border-border-light dark:border-border-dark flex flex-col sm:flex-row gap-4 bg-gray-50/50 dark:bg-gray-800/25">
            <button onclick="closeModal('importModal')" class="flex-1 py-5 bg-white dark:bg-gray-800 border border-border-light dark:border-gray-700 text-gray-600 dark:text-gray-400 font-bold rounded-[1.5rem] hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">Discard & Cancel</button>
            <button id="finalizeImportBtn" onclick="executeImport()" class="flex-[2] py-5 bg-primary text-white rounded-[1.5rem] font-black shadow-2xl shadow-primary/25 hover:bg-primary-hover transition-all flex items-center justify-center gap-3 active:scale-[0.98]">
                <i data-lucide="check-circle" class="w-6 h-6"></i>
                <span class="text-lg">Finalize & Import All</span>
            </button>
        </div>
    </div>
</div>

<script src="https://cdn.sheetjs.com/xlsx-latest/package/dist/xlsx.full.min.js"></script>
<script>
    // Selection logic
    let selectedIds = new Set();
    let pendingImportData = [];

    function updateBulkBar() {
        const bar = document.getElementById('bulkBar');
        const count = document.getElementById('selectedCount');
        const selectAllIcon = document.getElementById('selectAllIcon');
        
        if (selectedIds.size > 0) {
            bar.style.display = 'flex';
            count.textContent = selectedIds.size;
        } else {
            bar.style.display = 'none';
        }

        const totalVisible = document.querySelectorAll('.product-row').length;
        if (selectedIds.size === totalVisible && totalVisible > 0) {
            selectAllIcon.setAttribute('data-lucide', 'check-square');
        } else {
            selectAllIcon.setAttribute('data-lucide', 'square');
        }
        lucide.createIcons();

        document.querySelectorAll('.product-row').forEach(row => {
            const id = parseInt(row.dataset.id);
            const icon = row.querySelector('.item-select-icon');
            if (selectedIds.has(id)) {
                row.classList.add('bg-indigo-50/50', 'dark:bg-indigo-900/20');
                icon.setAttribute('data-lucide', 'check-square');
                icon.parentElement.classList.add('text-indigo-600');
            } else {
                row.classList.remove('bg-indigo-50/50', 'dark:bg-indigo-900/20');
                icon.setAttribute('data-lucide', 'square');
                icon.parentElement.classList.remove('text-indigo-600');
            }
        });
        lucide.createIcons();
    }

    function toggleSelect(id) {
        if (selectedIds.has(id)) selectedIds.delete(id);
        else selectedIds.add(id);
        updateBulkBar();
    }

    function toggleSelectAll() {
        const totalVisible = document.querySelectorAll('.product-row');
        if (selectedIds.size === totalVisible.length) {
            selectedIds.clear();
        } else {
            totalVisible.forEach(row => selectedIds.add(parseInt(row.dataset.id)));
        }
        updateBulkBar();
    }

    function clearSelection() {
        selectedIds.clear();
        updateBulkBar();
    }

    // Filters
    function toggleFilters() {
        const bar = document.getElementById('filterBar');
        const btn = document.getElementById('filterToggle');
        if (bar.style.display === 'none') {
            bar.style.display = 'grid';
            btn.classList.add('bg-indigo-600', 'text-white', 'shadow-lg');
            btn.classList.remove('bg-white', 'dark:bg-gray-900', 'text-gray-600');
        } else {
            bar.style.display = 'none';
            btn.classList.remove('bg-indigo-600', 'text-white', 'shadow-lg');
            btn.classList.add('bg-white', 'dark:bg-gray-900', 'text-gray-600');
        }
    }

    function applyFilters() {
        const search = document.getElementById('searchInput').value;
        const cat = document.getElementById('filterCategory').value;
        const price = document.getElementById('filterPrice').value;
        const cost = document.getElementById('filterCost').value;
        location.href = `inventory.php?search=${search}&category=${cat}&price=${price}&cost=${cost}`;
    }

    document.getElementById('searchInput').addEventListener('keypress', e => {
        if (e.key === 'Enter') applyFilters();
    });

    ['filterCategory', 'filterPrice', 'filterCost'].forEach(id => {
        document.getElementById(id).addEventListener('change', applyFilters);
    });

    function resetAllFilters() {
        location.href = 'inventory.php';
    }

    // Modals
    function openEditModal(product) {
        document.getElementById('modalTitle').textContent = product.id ? 'Item Information' : 'New Product';
        document.getElementById('editId').value = product.id || '';
        document.getElementById('editName').value = product.name || '';
        document.getElementById('editPurchase').value = product.purchase_price || '';
        document.getElementById('editSelling').value = product.selling_price || '';
        document.getElementById('editCategory').value = product.category || '';
        document.getElementById('editStatus').value = product.status || 'active';
        document.getElementById('editModal').style.display = 'flex';
        lucide.createIcons();
    }

    function closeModal(id) {
        document.getElementById(id).style.display = 'none';
    }

    function confirmArchive(id) {
        if (confirm('Set this product to inactive?')) {
            const form = document.createElement('form');
            form.method = 'POST';
            form.innerHTML = `<input type="hidden" name="delete_product" value="1"><input type="hidden" name="id" value="${id}">`;
            document.body.appendChild(form);
            form.submit();
        }
    }

    // Bulk Actions
    function bulkArchive() {
        if (confirm(`Deactivate ${selectedIds.size} selected items?`)) {
            const form = document.createElement('form');
            form.method = 'POST';
            form.innerHTML = `<input type="hidden" name="bulk_update" value="1">
                              <input type="hidden" name="ids" value='${JSON.stringify(Array.from(selectedIds))}'>
                              <input type="hidden" name="updates" value='{"status":"inactive"}'>`;
            document.body.appendChild(form);
            form.submit();
        }
    }

    function openBulkEditModal() {
        document.getElementById('bulkIds').value = JSON.stringify(Array.from(selectedIds));
        document.getElementById('bulkEditModal').style.display = 'flex';
    }

    function toggleBulkInput(inputId, checkbox) {
        const input = document.getElementById(inputId);
        input.disabled = !checkbox.checked;
        input.style.opacity = checkbox.checked ? '1' : '0.3';
    }

    function submitBulkEdit() {
        const updates = {};
        if (!document.getElementById('bulk_category').disabled) updates.category = document.getElementById('bulk_category').value;
        if (!document.getElementById('bulk_purchase').disabled) updates.purchase_price = document.getElementById('bulk_purchase').value;
        if (!document.getElementById('bulk_selling').disabled) updates.selling_price = document.getElementById('bulk_selling').value;
        if (!document.getElementById('bulk_status').disabled) updates.status = document.getElementById('bulk_status').value;

        if (Object.keys(updates).length === 0) {
            alert("Select at least one field to update.");
            return;
        }

        document.getElementById('bulkUpdatesJson').value = JSON.stringify(updates);
        document.getElementById('bulkEditForm').submit();
    }

    // Import/Export
    function downloadTemplate() {
        const data = [
            { id: "", name: "Example Item", purchase_price: 100, selling_price: 200, category: "General", status: "active" }
        ];
        const ws = XLSX.utils.json_to_sheet(data);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Template");
        XLSX.writeFile(wb, "Inventory_Template.xlsx");
    }

    document.getElementById('fileInput').addEventListener('change', e => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = evt => {
            const bstr = evt.target.result;
            const wb = XLSX.read(bstr, { type: 'binary' });
            const ws = wb.Sheets[wb.SheetNames[0]];
            const rawData = XLSX.utils.sheet_to_json(ws);
            
            const normalizedData = [];
            const errors = [];
            
            rawData.forEach((row, index) => {
                const rowNum = index + 2;
                const item = {
                    id: row.id || null,
                    name: row.name || row.Product || row['Product Name'],
                    selling_price: parseFloat(row.selling_price || row.Price || row['Selling Price']),
                    purchase_price: parseFloat(row.purchase_price || row.Cost || row['Purchase Price']),
                    category: row.category || row.Collection || row.Category || 'General',
                    status: (row.status || '').toLowerCase() === 'inactive' ? 'inactive' : 'active'
                };

                if (!item.name) errors.push(`Row ${rowNum}: Missing product name`);
                else if (isNaN(item.selling_price)) errors.push(`Row ${rowNum}: Invalid selling price`);
                else if (isNaN(item.purchase_price)) errors.push(`Row ${rowNum}: Invalid purchase price`);
                else normalizedData.push(item);
            });

            pendingImportData = normalizedData;
            showImportPreview(normalizedData, errors);
        };
        reader.readAsBinaryString(file);
    });

    function showImportPreview(data, errors) {
        const modal = document.getElementById('importModal');
        const count = document.getElementById('importCount');
        const errorBox = document.getElementById('importErrors');
        const errorList = document.getElementById('errorList');
        const previewList = document.getElementById('importPreviewList');

        count.textContent = `${data.length} valid items found`;
        
        if (errors.length > 0) {
            errorBox.style.display = 'block';
            errorList.innerHTML = errors.map(err => `<p class="text-xs text-rose-500 font-bold">${err}</p>`).join('');
        } else {
            errorBox.style.display = 'none';
        }

        previewList.innerHTML = data.slice(0, 50).map(item => `
            <div class="flex justify-between items-center p-4 bg-gray-50 dark:bg-gray-900/50 rounded-2xl border">
                <div class="flex flex-col">
                    <span class="text-sm font-black text-gray-900 dark:text-white">${item.name}</span>
                    <span class="text-[10px] font-bold text-gray-400 uppercase">${item.category}</span>
                </div>
                <div class="flex items-center space-x-4">
                    <div class="text-right">
                        <span class="block text-[8px] font-black text-gray-400 uppercase">Retail</span>
                        <span class="text-xs font-black text-indigo-600">₱${item.selling_price.toFixed(2)}</span>
                    </div>
                </div>
            </div>
        `).join('');
        
        if (data.length > 50) {
            previewList.innerHTML += `<p class="text-center py-4 text-xs font-bold text-gray-400 uppercase tracking-widest">+ ${data.length - 50} more items</p>`;
        }

        modal.style.display = 'flex';
        lucide.createIcons();
    }

    function executeImport() {
        if (pendingImportData.length === 0) return;
        
        const btn = document.getElementById('finalizeImportBtn');
        btn.disabled = true;
        btn.innerHTML = '<i data-lucide="loader-2" class="animate-spin"></i><span>Processing...</span>';
        lucide.createIcons();

        const form = document.createElement('form');
        form.method = 'POST';
        form.innerHTML = `<input type="hidden" name="import_data" value="1">
                          <input type="hidden" name="data" value='${JSON.stringify(pendingImportData).replace(/'/g, "&apos;")}'>`;
        document.body.appendChild(form);
        form.submit();
    }
</script>

<?php include 'includes/footer.php'; ?>
