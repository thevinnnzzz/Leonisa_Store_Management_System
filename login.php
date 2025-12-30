<?php
require_once 'includes/config.php';
require_once 'includes/auth.php';
require_once 'includes/functions.php';

// Redirect if already logged in
if (isLoggedIn()) {
    header("Location: index.php");
    exit();
}

 $error = '';

// Handle login form submission
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $username = trim($_POST['username'] ?? '');
    $password = $_POST['password'] ?? '';
    
    if (empty($username) || empty($password)) {
        $error = 'Please enter both username and password.';
    } else {
        if (login($username, $password)) {
            // Login successful, redirect to dashboard
            header("Location: index.php");
            exit();
        } else {
            $error = 'Invalid username or password.';
        }
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Login - Leonisa's Store</title>
    
    <!-- Initialize theme immediately to prevent flash -->
    <script>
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
    </script>
    
    <!-- Fonts -->
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap" rel="stylesheet">
    
    <!-- Tailwind CSS (CDN) -->
    <script src="https://cdn.tailwindcss.com"></script>
    
    <!-- Icons -->
    <script src="https://unpkg.com/lucide@latest"></script>

    <!-- Tailwind Config to match your variables -->
    <script>
        tailwind.config = {
            darkMode: 'class',
            theme: {
                extend: {
                    fontFamily: {
                        sans: ['Inter', 'sans-serif'],
                    },
                    colors: {
                        primary: '#4f46e5', // Indigo 600
                        'primary-hover': '#4338ca', // Indigo 700
                        bg: {
                            light: '#f8fafc',
                            dark: '#0f172a',
                        },
                        card: {
                            light: '#ffffff',
                            dark: '#1e293b',
                        },
                        text: {
                            light: '#0f172a',
                            dark: '#f1f5f9',
                        },
                        border: {
                            light: '#e2e8f0',
                            dark: '#334155',
                        }
                    },
                    animation: {
                        'float': 'float 6s ease-in-out infinite',
                        'float-delayed': 'float 6s ease-in-out 3s infinite',
                        'slide-up': 'slideUp 0.6s cubic-bezier(0.16, 1, 0.3, 1)',
                        'slide-in-left': 'slideInLeft 0.8s cubic-bezier(0.16, 1, 0.3, 1)',
                        'swing': 'swing 3s ease-in-out infinite',
                        'shake': 'shake 0.5s cubic-bezier(.36,.07,.19,.97) both',
                        'pulse-glow': 'pulseGlow 3s infinite',
                    },
                    keyframes: {
                        float: {
                            '0%, 100%': { transform: 'translateY(0)' },
                            '50%': { transform: 'translateY(-20px)' },
                        },
                        slideUp: {
                            '0%': { transform: 'translateY(20px)', opacity: '0' },
                            '100%': { transform: 'translateY(0)', opacity: '1' },
                        },
                        slideInLeft: {
                            '0%': { transform: 'translateX(-50px)', opacity: '0' },
                            '100%': { transform: 'translateX(0)', opacity: '1' },
                        },
                        swing: {
                            '0%, 100%': { transform: 'rotate(-3deg)' },
                            '50%': { transform: 'rotate(3deg)' },
                        },
                        shake: {
                            '10%, 90%': { transform: 'translate3d(-1px, 0, 0)' },
                            '20%, 80%': { transform: 'translate3d(2px, 0, 0)' },
                            '30%, 50%, 70%': { transform: 'translate3d(-4px, 0, 0)' },
                            '40%, 60%': { transform: 'translate3d(4px, 0, 0)' }
                        },
                        pulseGlow: {
                            '0%, 100%': { opacity: '1' },
                            '50%': { opacity: '.5' },
                        }
                    }
                }
            }
        }
    </script>

    <style>
        /* Glassmorphism Styles */
        .glass-panel {
            background: rgba(255, 255, 255, 0.85);
            backdrop-filter: blur(12px);
            -webkit-backdrop-filter: blur(12px);
            border: 1px solid rgba(255, 255, 255, 0.5);
        }
        
        .dark .glass-panel {
            background: rgba(30, 41, 59, 0.85);
            border: 1px solid rgba(255, 255, 255, 0.1);
        }

        /* 2D Storefront Illustration CSS */
        .store-scene {
            position: relative;
            width: 300px;
            height: 300px;
        }

        .store-base {
            position: absolute;
            bottom: 0;
            left: 50%;
            transform: translateX(-50%);
            width: 200px;
            height: 160px;
            background: #e0e7ff;
            border-radius: 12px 12px 0 0;
            z-index: 2;
            overflow: hidden;
            box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
        }
        
        /* Striped Awning */
        .store-awning {
            position: absolute;
            top: -30px;
            left: -10px;
            width: 220px;
            height: 40px;
            background: #4f46e5;
            border-radius: 8px 8px 0 0;
            z-index: 3;
            transform-origin: top center;
            animation: swing 4s ease-in-out infinite;
            display: flex;
        }
        
        .awning-stripe {
            flex: 1;
            background: #818cf8;
            height: 100%;
            margin: 0 2px;
            border-radius: 0 0 4px 4px;
        }
        .awning-stripe:first-child { margin-left: 0; }
        .awning-stripe:last-child { margin-right: 0; }

        /* Store Window */
        .store-window {
            position: absolute;
            top: 30px;
            left: 50%;
            transform: translateX(-50%);
            width: 140px;
            height: 80px;
            background: #312e81;
            border-radius: 8px;
            border: 4px solid #c7d2fe;
            overflow: hidden;
        }
        
        .window-light {
            position: absolute;
            top: -50%;
            left: -50%;
            width: 200%;
            height: 200%;
            background: linear-gradient(to right, transparent, rgba(255,255,255,0.3), transparent);
            transform: rotate(45deg);
            animation: shine 5s infinite;
        }

        /* Store Door */
        .store-door {
            position: absolute;
            bottom: 0;
            left: 50%;
            transform: translateX(-50%);
            width: 50px;
            height: 90px;
            background: #4338ca;
            border-top: 4px solid #c7d2fe;
        }
        .door-handle {
            position: absolute;
            right: 6px;
            top: 50%;
            width: 6px;
            height: 12px;
            background: #fbbf24;
            border-radius: 4px;
        }

        /* Floating Elements */
        .floater {
            position: absolute;
            z-index: 1;
            opacity: 0.8;
        }
        
        @keyframes shine {
            0% { transform: translateX(-100%) rotate(45deg); }
            20% { transform: translateX(100%) rotate(45deg); }
            100% { transform: translateX(100%) rotate(45deg); }
        }

        /* Input Autofill Fix */
        input:-webkit-autofill,
        input:-webkit-autofill:hover, 
        input:-webkit-autofill:focus, 
        input:-webkit-autofill:active{
            -webkit-box-shadow: 0 0 0 30px white inset !important;
            -webkit-text-fill-color: #0f172a !important;
            transition: background-color 5000s ease-in-out 0s;
        }
        .dark input:-webkit-autofill {
            -webkit-box-shadow: 0 0 0 30px #1e293b inset !important;
            -webkit-text-fill-color: #f1f5f9 !important;
        }
    </style>
</head>
<body class="antialiased bg-slate-50 dark:bg-slate-900 text-text-light dark:text-text-dark min-h-screen flex overflow-hidden selection:bg-primary selection:text-white">

    <!-- Background Elements -->
    <div class="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        <div class="absolute -top-[20%] -left-[10%] w-[50%] h-[50%] bg-primary/20 rounded-full blur-[120px] dark:bg-primary/10"></div>
        <div class="absolute top-[30%] -right-[10%] w-[40%] h-[40%] bg-purple-500/20 rounded-full blur-[120px] dark:bg-purple-500/10"></div>
    </div>

    <main class="relative z-10 w-full max-w-7xl mx-auto flex flex-col lg:flex-row h-screen">
        
        <!-- Left Side: Animation & Branding -->
        <section class="hidden lg:flex lg:w-1/2 xl:w-5/12 flex-col justify-center items-center p-12 relative bg-gradient-to-br from-indigo-50/50 to-purple-50/50 dark:from-slate-900/50 dark:to-indigo-900/20">
            
            <!-- 2D Animated Scene -->
            <div class="relative w-full max-w-md flex justify-center mb-12 animate-slide-in-left">
                <div class="store-scene">
                    <!-- Floating Elements -->
                    <div class="floater animate-float" style="top: 20px; left: 0;">
                        <div class="p-3 bg-white rounded-xl shadow-lg border border-indigo-100 dark:bg-slate-800 dark:border-indigo-500/30">
                            <i data-lucide="shopping-bag" class="text-indigo-500 w-8 h-8"></i>
                        </div>
                    </div>
                    <div class="floater animate-float-delayed" style="top: 50px; right: 0;">
                        <div class="p-3 bg-white rounded-xl shadow-lg border border-purple-100 dark:bg-slate-800 dark:border-purple-500/30">
                            <i data-lucide="package" class="text-purple-500 w-8 h-8"></i>
                        </div>
                    </div>
                    <div class="floater animate-float" style="bottom: 40px; right: 20px; animation-duration: 7s;">
                        <div class="p-3 bg-white rounded-xl shadow-lg border border-pink-100 dark:bg-slate-800 dark:border-pink-500/30">
                            <i data-lucide="tag" class="text-pink-500 w-6 h-6"></i>
                        </div>
                    </div>

                    <!-- Store Structure -->
                    <div class="store-base shadow-2xl">
                        <div class="store-awning">
                            <div class="awning-stripe"></div>
                            <div class="awning-stripe"></div>
                            <div class="awning-stripe"></div>
                            <div class="awning-stripe"></div>
                            <div class="awning-stripe"></div>
                        </div>
                        <div class="store-window">
                            <div class="window-light"></div>
                            <div class="absolute top-10 left-0 w-full h-1 bg-white/20"></div>
                            <div class="absolute bottom-10 left-0 w-full h-1 bg-white/20"></div>
                            <div class="absolute top-3 left-4 w-4 h-8 bg-pink-400 rounded-sm opacity-80"></div>
                            <div class="absolute top-3 left-10 w-4 h-6 bg-yellow-400 rounded-sm opacity-80"></div>
                            <div class="absolute bottom-3 left-6 w-4 h-8 bg-indigo-400 rounded-sm opacity-80"></div>
                        </div>
                        <div class="store-door">
                            <div class="door-handle"></div>
                        </div>
                    </div>
                </div>
            </div>

            <div class="text-center space-y-4 animate-slide-up" style="animation-delay: 0.2s;">
                <h1 class="text-4xl font-black text-slate-900 dark:text-white tracking-tight leading-tight">
                    Welcome to <br><span class="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600">Leonisa's Store</span>
                </h1>
                <p class="text-slate-500 dark:text-slate-400 font-medium text-lg max-w-sm mx-auto">
                    Manage your inventory, sales, and analytics in one beautiful dashboard.
                </p>
            </div>
        </section>

        <!-- Right Side: Login Form -->
        <section class="flex-1 flex items-center justify-center p-6 lg:p-12 relative">
            <div class="w-full max-w-md animate-slide-up" style="animation-delay: 0.4s;">
                
                <!-- Mobile Logo -->
                <div class="lg:hidden text-center mb-8 flex flex-col items-center">
                    <div class="inline-flex items-center justify-center w-16 h-16 bg-primary/10 dark:bg-primary/20 rounded-2xl mb-4">
                        <i data-lucide="store" class="w-8 h-8 text-primary"></i>
                    </div>
                    <h1 class="text-3xl font-black text-slate-900 dark:text-white tracking-tight">Leonisa's Store</h1>
                </div>

                <div class="glass-panel rounded-3xl shadow-2xl p-8 lg:p-10 relative overflow-hidden">
                    
                    <div class="mb-8">
                        <h2 class="text-2xl font-bold text-slate-900 dark:text-white mb-2">Sign In</h2>
                        <p class="text-slate-500 dark:text-slate-400 text-sm">Please enter your details to access your account.</p>
                    </div>

                    <!-- PHP Error Message -->
                    <?php if ($error): ?>
                    <div class="mb-6 p-4 bg-rose-50 dark:bg-rose-500/10 border border-rose-200/50 dark:border-rose-500/20 rounded-xl flex items-start gap-3 animate-shake">
                        <i data-lucide="alert-circle" class="w-5 h-5 text-rose-500 flex-shrink-0 mt-0.5"></i>
                        <div>
                            <p class="text-sm font-bold text-rose-700 dark:text-rose-400">Authentication Error</p>
                            <p class="text-sm text-rose-600/80 dark:text-rose-300/80"><?php echo h($error); ?></p>
                        </div>
                    </div>
                    <?php endif; ?>

                    <!-- Login Form -->
                    <form method="POST" action="" class="space-y-6" id="loginForm">
                        
                        <div class="group">
                            <label for="username" class="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2 group-focus-within:text-primary transition-colors">
                                Username
                            </label>
                            <div class="relative">
                                <div class="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                    <i data-lucide="user" class="w-5 h-5 text-slate-400 group-focus-within:text-primary transition-colors"></i>
                                </div>
                                <input 
                                    type="text" 
                                    id="username" 
                                    name="username" 
                                    required
                                    autofocus
                                    class="w-full pl-12 pr-4 py-3.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all shadow-sm"
                                    placeholder="Enter your username"
                                    value="<?php echo isset($_POST['username']) ? h($_POST['username']) : ''; ?>"
                                >
                            </div>
                        </div>

                        <div class="group">
                            <div class="flex justify-between items-center mb-2">
                                <label for="password" class="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider group-focus-within:text-primary transition-colors">
                                    Password
                                </label>
                            </div>
                            <div class="relative">
                                <div class="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                    <i data-lucide="lock" class="w-5 h-5 text-slate-400 group-focus-within:text-primary transition-colors"></i>
                                </div>
                                <input 
                                    type="password" 
                                    id="password" 
                                    name="password" 
                                    required
                                    class="w-full pl-12 pr-12 py-3.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all shadow-sm"
                                    placeholder="Enter your password"
                                >
                                <button type="button" id="togglePassword" class="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors">
                                    <i data-lucide="eye" class="w-5 h-5"></i>
                                </button>
                            </div>
                        </div>

                        <button 
                            type="submit"
                            class="group relative w-full bg-primary hover:bg-primary-hover text-white py-4 rounded-xl font-bold transition-all shadow-lg shadow-primary/30 hover:shadow-primary/40 active:scale-[0.98] flex items-center justify-center gap-2 overflow-hidden"
                        >
                            <span class="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:animate-[shimmer_1.5s_infinite]"></span>
                            
                            <span class="flex items-center gap-2">
                                <i data-lucide="log-in" class="w-5 h-5"></i>
                                <span>Sign In</span>
                            </span>
                        </button>
                    </form>

            
                </div>

                <!-- Footer -->
                <div class="flex flex-col items-center gap-4 mt-8">
                    <!-- Theme Toggle Button -->
                    <button 
                        id="theme-toggle" 
                        onclick="toggleTheme()" 
                        class="p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-slate-500 dark:text-slate-400 cursor-pointer border border-slate-200 dark:border-slate-700"
                        aria-label="Toggle dark mode"
                    >
                        <i data-lucide="moon" class="theme-icon-light block dark:hidden w-5 h-5"></i>
                        <i data-lucide="sun" class="theme-icon-dark hidden dark:block w-5 h-5 text-amber-500"></i>
                    </button>
                    <p class="text-center text-sm text-slate-400 dark:text-slate-500">
                        © <?php echo date('Y'); ?> Leonisa's Store. All rights reserved.
                    </p>
                </div>
            </div>
        </section>
    </main>

    <script>
        // Initialize Icons
        lucide.createIcons();

        // Theme Toggle Function (matches React implementation)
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
        }

        // Make toggleTheme globally available
        window.toggleTheme = toggleTheme;

        // Toggle Password Visibility
        const togglePasswordBtn = document.getElementById('togglePassword');
        const passwordInput = document.getElementById('password');

        togglePasswordBtn.addEventListener('click', () => {
            const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
            passwordInput.setAttribute('type', type);
            // Re-render icon dynamically
            togglePasswordBtn.innerHTML = type === 'password' 
                ? '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-eye"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>'
                : '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-eye-off"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7c.656 0 1.286-.046 1.89-.133"/><line x1="2" x2="22" y1="2" y2="22"/></svg>';
        });
    </script>
</body>
</html>