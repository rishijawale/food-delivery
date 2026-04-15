const mysql = require("mysql2")
require("dotenv").config()

function parseBoolean(value) {
    return String(value).toLowerCase() === "true"
}

function getSslConfig() {
    if (!parseBoolean(process.env.DB_SSL)) {
        return undefined
    }

    const ca = process.env.DB_SSL_CA

    if (ca && ca.trim()) {
        return {
            ca: ca.replace(/\\n/g, "\n"),
            rejectUnauthorized: true
        }
    }

    return {
        rejectUnauthorized: false
    }
}

const db = mysql.createPool({
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "password",
    database: process.env.DB_NAME || "food_delivery",
    port: Number(process.env.DB_PORT || 3306),
    ssl: getSslConfig(),
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
})

db.getConnection((err, connection) => {
    if (err) {
        console.error("Database connection error:", err.message)
        console.error("Failed to connect to MySQL. Please ensure:")
        console.error("1. MySQL server is running")
        console.error("2. Database 'food_delivery' exists")
        console.error("3. Credentials in .env are correct")
        return
    }

    console.log("✓ MySQL Connected successfully")
    connection.release()
})

module.exports = db