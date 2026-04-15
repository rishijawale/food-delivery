const crypto = require("crypto")

const ADMIN_AUTH_SECRET = process.env.ADMIN_AUTH_SECRET || "change-me-in-production"
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000

function toBase64Url(text) {
  return Buffer.from(text, "utf8").toString("base64url")
}

function fromBase64Url(token) {
  return Buffer.from(token, "base64url").toString("utf8")
}

function signPayload(payload) {
  return crypto.createHmac("sha256", ADMIN_AUTH_SECRET).update(payload).digest("hex")
}

function generateAdminToken(username) {
  const expiresAt = Date.now() + TOKEN_TTL_MS
  const payload = `${username}.${expiresAt}`
  const signature = signPayload(payload)
  return toBase64Url(`${payload}.${signature}`)
}

function verifyAdminToken(token) {
  if (!token) {
    return { valid: false, reason: "missing_token" }
  }

  try {
    const decoded = fromBase64Url(token)
    const parts = decoded.split(".")

    if (parts.length < 3) {
      return { valid: false, reason: "malformed_token" }
    }

    const username = parts[0]
    const expiresAt = Number(parts[1])
    const signature = parts.slice(2).join(".")
    const payload = `${username}.${expiresAt}`
    const expected = signPayload(payload)

    const providedBuffer = Buffer.from(signature)
    const expectedBuffer = Buffer.from(expected)
    const sameLength = providedBuffer.length === expectedBuffer.length

    if (!sameLength || !crypto.timingSafeEqual(providedBuffer, expectedBuffer)) {
      return { valid: false, reason: "invalid_signature" }
    }

    if (!Number.isFinite(expiresAt) || Date.now() > expiresAt) {
      return { valid: false, reason: "expired_token" }
    }

    return { valid: true, username, expiresAt }
  } catch (error) {
    return { valid: false, reason: "invalid_token" }
  }
}

module.exports = {
  generateAdminToken,
  verifyAdminToken
}
