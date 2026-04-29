/* ===== Requests Board — Database-Backed ===== */

const token = localStorage.getItem('cc-jwt-token');

// ── Modal open/close ──
const modal = document.getElementById('addRequestModal');
document.getElementById('openRequestModal').addEventListener('click', () => modal.classList.add('active'));
document.getElementById('closeReqModal').addEventListener('click', () => modal.classList.remove('active'));
modal.addEventListener('click', (e) => { if (e.target === modal) modal.classList.remove('active'); });

// ── Load all requests from API ──
async function loadRequests() {
    const grid = document.getElementById('requestsGrid');
    try {
        const res = await fetch(`${API_URL}/requests`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (!res.ok) throw new Error('Failed to load requests');
        const requests = await res.json();
        renderRequests(requests);
    } catch (err) {
        console.error('loadRequests:', err);
        grid.innerHTML = `<div style="text-align:center; grid-column:1/-1; padding:2rem;">
            <p class="text-danger">Failed to load requests. Ensure the server is running.</p>
        </div>`;
    }
}

// ── Render request cards ──
function renderRequests(requests) {
    const grid = document.getElementById('requestsGrid');
    grid.innerHTML = '';

    if (requests.length === 0) {
        grid.innerHTML = `<div style="text-align:center; grid-column:1/-1; padding:2rem;">
            <p class="text-muted">No requests yet. Be the first to post one!</p>
        </div>`;
        return;
    }

    // Use stored user-id from localStorage instead of decoding JWT client-side
    const currentUserId = parseInt(localStorage.getItem('user-id') || '0', 10);

    requests.forEach(r => {
        const card = document.createElement('div');
        card.className = 'product-card';
        card.style.padding = '1.5rem';
        card.style.display = 'block';

        const minP = r.MinPrice ? `₹${Number(r.MinPrice).toLocaleString()}` : '?';
        const maxP = r.MaxPrice ? `₹${Number(r.MaxPrice).toLocaleString()}` : '?';
        const deptLabel = r.RequesterDept ? ` (${r.RequesterDept})` : '';

        const isOwn = currentUserId === r.UserId;
        const actionBtn = isOwn
            ? `<button class="btn" style="padding:0.5rem 1rem; border:1px solid var(--danger-color,#ef4444); color:var(--danger-color,#ef4444); background:none; border-radius:0.5rem; cursor:pointer;" onclick="deleteRequest(${r.RequestId})">🗑 Delete</button>`
            : `<button class="btn btn-outline" style="padding:0.5rem 1rem;" onclick="respondToRequest(${r.UserId}, '${r.ItemName.replace(/'/g, "\\'")}')">I have this!</button>`;

        card.innerHTML = `
            <div style="display: flex; justify-content: space-between; margin-bottom: 1rem;">
                <span style="background: rgba(59, 130, 246, 0.1); color: var(--primary-color); padding: 0.25rem 0.75rem; border-radius: 1rem; font-size: 0.875rem; font-weight: 600;">${r.Category}</span>
                <span class="text-muted" style="font-size: 0.875rem;">Wanted by ${r.RequesterName}${deptLabel}</span>
            </div>
            <h3>${r.ItemName}</h3>
            <p class="text-muted" style="margin-bottom: 1.5rem;">${r.Description || 'No additional details provided.'}</p>
            <div style="border-top: 1px solid var(--border-color); padding-top: 1rem; display: flex; justify-content: space-between; align-items: center;">
                <div>
                    <div style="font-size: 0.875rem; color: var(--text-muted);">Willing to pay</div>
                    <div style="font-size: 1.25rem; font-weight: 700;">${minP} - ${maxP}</div>
                </div>
                ${actionBtn}
            </div>
        `;
        grid.appendChild(card);
    });
}

// ── "I have this!" — create a request-based conversation ──
async function respondToRequest(requesterId, itemName) {
    try {
        const res = await fetch(`${API_URL}/conversations/request`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ requesterId })
        });
        const data = await res.json();
        if (!res.ok) {
            alert(data.error || 'Failed to start conversation');
            return;
        }
        // Navigate to chat page with the conversation open
        window.location.href = `../chat/index.html?conv=${data.conversationId}`;
    } catch (err) {
        console.error(err);
        alert('Server error. Please try again.');
    }
}

// ── Delete your own request ──
async function deleteRequest(requestId) {
    if (!confirm('Delete this request?')) return;
    try {
        const res = await fetch(`${API_URL}/requests/${requestId}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        if (!res.ok) {
            alert(data.error || 'Failed to delete request');
            return;
        }
        await loadRequests(); // Refresh the board
    } catch (err) {
        console.error(err);
        alert('Server error. Please try again.');
    }
}

// ── Post a new request ──
document.getElementById('reqForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const itemName = document.getElementById('reqItemName').value.trim();
    const category = document.getElementById('reqCategory').value;
    const minPrice = parseFloat(document.getElementById('reqMinPrice').value) || null;
    const maxPrice = parseFloat(document.getElementById('reqMaxPrice').value) || null;
    const description = document.getElementById('reqDescription').value.trim();

    if (!itemName || !category) {
        alert('Please fill in item name and category.');
        return;
    }

    try {
        const res = await fetch(`${API_URL}/requests`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ itemName, category, minPrice, maxPrice, description })
        });
        const data = await res.json();
        if (res.ok) {
            modal.classList.remove('active');
            document.getElementById('reqForm').reset();
            await loadRequests(); // Reload the board
        } else {
            alert(data.error || 'Failed to post request.');
        }
    } catch (err) {
        console.error(err);
        alert('Server error. Please try again.');
    }
});

// ── Init ──
document.addEventListener('DOMContentLoaded', () => {
    loadRequests();
});