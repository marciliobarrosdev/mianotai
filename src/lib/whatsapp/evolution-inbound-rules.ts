/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Regras puras para mensagens recebidas pelo Evolution (WhatsApp QR Code).
 *
 * O WhatsApp passou a endereçar contatos por um identificador interno ("@lid") em vez do
 * telefone. Nesses casos o telefone real vem em `remoteJidAlt` (ou `senderPn`). Sem essa
 * leitura, o código de vínculo ligaria um número inexistente e a resposta iria para o lugar errado.
 */

export type EvolutionSender =
  | { ok: true; phone: string }
  | { ok: false; reason: "group" | "from_me" | "no_sender" | "lid_without_phone" | "broadcast" };

function jidDigits(jid: string) {
  return (jid.split("@")[0] || "").split(":")[0]!.replace(/\D/g, "");
}

function isPhoneJid(jid: string) {
  return /@(s\.whatsapp\.net|c\.us)$/.test(jid);
}

/** Descobre o telefone real (só dígitos, com DDI) de quem enviou a mensagem. */
export function resolveEvolutionSender(key: any): EvolutionSender {
  const remoteJid = String(key?.remoteJid || "").trim();
  if (!remoteJid) return { ok: false, reason: "no_sender" };
  if (remoteJid.endsWith("@g.us")) return { ok: false, reason: "group" };
  if (remoteJid.endsWith("@broadcast") || remoteJid.endsWith("@newsletter"))
    return { ok: false, reason: "broadcast" };
  if (key?.fromMe === true) return { ok: false, reason: "from_me" };
  if (isPhoneJid(remoteJid)) {
    const phone = jidDigits(remoteJid);
    return phone ? { ok: true, phone } : { ok: false, reason: "no_sender" };
  }
  if (remoteJid.endsWith("@lid")) {
    for (const candidate of [key?.remoteJidAlt, key?.senderPn, key?.participantAlt]) {
      const jid = String(candidate || "").trim();
      if (!jid) continue;
      const phone = jidDigits(jid);
      if (phone && (isPhoneJid(jid) || !jid.includes("@"))) return { ok: true, phone };
    }
    return { ok: false, reason: "lid_without_phone" };
  }
  return { ok: false, reason: "no_sender" };
}

/**
 * Decide se um registro trazido pela busca de segurança deve ser entregue à MIA:
 * só mensagens recebidas, de contatos individuais, dentro da janela e posteriores à correção.
 */
export function shouldPollRecord(
  record: any,
  options: { floorMs: number; nowMs: number; windowMs: number },
): boolean {
  const seconds = Number(record?.messageTimestamp || 0);
  if (!Number.isFinite(seconds) || seconds <= 0) return false;
  const ms = seconds * 1000;
  if (ms < options.floorMs) return false;
  if (ms < options.nowMs - options.windowMs) return false;
  return resolveEvolutionSender(record?.key).ok;
}

/** Ordena do mais antigo ao mais novo e deixa uma única cópia por id de mensagem. */
export function uniqueOldestFirst(records: any[]): any[] {
  const seen = new Set<string>();
  const sorted = [...records].sort(
    (a, b) => Number(a?.messageTimestamp || 0) - Number(b?.messageTimestamp || 0),
  );
  const out: any[] = [];
  for (const record of sorted) {
    const id = String(record?.key?.id || "");
    if (!id || seen.has(id)) continue;
    seen.add(id);
    out.push(record);
  }
  return out;
}

export function evolutionType(message: any) {
  if (message?.imageMessage) return "image";
  if (message?.audioMessage) return "audio";
  if (message?.documentMessage) return "document";
  if (message?.videoMessage) return "video";
  return "text";
}

export function evolutionBody(message: any, type: string) {
  return String(
    message?.conversation ||
      message?.extendedTextMessage?.text ||
      message?.imageMessage?.caption ||
      message?.documentMessage?.caption ||
      (type === "image"
        ? "Imagem recebida"
        : type === "audio"
          ? "Áudio recebido"
          : type === "document"
            ? "Documento recebido"
            : type === "video"
              ? "Vídeo recebido"
              : ""),
  ).trim();
}

/** Só imagens e PDFs seguem para a IA ler o comprovante. */
export function receiptMime(declared: string, type: string) {
  const mime = declared.toLowerCase();
  if (mime === "application/pdf") return mime;
  if (/^image\/(jpeg|jpg|png|webp|gif)$/.test(mime)) return mime === "image/jpg" ? "image/jpeg" : mime;
  if (type === "image") return "image/jpeg";
  return null;
}
