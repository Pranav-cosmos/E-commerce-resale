/**
 * Node.js Express server template for CampusCart connecting to Oracle Database.
 * Prerequisites:
 *  - npm install express cors oracledb
 *  - Configure your Oracle credentials
 */
const express = require('express');
const cors = require('cors');
const oracledb = require('oracledb');

const app = express();
app.use(cors());
app.use(express.json());

const dbConfig = {
    user: process.env.DB_USER || 'campus_admin',
    password: process.env.DB_PASSWORD || 'your_oracle_password',
    connectString: process.env.DB_CONNECTION_STRING || 'localhost:1521/XEPDB1'
};

// Initialize Oracle Connection
async function initializeDB() {
    try {
        await oracledb.createPool(dbConfig);
        console.log('Oracle DB Connected successfully.');
    } catch (err) {
        console.error('Error connecting to Oracle:', err);
    }
}
initializeDB();

// API endpoint to fetch all products
app.get('/api/products', async (req, res) => {
    let connection;
    try {
        connection = await oracledb.getConnection();
        const result = await connection.execute(
            `SELECT p.ProductId, p.Title, p.Description, p.Category, p.Price, p.ImageUrl, u.FullName 
             FROM Products p
             JOIN Users u ON p.SellerId = u.UserId
             WHERE p.Status = 'available'
             ORDER BY p.CreatedAt DESC`,
            [],
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database query failed' });
    } finally {
        if (connection) {
            try {
                await connection.close();
            } catch (err) {
                console.error(err);
            }
        }
    }
});

// API endpoint to create a new product listing
app.post('/api/products', async (req, res) => {
    const { sellerId, title, description, category, price, imageUrl } = req.body;
    let connection;
    try {
        connection = await oracledb.getConnection();
        const result = await connection.execute(
            `INSERT INTO Products (SellerId, Title, Description, Category, Price, ImageUrl)
             VALUES (:sellerId, :title, :description, :category, :price, :imageUrl)
             RETURNING ProductId INTO :id`,
            {
                sellerId, title, description, category, price, imageUrl,
                id: { type: oracledb.NUMBER, dir: oracledb.BIND_OUT }
            },
            { autoCommit: true }
        );
        res.status(201).json({ success: true, newProductId: result.outBinds.id[0] });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to create product' });
    } finally {
        if (connection) {
            try { await connection.close(); } catch (err) {}
        }
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`CampusCart Server running on port ${PORT}`);
});
