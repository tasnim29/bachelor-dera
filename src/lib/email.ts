import "server-only";
import { createTransport } from "nodemailer";
import { env } from "@/env";

export type Email = {
  subject: string;
  text: string;
  html: string;
  attachments?: { filename: string; content: Buffer }[];
};

const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, EMAIL_FROM } = env;
const transport =
  SMTP_USER && SMTP_PASSWORD
    ? createTransport({ host: SMTP_HOST, port: SMTP_PORT, secure: true, auth: { user: SMTP_USER, pass: SMTP_PASSWORD } })
    : null;
const development = process.env.NODE_ENV === "development";

/** Whether the app can send email. In development, emails are written in the terminal until it's set up. */
export const canEmail = transport !== null || development;

export async function sendEmail(to: string, email: Email): Promise<void> {
  if (transport) {
    await transport.sendMail({ from: { name: "ব্যাচেলর ডেরা", address: EMAIL_FROM ?? SMTP_USER! }, to, ...email });
  } else if (development) {
    console.log(`\nEmail (not sent, see SMTP_USER in .env.example): ${email.subject}\n${email.text}\n`);
  }
}
