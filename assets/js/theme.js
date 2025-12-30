/**
 * Centralized Theme Management for Leonisa's Store
 * Handles light/dark mode toggle with localStorage persistence and server-side sync
 */

(function () {
    'use strict';

    // Initialize theme from localStorage or default to light
    function initTheme() {
        const savedTheme = localStorage.getItem('theme') || 'light';
        applyTheme(savedTheme);
    }

    // Apply theme to HTML and body elements
    function applyTheme(theme) {
        const html = document.documentElement;
        const body = document.body;

        // Toggle dark class (light mode = no class, dark mode = 'dark' class)
        // This matches the React implementation and Tailwind's darkMode: 'class' requirement
        html.classList.toggle('dark', theme === 'dark');
        if (body) {
            body.classList.toggle('dark', theme === 'dark');
        }

        // Update theme toggle icons if they exist
        updateThemeIcons(theme);
    }

    // Update theme toggle button icons
    function updateThemeIcons(theme) {
        const lightIcon = document.querySelector('.theme-icon-light');
        const darkIcon = document.querySelector('.theme-icon-dark');

        if (lightIcon && darkIcon) {
            if (theme === 'dark') {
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

            // Reinitialize lucide icons if available
            if (typeof lucide !== 'undefined') {
                lucide.createIcons();
            }
        }
    }

    // Toggle between light and dark themes
    function toggleTheme() {
        const currentTheme = localStorage.getItem('theme') || 'light';
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';

        // Save to localStorage
        localStorage.setItem('theme', newTheme);

        // Apply theme immediately
        applyTheme(newTheme);

        // Sync with server session via AJAX
        syncThemeToServer(newTheme);
    }

    // Send theme preference to server
    function syncThemeToServer(theme) {
        // Only sync if we're on an authenticated page (not login)
        if (window.location.pathname.includes('login.php')) {
            return;
        }

        fetch('ajax/theme_handler.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: 'theme=' + encodeURIComponent(theme)
        })
            .then(response => response.json())
            .then(data => {
                if (!data.success) {
                    console.error('Failed to sync theme to server:', data.message);
                }
            })
            .catch(error => {
                console.error('Error syncing theme:', error);
            });
    }

    // Initialize theme as soon as possible
    initTheme();

    // Make toggleTheme globally available
    window.toggleTheme = toggleTheme;

    // Re-initialize theme after DOM is fully loaded (in case of late script execution)
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initTheme);
    }
})();
