import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { CalendarClock, Check, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  createAppointment,
  deleteAppointment,
  setAppointmentStatus,
  updateAppointment,
  type Appointment,
} from "@/lib/finance/appointments.functions";

const SOURCE_LABEL: Record<string, string> = { whatsapp: "WhatsApp com a MIA", ia: "MIA no app", app: "Cadastro manual" };
const STATUS_LABEL: Record<string, string> = { agendado: "Agendado", concluido: "Concluído", cancelado: "Cancelado" };
const brDate = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;

type Form = { title: string; date: string; time: string; notes: string };

function AppointmentForm({ value, onChange }: { value: Form; onChange: (v: Form) => void }) {
  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <Label htmlFor="ap-title">Descrição</Label>
        <Input id="ap-title" placeholder="Ex.: Reunião com cliente" value={value.title} maxLength={160} onChange={(e) => onChange({ ...value, title: e.target.value })} />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <Label htmlFor="ap-date">Data</Label>
          <Input id="ap-date" type="date" value={value.date} onChange={(e) => onChange({ ...value, date: e.target.value })} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="ap-time">Horário</Label>
          <Input id="ap-time" type="time" value={value.time} onChange={(e) => onChange({ ...value, time: e.target.value })} />
        </div>
      </div>
      <div className="space-y-1">
        <Label htmlFor="ap-notes">Observação (opcional)</Label>
        <Textarea id="ap-notes" rows={3} maxLength={500} value={value.notes} onChange={(e) => onChange({ ...value, notes: e.target.value })} />
      </div>
    </div>
  );
}

/**
 * Compromissos do período visível, com ver/editar/excluir. A MIA também agenda pelo chat e pelo WhatsApp.
 * `openId` permite que o calendário abra um compromisso específico.
 */
