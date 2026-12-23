module.exports = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.code === "ER_DUP_ENTRY") return res.status(409).json({ success: false, message: "A record with this information already exists." });
  if (err.code === "ER_NO_REFERENCED_ROW_2") return res.status(400).json({ success: false, message: "Referenced record does not exist." });
  const status = Number.isInteger(err.status) && err.status >= 400 && err.status < 500 ? err.status : 500;
  if (status === 500) console.error("Request failed:", err.code || err.name);
  res.status(status).json({ success: false, message: status === 500 ? "Internal Server Error" : err.message });
};
