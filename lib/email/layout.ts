// The look of every shop email (order confirmations, alerts, and so on).
// It matches the sign-in emails in supabase/email-templates. Each email is described as a list of
// simple blocks, and this file turns them into both an HTML version and a plain-text version.

export type Block =
  | { type: "p"; text: string }
  | { type: "button"; label: string; url: string }
  // A list of lines with a value on the right, for items and totals
  | { type: "lines"; rows: { label: string; value: string; strong?: boolean; rule?: boolean }[] }
  // A grey box of "label: value" facts
  | { type: "facts"; title?: string; rows: [string, string][] }
  | { type: "note"; text: string };

export type EmailContent = {
  subject: string;
  preheader: string;
  heading: string;
  blocks: Block[];
};

export type RenderContext = {
  siteUrl: string;
  // Why this person is getting the email, shown in the footer
  reason: string;
};

export function esc(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const SANS = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const SERIF = "Georgia,'Times New Roman',Times,serif";

function blockHtml(b: Block): string {
  switch (b.type) {
    case "p":
      return `<p class="tx" style="margin:0 0 16px;font-family:${SANS};font-size:16px;line-height:1.6;color:#222222;">${esc(b.text)}</p>`;
    case "button":
      return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 28px;"><tr><td class="btn" bgcolor="#1f6b40" style="background:#1f6b40;border-radius:999px;"><a class="btn-a" href="${esc(b.url)}" style="display:inline-block;padding:15px 30px;font-family:${SANS};font-size:16px;font-weight:bold;line-height:1.2;color:#ffffff;text-decoration:none;border-radius:999px;">${esc(b.label)}</a></td></tr></table>`;
    case "lines": {
      const rows = b.rows
        .map((r) => {
          const weight = r.strong ? "bold" : "normal";
          const border = r.rule ? "border-top:1px solid #e5e5e5;" : "";
          return `<tr><td class="tx" style="${border}padding:8px 12px 8px 0;font-family:${SANS};font-size:15px;line-height:1.5;font-weight:${weight};color:#222222;">${esc(r.label)}</td><td class="tx" align="right" style="${border}padding:8px 0;font-family:${SANS};font-size:15px;line-height:1.5;font-weight:${weight};color:#222222;white-space:nowrap;">${esc(r.value)}</td></tr>`;
        })
        .join("");
      return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px;">${rows}</table>`;
    }
    case "facts": {
      const title = b.title
        ? `<p class="tx" style="margin:0 0 12px;font-family:${SANS};font-size:15px;font-weight:bold;color:#222222;">${esc(b.title)}</p>`
        : "";
      const rows = b.rows
        .map(
          ([k, v]) =>
            `<p class="tx" style="margin:0 0 8px;font-family:${SANS};font-size:15px;line-height:1.5;color:#222222;"><span class="mut" style="color:#555555;">${esc(k)}</span><br><strong>${esc(v).replace(/\n/g, "<br>")}</strong></p>`
        )
        .join("");
      return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px;"><tr><td class="box" style="background:#f7f7f7;border-radius:12px;padding:20px 24px 12px;">${title}${rows}</td></tr></table>`;
    }
    case "note":
      return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px;"><tr><td class="note" style="border-left:3px solid #1f6b40;padding:4px 0 4px 16px;font-family:${SANS};font-size:14px;line-height:1.6;color:#444444;">${esc(b.text)}</td></tr></table>`;
  }
}

export function renderHtml(email: EmailContent, ctx: RenderContext): string {
  const site = esc(ctx.siteUrl);
  return `<!DOCTYPE html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>${esc(email.subject)}</title>
<style>
  body { margin:0; padding:0; -webkit-text-size-adjust:100%; }
  table { border-collapse:collapse; }
  a { color:#1f6b40; }
  @media only screen and (max-width:620px) {
    .px { padding-left:24px !important; padding-right:24px !important; }
    .h1 { font-size:24px !important; }
    .btn, .btn-wrap { width:100% !important; }
    .btn-a { display:block !important; text-align:center !important; }
    .outer { padding:12px 8px !important; }
  }
  @media (prefers-color-scheme: dark) {
    .bg { background:#111111 !important; }
    .card { background:#1c1c1c !important; border-color:#333333 !important; }
    .tx, .tx strong { color:#ececec !important; }
    .mut { color:#a8a8a8 !important; }
    .box { background:#262626 !important; }
    .note { color:#cfcfcf !important; border-left-color:#3f9a68 !important; }
    .btn { background:#2b7a4b !important; }
    a.link { color:#7fd3a0 !important; }
    .wordmark { color:#7fd3a0 !important; }
  }
</style>
</head>
<body class="bg" style="margin:0;padding:0;background:#f4f4f4;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">${esc(email.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="bg" bgcolor="#f4f4f4" style="background:#f4f4f4;">
<tr><td align="center" class="outer" style="padding:32px 12px;">
  <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" class="card" style="width:100%;max-width:600px;background:#ffffff;border:1px solid #e5e5e5;border-radius:14px;">
    <tr><td bgcolor="#1f6b40" height="4" style="height:4px;line-height:4px;font-size:0;background:#1f6b40;border-radius:14px 14px 0 0;">&nbsp;</td></tr>
    <tr><td class="px" style="padding:28px 40px 0;"><a href="${site}" class="wordmark" style="font-family:${SERIF};font-size:24px;font-weight:bold;letter-spacing:-.01em;color:#1f6b40;text-decoration:none;">Grown Nearby</a></td></tr>
    <tr><td class="px" style="padding:26px 40px 36px;">
<h1 class="tx h1" style="margin:0 0 18px;font-family:${SERIF};font-size:28px;line-height:1.25;font-weight:normal;color:#222222;">${esc(email.heading)}</h1>
${email.blocks.map(blockHtml).join("\n")}
    </td></tr>
  </table>
  <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;">
    <tr><td class="px" align="center" style="padding:22px 24px 8px;font-family:${SANS};font-size:12px;line-height:1.7;color:#6b6b6b;">
      <span class="mut" style="color:#6b6b6b;">Grown Nearby · Birmingham, United Kingdom</span><br>
      <span class="mut" style="color:#6b6b6b;"><a class="link" href="${site}/help" style="color:#6b6b6b;">Help</a> &nbsp;·&nbsp; <a class="link" href="${site}/terms" style="color:#6b6b6b;">Terms</a> &nbsp;·&nbsp; <a class="link" href="${site}/privacy" style="color:#6b6b6b;">Privacy</a></span><br>
      <span class="mut" style="color:#6b6b6b;">${esc(ctx.reason)}</span>
    </td></tr>
  </table>
</td></tr>
</table>
</body>
</html>`;
}

export function renderText(email: EmailContent, ctx: RenderContext): string {
  const parts: string[] = [email.heading, ""];
  for (const b of email.blocks) {
    switch (b.type) {
      case "p":
      case "note":
        parts.push(b.text, "");
        break;
      case "button":
        parts.push(`${b.label}: ${b.url}`, "");
        break;
      case "lines":
        for (const r of b.rows) parts.push(`${r.label}  ${r.value}`);
        parts.push("");
        break;
      case "facts":
        if (b.title) parts.push(b.title);
        for (const [k, v] of b.rows) parts.push(`${k}: ${v.replace(/\n/g, ", ")}`);
        parts.push("");
        break;
    }
  }
  parts.push("--", "Grown Nearby · Birmingham, United Kingdom", ctx.reason);
  return parts.join("\n");
}
