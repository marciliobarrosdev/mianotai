/* eslint-disable @typescript-eslint/no-explicit-any */
import { webhookOrigin } from "@/lib/common/public-url";

/**
 * Reaplica os endereços de recebimento do WhatsApp (canal central e números dos assinantes)
 * no endereço permanente do app publicado. Idempotente e nunca lança: roda nas rotinas agendadas.
 */
export async function healWhatsappWebhooks(db: any): Promise<{ fixed: number; failed: number }> {
  let fixed = 0;
  let failed = 0;
  const origin = webhookOrigin();
  const { evoSetWebhook } = await import("@/lib/whatsapp/evolution.server");
  try {
    const { data: channel } = await db
      .from("platform_support_channel")
      .select("provider,instance_name,webhook_token")
      .eq("id", true)
      .maybeSingle();
    if (channel?.provider === "evolution" && channel.instance_name && channel.webhook_token) {
      await evoSetWebhook(
        channel.instance_name,
        `${origin}/api/public/support-whatsapp-webhook?t=${encodeURIComponent(channel.webhook_token)}`,
      );
      fixed++;
    }
  } catch (error) {
    failed++;
    console.warn("[whatsapp.heal.support]", error instanceof Error ? error.message : error);
  }
  try {
    const { data: rows } = await db
      .from("whatsapp_instances")
      .select("instance_name,webhook_token,status")
      .eq("status", "connected")
      .limit(500);
    for (const row of rows || []) {
      if (!row.instance_name || !row.webhook_token) continue;
      try {
        await evoSetWebhook(
          row.instance_name,
          `${origin}/api/public/whatsapp-webhook?t=${encodeURIComponent(row.webhook_token)}`,
        );
        fixed++;
      } catch (error) {
        failed++;
        console.warn("[whatsapp.heal.instance]", error instanceof Error ? error.message : error);
      }
    }
  } catch (error) {
    console.warn("[whatsapp.heal.list]", error instanceof Error ? error.message : error);
  }
  return { fixed, failed };
}
