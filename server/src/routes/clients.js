const express = require("express");
const v = require("../middleware/validation");
const router = express.Router();
const {
  getClients,
  getClient,
  updateClient,
  deleteClient,
} = require("../controllers/clientController");
const { verifyToken, requireRole } = require("../middleware/auth");

// All client routes require admin role
router.use(verifyToken, requireRole("admin"));

router.get("/", v.validate(v.page(), v.limit(), v.query("search").optional().isString().isLength({max: 255}), v.query("status").optional().isIn(["all", "active", "inactive"])), getClients);
router.get("/:id", v.validate(v.id()), getClient);
router.put("/:id", v.validate(v.id(), v.name(), v.active()), updateClient);
router.delete("/:id", v.validate(v.id()), deleteClient);

module.exports = router;
