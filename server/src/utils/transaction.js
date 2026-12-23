const pool = require("../config/db");

async function transaction(work) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await work(connection);
    await connection.commit();
    return result;
  } catch (error) {
    try { await connection.rollback(); } catch { console.error("Transaction rollback failed"); }
    throw error;
  } finally {
    connection.release();
  }
}

module.exports = transaction;
