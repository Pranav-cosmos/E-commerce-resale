// Dynamic Product Fetching for Buyer Page
// API_URL is defined in ../shared/auth.js (loaded before this script)

document.addEventListener('DOMContentLoaded', async () => {
    const productGrid = document.getElementById('productGrid');
    const token = localStorage.getItem('cc-jwt-token');

    if (!token) {
        // Technically auth.js handles this, but just in case
        window.location.href = '../login/index.html';
        return;
    }

    try {
        const response = await fetch(`${API_URL}/products`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            if (response.status === 401 || response.status === 403) {
                localStorage.removeItem('cc-jwt-token');
                window.location.href = '../login/index.html';
            }
            throw new Error('Failed to fetch products');
        }

        const products = await response.json();
        renderProducts(products);

    } catch (err) {
        console.error(err);
        productGrid.innerHTML = `<div style="text-align: center; grid-column: 1/-1; padding: 2rem;">
            <p class="text-danger">Failed to load products. Ensure the MySQL server is running.</p>
        </div>`;
    }
});

function renderProducts(products) {
    const productGrid = document.getElementById('productGrid');
    productGrid.innerHTML = ''; // clear hardcoded/loading

    if (products.length === 0) {
        productGrid.innerHTML = `<div style="text-align: center; grid-column: 1/-1; padding: 2rem;"><p class="text-muted">No products available.</p></div>`;
        return;
    }

    products.forEach(p => {
        const card = document.createElement('div');
        card.className = 'product-card';
        card.dataset.category = p.Category;

        // Default placeholder if image is missing
        const img = p.ImageUrl || 'https://via.placeholder.com/600x400?text=No+Image';

        card.innerHTML = `
            <img src="${img}" alt="${p.Title}" class="product-img">
            <div class="product-info">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
                    <div class="product-category">${p.Category}</div>
                    <span class="text-muted" style="font-size: 0.8rem;">Seller: ${p.SellerName}</span>
                </div>
                <h3 class="product-title">${p.Title}</h3>
                <p class="text-muted" style="font-size: 0.875rem; margin-bottom: 0.5rem; height: 40px; overflow: hidden;">
                    ${p.Description}
                </p>
                <div class="product-price">₹${p.Price}</div>
                <div class="product-footer">
                    <a href="../chat/index.html?item=${p.ProductId}" class="btn btn-primary" style="width: 100%; text-align: center;">💬 Chat & Negotiate</a>
                </div>
            </div>
        `;
        productGrid.appendChild(card);
    });

    // Reattach search bar logic after render
    attachSearchLogic();
}

function attachSearchLogic() {
    const searchInput = document.getElementById('searchInput');
    const filterBtns = document.querySelectorAll('.filter-btn');

    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            const query = e.target.value.toLowerCase();
            document.querySelectorAll('.product-card').forEach(card => {
                const title = card.querySelector('.product-title').textContent.toLowerCase();
                const desc = card.querySelector('.text-muted').textContent.toLowerCase();
                const currentFilter = document.querySelector('.filter-btn.active').dataset.filter;
                
                const matchesSearch = title.includes(query) || desc.includes(query);
                const matchesFilter = currentFilter === 'all' || card.dataset.category === currentFilter;

                card.style.display = (matchesSearch && matchesFilter) ? 'flex' : 'none';
            });
        });
    }

    if (filterBtns) {
        filterBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                filterBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                
                const filter = btn.dataset.filter;
                const query = searchInput ? searchInput.value.toLowerCase() : '';

                document.querySelectorAll('.product-card').forEach(card => {
                    const title = card.querySelector('.product-title').textContent.toLowerCase();
                    const desc = card.querySelector('.text-muted').textContent.toLowerCase();
                    
                    const matchesSearch = title.includes(query) || desc.includes(query);
                    const matchesFilter = filter === 'all' || card.dataset.category === filter;

                    card.style.display = (matchesSearch && matchesFilter) ? 'flex' : 'none';
                });
            });
        });
    }
}