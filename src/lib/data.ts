import { api, ApiError } from "./api";
import { cachedFetch, cachedFetchStamped } from "./offline-cache";
import { listCopy, onDownloadProgress, type DeletedSince, type ListCopy } from "./offline-lists";
import { timed } from "./timing";
import { db } from "./device-store";
import { fetchLookups, fetchSettings } from "./reference";
import type { PermissionModule } from "./permissions";
import type { PillTone } from "@/theme";
import type {
  EmploymentPlacementRow,
  EnterprisePerformanceRow,
  EnterpriseRow,
  FeedbackRow,
  LoanApplicationRow,
  FinancialServiceProviderRow,
  SurveyAnswerRow,
  IndicatorRow,
  ParticipantRow,
  SafeguardingCaseRow,
  SurveyQuestionRow,
  SurveyResponseRow,
  SurveyTemplateRow,
  TrainingEventRow,
} from "./types";

/* ------------------------------- dashboard ------------------------------- */

export interface DashboardStats {
  participants: number;
  activeParticipants: number;
  female: number;
  youth: number;
  disability: number;
  enterprises: number;
  trainingEvents: number;
  surveyResponses: number;
  indicators: number;
  onTrack: number;
  atRisk: number;
  /** Open work items the API also reports; used by the header's notifications sheet. */
  openFeedback?: number;
  openSafeguarding?: number;
  openActions?: number;
  /** Jobs and loans, for the Overview tiles that open their lists. */
  placements?: number;
  placementsVerified?: number;
  loans?: number;
  loansDisbursed?: number;
  topRegions: { region: string; count: number }[];
  registrationTrend: { month: string; count: number }[];
  /** Set only when the phone is offline: when these numbers were last saved. */
  savedAt?: string;
}

/** The last answer is kept on the phone, so the Overview still opens with no connection. */
export const getDashboardStats = async (): Promise<DashboardStats> => {
  const { data, savedAt } = await cachedFetchStamped("dashboard-stats", () => api.get<DashboardStats>("/dashboard/stats"));
  return savedAt ? { ...data, savedAt } : data;
};

/* ----------------------------- notifications ----------------------------- */

export interface NotificationItem {
  id: string;
  title: string;
  subtitle: string;
  created_at: string;
  /** A path of the web app, e.g. "/participants/<id>". */
  href: string;
  /** Opened since the record last changed: no longer counted. */
  seen: boolean;
}
export interface NotificationGroup {
  key: string;
  label: string;
  count: number;
  unseen: number;
  items: NotificationItem[];
}
export interface Notifications {
  /** Not yet seen, across every queue: the bell's number. */
  total: number;
  all: number;
  groups: NotificationGroup[];
}

/** What is waiting for this person, decided by the server from their access. */
export const getNotifications = () =>
  cachedFetch("notifications", () => api.get<Notifications>("/notifications"), { secret: true });

/** Opening an item: it stops counting until its record changes. */
export const markNotificationSeen = (queue_key: string, record_id: string) =>
  api.post<{ success: boolean }>("/notifications/seen", { queue_key, record_id });

/* ------------------------------- registers ------------------------------- */

/** One page of a register, as the server's `/…/page` endpoints answer. */
export type Page<T> = {
  rows: T[];
  hasMore: boolean;
  total: number | null;
  limit: number;
  offset: number;
};
type PageQuery = {
  q?: string;
  limit?: number;
  offset?: number;
  withTotal?: boolean;
  /** A list's filter chip (review_status, status, …), as the server's page query names it. */
  [filter: string]: string | number | boolean | undefined;
};

export const listEnterprisesPage = (q: PageQuery) => api.get<Page<EnterpriseRow>>("/enterprises/page", q);

/** Complete offline copies of the registers (lib/offline-lists.ts): only the fields the lists show. */
export const enterprisesCopy = listCopy<EnterpriseRow>("enterprises", listEnterprisesPage, (e) => ({
  id: e.id,
  enterprise_name: e.enterprise_name,
  owner_participant_id: e.owner_participant_id,
  owner_name: e.owner_name,
  enterprise_type: e.enterprise_type,
  status: e.status,
  region: e.region,
  woreda: e.woreda,
  review_status: e.review_status,
  created_at: e.created_at,
  updated_at: e.updated_at,
}) as EnterpriseRow, (e) => `${e.enterprise_name} ${e.owner_name ?? ""} ${e.woreda ?? ""}`, (since) =>
  api.get<DeletedSince>("/enterprises/deleted", { since }),
);

/** Another enterprise with this name (F02A-1): a warning; in the same woreda it waits as Pending (2026-11-24). */
export const checkEnterpriseName = (name: string, woreda?: string) =>
  api.get<{ clash: { enterprise_name: string; woreda: string | null; same_woreda?: boolean } | null }>(
    "/enterprises/name-check",
    woreda ? { name, woreda } : { name },
  );

/** An enterprise's members (0118/0130), the lead and contact person among them; kept once opened. */
export type RosterMember = {
  id: string;
  participant_id: string;
  role: string;
  left_on: string | null;
  participants: { full_name: string; participant_id: string; sex: string | null; age: number | null } | null;
};
export const getEnterpriseRoster = (id: string) =>
  cachedFetch(
    `enterprise-roster:${id}`,
    () => api.get<{ members: RosterMember[] }>(`/enterprises/${id}/roster`),
    { secret: true },
  );

