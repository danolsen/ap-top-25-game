import type { ReactElement } from "react";
import { Resend } from "resend";
import { env } from "~/env";

const resend = new Resend(env.RESEND_API_KEY);

interface SendEmailOptions {
  to: string | string[];
  subject: string;
  react?: ReactElement;
  html?: string;
  text?: string;
  replyTo?: string;
}

/**
 * Core transactional email helper used across both apps.
 * Supports React Email templates (`react`), raw `html`, or plain `text`.
 */
export async function sendEmail({
  to,
  subject,
  react,
  html,
  text,
  replyTo,
}: SendEmailOptions) {
  const { data, error } = await resend.emails.send({
    from: env.EMAIL_FROM,
    to,
    subject,
    react,
    html,
    text,
    replyTo,
  });

  if (error) {
    console.error("[Email Error]:", error);
    throw new Error(`Failed to send email: ${error.message}`);
  }

  return data;
}

/**
 * Shared welcome email sent when a new user signs up.
 * Customize the copy per app once cloned from the template.
 */
export async function sendWelcomeEmail({
  to,
  name,
  appName = "Our App",
  dashboardUrl,
}: {
  to: string;
  name?: string | null;
  appName?: string;
  dashboardUrl: string;
}) {
  const greeting = name ? `Hi ${name},` : "Hi there,";

  return sendEmail({
    to,
    subject: `Welcome to ${appName}!`,
    html: `
      <div style="font-family: sans-serif; line-height: 1.5; max-width: 600px;">
        <h2>${greeting}</h2>
        <p>Welcome to <strong>${appName}</strong>. Your account is ready to go.</p>
        <p>
          <a href="${dashboardUrl}" style="display: inline-block; padding: 10px 18px; background: #111827; color: #ffffff; text-decoration: none; border-radius: 6px;">
            Go to Dashboard
          </a>
        </p>
      </div>
    `,
    text: `${greeting}\n\nWelcome to ${appName}! Visit your dashboard here: ${dashboardUrl}`,
  });
}

