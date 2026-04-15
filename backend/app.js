const express = require("express")
const cors = require("cors")
require("dotenv").config()
const { requireAdminAuth } = require("./middleware/adminAuth")

const app = express()

const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:3000",
  "http://localhost:5000",
  process.env.FRONTEND_URL,
  process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null
].filter(Boolean)

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true)
    }
    return callback(new Error("CORS origin not allowed"))
  },
  credentials: true
}))
app.use(express.json())

app.get("/", (req, res) => {
  res.send("Food Delivery API Running")
})

app.use("/api/admin", require("./routes/admin"))
app.use("/api/restaurants", require("./routes/restaurants"))
app.use("/api/orders", requireAdminAuth, require("./routes/orders"))
app.use("/api/customers", requireAdminAuth, require("./routes/customers"))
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

module.exports = app