/** An enterprise's hired workers (0142, 0271): wage-seekers it pays who are not members. */
export type HiredWorker = {
  id: string;
  participant_id: string;
  hired_on: string | null;
  /** Already working when an existing enterprise was registered: not a job the programme created. */
  pre_existing: boolean;
  participants: { full_name: string; participant_id: string; sex: string | null } | null;
};
export const getEnterpriseHired = (id: string) =>
  cachedFetch(`enterprise-hired:${id}`, () => api.get<HiredWorker[]>(`/enterprises/${id}/hired`), { secret: true });
/** Adds hired workers (online): the enterprise's list is the one place a wage job is kept (2026-12-23). */
export const addEnterpriseHired = (id: string, participantIds: string[], hiredOn?: string) =>
  api.post<{ added: number; skipped: number }>(`/enterprises/${id}/hired`, {
    participant_ids: participantIds,
    ...(hiredOn ? { hired_on: hiredOn } : {}),
  });

/** The enterprises a participant belongs to, lead or member (0118), active ones first; kept once opened. */
export type Membership = {
  id: string;
  enterprise_id: string;
  role: string;
  left_on: string | null;
  enterprises: { id: string; enterprise_name: string; status: string | null; review_status: string | null } | null;
};
export const getParticipantEnterprises = (participantId: string) =>
  cachedFetch(
    `participant-enterprises:${participantId}`,
    () => api.get<Membership[]>(`/enterprises/of-participant/${participantId}`),
    { secret: true },
  );

/** One enterprise; kept encrypted once opened, so it opens again with no connection. */
export const getEnterprise = (id: string) =>
  cachedFetch(`enterprise:${id}`, () => api.get<EnterpriseRow>(`/enterprises/${id}`), { secret: true });

/**
 * DMIS F02B, Enterprise follow-up (backend migration 0121): what a visit
 * gained. Written out here until types.ts is regenerated.
 */
export interface FollowUpFields {
  enterprise_status: string | null;
  status_reason: string | null;
  registration_status: string | null;
  enterprise_size: string | null;
  improved_business_plan: boolean | null;
  rayee_pathway: string | null;
  employment_profile: string | null;
  value_chains: string[] | null;
  sub_business_types: string[] | null;
  value_chain_functions: string[] | null;
  additional_initial_package: boolean | null;
  own_contribution: boolean | null;
  own_contribution_amount: number | null;
  loan_received: boolean | null;
  loan_amount: number | null;
  grant_received: boolean | null;
  grant_amount: number | null;
  production_cycles: number | null;
  sales_volume: number | null;
  leadership_changed: boolean | null;
  youth_led: boolean | null;
  pwd_led: boolean | null;
  idp_led: boolean | null;
  returnee_led: boolean | null;
  lead_participant_id: string | null;
  contact_participant_id: string | null;
  contact_role: string | null;
  contact_phone: string | null;
  contact_email: string | null;
  youth_employees_disability: number;
  intervention_types: string[] | null;
  intervention_other: string | null;
  market_expansion_type: string | null;
  market_expansion_other: string | null;
  market_expansion_how: string | null;
}

export type PerformanceVisit = EnterprisePerformanceRow &
  Partial<FollowUpFields> & {
    verified_by_name: string | null;
    created_by_name: string | null;
    /** The F02B lead's and contact's names, and the lead's age at the period's end. */
    lead_name?: string | null;
    lead_age?: number | null;
    contact_name?: string | null;
  };

/** What a new F02B visit starts from: the latest visit, else the enterprise's F02A registration. */
export interface FollowUpPrefill {
  source: "follow_up" | "registration";
  period_label: string | null;
  values: Partial<FollowUpFields> & {
    employees_male?: number | null;
    employees_female?: number | null;
    employees_disability?: number | null;
    youth_employees_male?: number | null;
    youth_employees_female?: number | null;
    markets_count?: number | null;
    products_count?: number | null;
    main_markets?: string | null;
    lead_name?: string | null;
    lead_age?: number | null;
    contact_name?: string | null;
  };
}

/** Kept on the phone once opened, so a visit filled offline still starts from the last one. */
export const getFollowUpPrefill = (id: string) =>
  cachedFetch(
    `enterprise-follow-up-prefill:${id}`,
    async () => (await api.get<{ prefill?: FollowUpPrefill }>(`/enterprises/${id}/performance`)).prefill ?? null,
    { secret: true },
  );

/**
 * What a visit is checked and compared against (Option A, 2026-12-22): the
 * visits, what a new one starts from, the registration's classification and
 * the business category (an agro-dealer may change the value chains it serves).
 */
export interface FollowUpContextData {
  records: PerformanceVisit[];
  prefill?: FollowUpPrefill;
  registration?: Partial<FollowUpFields>;
  business_category?: string | null;
}
export const getFollowUpContext = (id: string) =>
  cachedFetch(
    `enterprise-follow-up-context:${id}`,
    () => api.get<FollowUpContextData>(`/enterprises/${id}/performance`),
    { secret: true },
  );

/** An enterprise's visits (performance records), newest first, as the web's Performance panel shows them. */
export const getEnterprisePerformance = (id: string) =>
  cachedFetch(
    `enterprise-performance:${id}`,
    async () => {
      const r = await api.get<{ records: PerformanceVisit[] }>(`/enterprises/${id}/performance`);
      return [...r.records].sort((a, b) => (a.period_end < b.period_end ? 1 : -1));
    },
    { secret: true },
  );

