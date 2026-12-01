import { describe, expect, it } from "vitest";
import { appointmentMissing, applyAppointmentNotesReply, appointmentSavedText, isNoNotesReply } from "@/lib/finance/appointment-rules";
import { requiredFields, applyDraftDefaults } from "@/lib/finance/finance-command-rules";
import { missing, completeDraft } from "@/lib/finance/finance-whatsapp-rules";

describe("compromissos: o que a MIA pergunta", () => {
  it("pede descrição, depois data, depois horário", () => {
    expect(appointmentMissing({})).toEqual(["appointment"]);
    expect(appointmentMissing({ summary: "Reunião" })).toEqual(["appointment_date"]);
    expect(appointmentMissing({ summary: "Reunião", date: "2026-12-01" })).toEqual(["appointment_time"]);
  });
  it("com tudo preenchido, pergunta a observação uma vez", () => {
    expect(appointmentMissing({ summary: "Reunião", date: "2026-12-01", time: "15:00" })).toEqual(["appointment_notes"]);
    expect(appointmentMissing({ summary: "Reunião", date: "2026-12-01", time: "15:00", notesAsked: true })).toEqual([]);
  });
  it("já com observação na mensagem, grava sem perguntar", () => {
    expect(appointmentMissing({ summary: "Reunião", date: "2026-12-01", time: "15:00", notes: "levar contrato" })).toEqual([]);
  });
  it("'não' encerra sem observação; outra resposta vira a observação", () => {
    const prev = { missing: ["appointment_notes"] };
    expect(isNoNotesReply("Não")).toBe(true);
    expect(isNoNotesReply("sem observação")).toBe(true);
    const a = applyAppointmentNotesReply({ summary: "R", date: "2026-12-01", time: "15:00" }, "não", prev);
    expect(a.notes).toBeNull();
    expect(appointmentMissing(a)).toEqual([]);
    const b = applyAppointmentNotesReply({ summary: "R", date: "2026-12-01", time: "15:00" }, "Levar contrato", prev);
    expect(b.notes).toBe("Levar contrato");
  });
  it("app e WhatsApp seguem a mesma ordem", () => {
    const d = { intent: "create_appointment" as const, summary: "Visita", date: "2026-12-01", time: null };
    expect(requiredFields(d)).toEqual(["appointment_time"]);
    expect(missing(d as never)).toEqual(["appointment_time"]);
  });
  it("resposta à pergunta da observação completa o rascunho nos dois canais", () => {
    const prev = { intent: "create_appointment" as const, summary: "Visita", date: "2026-12-01", time: "10:00", missing: ["appointment_notes"] };
    const app = applyDraftDefaults({ ...prev, missing: [] }, "não", prev, "2026-11-30");
    expect(app.missing).toEqual([]);
    const wa = completeDraft({ ...prev, missing: [] } as never, "Portão azul", prev as never, "2026-11-30");
    expect((wa as { notes?: string }).notes).toBe("Portão azul");
    expect(wa.missing).toEqual([]);
  });
  it("confirmação mostra data, horário e observação", () => {
    expect(appointmentSavedText({ summary: "Dentista", date: "2026-12-01", time: "15:00", notes: "levar exame" })).toBe(
      "Compromisso “Dentista” agendado para 01/12/2026 às 15:00. Observação: levar exame. Está no seu Planejamento e calendário.",
    );
  });
});
