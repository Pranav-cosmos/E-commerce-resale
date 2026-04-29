/* ===== Chat Page — Database-Synced Version ===== */

// API_URL is defined in ../shared/auth.js (loaded before this script)

const token = localStorage.getItem('cc-jwt-token');

// Use the stored user-id from localStorage (set on login) instead of decoding JWT client-side
const currentUserId = parseInt(localStorage.getItem('user-id') || '0', 10);

// ── DOM references ──
const messagesArea     = document.getElementById('messagesArea');
const chatInput        = document.getElementById('chatInput');
const sendMsgBtn       = document.getElementById('sendMsgBtn');
const proposeOfferBtn  = document.getElementById('proposeOfferBtn');
const proposeOfferModal = document.getElementById('proposeOfferModal');
const closeProposeModal = document.getElementById('closeProposeModal');
const proposeForm       = document.getElementById('proposeForm');
const chatHeaderLeft   = document.getElementById('chatHeaderLeft');
const chatHeaderRight  = document.getElementById('chatHeaderRight');
const itemContextBar   = document.getElementById('itemContextBar');

let currentConversationId   = null;
let currentConversationData = null;
let conversations = [];

// ── Helpers ──
function scrollToBottom() { messagesArea.scrollTop = messagesArea.scrollHeight; }

