import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import {
  ChevronRight,
  HandCoins,
  Pencil,
  Presentation,
  Store,
  UserRound,
} from "lucide-react-native";
import { getEnterprise, getEnterprisePerformance, getEnterpriseRoster } from "@/lib/data";
import { useLookups } from "@/lib/reference";
import { useAuth } from "@/lib/auth";
import {
  Button,
  Card,
  EmptyState,
  ListSkeleton,
  StatusPill,
  Text,
} from "@/components/ui";
import { REVIEW, shortDate } from "@/components/register-rows";
import { colors, spacing } from "@/theme";
import type { PillTone } from "@/theme";

const capital = (s?: string | null) =>
  s ? s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, " ") : null;

const VISIT_TONE: Record<string, PillTone> = {
  submitted: "amber",
  validated: "green",
  rejected: "red",
};
const VISIT_LABEL: Record<string, string> = {
  submitted: "Pending",
  validated: "Verified",
  rejected: "Sent back",
};

/**
 * One enterprise on the phone: who it is, its owner (once, as a link), and its
 * visits (performance records) newest first, with "Record a visit".
 */
const yesNo = (v?: boolean | null) => (v === true ? "Yes" : v === false ? "No" : null);
const money = (v?: number | string | null) =>
  v == null || v === "" ? null : Number(v).toLocaleString("en", { maximumFractionDigits: 2 });

