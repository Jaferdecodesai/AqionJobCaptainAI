import type { ReactNode } from "react";
import { Link } from "wouter";
import { ArrowLeft } from "lucide-react";
import { Wordmark } from "@/components/hr";
import { usePageMeta } from "@/lib/portfolio";

function LegalFrame({ title, updated, intro, children, other }: { title: string; updated: string; intro: string; children: ReactNode; other: { href: string; label: string } }) {
  return (
    <div className="min-h-[100dvh] px-4 pb-16 pt-5 md:px-8 md:pt-8">
      <div className="mx-auto mb-8 flex max-w-[780px] items-center justify-between">
        <Link href="/" data-testid="link-legal-home"><Wordmark size={24} /></Link>
        <Link href={other.href} className="text-[13px] text-dim hover:text-text" data-testid="link-legal-other">{other.label}</Link>
      </div>
      <article className="hr-card mx-auto max-w-[780px] px-5 py-8 md:px-12 md:py-12">
        <Link href="/" className="mb-6 inline-flex items-center gap-1 text-[13px] text-dim hover:text-text" data-testid="link-legal-back"><ArrowLeft size={14} /> JobCaptain AI</Link>
        <h1 className="text-[32px] leading-tight md:text-[42px]">{title}</h1>
        <p className="mono mt-2 text-[11.5px] text-dim">Last updated {updated}</p>
        <p className="mt-6 text-[15px] leading-7 text-[#36363B]">{intro}</p>
        <div className="legal mt-8 grid gap-8">{children}</div>
      </article>
    </div>
  );
}

function S({ h, children }: { h: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 text-[19px] font-medium text-text">{h}</h2>
      <div className="grid gap-3 text-[14.5px] leading-7 text-[#36363B] [&_li]:ml-5 [&_li]:list-disc [&_ul]:grid [&_ul]:gap-1.5">{children}</div>
    </section>
  );
}

const UPDATED = "13 December 2026";

export function PrivacyPage() {
  usePageMeta("Privacy · JobCaptain AI", "What JobCaptain AI collects, why, who processes it, what becomes public, and how to delete it.");
  return (
    <LegalFrame title="Privacy notice" updated={UPDATED} other={{ href: "/terms", label: "Terms of service" }} intro="JobCaptain AI helps UAE job seekers find roles, prepare applications and practice interviews. It works from the information you give it. This notice explains what that information is, what we do with it, and the choices you keep.">
      <S h="What we collect">
        <ul>
          <li>Account details from sign-in: your name, email address and an account identifier, handled by our authentication provider (Clerk).</li>
          <li>Your job-search profile: target roles and locations, work modes, seniority, salary floor, visa status, notice period, exclusions and alert preferences.</li>
          <li>CVs you upload, the text extracted from them, and the summaries, reviews and tailored versions generated from them.</li>
          <li>Answers you save, questions you answer, applications you track and outreach posts you paste in.</li>
          <li>Interview Coach inputs: the role, job description, company, location and language you enter, the generated questions, and which ones you mark as practiced.</li>
          <li>Portfolio Vitae content you type in, including any contact links or photo URL you choose to add.</li>
          <li>If you connect Gmail or Outlook: the connected address, granted scopes, connection status, and a log of drafts JobCaptain created. Access tokens are stored encrypted.</li>
        </ul>
      </S>
      <S h="How we use it">
        <ul>
          <li>To scan employer job listings at your scheduled times and score each role against your real CV.</li>
          <li>To draft tailored CVs, cover notes, form answers, emails and interview preparation that you review before using.</li>
          <li>To generate Interview Coach packs. Your role and job description are sent to an AI model, and a web search is run on current interview practice for that role. Sources found are listed with the pack.</li>
          <li>To polish your portfolio summary from the facts you entered when you ask it to.</li>
        </ul>
        <p>We instruct our AI features not to invent experience, qualifications or results. AI output can still be wrong, so read everything before you use it.</p>
      </S>
      <S h="Who processes it">
        <p>We use service providers to run JobCaptain: hosting and database infrastructure, Clerk for sign-in, AI model providers to generate text, a web search provider for interview research, and Google or Microsoft only when you connect a mailbox. They process data to provide those functions to us. We do not sell your personal data.</p>
      </S>
      <S h="What becomes public">
        <p>Nothing is public by default. A Portfolio Vitae page becomes public only when you tick the consent box and publish. The public page shows the snapshot you published, not later private edits. Your email appears only if you added it to the portfolio. Anyone with the link can view, print or save the contact details on that page. You can unpublish or delete it at any time, after which the link shows as unavailable; copies others already saved are outside our control.</p>
      </S>
      <S h="Email and applications">
        <p>When you connect Gmail or Outlook, AqionJobCaptainAI saves drafts in your mailbox for you to review and send yourself. Saving a draft does not send it, and the product does not submit applications on job portals for you. You can disconnect a mailbox from Connections, and you can also revoke access from your Google or Microsoft account settings.</p>
        <p>Manual Send now delivers a message you approve, through Resend, with your tailored CV attached. Unattended auto-send is a separate switch, off by default. When the operator turns it on, the scheduled scan can email a recruiter for an application that clears your match threshold, still through Resend, and only when the posting has a valid address. A daily cap, duplicate checks and a send log apply. Preparing an application is not permission to send it unless that switch is on.</p>
      </S>
      <S h="Your choices">
        <ul>
          <li>Edit your profile, CVs and saved answers at any time.</li>
          <li>Pause the agent to stop scheduled scans.</li>
          <li>Delete individual interview packs, your portfolio, or your whole account from the app. Deleting your account removes your JobCaptain data from our active systems.</li>
        </ul>
      </S>
      <S h="Security and limits">
        <p>Data is sent over HTTPS and mailbox tokens are encrypted at rest. No online service can promise perfect security. Do not put information in your CV, portfolio or job descriptions that you are not comfortable having processed by the providers above.</p>
      </S>
      <S h="Changes">
        <p>If we change how we handle your data in a meaningful way, we will update this page and the date above.</p>
      </S>
    </LegalFrame>
  );
}

