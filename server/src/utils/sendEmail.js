const nodemailer = require('nodemailer');

// Sends an email with Nodemailer (Gmail SMTP / Mailtrap etc. from .env).
// If SMTP is not set up, the email is printed in the console instead,
// so registration still works during development.
async function sendEmail(to, subject, html) {
  if (!process.env.SMTP_USER) {
    console.log(`[email not configured] To: ${to} | Subject: ${subject}`);
    return;
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });

  await transporter.sendMail({ from: process.env.MAIL_FROM, to, subject, html });
}

module.exports = sendEmail;
