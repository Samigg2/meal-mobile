import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, View, type ScrollView } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { checkEnterpriseName, getEnterprise, getParticipantDetail, type EnterpriseInput } from "@/lib/data";
import type { EnterpriseRow } from "@/lib/types";
import type { WaitingPhoto, KeptPhoto } from "@/lib/photos";
import { EMAIL_RE, PHONE_RE, localPhone, todayISO } from "@/lib/participant-form";
import { useLookupOptions, useLookups } from "@/lib/reference";
import {
  changedValues,
  errorsFrom,
  makeRef,
  saveOrQueue,
  useEditRecord,
  useLiveErrors,
  useQueuedPayload,
  type EditPayload,
  type Errors,
} from "@/lib/field-form";
import {
  FormCard,
  FormScreen,
  FormStep,
  GpsField,
  PhotoField,
  PlaceFields,
  SavedNotice,
  type GpsPoint,
} from "@/components/field-form";
import { PeoplePicker, type PickedNames } from "@/components/people-picker";
import { DateField } from "@/components/date-picker";
import { Badge, ChoiceRow, EmptyState, ErrorText, Field, Loading, Select, Text, Toggle } from "@/components/ui";
import { CAPITAL_PARTS, capitalError, capitalPayload, capitalTotal, type CapitalForm } from "@/lib/enterprise-capital";
import { colors, spacing } from "@/lib/theme";

/**
 * DMIS form F02A (Enterprise registration), the same questions, order and
 * rules as the web's enterprises.new.tsx (2026-11-28). Opened from a
 * participant it starts with them as the lead; opened with `edit` it is the
 * same form saving a change (members are changed on the web's Members card).
 */

const TIN_STATUS = "formal";
const TIN_RE = /^\d{10}$/;
const MAX_MONEY = 1e13;

const REGISTRATION_STATUS_HELP =
  "Formal: TIN and business licence. Semi-formal: acknowledgement certificate. Informal: neither.";
const EMPLOYMENT_PROFILE_HELP =
  "New: a new business. Re-entry: started again after stopping. Additional: another business added. Improved: the same business, made better.";
const PATHWAY_HELP = "Pathway 1: new enterprises. Pathway 2A and 2B: to be filled.";
const CAPITAL_PART_HELP: Partial<Record<string, string>> = {
  capital_own: "Cash plus materials, priced in ETB (e.g. 2 sheep = 8,000).",
  capital_in_kind: "Tools, animals or land given, priced in ETB.",
};

/** How many members (the lead included) each size takes (2026-11-26, the government table). */
const SIZE_RANGE: Record<string, { min: number; max: number; text: string }> = {
  micro: { min: 2, max: 10, text: "Micro takes 2 to 10 members" },
  small: { min: 11, max: 50, text: "Small takes 11 to 50 members" },
  medium: { min: 51, max: 100, text: "Medium takes 51 to 100 members" },
};

/** The certificate each registration status carries (the web's certificateFor). */
function certificateFor(status: string): "business_licence" | "acknowledgement_certificate" | null {
  if (status === TIN_STATUS) return "business_licence";
  if (status === "semi_formal") return "acknowledgement_certificate";
  return null;
}
/** New and Re-entry are new enterprises; Additional and Improved existing ones (2026-11-26). */
const isNewProfile = (p: string) => p === "new" || p === "re_entry";

/**
 * The employment profiles each RAYEE II pathway takes (SNV, Jacob,
 * 2026-11-30), as the API: Pathway 1 new enterprises only; 2A and 2B
 * existing ones; Pathway 3 any.
 */
const PATHWAY_PROFILES: Record<string, readonly string[]> = {
  pathway_1: ["new", "re_entry"],
  pathway_2a: ["additional", "improved"],
  pathway_2b: ["additional", "improved"],
  pathway_3: ["new", "re_entry", "additional", "improved"],
};

/** The lists whose "Other" says which (SNV, 2026-11-30, backend 0160): field and noun. */
const OTHER_SPECIFY = [
  ["ownership_type", "enterprise type"],
  ["premises", "premises"],
  ["formation", "formation"],
] as const;
type OtherKey = (typeof OTHER_SPECIFY)[number][0];
const otherPayload = (f: Pick<Form, OtherKey | `${OtherKey}_other`>) =>
  Object.fromEntries(
    OTHER_SPECIFY.map(([k]) => [`${k}_other`, f[k] === "other" ? f[`${k}_other`].trim() || null : null]),
  );
const isExistingProfile = (p: string) => p === "additional" || p === "improved";

const YES_NO = [
  { label: "Yes", value: "true" as const },
  { label: "No", value: "false" as const },
];
const STATUSES = [
  { label: "Active", value: "active" },
  { label: "Not active", value: "inactive" },
];

type YesNo = "" | "true" | "false";

/** The form as it is filled; kept with a waiting enterprise (`_form`) to open it again from Sync. */
type Form = CapitalForm & {
  enterprise_name: string;
  registration_status: string;
  tin_number: string;
  established_date: string;
  has_bylaw: YesNo;
  has_business_plan: YesNo;
  status: string;
  ownership_type: string;
  premises: string;
  formation: string;
  premises_other: string;
  ownership_type_other: string;
  formation_other: string;
  supported_by: string;
  supported_by_other: string;
  started_business: YesNo;
  business_start_date: string;
  baseline_revenue: string;
  employment_profile: string;
  rayee_pathway: string;
  yiw_pathway: string;
  existing_business_type: string;
  value_chain: string;
  value_chain_function: string;
  sub_business_types: string[];
  owner: string;
  enterprise_size: string;
  member_ids: string[];
  hired_ids: string[];
  is_model: YesNo;
  in_eysla: YesNo;
  clustering_name: string;
  contact: string;
  contact_role: string;
  /** The names of everyone picked (lead, members, hired, contact). */
  names: PickedNames;
  phone: string;
  email: string;
  region: string;
  zone: string;
  woreda: string;
  kebele: string;
  gps: GpsPoint | null;
  certificate: KeptPhoto | null;
};