export type PlacementListRow = EmploymentPlacementRow & {
  participant_name: string;
};
export const listPlacementsPage = (q: PageQuery) => api.get<Page<PlacementListRow>>("/employment/placements/page", q);
export const placementsCopy = listCopy<PlacementListRow>("placements", listPlacementsPage, (j) => ({
  id: j.id,
  participant_id: j.participant_id,
  participant_name: j.participant_name,
  job_title: j.job_title,
  employer_name: j.employer_name,
  placement_type: j.placement_type,
  start_date: j.start_date,
  verified_on: j.verified_on,
  status: j.status,
  updated_at: j.updated_at,
}) as PlacementListRow, (j) => `${j.participant_name} ${j.employer_name ?? ""} ${j.job_title ?? ""}`, (since) =>
  api.get<DeletedSince>("/employment/placements/deleted", { since }),
);

export type LoanListRow = LoanApplicationRow & {
  borrower: string;
  provider_name: string | null;
  outstanding: number;
  enterprises: {
    enterprise_name: string;
    owner_participant_id: string | null;
  } | null;
};
export const listLoansPage = (q: PageQuery) => api.get<Page<LoanListRow>>("/finance/loans/page", q);
export const loansCopy = listCopy<LoanListRow>("loans", listLoansPage, (l) => ({
  id: l.id,
  participant_id: l.participant_id,
  borrower: l.borrower,
  provider_name: l.provider_name,
  enterprises: l.enterprises,
  product_type: l.product_type,
  amount_approved: l.amount_approved,
  amount_requested: l.amount_requested,
  currency: l.currency,
  application_date: l.application_date,
  status: l.status,
  updated_at: l.updated_at,
}) as LoanListRow, (l) => `${l.borrower} ${l.provider_name ?? ""}`, (since) =>
  api.get<DeletedSince>("/finance/loans/deleted", { since }),
);

/** Newest-first pages for the Home tabs. */
export const listFeedbackPage = (q: PageQuery) => api.get<Page<FeedbackRow>>("/feedback/page", q);
/**
 * Home's Feedback tab: the newest entries, kept encrypted so the tab still
 * shows them offline (2026-11-05). Concerns are not kept: a safeguarding case
 * stays off the phone.
 */
export const listNewestFeedback = (limit: number) =>
  cachedFetch("home-feedback", async () => (await listFeedbackPage({ limit, offset: 0 })).rows, { secret: true });
export const listConcernsPage = (q: PageQuery) =>
  api.get<Page<Pick<SafeguardingCaseRow, "id" | "case_type" | "status" | "reported_date" | "created_at">>>("/safeguarding/page", q);
/** One feedback entry; kept encrypted once opened, so it opens again with no connection. */
export const getFeedback = (id: string) =>
  cachedFetch(`feedback:${id}`, () => api.get<FeedbackRow>(`/records/feedback/${id}`), { secret: true });
/** One concern, always read from the server: a safeguarding case is not kept on the phone. */
export const getConcern = (id: string) => api.get<SafeguardingCaseRow>(`/records/safeguarding/${id}`);
export const listTrainingPage = (q: PageQuery) => api.get<Page<TrainingEventRow>>("/training/events/page", q);

/* ------------------------------ participants ----------------------------- */

/**
 * Mirrors the backend's participantSchema (participants.schemas.ts). The API
 * requires full_name, date_of_birth, sex, woreda and phone, plus at least one of
 * national_id / kebele_id; participant_id is generated server-side when omitted.
 */
export interface ParticipantInput {
  participant_id?: string;
  full_name: string;
  /** Self-declared nationality, as on the Fayida ID. */
  nationality?: string;
  /** Exactly 12 characters when given. */
  national_id?: string;
  kebele_id?: string;
  /** YYYY-MM-DD, not in the future. */
  date_of_birth: string;
  sex: "male" | "female";
  /** Region, zone and woreda are all required by the API on registration. */
  region: string;
  zone: string;
  woreda: string;
  kebele?: string;
  /** +251 or 0, then 7 or 9, then 8 digits. */
  phone: string;
  email?: string;
  disability?: boolean;
  /** F01-27: the impairments ticked (older builds sent one code). */
  disability_type?: string[] | string;
  disability_type_other?: string;
  education_level?: string;
  /** F01-17 "Other (specify)" and F01-13 the cluster chosen (backend 0138). */
  education_level_other?: string;
  organization_id?: string;
  marital_status?: string;
  family_size?: number;
  // DMIS F01 (backend migrations 0112-0116); a new staff registration needs them.
  has_fayida?: boolean;
  labour_id?: string;
  first_name?: string;
  father_name?: string;
  grandfather_name?: string;
  field_of_study?: string;
  target_status?: "idp" | "returnee" | "neither";
  female_headed?: boolean;
  has_dependents?: boolean;
  dependents_count?: number | null;
  children_under_5?: number | null;
  residence_type?: string;
  alternative_phone?: string;
  registration_site?: string;
  /** The group they will join (backend 0270). */
  planned_group?: string;
  gps_lat?: number | null;
  gps_lng?: number | null;
  agri_experience?: string;
  employment_preference?: "self" | "wage";
  lead_firm_id?: string;
  priority_1?: string;
  priority_1_subcategory?: string | null;
  priority_2?: string;
  priority_3?: string;
  /** The API accepts only these two on create. */
  status?: "active" | "inactive";
  /** Edit: why they are Inactive (lookup participants.inactive_reason). */
  inactive_reason?: string;
  inactive_reason_other?: string;
  /** Must be true: the API refuses a registration without informed consent. */
  consent_given: boolean;
  consent_version?: string;
  notes?: string;
  /** Made on the device, so a replayed offline registration is not saved twice. */
  client_ref?: string;
}

