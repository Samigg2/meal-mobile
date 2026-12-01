import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Search, X } from "lucide-react-native";
import { listParticipantsPage, participantsCopy } from "@/lib/data";
import { shouldQueue } from "@/lib/queue";
import type { ParticipantRow } from "@/lib/types";
import { ErrorText, Field, Text } from "@/components/ui";
import { colors, radius, spacing } from "@/lib/theme";

/** At most this many people are listed at once; a search narrows them. */
const PICK_LIMIT = 15;

export type PickedNames = Record<string, string>;

/**
 * Picks approved participants, the phone's twin of the web's PeoplePicker
 * (enterprise members, hired workers, lead, contact). Online it asks the
 * server; with no connection it searches the register saved on the phone
 * (Sync, Download for offline), where "in no enterprise" cannot be known and
 * the server checks it on upload. With no search the enterprise's woreda is
 * listed first, as on the web.
 */
export function PeoplePicker({
  label,
  required,
  hint,
  selected,
  names,
  onChange,
  exclude = [],
  max,
  single = false,
  woreda,
  noEnterprise = false,
  onPickRow,
  error,
  employment,
  youthOnly = true,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  selected: string[];
  /** The names of the people picked, kept with the form (to show them, and offline). */
  names: PickedNames;
  onChange: (ids: string[], names: PickedNames) => void;
  exclude?: string[];
  /** The most that can be picked. */
  max?: number;
  /** One person only: picking another replaces them. */
  single?: boolean;
  /** Listed first while nothing is searched. */
  woreda?: string;
  /** Only people in no active enterprise (members, 2026-11-25). */
  noEnterprise?: boolean;
  /** The row of the person just picked (the lead fills the place and phone, as on the web). */
  onPickRow?: (p: ParticipantRow) => void;
  error?: string | null;
  /** Only Self- or Wage-employment seekers (enterprise members / hired workers, SNV 2026-12-01). */
  employment?: "self" | "wage";
  /** Youth only; people over 35 are only in existing enterprises (SNV, 2026-12-01). */
  youthOnly?: boolean;
}) {
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setTerm(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);
  const full = !single && max !== undefined && selected.length >= max;
  const listing = !single || selected.length === 0;

  const { data, isFetching } = useQuery({
    queryKey: ["people-picker", term, term ? "" : (woreda ?? ""), noEnterprise, employment, youthOnly],
    enabled: listing && !full,
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<{ rows: ParticipantRow[]; offline: boolean }> => {
      const place = term ? undefined : woreda || undefined;
      try {
        const page = await listParticipantsPage({
          q: term || undefined,
          woreda: place,
          review_status: "approved",
          no_enterprise: noEnterprise ? "yes" : undefined,
          employment_preference: employment,
          is_youth: youthOnly ? "yes" : undefined,
          limit: PICK_LIMIT,
        });
        return { rows: page.rows, offline: false };
      } catch (err) {
        if (!shouldQueue(err)) throw err;
        const local = await participantsCopy.query({
          term: term || undefined,
          where: {
            review_status: "approved",
            ...(place ? { woreda: place } : {}),
            ...(employment ? { employment_preference: employment } : {}),
            ...(youthOnly ? { is_youth: true } : {}),
          },
          limit: PICK_LIMIT,
        });
        return { rows: local.rows, offline: true };
      }
    },
  });

  const hidden = new Set([...exclude, ...selected]);
  const rows = (data?.rows ?? []).filter((p) => !hidden.has(p.id));

  function pick(p: ParticipantRow) {
    const nextNames = { ...names, [p.id]: p.full_name };
    onChange(single ? [p.id] : [...selected, p.id], nextNames);
    onPickRow?.(p);
    setSearch("");
  }
  function drop(id: string) {
    onChange(
      selected.filter((x) => x !== id),
      names,
    );
  }

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>
        {label}
        {required ? <Text style={styles.required}> *</Text> : null}
      </Text>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
      {selected.map((id) => (
        <View key={id} style={styles.picked}>
          <Text style={styles.pickedText} numberOfLines={1}>
            {names[id] ?? "Participant"}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Remove ${names[id] ?? "participant"}`}
            hitSlop={10}
            onPress={() => drop(id)}
          >
            <X size={18} color={colors.muted} />
          </Pressable>
        </View>
      ))}
      {listing && !full ? (
        <>
          <Field
            label={single ? "Search" : "Add a person"}
            leftIcon={Search}
            value={search}
            onChangeText={setSearch}
            placeholder="Name, participant ID or phone"
            autoCapitalize="words"
          />
          {data?.offline ? <Text style={styles.hint}>Offline: searching the register saved on this phone.</Text> : null}
          {rows.map((p) => (
            <Pressable key={p.id} accessibilityRole="button" onPress={() => pick(p)} style={styles.row}>
              <Text style={styles.rowName} numberOfLines={1}>
                {p.full_name}
              </Text>
              <Text style={styles.rowMeta} numberOfLines={1}>
                {[p.participant_id, p.sex === "female" ? "F" : p.sex === "male" ? "M" : null, p.woreda]
                  .filter(Boolean)
                  .join(" · ")}
              </Text>
            </Pressable>
          ))}
          {!isFetching && rows.length === 0 ? (
            <Text style={styles.hint}>
              {term ? "No approved participant matches." : "Search to find a participant."}
            </Text>
          ) : null}
        </>
      ) : null}
      {full ? <Text style={styles.hint}>The most this size takes is picked.</Text> : null}
      <ErrorText>{error}</ErrorText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  label: { fontSize: 13, fontWeight: "600", color: colors.text },
  required: { color: colors.danger },
  hint: { fontSize: 12, color: colors.muted, lineHeight: 18 },
  picked: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
  },
  pickedText: { flex: 1, fontSize: 13, fontWeight: "600", color: colors.text },
  row: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 2,
  },
  rowName: { fontSize: 14, fontWeight: "600", color: colors.text },
  rowMeta: { fontSize: 12, color: colors.muted },
});
