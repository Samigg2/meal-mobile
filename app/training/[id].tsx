import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import * as Location from "expo-location";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { getTrainingDetail, type AttendanceInput, type TrainingDetail } from "@/lib/data";
import { todayISO } from "@/lib/participant-form";
import { saveOrQueue, useQueuedPayload } from "@/lib/field-form";
import { pickPhoto } from "@/lib/photos";
import { FormCard } from "@/components/field-form";
import { DateField, formatDate } from "@/components/date-picker";
import { Button, EmptyState, Loading, SearchBar, Text } from "@/components/ui";
import { colors, spacing } from "@/theme";

/** Attendance for one training day, by a live photo of each trainee (0165). */
export default function TakeAttendance() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const queued = useQueuedPayload<AttendanceInput>();
  const { data, isLoading, error } = useQuery({
    queryKey: ["training-detail", id],
    queryFn: () => getTrainingDetail(id),
    enabled: !!id,
  });

  if (!queued.ready || isLoading) return <Loading />;
  if (error || !data) {
    return (
      <EmptyState
        title="Could not load this training"
        message={error instanceof Error ? error.message : "Check your connection and try again."}
      />
    );
  }
  return <AttendanceForm detail={data} initial={queued.payload} queuedId={queued.queuedId} />;
}

/** Who is recorded present on a day, from the attendance the server has. */
const presentOn = (detail: TrainingDetail, day: string) =>
  new Set(detail.attendance.filter((a) => a.attendance_date.slice(0, 10) === day).map((a) => a.participant_id));

/**
 * Attendance by face (SNV, docs/does.txt 2026-12-01; 0165): people were sent
 * to sign in for others, so nobody is ticked any more. Each trainee who came
 * has a live camera photo taken, with GPS and the time; it waits as "Check
 * face" until M&E compares it with the Fayida ID photo on the web. Only
 * Present counts. With no connection the photo waits (encrypted) in Sync.
 */