function timeNow() {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatTime(dateStr) {
    const d = new Date(dateStr);
    const now = new Date();
    const diff = now - d;
    if (diff < 86400000) return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (diff < 172800000) return 'Yesterday';
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

function getInitials(name) {
    if (!name) return '?';
    return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
}

const avatarColors = [
    'linear-gradient(135deg, #3b82f6, #8b5cf6)',
    'linear-gradient(135deg, #ec4899, #f97316)',
    'linear-gradient(135deg, #22c55e, #06b6d4)',
    'linear-gradient(135deg, #f59e0b, #ef4444)',
    'linear-gradient(135deg, #6366f1, #a855f7)',
];
function avatarBg(i) { return avatarColors[i % avatarColors.length]; }

// ── Load conversations from API ──
async function loadConversations() {
    try {
        const res = await fetch(`${API_URL}/conversations`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (!res.ok) throw new Error('Failed to load conversations');
        conversations = await res.json();
        renderSidebar();

        // Deep-link support: ?item=ProductId (from Browse page)
        const params = new URLSearchParams(window.location.search);
        const itemId = params.get('item');
        const convId = params.get('conv');

        if (itemId) {
            await openOrCreateForProduct(parseInt(itemId));
        } else if (convId) {
            await openConversation(parseInt(convId));
        } else if (conversations.length > 0) {
            await openConversation(conversations[0].ConversationId);
        }
    } catch (err) {
        console.error('loadConversations:', err);
    }
}

// ── Render sidebar ──
function renderSidebar() {
    const list = document.querySelector('.conversation-list');
    list.innerHTML = '';

    if (conversations.length === 0) {
        list.innerHTML = `
            <div style="text-align:center; padding:2rem; color:var(--text-muted);">
                <p>No conversations yet</p>
                <p style="font-size:0.8rem; margin-top:0.5rem;">Browse items to start chatting</p>
            </div>`;
        messagesArea.innerHTML = `
            <div style="text-align:center; padding:4rem; color:var(--text-muted);">
                <p style="font-size:2rem;">💬</p>
                <p>Select a conversation or browse items to start chatting</p>
            </div>`;
        chatHeaderLeft.innerHTML  = '';
        chatHeaderRight.innerHTML = '';
        itemContextBar.innerHTML  = '';
        return;
    }

    conversations.forEach((c, i) => {
        const otherName = (c.BuyerId === currentUserId) ? c.SellerName : c.BuyerName;
        const initials  = getInitials(otherName);
        const preview   = c.LastMessage
            ? (c.LastMessage.length > 35 ? c.LastMessage.slice(0, 35) + '…' : c.LastMessage)
            : 'No messages yet';
        const time = c.LastMessageTime ? formatTime(c.LastMessageTime) : '';

        const el = document.createElement('div');
        el.className = 'conversation-item' + (c.ConversationId === currentConversationId ? ' active' : '');
        el.dataset.convId = c.ConversationId;
        el.innerHTML = `
            <div class="conv-avatar" style="background:${avatarBg(i)}">${initials}</div>
            <div class="conv-info">
                <div class="conv-name">${otherName}</div>
                <div class="conv-preview">${preview}</div>
            </div>
            <div class="conv-meta">
                <div class="conv-time">${time}</div>
            </div>`;
        el.addEventListener('click', () => openConversation(c.ConversationId));
        list.appendChild(el);
    });
}

// ── Open / create conversation for a product (from Browse page) ──
async function openOrCreateForProduct(productId) {
    try {
        const res = await fetch(`${API_URL}/conversations`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ productId })
        });
        const data = await res.json();
        if (!res.ok) {
            console.error(data.error);
            // If user is the seller, show a friendly message
            if (data.error === 'Cannot chat with yourself') {
                messagesArea.innerHTML = `
                    <div style="text-align:center; padding:4rem; color:var(--text-muted);">
                        <p style="font-size:2rem;">🙅</p>
                        <p>This is your own listing. You can't chat with yourself!</p>
                        <a href="../buyer/index.html" class="btn btn-primary" style="margin-top:1rem;">Browse Other Items</a>
                    </div>`;
            }
            return;
        }

        if (!data.existing) {
            // Reload the list so the new conversation appears in sidebar
            const r2 = await fetch(`${API_URL}/conversations`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            conversations = await r2.json();
            renderSidebar();
        }
        await openConversation(data.conversationId);
    } catch (err) { console.error(err); }
}

// ── Open a specific conversation ──
async function openConversation(convId) {
    currentConversationId = convId;

    // Highlight in sidebar
    document.querySelectorAll('.conversation-item').forEach(el => {
        el.classList.toggle('active', parseInt(el.dataset.convId) === convId);
    });

    try {
        const res = await fetch(`${API_URL}/conversations/${convId}/messages`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (!res.ok) throw new Error('Failed to load messages');
        const data = await res.json();
        currentConversationData = data.conversation;
        renderHeader(data.conversation);
        renderMessages(data.messages, data.conversation);
    } catch (err) { console.error(err); }
}

// ── Render chat header + item bar ──
function renderHeader(conv) {
    const otherName = (conv.BuyerId === currentUserId) ? conv.SellerName : conv.BuyerName;
    const idx = conversations.findIndex(c => c.ConversationId === conv.ConversationId);
    const initials = getInitials(otherName);

    chatHeaderLeft.innerHTML = `
        <div class="conv-avatar" style="background:${avatarBg(idx >= 0 ? idx : 0)}">${initials}</div>
        <div class="chat-header-info">
            <h4>${otherName}</h4>
            <span>${conv.ProductTitle || 'Direct Chat'}</span>
        </div>`;
    chatHeaderRight.innerHTML = `
        <span style="font-size:0.8rem;color:var(--success-color);font-weight:600;">● Online</span>
        <button id="deleteChatBtn" title="Delete this conversation" style="background:none;border:1px solid var(--danger-color, #ef4444);color:var(--danger-color, #ef4444);border-radius:0.5rem;padding:0.35rem 0.75rem;cursor:pointer;font-size:0.8rem;font-weight:600;transition:all 0.2s;">🗑 Delete</button>
    `;
    document.getElementById('deleteChatBtn').addEventListener('click', () => deleteConversation(conv.ConversationId));

    // Item context bar — only show if there's a product linked
    if (conv.ProductTitle) {
        const img = conv.ProductImage || 'https://via.placeholder.com/100x100?text=No+Image';
        itemContextBar.innerHTML = `
            <img src="${img}" alt="${conv.ProductTitle || ''}">
            <div>
                <strong>${conv.ProductTitle || 'Product'}</strong>
                <span class="text-muted"> — Asking ₹${conv.ProductPrice || '?'}</span>
            </div>`;
        itemContextBar.style.display = '';
    } else {
        itemContextBar.innerHTML = '';
        itemContextBar.style.display = 'none';
    }
}

// ── Render messages ──
function renderMessages(messages, conv) {
    messagesArea.innerHTML = '';

    if (messages.length === 0) {
        messagesArea.innerHTML = `
            <div style="text-align:center; padding:2rem; color:var(--text-muted);">
                <p>No messages yet. Say hello! 👋</p>
            </div>`;
        scrollToBottom();
        return;
    }

    messages.forEach(msg => {
        const el = document.createElement('div');

        if (msg.MessageType === 'system') {
            el.className = 'message system';
            el.textContent = msg.MessageText;

        } else if (msg.MessageType === 'offer') {
            el.className = 'offer-card';
            const mine = msg.SenderId === currentUserId;
            el.innerHTML = `
                <div style="font-size:0.875rem;color:var(--text-muted);">${mine ? 'You' : msg.SenderName} proposed a deal</div>
                <div class="offer-amount">₹${parseInt(msg.MessageText).toLocaleString()}</div>
                <div style="font-size:0.8rem;color:var(--text-muted);margin-bottom:0.5rem;">${conv.ProductTitle || 'Item'} • COD</div>`;

            // Only show accept/decline buttons for the OTHER person when conversation is still active
            if (!mine && conv.Status === 'active') {
                const actions = document.createElement('div');
                actions.className = 'offer-actions';
                actions.innerHTML = `
                    <button class="offer-accept">✓ Accept Deal</button>
                    <button class="offer-decline">✕ Decline</button>`;
                actions.querySelector('.offer-accept').addEventListener('click', () => acceptOffer(msg.MessageText));
                actions.querySelector('.offer-decline').addEventListener('click', () => declineOffer());
                el.appendChild(actions);
            }

        } else {
            const mine = msg.SenderId === currentUserId;
            el.className = `message ${mine ? 'sent' : 'received'}`;
            el.innerHTML = `${msg.MessageText} <span class="msg-time">${formatTime(msg.SentAt)}</span>`;
        }

        messagesArea.appendChild(el);
    });

    // If contact was revealed (deal accepted), show contact card for BOTH users
    if (conv.ContactRevealed) {
        const isBuyer = conv.BuyerId === currentUserId;
        const otherName  = isBuyer ? conv.SellerName : conv.BuyerName;
        const otherPhone = isBuyer ? conv.SellerPhone : conv.BuyerPhone;
        const myName     = isBuyer ? conv.BuyerName : conv.SellerName;
        const myPhone    = isBuyer ? conv.BuyerPhone : conv.SellerPhone;

        const card = document.createElement('div');
        card.className = 'contact-reveal';
        card.innerHTML = `
            <h4>🔓 Deal Accepted — Contact Details Revealed</h4>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:1rem; margin-top:1rem; text-align:left;">
                <div>
                    <div style="font-size:0.8rem; color:var(--text-muted); margin-bottom:0.25rem;">Their Contact</div>
                    <p style="margin-bottom:0.25rem"><strong>${otherName}</strong></p>
                    <p class="phone-number">📞 ${otherPhone}</p>
                </div>
                <div>
                    <div style="font-size:0.8rem; color:var(--text-muted); margin-bottom:0.25rem;">Your Contact (shared)</div>
                    <p style="margin-bottom:0.25rem"><strong>${myName}</strong></p>
                    <p class="phone-number">📞 ${myPhone}</p>
                </div>
            </div>
            ${conv.AgreedPrice ? `<p style="margin-top:1rem;font-weight:700;color:var(--success-color);">Agreed Price: ₹${Number(conv.AgreedPrice).toLocaleString()}</p>` : ''}
            <p style="margin-top:0.75rem;font-size:0.8rem;color:var(--text-muted);">
                Meet on campus to complete COD. Inspect the item before paying.
            </p>`;
        messagesArea.appendChild(card);
    }

    scrollToBottom();
}

// ── Send a text message ──
async function sendMessage() {
    const text = chatInput.value.trim();
    if (!text || !currentConversationId) return;

    // Optimistic UI
    const el = document.createElement('div');
    el.className = 'message sent';
    el.innerHTML = `${text} <span class="msg-time">${timeNow()}</span>`;
    messagesArea.appendChild(el);
    chatInput.value = '';
    scrollToBottom();
    updateSidebarPreview(text);

    try {
        await fetch(`${API_URL}/conversations/${currentConversationId}/messages`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ messageText: text, messageType: 'text' })
        });
    } catch (err) { console.error('send failed:', err); }
}

