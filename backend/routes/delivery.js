const express = require("express")
const router = express.Router()
const db = require("../db")

// Get all delivery persons
router.get("/", (req, res) => {

    const sql = "SELECT * FROM delivery"

    db.query(sql, (err, result) => {

        if (err) {
            console.error("Query error:", err)
            return res.status(500).json({ error: "Failed to fetch delivery personnel" })
        }

        res.json(result || [])

    })

})


// Update delivery status
router.put("/:id", (req, res) => {

    const id = req.params.id
    const { status } = req.body

    if (!id || isNaN(id)) {
        return res.status(400).json({ error: "Invalid delivery person ID" })
    }

    if (!status) {
        return res.status(400).json({ error: "Status is required" })
    }

    const sql = "UPDATE delivery SET status=? WHERE id=?"

    db.query(sql, [status, id], (err, result) => {

        if (err) {
            console.error("Query error:", err)
            return res.status(500).json({ error: "Failed to update delivery status" })
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: "Delivery person not found" })
        }

        res.json({
            message: "Delivery status updated successfully"
        })

    })

})

module.exports = router