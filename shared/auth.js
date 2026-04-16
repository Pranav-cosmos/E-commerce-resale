/**
 * Mock file representing Supabase Auth Logic for CampusCart.
 * The front-end checks the domain constraint before proceeding.
 */

document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('loginForm');
    
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const emailField = document.getElementById('email').value.trim();
            const emailError = document.getElementById('emailError');
            
            // Front-end restriction for college domain
            if (!emailField.endsWith('@pccoepune.org')) {
                emailError.style.display = 'block';
                return;
            }
            
            emailError.style.display = 'none';

            // Simulate Supabase API Call Processing
            const submitBtn = loginForm.querySelector('button');
            const originalText = submitBtn.textContent;
            submitBtn.textContent = 'Authenticating...';
            submitBtn.disabled = true;

            setTimeout(() => {
                // Simulate saving a JWT token / Session state to LocalStorage
                localStorage.setItem('sb-token', 'mock_supabase_jwt_session_token');
                localStorage.setItem('user-email', emailField);
                
                alert('Login Successful via Supabase! Redirecting...');
                window.location.href = '../home/index.html';
            }, 1000);
        });
    }

    // Protect certain pages via simple JS redirect (for UI demo purposes)
    const protectedPages = ['buyer', 'seller', 'chat', 'requests', 'admin'];
    const currentPath = window.location.pathname.split('/').slice(-2, -1)[0]; // get the folder name
    
    // Commenting out the strict redirect so you can view all pages without forcing login
    // but demonstrating the architecture:
    /*
    if (protectedPages.includes(currentPath) && !localStorage.getItem('sb-token')) {
        window.location.href = '../login/index.html';
    }
    */
});
