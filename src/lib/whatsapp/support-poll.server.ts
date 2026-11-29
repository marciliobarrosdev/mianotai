/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Busca de segurança do número central da MIA.
 *
 * Se o servidor do WhatsApp deixar de entregar as mensagens ao MIAnota, esta rotina pergunta
 * a ele pelas mensagens recentes e entrega à MIA as que ainda não foram gravadas. O id de cada
 * mensagem impede respostas duplicadas entre a entrega direta e a busca.
 */
import { shouldPollRecord, uniqueOldestFirst } from "@/lib/whatsapp/evolution-inbound-rules";

const WINDOW_MS = 30 * 60 * 1000;

export async function pollSupportEvolution(options: { budgetMs: number; maxMessages: number }) {
  const startedAt = Date.now();
  const { getOrCreateSupportChannel, platformDb, updateSupportChannel } =
    await import("@/lib/whatsapp/master-whatsapp.server");
  const { shouldProcessInbound } = await import("@/lib/whatsapp/purchase-onboarding-rules");
  const channel = await getOrCreateSupportChannel();
  if (
    channel.provider !== "evolution" ||
    !channel.instance_name ||
    !shouldProcessInbound(channel.active_provider, "evolution")
  ) {
    return { checked: 0, processed: 0, pending: 0, skipped: "channel_inactive" as string | null };
  }

  // Mantém a entrega direta no endereço certo (reaplica só se o servidor estiver com outro).
  const { ensureSupportWebhook } = await import("@/lib/whatsapp/webhook-heal.server");
  await ensureSupportWebhook(channel);

  const { evoFindRecentMessages } = await import("@/lib/whatsapp/evolution.server");
  const records = await evoFindRecentMessages(String(channel.instance_name), 40);
  const floorMs = channel.poll_floor_at ? new Date(channel.poll_floor_at).getTime() : startedAt;
  const candidates = uniqueOldestFirst(
    records.filter((record) =>
      shouldPollRecord(record, { floorMs, nowMs: startedAt, windowMs: WINDOW_MS }),
    ),
  );

  let pendingRecords: any[] = [];
  if (candidates.length) {
    const db = await platformDb();
    const ids = candidates.map((record) => String(record.key.id));
    const known = await db
      .from("platform_support_message")
      .select("provider_message_id")
      .in("provider_message_id", ids);
    if (known.error) throw new Error(known.error.message);
    const seen = new Set((known.data || []).map((row: any) => String(row.provider_message_id)));
    pendingRecords = candidates.filter((record) => !seen.has(String(record.key.id)));
  }

  const { processSupportEvolutionMessage } =
    await import("@/lib/whatsapp/support-evolution-inbound.server");
  let processed = 0;
  for (const record of pendingRecords) {
    if (processed >= options.maxMessages || Date.now() - startedAt > options.budgetMs) break;
    try {
      await processSupportEvolutionMessage(channel, record);
    } catch (error) {
      console.error("[support-poll.process]", error instanceof Error ? error.message : error);
    }
    processed++;
  }
  await updateSupportChannel({ last_poll_at: new Date().toISOString() }).catch(() => undefined);
  return {
    checked: candidates.length,
    processed,
    pending: pendingRecords.length - processed,
    skipped: null as string | null,
  };
}
