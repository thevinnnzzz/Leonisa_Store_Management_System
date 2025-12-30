<?php
require_once 'auth.php';
require_once 'functions.php';
redirectIfNotLoggedIn();
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Leonisa's Store - Management</title>
    <link rel="stylesheet" href="assets/css/output.css">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap" rel="stylesheet">
    <script src="https://unpkg.com/lucide@latest"></script>
    <!-- Theme Management - Inline to ensure it loads -->
    <script>
        // Initialize theme immediately (only on html element since body doesn't exist yet)
        (function() {
            const theme = localStorage.getItem('theme') || 'light';
            // Toggle dark class (light mode = no class, dark mode = 'dark' class)
            // This matches the React implementation and Tailwind's darkMode: 'class' requirement
            document.documentElement.classList.toggle('dark', theme === 'dark');
            // Also add to body for consistency (will be set again when DOM loads)
            if (document.body) {
                document.body.classList.toggle('dark', theme === 'dark');
            }
        })();

        // Global theme toggle function (matches React implementation)
        function toggleTheme() {
            const html = document.documentElement;
            const currentTheme = localStorage.getItem('theme') || 'light';
            const newTheme = currentTheme === 'light' ? 'dark' : 'light';
            
            // Toggle dark class (light mode = no class, dark mode = 'dark' class)
            // This matches the React implementation and Tailwind's darkMode: 'class' requirement
            html.classList.toggle('dark', newTheme === 'dark');
            if (document.body) {
                document.body.classList.toggle('dark', newTheme === 'dark');
            }
            
            // Save to localStorage
            localStorage.setItem('theme', newTheme);
            
            // Update icons
            const lightIcon = document.querySelector('.theme-icon-light');
            const darkIcon = document.querySelector('.theme-icon-dark');
            
            if (lightIcon && darkIcon) {
                if (newTheme === 'dark') {
                    lightIcon.classList.add('hidden');
                    lightIcon.classList.remove('block');
                    darkIcon.classList.remove('hidden');
                    darkIcon.classList.add('block');
                } else {
                    lightIcon.classList.remove('hidden');
                    lightIcon.classList.add('block');
                    darkIcon.classList.add('hidden');
                    darkIcon.classList.remove('block');
                }
                
                // Reinitialize lucide icons
                if (typeof lucide !== 'undefined') {
                    lucide.createIcons();
                }
            }
            
            // Sync to server
            fetch('ajax/theme_handler.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: 'theme=' + encodeURIComponent(newTheme)
            }).catch(err => console.error('Theme sync error:', err));
        }

        // Make toggleTheme globally available
        window.toggleTheme = toggleTheme;

        // Add theme class to body once DOM is ready (for consistency)
        document.addEventListener('DOMContentLoaded', function() {
            const savedTheme = localStorage.getItem('theme') || 'light';
            document.body.classList.toggle('dark', savedTheme === 'dark');
        });
    </script>
</head>
<body class="antialiased bg-bg-light dark:bg-bg-dark text-text-light dark:text-text-dark min-h-screen">
    <div class="flex h-screen overflow-hidden">
        <?php include 'sidebar.php'; ?>
        <main class="flex-1 overflow-y-auto p-8 lg:p-12 relative">
