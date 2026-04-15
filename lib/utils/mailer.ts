import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT ?? 587),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

interface MailOptions {
  to: string;
  subject: string;
  html: string;
}

export async function sendMail({ to, subject, html }: MailOptions) {
  if (!process.env.SMTP_USER) {
    // Skip silently in dev if not configured
    console.log(`[MAIL SKIPPED] To: ${to} | Subject: ${subject}`);
    return;
  }

  await transporter.sendMail({
    from: `"StudySync" <${process.env.SMTP_USER}>`,
    to,
    subject,
    html,
  });
}

export function matchEmail(recipientName: string, matchName: string, score: number) {
  return `
    <div style="font-family:sans-serif;max-width:480px;margin:auto;padding:24px;background:#0f172a;color:#e2e8f0;border-radius:12px">
      <h2 style="color:#818cf8;margin-bottom:8px">New Study Match 🎉</h2>
      <p>Hi ${recipientName},</p>
      <p>You have a new study match with <strong>${matchName}</strong> — compatibility score: <strong style="color:#818cf8">${score}/100</strong>.</p>
      <a href="${process.env.NEXTAUTH_URL}/matches" style="display:inline-block;margin-top:16px;padding:10px 20px;background:#6366f1;color:#fff;border-radius:8px;text-decoration:none">View Match</a>
    </div>
  `;
}

export function sessionReminderEmail(recipientName: string, sessionTitle: string, groupName: string, scheduledAt: Date) {
  return `
    <div style="font-family:sans-serif;max-width:480px;margin:auto;padding:24px;background:#0f172a;color:#e2e8f0;border-radius:12px">
      <h2 style="color:#34d399;margin-bottom:8px">Session Reminder 📅</h2>
      <p>Hi ${recipientName},</p>
      <p>Your study session <strong>${sessionTitle}</strong> in <strong>${groupName}</strong> is coming up on <strong>${scheduledAt.toLocaleString()}</strong>.</p>
      <a href="${process.env.NEXTAUTH_URL}/sessions" style="display:inline-block;margin-top:16px;padding:10px 20px;background:#10b981;color:#fff;border-radius:8px;text-decoration:none">View Session</a>
    </div>
  `;
}
