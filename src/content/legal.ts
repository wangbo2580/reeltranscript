// Legal page content (from ship-compliance markdown).
// Developer-facing "Implementation Notes" sections removed.
// Backtick code spans removed to keep template literals valid.
// ReelTranscript is operated by an individual based in China.

export const PRIVACY_MD = `# Privacy Policy

**Effective Date:** June 20, 2026
**Last Updated:** September 13, 2026

This Privacy Policy describes how the individual operator of **ReelTranscript**, based in China ("we," "us," or "our"), collects, uses, and protects your information when you use **reeltranscript.com**.

## 1. Who We Are

ReelTranscript is an AI-powered video transcription tool operated by an individual based in China. Where applicable law requires additional operator or registration information to be displayed, we will provide it on the website.

Contact for privacy matters: **privacy@reeltranscript.com**

## 2. What We Collect

### 2.1 Information We Collect Automatically

**IP Address** — We use your IP address solely to enforce usage limits and prevent abuse. We store only a pseudonymous HMAC-based counter linked to a time window, not the raw IP address. We do not use this counter to build advertising profiles.

**Usage Analytics** — We collect anonymized, aggregated data about how visitors use our site. See Section 4 (Third-Party Services) for details.

### 2.2 Information You Provide

**Video URLs** — When you paste a video URL to request transcription, that URL is processed by our server to extract audio. It is not retained after the request unless you explicitly save the result to your Library, in which case the source URL is stored with the saved transcript.

**Temporary Audio Uploads** — When you upload an audio file, it is stored in a private Cloudflare R2 bucket under a random identifier for up to 30 minutes so the transcription provider can fetch it. The file is deleted after processing, and an automated cleanup removes abandoned uploads.

**Device History (Optional)** — The website stores up to 20 recent transcript results in your browser local storage for convenience. This device-only history is not uploaded to our database and can be cleared from the transcript interface or through browser settings.

**Batch Draft Recovery (Optional)** — The Batch workspace keeps its current input and completed rows in your browser local storage for up to 24 hours so an accidental refresh does not erase your work. You can remove the draft at any time with **Clear draft**. It is not uploaded to our database unless you explicitly choose **Save completed to Library**.

**Saved Library Content (Optional)** — Signed-in users may explicitly save a transcript, its source URL, language, timestamps, structure draft, and tags to their private Library. If you separately choose **Save bilingual draft**, we also store your edited source and translated segments for that language under the saved transcript. Saving either result is optional and is never performed automatically. You can delete an individual bilingual draft or its parent Library item.

**Google Account Details (Signed-in Users)** — If you sign in, Google shares your stable account identifier, email address, and display name with us. We use them to create your account and link paid access to it.

**Creem Checkout and Purchase Details** — Creem, our Merchant of Record, sends us checkout status and, after payment, customer, order, and subscription identifiers needed to resume checkout, activate access, and manage your plan. We retain the secure checkout link on your account while the checkout remains pending. Payment card and billing details remain with Creem and its payment partners.

**Product and Checkout Feedback (Optional)** — If you send feedback, we store the category, structured answer, optional note, requested feature or service, expected usage frequency, value signal, current page, product workflow, account identifier when signed in, and basic device context such as locale and viewport size. After an unfinished checkout, you may optionally choose one predefined reason that stopped you; we link that reason to the checkout record without collecting card details or a free-form payment explanation. We store a reply email and follow-up status only when you explicitly agree to be contacted about feedback. We do not attach source video URLs, transcript text, or payment details to feedback. A rotating pseudonymous request counter is used only to limit spam.

### 2.3 What We Do NOT Collect

- We do not retain source video or audio after processing; uploaded audio may be held temporarily as described above.
- We do not store transcription or edited translation results in our database unless a signed-in user explicitly chooses to save them to Library.
- We do not require account registration for the first free use. Google sign-in is required for Library storage and paid plans.
- We do not collect payment card details. Google may provide a display name when you sign in, and Creem handles checkout and billing information as Merchant of Record.

## 3. Why We Collect It (Legal Basis)

| Data | Purpose | Legal Basis (GDPR) |
|:--|:--|:--|
| IP address + usage count | Enforce free-tier daily limits; prevent abuse | Legitimate Interests |
| Video URL | Process your transcription request | Contract |
| Audio data (temporary) | Generate transcript via AI ASR | Contract |
| Google account details + Creem checkout/subscription data | Manage login, resume a requested checkout, paid access, receipts, tax records, and support | Contract / Legal Obligation |
| Saved Library content | Provide user-requested storage, search, and deletion | Contract |
| Product and optional checkout feedback | Investigate problems, improve checkout and product quality, prioritize requests, and reply when requested | Legitimate Interests / Consent |
| Analytics data | Improve service, understand usage patterns | Consent / Legitimate Interests |

## 4. Third-Party Services

We share data with the following service providers:

| Service | Purpose | Data Shared | Region |
|:--|:--|:--|:--|
| Alibaba Cloud — FunASR | AI speech-to-text transcription | Audio data (temporary, deleted after processing) | Singapore |
| TikWM / configured RapidAPI resolver | Resolve a public social-media URL to temporary media | Submitted public video URL | Global |
| Creem | Merchant of Record, payment processing, tax, invoices, refunds, and subscription management | Email and billing/order information | Global |
| Cloudflare | Hosting, CDN, DDoS protection, DNS, D1 data storage, and temporary R2 audio storage | IP addresses (standard transit), account/Library records, and temporary uploaded audio | Global |
| Slack (only when feedback notification is configured) | Notify the operator about submitted product feedback | Feedback category, optional note, product-discovery signals, reply email when follow-up is enabled, and page path | Global |
| Plausible Analytics | Privacy-friendly website analytics | No personal data; no cookies | EU |
| Google Analytics 4 | Website traffic analysis | Anonymized session data; IP anonymization enabled | Global |
| Microsoft Clarity | Session replay and heatmap analysis | Anonymized click/scroll behavior | Global |

We do not sell your personal data to any third party.

## 5. Data Storage and Retention

| Data | Storage | Retention |
|:--|:--|:--|
| IP-based usage counter | Cloudflare D1 | 90 days, then automatically deleted |
| User account + Pro subscription records | Cloudflare D1 | Account lifetime; billing records retained for subscription duration + 3 years |
| Pending checkout link and status | Cloudflare D1 | Until checkout completes, expires, or is no longer needed for recovery; related billing audit records may be retained as stated above |
| Uploaded audio | Private Cloudflare R2 temporary object | Deleted after processing; abandoned uploads expire after approximately 30 minutes, with a 1-day lifecycle backstop |
| Recent device history | Browser local storage | Up to 20 items, until cleared by you or browser storage is removed |
| Batch workspace draft | Browser local storage | Up to 24 hours, or until you choose Clear draft |
| Video URLs | Cloudflare D1 only when saved with a Library item | Until you delete the item or account |
| Transcription results, structure drafts, and saved bilingual edits | Cloudflare D1 only after an explicit Library save | Until you delete the draft, item, or account |
| Product and checkout feedback | Cloudflare D1 | Up to 18 months, or earlier when no longer needed or deletion is requested |

## 6. Your Rights

### 6.1 All Users

You may request **Access** (a copy of data we hold about you), **Deletion** (removal of your personal data), and **Correction** (correction of inaccurate data). You can download your account and saved Library data or delete all Library items from **Account → Your data**. For full account deletion or another privacy request, contact us at **privacy@reeltranscript.com**. We will respond within 30 days.

### 6.2 European Users (GDPR)

If you are in the European Economic Area (EEA), you have additional rights: right to restriction of processing, right to data portability, right to object to processing based on legitimate interests, and right to lodge a complaint with your local Data Protection Authority.

### 6.3 California Residents (CCPA)

California residents have the right to know what personal information we collect, to delete it, and to opt out of its "sale." **We do not sell your personal information.** For requests, contact: **privacy@reeltranscript.com**

## 7. Cookies and Tracking

We use a combination of cookieless and cookie-based analytics:

- **Plausible Analytics**: No cookies, no cross-site tracking. GDPR-compliant by design.
- **Google Analytics 4**: Uses cookies. IP anonymization is enabled. You can opt out via your browser settings or our Cookie Banner.
- **Microsoft Clarity**: Uses cookies for session recording and heatmaps. You can opt out via our Cookie Banner.

See our **Cookie Policy** for full details and opt-out instructions.

## 8. Children's Privacy

Our service is intended for users aged **13 and older**. We do not knowingly collect personal information from children under 13. If you believe we have inadvertently collected information from a child under 13, please contact us at **privacy@reeltranscript.com** and we will delete it promptly.

## 9. International Data Transfers

Your data may be processed outside your country or region, including through service providers operating in the United States and Singapore. We limit these transfers to what is needed to provide the service and apply the safeguards required by applicable law.

## 10. Security

We implement industry-standard security measures including HTTPS encryption, Cloudflare DDoS protection, and access controls on our databases. However, no method of transmission over the internet is 100% secure.

## 11. Changes to This Policy

We may update this Privacy Policy from time to time. We will post the updated policy on this page with a revised "Last Updated" date. Continued use of the service after changes constitutes acceptance.

## 12. Contact Us

For privacy-related questions, data access requests, or deletion requests:

**Email:** privacy@reeltranscript.com

The operator does not publish a residential address. Where applicable law requires formal service or registration details, they will be provided through the legally required disclosure channel.`;

