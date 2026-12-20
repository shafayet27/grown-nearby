// SERVER ONLY. Sends one email through Resend (resend.com) with a plain web request.
//
// Nothing is sent until you set these in Vercel (and .env.local if you want to test locally):
//   EMAIL_API_KEY       your Resend API key
//   EMAIL_FROM          for example: Grown Nearby <orders@yourdomain.co.uk>  (the domain must be verified in Resend)
//   ADMIN_NOTIFY_EMAIL  who gets the admin alerts (one address, or several separated by commas)
//   SITE_URL            optional, the live address used in links, for example https://yourdomain.co.uk
//
// Until then every function here quietly does nothing, so the shop works exactly as before.

export function emailEnabled() {
  return Boolean(process.env.EMAIL_API_KEY && process.env.EMAIL_FROM);
}

export type OutgoingEmail = {
  to: string | string[];
  subject: string;
  html: string;
  text: string;
};

// Returns true if the email provider accepted the message. Never throws.
export async function sendEmail(email: OutgoingEmail): Promise<boolean> {
  if (!emailEnabled()) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.EMAIL_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM,
        to: email.to,
        subject: email.subject,
        html: email.html,
        text: email.text,
      }),
      signal: AbortSignal.timeout(8000),
    });
    return res.ok;
  } catch {
    return false;
  }
}
