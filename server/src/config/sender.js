// Local preflight only. Domain ownership must be verified in the Resend dashboard.
function sender(env = process.env) {
  const from = env.EMAIL_FROM?.trim() || "";
  if (!env.RESEND_API_KEY?.trim() || !from) throw new Error("Set RESEND_API_KEY and EMAIL_FROM in the server environment.");
  const match = /^(?:[^<>=\r\n]+ <([^<>]+)>|([^<>]+))$/.exec(from);
  const address = match?.[1] || match?.[2] || "";
  if (!/^[a-z0-9._%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(address)) {
    throw new Error("EMAIL_FROM must contain a single address or GymFlow <address>. Check for a duplicated variable name.");
  }
  const domain = address.split("@")[1].toLowerCase();
  if (env.NODE_ENV === "production" && (domain==="resend.dev" || domain.endsWith(".resend.dev"))) {
    throw new Error("Use a verified sending domain for production. resend.dev is for testing.");
  }
  return from;
}
module.exports = sender;
if (require.main === module) {
  require("dotenv").config({quiet:true});
  try {
    sender({...process.env,NODE_ENV:"production"});
    const url = new URL(process.env.CLIENT_URL);
    if (url.protocol!=="https:" || url.origin!==process.env.CLIENT_URL) throw new Error("Use the HTTPS origin of the authenticated app for CLIENT_URL.");
    console.log("Sender format and URL passed. Confirm DNS in Resend. No message sent.");
  } catch(error) {console.error(error.message);process.exitCode=1;}
}
