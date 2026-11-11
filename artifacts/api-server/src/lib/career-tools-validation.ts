import type { CoachQuestion, PortfolioContent } from "@workspace/api-zod";

/** User links are rendered on a public page. Never permit javascript:, data: or embedded credentials. */
export function validatePortfolioContent(content: PortfolioContent): string | null {
  if (!content.fullName.trim() || !content.headline.trim()) return "Enter your name and professional headline.";
  if (content.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(content.email)) return "Enter a valid public contact email or leave it empty.";
  const links = [content.website, content.linkedin, content.github, content.avatarUrl, ...content.projects.map((p) => p.url)];
  for (const link of links) {
    if (!link) continue;
    try {
      const u = new URL(link);
      if (u.protocol !== "https:" || u.username || u.password) return "Portfolio links must use HTTPS and contain no credentials.";
    } catch {
      return "Enter complete HTTPS links or leave them empty.";
    }
  }
  return null;
}

export function validateQuestionPack(questions: CoachQuestion[]): void {
  if (questions.length !== 50) throw new Error("The preparation pack must contain exactly 50 questions.");
  const unique = new Set(questions.map((q) => q.question.trim().toLowerCase().replace(/[^\p{L}\p{N}]/gu, "")));
  if (unique.size !== 50) throw new Error("The preparation pack contained repeated questions.");
  if (questions.some((q, i) => q.id !== i + 1)) throw new Error("Question numbering was invalid.");
  const categories = new Set(questions.map((q) => q.category));
  if (categories.size !== 6) throw new Error("The preparation pack did not cover all six interview areas.");
}