export function TermsPage() {
  usePageMeta("Terms · JobCaptain AI", "The terms for using JobCaptain AI, including plans, AI limitations, your responsibilities and public portfolios.");
  return (
    <LegalFrame title="Terms of service" updated={UPDATED} other={{ href: "/privacy", label: "Privacy notice" }} intro="These terms cover your use of JobCaptain AI. By creating an account you agree to them. If you do not agree, do not use the service.">
      <S h="What JobCaptain does">
        <p>AqionJobCaptainAI finds job listings, scores them against your CV, prepares application material, saves email drafts in a mailbox you connect, generates interview practice packs and lets you publish a portfolio page. By default you review and send applications yourself. Unattended email to a recruiter runs only when that option is explicitly enabled, and it does not submit forms on job portals.</p>
      </S>
      <S h="No guarantee of outcomes">
        <p>We do not guarantee interviews, offers or any hiring result. Match scores, research summaries, interview questions and answer guides are estimates and suggestions, not professional career, legal or immigration advice. Job listings come from third parties and may be inaccurate or closed.</p>
      </S>
      <S h="AI output">
        <p>Generated text can contain mistakes. You are responsible for checking anything before you send, submit or publish it, and for making sure it truthfully reflects your experience.</p>
      </S>
      <S h="Your responsibilities">
        <ul>
          <li>Provide accurate information and only upload content you have the right to use.</li>
          <li>Publish a portfolio only with content that is true and that you are entitled to make public.</li>
          <li>Do not use JobCaptain to misrepresent yourself, spam employers, or break the terms of job portals or email providers.</li>
          <li>Keep your sign-in secure.</li>
        </ul>
      </S>
      <S h="Plans">
        <p>Plans are shown in the app in AED per month (currently AED 50 for one portal, AED 100 for all portals). Features labeled as coming soon are not part of the current service.</p>
      </S>
      <S h="Public portfolios">
        <p>You choose whether to publish. You can unpublish or delete at any time. We may remove a public page that is unlawful, misleading or infringes someone else's rights.</p>
      </S>
      <S h="Suspension and ending">
        <p>You can delete your account at any time from the app. We may suspend accounts that misuse the service.</p>
      </S>
      <S h="Liability">
        <p>The service is provided as is. To the extent the law allows, we are not liable for indirect losses or for decisions made by employers or third-party platforms.</p>
      </S>
      <S h="Changes">
        <p>We may update these terms. The date above shows the latest version. Continued use after a change means you accept it.</p>
      </S>
    </LegalFrame>
  );
}