const EMPTY: Form = {
  enterprise_name: "",
  registration_status: "",
  tin_number: "",
  established_date: "",
  has_bylaw: "",
  has_business_plan: "",
  status: "active",
  ownership_type: "",
  premises: "",
  formation: "",
  premises_other: "",
  ownership_type_other: "",
  formation_other: "",
  supported_by: "",
  supported_by_other: "",
  started_business: "",
  business_start_date: "",
  capital_own: "",
  capital_loan: "",
  capital_grant: "",
  capital_in_kind: "",
  capital_other: "",
  baseline_revenue: "",
  employment_profile: "",
  rayee_pathway: "",
  yiw_pathway: "",
  existing_business_type: "",
  value_chain: "",
  value_chain_function: "",
  sub_business_types: [],
  owner: "",
  enterprise_size: "",
  member_ids: [],
  hired_ids: [],
  is_model: "",
  // Most are not in one (2026-11-26, the user).
  in_eysla: "false",
  clustering_name: "",
  contact: "",
  contact_role: "",
  names: {},
  phone: "",
  email: "",
  region: "",
  zone: "",
  woreda: "",
  kebele: "",
  gps: null,
  certificate: null,
};

/** A waiting enterprise: the request body, the form it came from, and the certificate photo. */
type QueuedEnterprise = EnterpriseInput & {
  _owner_name?: string;
  _form?: Form;
  _photos?: Omit<WaitingPhoto, "recordId">[];
};

const yesNoOf = (v: boolean | null | undefined): YesNo => (v === true ? "true" : v === false ? "false" : "");
const boolOf = (v: YesNo) => (v === "" ? null : v === "true");
const textOrNull = (v: string) => v.trim() || null;
const str = (v: unknown) => (v == null ? "" : String(v));
const amount = (v: string): number | null => {
  const t = v.replace(/,/g, "").trim();
  return t === "" || !Number.isFinite(Number(t)) ? null : Number(t);
};
const moneyText = (v: unknown) => (v == null || v === "" ? "" : String(Number(v)));

/** A stored enterprise as the form edits it. */
function rowToForm(r: EnterpriseRow & Record<string, unknown>): Form {
  const names: PickedNames = {};
  if (r.owner_participant_id) names[r.owner_participant_id] = r.owner_name ?? "Lead";
  if (r.contact_participant_id) names[String(r.contact_participant_id)] = "Contact person (saved)";
  return {
    ...EMPTY,
    enterprise_name: r.enterprise_name,
    registration_status: str(r.registration_status),
    tin_number: str(r.tin_number),
    established_date: str(r.established_date).slice(0, 10),
    has_bylaw: yesNoOf(r.has_bylaw as boolean | null),
    has_business_plan: yesNoOf(r.has_business_plan as boolean | null),
    status: str(r.status) || "active",
    ownership_type: str(r.ownership_type),
    premises: str(r.premises),
    formation: str(r.formation),
    premises_other: str(r.premises_other),
    ownership_type_other: str(r.ownership_type_other),
    formation_other: str(r.formation_other),
    supported_by: str(r.supported_by),
    supported_by_other: str(r.supported_by_other),
    started_business: yesNoOf(r.started_business as boolean | null),
    business_start_date: str(r.business_start_date).slice(0, 10),
    ...Object.fromEntries(CAPITAL_PARTS.map((p) => [p.name, moneyText(r[p.name])])),
    baseline_revenue: moneyText(r.baseline_revenue),
    employment_profile: str(r.employment_profile),
    rayee_pathway: str(r.rayee_pathway),
    yiw_pathway: str(r.yiw_pathway),
    existing_business_type: str(r.existing_business_type),
    value_chain: str(r.value_chain),
    value_chain_function: str(r.value_chain_function),
    sub_business_types: Array.isArray(r.sub_business_types) ? r.sub_business_types.map(String) : [],
    owner: str(r.owner_participant_id),
    enterprise_size: str(r.enterprise_size),
    is_model: yesNoOf(r.is_model as boolean | null),
    in_eysla: yesNoOf(r.in_eysla as boolean | null),
    clustering_name: str(r.clustering_name),
    contact: str(r.contact_participant_id),
    contact_role: str(r.contact_role),
    names,
    phone: localPhone(r.phone),
    email: str(r.email),
    region: str(r.region),
    zone: str(r.zone),
    woreda: str(r.woreda),
    kebele: str(r.kebele),
    gps:
      r.latitude != null && r.longitude != null
        ? { latitude: Number(r.latitude), longitude: Number(r.longitude), accuracy: 0 }
        : null,
  } as Form;
}

