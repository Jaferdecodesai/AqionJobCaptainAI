import { pgTable, serial, integer, text, timestamp, jsonb, uniqueIndex } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import type { CoachQuestion, InterviewSource, PortfolioContent } from "@workspace/api-zod";
import { usersTable } from "./hirerun";

export const interviewSessionsTable = pgTable("interview_sessions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  role: text("role").notNull(),
  jobDescription: text("job_description").notNull(),
  company: text("company").notNull().default(""),
  location: text("location").notNull().default(""),
  language: text("language").notNull().default("English"),
  summary: text("summary").notNull(),
  researchNote: text("research_note").notNull(),
  researchedAt: timestamp("researched_at", { withTimezone: true }).notNull(),
  sources: jsonb("sources").$type<InterviewSource[]>().notNull(),
  questions: jsonb("questions").$type<CoachQuestion[]>().notNull(),
  practicedQuestionIds: integer("practiced_question_ids").array().notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const portfoliosTable = pgTable("portfolios", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().unique().references(() => usersTable.id, { onDelete: "cascade" }),
  content: jsonb("content").$type<PortfolioContent>().notNull(),
  slug: text("slug"),
  // A separate snapshot prevents private edits leaking onto an already public page.
  publishedContent: jsonb("published_content").$type<PortfolioContent>(),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex("portfolios_slug_unique").on(t.slug)]);

export const insertInterviewSessionSchema = createInsertSchema(interviewSessionsTable).omit({ id: true, createdAt: true });
export const insertPortfolioSchema = createInsertSchema(portfoliosTable).omit({ id: true, updatedAt: true });
export type InterviewSessionRow = typeof interviewSessionsTable.$inferSelect;
export type PortfolioRow = typeof portfoliosTable.$inferSelect;
