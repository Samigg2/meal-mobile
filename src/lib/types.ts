/**
 * Row and enum types for the MEAL MIS API.
 *
 * Generated from the PostgreSQL schema owned by meal-mis-backend
 * (`npm run gen:types` in the backend repo). Do not edit by hand: change the
 * schema in a backend migration and regenerate.
 */

/* ------------------------------- enums ------------------------------- */

export type ActionPriority = "low" | "medium" | "high" | "critical";
export type ActionSource = "feedback" | "safeguarding" | "reflection_meeting" | "governance" | "evaluation" | "audit" | "monitoring" | "other" | "lesson_learned";
export type ActionStatus = "open" | "in_progress" | "blocked" | "completed" | "cancelled" | "delayed" | "changed" | "pending";
export type ActivityStatus = "not_started" | "in_progress" | "completed" | "delayed" | "cancelled";
export type AttendanceStatus = "present" | "absent" | "excused";
export type EmploymentStatus = "placed" | "retained" | "exited" | "verified" | "pending_verification";
export type EmploymentType = "wage_employment" | "self_employment" | "apprenticeship" | "internship" | "contract";
export type EnterpriseStatus = "active" | "inactive" | "graduated" | "dropped";
export type EnterpriseType = "trade" | "service" | "manufacturing" | "agriculture" | "technology" | "other";
export type FeedbackSource = "helpline" | "suggestion_box" | "meeting" | "survey" | "other";
export type FeedbackStatus = "new" | "in_review" | "resolved" | "closed" | "referred" | "reopened" | "unresolvable";
export type FeedbackType = "complaint" | "suggestion" | "compliment" | "query";
export type FspType = "bank" | "microfinance" | "cooperative" | "saving_group" | "fintech" | "other";
export type GovernanceEngagementType = "stakeholder_meeting" | "policy_dialogue" | "advocacy_action" | "coordination_forum" | "consultation" | "other";
export type GovernanceStatus = "planned" | "held" | "cancelled" | "followed_up";
export type IndicatorFrequency = "monthly" | "quarterly" | "biannual" | "annual";
export type IndicatorLevel = "output" | "outcome" | "impact";
export type IndicatorStatus = "active" | "paused" | "retired";
export type LoanStatus = "applied" | "under_review" | "approved" | "rejected" | "disbursed" | "repaying" | "closed" | "defaulted";
export type ParticipantSex = "male" | "female";
export type ParticipantStatus = "active" | "graduated" | "dropped" | "inactive";
export type PartnerType = "government" | "ngo" | "private_sector" | "cso" | "media" | "other";
export type PartnershipStatus = "active" | "pending" | "completed" | "terminated";
export type SafeguardingCaseStatus = "open" | "investigating" | "closed" | "referred";
export type SafeguardingCaseType = "sexual_exploitation" | "abuse" | "harassment" | "discrimination" | "child_safeguarding" | "fraud" | "other" | "physical" | "emotional";
export type SavingsStatus = "active" | "dormant" | "closed";
export type TrainingStatus = "planned" | "ongoing" | "completed" | "cancelled";
export type TrainingType = "technical" | "life_skills" | "business" | "financial_literacy" | "digital" | "other";

/* ------------------------------ aliases ------------------------------ */

/** A role key from public.roles. Was an enum until roles became data (migration 0047). */
export type AppRole = string;

/* -------------------------------- rows -------------------------------- */

export interface ActionItemRow {
  id: string;
  created_by: string;
  organization_id: string | null;
  title: string;
  description: string | null;
  source: "feedback" | "safeguarding" | "reflection_meeting" | "governance" | "evaluation" | "audit" | "monitoring" | "other" | "lesson_learned";
  source_record_id: string | null;
  owner: string | null;
  due_date: string | null;
  priority: "low" | "medium" | "high" | "critical";
  status: "open" | "in_progress" | "blocked" | "completed" | "cancelled" | "delayed" | "changed" | "pending";
  progress_percent: number;
  completed_on: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  custom: Record<string, unknown>;
  owner_id: string | null;
  evidence_link: string | null;
  report_link: string | null;
  lessons: string | null;
}

export interface ApiKeyRow {
  id: string;
  name: string;
  key_prefix: string;
  key_hash: string;
  roles: string[];
  organization_id: string | null;
  datasets: string[];
  created_by: string;
  created_at: string;
  last_used_at: string | null;
  revoked_at: string | null;
  revoked_by: string | null;
}

export interface AppSettingRow {
  id: string;
  key: string;
  value: string;
  value_type: string;
  label: string;
  description: string | null;
  min_value: number | null;
  max_value: number | null;
  sort_order: number;
  updated_at: string;
  updated_by: string | null;
}

export interface AttachmentRow {
  id: string;
  created_by: string;
  organization_id: string | null;
  module: string;
  record_id: string;
  file_name: string;
  storage_path: string;
  mime_type: string | null;
  size_bytes: number | null;
  description: string | null;
  created_at: string;
  updated_at: string;
  document_type: string | null;
}

export interface AuditLogRow {
  id: string;
  user_id: string | null;
  action: string;
  table_name: string;
  record_id: string | null;
  old_data: Record<string, unknown> | null;
  new_data: Record<string, unknown> | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
  organization_id: string | null;
}

export interface BackgroundJobRow {
  id: string;
  kind: string;
  status: string;
  created_by: string;
  total: number;
  done: number;
  payload: Record<string, unknown> | null;
  result: Record<string, unknown> | null;
  error: string | null;
  created_at: string;
  started_at: string | null;
  heartbeat_at: string | null;
  finished_at: string | null;
}

export interface BdsFollowUpRow {
  id: string;
  organization_id: string | null;
  created_by: string;
  bds_service_id: string;
  follow_up_date: string;
  actions_provided: string;
  enterprise_measures: string | null;
  next_follow_up_date: string | null;
  client_ref: string | null;
  created_at: string;
  updated_at: string;
}

