import { Link } from "wouter";
import { ArrowLeft } from "lucide-react";
import { Wordmark } from "@/components/hr";

export default function NotFound() {
  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-6 px-6 text-center">
      <Wordmark />
      <div className="serif text-[64px] leading-none text-sand md:text-[88px]">Not on the map.</div>
      <p className="max-w-sm text-[13.5px] text-dim">This page does not exist. The free JobCaptain Skill and local MCP live on the home page.</p>
      <Link href="/" className="hr-btn" data-testid="link-back-home"><ArrowLeft size={14} /> Back home</Link>
    </div>
  );
}
