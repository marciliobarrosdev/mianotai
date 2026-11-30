/* eslint-disable @typescript-eslint/no-explicit-any */
// Compromissos do Planejamento: listar, criar, editar, mudar situação e excluir
// (a MIA também cria pelo chat do app e pelo WhatsApp).
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const iso = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const uuid = z.string().uuid();
const hhmm = z.string().regex(/^\d{2}:\d{2}$/);
const fields = {
  title: z.string().trim().min(1).max(160),
  date: iso,
  time: hhmm,
  notes: z.string().trim().max(500).nullish(),
};

export type Appointment = {
  id: string;
  title: string;
  date: string;
  time: string | null;
  notes: string | null;
  status: string;
  source: string;
};

async function access(context: any, companyId: string) {
  const { requireCompanyMemberAccess } = await import("@/lib/common/company-admin-access.server");
  await requireCompanyMemberAccess(context.supabase, context.userId, companyId);
  return context.supabase as any;
}

export const listAppointments = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ companyId: uuid, first: iso, last: iso }).parse(d))
  .handler(async ({ data, context }): Promise<Appointment[]> => {
    const db = await access(context, data.companyId);
    const r = await db
      .from("fin_compromisso")
      .select("id,titulo,data,hora,notas,status,fonte")
      .eq("company_id", data.companyId)
      .neq("status", "cancelado")
      .gte("data", data.first)
      .lte("data", data.last)
      .order("data")
      .order("hora")
      .limit(300);
    if (r.error) throw new Error(r.error.message);
    return (r.data || []).map((a: any) => ({
      id: a.id,
      title: a.titulo,
      date: a.data,
      time: a.hora ? String(a.hora).slice(0, 5) : null,
      notes: a.notas || null,
      status: a.status,
      source: a.fonte,
    }));
  });

export const createAppointment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ companyId: uuid, ...fields }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await access(context, data.companyId);
    const r = await db.from("fin_compromisso").insert({
      company_id: data.companyId,
      created_by: context.userId,
      titulo: data.title,
      data: data.date,
      hora: data.time,
      notas: data.notes || null,
      fonte: "app",
    });
    if (r.error) throw new Error(r.error.message);
    return { ok: true };
  });

export const updateAppointment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ companyId: uuid, id: uuid, ...fields }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await access(context, data.companyId);
    const r = await db
      .from("fin_compromisso")
      .update({ titulo: data.title, data: data.date, hora: data.time, notas: data.notes || null })
      .eq("company_id", data.companyId)
      .eq("id", data.id)
      .select("id")
      .maybeSingle();
    if (r.error) throw new Error(r.error.message);
    if (!r.data) throw new Error("Compromisso não encontrado.");
    return { ok: true };
  });

export const setAppointmentStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ companyId: uuid, id: uuid, status: z.enum(["agendado", "concluido", "cancelado"]) }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await access(context, data.companyId);
    const r = await db.from("fin_compromisso").update({ status: data.status }).eq("company_id", data.companyId).eq("id", data.id);
    if (r.error) throw new Error(r.error.message);
    return { ok: true };
  });

export const deleteAppointment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ companyId: uuid, id: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await access(context, data.companyId);
    const r = await db.from("fin_compromisso").delete().eq("company_id", data.companyId).eq("id", data.id).select("id").maybeSingle();
    if (r.error) throw new Error(r.error.message);
    if (!r.data) throw new Error("Compromisso não encontrado.");
    return { ok: true };
  });