export function AppointmentsPanel({
  companyId,
  defaultDate,
  items,
  onChanged,
  openId,
  onOpenIdChange,
}: {
  companyId: string;
  defaultDate: string;
  items: Appointment[];
  onChanged: () => void;
  openId: string | null;
  onOpenIdChange: (id: string | null) => void;
}) {
  const create = useServerFn(createAppointment);
  const update = useServerFn(updateAppointment);
  const setStatus = useServerFn(setAppointmentStatus);
  const remove = useServerFn(deleteAppointment);
  const [mode, setMode] = useState<"new" | "view" | "edit" | null>(null);
  const [form, setForm] = useState<Form>({ title: "", date: defaultDate, time: "", notes: "" });
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const current = items.find((a) => a.id === openId) || null;

  useEffect(() => {
    if (openId) setMode("view");
  }, [openId]);

  const close = () => {
    setMode(null);
    onOpenIdChange(null);
  };
  const changed = () => {
    onChanged();
    window.dispatchEvent(new Event("mia:finance-updated"));
  };

  const save = async () => {
    if (!form.title.trim() || !form.date || !form.time) {
      toast.error("Preencha descrição, data e horário.");
      return;
    }
    setBusy(true);
    try {
      const payload = { companyId, title: form.title.trim(), date: form.date, time: form.time, notes: form.notes.trim() || null };
      if (mode === "edit" && current) await update({ data: { ...payload, id: current.id } });
      else await create({ data: payload });
      toast.success(mode === "edit" ? "Compromisso atualizado." : "Compromisso agendado.");
      close();
      changed();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Não foi possível salvar.");
    } finally {
      setBusy(false);
    }
  };

  const doDelete = async () => {
    if (!current) return;
    try {
      await remove({ data: { companyId, id: current.id } });
      toast.success("Compromisso excluído.");
      setConfirmDelete(false);
      close();
      changed();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Não foi possível excluir.");
    }
  };

  const complete = async (a: Appointment) => {
    try {
      await setStatus({ data: { companyId, id: a.id, status: a.status === "concluido" ? "agendado" : "concluido" } });
      changed();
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
        <Button
          size="sm"
          variant="ghost"
          className="h-7 px-2"
          aria-label="Novo compromisso"
          onClick={() => {
            setForm({ title: "", date: defaultDate, time: "", notes: "" });
            onOpenIdChange(null);
            setMode("new");
          }}
        >
          <Plus className="size-3.5" />
        </Button>
      </div>
      <div className="mt-2 space-y-1">
        {items.map((a) => (
          <div key={a.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-lg px-1.5 py-1.5 hover:bg-muted">
            <span className="w-12 shrink-0 text-center text-[10px] font-black text-muted-foreground">
              {a.date.slice(8, 10)}/{a.date.slice(5, 7)}
              {a.time ? <span className="block">{a.time}</span> : null}
            </span>
            <button type="button" onClick={() => onOpenIdChange(a.id)} className={`min-w-0 truncate text-left text-xs font-bold hover:underline ${a.status === "concluido" ? "line-through opacity-60" : ""}`}>
              {a.title}
            </button>
            <button type="button" aria-label={a.status === "concluido" ? "Reabrir" : "Concluir"} onClick={() => void complete(a)} className="shrink-0 text-muted-foreground hover:text-foreground">
              <Check className="size-3.5" />
            </button>
          </div>
        ))}
        {!items.length && <p className="py-3 text-xs text-muted-foreground">Nenhum compromisso. Peça à MIA: “marque dentista amanhã às 15h”.</p>}
      </div>

      <Dialog open={mode !== null} onOpenChange={(o) => !o && close()}>
        <DialogContent className="sm:max-w-md">
          {mode === "view" && current ? (
            <>
              <DialogHeader>
                <DialogTitle>{current.title}</DialogTitle>
                <DialogDescription>Detalhes do compromisso</DialogDescription>
              </DialogHeader>
              <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
                <dt className="text-muted-foreground">Data</dt>
                <dd className="font-semibold">{brDate(current.date)}</dd>
                <dt className="text-muted-foreground">Horário</dt>
                <dd className="font-semibold">{current.time || "Sem horário"}</dd>
                <dt className="text-muted-foreground">Observação</dt>
                <dd className="whitespace-pre-wrap font-semibold">{current.notes || "—"}</dd>
                <dt className="text-muted-foreground">Origem</dt>
                <dd className="font-semibold">{SOURCE_LABEL[current.source] || current.source}</dd>
                <dt className="text-muted-foreground">Situação</dt>
                <dd className="font-semibold">{STATUS_LABEL[current.status] || current.status}</dd>
              </dl>
              <DialogFooter className="gap-2 sm:gap-2">
                <Button variant="outline" className="text-destructive" onClick={() => setConfirmDelete(true)}>
                  <Trash2 className="size-4" /> Excluir
                </Button>
                <Button
                  onClick={() => {
                    setForm({ title: current.title, date: current.date, time: current.time || "", notes: current.notes || "" });
                    setMode("edit");
                  }}
                >
                  <Pencil className="size-4" /> Editar
                </Button>
              </DialogFooter>
            </>
          ) : mode === "new" || mode === "edit" ? (
            <>
              <DialogHeader>
                <DialogTitle>{mode === "edit" ? "Editar compromisso" : "Novo compromisso"}</DialogTitle>
                <DialogDescription>Aparece no calendário na data escolhida.</DialogDescription>
              </DialogHeader>
              <AppointmentForm value={form} onChange={setForm} />
              <DialogFooter>
                <Button variant="outline" onClick={close}>Cancelar</Button>
                <Button disabled={busy} onClick={() => void save()}>{mode === "edit" ? "Salvar alterações" : "Agendar"}</Button>
              </DialogFooter>
            </>
          ) : (
            <DialogHeader>
              <DialogTitle>Compromisso não encontrado</DialogTitle>
              <DialogDescription>Ele pode ter sido excluído.</DialogDescription>
            </DialogHeader>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir este compromisso?</AlertDialogTitle>
            <AlertDialogDescription>“{current?.title}” será removido da agenda e do calendário.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Voltar</AlertDialogCancel>
            <AlertDialogAction onClick={() => void doDelete()}>Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