export interface BdsServiceRow {
  id: string;
  organization_id: string | null;
  created_by: string;
  enterprise_id: string;
  service_type: string;
  service_type_other: string | null;
  service_date: string;
  provider_kind: string;
  staff_user_id: string | null;
  service_provider_id: string | null;
  actions_provided: string;
  enterprise_measures: string | null;
  next_follow_up_date: string | null;
  client_ref: string | null;
  custom: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface BusinessPlanRow {
  id: string;
  organization_id: string | null;
  created_by: string;
  code: string;
  enterprise_id: string | null;
  participant_id: string | null;
  plan_date: string;
  business_stage: string | null;
  value_chain: string | null;
  value_chain_other: string | null;
  sub_value_chain: string | null;
  members_count: number | null;
  products: string;
  customer_need: string | null;
  competitive_edge: string | null;
  production_target: string | null;
  target_market: string;
  competitors: string | null;
  sales_channels: string | null;
  selling_price_basis: string | null;
  market_linkages: string | null;
  fixed_investment: number | null;
  working_capital: number | null;
  capital_required: number | null;
  capital_own: number | null;
  capital_loan: number | null;
  capital_grant: number | null;
  capital_other: number | null;
  financing_gap: number | null;
  projection_basis: string | null;
  projected_revenue: number | null;
  projected_costs: number | null;
  projected_profit: number | null;
  break_even: string | null;
  risks: string | null;
  support_needs: string[];
  prepared_by_name: string | null;
  lsp_id: string | null;
  approval_status: string;
  submitted_at: string | null;
  reviewed_by: string | null;
  reviewed_on: string | null;
  review_notes: string | null;
  notes: string | null;
  custom: Record<string, unknown>;
  created_at: string;
  updated_at: string;
  current_capacity: string | null;
  cycle_length: string | null;
  cycles_per_year: number | null;
  selling_price_per_unit: number | null;
  customer_reach: string | null;
  main_contact: string | null;
  financing_gap_note: string | null;
  production_plan: string | null;
  next_steps: string | null;
}

export interface CfrmMechanismRow {
  id: string;
  organization_id: string | null;
  created_by: string;
  name: string;
  channel: string;
  institution_id: string | null;
  partner_type: string;
  region: string;
  zone: string | null;
  woreda: string | null;
  kebele: string | null;
  focal_person: string | null;
  date_established: string | null;
  has_policy: boolean;
  focal_person_trained: boolean;
  awareness_sessions: boolean;
  referral_pathway: boolean;
  complaints_log: boolean;
  functionality: string | null;
  verified_on: string | null;
  verified_by: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ClimateInfoRecordRow {
  id: string;
  organization_id: string | null;
  created_by: string;
  enterprise_id: string;
  season: string;
  season_year: number;
  sources: string[];
  source_other: string | null;
  used_info: boolean;
  how_used: string | null;
  notes: string | null;
  custom: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface CustomFieldDefRow {
  id: string;
  organization_id: string | null;
  spec_key: string;
  name: string;
  label: string;
  type: string;
  lookup: string | null;
  options: Record<string, unknown> | null;
  required: boolean;
  sort_order: number;
  active: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  help: string | null;
}

export interface EmploymentFollowUpRow {
  id: string;
  placement_id: string;
  organization_id: string | null;
  created_by: string | null;
  round_months: number;
  follow_up_date: string;
  outcome: string;
  monthly_income: number | null;
  currency: string;
  exit_reason: string | null;
  contact_method: string;
  notes: string | null;
  status: string;
  verified_by: string | null;
  verified_at: string | null;
  rejection_reason: string | null;
  custom: Record<string, unknown>;
  created_at: string;
  updated_at: string;
  job_ended_on: string | null;
  client_ref: string | null;
}

export interface EmploymentPlacementRow {
  id: string;
  created_by: string;
  organization_id: string | null;
  participant_id: string | null;
  placement_type: "wage_employment" | "self_employment" | "apprenticeship" | "internship" | "contract";
  employer_name: string | null;
  job_title: string | null;
  sector: string | null;
  region: string | null;
  start_date: string | null;
  end_date: string | null;
  monthly_income: number | null;
  currency: string;
  status: "placed" | "retained" | "exited" | "verified" | "pending_verification";
  verified_on: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  zone: string | null;
  woreda: string | null;
  kebele: string | null;
  custom: Record<string, unknown>;
  verified_by: string | null;
  exit_date: string | null;
  exit_reason: string | null;
  client_ref: string | null;
}

export interface EmpowermentParticipantRow {
  id: string;
  organization_id: string | null;
  record_id: string;
  participant_id: string;
  created_at: string;
  created_by: string | null;
  days_attended: number;
}

export interface EmpowermentRecordRow {
  id: string;
  organization_id: string | null;
  created_by: string | null;
  programme_area: string;
  activity_type: string;
  activity_date: string;
  facilitator: string | null;
  region: string | null;
  zone: string | null;
  woreda: string | null;
  outcome_description: string | null;
  change_observed: string | null;
  follow_up_required: boolean | null;
  follow_up_notes: string | null;
  status: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
  participant_id: string | null;
  group_size: number;
  custom: Record<string, unknown>;
  enterprise_id: string | null;
  confidence_score_before: number | null;
  confidence_score_after: number | null;
  referral_pathway: string | null;
  is_safe_space_session: boolean;
  kebele: string | null;
  count_age_15_19: number | null;
  count_age_20_24: number | null;
  count_age_25_34: number | null;
  count_with_disability: number | null;
  linkage_type: string;
  network_name: string | null;
  facilitator_institution_id: string | null;
  outcome_tags: string[];
  change_tags: string[];
  network_id: string | null;
  end_date: string | null;
  follow_up_due_date: string | null;
  follow_up_done_date: string | null;
  follow_up_result: string | null;
  count_completed: number | null;
  count_partial: number | null;
  other_women_count: number;
}

export interface EnterpriseBatcheRow {
  id: string;
  organization_id: string | null;
  created_by: string;
  enterprise_id: string;
  name: string;
  created_at: string;
  updated_at: string;
}

export interface EnterpriseCashEntryRow {
  id: string;
  organization_id: string | null;
  created_by: string;
  enterprise_id: string;
  entry_date: string;
  cash_in: number;
  cash_out: number;
  description: string;
  unit: string | null;
  quantity: number | null;
  unit_price: number | null;
  total_price: number | null;
  receipt_ref: string | null;
  recorded_by: string | null;
  created_at: string;
  updated_at: string;
  source_register: string | null;
  source_id: string | null;
}

export interface EnterpriseFormationStepRow {
  id: string;
  organization_id: string | null;
  created_by: string;
  enterprise_id: string;
  step: string;
  status: string;
  completed_on: string | null;
  reference: string | null;
  issued_by: string | null;
  evidence_link: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface EnterpriseHiredWorkerRow {
  id: string;
  organization_id: string | null;
  enterprise_id: string;
  participant_id: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface EnterpriseMemberRow {
  id: string;
  organization_id: string | null;
  enterprise_id: string;
  participant_id: string;
  created_by: string;
  created_at: string;
  updated_at: string;
  role: string;
  is_founder: boolean;
  capital_contribution: number | null;
  joined_on: string;
  left_on: string | null;
  notes: string | null;
}

export interface EnterpriseMonthlySummaryRow {
  id: string;
  organization_id: string | null;
  created_by: string;
  enterprise_id: string;
  month: string;
  opening_balance: number;
  opening_typed: boolean;
  total_received: number;
  total_paid: number;
  closing_balance: number | null;
  sales_revenue: number;
  other_income: number;
  direct_costs: number;
  gross_margin: number | null;
  other_expenses: number;
  operating_surplus: number | null;
  receivables: number;
  payables: number;
  closing_stock_value: number | null;
  loans_received: number;
  loans_repaid: number;
  notes: string | null;
  status: string;
  locked_by: string | null;
  locked_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface EnterprisePerformanceRow {
  id: string;
  enterprise_id: string;
  organization_id: string | null;
  created_by: string | null;
  period_label: string | null;
  period_start: string;
  period_end: string;
  revenue: number;
  profit: number | null;
  currency: string;
  employees_male: number;
  employees_female: number;
  youth_employees_male: number;
  youth_employees_female: number;
  employees_disability: number;
  markets_count: number;
  products_count: number;
  main_markets: string | null;
  data_source: string | null;
  status: string;
  verified_by: string | null;
  verified_at: string | null;
  rejection_reason: string | null;
  notes: string | null;
  custom: Record<string, unknown>;
  created_at: string;
  updated_at: string;
  client_ref: string | null;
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
  location_changed: boolean | null;
  new_region: string | null;
  new_zone: string | null;
  new_woreda: string | null;
  new_kebele: string | null;
  new_latitude: number | null;
  new_longitude: number | null;
  old_region: string | null;
  old_zone: string | null;
  old_woreda: string | null;
  old_kebele: string | null;
  old_latitude: number | null;
  old_longitude: number | null;
  growth_checked_by: string | null;
  growth_checked_at: string | null;
}

export interface EnterpriseProductionCostRow {
  id: string;
  organization_id: string | null;
  created_by: string;
  enterprise_id: string;
  entry_date: string;
  batch: string | null;
  cost_item: string;
  unit: string | null;
  quantity: number;
  unit_cost: number;
  total_cost: number | null;
  payment_terms: string;
  supplier_notes: string | null;
  created_at: string;
  updated_at: string;
  paid_on: string | null;
}

export interface EnterpriseProductionSaleRow {
  id: string;
  organization_id: string | null;
  created_by: string;
  enterprise_id: string;
  entry_date: string;
  product: string;
  unit: string | null;
  batch: string | null;
  opening_stock: number | null;
  produced: number;
  quantity_sold: number;
  unit_price: number | null;
  sales_amount: number | null;
  buyer_notes: string | null;
  created_at: string;
  updated_at: string;
  payment_terms: string;
  paid_on: string | null;
}

export interface EnterpriseSizeHistoryRow {
  id: string;
  enterprise_id: string;
  size_from: string | null;
  size_to: string;
  members: number | null;
  changed_on: string;
  changed_by: string | null;
  created_at: string;
}

export interface EnterpriseStockAdjustmentRow {
  id: string;
  organization_id: string | null;
  created_by: string;
  enterprise_id: string;
  entry_date: string;
  product: string;
  unit: string | null;
  batch: string | null;
  quantity: number;
  reason: string;
  note: string | null;
  created_at: string;
  updated_at: string;
}

export interface EnterpriseRow {
  id: string;
  created_by: string;
  enterprise_name: string;
  owner_name: string | null;
  enterprise_type: string | null;
  region: string | null;
  zone: string | null;
  woreda: string | null;
  kebele: string | null;
  phone: string | null;
  email: string | null;
  registration_status: string | null;
  established_date: string | null;
  employees_male: number | null;
  employees_female: number | null;
  status: "active" | "inactive" | "graduated" | "dropped";
  created_at: string;
  updated_at: string;
  organization_id: string | null;
  owner_participant_id: string | null;
  annual_revenue: number | null;
  annual_profit: number | null;
  revenue_currency: string | null;
  last_revenue_date: string | null;
  employee_count: number | null;
  tin_number: string | null;
  latitude: number | null;
  longitude: number | null;
  custom: Record<string, unknown>;
  review_status: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
  review_note: string | null;
  submitted_by: string | null;
  client_ref: string | null;
  enterprise_size: string | null;
  has_bylaw: boolean | null;
  has_business_plan: boolean | null;
  has_certificate: boolean | null;
  certificate_kind: string | null;
  premises: string | null;
  ownership_type: string | null;
  formation: string | null;
  supported_by: string | null;
  supported_by_other: string | null;
  started_business: boolean | null;
  business_start_date: string | null;
  initial_capital: number | null;
  baseline_revenue: number | null;
  members_female: number | null;
  members_male: number | null;
  members_pwd: number | null;
  members_returnee: number | null;
  members_idp: number | null;
  rayee_pathway: string | null;
  employment_profile: string | null;
  yiw_pathway: string | null;
  existing_business_type: string | null;
  value_chain: string | null;
  sub_business_types: string[] | null;
  value_chain_function: string | null;
  youth_led: boolean | null;
  women_led: boolean | null;
  pwd_led: boolean | null;
  returnee_led: boolean | null;
  idp_led: boolean | null;
  contact_participant_id: string | null;
  contact_role: string | null;
  in_eysla: boolean | null;
  clustering_name: string | null;
  is_model: boolean | null;
  capital_own: number | null;
  capital_loan: number | null;
  capital_grant: number | null;
  capital_in_kind: number | null;
  capital_other: number | null;
  premises_other: string | null;
  ownership_type_other: string | null;
  formation_other: string | null;
}

export interface EvaluationRow {
  id: string;
  organization_id: string | null;
  title: string;
  evaluation_type: string;
  purpose: string | null;
  planned_start: string | null;
  planned_end: string | null;
  actual_start: string | null;
  actual_end: string | null;
  status: string;
  conducted_by: string;
  lead_id: string | null;
  key_findings: string | null;
  custom: Record<string, unknown>;
  created_by: string;
  created_at: string;
  updated_at: string;
  review_status: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
  review_note: string | null;
  evaluator_institution_id: string | null;
}

export interface EventRow {
  id: string;
  organization_id: string | null;
  created_by: string;
  code: string;
  event_name: string;
  category: string;
  category_other: string | null;
  sub_category: string | null;
  platform: string;
  venue: string | null;
  online_link: string | null;
  organizer: string;
  coordinator_id: string | null;
  start_date: string;
  end_date: string;
  region: string;
  zone: string | null;
  woreda: string | null;
  kebele: string | null;
  stakeholder_institution_ids: string[];
  stakeholders: string | null;
  participants_female: number;
  participants_male: number;
  participants_pwd: number;
  participants_youth: number;
  participants_total: number | null;
  enterprise_ids: string[];
  sales_value: number | null;
  linkages_count: number | null;
  key_takeaways: string | null;
  follow_up: string | null;
  status: string;
  custom: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface FeedbackRow {
  id: string;
  created_by: string | null;
  feedback_type: "complaint" | "suggestion" | "compliment" | "query";
  source: string;
  description: string;
  status: "new" | "in_review" | "resolved" | "closed" | "referred" | "reopened" | "unresolvable";
  resolution: string | null;
  created_at: string;
  updated_at: string;
  organization_id: string | null;
  reporter_name: string | null;
  reporter_contact: string | null;
  is_public_submission: boolean;
  reference_code: string | null;
  custom: Record<string, unknown>;
  priority: string;
  feedback_provided_to_reporter: boolean;
  feedback_provided_date: string | null;
  reporter_unreachable: boolean;
  received_date: string;
  reporter_sex: string | null;
  reporter_age: number | null;
  location: string | null;
  response_wanted: boolean;
  category: string | null;
  referred_to: string | null;
  staff_responsible_id: string | null;
  date_closed: string | null;
  region: string | null;
  zone: string | null;
  woreda: string | null;
  kebele: string | null;
  client_ref: string | null;
  referred: boolean | null;
  reporter_disability: boolean | null;
  reporter_rdp: boolean | null;
  sensitivity: string | null;
  referral_date: string | null;
  next_plan: string | null;
  reporter_satisfaction: string | null;
  days_to_close: number | null;
  cfrm_id: string | null;
}

export interface FinancialServiceProviderRow {
  id: string;
  created_by: string;
  organization_id: string | null;
  name: string;
  provider_type: string;
  region: string | null;
  zone: string | null;
  contact_person: string | null;
  contact_phone: string | null;
  contact_email: string | null;
  status: string;
  created_at: string;
  updated_at: string;
  woreda: string | null;
  kebele: string | null;
  custom: Record<string, unknown>;
  products_offered: string[];
  offers_youth_products: boolean;
  offers_women_products: boolean;
  other_provider_type: string | null;
  interest_free: boolean;
  default_interest_rate: number | null;
}

export interface GovernanceAttendeeRow {
  id: string;
  organization_id: string | null;
  engagement_id: string;
  partner_id: string;
  representatives_count: number;
  created_at: string;
}

export interface GovernanceBodyRow {
  id: string;
  organization_id: string | null;
  created_by: string;
  code: string;
  name: string;
  body_type: string;
  body_type_other: string | null;
  acronym: string | null;
  purpose: string | null;
  strategic_objective: string | null;
  lead_institution_id: string | null;
  membership_composition: string | null;
  chair_name: string | null;
  chair_role: string | null;
  meeting_frequency: string | null;
  female_members: number;
  male_members: number;
  pwd_members: number;
  total_members: number | null;
  tor_available: string | null;
  expected_outputs: string | null;
  region: string | null;
  zone: string | null;
  woreda: string | null;
  status: string;
  notes: string | null;
  custom: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface GovernanceEngagementRow {
  id: string;
  created_by: string;
  organization_id: string | null;
  title: string;
  engagement_type: string;
  engagement_date: string;
  location: string | null;
  region: string | null;
  zone: string | null;
  policy_theme: string | null;
  influence_level: string;
  objectives: string | null;
  key_outcomes: string | null;
  commitments: string | null;
  status: string;
  created_at: string;
  updated_at: string;
  participants_count: number;
  female_count: number;
  custom: Record<string, unknown>;
  institution_id: string | null;
  partner_id: string | null;
  woreda: string | null;
  kebele: string | null;
  governance_body_id: string | null;
  modality: string | null;
  chaired_by: string | null;
  male_count: number;
  pwd_count: number;
  agenda: string | null;
  minutes_link: string | null;
  action_plan: string | null;
  sectors_present: string[];
}

export interface IndicatorTargetRow {
  id: string;
  indicator_id: string;
  programme_year: number;
  quarter: number | null;
  disaggregation: string | null;
  target_value: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface IndicatorValueRow {
  id: string;
  created_by: string;
  organization_id: string | null;
  indicator_id: string;
  period_label: string;
  period_start: string | null;
  period_end: string | null;
  region: string | null;
  zone: string | null;
  actual_value: number;
  value_male: number | null;
  value_female: number | null;
  value_youth: number | null;
  value_disability: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  status: string;
  verified_by: string | null;
  verified_at: string | null;
  rejection_reason: string | null;
  calculated: boolean;
  breakdown: Record<string, unknown>;
}

export interface IndicatorRow {
  id: string;
  created_by: string;
  organization_id: string | null;
  code: string;
  name: string;
  description: string | null;
  level: string;
  unit: string;
  baseline_value: number;
  target_value: number;
  target_date: string | null;
  frequency: string;
  region: string | null;
  responsible: string | null;
  status: "active" | "paused" | "retired";
  created_at: string;
  updated_at: string;
  custom: Record<string, unknown>;
  framework_code: string | null;
  result_area: string | null;
  responsible_id: string | null;
  disaggregation: string[];
  calculation_source: string;
  aggregation: string;
  custom_field_id: string | null;
  custom_measure: string | null;
  age_groups: string | null;
}

export interface InstitutionRow {
  id: string;
  organization_id: string | null;
  created_by: string;
  institution_name: string;
  institution_type: string;
  level: string | null;
  mandate: string | null;
  region: string | null;
  zone: string | null;
  woreda: string | null;
  kebele: string | null;
  contact_person: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  capacity_level: string;
  capacity_support_provided: boolean;
  capacity_support_description: string | null;
  partner_id: string | null;
  status: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
  youth_led: boolean;
  custom: Record<string, unknown>;
  partner_code: string;
  partner_category: string | null;
  partner_sub_category: string | null;
  result_area: string | null;
  agreed_role: string | null;
  contact_sex: string | null;
  contact_position: string | null;
  due_diligence_status: string | null;
  due_diligence_date: string | null;
}

export interface InsurancePolicyRow {
  id: string;
  organization_id: string | null;
  created_by: string;
  participant_id: string;
  enterprise_id: string | null;
  region: string | null;
  zone: string | null;
  woreda: string | null;
  kebele: string | null;
  premium_own: number;
  premium_subsidy: number;
  premium_total: number | null;
  purchase_date: string;
  cover_start: string | null;
  cover_end: string | null;
  product: string;
  product_other: string | null;
  value_chain: string | null;
  claims_paid: number;
  insurer_name: string;
  notes: string | null;
  custom: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface KnowledgeResourceRow {
  id: string;
  organization_id: string | null;
  title: string;
  resource_type: string;
  summary: string | null;
  author: string | null;
  external_url: string | null;
  publication_date: string | null;
  tags: string[];
  visibility: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  custom: Record<string, unknown>;
  outcome_area: string | null;
  question_ids: string[];
  evaluation_id: string | null;
  meeting_id: string | null;
  language: string | null;
  consent_obtained: boolean;
  shared_on: string | null;
  shared_how: string[];
  shared_with: string | null;
}

export interface LeadFirmEnterpriseRow {
  id: string;
  organization_id: string | null;
  created_by: string;
  institution_id: string;
  enterprise_id: string;
  relationship_type: string;
  since: string;
  ended_on: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface LeadFirmProfileRow {
  id: string;
  organization_id: string | null;
  created_by: string;
  institution_id: string;
  code: string;
  tin: string | null;
  year_established: number | null;
  latitude: number | null;
  longitude: number | null;
  office_phone: string | null;
  office_email: string | null;
  website: string | null;
  mou_date: string | null;
  support_received: string[];
  employment_type: string | null;
  employment_nature: string[];
  business_model: string | null;
  vc_types: string[];
  sub_business_types: string[];
  vc_roles: string[];
  permanent_male: number | null;
  permanent_female: number | null;
  permanent_pwd: number | null;
  permanent_rdp: number | null;
  temporary_male: number | null;
  temporary_female: number | null;
  temporary_pwd: number | null;
  temporary_rdp: number | null;
  seasonal_male: number | null;
  seasonal_female: number | null;
  seasonal_pwd: number | null;
  seasonal_rdp: number | null;
  annual_revenue: number | null;
  capital: number | null;
  suppliers_count: number | null;
  buyers_count: number | null;
  branches_count: number | null;
  agribusinesses_count: number | null;
  notes: string | null;
  custom: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface LeadFirmReportRow {
  id: string;
  organization_id: string | null;
  created_by: string;
  institution_id: string;
  report_month: string;
  reporting_date: string;
  enterprises_linked: number;
  permanent_male: number | null;
  permanent_female: number | null;
  permanent_pwd: number | null;
  permanent_rdp: number | null;
  temporary_male: number | null;
  temporary_female: number | null;
  temporary_pwd: number | null;
  temporary_rdp: number | null;
  seasonal_male: number | null;
  seasonal_female: number | null;
  seasonal_pwd: number | null;
  seasonal_rdp: number | null;
  annual_revenue: number | null;
  capital: number | null;
  suppliers_count: number | null;
  buyers_count: number | null;
  branches_count: number | null;
  agribusinesses_count: number | null;
  notes: string | null;
  custom: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface LearningAgendaItemRow {
  id: string;
  organization_id: string | null;
  question: string;
  method: string | null;
  status: string;
  due_date: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  custom: Record<string, unknown>;
  owner_id: string | null;
  dissemination: string[];
  outcome_area: string | null;
  schedule_quarters: string[];
  collaborator_ids: string[];
}

export interface LessonsLearnedRow {
  id: string;
  organization_id: string | null;
  title: string;
  source: string | null;
  context: string | null;
  lesson: string;
  recommendation: string | null;
  status: string;
  priority: string;
  region: string | null;
  date_identified: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  custom: Record<string, unknown>;
  source_document: string | null;
  outcome_area: string | null;
  learning_topic: string | null;
  issues_raised: string | null;
  change_effected: string | null;
  agenda_item_id: string | null;
  meeting_id: string | null;
  source_feedback_id: string | null;
  source_evaluation_id: string | null;
  source_survey_id: string | null;
}

export interface LoanApplicationRow {
  id: string;
  created_by: string;
  organization_id: string | null;
  provider_id: string | null;
  participant_id: string | null;
  enterprise_id: string | null;
  product_type: string;
  amount_requested: number;
  amount_approved: number | null;
  currency: string;
  interest_rate: number | null;
  term_months: number | null;
  purpose: string | null;
  application_date: string;
  decision_date: string | null;
  status: "applied" | "under_review" | "approved" | "rejected" | "disbursed" | "repaying" | "closed" | "defaulted";
  notes: string | null;
  created_at: string;
  updated_at: string;
  ysla_group_id: string | null;
  decided_by: string | null;
  decision_note: string | null;
  service_fee: number | null;
  client_ref: string | null;
  branch_name: string | null;
}

export interface LoanDisbursementRow {
  id: string;
  created_by: string;
  organization_id: string | null;
  application_id: string;
  amount: number;
  currency: string;
  disbursed_on: string;
  channel: string | null;
  reference: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  status: string;
  verified_by: string | null;
  verified_at: string | null;
  rejection_reason: string | null;
}

export interface LoanRepaymentRow {
  id: string;
  created_by: string;
  organization_id: string | null;
  application_id: string;
  amount: number;
  currency: string;
  paid_on: string;
  method: string | null;
  reference: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  status: string;
  verified_by: string | null;
  verified_at: string | null;
  rejection_reason: string | null;
  client_ref: string | null;
}

export interface LookupValueRow {
  id: string;
  category: string;
  code: string;
  label: string;
  parent_id: string | null;
  sort_order: number;
  active: boolean;
  organization_id: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  latitude: number | null;
  longitude: number | null;
}

export interface LspAssessmentCheckRow {
  id: string;
  organization_id: string | null;
  created_by: string | null;
  assessment_id: string;
  check_id: string;
  answer: string | null;
  score: number | null;
  note: string | null;
  created_at: string;
  updated_at: string;
}

export interface LspAssessmentKpiRow {
  id: string;
  organization_id: string | null;
  created_by: string | null;
  assessment_id: string;
  kpi_id: string;
  target: number | null;
  actual: number | null;
  achievement_pct: number | null;
  prefilled_actual: number | null;
  not_applicable: boolean;
  na_reason: string | null;
  evidence: string | null;
  created_at: string;
  updated_at: string;
}

export interface LspAssessmentRow {
  id: string;
  organization_id: string | null;
  created_by: string;
  service_provider_id: string;
  category: string;
  period_type: string;
  period_start: string;
  period_end: string;
  status: string;
  assigned_count: number | null;
  risks: Record<string, unknown>;
  improvement_plan: Record<string, unknown>;
  register: Record<string, unknown>;
  worked_well: string | null;
  not_worked: string | null;
  support_needed: string | null;
  supervisor_feedback: string | null;
  agreed_actions: string | null;
  follow_up_date: string | null;
  na_justification: string | null;
  overall_pct: number | null;
  band_rating: number | null;
  overall_rating: number | null;
  safeguarding_gate: string;
  area_scores: Record<string, unknown>;
  submitted_by: string | null;
  submitted_at: string | null;
  submit_note: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  review_note: string | null;
  approved_by: string | null;
  approved_at: string | null;
  approval_note: string | null;
  returned_by: string | null;
  returned_at: string | null;
  return_note: string | null;
  custom: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface LspRatingAreaRow {
  id: string;
  category: string;
  code: string;
  name: string;
  description: string | null;
  weight: number;
  is_safeguarding: boolean;
  sort_order: number;
  active: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface LspRatingBandRow {
  id: string;
  rating: number;
  min_pct: number;
  label: string;
  interpretation: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface LspRatingCheckRow {
  id: string;
  area_id: string;
  question: string;
  kind: string;
  sort_order: number;
  active: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface LspRatingKpiRow {
  id: string;
  area_id: string;
  name: string;
  unit: string;
  means_of_verification: string | null;
  lower_is_better: boolean;
  prefill_source: string | null;
  sort_order: number;
  active: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface MaterialDistributionRow {
  id: string;
  organization_id: string | null;
  name: string;
  support_type: string;
  other_support_type: string | null;
  item_description: string;
  quantity: number;
  unit: string | null;
  other_unit: string | null;
  unit_value: number | null;
  distribution_date: string;
  partner_id: string | null;
  condition: string;
  is_returnable: boolean;
  review_status: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
  review_note: string | null;
  submitted_by: string | null;
  custom: Record<string, unknown>;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  purpose: string | null;
  programme: string | null;
  region: string | null;
  zone: string | null;
  woreda: string | null;
  kebele: string | null;
  latitude: number | null;
  longitude: number | null;
  recipient_type: string;
  recipient_institution_id: string | null;
  recipient_org_name: string | null;
  recipient_contact_person: string | null;
  recipient_contact_phone: string | null;
  distributed_by: string | null;
  authorized_by: string | null;
  stock_id: string | null;
  code: string;
}

export interface MaterialStockLosseRow {
  id: string;
  stock_id: string;
  organization_id: string | null;
  quantity: number;
  reason: string;
  lost_on: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface MaterialStockRow {
  id: string;
  organization_id: string | null;
  support_type: string;
  other_support_type: string | null;
  item_description: string;
  unit: string | null;
  other_unit: string | null;
  unit_value: number | null;
  quantity_received: number;
  received_on: string;
  delivery_note: string | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  given_to: string | null;
}

export interface MaterialSupportRow {
  id: string;
  organization_id: string | null;
  created_by: string | null;
  participant_id: string | null;
  enterprise_id: string | null;
  support_type: string;
  item_description: string;
  quantity: number;
  unit: string | null;
  unit_value: number | null;
  distribution_date: string;
  condition: string;
  status: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
  partner_id: string | null;
  other_support_type: string | null;
  is_returnable: boolean;
  status_date: string | null;
  other_unit: string | null;
  custom: Record<string, unknown>;
  review_status: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
  review_note: string | null;
  distribution_id: string;
  given_quantity: number | null;
}

export interface NotificationSeenRow {
  user_id: string;
  queue_key: string;
  record_id: string;
  seen_at: string;
}

export interface OrganizationRow {
  id: string;
  name: string;
  code: string | null;
  description: string | null;
  created_at: string;
  updated_at: string;
  region: string | null;
  zones: string[];
}

export interface ParticipantIdPhotoRow {
  participant_id: string;
  photo: string;
  source: string;
  organization_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface ParticipantSavingRow {
  id: string;
  organization_id: string | null;
  created_by: string;
  report_month: string;
  participant_id: string;
  enterprise_id: string | null;
  institution_type: string;
  provider_id: string | null;
  branch_name: string | null;
  account_number: string | null;
  net_saving: number;
  notes: string | null;
  custom: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface ParticipantRow {
  id: string;
  created_by: string | null;
  participant_id: string;
  full_name: string;
  national_id: string | null;
  date_of_birth: string | null;
  sex: "male" | "female" | null;
  region: string | null;
  zone: string | null;
  woreda: string | null;
  kebele: string | null;
  phone: string | null;
  email: string | null;
  disability: boolean | null;
  notes: string | null;
  status: "active" | "graduated" | "dropped" | "inactive";
  created_at: string;
  updated_at: string;
  organization_id: string | null;
  enterprise_id: string | null;
  education_level: string | null;
  marital_status: string | null;
  disability_type: string[] | null;
  family_size: number | null;
  is_youth: boolean;
  consent_given: boolean;
  consent_date: string | null;
  consent_version: string | null;
  consent_withdrawn_at: string | null;
  data_retention_until: string | null;
  kebele_id: string | null;
  custom: Record<string, unknown>;
  review_status: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
  review_note: string | null;
  client_ref: string | null;
  registration_source: string;
  phone_verified_at: string | null;
  national_id_check: string | null;
  submitted_by: string | null;
  disability_type_other: string | null;
  has_fayida: boolean | null;
  labour_id: string | null;
  first_name: string | null;
  father_name: string | null;
  grandfather_name: string | null;
  registration_date: string;
  residence_type: string | null;
  alternative_phone: string | null;
  field_of_study: string | null;
  agri_experience: string | null;
  employment_preference: string | null;
  lead_firm_id: string | null;
  priority_1: string | null;
  priority_2: string | null;
  priority_3: string | null;
  target_status: string | null;
  female_headed: boolean | null;
  has_dependents: boolean | null;
  dependents_count: number | null;
  children_under_5: number | null;
  registration_site: string | null;
  gps_lat: number | null;
  gps_lng: number | null;
  full_name_am: string | null;
  nationality: string | null;
  education_level_other: string | null;
  inactive_reason: string | null;
  inactive_reason_other: string | null;
  priority_1_subcategory: string | null;
}

export interface PartnershipActivityRow {
  id: string;
  organization_id: string | null;
  created_by: string;
  partnership_id: string;
  title: string;
  activity_type: string;
  description: string | null;
  indicator_id: string | null;
  region: string | null;
  zone: string | null;
  woreda: string | null;
  value_chain: string | null;
  target_group: string | null;
  planned_start_date: string | null;
  planned_end_date: string | null;
  actual_start_date: string | null;
  actual_end_date: string | null;
  milestone: string | null;
  status: string;
  snv_responsible_id: string | null;
  partner_responsible: string | null;
  evidence_note: string | null;
  lesson: string | null;
  next_step: string | null;
  next_step_due: string | null;
  notes: string | null;
  custom: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface PartnershipRow {
  id: string;
  created_by: string;
  partner_name: string | null;
  partner_type: string | null;
  agreement_type: string | null;
  start_date: string | null;
  end_date: string | null;
  region: string | null;
  zone: string | null;
  contact_person: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  status: "active" | "pending" | "completed" | "terminated";
  created_at: string;
  updated_at: string;
  organization_id: string | null;
  woreda: string | null;
  kebele: string | null;
  custom: Record<string, unknown>;
  institution_id: string;
  sector_focus: string | null;
  geographic_scope: string | null;
  partnership_objective: string | null;
  financial_contribution_amount: number | null;
  in_kind_contribution: string | null;
  renewal_date: string | null;
  in_kind_contribution_value: number | null;
  institutional_strengthening_support: boolean;
  direction: string;
  support_areas: string[];
  agreement_title: string;
  signing_date: string | null;
  agreement_value: number | null;
  agreement_currency: string;
  duration_days: number | null;
  snv_focal_person_id: string | null;
  partner_focal_person: string | null;
  partner_focal_phone: string | null;
}

export interface ProfileRow {
  id: string;
  full_name: string | null;
  email: string;
  phone: string | null;
  organization: string | null;
  position: string | null;
  locale: string | null;
  created_at: string;
  updated_at: string;
  organization_id: string | null;
}

export interface ReflectionMeetingRow {
  id: string;
  organization_id: string | null;
  title: string;
  meeting_type: string;
  meeting_date: string;
  participants_count: number;
  female_count: number;
  key_discussion: string | null;
  decisions: string | null;
  follow_up_status: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  custom: Record<string, unknown>;
  youth_count: number;
  period_reviewed: string | null;
  region: string | null;
  zone: string | null;
  woreda: string | null;
  question_ids: string[];
  year_reviewed: string | null;
}

export interface RegistrationCheckRow {
  id: string;
  kind: string;
  subject: string;
  code_hash: string | null;
  attempts: number;
  expires_at: string;
  token_hash: string | null;
  verified_at: string | null;
  used_at: string | null;
  result: Record<string, unknown> | null;
  created_at: string;
}

export interface RegistrationInviteRow {
  id: string;
  organization_id: string;
  label: string;
  token_hash: string;
  expires_at: string;
  max_uses: number | null;
  uses: number;
  revoked_at: string | null;
  created_by: string | null;
  created_at: string;
}

export interface RegistrationStatusTokenRow {
  participant_id: string;
  token_hash: string;
  created_at: string;
}

export interface ResearchStudyRow {
  id: string;
  organization_id: string | null;
  created_by: string;
  code: string;
  title: string;
  focus_area: string;
  study_type: string;
  study_type_other: string | null;
  objectives: string;
  lead_id: string | null;
  conducted_by: string | null;
  start_date: string;
  end_date: string;
  status: string;
  budget: number | null;
  currency: string;
  target_audience: string;
  key_findings: string | null;
  key_recommendations: string | null;
  follow_up_actions: string | null;
  dissemination: string | null;
  dissemination_date: string | null;
  report_link: string | null;
  evaluation_id: string | null;
  notes: string | null;
  custom: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface RoleDashboardRow {
  id: string;
  role: string;
  dashboard: string;
  created_by: string | null;
  created_at: string;
}

export interface RolePermissionRow {
  id: string;
  organization_id: string | null;
  role: string;
  module: string;
  action: string;
  allowed: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface RoleRow {
  key: string;
  label: string;
  description: string | null;
  is_system: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  id: string;
}

export interface RusaccoPerformanceRow {
  id: string;
  organization_id: string | null;
  created_by: string;
  provider_id: string;
  period_type: string;
  period_start: string;
  period_end: string;
  total_youth_members: number | null;
  rayee_members_female: number;
  rayee_members_male: number;
  rayee_members_total: number | null;
  rayee_members_pwd: number;
  rayee_members_returnee_idp: number;
  rayee_share_capital: number | null;
  total_share_capital: number | null;
  rayee_compulsory_savings: number | null;
  total_compulsory_savings: number | null;
  rayee_voluntary_savings: number | null;
  total_voluntary_savings: number | null;
  rayee_loans_disbursed: number | null;
  rayee_loans_repaid: number | null;
  rayee_loans_outstanding: number | null;
  total_loans_disbursed: number | null;
  total_loans_repaid: number | null;
  total_loans_outstanding: number | null;
  loans_due: number | null;
  par30_amount: number | null;
  borrowers_youth: number | null;
  borrowers_women: number | null;
  notes: string | null;
  custom: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface SaccoMembershipRow {
  id: string;
  organization_id: string | null;
  provider_id: string;
  participant_id: string;
  joined_date: string;
  status: string;
  exit_date: string | null;
  notes: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
  share_value: number | null;
  enterprise_id: string | null;
}

export interface SafeguardingActivityRow {
  id: string;
  organization_id: string | null;
  created_by: string;
  kind: string;
  activity_date: string;
  region: string | null;
  zone: string | null;
  woreda: string | null;
  type_code: string | null;
  type_other: string | null;
  title: string | null;
  description: string | null;
  female: number | null;
  male: number | null;
  age_18_35: number | null;
  over_35: number | null;
  pwd: number | null;
  total: number | null;
  denominator: number | null;
  client_ref: string | null;
  custom: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface SafeguardingCaseRow {
  id: string;
  created_by: string;
  reporter_id: string | null;
  case_type: "sexual_exploitation" | "abuse" | "harassment" | "discrimination" | "child_safeguarding" | "fraud" | "other" | "physical" | "emotional";
  status: "open" | "investigating" | "closed" | "referred";
  reported_date: string;
  incident_date: string | null;
  description: string | null;
  confidential_notes: string | null;
  created_at: string;
  updated_at: string;
  organization_id: string | null;
  custom: Record<string, unknown>;
  client_ref: string | null;
}

export interface SafeguardingKpiTargetRow {
  id: string;
  kpi_code: string;
  programme_year: number;
  quarter: number | null;
  disaggregation: string | null;
  target_value: number | null;
  comment: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface SbccActivityRow {
  id: string;
  organization_id: string | null;
  created_by: string | null;
  campaign_name: string;
  activity_type: string;
  behaviour_theme: string;
  activity_date: string;
  region: string | null;
  zone: string | null;
  woreda: string | null;
  reach_male: number | null;
  reach_female: number | null;
  reach_youth: number | null;
  materials_distributed: number | null;
  material_type: string | null;
  channel: string | null;
  key_messages: string | null;
  observed_behaviour_change: string | null;
  status: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
  custom: Record<string, unknown>;
  target_audience: string;
  end_date: string | null;
  partner_id: string | null;
  institution_id: string | null;
  knowledge_change_pct: number | null;
  behavior_change_pct: number | null;
  evaluation_method: string;
  kebele: string | null;
  reach_total: number | null;
  reach_female_youth: number | null;
  reach_male_youth: number | null;
  reach_basis: string;
  evaluation_sample_size: number | null;
}

export interface ServiceProviderPlaceRow {
  id: string;
  service_provider_id: string;
  region: string;
  zone: string;
  woreda: string;
  created_at: string;
}

export interface ServiceProviderRow {
  id: string;
  organization_id: string | null;
  created_by: string;
  provider_name: string;
  organisation_name: string | null;
  signed_code_of_conduct: boolean;
  provider_category: string;
  provider_category_other: string | null;
  intervention_category: string | null;
  intervention_category_other: string | null;
  intervention_types: string[];
  intervention_type_other: string | null;
  service_types: string[];
  service_type_other: string | null;
  lsp_categories: string[];
  region: string;
  zone: string;
  woreda: string;
  kebele: string | null;
  agreement_start_date: string | null;
  agreement_end_date: string | null;
  agreement_signed_date: string | null;
  contact_person: string | null;
  phone: string | null;
  email: string | null;
  sex: string | null;
  status: string;
  notes: string | null;
  custom: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface SupportNetworkBenefitRow {
  id: string;
  organization_id: string | null;
  created_by: string;
  member_id: string;
  benefit_type: string;
  benefit_date: string;
  description: string | null;
  placement_id: string | null;
  enterprise_id: string | null;
  loan_application_id: string | null;
  savings_id: string | null;
  status: string;
  verified_by: string | null;
  verified_at: string | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface SupportNetworkMemberRow {
  id: string;
  organization_id: string | null;
  network_id: string;
  participant_id: string;
  joined_date: string;
  status: string;
  exit_date: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface SupportNetworkRow {
  id: string;
  organization_id: string | null;
  created_by: string;
  network_name: string;
  network_type: string;
  description: string | null;
  region: string | null;
  zone: string | null;
  woreda: string | null;
  kebele: string | null;
  contact_phone: string | null;
  institution_id: string | null;
  status: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
  custom: Record<string, unknown>;
}

export interface SurveyAnswerRow {
  id: string;
  organization_id: string | null;
  created_by: string;
  response_id: string;
  question_id: string;
  value_text: string | null;
  value_number: number | null;
  value_options: string[];
  created_at: string;
  updated_at: string;
}

export interface SurveyQuestionRow {
  id: string;
  organization_id: string | null;
  created_by: string;
  template_id: string;
  code: string;
  label: string;
  help_text: string | null;
  question_type: string;
  options: string[];
  is_required: boolean;
  order_index: number;
  created_at: string;
  updated_at: string;
  min_value: number | null;
  max_value: number | null;
  show_if_code: string | null;
  show_if_value: string | null;
}

export interface SurveyResponseRow {
  id: string;
  organization_id: string | null;
  created_by: string;
  template_id: string;
  participant_id: string | null;
  enterprise_id: string | null;
  respondent_name: string | null;
  respondent_sex: "male" | "female" | null;
  age_group: string | null;
  is_youth: boolean;
  disability: boolean;
  region: string | null;
  zone: string | null;
  woreda: string | null;
  collected_on: string;
  enumerator: string | null;
  status: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
  kebele: string | null;
  client_ref: string | null;
  latitude: number | null;
  longitude: number | null;
  gps_accuracy_m: number | null;
  verified_by: string | null;
  verified_at: string | null;
  rejection_reason: string | null;
}

export interface SurveyTemplateRow {
  id: string;
  organization_id: string | null;
  created_by: string;
  title: string;
  description: string | null;
  survey_round: string;
  theme: string | null;
  status: string;
  start_date: string | null;
  end_date: string | null;
  target_sample: number;
  created_at: string;
  updated_at: string;
  custom: Record<string, unknown>;
  evaluation_id: string | null;
}

export interface TorRequestRow {
  id: string;
  organization_id: string | null;
  created_by: string;
  code: string;
  title: string;
  category: string;
  category_other: string | null;
  component: string | null;
  requesting_unit: string | null;
  prepared_by: string | null;
  requested_date: string;
  purpose: string | null;
  estimated_cost: number | null;
  currency: string;
  budget_line: string | null;
  review_status: string;
  submitted_at: string | null;
  reviewed_by: string | null;
  reviewed_on: string | null;
  reviewers: string | null;
  review_notes: string | null;
  approved_by: string | null;
  approved_on: string | null;
  planned_start_date: string | null;
  planned_end_date: string | null;
  actual_start_date: string | null;
  actual_end_date: string | null;
  completion_status: string;
  delay_reason: string | null;
  final_tor_link: string | null;
  notes: string | null;
  custom: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface TrainerRow {
  id: string;
  created_by: string;
  name: string;
  phone: string | null;
  partner_id: string | null;
  created_at: string;
  updated_at: string;
  organization_id: string | null;
  active: boolean;
  service_provider_id: string | null;
}

export interface TrainingAssessmentRow {
  id: string;
  created_by: string;
  training_event_id: string;
  participant_id: string;
  score: number | null;
  passed: boolean;
  assessed_on: string;
  assessed_by: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  organization_id: string | null;
}

export interface TrainingAttendanceRow {
  id: string;
  created_by: string;
  training_event_id: string;
  participant_id: string;
  attendance_date: string;
  created_at: string;
  updated_at: string;
  organization_id: string | null;
}

export interface TrainingCertificateRow {
  id: string;
  created_by: string;
  organization_id: string | null;
  training_event_id: string;
  participant_id: string;
  certificate_number: string;
  issued_on: string;
  issued_by: string | null;
  competency: string | null;
  status: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
  revocation_reason: string | null;
}

export interface TrainingEnrollmentRow {
  id: string;
  created_by: string;
  training_event_id: string;
  participant_id: string;
  created_at: string;
  updated_at: string;
  organization_id: string | null;
}

export interface TrainingEventRow {
  id: string;
  created_by: string;
  title: string;
  training_type: string | null;
  start_date: string | null;
  end_date: string | null;
  partner_id: string | null;
  target_participants: number | null;
  status: "planned" | "ongoing" | "completed" | "cancelled";
  created_at: string;
  updated_at: string;
  organization_id: string | null;
  region: string | null;
  zone: string | null;
  woreda: string | null;
  other_training_type: string | null;
  trainer_id: string | null;
  kebele: string | null;
  custom: Record<string, unknown>;
  programme_name: string | null;
  venue: string | null;
  title_id: string | null;
  category: string | null;
  category_other: string | null;
  sessions: number | null;
  duration_days: number | null;
  budget_code: string | null;
  lead_trainer_organisation: string | null;
  audience: string;
  value_chains: string[];
  service_provider_id: string | null;
  approval_status: string;
  approved_by: string | null;
  approved_at: string | null;
  approval_note: string | null;
}

export interface TrainingFaceCheckRow {
  id: string;
  training_event_id: string;
  participant_id: string;
  attendance_date: string;
  photo: string;
  latitude: number | null;
  longitude: number | null;
  captured_at: string;
  status: string;
  match_score: number | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  client_ref: string | null;
  organization_id: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface TrainingOtherTraineeRow {
  id: string;
  organization_id: string | null;
  created_by: string;
  training_event_id: string;
  trainee_kind: string;
  service_provider_id: string | null;
  user_id: string | null;
  full_name: string;
  sex: string;
  date_of_birth: string | null;
  age: number | null;
  disability: boolean;
  organisation: string | null;
  profession: string | null;
  education_level: string | null;
  phone: string | null;
  email: string | null;
  woreda: string | null;
  trainee_category: string;
  trainee_category_other: string | null;
  attended: boolean;
  sessions_attended: number | null;
  notes: string | null;
  custom: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface TrainingTitleRow {
  id: string;
  organization_id: string | null;
  created_by: string;
  title: string;
  training_type: string;
  other_training_type: string | null;
  category: string | null;
  value_chains: string[];
  description: string | null;
  status: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
  approved_by: string | null;
  approved_at: string | null;
  review_note: string | null;
  custom: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface UserRoleRow {
  id: string;
  user_id: string;
  role: string;
}

export interface UserRow {
  id: string;
  email: string;
  password_hash: string;
  full_name: string | null;
  email_confirmed_at: string | null;
  disabled: boolean;
  last_sign_in_at: string | null;
  created_at: string;
  updated_at: string;
  failed_login_attempts: number;
  locked_until: string | null;
}

export interface WorkEnablingServiceRow {
  id: string;
  organization_id: string | null;
  created_by: string;
  participant_id: string;
  woreda: string | null;
  enterprise_id: string | null;
  service_category: string;
  service_date: string;
  employment_type: string;
  service_provider_id: string | null;
  custom: Record<string, unknown>;
  created_at: string;
  updated_at: string;
  batch_id: string;
}

export interface WorkplanActivityRow {
  id: string;
  created_by: string;
  organization_id: string | null;
  indicator_id: string;
  title: string;
  description: string | null;
  region: string | null;
  zone: string | null;
  responsible: string | null;
  planned_start: string | null;
  planned_end: string | null;
  actual_start: string | null;
  actual_end: string | null;
  progress_percent: number;
  status: "not_started" | "in_progress" | "completed" | "delayed" | "cancelled";
  created_at: string;
  updated_at: string;
  custom: Record<string, unknown>;
  responsible_id: string | null;
  woreda: string | null;
  completion_review: string | null;
  completion_submitted_by: string | null;
  completion_reviewed_by: string | null;
  completion_reviewed_at: string | null;
  completion_review_note: string | null;
  activity_code: string | null;
  result_area: string | null;
  unit_of_measure: string | null;
  lop_target: number | null;
}

export interface WorkplanActivityPeriodRow {
  id: string;
  organization_id: string | null;
  created_by: string | null;
  activity_id: string;
  year: number;
  quarter: number | null;
  month: number | null;
  target: number | null;
  actual: number | null;
  female: number | null;
  male: number | null;
  pwd: number | null;
  target_female: number | null;
  target_male: number | null;
  target_pwd: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface YagActivityRow {
  id: string;
  organization_id: string | null;
  created_by: string;
  yag_group_id: string;
  activity_type: string;
  title: string | null;
  activity_date: string;
  location: string | null;
  components: string[];
  members_present: number;
  female_present: number;
  pwd_present: number;
  others_present: number;
  agenda: string | null;
  findings: string | null;
  youth_consulted: number;
  issues_identified: number;
  issues_referred: number;
  recommendations: string | null;
  recommendations_count: number;
  follow_up: string | null;
  minutes_link: string | null;
  status: string;
  custom: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface YagGroupRow {
  id: string;
  organization_id: string | null;
  created_by: string;
  code: string;
  name: string;
  programme: string;
  implementing_partner: string | null;
  region: string;
  zone: string | null;
  woreda: string | null;
  established_on: string | null;
  meeting_frequency: string | null;
  tor_adopted: boolean;
  focal_person_id: string | null;
  status: string;
  notes: string | null;
  custom: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface YagMemberRow {
  id: string;
  organization_id: string | null;
  created_by: string;
  yag_group_id: string;
  participant_id: string | null;
  full_name: string | null;
  sex: string | null;
  age: number | null;
  phone: string | null;
  pwd: boolean;
  displacement_status: string;
  region: string | null;
  zone: string | null;
  woreda: string | null;
  role: string;
  joined_on: string;
  left_on: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface YagReviewRow {
  id: string;
  organization_id: string | null;
  created_by: string;
  yag_group_id: string;
  period_start: string;
  period_end: string;
  review_date: string;
  meetings_planned: number | null;
  meetings_held: number | null;
  attendance_rate: number | null;
  guideline_compliance: string | null;
  reports_on_time: boolean | null;
  consultations_held: number | null;
  active_members_pct: number | null;
  stakeholder_meetings_attended: number | null;
  components_engaged: number | null;
  concerns_presented: number | null;
  field_visits_planned: number | null;
  field_visits_done: number | null;
  barriers_identified: number | null;
  issues_referred: number | null;
  recommendations_made: number | null;
  recommendations_responded: number | null;
  actions_agreed: number | null;
  actions_completed: number | null;
  improvements_verified: number | null;
  findings_communicated_pct: number | null;
  meetings_held_pct: number | null;
  field_visits_pct: number | null;
  issues_referred_pct: number | null;
  recommendations_responded_pct: number | null;
  actions_completed_pct: number | null;
  score_governance: number | null;
  score_participation: number | null;
  score_engagement: number | null;
  score_field_monitoring: number | null;
  score_accountability: number | null;
  strengths: string | null;
  challenges: string | null;
  recommendations: string | null;
  reviewed_by: string | null;
  notes: string | null;
  custom: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface YiwFollowUpRow {
  id: string;
  organization_id: string | null;
  created_by: string;
  youth_in_work_id: string;
  reporting_date: string;
  reporting_month: string | null;
  pathway: string;
  currently_working: boolean;
  not_working_reason: string | null;
  stopped_on: string | null;
  same_enterprise: boolean;
  monthly_income: number | null;
  employment_nature: string;
  employment_type: string;
  yiw_category: string;
  dw_honest_respected: boolean;
  dw_dignity: boolean;
  dw_satisfaction: boolean;
  created_at: string;
  updated_at: string;
}

export interface YouthInWorkRow {
  id: string;
  organization_id: string | null;
  created_by: string;
  participant_id: string;
  woreda: string | null;
  employment_type: string;
  enterprise_id: string | null;
  employer_institution_id: string | null;
  employer_name: string | null;
  verification_means: string | null;
  start_date: string;
  first_income_date: string | null;
  baseline_income: number;
  pathway: string;
  employment_nature: string;
  yiw_category: string;
  custom: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface YslaCycleRow {
  id: string;
  organization_id: string | null;
  group_id: string;
  cycle_number: number;
  start_date: string;
  share_price: number;
  share_out_date: string | null;
  share_out_amount: number | null;
  status: string;
  notes: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
  share_out_status: string | null;
  share_out_by: string | null;
  share_out_verified_by: string | null;
  share_out_verified_at: string | null;
  share_out_rejection_reason: string | null;
}

export interface YslaFollowUpRow {
  id: string;
  organization_id: string | null;
  group_id: string;
  animator_id: string | null;
  follow_up_date: string;
  services: string[];
  service_other: string | null;
  latitude: number | null;
  longitude: number | null;
  notes: string | null;
  client_ref: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface YslaGroupMemberRow {
  id: string;
  organization_id: string | null;
  group_id: string;
  participant_id: string;
  joined_date: string;
  created_at: string;
  created_by: string | null;
  role: string;
  status: string;
  exit_date: string | null;
  updated_at: string;
  enterprise_id: string | null;
}

export interface YslaGroupRow {
  id: string;
  organization_id: string | null;
  created_by: string | null;
  group_name: string;
  formation_date: string | null;
  region: string | null;
  zone: string | null;
  woreda: string | null;
  kebele: string | null;
  meeting_frequency: string | null;
  total_savings: number | null;
  total_loans: number | null;
  status: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
  members_total: number;
  members_female: number;
  members_youth: number;
  custom: Record<string, unknown>;
  linked_fsp_id: string | null;
  chairperson_id: string | null;
  secretary_id: string | null;
  treasurer_id: string | null;
  last_report_month: string | null;
  animator_id: string | null;
  enterprise_ids: string[];
  location_name: string | null;
  orientation_date: string | null;
  saving_start_date: string | null;
  meeting_day_time: string | null;
  meeting_place: string | null;
  social_fund_per_meeting: number | null;
  service_charge_pct: number | null;
}

export interface YslaReportRow {
  id: string;
  organization_id: string | null;
  group_id: string;
  cycle_id: string;
  report_month: string;
  savings_to_date: number;
  loans_out_count: number;
  loans_out_value: number;
  cash_in_box: number;
  social_fund: number;
  meetings_held: number;
  notes: string | null;
  status: string;
  verified_by: string | null;
  verified_at: string | null;
  rejection_reason: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
  animator_id: string | null;
  members_female: number | null;
  members_male: number | null;
  savings_this_month: number | null;
  social_fund_this_month: number | null;
  loans_given_count: number | null;
  loans_given_value: number | null;
  repayments_this_month: number | null;
  share_out_this_month: number | null;
  borrower_enterprise_ids: string[];
  loan_purpose: string | null;
}