/** What a change sends (the generic records route): the F02A fields an edit may change. */
function editValues(f: Form): Record<string, unknown> {
  const existing = isExistingProfile(f.employment_profile);
  const started = f.started_business === "true";
  return {
    enterprise_name: f.enterprise_name.trim(),
    registration_status: f.registration_status,
    tin_number: f.registration_status === TIN_STATUS ? f.tin_number.trim() : null,
    established_date: f.established_date,
    has_bylaw: boolOf(f.has_bylaw),
    has_business_plan: boolOf(f.has_business_plan),
    ownership_type: textOrNull(f.ownership_type),
    premises: textOrNull(f.premises),
    formation: textOrNull(f.formation),
    // "Other" says which (SNV, 2026-11-30, backend 0160).
    ...otherPayload(f),
    supported_by: textOrNull(f.supported_by),
    supported_by_other: f.supported_by === "other" ? textOrNull(f.supported_by_other) : null,
    started_business: boolOf(f.started_business),
    business_start_date: started ? f.business_start_date || null : null,
    ...capitalPayload(f),
    baseline_revenue: amount(f.baseline_revenue),
    employment_profile: textOrNull(f.employment_profile),
    rayee_pathway: textOrNull(f.rayee_pathway),
    yiw_pathway: textOrNull(f.yiw_pathway),
    existing_business_type: existing ? textOrNull(f.existing_business_type) : null,
    value_chain: textOrNull(f.value_chain),
    value_chain_function: textOrNull(f.value_chain_function),
    sub_business_types: f.sub_business_types,
    owner_participant_id: f.owner || null,
    is_model: boolOf(f.is_model),
    in_eysla: boolOf(f.in_eysla),
    clustering_name: f.in_eysla === "true" ? null : textOrNull(f.clustering_name),
    contact_participant_id: f.contact || null,
    contact_role: textOrNull(f.contact_role),
    phone: f.phone.replace(/[\s-]/g, ""),
    email: textOrNull(f.email),
    region: f.region,
    zone: f.zone.trim(),
    woreda: f.woreda.trim(),
    kebele: textOrNull(f.kebele),
    latitude: f.gps?.latitude ?? null,
    longitude: f.gps?.longitude ?? null,
  };
}

/** A waiting enterprise from before this form (no `_form`): what it had, the rest asked again. */
function formFromOldPayload(p: QueuedEnterprise): Form {
  return {
    ...EMPTY,
    enterprise_name: p.enterprise_name ?? "",
    registration_status: p.registration_status ?? "",
    tin_number: p.tin_number ?? "",
    established_date: p.established_date ?? "",
    owner: p.owner_participant_id ?? "",
    names: p.owner_participant_id ? { [p.owner_participant_id]: p._owner_name ?? "Lead" } : {},
    phone: p.phone ?? "",
    email: p.email ?? "",
    region: p.region ?? "",
    zone: p.zone ?? "",
    woreda: p.woreda ?? "",
    kebele: p.kebele ?? "",
    started_business: yesNoOf(p.started_business),
    business_start_date: p.business_start_date ?? "",
    gps: p.latitude != null && p.longitude != null ? { latitude: p.latitude, longitude: p.longitude, accuracy: 0 } : null,
  };
}

export default function NewEnterprise() {
  const { owner, ownerName } = useLocalSearchParams<{ owner?: string; ownerName?: string }>();
  const edit = useEditRecord<EnterpriseRow>(getEnterprise, "enterprise");
  const queued = useQueuedPayload<QueuedEnterprise>();
  if (!queued.ready || !edit.ready) return <Loading />;
  if (edit.editing) {
    if (!edit.row)
      return <EmptyState title="Could not load the enterprise" message={edit.loadError ?? "Try again."} />;
    return (
      <EnterpriseForm
        initial={rowToForm(edit.row as EnterpriseRow & Record<string, unknown>)}
        queuedId={edit.queuedId}
        change={{ id: edit.id!, before: edit.before! }}
      />
    );
  }
  const waiting = queued.payload;
  const initial: Form = waiting
    ? (waiting._form ?? formFromOldPayload(waiting))
    : owner
      ? { ...EMPTY, owner, names: { [owner]: ownerName || "Lead" } }
      : EMPTY;
  return <EnterpriseForm initial={initial} clientRef={waiting?.client_ref} queuedId={queued.queuedId} />;
}