export interface DuplicateCheck {
  national_id?: string;
  kebele_id?: string;
  phone?: string;
  full_name?: string;
  date_of_birth?: string;
  // No National ID: the same names, birth date and woreda only warn (SNV, 2026-12-01).
  first_name?: string;
  father_name?: string;
  grandfather_name?: string;
  woreda?: string;
}

export const checkParticipantDuplicate = (input: DuplicateCheck) =>
  api.post<{
    isDuplicate: boolean;
    similar?: { id: string; participant_id: string; full_name: string } | null;
    message?: string;
    match?: { id: string; participant_id: string; full_name: string } | null;
  }>("/participants/check-duplicate", input);

export type ParticipantFilters = {
  /** Matches the name, participant ID or phone. */
  q?: string;
  status?: "active" | "inactive";
  sex?: "male" | "female";
  is_youth?: "yes" | "no";
  disability?: "yes" | "no";
  consent?: "yes" | "no";
  woreda?: string;
  /** Only approved people receive support (the pickers). */
  review_status?: "approved";
  /** Only people in no active enterprise (the member picker, 2026-11-25). */
  no_enterprise?: "yes";
  /** Self or Wage (enterprise pickers, SNV 2026-12-01). */
  employment_preference?: "self" | "wage";
};

export type ParticipantPage = {
  rows: ParticipantRow[];
  hasMore: boolean;
  /** Only when asked for with `withTotal`. */
  total: number | null;
  limit: number;
  offset: number;
};

/**
 * One page of participants, searched and filtered by the server. The whole
 * register is never downloaded: at programme scale that is megabytes over a
 * phone connection.
 */
export const listParticipantsPage = (
  q: ParticipantFilters & {
    limit?: number;
    offset?: number;
    withTotal?: boolean;
    /** Only rows changed at or after this moment (the offline copy's refresh). */
    updated_since?: string;
    /** The id of the last row already downloaded (the offline copy's full download). */
    before?: string;
  } = {},
) => api.get<ParticipantPage>("/participants/page", q);

export const participantsCopy = listCopy<ParticipantRow>("participants", (q) => listParticipantsPage(q), (p) => ({
  id: p.id,
  participant_id: p.participant_id,
  full_name: p.full_name,
  sex: p.sex,
  phone: p.phone,
  region: p.region,
  zone: p.zone,
  woreda: p.woreda,
  kebele: p.kebele,
  date_of_birth: p.date_of_birth,
  education_level: p.education_level,
  review_status: p.review_status,
  created_at: p.created_at,
  status: p.status,
  consent_given: p.consent_given,
  is_youth: p.is_youth,
  disability: p.disability,
  updated_at: p.updated_at,
}) as ParticipantRow, (p) => `${p.full_name} ${p.participant_id} ${p.phone ?? ""}`, (since) =>
  api.get<DeletedSince>("/participants/deleted", { since }),
);

/** The newest rows of a register for Home; offline, the first of its saved copy (servers list newest first). */
export async function newestOf<T>(
  fetch: (q: { limit: number; offset: number }) => Promise<{ rows: T[] }>,
  copy?: ListCopy<T>,
  limit = 8,
): Promise<T[]> {
  try {
    return (await fetch({ limit, offset: 0 })).rows;
  } catch (error) {
    if (copy && error instanceof ApiError && error.isNetworkError && (await copy.savedAt())) {
      return (await copy.query({ limit })).rows;
    }
    throw error;
  }
}

/**
 * One participant with their enterprise, jobs and loans. Kept on the phone
 * once opened, encrypted and wiped on sign-out, so a person visited earlier
 * can still get an enterprise, loan or job recorded with no connection. A
 * person never opened is built from the saved registers (`fromCopy`): the same
 * name, enterprise, jobs and loans, without training history.
 */
export function getParticipantDetail(id: string): Promise<ParticipantDetail> {
  return timed("open participant", () => loadParticipantDetail(id), (d) => (d.fromCopy ? "from the saved lists" : "server or opened copy"));
}

async function loadParticipantDetail(id: string): Promise<ParticipantDetail> {
  try {
    return await cachedFetch(`participant:${id}`, () => fetchParticipantDetail(id), { secret: true });
  } catch (error) {
    if (error instanceof ApiError && error.isNetworkError) {
      const built = await detailFromCopies(id);
      if (built) return built;
    }
    throw error;
  }
}

export type ParticipantDetail = Awaited<ReturnType<typeof fetchParticipantDetail>> & {
  /** Built from the saved registers, not the person's own page. */
  fromCopy?: boolean;
};

