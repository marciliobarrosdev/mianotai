/* eslint-disable @typescript-eslint/no-explicit-any */
// Compromissos agendados pela MIA (chat do app e WhatsApp). Idempotente por pedido da IA.
import { appointmentSavedText } from "./appointment-rules";

export async function saveAppointment(
  db: any,
  input: {
    companyId: string;
    userId: string;
    draft: { summary?: string | null; date?: string | null; time?: string | null; notes?: string | null };
    commandId: string;
    source: string;
  },
) {
  const { companyId, userId, draft, commandId, source } = input;
  if (!draft.summary || !draft.date || !draft.time) throw new Error("Falta a descrição, a data ou o horário do compromisso.");
  const existing = await db.from("fin_compromisso").select("id").eq("company_id", companyId).eq("ai_command_id", commandId).maybeSingle();
  if (existing.error) throw new Error(existing.error.message);
  if (!existing.data) {
    const saved = await db.from("fin_compromisso").insert({
      company_id: companyId,
      created_by: userId,
      titulo: draft.summary,
      data: draft.date,
      hora: draft.time,
      notas: draft.notes || null,
      fonte: source,
      ai_command_id: commandId,
    });
    if (saved.error) throw new Error(saved.error.message);
  }
  return appointmentSavedText({ summary: draft.summary, date: draft.date, time: draft.time, notes: draft.notes });
}
