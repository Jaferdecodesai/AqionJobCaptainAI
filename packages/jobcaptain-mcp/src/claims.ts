import type { Claim, ClaimCheck, UnsupportedClaim } from './types.js';

const STOPWORDS = new Set(
  `a an the and or of to in for on with by at from as is was were be been being that this it its their our my we they you your i not but if then than into over under across per via using used use within without including include while during after before about such also can may will just more most other only own same so too very role team work working have has had do does did`.split(
    ' ',
  ),
);

const START_VERBS = new Set(
  `reduced built led designed shipped owned mentored improved delivered created launched migrated implemented developed managed wrote automated cut brought helped supported partnered collaborated introduced established scaled maintained operated deployed refactored optimized decreased increased saved grew hired trained coached presented drafted prepared applied received awarded joined moved ran drove set made took gave kept found added based worked serving acting`.split(
    ' ',
  ),
);

const GENERIC_TOKENS = new Set(
  `api aws gcp sql pdf docx html css json rest http sdk cli mcp ui ux qa ci cd ml ai nlp hr it us uk uae gcc eu emea mena ksa ok cv jd pm am sre kpi sla p95 p99 node js ts senior junior staff principal lead head director engineer developer manager analyst consultant intern associate`.split(
    ' ',
  ),
);

export function checkClaims(
  text: string,
  master: string,
  claims: Claim[],
  allowedTerms: string[] = [],
): ClaimCheck {
  const corpus = buildCorpus(`${master}\n${allowedTerms.join('\n')}`, claims);
  const corpusNumbers = extractNumbers(`${master}\n${claims.map((claim) => `${claim.text} ${(claim.numbers ?? []).join(' ')}`).join('\n')}`);
  const statements = splitStatements(text);
  const unsupported: UnsupportedClaim[] = [];
  const missingNumbers = new Set<string>();

  if (statements.length === 0) {
    return {
      ok: false,
      unsupported_claims: [{ text: text.trim() || '(empty)', reasons: ['empty'] }],
      numbers_not_in_master: [],
    };
  }

  for (const statement of statements) {
    const numbers = extractNumbers(statement);
    const missingHere: string[] = [];
    for (const number of numbers) {
      if (!corpusNumbers.has(number)) {
        missingHere.push(number);
        missingNumbers.add(number);
      }
    }
    if (isFraming(statement) && missingHere.length === 0) continue;
    const reasons: string[] = missingHere.map((number) => `number_not_in_master:${number}`);
    const tokens = significantTokens(statement);
    if (tokens.length > 0) {
      const hits = tokens.filter((token) => corpus.words.has(token)).length;
      if (hits / tokens.length < 0.5) reasons.push('low_overlap');
    }
    for (const entity of unknownEntities(statement, corpus.words)) {
      reasons.push(`unknown_entity:${entity}`);
    }
    if (reasons.length > 0) unsupported.push({ text: statement, reasons });
  }

  return {
    ok: unsupported.length === 0,
    unsupported_claims: unsupported,
    numbers_not_in_master: [...missingNumbers],
  };
}

export function evidenceLines(master: string, claims: Claim[]): string[] {
  const lines = master
    .split(/\n/)
    .map((line) => line.trim())
    .filter((line) => line.startsWith('- ') || line.startsWith('* '));
  const claimLines = claims.map((claim) => claim.source_line || claim.text);
  return [...lines, ...claimLines];
}

function buildCorpus(master: string, claims: Claim[]): { words: Set<string> } {
  const blob = [
    master,
    ...claims.flatMap((claim) => [
      claim.text,
      claim.source_line ?? '',
      claim.section ?? '',
      ...(claim.skills ?? []),
      ...(claim.numbers ?? []),
    ]),
  ].join('\n');
  return { words: new Set(significantTokens(blob)) };
}

function isFraming(statement: string): boolean {
  return /^(hello|hi|dear|i am writing|i would welcome|a few outcomes|happy to|i am looking)\b/i.test(statement);
}

function splitStatements(text: string): string[] {
  const statements: string[] = [];
  for (const rawLine of text.split(/\n+/)) {
    const line = rawLine.trim().replace(/^[-*]\s+/, '').replace(/^#{1,6}\s+/, '');
    if (line.length < 12) continue;
    const parts = line.split(/(?<=[.!?])\s+(?=[A-Z])/);
    for (const part of parts) {
      const trimmed = part.trim();
      if (trimmed.length >= 12) statements.push(trimmed);
    }
  }
  return statements;
}

function significantTokens(text: string): string[] {
  const matches = text.toLowerCase().match(/[a-z0-9][a-z0-9+.#-]{2,}/g) ?? [];
  return matches.filter((token) => !STOPWORDS.has(token));
}

function extractNumbers(text: string): Set<string> {
  const found = text.match(/\d+(?:\.\d+)?/g) ?? [];
  return new Set(found.map((value) => value.replace(/^0+(?=\d)/, '')));
}

function unknownEntities(statement: string, corpus: Set<string>): string[] {
  const unknown: string[] = [];
  const acronyms = statement.match(/\b[A-Z]{2,}\b/g) ?? [];
  for (const acronym of acronyms) {
    const key = acronym.toLowerCase();
    if (!corpus.has(key) && !GENERIC_TOKENS.has(key)) unknown.push(acronym);
  }
  const words: string[] = statement.match(/\b[A-Z][a-z][A-Za-z0-9.&'-]{1,}\b/g) ?? [];
  for (const word of words) {
    const key = word.toLowerCase();
    if (corpus.has(key) || GENERIC_TOKENS.has(key) || START_VERBS.has(key)) continue;
    unknown.push(word);
  }
  return [...new Set(unknown)];
}
