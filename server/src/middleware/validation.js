const { body, param, query, validationResult } = require("express-validator");
const validate = (...rules) => [...rules, (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({
    success: false,
    message: errors.array({ onlyFirstError: true })[0].msg,
  });
  next();
}];
const name = (field = "name") => body(field).isString().bail().trim().isLength({ min: 1, max: 255 }).withMessage("Name must be 1–255 characters.");
const email = (field = "email") => body(field).isString().bail().trim().isEmail().isLength({ max: 255 }).withMessage("Enter a valid email.").bail().toLowerCase();
const password = (min = 1) => body("password").isString().bail().custom(value =>
  value.length >= min && Buffer.byteLength(value, "utf8") <= 72
).withMessage(`Password must contain at least ${min} characters and at most 72 UTF-8 bytes.`);
const integer = (field, min = 1, max = 2147483647) => body(field).isInt({ min, max }).withMessage(`Invalid ${field}.`).toInt();
const id = (field = "id") => param(field).isInt({ min: 1, max: 2147483647 }).withMessage("Invalid record ID.");
const page = () => query("page").optional().isInt({ min: 1, max: 100000 }).toInt().withMessage("Invalid page.");
const limit = () => query("limit").optional().isInt({ min: 1, max: 100 }).toInt().withMessage("Limit must be 1–100.");
const active = () => body("is_active").isIn([0, 1, "0", "1"]).withMessage("Invalid active status.").toInt();
const plan = () => [
  name(), integer("duration_in_months", 1, 120),
  body("price").isFloat({ min: 0.01, max: 99999999.99 }).withMessage("Enter a valid positive price."),
];
module.exports = { body, param, query, validate, name, email, password, integer, id, page, limit, active, plan };
