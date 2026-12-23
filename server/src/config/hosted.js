// Hosted connections must use an authenticated TLS channel, including hostname checks.
function hostedDatabase(uri) {
  const url = new URL(uri);
  if(url.protocol!=="mysql:" || !url.hostname || !url.username || !url.password ||
      !/^\/[\w-]+$/.test(url.pathname)) throw new Error("Supply a mysql:// connection URL with a database name");
  return {
    host:url.hostname, port:Number(url.port||3306),
    user:decodeURIComponent(url.username), password:decodeURIComponent(url.password),
    database:url.pathname.slice(1),
    ssl:{rejectUnauthorized:true,verifyIdentity:true,minVersion:"TLSv1.2"},
    connectionLimit:5, maxIdle:2, idleTimeout:45000, connectTimeout:12000
  };
}
async function initialize(pool){
  const schema=require("node:fs").readFileSync(require("node:path").resolve(__dirname,"../../db/schema.sql"),"utf8");
  const statements=schema.split(";").map(s=>s.trim()).filter(Boolean);
  if(!statements.every(s=>/^CREATE TABLE IF NOT EXISTS /i.test(s))) throw new Error("Unsafe schema initialization");
  for(const stmt of statements) await pool.query(stmt);
  await pool.query("SELECT payment_method,reference_note FROM payments LIMIT 0");
}
module.exports={hostedDatabase,initialize};
