ALTER TABLE public.platform_support_channel
  ADD COLUMN IF NOT EXISTS last_webhook_at timestamptz,
  ADD COLUMN IF NOT EXISTS last_poll_at timestamptz,
  ADD COLUMN IF NOT EXISTS poll_floor_at timestamptz NOT NULL DEFAULT now();

CREATE OR REPLACE FUNCTION public.dispatch_marcia_push()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
DECLARE _token text;
BEGIN
  SELECT token INTO _token FROM public.push_dispatch_secret WHERE id;
  IF _token IS NULL THEN RETURN NEW; END IF;
  BEGIN
    -- Stable production address (survives renames and domain changes).
    PERFORM net.http_post(
      url := 'https://project--f54f07b5-8433-432b-b823-85fcefad1fdc.lovable.app/api/public/push/dispatch',
      headers := jsonb_build_object('Content-Type','application/json','x-push-token',_token),
      body := jsonb_build_object('notificationId', NEW.id)
    );
  EXCEPTION WHEN OTHERS THEN NULL;
  END;
  RETURN NEW;
END $function$;