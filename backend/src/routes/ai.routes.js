const express = require("express");
const router = express.Router();
const { authenticate } = require("../middleware/auth.middleware");
const { chatWithAssistant } = require("../controllers/ai.controller");

router.post("/chat", authenticate, chatWithAssistant);

module.exports = router;
