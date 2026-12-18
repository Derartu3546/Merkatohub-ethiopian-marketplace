import nodemailer, { type Transporter } from "nodemailer";

let transporter: Transporter | null | undefined;

function getSmtp(): Transporter | null {
  if (transporter !== undefined) return transporter;
  const { SMTP_HOST, SMTP_USER, SMTP_PASS } = process.env;
  const port = Number(process.env.SMTP_PORT ?? 465);
  transporter =
    SMTP_HOST && SMTP_USER && SMTP_PASS
      ? nodemailer.createTransport({ host: SMTP_HOST, port, secure: port === 465, auth: { user: SMTP_USER, pass: SMTP_PASS } })
      : null;
  return transporter;
}

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" } as Record<string, string>)[c]
  );

async function sendWithBrevo(to: string, subject: string, text: string, html: string): Promise<void> {
  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": process.env.BREVO_API_KEY as string,
      "content-type": "application/json",
      accept: "application/json"
    },
    body: JSON.stringify({
      sender: { name: "MerkatoHub", email: process.env.BREVO_SENDER_EMAIL },
      to: [{ email: to }],
      subject,
      textContent: text,
      htmlContent: html
    }),
    signal: AbortSignal.timeout(15000)
  });

  if (!response.ok) throw new Error(`BREVO_HTTP_${response.status}`);
}

export async function sendPasswordResetEmail(to: string, firstName: string, code: string): Promise<void> {
  const subject = "Your MerkatoHub password reset code";
  const text = `Hi ${firstName},\n\nYour MerkatoHub password reset code is ${code}. It expires in 10 minutes.\n\nIf you didn't ask for this, you can ignore this email.`;
  const html = `<div style="font-family:Arial,sans-serif;max-width:420px;margin:auto;padding:24px">
    <h2 style="color:#047857;margin:0 0 12px">MerkatoHub</h2>
    <p>Hi ${escapeHtml(firstName)}, use this code to reset your password:</p>
    <p style="font-size:34px;letter-spacing:8px;font-weight:700;margin:16px 0">${code}</p>
    <p style="color:#64748b;font-size:13px">It expires in 10 minutes. If you didn't ask for this, ignore this email.</p>
  </div>`;

  if (process.env.BREVO_API_KEY && process.env.BREVO_SENDER_EMAIL) {
    await sendWithBrevo(to, subject, text, html);
    return;
  }

  const smtp = getSmtp();
  if (smtp) {
    await smtp.sendMail({ from: process.env.MAIL_FROM ?? process.env.SMTP_USER, to, subject, text, html });
    return;
  }

  if (process.env.NODE_ENV === "production") throw new Error("EMAIL_NOT_CONFIGURED");
  console.log(`[DEV] Password reset code for ${to}: ${code}`);
}