function EnterpriseForm({
  initial,
  clientRef: initialRef,
  queuedId,
  change,
}: {
  initial: Form;
  clientRef?: string;
  queuedId?: string;
  /** Set when this is a change to an existing enterprise (the id, and the record as it was). */
  change?: { id: string; before: EnterpriseRow };
}) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const scroll = useRef<ScrollView>(null);
  const [form, setForm] = useState<Form>(initial);
  const [clientRef] = useState(() => initialRef ?? makeRef());
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState<"sent" | "queued" | null>(null);
  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((p) => ({ ...p, [key]: value }));

  const { data: lookups } = useLookups();
  const subTypes = useLookupOptions("enterprises.sub_business_types");
  const registrationStatuses = useLookupOptions("enterprises.registration_status");
  const sizes = useLookupOptions("enterprises.enterprise_size");
  const listOf = {
    ownership_type: useLookupOptions("enterprises.ownership_type"),
    premises: useLookupOptions("enterprises.premises"),
    formation: useLookupOptions("enterprises.formation"),
    supported_by: useLookupOptions("enterprises.supported_by"),
    employment_profile: useLookupOptions("enterprises.employment_profile"),
    rayee_pathway: useLookupOptions("enterprises.rayee_pathway"),
    yiw_pathway: useLookupOptions("enterprises.yiw_pathway"),
    existing_business_type: useLookupOptions("enterprises.existing_business_type"),
    value_chain: useLookupOptions("enterprises.value_chain"),
    value_chain_function: useLookupOptions("enterprises.value_chain_function"),
    contact_role: useLookupOptions("enterprises.contact_role"),
  };
  /** The value chain a sub business type sits under (0140), or null for any. */
  const chainOf = useMemo(() => {
    const map = new Map((lookups?.["enterprises.sub_business_types"] ?? []).map((v) => [v.code, v.parent_code]));
    return (code: string) => map.get(code) ?? null;
  }, [lookups]);
  const shownSubTypes = form.value_chain
    ? subTypes.filter((o) => {
        const chain = chainOf(o.value);
        return !chain || chain === form.value_chain;
      })
    : subTypes;

  // Opened from a participant: the business is usually where the lead lives (as on the web).
  const lead = useQuery({
    queryKey: ["participant-detail", initial.owner],
    queryFn: () => getParticipantDetail(initial.owner),
    enabled: !change && !!initial.owner && !initial.region,
  });
  // Filled once, while rendering (React's way to adjust state from what was just read).
  const [prefilled, setPrefilled] = useState(false);
  const leadRow = lead.data?.participant;
  if (leadRow && !prefilled) {
    setPrefilled(true);
    setForm((prev) => ({
      ...prev,
      region: prev.region || leadRow.region || "",
      zone: prev.zone || leadRow.zone || "",
      woreda: prev.woreda || leadRow.woreda || "",
      kebele: prev.kebele || leadRow.kebele || "",
      phone: prev.phone || localPhone(leadRow.phone),
      email: prev.email || leadRow.email || "",
    }));
  }

  // Another enterprise with this name: a warning, saving still works (2026-11-20);
  // the same name in the same woreda waits as Pending (2026-11-24).
  const [nameTerm, setNameTerm] = useState(form.enterprise_name.trim());
  useEffect(() => {
    const timer = setTimeout(() => setNameTerm(form.enterprise_name.trim()), 400);
    return () => clearTimeout(timer);
  }, [form.enterprise_name]);
  const checkName = nameTerm.length >= 2 && !(change && nameTerm === change.before.enterprise_name);
  const nameCheck = useQuery({
    queryKey: ["enterprise-name-check", nameTerm, form.woreda],
    enabled: checkName,
    // Offline or refused: no warning; the server checks again on save.
    queryFn: () => checkEnterpriseName(nameTerm, form.woreda || undefined).catch(() => ({ clash: null })),
  });
  const sameName = checkName ? (nameCheck.data?.clash ?? null) : null;

  const certificateKind = certificateFor(form.registration_status);
  const newEnterprise = isNewProfile(form.employment_profile);
  const existingEnterprise = isExistingProfile(form.employment_profile);
  // The pathway limits the profiles offered (SNV, 2026-12-01).
  const profileOptions = PATHWAY_PROFILES[form.rayee_pathway]
    ? listOf.employment_profile.filter((o) => PATHWAY_PROFILES[form.rayee_pathway].includes(o.value))
    : listOf.employment_profile;
  // The contact person is the leader or a member, with the phone they registered.
  const [phones, setPhones] = useState<Record<string, string>>({});
  const rememberPhone = (p: { id: string; phone?: string | null }) =>
    setPhones((prev) => (p.phone ? { ...prev, [p.id]: p.phone } : prev));
  const contactOptions = [form.owner, ...form.member_ids.filter((m) => m !== form.owner)]
    .filter(Boolean)
    .map((id) => ({ value: id, label: `${form.names[id] ?? "Participant"}${id === form.owner ? " (Leader)" : ""}` }));
  const sizeRange = SIZE_RANGE[form.enterprise_size];
  const members = form.member_ids.filter((id) => id !== form.owner);
  const memberCount = members.length + (form.owner ? 1 : 0);
  const total = capitalTotal(form);
  const cleanPhone = form.phone.replace(/[\s-]/g, "");

  // The web's rules and words (enterprises.new.tsx), checked while filling and on Save.
  const live = useLiveErrors(() => {
    const found: Errors = {};
    const need = (key: keyof Form, message: string) => {
      const v = form[key];
      if (typeof v === "string" && !v.trim()) found[key] = message;
    };
    const money = (key: string, label: string, raw: string) => {
      const t = raw.replace(/,/g, "").trim();
      if (t === "") return;
      if (!Number.isFinite(Number(t)) || Number(t) < 0) found[key] = `${label} must be a number, 0 or more`;
      else if (Number(t) > MAX_MONEY) found[key] = `${label} is too large`;
    };
    need("enterprise_name", "Enterprise name is required");
    need("registration_status", "Registration status is required");
    if (form.registration_status === TIN_STATUS && !TIN_RE.test(form.tin_number.trim()))
      found.tin_number = "The TIN must be exactly 10 digits";
    if (!form.established_date) found.established_date = "Establishment date is required";
    else if (form.established_date > todayISO()) found.established_date = "Establishment date cannot be in the future";
    if (!form.has_bylaw) found.has_bylaw = "Bylaw is required";
    if (!form.has_business_plan) found.has_business_plan = "Business plan is required";
    if (!change && certificateKind && !form.certificate)
      found.certificate =
        certificateKind === "business_licence" ? "Add the business licence" : "Add the acknowledgement certificate";

    need("supported_by", "Establishment supported by is required");
    if (form.supported_by === "other") need("supported_by_other", "Say who supported it");
    for (const [k, noun] of OTHER_SPECIFY) if (form[k] === "other") need(`${k}_other`, `Say which ${noun}`);
    // The pathway decides the employment profile (SNV, 2026-11-30).
    const allowed = PATHWAY_PROFILES[form.rayee_pathway];
    if (allowed && form.employment_profile && !allowed.includes(form.employment_profile))
      found.employment_profile =
        form.rayee_pathway === "pathway_1"
          ? "Pathway 1 is for a New or Re-entry enterprise"
          : "Pathways 2A and 2B are for an Additional or Improved enterprise";
    if (form.rayee_pathway === "pathway_1" && form.baseline_revenue.trim() !== "" && Number(form.baseline_revenue) !== 0)
      found.baseline_revenue = "On Pathway 1 the revenue is 0 (a new business)";
    // The contact person is the leader or a member (SNV, 2026-12-01).
    if (form.contact && form.contact !== form.owner && !form.member_ids.includes(form.contact))
      found.contact = "The contact person is the leader or one of the members";
    if (form.started_business === "true") {
      if (!form.business_start_date) found.business_start_date = "Business start date is required";
      else if (form.business_start_date > todayISO())
        found.business_start_date = "The business start date cannot be in the future";
    }
    const capitalIssue = capitalError(form);
    if (capitalIssue) found[capitalIssue.field] = capitalIssue.message;
    money("baseline_revenue", "Revenue of the last 12 months", form.baseline_revenue);
    need("employment_profile", "Employment profile is required");
    need("rayee_pathway", "RAYEE II pathway is required");
    need("yiw_pathway", "Youth in Work pathway is required");
    need("value_chain_function", "Value chain function is required");
    if (form.sub_business_types.length === 0) found.sub_business_types = "Choose at least one sub business type";

    if (!change) {
      if (!form.owner) found.owner = "Choose the participant who leads the enterprise";
      need("enterprise_size", "Enterprise size is required");
      if (sizeRange && (memberCount < sizeRange.min || memberCount > sizeRange.max))
        found.member_ids = `${sizeRange.text}: ${memberCount} with the lead`;
    }
    if (!PHONE_RE.test(cleanPhone)) found.phone = "Enter an Ethiopian phone number, like 0912345678 or +251912345678";
    if (form.email.trim() && !EMAIL_RE.test(form.email.trim())) found.email = "Enter a valid email address";
    need("region", "Region is required");
    need("zone", "Zone is required");
    need("woreda", "Woreda is required");
    return found;
  });
  const { errors } = live;
  const touch = live.touch;

  async function handleSave() {
    if (!live.submit()) {
      scroll.current?.scrollTo({ y: 0, animated: true });
      return;
    }
    setSaving(true);
    try {
      if (change) {
        const values = changedValues(editValues(rowToForm(change.before as EnterpriseRow & Record<string, unknown>)), editValues(form));
        if (Object.keys(values).length === 0) {
          router.back();
          return;
        }
        const body: EditPayload<EnterpriseRow, { values: Record<string, unknown>; expected_updated_at?: string }> = {
          values,
          // As this form saw it: a change made since (while this waited offline) is refused, not overwritten.
          expected_updated_at: change.before.updated_at,
          _target: change.id,
          _before: change.before,
          _after: values as Partial<EnterpriseRow>,
        };
        const sent = await saveOrQueue({
          kind: "enterprise_edit",
          label: `Change to ${change.before.enterprise_name}`,
          payload: body,
          queuedId,
        });
        await queryClient.invalidateQueries({ queryKey: ["enterprise", change.id] });
        await queryClient.invalidateQueries({ queryKey: ["enterprises"] });
        if (sent === "sent") router.back();
        else setDone("queued");
        return;
      }
      const started = form.started_business === "true";
      const payload: QueuedEnterprise = {
        enterprise_name: form.enterprise_name.trim(),
        owner_participant_id: form.owner,
        region: form.region,
        zone: form.zone.trim(),
        woreda: form.woreda.trim(),
        kebele: form.kebele.trim() || undefined,
        phone: cleanPhone,
        email: form.email.trim() || undefined,
        status: form.status as EnterpriseInput["status"],
        registration_status: form.registration_status,
        tin_number: form.registration_status === TIN_STATUS ? form.tin_number.trim() : undefined,
        established_date: form.established_date,
        latitude: form.gps?.latitude,
        longitude: form.gps?.longitude,
        enterprise_size: form.enterprise_size,
        has_bylaw: form.has_bylaw === "true",
        has_business_plan: form.has_business_plan === "true",
        has_certificate: !!certificateKind,
        certificate_kind: certificateKind,
        premises: textOrNull(form.premises),
        ownership_type: textOrNull(form.ownership_type),
        formation: textOrNull(form.formation),
        ...otherPayload(form),
        supported_by: form.supported_by,
        supported_by_other: form.supported_by === "other" ? form.supported_by_other.trim() : null,
        started_business: boolOf(form.started_business),
        business_start_date: started ? form.business_start_date : null,
        ...capitalPayload(form),
        baseline_revenue: amount(form.baseline_revenue),
        rayee_pathway: form.rayee_pathway,
        employment_profile: form.employment_profile,
        yiw_pathway: form.yiw_pathway,
        // F02A-28: an existing enterprise only (Additional or Improved, 2026-11-26).
        existing_business_type: existingEnterprise ? textOrNull(form.existing_business_type) : null,
        value_chain: textOrNull(form.value_chain),
        sub_business_types: form.sub_business_types,
        value_chain_function: form.value_chain_function,
        member_ids: members,
        // Worked out by the API from the hired participants (0142, 0160).
        hired_ids: form.hired_ids.filter((id) => id !== form.owner && !members.includes(id)),
        contact_participant_id: form.contact || null,
        contact_role: textOrNull(form.contact_role),
        in_eysla: boolOf(form.in_eysla),
        clustering_name: form.in_eysla === "true" ? null : textOrNull(form.clustering_name),
        is_model: boolOf(form.is_model),
        client_ref: clientRef,
        _owner_name: form.names[form.owner],
        _form: form,
        _photos:
          certificateKind && form.certificate
            ? [{ module: "enterprises", document_type: "enterprise_certificate", ...form.certificate }]
            : undefined,
      };
      const leadName = form.names[form.owner];
      const result = await saveOrQueue({
        kind: "enterprise",
        label: `Enterprise — ${payload.enterprise_name}${leadName ? ` (${leadName})` : ""}`,
        payload,
        queuedId,
      });
      if (result === "sent") {
        await queryClient.invalidateQueries({ queryKey: ["participant-detail", form.owner] });
        await queryClient.invalidateQueries({ queryKey: ["enterprises"] });
      }
      setDone(result);
    } catch (err) {
      live.setServer(errorsFrom(err, "Could not save the enterprise"));
      scroll.current?.scrollTo({ y: 0, animated: true });
    } finally {
      setSaving(false);
    }
  }

  if (done) return <SavedNotice queued={done === "queued"} what={change ? "change" : "enterprise"} another={!change} />;

  /** A single choice from Reference data. */
  // "Other, please specify" under a list's Other (SNV, 2026-11-30, backend 0160).
  const otherBox = (key: OtherKey) =>
    form[key] === "other" ? (
      <Field
        label="Other, please specify"
        required
        value={form[`${key}_other`]}
        onChangeText={(v) => set(`${key}_other`, v)}
        onBlur={() => touch(`${key}_other`)}
        maxLength={200}
        error={errors[`${key}_other`]}
      />
    ) : null;
  const pick = (
    key: keyof typeof listOf,
    label: string,
    opts: { required?: boolean; hint?: string; onChange?: (v: string) => void } = {},
  ) => (
    <Select
      label={label}
      required={opts.required}
      value={(form[key] as string) || undefined}
      options={listOf[key]}
      onChange={(v) => {
        if (opts.onChange) opts.onChange(v);
        else set(key, v as never);
        touch(key);
      }}
      placeholder="Select"
      hint={opts.hint}
      error={errors[key]}
    />
  );
  const yesNo = (key: "has_bylaw" | "has_business_plan" | "started_business" | "is_model" | "in_eysla", label: string, required = false, onChange?: (v: YesNo) => void) => (
    <ChoiceRow<"true" | "false">
      label={label}
      required={required}
      value={form[key] || undefined}
      options={YES_NO}
      onChange={(v) => {
        if (onChange) onChange(v);
        else set(key, v);
        touch(key);
      }}
      error={errors[key]}
    />
  );
  const number = (key: keyof Form, label: string, opts: { hint?: string; required?: boolean; money?: boolean; locked?: boolean } = {}) => (
    <Field
      label={label}
      required={opts.required}
      value={form[key] as string}
      onChangeText={(v) => set(key, v.replace(opts.money ? /[^\d.]/g : /\D/g, "") as never)}
      onBlur={() => touch(key)}
      keyboardType={opts.money ? "decimal-pad" : "number-pad"}
      editable={!opts.locked}
      hint={opts.hint}
      error={errors[key]}
    />
  );

  return (
    <FormScreen
      ref={scroll}
      error={errors.form}
      saveTitle={change ? "Save changes" : "Save the enterprise"}
      saving={saving}
      onSave={() => void handleSave()}
      steps={{
        titles: ["Identification", "Classification", "Leadership", "Location"],
        fields: [
          ["enterprise_name", "registration_status", "tin_number", "established_date", "has_bylaw", "has_business_plan", "certificate"],
          [
            "supported_by",
            "supported_by_other",
            "business_start_date",
            ...CAPITAL_PARTS.map((p) => p.name),
            "employment_profile",
            "ownership_type_other",
            "premises_other",
            "formation_other",
            "baseline_revenue",
            "rayee_pathway",
            "yiw_pathway",
            "value_chain_function",
            "sub_business_types",
          ],
          ["owner", "enterprise_size", "member_ids", "contact", "phone", "email"],
          ["region", "zone", "woreda", "status", "is_model"],
        ],
        check: live.checkStep,
        errors,
      }}
    >
      <FormStep index={0}>
        <FormCard title="Identification" hint="DMIS form F02A.">
          <Field
            label="Enterprise name"
            required
            value={form.enterprise_name}
            onChangeText={(v) => set("enterprise_name", v)}
            onBlur={() => touch("enterprise_name")}
            maxLength={200}
            error={errors.enterprise_name}
          />
          {sameName ? (
            <Text style={styles.warn}>
              {sameName.same_woreda
                ? `An enterprise called "${sameName.enterprise_name}" is already registered in ${sameName.woreda ?? "this woreda"}. You can still save; it will wait as Pending until a second person approves it.`
                : `An enterprise called "${sameName.enterprise_name}"${sameName.woreda ? ` (${sameName.woreda})` : ""} is already registered. Check it is not the same one; you can still save.`}
            </Text>
          ) : null}
          <Select
            label="Registration status"
            required
            value={form.registration_status || undefined}
            options={registrationStatuses}
            onChange={(v) => {
              // Another status needs another certificate.
              setForm((p) => ({
                ...p,
                registration_status: v,
                tin_number: v === TIN_STATUS ? p.tin_number : "",
                certificate: certificateFor(v) === certificateFor(p.registration_status) ? p.certificate : null,
              }));
              touch("registration_status");
            }}
            placeholder="Select status"
            hint={REGISTRATION_STATUS_HELP}
            error={errors.registration_status}
          />
          {form.registration_status === TIN_STATUS ? (
            <Field
              label="TIN Number"
              required
              value={form.tin_number}
              onChangeText={(v) => set("tin_number", v.replace(/\D/g, "").slice(0, 10))}
              onBlur={() => touch("tin_number")}
              keyboardType="number-pad"
              maxLength={10}
              placeholder="e.g. 0012345678"
              hint="The 10-digit TIN."
              error={errors.tin_number}
            />
          ) : null}
          <DateField
            label="Establishment date (EC)"
            calendar="ethiopian"
            required
            value={form.established_date}
            onChange={(v) => {
              set("established_date", v);
              touch("established_date");
            }}
            max={todayISO()}
            error={errors.established_date}
          />
          {yesNo("has_bylaw", "Has a bylaw?", true)}
          {yesNo("has_business_plan", "Has a business plan?", true)}
          {form.has_bylaw === "false" || form.has_business_plan === "false" ? (
            <Text style={styles.warn}>No bylaw or business plan yet: it can be saved, and shows as a warning.</Text>
          ) : null}
          {certificateKind && !change ? (
            <PhotoField
              label={certificateKind === "business_licence" ? "Business licence" : "Acknowledgement certificate"}
              required
              hint="A clear photo of it. With no connection it waits on this phone, encrypted, and goes with the enterprise."
              value={form.certificate}
              onChange={(photo) => {
                set("certificate", photo);
                touch("certificate");
              }}
              error={errors.certificate}
            />
          ) : null}
        </FormCard>
      </FormStep>

      <FormStep index={1}>
        <FormCard title="Classification">
          {pick("ownership_type", "Enterprise type")}
          {otherBox("ownership_type")}
          {pick("premises", "Premises")}
          {otherBox("premises")}
          {pick("formation", "Formation")}
          {otherBox("formation")}
          {/* Pathway first, then the profile it allows (SNV, does.txt 2026-12-01). */}
          {pick("rayee_pathway", "RAYEE II pathway", {
            required: true,
            hint: PATHWAY_HELP,
            onChange: (v) =>
              setForm((p) => ({
                ...p,
                rayee_pathway: v,
                // A profile this pathway does not take is chosen again.
                employment_profile: PATHWAY_PROFILES[v]?.includes(p.employment_profile) ? p.employment_profile : "",
                // Pathway 1: Youth in Work starts as Primary (changeable); revenue 0, locked.
                yiw_pathway: v === "pathway_1" ? "primary" : p.yiw_pathway,
                baseline_revenue: v === "pathway_1" ? "0" : p.rayee_pathway === "pathway_1" ? "" : p.baseline_revenue,
              })),
          })}
          <Select
            label="Employment profile"
            required
            value={form.employment_profile || undefined}
            options={profileOptions}
            onChange={(v) => {
              setForm((p) => ({
                ...p,
                employment_profile: v,
                // New and Re-entry have no existing business type.
                existing_business_type: isNewProfile(v) ? "" : p.existing_business_type,
              }));
              touch("employment_profile");
            }}
            placeholder={form.rayee_pathway ? "Select" : "Choose the pathway first"}
            hint={EMPLOYMENT_PROFILE_HELP}
            error={errors.employment_profile}
          />
          {pick("supported_by", "Establishment supported by", {
            required: true,
            onChange: (v) =>
              setForm((p) => ({ ...p, supported_by: v, supported_by_other: v === "other" ? p.supported_by_other : "" })),
          })}
          {form.supported_by === "other" ? (
            <Field
              label="Other, please specify"
              required
              value={form.supported_by_other}
              onChangeText={(v) => set("supported_by_other", v)}
              onBlur={() => touch("supported_by_other")}
              maxLength={200}
              error={errors.supported_by_other}
            />
          ) : null}
          {yesNo("started_business", "Started the business?", false, (v) =>
            setForm((p) => ({ ...p, started_business: v, business_start_date: v === "true" ? p.business_start_date : "" })),
          )}
          {form.started_business === "true" ? (
            <DateField
              label="Business start date (EC)"
              calendar="ethiopian"
              required
              value={form.business_start_date}
              onChange={(v) => {
                set("business_start_date", v);
                touch("business_start_date");
              }}
              max={todayISO()}
              error={errors.business_start_date}
            />
          ) : null}
          {CAPITAL_PARTS.map((p) => (
            <Fragment key={p.name}>{number(p.name, `${p.label} (ETB)`, { money: true, hint: CAPITAL_PART_HELP[p.name] })}</Fragment>
          ))}
          <Field
            label="Initial capital (ETB)"
            value={total === null ? "" : total.toLocaleString("en", { maximumFractionDigits: 2 })}
            placeholder="Worked out from the parts"
            hint="Own contribution + loan/credit + grant + in-kind/productive assets + other start-up capital."
            editable={false}
          />
        </FormCard>
        <FormCard title="Pathways & value chain">
          {number("baseline_revenue", existingEnterprise ? "Revenue of last 12 months (or since start) (ETB)" : "Baseline revenue (ETB)", {
            money: true,
            locked: form.rayee_pathway === "pathway_1",
            hint:
              form.rayee_pathway === "pathway_1"
                ? "Pathway 1 is a new business: 0."
                : existingEnterprise
                  ? "Sales over the last 12 months (or since it started, if newer), not one month."
                  : "If it already sold something, the sales so far.",
          })}
          {pick("yiw_pathway", "Youth in Work pathway", { required: true })}
          {existingEnterprise ? pick("existing_business_type", "Major existing business type", { hint: "Additional or Improved only." }) : null}
          {pick("value_chain", "Value chain to engage with", {
            // Types under another value chain go (0140).
            onChange: (v) =>
              setForm((p) => ({
                ...p,
                value_chain: v,
                sub_business_types: p.sub_business_types.filter((c) => {
                  const chain = chainOf(c);
                  return !chain || chain === v;
                }),
              })),
          })}
          {pick("value_chain_function", "Value chain function", { required: true })}
          <View style={styles.group}>
            <Text style={styles.label}>
              Sub business types <Text style={styles.required}>*</Text>
            </Text>
            <Text style={styles.hint}>
              {form.value_chain
                ? "Tick every one that applies. Listed for the value chain chosen."
                : "Choose the value chain first to narrow this list."}
            </Text>
            {shownSubTypes.map((o) => (
              <Toggle
                key={o.value}
                label={o.label}
                value={form.sub_business_types.includes(o.value)}
                onChange={(on) => {
                  set(
                    "sub_business_types",
                    on ? [...form.sub_business_types.filter((x) => x !== o.value), o.value] : form.sub_business_types.filter((x) => x !== o.value),
                  );
                  touch("sub_business_types");
                }}
              />
            ))}
            {newEnterprise && form.sub_business_types.length > 1 ? (
              <View style={styles.badgeRow}>
                <Badge text="Multiple ventures" tone="warning" />
              </View>
            ) : null}
            <ErrorText>{errors.sub_business_types}</ErrorText>
          </View>
        </FormCard>
      </FormStep>

      <FormStep index={2}>
        <FormCard title="Leadership">
          <PeoplePicker
            label="Name of the leader"
            required
            single
            hint="A self-employment seeker. The lead counts as a member."
            employment="self"
            youthOnly={!existingEnterprise}
            selected={form.owner ? [form.owner] : []}
            names={form.names}
            onChange={(ids, names) => {
              setForm((p) => ({ ...p, owner: ids[0] ?? "", names, member_ids: p.member_ids.filter((m) => m !== ids[0]) }));
              touch("owner");
            }}
            onPickRow={(p) => {
              setForm((prev) => ({
                ...prev,
                region: prev.region || p.region || "",
                zone: prev.zone || p.zone || "",
                woreda: prev.woreda || p.woreda || "",
                kebele: prev.kebele || p.kebele || "",
              }));
              rememberPhone(p);
            }}
            woreda={form.woreda}
            error={errors.owner}
          />
          {change ? (
            <Text style={styles.hint}>Size and members follow the members, changed on the web&apos;s Members card.</Text>
          ) : (
            <>
              <Select
                label="Enterprise size"
                required
                value={form.enterprise_size || undefined}
                options={sizes}
                onChange={(v) => {
                  set("enterprise_size", v);
                  touch("enterprise_size");
                }}
                placeholder="Select"
                hint="Choose the size, then pick the members (the lead counts): Micro 2–10, Small 11–50, Medium 51–100."
                error={errors.enterprise_size}
              />
              {sizeRange ? (
                <>
                  <Text
                    style={[
                      styles.count,
                      { color: memberCount >= sizeRange.min && memberCount <= sizeRange.max ? colors.success : colors.warning },
                    ]}
                  >
                    {`${memberCount} members with the lead · ${sizeRange.text}`}
                  </Text>
                  <PeoplePicker
                    label="Members"
                    required
                    hint="Self-employment seekers in no other active enterprise. Counts and -led answers are worked out."
                    employment="self"
                    youthOnly={!existingEnterprise}
                    onPickRow={rememberPhone}
                    selected={members}
                    names={form.names}
                    onChange={(ids, names) => {
                      setForm((p) => ({ ...p, member_ids: ids, names }));
                      touch("member_ids");
                    }}
                    exclude={form.owner ? [form.owner] : []}
                    max={sizeRange.max - (form.owner ? 1 : 0)}
                    woreda={form.woreda}
                    noEnterprise
                    error={errors.member_ids}
                  />
                </>
              ) : null}
            </>
          )}
          {yesNo("in_eysla", "In an E-YSLA?", false, (v) =>
            setForm((p) => ({ ...p, in_eysla: v, clustering_name: v === "true" ? "" : p.clustering_name })),
          )}
          {form.in_eysla === "false" ? (
            <Field
              label="Enterprise clustering name"
              value={form.clustering_name}
              onChangeText={(v) => set("clustering_name", v)}
              maxLength={200}
            />
          ) : null}
        </FormCard>
        {change ? null : (
          <FormCard title="Hired workers at registration">
            <PeoplePicker
              label="Hired participants"
              hint="Wage-seekers paid by the enterprise who are not members. Optional."
              employment="wage"
              youthOnly={!existingEnterprise}
              selected={form.hired_ids}
              names={form.names}
              onChange={(ids, names) => setForm((p) => ({ ...p, hired_ids: ids, names }))}
              exclude={[...members, ...(form.owner ? [form.owner] : [])]}
              woreda={form.woreda}
            />
          </FormCard>
        )}
        <FormCard title="Contact">
          <Select
            label="Contact person"
            value={form.contact || undefined}
            options={contactOptions}
            onChange={(id) => {
              // The contact person's own phone, not the leader's (SNV, 2026-12-01); still editable.
              setForm((p) => ({ ...p, contact: id, phone: phones[id] ? localPhone(phones[id]) : p.phone }));
              touch("contact");
            }}
            placeholder={contactOptions.length ? "Select" : "Pick the leader and members first"}
            hint="The leader or one of the members; their phone fills the Telephone."
            error={errors.contact}
          />
          {pick("contact_role", "Role")}
          <Field
            label="Telephone"
            required
            value={form.phone}
            onChangeText={(v) => set("phone", v.replace(/[^\d+]/g, ""))}
            onBlur={() => touch("phone")}
            keyboardType="phone-pad"
            maxLength={13}
            error={errors.phone}
          />
          <Field
            label="Email"
            value={form.email}
            onChangeText={(v) => set("email", v)}
            onBlur={() => touch("email")}
            keyboardType="email-address"
            maxLength={255}
            error={errors.email}
          />
        </FormCard>
      </FormStep>

      <FormStep index={3}>
        <FormCard title="Location">
          <PlaceFields
            value={{ region: form.region, zone: form.zone, woreda: form.woreda }}
            onChange={(next) => setForm((p) => ({ ...p, ...next }))}
            required
            errors={errors}
          />
          <Field label="Kebele" value={form.kebele} onChangeText={(v) => set("kebele", v)} autoCapitalize="words" />
          <GpsField value={form.gps} onChange={(g) => set("gps", g)} what="business" />
        </FormCard>
        {/* At the end of the form (SNV, Jacob, 2026-11-30). */}
        <FormCard title="Status">
          {change ? null : (
            <Select label="Status" value={form.status} options={STATUSES} onChange={(v) => set("status", v)} />
          )}
          {yesNo("is_model", "Model enterprise?")}
        </FormCard>
      </FormStep>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing.xs },
  label: { fontSize: 13, fontWeight: "600", color: colors.text },
  required: { color: colors.danger },
  hint: { fontSize: 12, color: colors.muted, lineHeight: 18 },
  warn: { fontSize: 12, color: colors.warning, lineHeight: 18 },
  count: { fontSize: 12, fontWeight: "600" },
  badgeRow: { flexDirection: "row" },
});
