// Sends an email. The way it is sent depends on the environment variables:
//  1. BREVO_API_KEY set  -> Brevo's HTTPS email API (works on hosts that block SMTP ports)
//  2. SMTP_HOST set      -> any SMTP server through Nodemailer (e.g. Gmail with an app password)
//  3. neither            -> the email is printed to the console (local development)
const nodemailer = require("nodemailer");

let smtpTransport;

function fromAddress() {
  return process.env.MAIL_FROM || process.env.SMTP_USER || "PawHaven <no-reply@example.com>";
}

// Brevo needs the sender as { name, email }
function parseFrom(from) {
  const match = /^(.*)<(.+)>$/.exec(from);
  return match ? { name: match[1].trim() || undefined, email: match[2].trim() } : { email: from.trim() };
}

async function sendWithBrevo({ to, subject, html, text }) {
  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": process.env.BREVO_API_KEY, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({ sender: parseFrom(fromAddress()), to: [{ email: to }], subject, htmlContent: html, textContent: text }),
  });
  if (!response.ok) throw new Error(`Brevo responded ${response.status}: ${(await response.text()).slice(0, 200)}`);
}

async function sendEmail({ to, subject, html, text }) {
  if (process.env.BREVO_API_KEY) return sendWithBrevo({ to, subject, html, text });

  if (process.env.SMTP_HOST) {
    if (!smtpTransport) {
      const port = Number(process.env.SMTP_PORT) || 587;
      smtpTransport = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure: port === 465,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      });
    }
    return smtpTransport.sendMail({ from: fromAddress(), to, subject, html, text });
  }

  console.log(`\n[email] to: ${to}\nsubject: ${subject}\n${text}\n`);
  return { logged: true };
}

// Send without making the request wait; failures are logged, never thrown
// Demo accounts use @example.com addresses, which can't receive mail, so they are skipped
function sendInBackground(message) {
  if (/@example\.(com|org|net)$/i.test(message.to)) return;
  sendEmail(message).catch((err) => console.error(`Email to ${message.to} failed: ${err.message}`));
}

module.exports = { sendEmail, sendInBackground };
