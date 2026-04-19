// Seller Form — POST product to backend API
// API_URL is defined in ../shared/auth.js (loaded before this script)

document.getElementById('sellForm').addEventListener('submit', async function (e) {
    e.preventDefault();

    const token = localStorage.getItem('cc-jwt-token');
    if (!token) {
        alert('You must be logged in to list a product.');
        window.location.href = '../login/index.html';
        return;
    }

    // Gather form values
    const title = document.getElementById('productName').value.trim();
    const category = document.getElementById('category').value;
    const price = parseFloat(document.getElementById('price').value);
    const description = document.getElementById('productDesc').value.trim();

    // imageUrl is optional — no file upload in the current form, so we leave it null
    const imageUrl = null;

    if (!title || !category || !price || !description) {
        alert('Please fill in all required fields.');
        return;
    }

    try {
        const response = await fetch(`${API_URL}/products`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ title, description, category, price, imageUrl })
        });

        const data = await response.json();

        if (response.ok) {
            alert('🎉 Item listed successfully! Buyers can now find it.');
            window.location.href = '../buyer/index.html';
        } else {
            if (response.status === 401 || response.status === 403) {
                alert('Session expired. Please log in again.');
                localStorage.removeItem('cc-jwt-token');
                window.location.href = '../login/index.html';
            } else {
                alert(data.error || 'Failed to list the product. Please try again.');
            }
        }
    } catch (err) {
        console.error('Seller form error:', err);
        alert('Server offline. Ensure the Node backend and MySQL are running.');
    }
});
