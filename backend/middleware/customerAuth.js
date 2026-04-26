const requireCustomerAuth = (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];

  if (!token) {
    return res.status(401).json({ error: "No token provided" });
  }

  // Simple token validation - in production, use JWT
  if (token.startsWith("customer_")) {
    const customerId = parseInt(token.split("_")[1]);
    if (isNaN(customerId)) {
      return res.status(401).json({ error: "Invalid token" });
    }
    req.customerId = customerId;
    next();
  } else {
    res.status(401).json({ error: "Invalid token" });
  }
};

module.exports = { requireCustomerAuth };
