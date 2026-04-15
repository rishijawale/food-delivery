const express = require("express")
const router = express.Router()
const db = require("../db")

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

module.exports = router