const express = require("express")
const router = express.Router()
const db = require("../db")

// Get all orders
router.get("/", (req, res) => {

    const ordersSql = `
    SELECT
        o.id,
        o.customer_id AS customerId,
        o.restaurant_id AS restaurantId,
        o.status,
        o.total,
        o.time,
        c.name AS customerName,
        r.name AS restaurantName,
        COALESCE(SUM(oi.quantity), 0) AS itemCount
    FROM orders o
    JOIN customers c ON c.id = o.customer_id
    JOIN restaurants r ON r.id = o.restaurant_id
    LEFT JOIN order_items oi ON oi.order_id = o.id
    GROUP BY o.id, o.customer_id, o.restaurant_id, o.status, o.total, o.time, c.name, r.name
    ORDER BY o.time DESC
    `

    db.query(ordersSql, (err, result) => {

        if (err) {
            console.error("Query error:", err)
            return res.status(500).json({ error: "Failed to fetch orders" })
        }

        const orders = result || []

        if (orders.length === 0) {
            return res.json([])
        }

        const orderIds = orders.map((order) => order.id)
        const itemsSql = `
        SELECT
            oi.order_id AS orderId,
            oi.menu_id AS id,
            oi.quantity AS qty,
            m.name,
            m.price
        FROM order_items oi
        JOIN menu m ON m.id = oi.menu_id
        WHERE oi.order_id IN (?)
        ORDER BY oi.order_id DESC, oi.id ASC
        `

        db.query(itemsSql, [orderIds], (itemsErr, itemsResult) => {
            if (itemsErr) {
                console.error("Items query error:", itemsErr)
                return res.status(500).json({ error: "Failed to fetch order items" })
            }

            const itemsByOrderId = new Map()

            ;(itemsResult || []).forEach((item) => {
                if (!itemsByOrderId.has(item.orderId)) {
                    itemsByOrderId.set(item.orderId, [])
                }
                itemsByOrderId.get(item.orderId).push({
                    id: item.id,
                    qty: Number(item.qty || 0),
                    name: item.name,
                    price: Number(item.price || 0)
                })
            })

            const payload = orders.map((order) => ({
                ...order,
                itemCount: Number(order.itemCount || 0),
                total: Number(order.total || 0),
                items: itemsByOrderId.get(order.id) || []
            }))

            res.json(payload)
        })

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