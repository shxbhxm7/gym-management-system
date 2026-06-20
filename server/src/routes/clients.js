const express = require("express");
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

router.get("/", getClients);
router.get("/:id", getClient);
router.put("/:id", updateClient);
router.delete("/:id", deleteClient);

module.exports = router;
