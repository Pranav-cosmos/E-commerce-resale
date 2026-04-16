const mysql = require('mysql2/promise');
const pool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: 'Pranav@123',
    database: 'campuscart',
    waitForConnections: false,
    connectionLimit: 1
});
pool.getConnection()
    .then(conn => {
        console.log("SUCCESS: Connected to campuscart!");
        conn.release();
        process.exit(0);
    })
    .catch(err => {
        console.error("FAIL:", err.message);
        process.exit(1);
    });
