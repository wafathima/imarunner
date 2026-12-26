import nodemailer from "nodemailer";
import { prisma } from "./db";
import { appUrl, smtpConfigured } from "./env";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function emailLayout(title: string, paragraphs: string[], cta?: { label: string; url: string }, footer?: string) {
  const html = `<!doctype html><html><body style="margin:0;background:#f4f4f5;font-family:Inter,Arial,sans-serif;color:#18181b">
<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table width="560" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:16px;padding:32px">
<tr><td style="font-weight:800;font-size:18px;letter-spacing:-0.02em">Run<span style="color:#3355ff">Spec</span></td></tr>
<tr><td style="padding-top:24px;font-size:22px;font-weight:700">${esc(title)}</td></tr>
${paragraphs.map((p) => `<tr><td style="padding-top:12px;font-size:15px;line-height:1.6;color:#3f3f46">${esc(p)}</td></tr>`).join("")}
${cta ? `<tr><td style="padding-top:24px"><a href="${esc(cta.url)}" style="background:#3355ff;color:#fff;text-decoration:none;padding:12px 20px;border-radius:999px;font-weight:600;display:inline-block">${esc(cta.label)}</a></td></tr>` : ""}
<tr><td style="padding-top:32px;font-size:12px;color:#71717a">${esc(footer ?? "You are receiving this because of your I’m a Runner account or subscription.")}</td></tr>
</table></td></tr></table></body></html>`;
  const text = [title, "", ...paragraphs, cta ? `\n${cta.label}: ${cta.url}` : "", "", footer ?? ""].join("\n");
  return { html, text };
}

export async function enqueueEmail(to: string, subject: string, body: { html: string; text: string }, category: string) {
  const row = await prisma.emailOutbox.create({ data: { to, subject, html: body.html, text: body.text, category } });
  if (!smtpConfigured()) {
    // Development visibility: links (verification/reset) are printed to the server log.
    console.info(`[email:not-configured] to=${to} subject="${subject}"\n${body.text}`);
  }
  return row;
}

let transporter: nodemailer.Transporter | null = null;
function getTransport() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === "true",
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } : undefined,
    });
  }
  return transporter;
}

/** Called by the EMAIL_DISPATCH job. */
export async function dispatchOutbox(batch = 50) {
  const pending = await prisma.emailOutbox.findMany({ where: { status: { in: ["QUEUED", "NOT_CONFIGURED"] }, attempts: { lt: 5 } }, orderBy: { createdAt: "asc" }, take: batch });
  let sent = 0, failed = 0, skipped = 0;
  for (const m of pending) {
    if (!smtpConfigured()) {
      if (m.status !== "NOT_CONFIGURED") await prisma.emailOutbox.update({ where: { id: m.id }, data: { status: "NOT_CONFIGURED", lastError: "SMTP not configured" } });
      skipped++;
      continue;
    }
    try {
      await getTransport().sendMail({ from: process.env.SMTP_FROM, to: m.to, subject: m.subject, html: m.html, text: m.text, headers: { "List-Unsubscribe": `<${appUrl()}/settings>` } });
      await prisma.emailOutbox.update({ where: { id: m.id }, data: { status: "SENT", sentAt: new Date(), attempts: { increment: 1 }, lastError: null } });
      sent++;
    } catch (e) {
      await prisma.emailOutbox.update({ where: { id: m.id }, data: { status: "FAILED", attempts: { increment: 1 }, lastError: (e as Error).message.slice(0, 500) } });
      failed++;
    }
  }
  return { processed: pending.length, sent, failed, skipped };
}
