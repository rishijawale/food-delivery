const express = require("express")
const router = express.Router()
const db = require("../db")

// Get all orders
router.get("/", (req, res) => {

    const sql = "SELECT * FROM orders ORDER BY time DESC"

    db.query(sql, (err, result) => {

        if (err) {
            console.error("Query error:", err)
            return res.status(500).json({ error: "Failed to fetch orders" })
        }

        res.json(result || [])

    })

})


// Create Order
router.post("/", (req, res) => {

    const { customer_id, restaurant_id, status, total } = req.body

    if (!customer_id || !restaurant_id || !status || !total) {
        return res.status(400).json({ error: "Missing required fields: customer_id, restaurant_id, status, total" })
    }

    const sql = `
    INSERT INTO orders
    (customer_id, restaurant_id, status, total, time)
    VALUES (?, ?, ?, ?, NOW())
    `

    db.query(sql, [customer_id, restaurant_id, status, total], (err, result) => {

        if (err) {
            console.error("Query error:", err)
            return res.status(500).json({ error: "Failed to create order" })
        }

        res.status(201).json({
            message: "Order created successfully",
            orderId: result.insertId
        })

    })

})


// Update Order Status
router.put("/:id", (req, res) => {

    const id = req.params.id
    const { status } = req.body

    if (!id || isNaN(id)) {
        return res.status(400).json({ error: "Invalid order ID" })
    }

    if (!status) {
        return res.status(400).json({ error: "Status is required" })
    }

    const sql = "UPDATE orders SET status=? WHERE id=?"

    db.query(sql, [status, id], (err, result) => {

        if (err) {
            console.error("Query error:", err)
            return res.status(500).json({ error: "Failed to update order" })
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: "Order not found" })
        }

        res.json({
            message: "Order updated successfully"
        })

    })

})

module.exports = router