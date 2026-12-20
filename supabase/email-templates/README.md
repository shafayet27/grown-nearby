# Grown Nearby: Supabase email templates

These are the emails Supabase sends for sign-up, passwords and account security. Each `.html` file in this folder is one template. Open `preview/index.html` in your browser to see how they look with sample details filled in.

## How to install them

1. Open your project in Supabase, then **Authentication**, then **Emails** (the templates).
2. For each template in the table below: open it, set the **Subject**, delete what is in the message box, and paste in the **whole contents** of the matching `.html` file. Click **Save**.
3. Under security notifications, switch **on** "Password changed" and "Email address changed", and paste in files 07 and 08. Leave the others off. They cover phone numbers, linked sign-in methods and extra verification, which Grown Nearby doesn't use.

| Supabase template | File | Subject |
|---|---|---|
| Confirm sign up | `01-confirm-signup.html` | Confirm your Grown Nearby account |
| Invite user | `02-invite-team-member.html` | You're invited to the Grown Nearby team |
| Reset password | `03-reset-password.html` | Reset your Grown Nearby password |
| Change email address | `04-change-email.html` | Confirm your new email address |
| Magic link | `05-magic-link.html` | Your Grown Nearby sign-in link |
| Reauthentication | `06-reauthentication.html` | Your Grown Nearby security code |
| Password changed (notification) | `07-password-changed.html` | Your Grown Nearby password was changed |
| Email address changed (notification) | `08-email-changed.html` | Your Grown Nearby email address was changed |

## Things to know

- **One sign-up email, two versions.** The confirm sign-up template reads whether the person signed up as a buyer or a seller. Buyers get a welcome and what they can do. Sellers get "open your shop" with the shop set-up steps and the food business registration reminder. Nothing to set up: it works from the details the sign-up form already saves.
- **Links are built from your Site URL.** Under **Authentication, URL Configuration**, the Site URL must be your live address (now `https://grown-nearby.vercel.app`). When you buy your domain, change it there and every email follows. There is nothing to edit in the templates.
- **The links open your site's own confirmation pages**, so they work even if the person opens the email on a different phone or browser from the one they signed up on.
- **Inviting a team member does not make them an admin.** The invitation lets them choose a password and sign in. To give them admin access, add their email to the `admins` table, the same way you added yours.
- **Sender address.** Emails still come from Supabase's own sender until you set up your own SMTP service with your domain (Authentication, then SMTP settings). Do this before launch so they look professional and reach inboxes reliably.
- **Magic link and security code** aren't used by the site yet. They're included so every email Supabase can send is branded.

## Test before you rely on them

1. Sign up as a **buyer** with a real email address: check the welcome version arrives and the button works.
2. Sign up as a **seller**: check the "open your shop" version, and that the button lands you on shop set-up.
3. Use **Forgot password**, and open the link on your phone: it should let you choose a new password.
4. Change your password: check the "password changed" notice arrives.
5. Look at each email on your phone, and in dark mode if your phone has it.

## If something looks wrong

- A broken-looking email usually means part of the file was missed when pasting. Paste the whole file again.
- "Token has expired or is invalid" after clicking a link usually means the link was already used or opened by an email security scanner. Request a new one.
