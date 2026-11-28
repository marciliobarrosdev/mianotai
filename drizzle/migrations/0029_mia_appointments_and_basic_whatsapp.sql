CREATE TABLE public.fin_compromisso (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.company(id) ON DELETE CASCADE,
  created_by uuid,
  titulo text NOT NULL,
  data date NOT NULL,
  hora time,
  notas text,
  status text NOT NULL DEFAULT 'agendado' CHECK (status IN ('agendado','concluido','cancelado')),
  fonte text NOT NULL DEFAULT 'app',
  ai_command_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX fin_compromisso_company_data ON public.fin_compromisso(company_id, data);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.fin_compromisso TO authenticated;
GRANT ALL ON public.fin_compromisso TO service_role;
ALTER TABLE public.fin_compromisso ENABLE ROW LEVEL SECURITY;
CREATE POLICY fin_compromisso_access ON public.fin_compromisso FOR ALL TO authenticated
  USING (public.has_company_access(company_id)) WITH CHECK (public.has_company_access(company_id));

CREATE OR REPLACE FUNCTION public.company_has_plan_feature(_company_id uuid, _feature text)
 RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO ''
AS $function$
DECLARE
  _slug text;
  _is_free boolean := false;
  _found boolean := false;
BEGIN
  SELECT pg_catalog.lower(plan.slug), plan.is_free INTO _slug, _is_free
  FROM public.subscription AS subscription
  JOIN public.plan AS plan ON plan.id = subscription.plan_id
  WHERE subscription.company_id = _company_id
    AND subscription.status IN ('active', 'trialing', 'past_due')
  ORDER BY subscription.created_at DESC LIMIT 1;

  IF _slug IS NULL THEN
    SELECT pg_catalog.lower(plan.slug), plan.is_free INTO _slug, _is_free
    FROM public.company AS company
    JOIN public.plan AS plan ON plan.slug = company.selected_plan_slug AND plan.ativo = true
    WHERE company.id = _company_id AND company.status_cobranca = 'trial' AND company.trial_ate > pg_catalog.now()
    LIMIT 1;
  END IF;

  _found := _slug IS NOT NULL;
  _slug := COALESCE(_slug, 'starter');
  RETURN CASE pg_catalog.lower(COALESCE(_feature, ''))
    WHEN 'financeiro' THEN true
    WHEN 'google_calendar' THEN _slug IN ('pro', 'business')
    -- WhatsApp com a MIA: Basic e PRO (pagos); Gratuito nunca.
    WHEN 'automacoes' THEN _found AND NOT COALESCE(_is_free, false) AND _slug IN ('starter', 'pro', 'business')
    WHEN 'api_webhooks' THEN _slug IN ('pro', 'business')
    ELSE false
  END;
END;
$function$;