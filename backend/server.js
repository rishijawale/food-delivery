const express = require("express")
const cors = require("cors")
require("dotenv").config()

const app = express()

// Middleware
app.use(cors({
    origin: ["http://localhost:5173", "http://localhost:3000", "http://localhost:5000"],
    credentials: true
}))
app.use(express.json())

// Error handling middleware
app.use((err, req, res, next) => {
    console.error("Error:", err)
    res.status(err.status || 500).json({ 
        error: err.message || "Internal Server Error" 
    })
})

// Routes
app.use("/api/restaurants", require("./routes/restaurants"))
app.use("/api/orders", require("./routes/orders"))
app.use("/api/customers", require("./routes/customers"))
app.use("/api/delivery", require("./routes/delivery"))

// Test Route
app.get("/", (req,res)=>{
    res.send("Food Delivery API Running ✓")
})

// 404 handler
app.use((req, res) => {
    res.status(404).json({ error: "Route not found" })
})

const PORT = process.env.PORT || 5000

app.listen(PORT , ()=>{
    console.log(`✓ Server running on http://localhost:${PORT}`)
})