import { describe, expect, it } from 'vitest';
import { prepareAnswers } from '../src/answers.js';
import { checkClaims } from '../src/claims.js';
import { loadAnswerBank, loadClaims, loadMaster } from '../src/home.js';
import { useTempHome } from './helpers.js';

const invented = 'Received a NASA Exceptional Achievement Medal and led 50 spacecraft engineers at SpaceY.';
const supported = 'Reduced API p95 latency from 800ms to 240ms for the billing service at Northwind Analytics.';

describe('claim checks', () => {
  it('blocks an invented claim and accepts evidence from the master CV', () => {
    const home = useTempHome();
    const master = loadMaster(home);
    const claims = loadClaims(home).claims;
    const blocked = checkClaims(invented, master, claims);
    expect(blocked.ok).toBe(false);
    expect(blocked.unsupported_claims.length).toBeGreaterThan(0);
    expect(blocked.numbers_not_in_master).toContain('50');
    const allowed = checkClaims(supported, master, claims);
    expect(allowed.ok).toBe(true);
    expect(allowed.unsupported_claims).toEqual([]);
  });
});

describe('portal answers', () => {
  it('routes yes/no, legal, visa, salary, and unknown questions to needs_user', () => {
    const home = useTempHome();
    const bank = loadAnswerBank(home);
    const result = prepareAnswers(
      [
        { id: 'relocate', question: 'Are you willing to relocate?', type: 'yes_no' },
        { id: 'legal', question: 'Have you ever been convicted of a felony?', type: 'legal' },
        { id: 'visa', question: 'Will you now or in the future require visa sponsorship?' },
        { id: 'salary', question: 'What are your salary expectations?' },
        { id: 'unknown', question: 'Describe your favorite leadership philosophy.', type: 'unknown' },
        { id: 'years', question: 'How many years of experience do you have?' },
      ],
      bank,
    );
    const asked = result.needs_user.map((item) => item.id);
    expect(asked).toEqual(['relocate', 'legal', 'visa', 'salary', 'unknown']);
    expect(result.open_questions).toEqual(result.needs_user);
    expect(result.answers.map((item) => item.id)).toEqual(['years']);
    expect(result.answers[0]?.answer).toBe('6');
  });
});
