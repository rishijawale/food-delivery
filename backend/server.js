const express = require("express")
const cors = require("cors")
require("dotenv").config()
const { requireAdminAuth } = require("./middleware/adminAuth")

const app = express()

app.use(cors({
    origin: ["http://localhost:5173", "http://localhost:5174", "http://localhost:3000", "http://localhost:5000"],
    credentials: true
}))
app.use(express.json())

app.get("/", (req, res) => {
    res.send("Food Delivery API Running")
})

app.use("/api/admin", require("./routes/admin"))
app.use("/api/restaurants", require("./routes/restaurants"))
app.use("/api/orders", requireAdminAuth, require("./routes/orders"))
app.use("/api/customers", require("./routes/customers"))
app.use("/api/delivery", requireAdminAuth, require("./routes/delivery"))

app.use((req, res) => {
    res.status(404).json({ error: "Route not found" })
})

app.use((err, req, res, next) => {
    console.error("Error:", err)
    res.status(err.status || 500).json({
        error: err.message || "Internal Server Error"
    })
})

const PORT = process.env.PORT || 5000

app.listen(PORT, ()=>{
    console.log(`✓ Server running on http://localhost:${PORT}`)
})