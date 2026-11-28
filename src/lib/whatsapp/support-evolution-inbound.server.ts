/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Processa UMA mensagem recebida no número central da MIA pelo Evolution.
 * Usado pela entrega direta (webhook) e pela busca de segurança, para que os dois
 * caminhos respondam exatamente igual. A mensagem é gravada antes de ser processada;
 * se já existir (mesmo id), nada é respondido de novo.
 */
import {
  evolutionBody,
  evolutionType,
  receiptMime,
  resolveEvolutionSender,
} from "@/lib/whatsapp/evolution-inbound-rules";

export async function processSupportEvolutionMessage(
  channel: { instance_name?: string | null },
  data: any,
): Promise<string> {
  const key = data?.key ?? {};
  const sender = resolveEvolutionSender(key);
  if (!sender.ok) return `ignored:${sender.reason}`;
  const phone = sender.phone;
  const instanceName = String(channel.instance_name || "");
  const message = data?.message ?? {};
  const type = evolutionType(message);
  let body = evolutionBody(message, type);

  if (type === "audio" && instanceName) {
    try {
      const { evoGetMediaBase64 } = await import("@/lib/whatsapp/evolution.server");
      const media = await evoGetMediaBase64(instanceName, data);
      const { transcribeAudioBase64 } = await import("@/lib/ai/audio-transcribe.server");
      const text = await transcribeAudioBase64(
        media.base64,
        media.mimetype || message?.audioMessage?.mimetype || null,
      );
      if (text) body = text;
    } catch (error) {
      console.error("[support-whatsapp.audio]", error instanceof Error ? error.message : error);
    }
  }
  if (!body) return "empty";

  let imageDataUrl: string | null = null;
  if ((type === "image" || type === "document") && instanceName) {
    const { evoGetMediaBase64 } = await import("@/lib/whatsapp/evolution.server");
    const media = await evoGetMediaBase64(instanceName, data).catch((error) => {
      console.error("[support-whatsapp.media]", error instanceof Error ? error.message : error);
      return null;
    });
    if (media?.base64) {
      const declared = String(
        media.mimetype || message?.documentMessage?.mimetype || message?.imageMessage?.mimetype || "",
      )
        .split(";")[0]!
        .trim();
      const mime = receiptMime(declared, type);
      if (mime) imageDataUrl = `data:${mime};base64,${media.base64}`;
    }
  }

  const { persistSupportInbound, persistSupportOutbound } =
    await import("@/lib/whatsapp/master-whatsapp.server");
  const providerMessageId = String(key?.id || "") || null;
  const monitored = await persistSupportInbound({
    phone,
    contactName: String(data?.pushName || "") || null,
    body,
    messageType: type,
    providerMessageId,
    payload: data,
  });
  // Já recebida por outro caminho (entrega direta x busca): não responder duas vezes.
  if (monitored.duplicate) return "duplicate";

  const { processCentralFinanceWhatsapp } =
    await import("@/lib/whatsapp/central-finance-whatsapp.server");
  const { evoSendText } = await import("@/lib/whatsapp/evolution.server");
  const result = await processCentralFinanceWhatsapp({
    phone,
    displayName: String(data?.pushName || "") || null,
    message: body,
    messageType: type,
    providerMessageId,
    imageDataUrl,
    sendText: async (reply) => {
      const sent: any = await evoSendText(instanceName, phone, reply);
      await persistSupportOutbound({
        conversationId: monitored.conversationId,
        body: reply,
        providerMessageId: String(sent?.key?.id || sent?.messageId || "") || null,
      });
    },
  });
  return String(result.status || "ok");
}
