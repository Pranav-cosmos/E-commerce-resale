/* ===== Chat Page Specific JavaScript ===== */

// Mock Database for Chat
const chatData = {
    rahul: {
        name: "Rahul K.",
        initials: "RK",
        avatarBg: "linear-gradient(135deg, var(--primary-color), #8b5cf6)",
        year: "3rd Year ECE",
        status: "Online",
        statusColor: "var(--success-color)",
        item: "Arduino Uno R3 Starter Kit",
        price: "1,200",
        img: "https://images.unsplash.com/photo-1518770660439-4636190af475?ixlib=rb-4.0.3&auto=format&fit=crop&w=100&q=80",
        phone: "+91 98765 43210",
        messages: [
            { type: "received", text: "Hey! I saw your listing for the Arduino kit. Is it still available?", time: "10:12 AM" },
            { type: "sent", text: "Yes it is! I used it for the IoT lab last semester. Everything works fine.", time: "10:14 AM" },
            { type: "received", text: "Cool. Does it include the USB cable and the sensor pack?", time: "10:15 AM" },
            { type: "sent", text: "USB cable yes. Sensor pack has 3 out of 5 sensors – the temperature, IR, and ultrasonic ones.", time: "10:17 AM" },
            { type: "received", text: "Hmm, since 2 sensors are missing, would you consider ₹900?", time: "10:20 AM" },
            { type: "sent", text: "Let me think... okay ₹900 sounds fair since they're missing.", time: "10:22 AM" }
        ],
        hasOffer: true,
        offerAmount: "900",
        offerText: "Rahul proposed a deal",
        offerItem: "Arduino Uno R3 Starter Kit • COD"
    },
    sneha: {
        name: "Sneha P.",
        initials: "SP",
        avatarBg: "linear-gradient(135deg, #ec4899, #f97316)",
        year: "2nd Year Mech",
        status: "Offline",
        statusColor: "var(--text-muted)",
        item: "Engineering Drawing Board & Kit",
        price: "850",
        img: "https://images.unsplash.com/photo-1580983151897-400a4d0f5926?ixlib=rb-4.0.3&auto=format&fit=crop&w=100&q=80",
        phone: "+91 87654 32109",
        messages: [
            { type: "received", text: "Is the drawing kit still available?", time: "Yesterday" }
        ],
        hasOffer: false
    },
    aman: {
        name: "Aman S.",
        initials: "AS",
        avatarBg: "linear-gradient(135deg, #22c55e, #06b6d4)",
        year: "4th Year CS",
        status: "Online",
        statusColor: "var(--success-color)",
        item: "Raspberry Pi 4",
        price: "3,500",
        img: "https://images.unsplash.com/photo-1608564697071-f09cb8c113e2?ixlib=rb-4.0.3&auto=format&fit=crop&w=100&q=80",
        phone: "+91 76543 21098",
        messages: [
            { type: "received", text: "Would you take 3k?", time: "Apr 12" },
            { type: "sent", text: "No sorry, it's basically brand new.", time: "Apr 12" },
            { type: "received", text: "Okay, I'll take it for 3.5k.", time: "Apr 13" },
            { type: "sent", text: "Great. Can we meet near the cafeteria?", time: "Apr 13" },
            { type: "received", text: "Deal done! See you at the cafeteria", time: "Apr 13" }
        ],
        hasOffer: false
    }
};

let currentUserId = 'rahul';

const messagesArea = document.getElementById('messagesArea');
const chatInput = document.getElementById('chatInput');
const sendMsgBtn = document.getElementById('sendMsgBtn');
const proposeOfferBtn = document.getElementById('proposeOfferBtn');
const proposeOfferModal = document.getElementById('proposeOfferModal');
const closeProposeModal = document.getElementById('closeProposeModal');
const proposeForm = document.getElementById('proposeForm');

const chatHeaderLeft = document.getElementById('chatHeaderLeft');
const chatHeaderRight = document.getElementById('chatHeaderRight');
const itemContextBar = document.getElementById('itemContextBar');

