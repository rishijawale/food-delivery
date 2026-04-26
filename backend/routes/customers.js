const express = require("express")
const router = express.Router()
const db = require("../db")
const { requireCustomerAuth } = require("../middleware/customerAuth")
const { requireAdminAuth } = require("../middleware/adminAuth")

// Customer login
router.post("/login", (req, res) => {
  const { email, phone } = req.body

  if (!email || !phone) {
    return res.status(400).json({ error: "Missing email or phone" })
  }

  const sql = "SELECT id, name, email, phone, address FROM customers WHERE email = ? AND phone = ?"

  db.query(sql, [email, phone], (err, result) => {
    if (err) {
      console.error("Query error:", err)
      return res.status(500).json({ error: "Login failed" })
    }

    if (!result || result.length === 0) {
      return res.status(401).json({ error: "Invalid email or phone" })
    }

    const customer = result[0]
    const token = `customer_${customer.id}`

    res.json({
      token,
      customer: {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        address: customer.address
      }
    })
  })
})

// Customer register
router.post("/register", (req, res) => {
  const { name, email, phone, address } = req.body

  if (!name || !email || !phone || !address) {
    return res.status(400).json({ error: "Missing required fields: name, email, phone, address" })
  }

  const sql = `
  INSERT INTO customers
  (name, email, phone, address)
  VALUES (?, ?, ?, ?)
  `

  db.query(sql, [name, email, phone, address], (err, result) => {
    if (err) {
      console.error("Query error:", err)
      return res.status(500).json({ error: "Registration failed. Email might already exist." })
    }

    const customerId = result.insertId
    const token = `customer_${customerId}`

    res.status(201).json({
      message: "Customer registered successfully",
      token,
      customer: {
        id: customerId,
        name,
        email,
        phone,
        address
      }
    })
  })
})

// Get customer's own orders
router.get("/my-orders", requireCustomerAuth, (req, res) => {
  const customerId = req.customerId

  const sql = `
  SELECT 
    o.id,
    o.customer_id AS customerId,
    o.restaurant_id AS restaurantId,
    o.status,
    o.total,
    o.time,
    r.name AS restaurantName,
    COALESCE(SUM(oi.quantity), 0) AS itemCount
  FROM orders o
  JOIN restaurants r ON o.restaurant_id = r.id
  LEFT JOIN order_items oi ON oi.order_id = o.id
  WHERE o.customer_id = ?
  GROUP BY o.id, o.customer_id, o.restaurant_id, o.status, o.total, o.time, r.name
  ORDER BY o.time DESC
  `

  db.query(sql, [customerId], (err, result) => {
    if (err) {
      console.error("Query error:", err)
      return res.status(500).json({ error: "Failed to fetch orders" })
    }

    res.json(result || [])
  })
})

// Create order for authenticated customer
router.post("/my-orders", requireCustomerAuth, (req, res) => {
  const customerId = req.customerId
  const { restaurantId, total, items } = req.body || {}

  if (!restaurantId || !total || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: "Missing required fields: restaurantId, total, items" })
  }

  const itemRows = items
    .map((item) => {
      const menuId = Number(item.id)
      const quantity = Number(item.qty)

      if (!menuId || !quantity || quantity <= 0) {
        return null
      }

      return [menuId, quantity]
    })
    .filter(Boolean)

  if (itemRows.length === 0) {
    return res.status(400).json({ error: "Invalid order items" })
  }

  db.getConnection((connErr, connection) => {
    if (connErr) {
      console.error("Connection error:", connErr)
      return res.status(500).json({ error: "Failed to create order" })
    }

    connection.beginTransaction((txErr) => {
      if (txErr) {
        connection.release()
        console.error("Transaction start error:", txErr)
        return res.status(500).json({ error: "Failed to create order" })
      }

      const orderSql = `
        INSERT INTO orders (customer_id, restaurant_id, status, total, time)
        VALUES (?, ?, 'placed', ?, NOW())
      `

      connection.query(orderSql, [customerId, restaurantId, total], (orderErr, orderResult) => {
        if (orderErr) {
          return connection.rollback(() => {
            connection.release()
            console.error("Order insert error:", orderErr)
            res.status(500).json({ error: "Failed to create order" })
          })
        }

        const orderId = orderResult.insertId
        const values = itemRows.map(([menuId, quantity]) => [orderId, menuId, quantity, 0])
        const itemsSql = "INSERT INTO order_items (order_id, menu_id, quantity, price) VALUES ?"

        connection.query(itemsSql, [values], (itemsErr) => {
          if (itemsErr) {
            return connection.rollback(() => {
              connection.release()
              console.error("Order items insert error:", itemsErr)
              res.status(500).json({ error: "Failed to save order items" })
            })
          }

          connection.commit((commitErr) => {
            if (commitErr) {
              return connection.rollback(() => {
                connection.release()
                console.error("Commit error:", commitErr)
                res.status(500).json({ error: "Failed to finalize order" })
              })
            }

            connection.release()
            res.status(201).json({
              id: orderId,
              customerId,
              restaurantId,
              status: "placed",
              total: Number(total),
              time: new Date().toISOString().slice(0, 19).replace("T", " "),
              itemCount: itemRows.reduce((sum, [, qty]) => sum + qty, 0),
              items: itemRows.map(([menuId, quantity]) => ({ id: menuId, qty: quantity })),
              deliveryPersonId: null
            })
          })
        })
      })
    })
  })
})

// Get all customers (admin only)
router.get("/", requireAdminAuth, (req, res) => {
  const sql = "SELECT * FROM customers"

  db.query(sql, (err, result) => {
    if (err) {
      console.error("Query error:", err)
      return res.status(500).json({ error: "Failed to fetch customers" })
    }

    res.json(result || [])
  })
})

// Add customer (admin)
router.post("/", requireAdminAuth, (req, res) => {
  const { name, email, phone, address } = req.body

  if (!name || !email || !phone || !address) {
    return res.status(400).json({ error: "Missing required fields: name, email, phone, address" })
  }

  const sql = `
  INSERT INTO customers
  (name, email, phone, address)
  VALUES (?, ?, ?, ?)
  `

  db.query(sql, [name, email, phone, address], (err, result) => {
    if (err) {
      console.error("Query error:", err)
      return res.status(500).json({ error: "Failed to add customer" })
    }

    res.status(201).json({
      message: "Customer added successfully",
      customerId: result.insertId
    })
  })
})

module.exports = router