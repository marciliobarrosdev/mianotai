import { describe, expect, it } from "vitest";
import { featuresFor } from "@/lib/billing/plan-features";
import { morningBriefingText } from "@/lib/finance/notification-rules";
import { missing, normalize } from "@/lib/finance/finance-whatsapp-rules";

describe("WhatsApp com a MIA por plano", () => {
  it("Basic tem WhatsApp", () => expect(featuresFor("starter").automacoes).toBe(true));
  it("PRO tem WhatsApp", () => expect(featuresFor("pro").automacoes).toBe(true));
  it("Gratuito não tem WhatsApp", () => expect(featuresFor("free").automacoes).toBe(false));
});

describe("aviso das 10h", () => {
  it("lista contas de hoje e compromissos", () => {
    const t = morningBriefingText({ overdue: 1, dueToday: [{ title: "Luz", amountCents: 18237 }], upcomingCount: 0, appointments: [{ title: "Dentista", time: "15:00:00" }] });
    expect(t).toContain("Luz");
    expect(t).toContain("1 conta atrasada");
    expect(t).toContain("15:00 Dentista");
  });
});

describe("agendamento pela MIA", () => {
  it("compromisso não pede valor nem pagamento", () => {
    expect(missing(normalize({ intent: "create_appointment", summary: "Dentista", date: "2026-12-01", time: "15:00", notesAsked: true }))).toEqual([]);
  });
  it("sem data pergunta a data", () => {
    expect(missing(normalize({ intent: "create_appointment", summary: "Dentista" }))).toEqual(["appointment_date"]);
  });
});
