// Check authentication on page load
(function checkAuth() {
    const token = localStorage.getItem('token');
    const currentPage = window.location.pathname;

    // Allow login page without token
    if (currentPage.includes('login.html')) {
        if (token) {
            window.location.href = 'dashboard.html';
        }
        return;
    }

    // Require token for all other admin pages
    if (!token) {
        window.location.href = 'login.html';
        return;
    }

    // Verify token is still valid
    api.auth.me().catch(() => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = 'login.html';
    });
})();

// Logout function
function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = 'login.html';
}

// Get current user
function getCurrentUser() {
    const userStr = localStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
}
