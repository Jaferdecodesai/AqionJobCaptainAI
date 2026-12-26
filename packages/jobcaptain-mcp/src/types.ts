export type Arrangement = 'remote' | 'hybrid' | 'onsite' | 'unknown';

export type JobSource = 'paste' | 'ats' | 'linkedin_link' | 'linkedin_post';

export type AtsName = 'greenhouse' | 'lever' | 'ashby' | 'smartrecruiters';

export interface JobRecord {
  job_id: string;
  title: string;
  company: string;
  location: string;
  arrangement: Arrangement;
  seniority: string;
  salary: string;
  description: string;
  url: string;
  source: JobSource;
  ats?: AtsName;
  board_slug?: string;
  external_id?: string;
  dedupe_key: string;
  dedupe_status: 'unique';
  seen_count: number;
  fetched: boolean;
  contact_email?: string;
  recruiter_emails?: string[];
  poster_name?: string;
  poster_profile_url?: string;
  score?: number;
  verdict?: string;
  status: 'new' | 'scored' | 'skipped' | 'applied';
  first_seen: string;
  last_update: string;
}

export interface Claim {
  claim_id: string;
  text: string;
  section?: string;
  numbers?: string[];
  skills?: string[];
  source_line?: string;
}

export interface ClaimsFile {
  claims: Claim[];
}

export interface ProfileFile {
  name?: string;
  timezone?: string;
  application_email?: string;
  level?: string;
  years_experience?: number;
  targets?: {
    roles?: string[];
    skills?: string[];
    locations?: string[];
    remote?: 'any' | 'remote_only' | 'hybrid' | 'onsite';
    abroad_ok?: boolean;
    relocation_ok?: boolean;
  };
  blacklist?: {
    companies?: string[];
    titles?: string[];
  };
  desired_keywords?: string[];
  target_locations?: string[];
  daily_search_time?: string;
  score_threshold?: number;
  email_signature?: string;
  standing_authorizations?: {
    submit_applications?: boolean;
    send_emails?: boolean;
    send_dms?: boolean;
  };
}

export interface AnswerEntry {
  id: string;
  category?: string;
  question_patterns?: string[];
  answer?: string | null;
  source?: string;
  always_ask?: boolean;
}

export interface AnswerBankFile {
  answers?: AnswerEntry[];
  rules?: {
    text_answer_max_chars?: number;
    always_ask_types?: string[];
  };
}

export interface BoardEntry {
  id: string;
  ats: AtsName;
  slug: string;
  company: string;
  region?: string;
  remote?: boolean;
  enabled?: boolean;
  notes?: string;
}

export interface BoardsFile {
  boards: BoardEntry[];
}

export type TrackerTab = 'applied' | 'pending' | 'dms';

export interface TrackerRecord {
  id: string;
  tab: TrackerTab;
  job_id?: string;
  date: string;
  role: string;
  company: string;
  location?: string;
  link?: string;
  score?: number;
  method?: string;
  status: string;
  notes?: string;
  contact_name?: string;
  profile_url?: string;
  blocking?: string;
  recruiter_email?: string;
  recruiter_domain?: string;
  post_url?: string;
  updated_at: string;
}

export interface TrackerFile {
  records: TrackerRecord[];
}

export interface UnsupportedClaim {
  text: string;
  reasons: string[];
}

export interface ClaimCheck {
  ok: boolean;
  unsupported_claims: UnsupportedClaim[];
  numbers_not_in_master: string[];
}