// Scroll to bottom of chat
function scrollToBottom() {
    messagesArea.scrollTop = messagesArea.scrollHeight;
}

// Get current time string
function timeNow() {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// Function to switch and load conversation dynamically
function switchConversation(el, userId) {
    // 1. UI updates for Sidebar (Active state)
    document.querySelectorAll('.conversation-item').forEach(c => c.classList.remove('active'));
    el.classList.add('active');

    currentUserId = userId;
    const data = chatData[userId];

    // 2. Update Header
    chatHeaderLeft.innerHTML = [
        `<div class="conv-avatar" style="background: ${data.avatarBg}">${data.initials}</div>`,
        `<div class="chat-header-info">`,
        `    <h4>${data.name}</h4>`,
        `    <span>${data.year} • ${data.status}</span>`,
        `</div>`
    ].join('');
    chatHeaderRight.innerHTML = `
        <span style="font-size: 0.8rem; color:${data.statusColor}; font-weight:600;">● ${data.status}</span>
    `;

    // 3. Update Item Context
    itemContextBar.innerHTML = [
        `<img src="${data.img}" alt="${data.item}">`,
        `<div>`,
        `    <strong>${data.item}</strong>`,
        `    <span class="text-muted"> — Asking ₹${data.price}</span>`,
        `</div>`
    ].join('');

    // 4. Update Messages Area
    messagesArea.innerHTML = '';
    
    data.messages.forEach(msg => {
        const msgDiv = document.createElement('div');
        msgDiv.className = `message ${msg.type}`;
        msgDiv.innerHTML = `${msg.text} <span class="msg-time">${msg.time}</span>`;
        messagesArea.appendChild(msgDiv);
    });

    // Append Offer Card if exists
    if (data.hasOffer) {
        appendOfferCard(data);
    }

    scrollToBottom();
}

function appendOfferCard(data) {
    const offerCard = document.createElement('div');
    offerCard.className = 'offer-card';
    offerCard.id = 'offerCard';
    offerCard.innerHTML = [
        `<div style="font-size: 0.875rem; color: var(--text-muted);">${data.offerText}</div>`,
        `<div class="offer-amount">₹${data.offerAmount}</div>`,
        `<div style="font-size: 0.8rem; color: var(--text-muted); margin-bottom: 0.5rem;">${data.offerItem}</div>`,
        `<div class="offer-actions">`,
        `    <button class="offer-accept" onclick="acceptOffer()">✓ Accept Deal</button>`,
        `    <button class="offer-decline" onclick="declineOffer()">✕ Decline</button>`,
        `</div>`
    ].join('');
    messagesArea.appendChild(offerCard);
}

// Send a text message
function sendMessage() {
    const text = chatInput.value.trim();
    if (!text) return;

    // Add to UI
    const msgDiv = document.createElement('div');
    msgDiv.className = 'message sent';
    msgDiv.innerHTML = text + '<span class="msg-time">' + timeNow() + '</span>';
    messagesArea.appendChild(msgDiv);
    
    // Save to Data Layer
    chatData[currentUserId].messages.push({
        type: 'sent',
        text: text,
        time: timeNow()
    });

    chatInput.value = '';
    scrollToBottom();

    // Simulate a reply after 1.5s
    setTimeout(() => {
        const replies = [
            "Sounds good to me!",
            "Let me think about it.",
            "Can we meet near the library?",
            "What about tomorrow afternoon?",
            "Sure, that works."
        ];
        const replyText = replies[Math.floor(Math.random() * replies.length)];
        
        const reply = document.createElement('div');
        reply.className = 'message received';
        reply.innerHTML = replyText + '<span class="msg-time">' + timeNow() + '</span>';
        messagesArea.appendChild(reply);
        
        chatData[currentUserId].messages.push({
            type: 'received',
            text: replyText,
            time: timeNow()
        });

        scrollToBottom();
    }, 1500);
}

sendMsgBtn.addEventListener('click', sendMessage);
chatInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') sendMessage();
});