async function detailFromCopies(id: string): Promise<ParticipantDetail | null> {
  // Only this person's rows are read, not the whole registers.
  const [people, enterprises, jobs, loans] = await Promise.all([
    participantsCopy.query({ where: { id }, limit: 1 }),
    enterprisesCopy.query({ where: { owner_participant_id: id }, limit: 1 }),
    placementsCopy.query({ where: { participant_id: id }, limit: 100 }),
    loansCopy.query({ where: { participant_id: id }, limit: 100 }),
  ]);
  const participant = people.rows[0];
  if (!participant) return null;
  const enterprise = enterprises.rows[0];
  return {
    participant,
    enterprise: enterprise
      ? {
          id: enterprise.id,
          enterprise_name: enterprise.enterprise_name,
          enterprise_type: enterprise.enterprise_type,
          status: enterprise.status,
        }
      : null,
    trainings: [],
    employment: jobs.rows.map((j) => ({
      id: j.id,
      placement_type: j.placement_type,
      employer_name: j.employer_name,
      job_title: j.job_title,
      start_date: j.start_date,
      status: j.status,
      verified_on: j.verified_on,
    })),
    loans: loans.rows.map((l) => ({
      id: l.id,
      product_type: l.product_type ?? "loan",
      amount_requested: l.amount_requested,
      currency: l.currency,
      status: l.status,
      application_date: l.application_date,
      financial_service_providers: l.provider_name ? { name: l.provider_name } : null,
    })),
    fromCopy: true,
  };
}

const fetchParticipantDetail = (id: string) =>
  api.get<{
    participant: ParticipantRow;
    enterprise: Pick<EnterpriseRow, "id" | "enterprise_name" | "enterprise_type" | "status"> | null;
    trainings: {
      id: string;
      attendance_date: string;
      status: string;
      training_events: Pick<TrainingEventRow, "id" | "title" | "start_date"> | null;
    }[];
    /** Only with employment read. */
    employment: {
      id: string;
      placement_type: string;
      employer_name: string | null;
      job_title: string | null;
      start_date: string | null;
      status: string;
      /** Set once someone confirmed the job; follow-ups need it. */
      verified_on: string | null;
    }[];
    /** Only with finance read. */
    loans: {
      id: string;
      product_type: string;
      amount_requested: number;
      currency: string;
      status: string;
      application_date: string;
      financial_service_providers: { name: string } | null;
    }[];
  }>(`/participants/${id}/detail`);

/** `fayida_token`: the one-time proof from a Fayida check made just before (lib/fayida.ts). */
export const createParticipant = (input: ParticipantInput & { fayida_token?: string }) =>
  api.post<ParticipantRow>("/participants", input);

/** Same validation and duplicate-across-organizations check as create, run again on the changed fields. */
export const updateParticipant = (id: string, participant: Partial<ParticipantInput>) =>
  api.patch<ParticipantRow>(`/participants/${id}`, { participant });

/* -------------------------------- surveys -------------------------------- */

type SurveyListItem = SurveyTemplateRow & {
  response_count: number;
  question_count: number;
  /** The evaluation this survey collects data for, when it is linked to one (0089). */
  evaluation_title?: string | null;
};

/** The surveys list, kept on the device so it can be opened offline. */
export const listSurveys = () => cachedFetch("surveys", () => api.get<SurveyListItem[]>("/surveys"));

/**
 * A survey form for data collection. Only the template and its questions are
 * kept on the device — never the responses already collected, which hold
 * other people's personal data.
 */
export const getSurvey = (id: string) =>
  cachedFetch(`survey:${id}`, async () => {
    const full = await api.get<{
      template: SurveyTemplateRow;
      questions: SurveyQuestionRow[];
      responses: SurveyResponseRow[];
    }>(`/surveys/${id}`);
    return { template: full.template, questions: full.questions };
  });

/**
 * Download everything a field officer needs to work without a connection:
 * reference lists, programme settings, the form of every active survey, and
 * what the field forms the officer may fill need: trainings around today with
 * their rosters, lenders, the work plan. Returns how many survey forms and
 * trainings were stored.
 */
/** When the reference lists, survey forms and rosters were last all downloaded (cleared with the saved copies). */
const PREFETCHED = "prefetch:at";
/** A sign-in or start-up within this long of the last full download only brings the registers up to date. */
const PREFETCH_EVERY_MS = 6 * 60 * 60 * 1000;

async function prefetchedRecently(): Promise<boolean> {
  try {
    const row = await (await db()).getFirstAsync<{ value: string }>("SELECT value FROM meta WHERE key = ?", [PREFETCHED]);
    return !!row && Date.now() - new Date(row.value).getTime() < PREFETCH_EVERY_MS;
  } catch {
    return false;
  }
}

