import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Delete your data | Contentual Studio" };

export default function DeleteYourDataPage() {
  return (
    <article>
      <h1>Delete your data</h1>
      <p><strong>Last updated:</strong> 30 November 2026</p>
      <p>You can ask us to delete your information from Contentual Studio at any time. This page explains how. It's part of our <Link href="/privacy">Privacy Policy</Link>.</p>
      <h2>Delete your account and all your information</h2>
      <ol>
        <li>Open Contentual Studio and go to Settings.</li>
        <li>If you have a paid plan, cancel it first, so you're not charged again. Then choose Delete account and confirm.</li>
      </ol>
      <p>We'll delete your account and your information within 30 days. We'll email you when it's done.</p>
      <p>Can't sign in? Email <a href="mailto:support@contentual.studio">support@contentual.studio</a> from the email address on your account, with the subject "Delete my data". We may ask you to confirm it's really you.</p>
      <h2>Disconnect a social account</h2>
      <p>If you've connected Instagram, TikTok or YouTube to Content Compass, you can disconnect it at any time:</p>
      <ol>
        <li>Open Contentual Studio and go to Settings.</li>
        <li>Find the connected account and choose Disconnect.</li>
      </ol>
      <p>We delete the information we got from that account within 30 days. You can also remove Contentual Studio in your Instagram or Facebook settings, under apps and websites. This stops us getting any new information from that account.</p>
      <h2>Remove Google sign-in access</h2>
      <p>You can remove our access to your Google account at any time in your Google Account settings, under third-party apps and services. This stops Google sharing your information with us.</p>
      <p>To delete the information we already have, delete your account as shown above.</p>
      <h2>What we have to keep</h2>
      <p>The law requires us to keep some records for a set time, such as billing and tax records. We keep only what we must, and delete it as soon as we're allowed to. If we have to keep anything, we'll tell you what and why. Backup copies are overwritten within a further 30 days.</p>
      <h2>Questions</h2>
      <p>Email us at <a href="mailto:support@contentual.studio">support@contentual.studio</a>.</p>
    </article>
  );
}
