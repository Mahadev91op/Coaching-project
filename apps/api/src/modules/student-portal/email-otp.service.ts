import nodemailer from "nodemailer";

export interface SendEmailOtpParams {
  to: string;
  otpCode: string;
  purpose: "auth" | "verify_email";
  expiresAtIst?: string;
}

export interface SendStudentNoticeParams {
  to: string;
  studentName: string;
  subject: string;
  heading: string;
  body: string;
  actionLabel?: string;
  actionUrl?: string;
}

function getMailerConfig() {
  const host = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT?.trim() || "465");
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  const from = process.env.SMTP_FROM?.trim() || (user ? `DevSamp Coaching <${user}>` : undefined);

  if (!user || !pass || !from) {
    throw new Error("Email SMTP credentials are not configured on the server.");
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  return { transporter, from };
}

export function isDeliverableStudentEmail(email?: string | null): email is string {
  if (!email) return false;
  const trimmed = email.trim().toLowerCase();
  return (
    trimmed.includes("@") &&
    !trimmed.endsWith("@phone.devsamp.local") &&
    !trimmed.endsWith("@example.com")
  );
}

export async function sendEmailOtpMail({
  to,
  otpCode,
  purpose,
  expiresAtIst,
}: SendEmailOtpParams): Promise<void> {
  const { transporter, from } = getMailerConfig();

  const subject =
    purpose === "verify_email"
      ? `${otpCode} is your DevSamp email verification code`
      : `${otpCode} is your DevSamp sign-in OTP`;

  const title =
    purpose === "verify_email" ? "Verify your email address" : "Your DevSamp sign-in code";

  const expiryLabel = expiresAtIst
    ? `Valid for 15 minutes (until ${expiresAtIst} IST)`
    : "Valid for 15 minutes (IST)";

  await transporter.sendMail({
    from,
    to,
    subject,
    text: `DevSamp Coaching\n\n${title}\n\nYour 6-digit verification code is: ${otpCode}\n\n${expiryLabel}. Never share this code with anyone.`,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 480px; margin: 0 auto; padding: 28px 24px; background: #ffffff; border: 1px solid #e4e4e7; border-radius: 16px;">
        <p style="margin: 0 0 8px; font-size: 12px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #52525b;">DevSamp Coaching</p>
        <h2 style="margin: 0 0 12px; font-size: 20px; font-weight: 700; color: #18181b;">${title}</h2>
        <p style="margin: 0 0 20px; font-size: 14px; line-height: 1.6; color: #52525b;">Use the 6-digit verification code below to continue. ${expiryLabel}.</p>
        <div style="margin: 0 0 20px; padding: 16px; background: #f4f4f5; border-radius: 12px; text-align: center;">
          <span style="font-size: 28px; font-weight: 800; letter-spacing: 0.35em; color: #18181b;">${otpCode}</span>
        </div>
        <p style="margin: 0; font-size: 12px; color: #71717a;">If you did not request this code, you can safely ignore this email.</p>
      </div>
    `,
  });
}

export async function sendStudentNoticeMail({
  to,
  studentName,
  subject,
  heading,
  body,
  actionLabel,
  actionUrl,
}: SendStudentNoticeParams): Promise<void> {
  const { transporter, from } = getMailerConfig();

  const ctaText = actionUrl ? `\n\n${actionLabel ?? "Auto-Login Link"}: ${actionUrl}` : "";
  const ctaHtml = actionUrl
    ? `<div style="margin: 22px 0;"><a href="${actionUrl}" style="display: inline-block; padding: 12px 22px; background: #2563eb; color: #ffffff; text-decoration: none; font-weight: 700; font-size: 14px; border-radius: 10px;">${actionLabel ?? "Open Student Portal"}</a><p style="margin: 10px 0 0; font-size: 11px; color: #64748b; word-break: break-all;">Or copy link: ${actionUrl}</p></div>`
    : "";

  await transporter.sendMail({
    from,
    to,
    subject,
    text: `DevSamp Coaching\n\nHi ${studentName},\n\n${heading}\n\n${body}${ctaText}\n\n— DevSamp Institute Administration`,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 520px; margin: 0 auto; padding: 28px 24px; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px;">
        <p style="margin: 0 0 8px; font-size: 12px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #2563eb;">DevSamp Coaching</p>
        <h2 style="margin: 0 0 12px; font-size: 20px; font-weight: 700; color: #0f172a;">${heading}</h2>
        <p style="margin: 0 0 12px; font-size: 14px; color: #334155;">Hi <strong>${studentName}</strong>,</p>
        <p style="margin: 0 0 20px; font-size: 14px; line-height: 1.6; color: #475569; white-space: pre-line;">${body}</p>
        ${ctaHtml}
        <p style="margin: 0; font-size: 12px; color: #64748b;">— DevSamp Institute Administration</p>
      </div>
    `,
  });
}