export default function EnterpriseDetail() {
  const { id, ownerName } = useLocalSearchParams<{
    id: string;
    ownerName?: string;
  }>();
  const router = useRouter();
  const { can } = useAuth();
  const enterprise = useQuery({
    queryKey: ["enterprise", id],
    queryFn: () => getEnterprise(id),
    enabled: !!id,
  });
  const visits = useQuery({
    queryKey: ["enterprise-performance", id],
    queryFn: () => getEnterprisePerformance(id),
    enabled: !!id,
  });
  const roster = useQuery({
    queryKey: ["enterprise-roster", id],
    queryFn: () => getEnterpriseRoster(id),
    enabled: !!id,
  });
  const { data: lookups } = useLookups();
  /** A Reference data code as its label (the code itself when the list is not on the phone). */
  const label = (category: string, code?: string | null) =>
    code ? (lookups?.[category]?.find((v) => v.code === code)?.label ?? capital(code) ?? code) : null;

  if (enterprise.isLoading) return <ListSkeleton rows={3} />;
  const e = enterprise.data;
  if (enterprise.isError || !e) {
    return (
      <EmptyState
        title="Could not load the enterprise"
        message={
          enterprise.error instanceof Error
            ? enterprise.error.message
            : "Check your connection and try again."
        }
      />
    );
  }

  const review = REVIEW[e.review_status ?? ""];
  const owner = e.owner_name ?? ownerName ?? null;
  const location = [e.kebele, e.woreda, e.zone, e.region]
    .filter(Boolean)
    .join(", ");
  const workers =
    e.employees_male != null || e.employees_female != null
      ? `${e.employees_male ?? 0} men · ${e.employees_female ?? 0} women`
      : null;

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={enterprise.isRefetching || visits.isRefetching}
          onRefresh={() => {
            void roster.refetch();
            void enterprise.refetch();
            void visits.refetch();
          }}
          tintColor={colors.primary}
        />
      }
    >
      <Card style={styles.header}>
        <View style={styles.avatar}>
          <Store size={28} color={colors.primary} />
        </View>
        <Text style={styles.name}>{e.enterprise_name}</Text>
        {e.enterprise_size ? (
          <Text style={styles.meta}>{label("enterprises.enterprise_size", e.enterprise_size)}</Text>
        ) : e.enterprise_type ? (
          <Text style={styles.meta}>{capital(e.enterprise_type)}</Text>
        ) : null}
        <View style={styles.pills}>
          {review ? (
            <StatusPill
              label={review.label === "Approved" ? "Verified" : review.label}
              tone={review.tone}
            />
          ) : null}
          <StatusPill
            label={capital(e.status) ?? "Active"}
            tone={e.status === "active" ? "green" : "grey"}
          />
        </View>
      </Card>

      {e.owner_participant_id ? (
        <Card style={styles.card}>
          <Text style={styles.sectionTitle}>Lead</Text>
          <Pressable
            accessibilityRole="button"
            disabled={!can("participants")}
            onPress={() =>
              router.push(`/participants/${e.owner_participant_id}`)
            }
            style={({ pressed }) => pressed && { opacity: 0.7 }}
          >
            <View style={styles.ownerRow}>
              <View style={styles.ownerIcon}>
                <UserRound size={18} color={colors.primary} />
              </View>
              <Text style={[styles.value, styles.flex]}>
                {owner ?? "Open the owner"}
              </Text>
              {can("participants") ? (
                <ChevronRight size={18} color={colors.faint} />
              ) : null}
            </View>
          </Pressable>
        </Card>
      ) : null}

      <Card style={styles.card}>
        <Text style={styles.sectionTitle}>Details</Text>
        <Row label="Registration" value={label("enterprises.registration_status", e.registration_status)} />
        {e.tin_number ? <Row label="TIN" value={e.tin_number} /> : null}
        <Row
          label="Established"
          value={e.established_date ? shortDate(e.established_date) : null}
        />
        <Row label="Has a bylaw" value={yesNo(e.has_bylaw)} />
        <Row label="Has a business plan" value={yesNo(e.has_business_plan)} />
        <Row label="Supported by" value={e.supported_by === "other" ? e.supported_by_other : label("enterprises.supported_by", e.supported_by)} />
        <Row label="Initial capital (ETB)" value={money(e.initial_capital)} />
        <Row label="Baseline revenue (ETB)" value={money(e.baseline_revenue)} />
        <Row label="Workers at registration" value={workers} />
        <Row label="Phone" value={e.phone} />
        {e.email ? <Row label="Email" value={e.email} /> : null}
        <Row label="Location" value={location} last />
        {can("enterprises", "write") ? (
          <Button
            title="Edit"
            icon={Pencil}
            variant="outline"
            onPress={() =>
              router.push({
                pathname: "/enterprises/new",
                params: { edit: e.id },
              })
            }
          />
        ) : null}
      </Card>

      <Card style={styles.card}>
        <Text style={styles.sectionTitle}>Pathways & value chain</Text>
        <Row label="Employment profile" value={label("enterprises.employment_profile", e.employment_profile)} />
        <Row label="RAYEE II pathway" value={label("enterprises.rayee_pathway", e.rayee_pathway)} />
        <Row label="Youth in Work pathway" value={label("enterprises.yiw_pathway", e.yiw_pathway)} />
        {e.existing_business_type ? (
          <Row label="Major existing business type" value={label("enterprises.existing_business_type", e.existing_business_type)} />
        ) : null}
        <Row label="Value chain" value={label("enterprises.value_chain", e.value_chain)} />
        <Row label="Value chain function" value={label("enterprises.value_chain_function", e.value_chain_function)} />
        <Row
          label="Sub business types"
          value={(e.sub_business_types ?? []).map((c) => label("enterprises.sub_business_types", c)).join(", ")}
          last
        />
      </Card>

      <Card style={styles.card}>
        <Text style={styles.sectionTitle}>Members</Text>
        <Row
          label="Members (lead included)"
          value={
            e.members_female != null || e.members_male != null
              ? `${e.members_female ?? 0} women · ${e.members_male ?? 0} men`
              : null
          }
        />
        <Row label="Women-led" value={yesNo(e.women_led)} />
        <Row label="Youth-led" value={yesNo(e.youth_led)} />
        <Row label="In an E-YSLA" value={yesNo(e.in_eysla)} />
        {e.clustering_name ? <Row label="Clustering name" value={e.clustering_name} /> : null}
        <Row label="Model enterprise" value={yesNo(e.is_model)} last={!roster.data?.members.length} />
        {(roster.data?.members ?? [])
          .filter((m) => !m.left_on)
          .map((m, i, list) => (
            <Row
              key={m.id}
              label={label("enterprises.member_role", m.role) ?? "Member"}
              value={m.participants?.full_name ?? "Participant"}
              last={i === list.length - 1}
            />
          ))}
      </Card>

      {/* An approved enterprise can borrow too, as on the web (12Beforeend). */}
      {can("finance", "write") && e.review_status === "approved" ? (
        <Card style={styles.card}>
          <Text style={styles.sectionTitle}>Loans</Text>
          <Text style={styles.meta}>
            One open loan per enterprise at a time.
          </Text>
          <Button
            title="Record a loan application"
            icon={HandCoins}
            variant="outline"
            onPress={() =>
              router.push({
                pathname: "/finance/loan",
                params: { enterprise: e.id, enterpriseName: e.enterprise_name },
              })
            }
          />
        </Card>
      ) : null}

      {/* DMIS F02D: a business development service, by you or an LSP. */}
      {can("enterprises", "write") && e.review_status === "approved" ? (
        <Card style={styles.card}>
          <Text style={styles.sectionTitle}>Business development services</Text>
          <Button
            title="Record a BDS service"
            icon={Presentation}
            variant="outline"
            onPress={() =>
              router.push({
                pathname: "/enterprises/bds",
                params: { id: e.id, name: e.enterprise_name },
              })
            }
          />
        </Card>
      ) : null}

      <Card style={styles.card}>
        <Text style={styles.sectionTitle}>Visits</Text>
        {visits.isLoading ? (
          <Text style={styles.meta}>Loading…</Text>
        ) : (visits.data ?? []).length === 0 ? (
          <Text style={styles.meta}>No visit recorded yet.</Text>
        ) : (
          (visits.data ?? []).map((v, i) => (
            <View key={v.id} style={[styles.visitRow, i > 0 && styles.divider]}>
              <View style={styles.flex}>
                <Text style={styles.value}>
                  {v.period_label ??
                    `${shortDate(v.period_start)} – ${shortDate(v.period_end)}`}
                </Text>
                <Text style={styles.meta}>
                  {Number(v.revenue).toLocaleString("en")} {v.currency} sales ·{" "}
                  {v.employees_male + v.employees_female} workers
                </Text>
              </View>
              <StatusPill
                label={VISIT_LABEL[v.status] ?? capital(v.status) ?? ""}
                tone={VISIT_TONE[v.status] ?? "grey"}
              />
              {can("enterprises", "write") && v.status !== "validated" ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Edit this visit"
                  hitSlop={8}
                  onPress={() =>
                    router.push({
                      pathname: "/enterprises/performance",
                      params: { id: e.id, name: e.enterprise_name, edit: v.id },
                    })
                  }
                >
                  <Pencil size={18} color={colors.primary} />
                </Pressable>
              ) : null}
            </View>
          ))
        )}
        {can("enterprises", "write") ? (
          <Button
            title="Record a visit"
            icon={Store}
            variant="outline"
            onPress={() =>
              router.push({
                pathname: "/enterprises/performance",
                params: { id: e.id, name: e.enterprise_name },
              })
            }
          />
        ) : null}
      </Card>
    </ScrollView>
  );
}

function Row({
  label,
  value,
  last,
}: {
  label: string;
  value?: string | null;
  last?: boolean;
}) {
  return (
    <View style={[styles.detailRow, !last && styles.rowLine]}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value || "—"}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xxl,
  },
  flex: { flex: 1 },
  header: { alignItems: "center", gap: 4 },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primarySoft,
    marginBottom: spacing.sm,
  },
  name: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.text,
    textAlign: "center",
  },
  pills: {
    flexDirection: "row",
    gap: spacing.xs,
    flexWrap: "wrap",
    justifyContent: "center",
    marginTop: spacing.sm,
  },
  card: { gap: spacing.sm },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.text,
    marginBottom: spacing.xs,
  },
  meta: { fontSize: 13, color: colors.muted },
  value: { fontSize: 15, color: colors.text, fontWeight: "600" },
  ownerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.xs,
  },
  ownerIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primarySoft,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: spacing.md,
    paddingVertical: 10,
    minHeight: 44,
  },
  rowLine: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  divider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  detailLabel: { fontSize: 13, color: colors.muted },
  detailValue: {
    fontSize: 14,
    color: colors.text,
    fontWeight: "600",
    flexShrink: 1,
    textAlign: "right",
  },
  visitRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
});