// Accept Offer — reveal contact details (Global Function due to inline onclick)
window.acceptOffer = function() {
    const offerCard = document.getElementById('offerCard');
    if (offerCard) offerCard.style.display = 'none';
    chatData[currentUserId].hasOffer = false; // Disable state

    // System message
    appendSystemMessage('🎉 Both parties accepted the offer!');

    // Contact reveal card
    const data = chatData[currentUserId];
    const contactDiv = document.createElement('div');
    contactDiv.className = 'contact-reveal';
    contactDiv.innerHTML = [
        `<h4>🔓 Contact Details Revealed</h4>`,
        `<p style="margin-bottom:0.5rem"><strong>${data.name}</strong> — ${data.year}</p>`,
        `<p class="phone-number">📞 ${data.phone}</p>`,
        `<p style="margin-top:1rem; font-size:0.8rem; color:var(--text-muted);">`,
        `    Meet on campus to complete COD. Inspect the item before paying.`,
        `</p>`
    ].join('');
    messagesArea.appendChild(contactDiv);
    scrollToBottom();
}

// Decline Offer (Global Function)
window.declineOffer = function() {
    const offerCard = document.getElementById('offerCard');
    if (offerCard) offerCard.style.display = 'none';
    chatData[currentUserId].hasOffer = false;

    appendSystemMessage('Offer was declined. You can continue negotiating.');
    scrollToBottom();
}

function appendSystemMessage(text) {
    const sysMsg = document.createElement('div');
    sysMsg.className = 'message system';
    sysMsg.textContent = text;
    messagesArea.appendChild(sysMsg);
}

// Open Propose Offer Modal
proposeOfferBtn.addEventListener('click', () => {
    proposeOfferModal.classList.add('active');
});

closeProposeModal.addEventListener('click', () => {
    proposeOfferModal.classList.remove('active');
});

proposeOfferModal.addEventListener('click', (e) => {
    if (e.target === proposeOfferModal) proposeOfferModal.classList.remove('active');
});

// Submit a new offer into the chat
proposeForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const price = document.getElementById('proposePrice').value;
    if (!price) return;

    proposeOfferModal.classList.remove('active');

    const newOffer = document.createElement('div');
    newOffer.className = 'offer-card';
    newOffer.innerHTML = [
        `<div style="font-size: 0.875rem; color: var(--text-muted);">You proposed a deal</div>`,
        `<div class="offer-amount">₹${parseInt(price).toLocaleString()}</div>`,
        `<div style="font-size: 0.8rem; color: var(--text-muted); margin-bottom: 0.5rem;">Waiting for other party to accept...</div>`
    ].join('');
    messagesArea.appendChild(newOffer);
    scrollToBottom();

    // Simulate acceptance after 3 seconds
    setTimeout(() => {
        newOffer.remove();

        appendSystemMessage('🎉 Both parties accepted the offer of ₹' + parseInt(price).toLocaleString() + '!');

        // Reveal contact
        const data = chatData[currentUserId];
        const contactDiv = document.createElement('div');
        contactDiv.className = 'contact-reveal';
        contactDiv.innerHTML = [
            `<h4>🔓 Contact Details Revealed</h4>`,
            `<p style="margin-bottom:0.5rem"><strong>${data.name}</strong> — ${data.year}</p>`,
            `<p class="phone-number">📞 ${data.phone}</p>`,
            `<p style="margin-top:1rem; font-size:0.8rem; color:var(--text-muted);">`,
            `    Meet on campus to complete COD. Inspect the item before paying.`,
            `</p>`
        ].join('');
        messagesArea.appendChild(contactDiv);
        scrollToBottom();
    }, 3000);

    document.getElementById('proposePrice').value = '';
});

// Initialize on first load (ensuring default chat is rendered if elements are ready)
document.addEventListener('DOMContentLoaded', () => {
    // Initial Render of default state (since Rahul is 'active' in HTML)
    // Clear the hardcoded messages in HTML
    messagesArea.innerHTML = '';
    
    // Trigger switch to prepopulate from our JSON above
    const activeConv = document.querySelector('.conversation-item.active');
    if (activeConv) {
        switchConversation(activeConv, 'rahul');
    }
});