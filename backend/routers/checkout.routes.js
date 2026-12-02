const express = require("express");
const router = express.Router();
const { createCheckoutSession } = require("../controller/checkout.controller");

// POST /api/checkout
router.post("/", createCheckoutSession);

module.exports = router;
