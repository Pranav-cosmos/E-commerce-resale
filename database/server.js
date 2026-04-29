const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
app.use(cors());
app.use(express.json());

const JWT_SECRET = 'super-secret-campuscart-key-change-in-prod';

// MySQL Connection Pool
const pool = mysql.createPool({
    host: 'localhost',
    user: 'root', // MySQL Community default user
    password: 'Pranav@123', // <-- PUT YOUR MYSQL COMMUNITY PASSWORD HERE
    database: 'campuscart',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Test connection
pool.getConnection()
    .then(conn => {
        console.log('MySQL DB Connected successfully.');
        conn.release();
    })
    .catch(err => {
        console.error('Error connecting to MySQL. Is the server running?', err.message);
    });


// --- AUTHENTICATION ROUTES ---

// 1. Register Route
app.post('/api/auth/register', async (req, res) => {
    const { fullName, email, password, rollNumber, department, phone } = req.body;

    if (!email.endsWith('@pccoepune.org')) {
        return res.status(400).json({ error: 'Only @pccoepune.org emails allowed' });
    }

    try {
        // Hash the password securely
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const [result] = await pool.execute(
            `INSERT INTO Users (FullName, Email, PasswordHash, RollNumber, Department, PhoneNumber) 
             VALUES (?, ?, ?, ?, ?, ?)`,
            [fullName, email, hashedPassword, rollNumber, department, phone]
        );

        res.status(201).json({ success: true, message: 'User registered successfully!' });
    } catch (err) {
        console.error(err);
        if (err.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: 'Email or Roll Number already registered.' });
        }
        res.status(500).json({ error: 'Registration failed.' });
    }
});

// 2. Login Route
app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body;

    try {
        const [rows] = await pool.execute('SELECT * FROM Users WHERE Email = ?', [email]);

        if (rows.length === 0) {
            return res.status(400).json({ error: 'Invalid email or password.' });
        }

        const user = rows[0];

        // Compare injected password with hashed
        const isMatch = await bcrypt.compare(password, user.PasswordHash);
        if (!isMatch) {
            return res.status(400).json({ error: 'Invalid email or password.' });
        }

        // Generate JWT Ticket
        const token = jwt.sign(
            { userId: user.UserId, email: user.Email, role: user.UserRole },
            JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.json({
            success: true,
            token,
            user: { id: user.UserId, name: user.FullName, email: user.Email }
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Login failed.' });
    }
});

// --- MIDDLEWARE ---
// Protects routes so only logged in users can see them
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Format: "Bearer <token>"

    if (!token) return res.status(401).json({ error: 'Access Denied. No token provided.' });

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) return res.status(403).json({ error: 'Invalid or expired token.' });
        req.user = user;
        next();
    });
};


// --- PRODUCT ROUTES ---

// Get all available products (Protected)
app.get('/api/products', authenticateToken, async (req, res) => {
    try {
        // Fetch products along with seller's name
        const [rows] = await pool.execute(`
            SELECT p.ProductId, p.Title, p.Description, p.Category, p.Price, p.ImageUrl, u.FullName as SellerName
            FROM Products p
            JOIN Users u ON p.SellerId = u.UserId
            WHERE p.Status = 'available'
            ORDER BY p.CreatedAt DESC
        `);
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database query failed' });
    }
});