export const TERMS_MD = `# Terms of Service

**Effective Date:** June 20, 2026
**Last Updated:** June 20, 2026

Please read these Terms of Service ("Terms") carefully before using ReelTranscript ("Service"), operated by an individual based in China ("we," "us," or "our") at **reeltranscript.com**.

By using the Service, you agree to these Terms. If you do not agree, do not use the Service.

## 1. Service Description

ReelTranscript is an AI-powered transcription tool that converts publicly accessible TikTok, Instagram, and Facebook videos into text. The Service is provided "as is" via our website at reeltranscript.com.

Transcriptions are generated by artificial intelligence and are not guaranteed to be accurate, complete, or error-free.

## 2. Eligibility

You must be at least **13 years old** to use the Service. By using the Service, you represent that you meet this requirement.

## 3. Acceptable Use

### 3.1 You May

- Use the Service to transcribe publicly accessible social media videos.
- Use transcriptions for personal, educational, research, accessibility, or commentary purposes.
- Use Pro plan transcriptions for commercial content creation (subject to the rights you hold in the source video).

### 3.2 You May NOT

- Submit URLs to private, paywalled, or restricted videos you do not have permission to access.
- Use the Service to transcribe content in violation of applicable laws or the rights of third parties.
- Circumvent or attempt to circumvent usage limits (e.g., rotating IPs to bypass the free tier).
- Resell, sublicense, or commercially redistribute the Service itself.
- Use automated scripts or bots outside the batch tools or APIs explicitly provided by the Service.
- Use transcription outputs to create content that is defamatory, harassing, or otherwise illegal.

## 4. Your Content and Responsibility

**You are solely responsible** for the video URLs you submit and for ensuring that:

1. You have the legal right to access and transcribe the content.
2. Your use of the transcript does not infringe on the intellectual property rights of the video creator or platform.
3. The content you transcribe does not violate applicable laws in your jurisdiction.

We are not responsible for the content of videos you submit or transcripts you generate. We do not review or endorse transcription results. We store them only when a signed-in user explicitly saves them to a private Library.

## 5. Intellectual Property

### 5.1 Our Service

The ReelTranscript software, website design, and brand are owned by the operator and protected by applicable intellectual property laws. You may not copy, reverse-engineer, or create derivative works of the Service itself.

### 5.2 Transcription Outputs

Transcriptions are AI-generated from content you provide. We do not claim ownership of transcription outputs. However, transcription outputs may constitute derivative works of copyrighted source videos, AI-generated text may not be eligible for copyright protection in all jurisdictions, and **you are responsible for any copyright implications of how you use transcription outputs.** We recommend consulting an attorney for commercial uses involving third-party content.

### 5.3 Third-Party Trademarks

TikTok, Instagram, Facebook, and other platform names are trademarks of their respective owners. ReelTranscript is not affiliated with, endorsed by, or sponsored by TikTok, Instagram, Meta, or ByteDance.

## 6. Free Tier Usage

The free tier provides **3 transcriptions per day** per IP address, with a maximum video length of **5 minutes**. General transcript exports include TXT. The dedicated TikTok Subtitle Downloader also provides a single-video SRT or VTT download when timed captions are available. Other export routes may require a minute pack or Pro. We reserve the right to adjust free-tier limits at any time by updating these Terms.

## 7. Paid Plans and Minute Credits

Paid subscriptions and one-time minute packs are sold and billed by **Creem as Merchant of Record**. Creem handles checkout, payment processing, invoices, and applicable indirect taxes. We receive only the identifiers and status information needed to provide your paid access.

### 7.1 Plans

We offer monthly and annual subscription plans as described on our Pricing page. Plan features and limits are as specified on the Pricing page at the time of purchase.

We also offer a non-renewing 200-minute pack. It is billed per started transcription minute, expires 12 months after purchase, and applies to single-video transcription only. A credit-funded transcript includes one translation and SRT/VTT export. It does not include Batch 10 or a recurring Pro allowance.

### 7.2 Automatic Renewal

**Monthly and Annual plans renew automatically** unless you cancel before the next billing date. You will be charged the then-current subscription price at each renewal. Monthly renews every 30 days; Annual renews every 12 months.

You can cancel at any time from your account settings or by contacting **contact@reeltranscript.com**. Cancellation takes effect at the end of your current billing period; you retain access until then.

### 7.3 Price Changes

We may change subscription prices with at least 30 days' notice. Continued use after the effective date constitutes acceptance of the new price.

## 8. Refunds

Please see our separate **Refund Policy** at reeltranscript.com/refund for full details. In summary: first-time monthly or annual subscribers may request a full refund within **7 days** of purchase if the service has not been substantially used; an unused minute pack may be eligible within the same window; subscription renewals and used minute credits are generally not refundable except where required by law.

## 9. Disclaimers

**THE SERVICE IS PROVIDED "AS IS" AND "AS AVAILABLE" WITHOUT WARRANTIES OF ANY KIND, EXPRESS OR IMPLIED.**

We do not warrant that transcriptions will be accurate, complete, or error-free; that the Service will be uninterrupted or error-free; that the Service is compatible with all devices or video formats; or that transcription outputs are original or non-infringing.

## 10. Limitation of Liability

TO THE MAXIMUM EXTENT PERMITTED BY LAW, THE OPERATOR SHALL NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES ARISING FROM YOUR USE OF THE SERVICE, INCLUDING BUT NOT LIMITED TO LOSS OF DATA, LOSS OF REVENUE, OR LOSS OF BUSINESS OPPORTUNITY.

OUR TOTAL LIABILITY TO YOU FOR ANY CLAIM SHALL NOT EXCEED THE AMOUNT YOU PAID TO US IN THE 12 MONTHS PRECEDING THE CLAIM, OR $50, WHICHEVER IS GREATER.

## 11. Indemnification

You agree to indemnify and hold harmless the operator and service providers from claims, damages, or expenses arising from your unlawful use of the Service, your violation of these Terms, your infringement of third-party rights, or content you submit to the Service, to the extent permitted by applicable law.

## 12. Termination

We reserve the right to suspend or terminate your access to the Service at any time for violation of these Terms, abuse of the Service, or for any other reason at our sole discretion. We will provide reasonable notice where practical. Upon termination of a paid subscription, your access continues until the end of the current billing period (unless terminated for cause).

## 13. Governing Law

These Terms are governed by the laws of the People's Republic of China, without regard to conflict-of-law principles. Unless mandatory consumer-protection law requires otherwise, disputes shall be submitted to a court with jurisdiction at the operator's place of residence.

## 14. Changes to These Terms

We may update these Terms from time to time. Material changes will be communicated via email (for Pro subscribers) or a notice on our website. Continued use after the effective date constitutes acceptance.

## 15. Contact

Questions about these Terms? **Email:** contact@reeltranscript.com`;

