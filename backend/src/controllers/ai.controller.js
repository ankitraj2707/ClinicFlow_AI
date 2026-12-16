const { sendSuccess, sendError } = require("../utils/apiResponse");
const {
  generateClinicAssistantResponse,
} = require("../services/gemini.service");

// POST /api/ai/chat
const chatWithAssistant = async (req, res, next) => {
  try {
    const { message, history = [] } = req.body;
    if (!message || !message.trim()) {
      return sendError(res, "Message prompt is required", 400);
    }

    const result = await generateClinicAssistantResponse({
      clinicId: req.clinicId,
      clinicName: req.clinic?.name || "ClinicFlow AI",
      userRole: req.role,
      prompt: message.trim(),
      history,
    });

    return sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
};

module.exports = { chatWithAssistant };
