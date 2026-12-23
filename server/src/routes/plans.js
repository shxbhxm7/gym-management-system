const express = require("express");
const v = require("../middleware/validation");
const router = express.Router();
const {
  getPlans,
  createPlan,
  updatePlan,
  deletePlan,
} = require("../controllers/planController");
const { verifyToken, requireRole } = require("../middleware/auth");

router.use(verifyToken, requireRole("admin"));

router.get("/", getPlans);
router.post("/", v.validate(...v.plan()), createPlan);
router.put("/:id", v.validate(v.id(), ...v.plan(), v.active()), updatePlan);
router.delete("/:id", v.validate(v.id()), deletePlan);

module.exports = router;
