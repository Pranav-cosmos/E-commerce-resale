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
    const { title, description, category, price, imageUrl } = req.body;
    const sellerId = req.user.userId; // safely pulled from their decoded JWT token

    try {
        const [result] = await pool.execute(
            `INSERT INTO Products (SellerId, Title, Description, Category, Price, ImageUrl)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [sellerId, title, description, category, price, imageUrl]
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


const PORT = 3000;
app.listen(PORT, () => {
    console.log(`CampusCart Server running on port ${PORT}`);
});