export async function downloadForOffline(
  can: (module: PermissionModule, action?: "read" | "write") => boolean,
  /** 0-100 while the registers download (the bulk of the time), for the Sync screen. */
  onPercent?: (percent: number) => void,
  /**
   * Start-up and sign-in (deep review, 2026-10-31): the lists, forms and rosters
   * downloaded again, one request after another, on every start. Now only when
   * the copy is older than PREFETCH_EVERY_MS; the registers, which ask only
   * for what changed, are always brought up to date. Download for offline on
   * the Sync screen still takes everything.
   */
  opts: { onlyIfStale?: boolean } = {},
): Promise<{
  surveys: number;
  trainings: number;
}> {
  let active: SurveyListItem[] = [];
  let trainings: TrainingEventRow[] = [];
  if (!(opts.onlyIfStale && (await prefetchedRecently()))) {
    await fetchLookups();
    await fetchSettings();
    if (can("surveys")) {
      active = (await listSurveys()).filter((s) => s.status === "active");
      for (const s of active) await getSurvey(s.id);
    }
    if (can("training", "write")) {
      trainings = nearToday(await listTrainingEvents());
      for (const t of trainings) await getTrainingDetail(t.id);
    }
    if (can("finance", "write")) await listProviders();
    if (can("monitoring", "write")) await listActivities();
    await (await db())
      .runAsync("INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)", [PREFETCHED, new Date().toISOString()])
      .catch(() => undefined);
  }
  // Small lists Home shows, kept fresh on every start (2026-11-05).
  if (can("training")) await listTrainingEvents().catch(() => undefined);
  if (can("feedback")) await listNewestFeedback(8).catch(() => undefined);
  // The complete registers of the person's organization, for lists and search with no connection.
  const copies: ListCopy<{ id: string }>[] = [];
  if (can("participants")) copies.push(participantsCopy);
  if (can("enterprises")) copies.push(enterprisesCopy);
  if (can("employment")) copies.push(placementsCopy);
  if (can("finance")) copies.push(loansCopy);
  // One overall percentage: rows saved of all the rows the registers hold.
  const totals = new Map<string, number>();
  await Promise.all(copies.map(async (c) => totals.set(c.key, (await c.count()) ?? 0)));
  const all = [...totals.values()].reduce((a, b) => a + b, 0);
  const done = new Map<string, number>();
  const stop = onDownloadProgress((p) => {
    const key = `list:${p.name}`;
    const total = totals.get(key) ?? 0;
    done.set(key, p.finished ? total : Math.min(p.done, total));
    const sum = [...done.values()].reduce((a, b) => a + b, 0);
    onPercent?.(all > 0 ? Math.min(99, Math.floor((sum / all) * 100)) : 0);
  });
  try {
    for (const copy of copies) await copy.download();
  } finally {
    stop();
  }
  onPercent?.(100);
  return { surveys: active.length, trainings: trainings.length };
}

export interface SurveyResponseInput {
  template_id: string;
  /** Device-made, so a replayed offline submission is not saved twice. */
  client_ref?: string;
  respondent_name?: string;
  respondent_sex: "male" | "female";
  /** A code from the admin list survey_responses.age_group. */
  age_group?: string;
  is_youth?: boolean;
  disability?: boolean;
  region: string;
  zone?: string;
  woreda?: string;
  kebele?: string;
  /** The day the answers were collected, YYYY-MM-DD: kept when the response uploads later. */
  collected_on: string;
  enumerator?: string;
  status: "draft" | "submitted";
  notes?: string;
  latitude?: number;
  longitude?: number;
  gps_accuracy_m?: number;
  answers: {
    question_id: string;
    value_text?: string;
    value_number?: number;
    value_options?: string[];
  }[];
}

export const submitSurveyResponse = (input: SurveyResponseInput) =>
  api.post<SurveyResponseRow>("/surveys/responses", input);

/* ------------------------------- monitoring ------------------------------- */

export const listIndicators = () =>
  cachedFetch("indicators", () =>
    api.get<(IndicatorRow & { actual_total: number; latest_period: string | null })[]>("/monitoring/indicators"),
  );

/* -------------------------------- training -------------------------------- */

export const listTrainingEvents = () =>
  cachedFetch("training-events", () => api.get<TrainingEventRow[]>("/training/events"));

export interface RosterEntry {
  participant_id: string;
  participants: {
    id: string;
    full_name: string;
    participant_id: string;
    sex: string | null;
  } | null;
}

export interface TrainingDetail {
  event: TrainingEventRow;
  attendance: { id: string; attendance_date: string; participant_id: string }[];
  roster: RosterEntry[];
}

/** A session with its roster: kept on the phone, encrypted (names), for taking attendance offline. */
export const getTrainingDetail = (id: string) =>
  cachedFetch(
    `training:${id}`,
    async (): Promise<TrainingDetail> => {
      const full = await api.get<TrainingDetail>(`/training/events/${id}/detail`);
      // Only what the attendance screen needs: no phones, scores or certificates.
      return {
        event: full.event,
        attendance: full.attendance.map((a) => ({
          id: a.id,
          attendance_date: a.attendance_date,
          participant_id: a.participant_id,
        })),
        roster: full.roster.map((r) => ({
          participant_id: r.participant_id,
          participants: r.participants,
        })),
      };
    },
    { secret: true },
  );

/** Sessions running at any point from two weeks ago to two weeks ahead: the ones kept for offline. */
const TRAINING_WINDOW_DAYS = 14;
export function nearToday(events: TrainingEventRow[]): TrainingEventRow[] {
  const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
  const from = day(-TRAINING_WINDOW_DAYS);
  const to = day(TRAINING_WINDOW_DAYS);
  return events.filter((t) => !!t.start_date && t.start_date <= to && (t.end_date ?? t.start_date) >= from);
}

export interface AttendanceInput {
  training_event_id: string;
  attendance_date: string;
  /** Present: added for this day if not already recorded. */
  participant_ids: string[];
  /** Unticked: taken off this day. */
  absent_ids: string[];
}

/* ------------------------- safeguarding & feedback ------------------------ */

export const SAFEGUARDING_TYPES = [
  // The client's case types (backend migration 0266, 2026-12-21).
  { label: "Physical abuse", value: "physical_abuse" },
  { label: "Emotional abuse", value: "emotional_abuse" },
  { label: "Sexual abuse", value: "sexual_abuse" },
  { label: "Sexual harassment", value: "sexual_harassment" },
  { label: "Exploitation", value: "exploitation" },
  { label: "Cyber abuse", value: "cyber_abuse" },
  { label: "Bullying and intimidation", value: "bullying_intimidation" },
  { label: "Harassment", value: "harassment" },
  { label: "Discrimination", value: "discrimination" },
  { label: "Child abuse", value: "child_abuse" },
  { label: "Power misuse", value: "power_misuse" },
  { label: "Other", value: "other" },
] as const;
export type SafeguardingType = (typeof SAFEGUARDING_TYPES)[number]["value"];