export const REFUND_MD = `# Refund Policy

**Effective Date:** June 20, 2026
**Last Updated:** October 9, 2026

This policy applies to purchases made through **reeltranscript.com**. **Creem acts as Merchant of Record** and processes checkout, payment, applicable indirect taxes, invoices, refunds, and subscription billing.

## 1. Monthly and Annual Subscriptions

### Eligible for Refund

First-time subscribers (new accounts only) may request a full refund within **7 days** of their initial purchase, provided the refund request is submitted within 7 days of the purchase date and the subscriber has used fewer than **20 transcriptions** under the plan.

**To request a refund**, contact us at **contact@reeltranscript.com** with your Creem order ID and account email. We will review eligible requests within **5 business days** and submit approved refunds through Creem. The time for funds to appear depends on the original payment method and financial institution.

### Not Eligible for Refund

The following are not eligible for refunds:

- Subscription renewal charges (after the initial billing period).
- Purchases where more than 20 transcriptions have been used.
- Requests submitted more than 7 days after purchase.
- Requests made as part of a dispute or chargeback process already in progress.

## 2. One-time Minute Packs

An unused 200-minute pack may be eligible for a full refund if requested within **7 days** of purchase. Once any minute credit has been used, the pack is generally non-refundable, except where required by applicable consumer law or where the Service failed to provide the purchased functionality.

Approved refunds and payment disputes revoke all unused credits from that purchase. Minute packs do not renew and therefore do not need to be canceled. Credits expire 12 months after purchase.

## 3. Subscription Cancellation

You may cancel your subscription at any time from **Account → Manage subscription**, which opens Creem's secure Customer Portal, or by emailing **contact@reeltranscript.com**.

Upon cancellation, your subscription will remain active until the end of your current billing period, you will not be charged again after cancellation, and you will not receive a prorated refund for the unused portion of your current billing period.

## 4. Chargebacks

If you have an issue with a charge, please contact us at **contact@reeltranscript.com** before initiating a chargeback. We are happy to resolve issues directly and will respond within 2 business days. Initiating a chargeback without first contacting us may result in your account being suspended and eligibility for future service being revoked.

## 5. Taxes

Creem calculates and displays applicable sales tax, VAT, or GST at checkout as Merchant of Record before you confirm your purchase.

## 6. Contact

For refund requests or billing questions:

**Email:** contact@reeltranscript.com
**Response time:** Within 2 business days

Please include your Creem order ID, account email, and reason for the refund request.`;

