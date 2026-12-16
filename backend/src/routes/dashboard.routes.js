const express = require("express");
const router = express.Router();
const { authenticate } = require("../middleware/auth.middleware");
const { getDashboardOverview } = require("../controllers/dashboard.controller");

router.get("/overview", authenticate, getDashboardOverview);

module.exports = router;
