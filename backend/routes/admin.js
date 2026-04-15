const express = require("express")
const { generateAdminToken, verifyAdminToken } = require("../auth")

const router = express.Router()

const ADMIN_USERNAME = process.env.ADMIN_USERNAME || "admin"
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "change-me"

router.post("/login", (req, res) => {
  const { username, password } = req.body || {}

  if (!username || !password) {
    return res.status(400).json({ error: "Username and password are required" })
  }

  if (username !== ADMIN_USERNAME || password !== ADMIN_PASSWORD) {
    return res.status(401).json({ error: "Invalid admin credentials" })
  }

  const token = generateAdminToken(username)

  res.json({
    token,
    admin: {
      username
    }
  })
})

router.get("/verify", (req, res) => {
  const authHeader = req.headers.authorization || ""
  const [scheme, token] = authHeader.split(" ")

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ valid: false })
  }

  const result = verifyAdminToken(token)

  if (!result.valid) {
    return res.status(401).json({ valid: false })
  }

  res.json({
    valid: true,
    admin: {
      username: result.username
    }
  })
})

module.exports = router