export const COOKIE_MD = `# Cookie Policy

**Effective Date:** June 20, 2026
**Last Updated:** June 20, 2026

This Cookie Policy explains how **reeltranscript.com** uses cookies and similar tracking technologies.

## 1. What Are Cookies?

Cookies are small text files stored on your device by your browser when you visit a website. They help websites remember your preferences and understand how you use the site.

## 2. Types of Cookies We Use

### 2.1 Strictly Necessary Cookies

These cookies are essential for the website to function. They cannot be disabled.

| Cookie | Provider | Purpose | Duration |
|:--|:--|:--|:--|
| __cf_bm | Cloudflare | Bot detection and security | 30 minutes |
| cf_clearance | Cloudflare | DDoS protection | 1 day |

No personal data is stored in these cookies.

### 2.2 Analytics Cookies (Require Consent)

These cookies help us understand how visitors use our site. **They are only set after you accept analytics cookies in our Cookie Banner.**

| Cookie | Provider | Purpose | Duration |
|:--|:--|:--|:--|
| _ga, _ga_* | Google Analytics 4 | Distinguish users, measure site traffic | 2 years |
| CLID, SM | Microsoft Clarity | Session recording, heatmaps | 1 year |

**Google Analytics**: We have enabled IP anonymization. GA4 data is processed by Google and retained for 26 months.

**Microsoft Clarity**: Records anonymized user interactions (clicks, scrolls) to help us improve UI.

### 2.3 No Advertising or Marketing Cookies

We do not use cookies for advertising, retargeting, or marketing purposes.

## 3. Plausible Analytics (No Cookies)

We also use **Plausible Analytics**, a privacy-friendly analytics tool that does not use cookies and does not collect personally identifiable information. Plausible counts page views and basic traffic metrics without tracking individuals across sites.

## 4. Your Choices

### 4.1 Cookie Banner

When you first visit our site, you will see a Cookie Banner asking for your consent to analytics cookies. You may **Accept all** (enables GA4 and Clarity) or **Reject / Essential only** (only strictly necessary cookies are set). You can change your preferences at any time by clicking the "Cookie Preferences" link in the footer.

### 4.2 Browser Settings

You can also control cookies through your browser settings. Note that disabling cookies may affect your experience on some websites.

- [Chrome cookie settings](https://support.google.com/chrome/answer/95647)
- [Firefox cookie settings](https://support.mozilla.org/en-US/kb/enable-and-disable-cookies-website-preferences)
- [Safari cookie settings](https://support.apple.com/guide/safari/manage-cookies-sfri11471/mac)
- [Edge cookie settings](https://support.microsoft.com/en-us/windows/microsoft-edge-browsing-data-and-privacy-bb8174ba-9d73-dcf2-9b4a-c582b4e640dd)

### 4.3 Google Analytics Opt-Out

You can opt out of Google Analytics tracking across all websites using the [Google Analytics Opt-out Browser Add-on](https://tools.google.com/dlpage/gaoptout).

### 4.4 Microsoft Clarity Opt-Out

You can opt out of Microsoft Clarity by adding your browser to Clarity's opt-out list at [https://clarity.microsoft.com/opt-out](https://clarity.microsoft.com/opt-out).

## 5. Contact

For questions about our use of cookies: **Email:** privacy@reeltranscript.com

## 6. Changes to This Policy

We may update this Cookie Policy to reflect changes in the cookies we use or applicable regulations. Check this page periodically for updates.`;

