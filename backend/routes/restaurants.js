const express = require("express")
const router = express.Router()
const db = require("../db")
const { requireCustomerAuth } = require("../middleware/customerAuth")

// Get all restaurants
router.get("/", (req, res) => {

    const sql = `
    SELECT 
    id,
    name,
    cuisine,
    rating,
    delivery_time AS deliveryTime,
    delivery_fee AS deliveryFee
    FROM restaurants
    `

    db.query(sql, (err, result) => {

        if (err) {
            console.error("Query error:", err)
            return res.status(500).json({ error: "Failed to fetch restaurants" })
        }

        if (!result || result.length === 0) {
            return res.json([])
        }

        const restaurants = result.map(r => ({
            ...r,
            image: null,
            cover: "#1f2937",
            menu: []
        }))

        res.json(restaurants)

    })

})


// Get menu by restaurant
router.get("/:id/menu", (req, res) => {

    const id = req.params.id

    if (!id || isNaN(id)) {
        return res.status(400).json({ error: "Invalid restaurant ID" })
    }

    const sql = "SELECT * FROM menu WHERE restaurant_id=?"

    db.query(sql, [id], (err, result) => {

        if (err) {
            console.error("Query error:", err)
            return res.status(500).json({ error: "Failed to fetch menu" })
        }

        res.json(result || [])

    })

})

// Get reviews by restaurant
router.get("/:id/reviews", (req, res) => {

    const id = req.params.id

    if (!id || isNaN(id)) {
        return res.status(400).json({ error: "Invalid restaurant ID" })
    }

    const sql = `
    SELECT 
        id,
        restaurant_id AS restaurantId,
        customer_name AS customerName,
        rating,
        title,
        comment,
        created_at AS createdAt
    FROM reviews 
    WHERE restaurant_id = ?
    ORDER BY created_at DESC
    `

    db.query(sql, [id], (err, result) => {

        if (err) {
            console.error("Query error:", err)
            return res.status(500).json({ error: "Failed to fetch reviews" })
        }

        res.json(result || [])

    })

})

// Add a new review (customer only)
router.post("/:id/reviews", requireCustomerAuth, (req, res) => {

    const restaurantId = req.params.id
    const { rating, title, comment } = req.body
    const customerId = req.customerId

    if (!restaurantId || isNaN(restaurantId)) {
        return res.status(400).json({ error: "Invalid restaurant ID" })
    }

    if (!rating || !title || !comment) {
        return res.status(400).json({ error: "Missing required fields: rating, title, comment" })
    }

    if (rating < 1 || rating > 5) {
        return res.status(400).json({ error: "Rating must be between 1 and 5" })
    }

    const customerSql = "SELECT name FROM customers WHERE id = ? LIMIT 1"

    db.query(customerSql, [customerId], (customerErr, customerResult) => {

        if (customerErr) {
            console.error("Query error:", customerErr)
            return res.status(500).json({ error: "Failed to validate customer" })
        }

        if (!customerResult || customerResult.length === 0) {
            return res.status(401).json({ error: "Invalid customer token" })
        }

        const customerName = customerResult[0].name

        const sql = `
        INSERT INTO reviews (restaurant_id, customer_name, rating, title, comment)
        VALUES (?, ?, ?, ?, ?)
        `

        db.query(sql, [restaurantId, customerName, rating, title, comment], (err, result) => {

            if (err) {
                console.error("Query error:", err)
                return res.status(500).json({ error: "Failed to add review" })
            }

            const newReview = {
                id: result.insertId,
                restaurantId: parseInt(restaurantId),
                customerName,
                rating,
                title,
                comment,
                createdAt: new Date().toISOString()
            }

            res.status(201).json(newReview)

        })
    })

})

module.exports = router