export interface SafeguardingInput {
  /** Worked out by the server from the sub-category when not sent (2026-12-23). */
  case_type?: SafeguardingType;
  /** As on the CFRM form: category 5 or 6, then its sub-category. */
  cfrm_category?: string;
  cfrm_subcategory?: string;
  reporting_channel?: string;
  region?: string;
  zone?: string;
  woreda?: string;
  kebele?: string;
  reported_date: string;
  incident_date?: string;
  description?: string;
  confidential_notes?: string;
  client_ref: string;
}

export const FEEDBACK_TYPES = [
  { label: "Complaint", value: "complaint" },
  { label: "Suggestion", value: "suggestion" },
  { label: "Compliment", value: "compliment" },
  { label: "Query", value: "query" },
] as const;
export type FeedbackType = (typeof FEEDBACK_TYPES)[number]["value"];

export interface FeedbackInput {
  feedback_type: FeedbackType;
  source: string;
  description: string;
  received_date: string;
  category?: string;
  priority: string;
  reporter_name?: string;
  reporter_sex?: string;
  reporter_age?: number;
  reporter_contact?: string;
  response_wanted: boolean;
  referred_to?: string;
  region?: string;
  zone?: string;
  woreda?: string;
  kebele?: string;
  client_ref: string;
  // CFRM (0135): disability and RDP (returnee / displaced) status.
  reporter_disability?: boolean;
  reporter_rdp?: boolean;
  /** Under the category (backend 0267): for major dissatisfaction, 4.1 or 4.2 (sensitive). */
  subcategory?: string;
  /** No name or phone is kept (backend 0267). */
  reporter_anonymous?: boolean;
}

/* ------------------------------ enterprises ------------------------------ */

export interface EnterpriseInput {
  enterprise_name: string;
  /** The lead (F02A-19); they count as a member without being in member_ids. */
  owner_participant_id: string;
  region: string;
  zone: string;
  woreda: string;
  kebele?: string;
  phone: string;
  email?: string;
  status?: "active" | "inactive";
  registration_status: string;
  tin_number?: string;
  established_date: string;
  latitude?: number;
  longitude?: number;
  // DMIS F02A as on the web (enterprises.new.tsx). Sector is no longer asked (2026-11-20).
  enterprise_size?: string;
  has_bylaw?: boolean;
  has_business_plan?: boolean;
  has_certificate?: boolean;
  certificate_kind?: string | null;
  premises?: string | null;
  ownership_type?: string | null;
  formation?: string | null;
  supported_by?: string;
  supported_by_other?: string | null;
  started_business?: boolean | null;
  business_start_date?: string | null;
  capital_own?: number | null;
  capital_loan?: number | null;
  capital_grant?: number | null;
  capital_in_kind?: number | null;
  capital_other?: number | null;
  baseline_revenue?: number | null;
  rayee_pathway?: string;
  employment_profile?: string;
  yiw_pathway?: string;
  /** Additional or Improved only (2026-11-26). */
  existing_business_type?: string | null;
  value_chain?: string | null;
  sub_business_types?: string[];
  value_chain_function?: string;
  /** The members picked, the lead left out (0130); counts and "-led" are worked out. */
  member_ids?: string[];
  /** Participants hired at registration who are not members (0142). */
  hired_ids?: string[];
  /** An existing enterprise's workers who are not participants (backend 0271). */
  existing_workers_male?: number | null;
  existing_workers_female?: number | null;
  existing_workers_youth?: number | null;
  contact_participant_id?: string | null;
  contact_role?: string | null;
  in_eysla?: boolean | null;
  clustering_name?: string | null;
  is_model?: boolean | null;
  client_ref: string;
}

export interface PerformanceInput {
  period_start: string;
  period_end: string;
  revenue: number;
  profit?: number;
  employees_male: number;
  employees_female: number;
  youth_employees_male: number;
  youth_employees_female: number;
  employees_disability: number;
  markets_count: number;
  products_count: number;
  main_markets?: string;
  data_source: string;
  notes?: string;
  client_ref: string;
  /** DMIS F02B (0121); a visit queued before F02B has none of them. */
  enterprise_status?: string | null;
  status_reason?: string | null;
  registration_status?: string | null;
  /** A Formal enterprise's TIN (backend 0282). */
  tin_number?: string | null;
  enterprise_size?: string | null;
  improved_business_plan?: boolean | null;
  rayee_pathway?: string | null;
  employment_profile?: string | null;
  value_chains?: string[];
  sub_business_types?: string[];
  value_chain_functions?: string[];
  additional_initial_package?: boolean | null;
  own_contribution?: boolean | null;
  own_contribution_amount?: number | null;
  loan_received?: boolean | null;
  loan_amount?: number | null;
  grant_received?: boolean | null;
  grant_amount?: number | null;
  production_cycles?: number | null;
  sales_volume?: number | null;
  leadership_changed?: boolean | null;
  youth_led?: boolean | null;
  pwd_led?: boolean | null;
  idp_led?: boolean | null;
  returnee_led?: boolean | null;
  lead_participant_id?: string | null;
  contact_participant_id?: string | null;
  contact_role?: string | null;
  contact_phone?: string | null;
  contact_email?: string | null;
  youth_employees_disability?: number;
  intervention_types?: string[];
  intervention_other?: string | null;
  market_expansion_type?: string | null;
  market_expansion_other?: string | null;
  market_expansion_how?: string | null;
  /** Why the pathway, profile, value chains or functions changed (backend 0268). Not sent by a phone that cannot know. */
  change_reason?: string | null;
}