export const DISCLAIMER_MD = `# AI Transcription Disclaimer

**Last Updated:** June 20, 2026

## AI-Generated Content

Transcripts generated by ReelTranscript are produced by artificial intelligence (Alibaba Cloud FunASR speech recognition). While we strive for accuracy, **transcripts may contain errors**, including but not limited to:

- Misheard words or phrases (especially with accents, dialects, or background noise)
- Incorrect punctuation or sentence boundaries
- Errors in proper nouns, brand names, or technical terminology
- Missing or incorrect speaker identification

**ReelTranscript makes no warranty** that transcripts are accurate, complete, or suitable for any particular purpose. Always review and verify transcripts before relying on them for important purposes such as legal documentation, journalism, captioning, or academic research.

## Copyright and Content Responsibility

- Transcripts are generated from content you provide. You are responsible for ensuring you have the legal right to transcribe the videos you submit.
- AI-generated transcripts may constitute derivative works. The copyright status of AI-generated text is unsettled in many jurisdictions.
- We do not provide legal advice. Consult an attorney for specific copyright questions.

## Platform Affiliation

ReelTranscript is an independent tool and is **not affiliated with, endorsed by, or sponsored by** TikTok, Instagram, Meta, ByteDance, or any other social media platform.

TikTok is a trademark of ByteDance Ltd. Instagram and Facebook are trademarks of Meta Platforms, Inc. All other trademarks are the property of their respective owners.`;