// Create new product (Protected)
app.post('/api/products', authenticateToken, async (req, res) => {
    const { title, description, category, price, imageUrl, brand, modelNumber, condition, age, specs } = req.body;
    const sellerId = req.user.userId;

    if (!title || !category || !price || price <= 0) {
        return res.status(400).json({ error: 'Title, category, and a valid price are required.' });
    }

    try {
        const [result] = await pool.execute(
            `INSERT INTO Products (SellerId, Title, Description, Category, Price, ImageUrl, Brand, ModelNumber, ItemCondition, ItemAge, TechnicalSpecs)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [sellerId, title, description, category, price, imageUrl || null,
             brand || null, modelNumber || null, condition || null, age || null, specs || null]
        );
        res.status(201).json({ success: true, newProductId: result.insertId });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to create product' });
    }
});


// --- CHAT ROUTES ---

// Get all conversations for the logged-in user
app.get('/api/conversations', authenticateToken, async (req, res) => {
    const userId = req.user.userId;
    try {
        const [rows] = await pool.execute(`
            SELECT c.*,
                   p.Title AS ProductTitle, p.Price AS ProductPrice, p.ImageUrl AS ProductImage,
                   buyer.FullName  AS BuyerName,
                   seller.FullName AS SellerName,
                   seller.PhoneNumber AS SellerPhone,
                   buyer.PhoneNumber  AS BuyerPhone,
                   (SELECT MessageText FROM ChatMessages WHERE ConversationId = c.ConversationId ORDER BY SentAt DESC LIMIT 1) AS LastMessage,
                   (SELECT SentAt     FROM ChatMessages WHERE ConversationId = c.ConversationId ORDER BY SentAt DESC LIMIT 1) AS LastMessageTime
            FROM ChatConversations c
            JOIN Users buyer  ON c.BuyerId  = buyer.UserId
            JOIN Users seller ON c.SellerId = seller.UserId
            LEFT JOIN Products p ON c.ProductId = p.ProductId
            WHERE c.BuyerId = ? OR c.SellerId = ?
            ORDER BY LastMessageTime DESC
        `, [userId, userId]);
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch conversations' });
    }
});

// Get messages for a specific conversation
app.get('/api/conversations/:id/messages', authenticateToken, async (req, res) => {
    const userId = req.user.userId;
    const convId  = req.params.id;
    try {
        // Full conversation details (with names, product info, phone)
        const [conv] = await pool.execute(`
            SELECT c.*,
                   p.Title AS ProductTitle, p.Price AS ProductPrice, p.ImageUrl AS ProductImage,
                   buyer.FullName  AS BuyerName,
                   seller.FullName AS SellerName,
                   seller.PhoneNumber AS SellerPhone,
                   buyer.PhoneNumber  AS BuyerPhone
            FROM ChatConversations c
            JOIN Users buyer  ON c.BuyerId  = buyer.UserId
            JOIN Users seller ON c.SellerId = seller.UserId
            LEFT JOIN Products p ON c.ProductId = p.ProductId
            WHERE c.ConversationId = ? AND (c.BuyerId = ? OR c.SellerId = ?)
        `, [convId, userId, userId]);

        if (conv.length === 0) return res.status(403).json({ error: 'Not your conversation' });

        const [messages] = await pool.execute(`
            SELECT m.*, u.FullName AS SenderName
            FROM ChatMessages m
            JOIN Users u ON m.SenderId = u.UserId
            WHERE m.ConversationId = ?
            ORDER BY m.SentAt ASC
        `, [convId]);

        res.json({ conversation: conv[0], messages });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch messages' });
    }
});

// Create a new conversation (or return existing one)
app.post('/api/conversations', authenticateToken, async (req, res) => {
    const buyerId = req.user.userId;
    const { productId } = req.body;
    try {
        // Already exists?
        const [existing] = await pool.execute(
            'SELECT * FROM ChatConversations WHERE ProductId = ? AND BuyerId = ?',
            [productId, buyerId]
        );
        if (existing.length > 0) {
            return res.json({ conversationId: existing[0].ConversationId, existing: true });
        }

        // Look up the seller
        const [product] = await pool.execute('SELECT SellerId FROM Products WHERE ProductId = ?', [productId]);
        if (product.length === 0) return res.status(404).json({ error: 'Product not found' });

        const sellerId = product[0].SellerId;
        if (sellerId === buyerId) return res.status(400).json({ error: 'Cannot chat with yourself' });

        const [result] = await pool.execute(
            'INSERT INTO ChatConversations (ProductId, BuyerId, SellerId) VALUES (?, ?, ?)',
            [productId, buyerId, sellerId]
        );
        res.status(201).json({ conversationId: result.insertId, existing: false });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to create conversation' });
    }
});

// Create a conversation for a request board item (buyer contacts requester)
app.post('/api/conversations/request', authenticateToken, async (req, res) => {
    const responderId = req.user.userId;
    const { requesterId } = req.body;

    if (!requesterId) return res.status(400).json({ error: 'requesterId is required' });
    if (responderId === requesterId) return res.status(400).json({ error: 'Cannot chat with yourself' });

    try {
        // Check if a conversation already exists between these two without a product
        const [existing] = await pool.execute(
            'SELECT * FROM ChatConversations WHERE ProductId IS NULL AND ((BuyerId = ? AND SellerId = ?) OR (BuyerId = ? AND SellerId = ?))',
            [responderId, requesterId, requesterId, responderId]
        );
        if (existing.length > 0) {
            return res.json({ conversationId: existing[0].ConversationId, existing: true });
        }

        // Responder is acting as "seller" (has the item), requester is the "buyer" (wants the item)
        const [result] = await pool.execute(
            'INSERT INTO ChatConversations (ProductId, BuyerId, SellerId) VALUES (NULL, ?, ?)',
            [requesterId, responderId]
        );
        res.status(201).json({ conversationId: result.insertId, existing: false });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to create conversation' });
    }
});

// Send a message in a conversation
app.post('/api/conversations/:id/messages', authenticateToken, async (req, res) => {
    const userId = req.user.userId;
    const convId  = req.params.id;
    const { messageText, messageType } = req.body;
    try {
        // Verify membership
        const [conv] = await pool.execute(
            'SELECT * FROM ChatConversations WHERE ConversationId = ? AND (BuyerId = ? OR SellerId = ?)',
            [convId, userId, userId]
        );
        if (conv.length === 0) return res.status(403).json({ error: 'Not your conversation' });

        const [result] = await pool.execute(
            'INSERT INTO ChatMessages (ConversationId, SenderId, MessageText, MessageType) VALUES (?, ?, ?, ?)',
            [convId, userId, messageText, messageType || 'text']
        );
        res.status(201).json({ messageId: result.insertId });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to send message' });
    }
});


// --- ITEM REQUESTS BOARD ROUTES ---

// Get all open requests (Protected)
app.get('/api/requests', authenticateToken, async (req, res) => {
    try {
        const [rows] = await pool.execute(`
            SELECT r.*, u.FullName AS RequesterName, u.Department AS RequesterDept
            FROM ItemRequests r
            JOIN Users u ON r.UserId = u.UserId
            WHERE r.Status = 'open'
            ORDER BY r.CreatedAt DESC
        `);
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch requests' });
    }
});

// Create a new request (Protected)
app.post('/api/requests', authenticateToken, async (req, res) => {
    const userId = req.user.userId;
    const { itemName, category, minPrice, maxPrice, description } = req.body;

    if (!itemName || !category) {
        return res.status(400).json({ error: 'Item name and category are required.' });
    }

    try {
        // Spam guard: max 5 open requests per user
        const [existing] = await pool.execute(
            "SELECT COUNT(*) AS cnt FROM ItemRequests WHERE UserId = ? AND Status = 'open'",
            [userId]
        );
        if (existing[0].cnt >= 5) {
            return res.status(400).json({ error: 'You already have 5 open requests. Close one before posting more.' });
        }

        const [result] = await pool.execute(
            `INSERT INTO ItemRequests (UserId, ItemName, Category, MinPrice, MaxPrice, Description)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [userId, itemName, category, minPrice || null, maxPrice || null, description || null]
        );
        res.status(201).json({ success: true, requestId: result.insertId });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to create request' });
    }
});

