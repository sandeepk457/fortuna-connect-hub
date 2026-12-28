
import nodemailer from "nodemailer";
import { env } from "../../config/env.js";

const RESEND_API_KEY = process.env.RESEND_API_KEY?.trim();

const FROM_EMAIL =
  "Fortuna Global Supply Chain Systems <no-reply@connecthub.fortunaglobalsupplychain.com>";

export interface SendInvitationEmailInput {
  email: string;
  fullName: string;
  invitationLink: string;
  expiresInHours: number;
}

export interface SendPasswordResetEmailInput {
  email: string;
  fullName: string;
  resetLink: string;
  expiresInMinutes: number;
}

const transporter =
  env.NODE_ENV !== "production"
    ? nodemailer.createTransport({
        host: env.MAIL_HOST,
        port: env.MAIL_PORT,
        secure: env.MAIL_SECURE === "true",
        auth:
          env.MAIL_USER && env.MAIL_PASS
            ? {
                user: env.MAIL_USER,
                pass: env.MAIL_PASS,
              }
            : undefined,
      })
    : null;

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

function buildInvitationHtml(data: SendInvitationEmailInput): string {
  const safeName = escapeHtml(data.fullName);
  const safeLink = escapeHtml(data.invitationLink);

  return `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#1f2937;">
      <h2 style="color:#C8102E;">Welcome to Fortuna Connect Hub</h2>
      <p>Hello ${safeName},</p>
      <p>Your account has been created by the Fortuna administrator.
      Please use the button below to set your password and activate your account.</p>
      <p style="margin:30px 0;">
        <a href="${safeLink}"
          style="background:#C8102E;color:#ffffff;padding:13px 24px;text-decoration:none;border-radius:6px;font-weight:bold;">
          Set Your Password
        </a>
      </p>
      <p>This invitation expires in ${data.expiresInHours} hours and can only be used once.</p>
      <p>If you were not expecting this invitation, please ignore this email.</p>
      <hr style="border:none;border-top:1px solid #e5e7eb;margin:25px 0;" />
      <p style="font-size:12px;color:#6b7280;">
        Fortuna Global Supply Chain Systems Private Limited
      </p>
    </div>
  `;
}

function buildPasswordResetHtml(data: SendPasswordResetEmailInput): string {
  const safeName = escapeHtml(data.fullName);
  const safeLink = escapeHtml(data.resetLink);

  return `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#1f2937;">
      <h2 style="color:#C8102E;">Reset Your Password</h2>
      <p>Hello ${safeName},</p>
      <p>We received a request to reset your Fortuna Connect Hub password.</p>
      <p style="margin:30px 0;">
        <a href="${safeLink}"
          style="background:#C8102E;color:#ffffff;padding:13px 24px;text-decoration:none;border-radius:6px;font-weight:bold;">
          Reset Password
        </a>
      </p>
      <p>This link expires in ${data.expiresInMinutes} minutes and can only be used once.</p>
      <p>If you did not request a password reset, you can safely ignore this email. Your password will remain unchanged.</p>
      <hr style="border:none;border-top:1px solid #e5e7eb;margin:25px 0;" />
      <p style="font-size:12px;color:#6b7280;">
        Fortuna Global Supply Chain Systems Private Limited
      </p>
    </div>
  `;
}

async function sendEmail(data: {
  email: string;
  subject: string;
  html: string;
  purpose: "invitation" | "password reset";
}) {
  if (env.NODE_ENV === "production") {
    if (!RESEND_API_KEY) {
      throw new Error("RESEND_API_KEY is not configured.");
    }

    console.log(`[MAIL] Sending ${data.purpose} through Resend`, {
      recipient: data.email,
      timestamp: new Date().toISOString(),
    });

    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: FROM_EMAIL,
          to: [data.email],
          subject: data.subject,
          html: data.html,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result?.message ||
            result?.error ||
            `Resend API error: ${response.status}`
        );
      }

      console.log(`[MAIL] ${data.purpose} accepted by Resend`, {
        emailId: result.id,
        recipient: data.email,
        timestamp: new Date().toISOString(),
      });

      return result;
    } catch (error: any) {
      console.error(`[MAIL] Resend ${data.purpose} failed`, {
        recipient: data.email,
        message: error?.message,
        timestamp: new Date().toISOString(),
      });

      throw error;
    }
  }

  if (!transporter) {
    throw new Error("Local Gmail SMTP transporter is not configured.");
  }

  console.log("[LOCAL MAIL CONFIG]", {
  environment: env.NODE_ENV,
  userConfigured: Boolean(env.MAIL_USER),
  passwordConfigured: Boolean(env.MAIL_PASS),
  host: env.MAIL_HOST,
});

  if (!env.MAIL_USER || !env.MAIL_PASS) {
    throw new Error("MAIL_USER or MAIL_PASS is not configured.");
  }

  console.log(`[MAIL] Sending ${data.purpose} through Gmail SMTP`, {
    recipient: data.email,
    timestamp: new Date().toISOString(),
  });

  try {
    const result = await transporter.sendMail({
      from: env.MAIL_USER,
      to: data.email,
      subject: data.subject,
      html: data.html,
    });

    console.log(`[MAIL] ${data.purpose} sent through Gmail SMTP`, {
      messageId: result.messageId,
      recipient: data.email,
      timestamp: new Date().toISOString(),
    });

    return result;
  } catch (error: any) {
    console.error(`[MAIL] Gmail SMTP ${data.purpose} failed`, {
      recipient: data.email,
      message: error?.message,
      timestamp: new Date().toISOString(),
    });

    throw error;
  }
}

export async function sendInvitationEmail(data: SendInvitationEmailInput) {
  return sendEmail({
    email: data.email,
    subject: "Your Fortuna Connect Hub Account Invitation",
    html: buildInvitationHtml(data),
    purpose: "invitation",
  });
}

export async function sendPasswordResetEmail(
  data: SendPasswordResetEmailInput
) {
  return sendEmail({
    email: data.email,
    subject: "Reset Your Fortuna Connect Hub Password",
    html: buildPasswordResetHtml(data),
    purpose: "password reset",
  });
}

export async function verifyEmailConnection() {
  if (env.NODE_ENV === "production") {
    if (!RESEND_API_KEY) {
      throw new Error("RESEND_API_KEY is not configured.");
    }

    const response = await fetch("https://api.resend.com/domains", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Resend verification failed: ${response.status}`);
    }

    console.log("[MAIL] Resend API connection verified.");
    return true;
  }

  if (!transporter) {
    throw new Error("Gmail SMTP transporter is not configured.");
  }

  await transporter.verify();
  console.log("[MAIL] Gmail SMTP connection verified.");

  return true;
}
