const { verifyAdminToken } = require("../auth")

function requireAdminAuth(req, res, next) {
  const authHeader = req.headers.authorization || ""
  const [scheme, token] = authHeader.split(" ")

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ error: "Admin authentication required" })
  }

  const result = verifyAdminToken(token)

  if (!result.valid) {
    return res.status(401).json({ error: "Invalid or expired admin token" })
  }

  req.admin = {
    username: result.username,
    expiresAt: result.expiresAt
  }

  next()
}

module.exports = {
  requireAdminAuth
}
