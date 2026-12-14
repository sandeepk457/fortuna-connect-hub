
import nodemailer from "nodemailer";
import { env } from "../../config/env.js";

const MAIL_USER = env.MAIL_USER;
const MAIL_PASS = env.MAIL_PASS;

if (!MAIL_USER || !MAIL_PASS) {
  throw new Error("MAIL_USER or MAIL_PASS is not configured.");
}

const transporter = nodemailer.createTransport({
  host: env.MAIL_HOST,
  port: env.MAIL_PORT,
  secure: env.MAIL_SECURE === "true",
  auth: {
    user: MAIL_USER,
    pass: MAIL_PASS,
  },
});

export interface SendInvitationEmailInput {
  email: string;
  fullName: string;
  invitationLink: string;
  expiresInHours: number;
}


export async function sendInvitationEmail(
  data: SendInvitationEmailInput
) {
  const safeName = escapeHtml(data.fullName);
  const safeLink = escapeHtml(data.invitationLink);

  console.log("[MAIL] Starting invitation email delivery", {
    host: env.MAIL_HOST,
    port: env.MAIL_PORT,
    secure: env.MAIL_SECURE,
    recipient: data.email,
    timestamp: new Date().toISOString(),
  });

  try {
    const info = await transporter.sendMail({
      from: `"Fortuna Global Supply Chain Systems" <${MAIL_USER}>`,
      to: data.email,
      subject: "Your Fortuna Connect Hub Account Invitation",

      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#1f2937;">
          <h2 style="color:#C8102E;">Welcome to Fortuna Connect Hub</h2>

          <p>Hello ${safeName},</p>

          <p>
            Your account has been created by the Fortuna administrator.
            Please use the button below to set your password and activate your account.
          </p>

          <p style="margin:30px 0;">
            <a href="${safeLink}"
              style="background:#C8102E;color:#ffffff;padding:13px 24px;text-decoration:none;border-radius:6px;font-weight:bold;">
              Set Your Password
            </a>
          </p>

          <p>
            This invitation expires in ${data.expiresInHours} hours
            and can only be used once.
          </p>

          <p>
            If you were not expecting this invitation, please ignore this email.
          </p>

          <hr style="border:none;border-top:1px solid #e5e7eb;margin:25px 0;" />

          <p style="font-size:12px;color:#6b7280;">
            Fortuna Global Supply Chain Systems Private Limited
          </p>
        </div>
      `,
    });

    console.log("[MAIL] Invitation email accepted by SMTP server", {
      messageId: info.messageId,
      accepted: info.accepted,
      rejected: info.rejected,
      response: info.response,
      recipient: data.email,
      timestamp: new Date().toISOString(),
    });

    if (!info.accepted || info.accepted.length === 0) {
      throw new Error("SMTP server did not accept the invitation recipient.");
    }

    return info;

  } catch (error: any) {
    console.error("[MAIL] Invitation email delivery failed", {
      recipient: data.email,
      message: error?.message,
      code: error?.code,
      command: error?.command,
      responseCode: error?.responseCode,
      timestamp: new Date().toISOString(),
    });

    throw error;
  }
}



function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[char];
  });
}

export async function verifyEmailConnection() {
  await transporter.verify();
  return true;
}
