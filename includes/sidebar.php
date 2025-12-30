<?php
$currentPage = basename($_SERVER['PHP_SELF']);
?>
<aside class="w-64 bg-card-light border-r border-border-light flex flex-col shrink-0 transition-all dark:bg-card-dark dark:border-border-dark h-screen overflow-hidden">
    <div class="p-6 border-b border-border-light dark:border-border-dark">
        <div class="flex items-center justify-between">
            <div class="flex items-center gap-3">
                <div class="w-12 h-12 bg-primary rounded-xl flex items-center justify-center text-white shadow-lg shadow-primary/20">
                    <i data-lucide="shopping-cart"></i>
                </div>
                <div>
                    <h1 class="font-black text-lg leading-tight text-text-light dark:text-text-dark">Leonisa's</h1>
                    <p class="text-[0.65rem] font-bold text-primary uppercase tracking-widest">Store Management</p>
                </div>
            </div>
            <button id="theme-toggle" onclick="toggleTheme()" class="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-gray-500 dark:text-gray-400 cursor-pointer">
                <i data-lucide="moon" class="theme-icon-light block dark:hidden"></i>
                <i data-lucide="sun" class="theme-icon-dark hidden dark:block"></i>
            </button>
        </div>
    </div>

    <nav class="flex-1 px-4 py-6 overflow-y-auto">
        <?php
        $navItems = [
            ['url' => 'index.php', 'icon' => 'layout-dashboard', 'label' => 'Insights'],
            ['url' => 'logbook.php', 'icon' => 'book-open', 'label' => 'Log Book'],
            ['url' => 'cash.php', 'icon' => 'dollar-sign', 'label' => 'Cash Desk'],
            ['url' => 'sales.php', 'icon' => 'history', 'label' => 'Sales Log'],
            ['url' => 'inventory.php', 'icon' => 'package', 'label' => 'Inventory'],
            ['url' => 'chat.php', 'icon' => 'message-square', 'label' => 'Messages'],
        ];

        foreach ($navItems as $item):
            $isActive = $currentPage == $item['url'];
            $baseClasses = "flex items-center gap-3 px-4 py-3 rounded-xl font-semibold mb-2 transition-all";
            $activeClasses = $isActive 
                ? "bg-primary text-white shadow-md shadow-primary/20" 
                : "text-gray-500 hover:bg-indigo-50 hover:text-primary dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-indigo-300";
        ?>
            <a href="<?php echo $item['url']; ?>" class="<?php echo $baseClasses . ' ' . $activeClasses; ?>">
                <i data-lucide="<?php echo $item['icon']; ?>" class="w-5 h-5"></i>
                <span><?php echo $item['label']; ?></span>
            </a>
        <?php endforeach; ?>
    </nav>

    <div class="p-6 border-t border-border-light dark:border-border-dark">
        <div class="flex items-center gap-3 p-3 mb-4 bg-gray-50 dark:bg-gray-800/50 rounded-2xl border border-gray-100 dark:border-gray-700/50">
            <div class="w-10 h-10 bg-white dark:bg-gray-700 rounded-xl flex items-center justify-center text-primary shadow-sm border border-gray-100 dark:border-gray-600">
                <i data-lucide="user" class="w-5 h-5"></i>
            </div>
            <div class="overflow-hidden">
                <p class="text-sm font-bold text-text-light dark:text-text-dark truncate leading-none mb-1"><?php echo h($_SESSION['username']); ?></p>
                <span class="text-[0.7rem] font-bold uppercase text-primary leading-none tracking-wider"><?php echo h($_SESSION['user_role']); ?></span>
            </div>
        </div>
        <a href="logout.php" class="flex items-center gap-3 px-4 py-3 rounded-xl font-semibold text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-all">
            <i data-lucide="log-out" class="w-5 h-5"></i>
            <span>Sign Out</span>
        </a>
    </div>
</aside>

<script>
    lucide.createIcons();
</script>
