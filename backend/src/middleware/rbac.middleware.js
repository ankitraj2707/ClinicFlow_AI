const { sendError } = require("../utils/apiResponse");

const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.role || !allowedRoles.includes(req.role)) {
      return sendError(
        res,
        `Access denied. Required role: ${allowedRoles.join(" or ")}`,
        403,
      );
    }
    next();
  };
};

module.exports = { authorizeRoles };