function AttendanceForm({ detail }: { detail: TrainingDetail; initial: AttendanceInput | null; queuedId?: string }) {
  const router = useRouter();
  const { event, roster } = detail;
  const start = event.start_date?.slice(0, 10) ?? undefined;
  const end = event.end_date?.slice(0, 10) ?? start;
  // Today when the training runs today; otherwise its first day.
  const firstDay = (() => {
    const today = todayISO();
    if (start && today < start) return start;
    if (end && today > end) return end;
    return today;
  })();
  const [day, setDay] = useState(firstDay);
  const [taken, setTaken] = useState<Record<string, "sent" | "queued">>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [rowError, setRowError] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");
  const [limit, setLimit] = useState(ROSTER_PAGE);

  const dayProblem = !day
    ? "Session Date is required"
    : day > todayISO()
      ? "Attendance cannot be taken for a day that has not come yet"
      : (start && day < start) || (end && day > end)
        ? `Pick a day within the training (${start} to ${end})`
        : undefined;
  const counted = presentOn(detail, day);

  if (event.approval_status && event.approval_status !== "approved") {
    return (
      <EmptyState
        title="Waiting for approval"
        message="Attendance is taken once this training is approved on the web."
        action={<Button title="Back" variant="outline" onPress={() => router.back()} />}
      />
    );
  }
  if (roster.length === 0) {
    return (
      <EmptyState
        title="Nobody is enrolled"
        message="Enrol participants in this training on the web first; then their names appear here."
        action={<Button title="Back" variant="outline" onPress={() => router.back()} />}
      />
    );
  }

  const key = (participantId: string) => `${participantId}:${day}`;
  const words = search.trim().toLowerCase();
  const shown = roster.filter(
    (r) => !words || `${r.participants?.full_name ?? ""} ${r.participants?.participant_id ?? ""}`.toLowerCase().includes(words),
  );

  async function takePhoto(participantId: string, name: string) {
    if (dayProblem) return;
    setBusy(participantId);
    setRowError((e) => ({ ...e, [participantId]: "" }));
    try {
      const photo = await pickPhoto("camera");
      if (photo === "denied") throw new Error("Camera permission was refused.");
      if (!photo) return;
      const where = await position();
      const result = await saveOrQueue({
        kind: "training_face",
        label: `Attendance photo — ${name}, ${event.title}, ${formatDate(day)}`,
        payload: {
          training_event_id: event.id,
          participant_id: participantId,
          attendance_date: day,
          latitude: where?.latitude ?? null,
          longitude: where?.longitude ?? null,
          captured_at: new Date().toISOString(),
          client_ref: `face_${participantId}_${day}_${Date.now()}`,
          photoId: photo.photoId,
          mime: photo.mime,
        },
      });
      setTaken((t) => ({ ...t, [key(participantId)]: result }));
    } catch (err) {
      setRowError((e) => ({ ...e, [participantId]: err instanceof Error ? err.message : "Could not save the photo" }));
    } finally {
      setBusy(null);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <FormCard title={event.title}>
        <DateField
          label="Session Date"
          required
          value={day}
          onChange={setDay}
          min={start}
          max={end && end < todayISO() ? end : todayISO()}
          error={dayProblem}
        />
      </FormCard>
      <FormCard
        title="Who came"
        hint="Take a live photo of each trainee who came. M&E checks it against the Fayida ID photo: only Present counts."
      >
        <SearchBar value={search} onChangeText={setSearch} placeholder="Search by name or ID" />
        {shown.slice(0, limit).map((r) => {
          const name = r.participants?.full_name ?? "Unknown";
          const state = taken[key(r.participant_id)];
          const status = counted.has(r.participant_id)
            ? "Present (checked)"
            : state === "sent"
              ? "Photo sent: Check face"
              : state === "queued"
                ? "Photo waiting to send"
                : null;
          return (
            <View key={r.participant_id} style={styles.row}>
              <View style={styles.flex}>
                <Text style={styles.name}>
                  {name}
                  {r.participants?.participant_id ? ` · ${r.participants.participant_id}` : ""}
                </Text>
                {status ? <Text style={styles.meta}>{status}</Text> : null}
                {rowError[r.participant_id] ? <Text style={styles.error}>{rowError[r.participant_id]}</Text> : null}
              </View>
              <Button
                title={state || counted.has(r.participant_id) ? "Retake" : "Take photo"}
                variant={state || counted.has(r.participant_id) ? "outline" : "primary"}
                loading={busy === r.participant_id}
                disabled={!!dayProblem || (busy !== null && busy !== r.participant_id)}
                onPress={() => void takePhoto(r.participant_id, name)}
              />
            </View>
          );
        })}
        {shown.length > limit ? (
          <Button
            title={`Show ${Math.min(ROSTER_PAGE, shown.length - limit)} more (${shown.length - limit} not shown)`}
            variant="outline"
            onPress={() => setLimit((n) => n + ROSTER_PAGE)}
          />
        ) : null}
        {shown.length === 0 ? <Text style={styles.meta}>No name matches.</Text> : null}
      </FormCard>
    </ScrollView>
  );
}

/** Where the photo was taken; nothing when there is no fix within 15 seconds (the photo is still sent). */
async function position(): Promise<{ latitude: number; longitude: number } | null> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") return null;
    const pos = await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 15000)),
    ]);
    return pos
      ? { latitude: Number(pos.coords.latitude.toFixed(6)), longitude: Number(pos.coords.longitude.toFixed(6)) }
      : null;
  } catch {
    return null;
  }
}

/** Names shown at a time on the attendance roster. */
const ROSTER_PAGE = 40;

const styles = StyleSheet.create({
  page: { padding: spacing.md, gap: spacing.md },
  flex: { flex: 1 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  name: { fontSize: 14, fontWeight: "600" },
  meta: { fontSize: 12, color: colors.muted },
  error: { fontSize: 12, color: colors.danger },
});
