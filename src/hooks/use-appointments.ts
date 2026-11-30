import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { listAppointments, type Appointment } from "@/lib/finance/appointments.functions";

/** Compromissos do período do calendário; recarrega quando a MIA registra algo (evento mia:finance-updated). */
export function useAppointments(companyId: string | null | undefined, first: string, last: string) {
  const list = useServerFn(listAppointments);
  const [items, setItems] = useState<Appointment[]>([]);
  const refresh = useCallback(async () => {
    if (!companyId) return;
    try {
      setItems(await list({ data: { companyId, first, last } }));
    } catch {
      /* painel opcional: o calendário de contas continua funcionando */
    }
  }, [companyId, first, last, list]);
  useEffect(() => {
    void refresh();
    const on = () => void refresh();
    window.addEventListener("mia:finance-updated", on);
    return () => window.removeEventListener("mia:finance-updated", on);
  }, [refresh]);
  return { items, refresh };
}
