const express = require("express")
const router = express.Router()
const db = require("../db")

// Get all customers
router.get("/", (req, res) => {

    const sql = "SELECT * FROM customers"

    db.query(sql, (err, result) => {

        if (err) {
            console.error("Query error:", err)
            return res.status(500).json({ error: "Failed to fetch customers" })
        }

        res.json(result || [])

    })

})


// Add customer
router.post("/", (req, res) => {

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