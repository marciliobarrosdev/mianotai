import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { CalendarClock, Check, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  createAppointment,
  listAppointments,
  setAppointmentStatus,
  type Appointment,
} from "@/lib/finance/appointments.functions";

/** Compromissos do período visível; a MIA também agenda pelo chat e pelo WhatsApp. */
export function AppointmentsPanel({ companyId, first, last, defaultDate }: { companyId: string; first: string; last: string; defaultDate: string }) {
  const list = useServerFn(listAppointments);
  const create = useServerFn(createAppointment);
  const setStatus = useServerFn(setAppointmentStatus);
  const [items, setItems] = useState<Appointment[]>([]);
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(defaultDate);
  const [time, setTime] = useState("");

  const refresh = useCallback(async () => {
    try {
      setItems(await list({ data: { companyId, first, last } }));
    } catch {
      /* painel opcional */
    }
  }, [companyId, first, last, list]);

  useEffect(() => {
    void refresh();
    const on = () => void refresh();
    window.addEventListener("mia:finance-updated", on);
    return () => window.removeEventListener("mia:finance-updated", on);
  }, [refresh]);

  const save = async () => {
    if (!title.trim() || !date) return;
    try {
      await create({ data: { companyId, title: title.trim(), date, time: time || null } });
      setTitle("");
      setTime("");
      setAdding(false);
      toast.success("Compromisso agendado.");
      void refresh();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Não foi possível agendar.");
    }
  };

  const change = async (id: string, status: "concluido" | "cancelado") => {
    try {
      await setStatus({ data: { companyId, id, status } });
      void refresh();
    } catch {
      toast.error("Não foi possível atualizar.");
    }
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-[var(--shadow-card)]">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[.14em] text-muted-foreground">
          <CalendarClock className="size-3.5" /> Compromissos
        </h3>
        <Button size="sm" variant="ghost" className="h-7 px-2" onClick={() => setAdding((v) => !v)} aria-label="Novo compromisso">
          <Plus className="size-3.5" />
        </Button>
      </div>
      {adding && (
        <div className="mt-2 space-y-2">
          <Input placeholder="Ex.: Dentista" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={160} />
          <div className="flex gap-2">
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            <Input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="w-28" />
          </div>
          <Button size="sm" className="w-full rounded-xl" onClick={() => void save()}>Agendar</Button>
        </div>
      )}
      <div className="mt-2 space-y-1">
        {items.map((a) => (
          <div key={a.id} className="flex items-center gap-2 rounded-lg px-1.5 py-1.5 hover:bg-muted">
            <span className="w-12 shrink-0 text-center text-[10px] font-black text-muted-foreground">
              {a.date.slice(8, 10)}/{a.date.slice(5, 7)}
              {a.time ? <span className="block">{a.time}</span> : null}
            </span>
            <span className={`min-w-0 flex-1 truncate text-xs font-bold ${a.status === "concluido" ? "line-through opacity-60" : ""}`}>{a.title}</span>
            {a.status === "agendado" && (
              <button type="button" aria-label="Concluir" onClick={() => void change(a.id, "concluido")} className="text-muted-foreground hover:text-foreground">
                <Check className="size-3.5" />
              </button>
            )}
            <button type="button" aria-label="Cancelar" onClick={() => void change(a.id, "cancelado")} className="text-muted-foreground hover:text-destructive">
              <X className="size-3.5" />
            </button>
          </div>
        ))}
        {!items.length && <p className="py-3 text-xs text-muted-foreground">Nenhum compromisso. Peça à MIA: “marque dentista amanhã às 15h”.</p>}
      </div>
    </div>
  );
}