// Delete (close) your own request
app.delete('/api/requests/:id', authenticateToken, async (req, res) => {
    const userId = req.user.userId;
    const reqId  = req.params.id;
    try {
        const [rows] = await pool.execute(
            'SELECT * FROM ItemRequests WHERE RequestId = ? AND UserId = ?',
            [reqId, userId]
        );
        if (rows.length === 0) return res.status(403).json({ error: 'Not your request.' });

        await pool.execute("UPDATE ItemRequests SET Status = 'closed' WHERE RequestId = ?", [reqId]);
        res.json({ success: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to delete request' });
    }
});


// --- OFFER ACCEPT / DECLINE ROUTES ---

// Accept an offer in a conversation — SELLER ONLY
app.post('/api/conversations/:id/accept', authenticateToken, async (req, res) => {
    const userId = req.user.userId;
    const convId = req.params.id;
    const { price } = req.body;

    try {
        // Verify membership and that the user is the SELLER
        const [conv] = await pool.execute(
            'SELECT * FROM ChatConversations WHERE ConversationId = ? AND (BuyerId = ? OR SellerId = ?)',
            [convId, userId, userId]
        );
        if (conv.length === 0) return res.status(403).json({ error: 'Not your conversation' });
        if (conv[0].SellerId !== userId) return res.status(403).json({ error: 'Only the seller can accept an offer.' });

        // Update conversation status
        await pool.execute(
            'UPDATE ChatConversations SET Status = ?, AgreedPrice = ?, ContactRevealed = TRUE WHERE ConversationId = ?',
            ['agreed', price || null, convId]
        );

        // Mark the product as sold (if this conversation is linked to a product)
        if (conv[0].ProductId) {
            await pool.execute(
                "UPDATE Products SET Status = 'sold' WHERE ProductId = ?",
                [conv[0].ProductId]
            );
        }

        // Insert system message
        await pool.execute(
            'INSERT INTO ChatMessages (ConversationId, SenderId, MessageText, MessageType) VALUES (?, ?, ?, ?)',
            [convId, userId, `🎉 Deal accepted for ₹${parseInt(price).toLocaleString()}! Contact details have been revealed.`, 'system']
        );

        // Fetch both users' contact info
        const [details] = await pool.execute(`
            SELECT buyer.FullName AS BuyerName, buyer.PhoneNumber AS BuyerPhone,
                   seller.FullName AS SellerName, seller.PhoneNumber AS SellerPhone
            FROM ChatConversations c
            JOIN Users buyer ON c.BuyerId = buyer.UserId
            JOIN Users seller ON c.SellerId = seller.UserId
            WHERE c.ConversationId = ?
        `, [convId]);

        res.json({ success: true, contacts: details[0] });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to accept offer' });
    }
});

// Decline an offer in a conversation — SELLER ONLY
app.post('/api/conversations/:id/decline', authenticateToken, async (req, res) => {
    const userId = req.user.userId;
    const convId = req.params.id;

    try {
        // Verify membership and that the user is the SELLER
        const [conv] = await pool.execute(
            'SELECT * FROM ChatConversations WHERE ConversationId = ? AND (BuyerId = ? OR SellerId = ?)',
            [convId, userId, userId]
        );
        if (conv.length === 0) return res.status(403).json({ error: 'Not your conversation' });
        if (conv[0].SellerId !== userId) return res.status(403).json({ error: 'Only the seller can decline an offer.' });

        // Insert system message — conversation stays active
        await pool.execute(
            'INSERT INTO ChatMessages (ConversationId, SenderId, MessageText, MessageType) VALUES (?, ?, ?, ?)',
            [convId, userId, 'Offer was declined. Continue negotiating.', 'system']
        );

        res.json({ success: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to decline offer' });
    }
});


// --- DELETE A CONVERSATION ---

app.delete('/api/conversations/:id', authenticateToken, async (req, res) => {
    const userId = req.user.userId;
    const convId = req.params.id;

    try {
        // Verify membership
        const [conv] = await pool.execute(
            'SELECT * FROM ChatConversations WHERE ConversationId = ? AND (BuyerId = ? OR SellerId = ?)',
            [convId, userId, userId]
        );
        if (conv.length === 0) return res.status(403).json({ error: 'Not your conversation' });

        // Delete conversation (ChatMessages will cascade-delete via FK)
        await pool.execute('DELETE FROM ChatConversations WHERE ConversationId = ?', [convId]);

        res.json({ success: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to delete conversation' });
    }
});


const PORT = 3000;

const server = app.listen(PORT, () => {
    console.log(`CampusCart Server running on port ${PORT}`);
});

server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
        console.log(`Port ${PORT} is busy. Attempting to free it...`);
        require('child_process').exec(
            process.platform === 'win32'
                ? `netstat -ano | findstr :${PORT} | findstr LISTENING`
                : `lsof -ti:${PORT}`,
            (error, stdout) => {
                if (stdout) {
                    const lines = stdout.trim().split('\n');
                    lines.forEach(line => {
                        const pid = process.platform === 'win32'
                            ? line.trim().split(/\s+/).pop()
                            : line.trim();
                        if (pid && pid !== String(process.pid)) {
                            try {
                                process.kill(parseInt(pid), 'SIGTERM');
                                console.log(`Killed process ${pid} on port ${PORT}`);
                            } catch (e) { /* ignore */ }
                        }
                    });
                    // Retry after a short delay
                    setTimeout(() => {
                        app.listen(PORT, () => {
                            console.log(`CampusCart Server running on port ${PORT} (after retry)`);
                        });
                    }, 1500);
                } else {
                    console.error(`Could not find process on port ${PORT}. Please free it manually.`);
                    process.exit(1);
                }
            }
        );
    } else {
        console.error('Server error:', err);
        process.exit(1);
    }
});
