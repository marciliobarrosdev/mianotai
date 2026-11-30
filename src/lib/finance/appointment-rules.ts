/**
 * Regras de compromissos compartilhadas pelo chat do app e pelo WhatsApp.
 * A MIA pergunta, um de cada vez: descrição → data → horário → observação (opcional).
 * A observação é perguntada uma única vez; "não" / "sem observação" segue sem ela.
 */
export type AppointmentDraftFields = {
  summary?: string | null;
  date?: string | null;
  time?: string | null;
  notes?: string | null;
  /** true depois que a MIA já perguntou pela observação (a resposta foi registrada). */
  notesAsked?: boolean | null;
  missing?: string[];
};

/** Campos que faltam, na ordem em que a MIA pergunta. */
export function appointmentMissing(draft: AppointmentDraftFields): string[] {
  if (!draft.summary) return ["appointment"];
  if (!draft.date) return ["appointment_date"];
  if (!draft.time) return ["appointment_time"];
  if (!draft.notes && !draft.notesAsked) return ["appointment_notes"];
  return [];
}

const foldText = (v: string) =>
  v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** Respostas que significam "sem observação". */
export function isNoNotesReply(message: string) {
  return /^(nao|n|nenhuma?|sem( observac(ao|oes))?|sem obs|nada|nao tem|nao precisa|nao obrigad[oa]|pode agendar|so isso)$/.test(
    foldText(message),
  );
}

/**
 * Quando a MIA acabou de perguntar pela observação, a resposta vira a observação
 * (ou fica vazia, se a pessoa disse que não tem).
 */
export function applyAppointmentNotesReply<T extends AppointmentDraftFields>(
  draft: T,
  message: string,
  previous: AppointmentDraftFields | null,
): T {
  if (previous?.missing?.[0] !== "appointment_notes") return draft;
  draft.notesAsked = true;
  if (isNoNotesReply(message)) draft.notes = null;
  else if (!draft.notes) draft.notes = message.trim().slice(0, 500) || null;
  return draft;
}

export const APPOINTMENT_QUESTIONS: Record<string, string> = {
  appointment: "Qual é o compromisso? Ex.: dentista, reunião com cliente, visita técnica.",
  appointment_date: "Para qual dia devo agendar? Pode responder amanhã, dia 10 ou a data completa.",
  appointment_time: "Qual é o horário do compromisso? Ex.: 15h ou 09:30.",
  appointment_notes: "Quer acrescentar alguma observação? É opcional — se não tiver, responda *não*.",
};

/** Texto de confirmação após gravar. */
export function appointmentSavedText(a: { summary: string; date: string; time?: string | null; notes?: string | null }) {
  const when = `${a.date.slice(8, 10)}/${a.date.slice(5, 7)}/${a.date.slice(0, 4)}`;
  return `Compromisso “${a.summary}” agendado para ${when}${a.time ? ` às ${a.time}` : ""}.${a.notes ? ` Observação: ${a.notes}.` : ""} Está no seu Planejamento e calendário.`;
}