export const DMCA_MD = `# Copyright & DMCA Policy

**Effective Date:** June 20, 2026
**Last Updated:** June 20, 2026

## About This Policy

ReelTranscript is a tool that transcribes publicly accessible social media videos upon user request. We do not host, store, or distribute source video or audio content. A transcript is retained only when a signed-in user explicitly saves it to a private Library.

Nevertheless, we respect intellectual property rights and provide a process for copyright owners to report concerns.

## 1. What We Do and Don't Store

- We do not store video files.
- We retain uploaded audio only temporarily for transcription and delete it after processing; abandoned uploads are automatically expired.
- We store transcript text and its source URL only after an explicit Save to Library action.
- Saved Library items are private to the account and can be deleted by the user.
- We also store IP-based rate-limiting counters and subscription records.

We can remove a saved Library item or block a source URL when a valid infringement report identifies material processed through the Service.

## 2. Copyright Infringement Reporting

If you believe that ReelTranscript is being used to infringe your copyright, or if you believe our service itself infringes your rights, please contact our designated copyright agent:

**Copyright Contact** — ReelTranscript operator, Email: **copyright@reeltranscript.com**

### Your Notice Must Include

Per the Digital Millennium Copyright Act (17 U.S.C. § 512), a valid DMCA notice must include:

1. Your physical or electronic signature.
2. Identification of the copyrighted work you claim has been infringed.
3. Identification of the material you claim is infringing and information reasonably sufficient to allow us to locate it.
4. Your contact information (address, telephone number, and email).
5. A statement that you have a good faith belief that the disputed use is not authorized by the copyright owner, its agent, or the law.
6. A statement, made under penalty of perjury, that the information in your notice is accurate and that you are the copyright owner or authorized to act on the copyright owner's behalf.

## 3. Our Response

Upon receipt of a valid copyright notice, we will acknowledge receipt within **5 business days**, review the claim and investigate, and if warranted, take appropriate action, which may include blocking specific URLs from being processed by our service.

## 4. Counter-Notification

If you believe material was wrongly removed or access was wrongly disabled, you may submit a counter-notification to **copyright@reeltranscript.com** including:

1. Your physical or electronic signature.
2. Identification of the material that was removed and its location before removal.
3. A statement under penalty of perjury that you have a good faith belief the material was removed or disabled as a result of mistake or misidentification.
4. Your name, address, and telephone number.
5. An explanation of why you believe the material was removed or restricted by mistake, together with any supporting information.

## 5. Repeat Infringers

In accordance with the DMCA, we maintain a policy to terminate, in appropriate circumstances, the accounts or access of repeat infringers.

## 6. Terms of Service Relationship

Our Terms of Service require users to ensure they have the legal right to transcribe content they submit. Users who violate this requirement are solely responsible for resulting legal claims.

## Contact

**Email:** copyright@reeltranscript.com

For general legal questions: contact@reeltranscript.com`;
