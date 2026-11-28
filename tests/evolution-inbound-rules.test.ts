import { describe, expect, it } from "vitest";
import {
  resolveEvolutionSender,
  shouldPollRecord,
  uniqueOldestFirst,
} from "@/lib/whatsapp/evolution-inbound-rules";

describe("telefone real de quem escreveu para a MIA", () => {
  it("usa o telefone alternativo quando o WhatsApp manda o formato @lid", () => {
    expect(
      resolveEvolutionSender({
        remoteJid: "59932544098546@lid",
        remoteJidAlt: "558781633477@s.whatsapp.net",
        fromMe: false,
      }),
    ).toEqual({ ok: true, phone: "558781633477" });
  });

  it("aceita senderPn quando não há remoteJidAlt", () => {
    expect(
      resolveEvolutionSender({ remoteJid: "1@lid", senderPn: "558799546652@s.whatsapp.net" }),
    ).toEqual({ ok: true, phone: "558799546652" });
  });

  it("não usa o código @lid como telefone quando falta o número real", () => {
    expect(resolveEvolutionSender({ remoteJid: "59932544098546@lid" })).toEqual({
      ok: false,
      reason: "lid_without_phone",
    });
  });

  it("lê o telefone no formato tradicional", () => {
    expect(resolveEvolutionSender({ remoteJid: "558781633477@s.whatsapp.net" })).toEqual({
      ok: true,
      phone: "558781633477",
    });
  });

  it("ignora grupos e mensagens enviadas pela própria MIA", () => {
    expect(resolveEvolutionSender({ remoteJid: "120363@g.us" }).ok).toBe(false);
    expect(
      resolveEvolutionSender({ remoteJid: "558781633477@s.whatsapp.net", fromMe: true }).ok,
    ).toBe(false);
  });
});

describe("busca de segurança das mensagens", () => {
  const now = Date.UTC(2026, 10, 28, 22, 30);
  const options = { floorMs: Date.UTC(2026, 10, 28, 22, 15), nowMs: now, windowMs: 30 * 60_000 };
  const record = (minutesAgo: number, key: Record<string, unknown>) => ({
    messageTimestamp: Math.floor((now - minutesAgo * 60_000) / 1000),
    key,
  });
  const person = { id: "A", remoteJid: "558781633477@s.whatsapp.net", fromMe: false };

  it("entrega mensagens novas de contatos", () => {
    expect(shouldPollRecord(record(2, person), options)).toBe(true);
  });

  it("não reprocessa mensagens anteriores à correção", () => {
    expect(shouldPollRecord(record(20, person), options)).toBe(false);
  });

  it("não entrega mensagens de grupo nem as enviadas pela MIA", () => {
    expect(shouldPollRecord(record(1, { id: "G", remoteJid: "1@g.us" }), options)).toBe(false);
    expect(shouldPollRecord(record(1, { ...person, fromMe: true }), options)).toBe(false);
  });

  it("mantém uma única cópia por mensagem, da mais antiga para a mais nova", () => {
    const list = uniqueOldestFirst([
      record(1, { ...person, id: "B" }),
      record(3, person),
      record(3, { ...person, remoteJid: "5@lid", remoteJidAlt: "558781633477@s.whatsapp.net" }),
    ]);
    expect(list.map((r) => r.key.id)).toEqual(["A", "B"]);
  });
});