/* -------------------------------- finance -------------------------------- */

/** Lenders, kept on the phone so a loan can be recorded offline. */
export const listProviders = () =>
  cachedFetch("finance-providers", () => api.get<FinancialServiceProviderRow[]>("/finance/providers"));

export const LOAN_PRODUCTS = [
  { label: "Business loan", value: "business_loan" },
  { label: "Personal loan", value: "personal_loan" },
] as const;
export type LoanProduct = (typeof LOAN_PRODUCTS)[number]["value"];

export interface LoanInput {
  provider_id: string;
  /** The borrower: a participant or an approved enterprise, never both (12Beforeend). */
  participant_id?: string;
  enterprise_id?: string;
  product_type: LoanProduct;
  amount_requested: number;
  term_months?: number;
  purpose?: string;
  application_date: string;
  notes?: string;
  client_ref: string;
}

export interface RepaymentInput {
  application_id: string;
  amount: number;
  date: string;
  channel: string;
  reference: string;
  notes?: string;
  client_ref: string;
}

/** Loans a repayment can be recorded against (the server's REPAYABLE_STATUSES). */
export const REPAYABLE = new Set(["disbursed", "repaying"]);

/* ------------------------------- employment ------------------------------ */

export const PLACEMENT_TYPES = [
  { label: "Wage job", value: "wage_employment" },
  { label: "Internship", value: "internship" },
  { label: "Contract", value: "contract" },
] as const;
export type PlacementType = (typeof PLACEMENT_TYPES)[number]["value"];

export interface PlacementInput {
  participant_id: string;
  placement_type: PlacementType;
  employer_name?: string;
  job_title?: string;
  sector?: string;
  region?: string;
  zone?: string;
  woreda?: string;
  kebele?: string;
  start_date: string;
  end_date?: string;
  monthly_income?: number;
  notes?: string;
  confirm_duplicate?: boolean;
  client_ref: string;
}

export interface FollowUpInput {
  round_months: number;
  follow_up_date: string;
  outcome: string;
  monthly_income?: number;
  job_ended_on?: string;
  exit_reason?: string;
  contact_method: string;
  notes?: string;
  client_ref: string;
}

/* ------------------------------- activities ------------------------------ */

export type ActivityStatus = "not_started" | "in_progress" | "completed" | "delayed" | "cancelled";

export interface ActivityRow {
  id: string;
  title: string;
  description: string | null;
  status: ActivityStatus;
  progress_percent: number;
  planned_start: string | null;
  planned_end: string | null;
  actual_start: string | null;
  actual_end: string | null;
  responsible_id: string | null;
  responsible_name: string | null;
  is_delayed: boolean;
  completion_review: string | null;
  indicators: { code: string; name: string } | null;
  /** Activity Performance Tracker (backend 0126): its code, e.g. 1.1.1, and unit of measure (a Reference data code). */
  activity_code?: string | null;
  unit_of_measure?: string | null;
}

export const ACTIVITY_STATUS: Record<ActivityStatus, { label: string; tone: PillTone }> = {
  not_started: { label: "Not started", tone: "grey" },
  in_progress: { label: "In progress", tone: "blue" },
  completed: { label: "Completed", tone: "green" },
  // Worked out from the dates, never chosen: shown, but not offered in the status picker.
  delayed: { label: "Delayed", tone: "red" },
  cancelled: { label: "Cancelled", tone: "grey" },
};

/** The work plan, kept on the phone so progress can be updated offline. */
export const listActivities = () => cachedFetch("activities", () => api.get<ActivityRow[]>("/monitoring/activities"));

export interface ProgressInput {
  progress_percent: number;
  status: ActivityStatus;
  actual_start?: string;
  actual_end?: string;
  /** This month's achievement and the rural young youth reached, for the Activity Performance Tracker (0126). */
  period?: PeriodActual;
}

export interface PeriodActual {
  /** Calendar month, "2026-11". */
  month: string;
  actual: number | null;
  female?: number | null;
  male?: number | null;
  pwd?: number | null;
}

/* ----------------------------- my responses ------------------------------ */

export type MyResponse = SurveyResponseRow & { answers: SurveyAnswerRow[] };

/** The responses to a survey this officer collected, with their answers: online only, never kept on the phone. */
export async function listMyResponses(templateId: string, userId: string): Promise<MyResponse[]> {
  const full = await api.get<{
    responses: SurveyResponseRow[];
    answers: SurveyAnswerRow[];
  }>(`/surveys/${templateId}`);
  return full.responses
    .filter((r) => r.created_by === userId)
    .map((r) => ({
      ...r,
      answers: full.answers.filter((a) => a.response_id === r.id),
    }));
}

/** The collector's correction, while it waits or after a rejection (the server refuses a verified one). */
export const updateSurveyResponse = (id: string, input: SurveyResponseInput) =>
  api.patch<SurveyResponseRow>(`/surveys/responses/${id}`, input);

/** One record by its generic route (the flat row), to fill a form that changes it. */
export const getRecord = <T extends object>(spec: string, id: string) => api.get<T>(`/records/${spec}/${id}`);
