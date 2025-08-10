// Dark mode toggle functionality
(function() {
    // Check for saved theme preference or default to light mode
    const currentTheme = localStorage.getItem('theme') || 'light';
    
    // Apply the theme on initial load
    if (currentTheme === 'dark') {
        document.documentElement.classList.add('dark');
    }
    
    // Toggle theme function
    const toggleTheme = () => {
        const isDark = document.documentElement.classList.contains('dark');
        
        if (isDark) {
            document.documentElement.classList.remove('dark');
            localStorage.setItem('theme', 'light');
        } else {
            document.documentElement.classList.add('dark');
            localStorage.setItem('theme', 'dark');
        }
    };
    
    // Wait for DOM to be ready
    document.addEventListener('DOMContentLoaded', function() {
        // Only create a toggle for the sidebar if it exists
        const sidebar = document.querySelector('.sidebar');
        if (sidebar && !sidebar.querySelector('.theme-toggle-sidebar')) {
            const sidebarToggle = document.createElement('div');
            sidebarToggle.className = 'theme-toggle-sidebar mt-auto p-4 border-t border-gray-200 dark:border-gray-700';
            sidebarToggle.innerHTML = `
                <button class="sidebar-theme-btn w-full flex items-center justify-between p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors duration-200">
                    <span class="text-sm font-medium text-gray-700 dark:text-gray-300">Dark Mode</span>
                    <div class="theme-toggle">
                        <div class="theme-toggle-track">
                            <div class="theme-toggle-thumb"></div>
                        </div>
                    </div>
                </button>
            `;
            
            // Add event listener to sidebar toggle
            sidebarToggle.querySelector('.sidebar-theme-btn').addEventListener('click', function(e) {
                e.preventDefault();
                toggleTheme();
            });
            
            sidebar.appendChild(sidebarToggle);
        }
        
        // For pages without sidebar (login/register), add a simple toggle button
        if (!sidebar) {
            const simpleToggle = document.createElement('button');
            simpleToggle.className = 'fixed bottom-4 right-4 z-50 p-3 rounded-full bg-white dark:bg-gray-800 shadow-lg hover:shadow-xl transition-all duration-200';
            simpleToggle.setAttribute('aria-label', 'Toggle dark mode');
            simpleToggle.innerHTML = `
                <svg class="sun-icon w-6 h-6 text-yellow-500 dark:hidden" fill="currentColor" viewBox="0 0 20 20">
                    <path fill-rule="evenodd" d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.707-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 6.464A1 1 0 106.465 5.05l-.708-.707a1 1 0 00-1.414 1.414l.707.707zm1.414 8.486l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 1.414zM4 11a1 1 0 100-2H3a1 1 0 000 2h1z" clip-rule="evenodd"></path>
                </svg>
                <svg class="moon-icon w-6 h-6 text-gray-300 hidden dark:block" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z"></path>
                </svg>
            `;
            
            simpleToggle.addEventListener('click', toggleTheme);
            document.body.appendChild(simpleToggle);
        }
        
        // Make toggleTheme globally available
        window.toggleTheme = toggleTheme;
    });
})();