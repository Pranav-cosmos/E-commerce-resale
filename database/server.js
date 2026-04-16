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

const PORT = 3000;
app.listen(PORT, () => {
    console.log(`CampusCart Server running on port ${PORT}`);
});
