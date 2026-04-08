const mysql = require("mysql2")
require("dotenv").config()

const db = mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "password",
    database: process.env.DB_NAME || "food_delivery"
})

db.connect((err)=>{
    if(err){
        console.error("Database connection error:", err.message)
        console.error("Failed to connect to MySQL. Please ensure:")
        console.error("1. MySQL server is running")
        console.error("2. Database 'food_delivery' exists")
        console.error("3. Credentials in .env are correct")
        process.exit(1)
    } else {
        console.log("✓ MySQL Connected successfully")
    }
})

// Handle connection errors after initial connection
db.on("error", (err) => {
    console.error("Database error:", err)
    if(err.code === "PROTOCOL_CONNECTION_LOST") {
        console.error("Database connection was closed.")
    }
    if(err.code === "PROTOCOL_ENUM_EXHAUSTED") {
        console.error("Too many connections.")
    }
    if(err.code === "UNKNOWN_CONNECTION_ID") {
        console.error("Database connection was refused.")
    }
})

module.exports = db