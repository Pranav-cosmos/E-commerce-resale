document.getElementById('signupForm').addEventListener('submit', async function(e) {
    e.preventDefault();

    const fullName = document.getElementById('fullName').value.trim();
    const email = document.getElementById('email').value.trim();
    const rollNumber = document.getElementById('rollNumber').value.trim();
    const department = document.getElementById('department').value.trim();
    const phone = document.getElementById('phone').value.trim();
    const password = document.getElementById('password').value.trim();
    
    const errorBox = document.getElementById('signupError');
    errorBox.style.display = 'none';

    // Basic frontend validation
    if (!email.endsWith('@pccoepune.org')) {
        errorBox.textContent = "Email must end with @pccoepune.org";
        errorBox.style.display = 'block';
        return;
    }

    try {
        const response = await fetch('http://localhost:3000/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ fullName, email, rollNumber, department, phone, password })
        });

        const data = await response.json();

        if (response.ok) {
            alert('🎉 Registration successful! You can now log in.');
            window.location.href = 'index.html'; // redirect to login
        } else {
            errorBox.textContent = data.error || 'Failed to register account.';
            errorBox.style.display = 'block';
        }
    } catch (err) {
        console.error(err);
        errorBox.textContent = "Server offline. Ensure the Node backend/MySQL is running.";
        errorBox.style.display = 'block';
    }
});
