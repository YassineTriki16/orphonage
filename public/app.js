// Common authentication check
async function checkAuth() {
    try {
        const response = await fetch('/api/auth/me');
        if (!response.ok) {
            window.location.href = '/index.html';
            return null;
        }
        const data = await response.json();
        return data.user;
    } catch (error) {
        console.error('Auth check failed:', error);
        window.location.href = '/index.html';
        return null;
    }
}

// Logout handler
async function handleLogout() {
    try {
        await fetch('/api/auth/logout', { method: 'POST' });
        window.location.href = '/index.html';
    } catch (error) {
        console.error('Logout failed:', error);
    }
}

// Shared UI helper
function showMessage(msg, type = 'info') {
    const messageEl = document.getElementById('message');
    if (!messageEl) return;

    messageEl.textContent = msg;
    messageEl.className = `message ${type}`;
    messageEl.style.display = 'block';

    setTimeout(() => {
        messageEl.textContent = '';
        messageEl.className = 'message';
        messageEl.style.display = 'none';
    }, 5000);
}