function updateSidebarPreview(text) {
    const item = document.querySelector(`.conversation-item[data-conv-id="${currentConversationId}"]`);
    if (!item) return;
    const p = item.querySelector('.conv-preview');
    if (p) p.textContent = text.length > 35 ? text.slice(0, 35) + '…' : text;
    const t = item.querySelector('.conv-time');
    if (t) t.textContent = timeNow();
}

function appendSystemMessage(text) {
    const el = document.createElement('div');
    el.className = 'message system';
    el.textContent = text;
    messagesArea.appendChild(el);
}

// ── Accept offer — calls server endpoint to update status + reveal contacts ──
async function acceptOffer(price) {
    if (!currentConversationId) return;
    try {
        const res = await fetch(`${API_URL}/conversations/${currentConversationId}/accept`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ price: parseInt(price) })
        });
        if (!res.ok) {
            const err = await res.json();
            console.error('Accept failed:', err);
            return;
        }
        // Reload the conversation to show updated state + contact card
        await openConversation(currentConversationId);
    } catch (err) { console.error(err); }
}

// ── Delete a conversation ──
async function deleteConversation(convId) {
    if (!confirm('Are you sure you want to delete this conversation? This cannot be undone.')) return;
    try {
        const res = await fetch(`${API_URL}/conversations/${convId}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (!res.ok) {
            const err = await res.json();
            alert(err.error || 'Failed to delete conversation');
            return;
        }
        // Reload everything
        currentConversationId = null;
        currentConversationData = null;
        await loadConversations();
    } catch (err) { console.error(err); }
}

// ── Decline offer — inserts system message, conversation stays active ──
async function declineOffer() {
    if (!currentConversationId) return;
    try {
        const res = await fetch(`${API_URL}/conversations/${currentConversationId}/decline`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({})
        });
        if (!res.ok) {
            const err = await res.json();
            console.error('Decline failed:', err);
            return;
        }
        // Reload — offer buttons will be gone (system message added), chat stays active
        await openConversation(currentConversationId);
    } catch (err) { console.error(err); }
}

// ── Event listeners ──
sendMsgBtn.addEventListener('click', sendMessage);
chatInput.addEventListener('keypress', e => { if (e.key === 'Enter') sendMessage(); });

proposeOfferBtn.addEventListener('click', () => {
    if (!currentConversationId) return;
    proposeOfferModal.classList.add('active');
});
closeProposeModal.addEventListener('click', () => proposeOfferModal.classList.remove('active'));
proposeOfferModal.addEventListener('click', e => {
    if (e.target === proposeOfferModal) proposeOfferModal.classList.remove('active');
});

proposeForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const price = document.getElementById('proposePrice').value;
    if (!price || !currentConversationId) return;
    proposeOfferModal.classList.remove('active');

    try {
        await fetch(`${API_URL}/conversations/${currentConversationId}/messages`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ messageText: price, messageType: 'offer' })
        });
        await openConversation(currentConversationId);
    } catch (err) { console.error(err); }

    document.getElementById('proposePrice').value = '';
});

// ── Init ──
document.addEventListener('DOMContentLoaded', () => {
    loadConversations();
});