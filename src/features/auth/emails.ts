// The words and look of the emails about accounts. Pure, so they can be tested.
import type { T } from "@/lib/i18n";
import type { Email } from "@/lib/email";

const escape = (text: string) =>
  text.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

type Parts = { subject: string; title: string; lines: string[]; button: string; url: string; end: string };

// Email apps only understand old, inline styles.
function write(t: T, { subject, title, lines, button, url, end }: Parts): Email {
  const p = (text: string, style = "") => `<p style="margin:0 0 16px;${style}">${escape(text)}</p>`;
  return {
    subject,
    text: [title, ...lines, `${button}:\n${url}`, end, "ব্যাচেলর ডেরা"].join("\n\n"),
    html: `<!doctype html>
<html lang="${t.lang}"><body style="margin:0;padding:24px 12px;background:#fff8ed;color:#2e2823;font:16px/1.6 Arial,sans-serif">
<table role="presentation" align="center" cellpadding="0" cellspacing="0" style="width:100%;max-width:520px;background:#ffffff;border-radius:20px">
<tr><td style="padding:20px 28px;background:#ffb676;color:#3a1a08;font-size:24px;font-weight:bold;border-radius:20px 20px 0 0" lang="bn">ব্যাচেলর ডেরা</td></tr>
<tr><td style="padding:28px">
<h1 style="margin:0 0 16px;font-size:24px;line-height:1.3">${escape(title)}</h1>
${lines.map((line) => p(line)).join("\n")}
<p style="margin:24px 0"><a href="${escape(url)}" style="display:inline-block;padding:14px 24px;background:#c8410b;color:#ffffff;font-weight:bold;text-decoration:none;border-radius:14px">${escape(button)}</a></p>
${p(t("If the button doesn't work, open this link:"), "font-size:14px;color:#6b5e53")}
<p style="margin:0 0 16px;font-size:14px;word-break:break-all"><a href="${escape(url)}" style="color:#c8410b">${escape(url)}</a></p>
${p(end, "font-size:14px;color:#6b5e53")}
</td></tr></table>
</body></html>`,
  };
}

export const welcomeEmail = (t: T, url: string): Email =>
  write(t, {
    subject: t("Welcome to Bachelor Dera"),
    title: t("Your account is ready"),
    lines: [
      t("Find your mess or create a new one, and start counting meals."),
      t("First, confirm that this is your email, so you can get back in if you ever forget your password."),
    ],
    button: t("Confirm my email"),
    url,
    end: t("If you didn't create this account, you can ignore this email."),
  });

export const resetEmail = (t: T, url: string): Email =>
  write(t, {
    subject: t("Choose a new password"),
    title: t("Choose a new password"),
    lines: [t("Someone asked for a new password for this account. The link works once, for 1 hour.")],
    button: t("Choose a new password"),
    url,
    end: t("If it wasn't you, ignore this email. Your password stays the same."),
  });
