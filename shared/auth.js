/**
 * shared/auth.js
 * Handles JWT token storage, simple route protection, and Login submissions.
 */

// Global constant to the backend API
const API_URL = 'http://localhost:3000/api';

document.addEventListener('DOMContentLoaded', () => {

    // 1. Route Protection Logic
    const protectedPages = ['buyer', 'seller', 'chat', 'requests'];
    // Robust path detection — works with trailing slashes and file:// protocol
    const pathParts = window.location.pathname.replace(/\/index\.html$/, '').split('/');
    const currentFolderPath = pathParts[pathParts.length - 1] || pathParts[pathParts.length - 2] || '';

    const token = localStorage.getItem('cc-jwt-token');

    if (protectedPages.includes(currentFolderPath) && !token) {
        // Missing token on a protected route! Boot them to login.
        alert('Access Denied. Please log in first.');
        window.location.href = '../login/index.html';
    }

    // 2. Login Form Handling (only if on login page)
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const emailField = document.getElementById('email').value.trim();
            const passwordField = document.getElementById('password').value.trim();
            const emailError = document.getElementById('emailError');

            emailError.style.display = 'none';

            // Base validation
            if (!emailField.endsWith('@pccoepune.org')) {
                emailError.textContent = "Email must end with @pccoepune.org";
                emailError.style.display = 'block';
                return;
            }

            try {
                // Post to our new MySQL Express Backend
                const response = await fetch(`${API_URL}/auth/login`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email: emailField, password: passwordField })
                });

                const data = await response.json();

                if (response.ok) {
                    // Success! Store the issued JWT token and user info
                    localStorage.setItem('cc-jwt-token', data.token);
                    localStorage.setItem('user-email', data.user.email);
                    localStorage.setItem('user-name', data.user.name);
                    localStorage.setItem('user-id', String(data.user.id));
                    
                    alert('Login Successful via MySQL! Redirecting...');
                    window.location.href = '../home/index.html';
                } else {
                    // Fail! Inform the user
                    emailError.textContent = data.error || 'Server rejected login.';
                    emailError.style.display = 'block';
                }

            } catch (err) {
                console.error(err);
                emailError.textContent = "Server offline. Ensure the Node backend/MySQL is running.";
                emailError.style.display = 'block';
            }
        });
    }

    // 3. Dynamic Navbar Profile Injection
    const userName = localStorage.getItem('user-name');
    const navLinksContainer = document.querySelector('.nav-links');
    
    if (userName && navLinksContainer) {
        // Show Username
        const userDisplay = document.createElement('span');
        userDisplay.innerHTML = `👤 <strong>${userName}</strong>`;
        userDisplay.style.marginLeft = 'auto';
        userDisplay.style.color = 'var(--primary-color)';
        navLinksContainer.appendChild(userDisplay);
        
        // Show Logout Button
        const inlineLogoutBtn = document.createElement('button');
        inlineLogoutBtn.textContent = 'Logout';
        inlineLogoutBtn.className = 'btn';
        inlineLogoutBtn.style.padding = '0.3rem 0.8rem';
        inlineLogoutBtn.style.fontSize = '0.8rem';
        inlineLogoutBtn.style.marginLeft = '0.5rem';
        
        inlineLogoutBtn.addEventListener('click', () => {
            localStorage.removeItem('cc-jwt-token');
            localStorage.removeItem('user-email');
            localStorage.removeItem('user-name');
            localStorage.removeItem('user-id');
            window.location.href = '../login/index.html';
        });
        navLinksContainer.appendChild(inlineLogoutBtn);
    } else if (!userName && navLinksContainer && currentFolderPath !== 'login' && currentFolderPath !== 'signup' && currentFolderPath !== '') {
        // Show Login Button for guests
        const loginLink = document.createElement('a');
        loginLink.href = '../login/index.html';
        loginLink.textContent = 'Log in';
        loginLink.style.marginLeft = 'auto';
        navLinksContainer.appendChild(loginLink);
    }
});
