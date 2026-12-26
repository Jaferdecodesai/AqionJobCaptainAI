import type { AnswerBankFile } from './types.js';

export type QuestionType =
  | 'yes_no'
  | 'legal'
  | 'visa'
  | 'sponsorship'
  | 'salary'
  | 'unknown'
  | 'text';

export interface PortalQuestion {
  id?: string;
  question: string;
  type?: string;
  options?: string[];
}

export interface PreparedAnswer {
  id?: string;
  question: string;
  type: QuestionType;
  answer: string | null;
  source?: string;
  truncated?: boolean;
}

export interface NeedsUser {
  id?: string;
  question: string;
  type: QuestionType;
  reason: string;
  suggestion?: string;
}

const ALWAYS = new Set<QuestionType>(['yes_no', 'legal', 'visa', 'sponsorship', 'salary', 'unknown']);

export function prepareAnswers(questions: PortalQuestion[], bank: AnswerBankFile): {
  answers: PreparedAnswer[];
  needs_user: NeedsUser[];
  open_questions: NeedsUser[];
} {
  const maxChars = bank.rules?.text_answer_max_chars ?? 300;
  const answers: PreparedAnswer[] = [];
  const needs: NeedsUser[] = [];
  for (const question of questions) {
    const type = classify(question);
    const match = findBankMatch(question.question, bank);
    const suggestion = match?.answer ? String(match.answer) : undefined;
    if (ALWAYS.has(type) || match?.always_ask) {
      needs.push({
        id: question.id,
        question: question.question,
        type: ALWAYS.has(type) ? type : 'unknown',
        reason: ALWAYS.has(type) ? type : 'always_ask',
        suggestion,
      });
      continue;
    }
    if (!match || match.answer === null || match.answer === undefined || String(match.answer).trim() === '') {
      needs.push({
        id: question.id,
        question: question.question,
        type: 'unknown',
        reason: 'unknown',
        suggestion,
      });
      continue;
    }
    let answer = String(match.answer).trim();
    if (question.options && question.options.length > 0) {
      const picked = question.options.find((option) => option.toLowerCase() === answer.toLowerCase());
      if (!picked) {
        needs.push({
          id: question.id,
          question: question.question,
          type: 'unknown',
          reason: 'option_mismatch',
          suggestion: answer,
        });
        continue;
      }
      answer = picked;
    }
    let truncated = false;
    if (answer.length > maxChars) {
      answer = answer.slice(0, maxChars).trimEnd();
      truncated = true;
    }
    answers.push({
      id: question.id,
      question: question.question,
      type: 'text',
      answer,
      source: match.source ?? match.id,
      truncated,
    });
  }
  return { answers, needs_user: needs, open_questions: needs };
}

export function classify(question: PortalQuestion): QuestionType {
  const explicit = (question.type ?? '').toLowerCase().replace(/[\s-]+/g, '_');
  if (explicit === 'yes_no' || explicit === 'yesno' || explicit === 'boolean') return 'yes_no';
  if (explicit === 'legal' || explicit === 'background_check') return 'legal';
  if (explicit === 'visa' || explicit === 'sponsorship' || explicit === 'work_authorization') {
    return explicit === 'sponsorship' ? 'sponsorship' : 'visa';
  }
  if (explicit === 'salary' || explicit === 'compensation') return 'salary';
  if (explicit === 'unknown') return 'unknown';
  const text = question.question.trim();
  const options = (question.options ?? []).map((option) => option.toLowerCase());
  if (options.length > 0 && options.every((option) => option === 'yes' || option === 'no')) return 'yes_no';
  if (/visa|sponsor|work authori[sz]ation|authori[sz]ed to work|right to work/i.test(text)) {
    return /sponsor/i.test(text) ? 'sponsorship' : 'visa';
  }
  if (/salary|compensation|expected pay|\bctc\b|remuneration/i.test(text)) return 'salary';
  if (/criminal|felony|background check|gender|ethnicity|disability|veteran status|religion|marital/i.test(text)) {
    return 'legal';
  }
  if (/^(are you|do you|have you|will you|did you|can you|is there)\b/i.test(text)) return 'yes_no';
  return 'text';
}

function findBankMatch(question: string, bank: AnswerBankFile) {
  const hay = question.toLowerCase();
  return (bank.answers ?? []).find((entry) =>
    (entry.question_patterns ?? []).some((pattern) => hay.includes(pattern.toLowerCase())),
  );
}
