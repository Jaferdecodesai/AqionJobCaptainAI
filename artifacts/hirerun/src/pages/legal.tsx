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

const UPDATED = "20 December 2026";
const REPO = "https://github.com/Jaferdecodesai/jobcaptain-mcp";

export function PrivacyPage() {
  usePageMeta("Privacy · JobCaptain AI", "How the free JobCaptain Skill, local MCP server, and this public website handle information. Local-first. No telemetry from JobCaptain itself.");
  return (
    <LegalFrame title="Privacy notice" updated={UPDATED} other={{ href: "/terms", label: "Terms of service" }} intro="JobCaptain AI is a free, MIT-licensed agentic Skill and an optional local MCP server for preparing job applications. This notice explains what this public website does with information, what happens when you run the Skill in an AI chat, and what the local MCP keeps on your machine.">
      <S h="This public website">
        <p>The public pages on this site describe JobCaptain and link to GitHub. They do not ask you to create an account, upload a CV, or enter payment details. JobCaptain does not run analytics or advertising trackers on these pages.</p>
        <p>When you open a GitHub download or repository link, GitHub receives that request under GitHub’s own terms. Hosting for this static site may keep ordinary server logs such as IP address, time, and requested URL, as any web host does.</p>
      </S>
      <S h="The free Skill">
        <ul>
          <li>You paste or upload JOBCAPTAIN-PROMPT.md, or load the skill folder, into an AI chat or coding tool you already use.</li>
          <li>You then paste your master CV and a job description or hiring post into that same chat.</li>
          <li>JobCaptain does not receive that CV or job text. The AI provider you chose processes it under that provider’s privacy terms.</li>
          <li>The Skill is instructed not to add telemetry and to keep the CV and tracker with you.</li>
        </ul>
      </S>
      <S h="The optional local MCP server">
        <ul>
          <li>If you run jobcaptain-mcp, profiles, CVs, jobs, drafts, approvals, and the tracker stay on your machine, by default under ~/.jobcaptain/.</li>
          <li>The server can poll public Greenhouse, Lever, Ashby, and SmartRecruiters job-board APIs for boards you list. Those requests go to those public APIs.</li>
          <li>The server does not phone home. It does not send email, submit forms, or fetch LinkedIn pages.</li>
          <li>You can delete the local files at any time. Nothing in that folder is stored by this website.</li>
        </ul>
      </S>
      <S h="What JobCaptain does not collect">
        <ul>
          <li>No JobCaptain account is required to use the Skill or the local MCP.</li>
          <li>No subscription, card, or billing profile is collected, because there is no paid plan.</li>
          <li>No usage telemetry is sent by the Skill or the local MCP server.</li>
        </ul>
      </S>
      <S h="Optional signed-in web app">
        <p>This repository also contains signed-in web app routes. Customer sign-in on the public deployment stays closed unless a Clerk publishable key is configured. If that hosted app is enabled later, account, CV, and mailbox data would be handled by that app’s own services. The free Skill and local MCP described on this site do not depend on that app.</p>
      </S>
      <S h="Your choices">
        <ul>
          <li>Use the Skill in whichever AI chat you trust with your CV.</li>
          <li>Skip the MCP server if you do not want local files or board polling.</li>
          <li>Delete ~/.jobcaptain/ if you created it and no longer want the local state.</li>
          <li>Read the source and license at the GitHub repository linked below.</li>
        </ul>
      </S>
      <S h="Security and limits">
        <p>No tool can promise perfect security. Do not paste information into an AI chat that you are not comfortable having that chat provider process. Review every draft before you send it.</p>
      </S>
      <S h="Changes">
        <p>If we change how this public site or the documented Skill and MCP handle information in a meaningful way, we will update this page and the date above.</p>
      </S>
      <S h="Source">
        <p>The Skill and MCP source is published at <a href={REPO} className="underline hover:text-text" target="_blank" rel="noreferrer">{REPO}</a>.</p>
      </S>
    </LegalFrame>
  );
}

export function TermsPage() {
  usePageMeta("Terms · JobCaptain AI", "Terms for the free MIT-licensed JobCaptain Skill and optional local MCP server. Drafts only. No subscription.");
  return (
    <LegalFrame title="Terms of service" updated={UPDATED} other={{ href: "/privacy", label: "Privacy notice" }} intro="These terms cover the public JobCaptain AI website and your use of the free JobCaptain Skill and optional local MCP server. By using them you agree to these terms. If you do not agree, do not use them.">
      <S h="What JobCaptain is">
        <p>JobCaptain prepares a job application and stops before anything is sent. The default path is a free Skill or a single prompt file that runs in an AI chat you already use. The optional local MCP server adds board polling, programmatic claim checks, hash-bound approvals, and local document files. Both modes are drafts-only.</p>
      </S>
      <S h="License and price">
        <p>The Skill and MCP server are published under the MIT license in the GitHub repository. They are free to use. This site does not sell a subscription, a portal plan, or a daily application quota.</p>
      </S>
      <S h="No guarantee of outcomes">
        <p>We do not guarantee interviews, offers, or any hiring result. Fit scores, tailored CVs, email drafts, and suggested answers are estimates and drafts, not professional career, legal, or immigration advice. Job text you paste, and listings returned by public ATS APIs, may be inaccurate or closed.</p>
      </S>
      <S h="AI output">
        <p>The Skill instructs the model not to invent experience. AI output can still be wrong. You are responsible for checking anything before you send, submit, or publish it, and for making sure it truthfully reflects your experience.</p>
      </S>
      <S h="Your responsibilities">
        <ul>
          <li>Provide accurate information and only use content you have the right to use.</li>
          <li>Answer Yes/No, legal, visa, sponsorship, salary, and unknown questions yourself.</li>
          <li>Send email, submit forms, and message people yourself. JobCaptain does not do those steps for you.</li>
          <li>Follow the terms of the AI chat, job boards, and employers you use. Do not use JobCaptain to misrepresent yourself or spam employers.</li>
          <li>If you run the MCP server, you are responsible for the machine and files it uses.</li>
        </ul>
      </S>
      <S h="LinkedIn and sending">
        <p>JobCaptain does not automate LinkedIn, fetch LinkedIn URLs, send email, or submit application forms. LinkedIn output is paste-ready text for you to send. Email output is a draft for you to copy or, in MCP mode, a local file.</p>
      </S>
      <S h="Third-party services">
        <p>The Skill runs inside third-party AI tools. The MCP server may call public ATS APIs. Those services have their own terms. GitHub hosts the source and release downloads.</p>
      </S>
      <S h="Optional signed-in web app">
        <p>Signed-in routes in this codebase are separate from the free Skill and MCP. They are not required to use JobCaptain as described on this site. Customer sign-in on the public deployment stays closed unless it is configured.</p>
      </S>
      <S h="Liability">
        <p>The Skill, MCP server, and this website are provided as is, under the MIT license where that license applies. To the extent the law allows, we are not liable for indirect losses or for decisions made by employers, AI providers, or third-party platforms.</p>
      </S>
      <S h="Changes">
        <p>We may update these terms. The date above shows the latest version. Continued use after a change means you accept it.</p>
      </S>
      <S h="Source">
        <p>Source, releases, and the MIT license: <a href={REPO} className="underline hover:text-text" target="_blank" rel="noreferrer">{REPO}</a>.</p>
      </S>
    </LegalFrame>
  );
}
