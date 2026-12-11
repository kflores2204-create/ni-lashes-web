-- 0003: agenda por duracion del servicio + limites anti-spam en crear_cita
-- Un turno ocupa [hora, hora + duracion del servicio). Dos citas no pueden solaparse.

drop function if exists public.horarios_ocupados(date);
create or replace function public.horarios_ocupados(p_fecha date)
returns table(hora text, minutos int)
language sql security definer set search_path = public stable as $$
  select a.appointment_time, coalesce(i.duration_minutes, 90)
  from appointments a left join items i on i.id = a.item_id
  where a.appointment_date = p_fecha and a.status in ('pending','confirmed');
$$;
revoke all on function public.horarios_ocupados(date) from public;
grant execute on function public.horarios_ocupados(date) to anon, authenticated;

create index if not exists appointments_telefono_idx on public.appointments (client_phone, created_at);

create or replace function public.crear_cita(
  p_item_id bigint, p_nombre text, p_telefono text, p_email text,
  p_fecha date, p_hora text, p_notas text
) returns bigint
language plpgsql security definer set search_path = public as $$
declare
  v_id bigint; v_tel text; v_dur int; v_ini int; v_hoy date; v_ahora int;
begin
  if length(trim(coalesce(p_nombre,''))) < 2 or length(p_nombre) > 120 then raise exception 'Nombre invalido'; end if;
  v_tel := regexp_replace(coalesce(p_telefono,''), '[^0-9]', '', 'g');
  if length(v_tel) < 9 or length(v_tel) > 15 then raise exception 'WhatsApp invalido'; end if;
  if coalesce(p_hora,'') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then raise exception 'Hora invalida'; end if;
  v_hoy := (now() at time zone 'America/Lima')::date;
  v_ahora := extract(hour from now() at time zone 'America/Lima')::int * 60 + extract(minute from now() at time zone 'America/Lima')::int;
  if p_fecha < v_hoy then raise exception 'La fecha ya paso'; end if;
  if p_fecha > v_hoy + 90 then raise exception 'Solo se reserva con hasta 90 dias de anticipacion'; end if;
  if extract(dow from p_fecha) = 0 then raise exception 'Domingo cerrado'; end if;
  v_ini := split_part(p_hora,':',1)::int * 60 + split_part(p_hora,':',2)::int;
  if p_fecha = v_hoy and v_ini <= v_ahora then raise exception 'Ese horario ya paso, elige otro'; end if;

  select coalesce(duration_minutes, 90) into v_dur from items where id = p_item_id and type='service' and is_active;
  if v_dur is null then raise exception 'Servicio no disponible'; end if;

  -- Serializa las reservas del mismo dia para que dos personas no tomen turnos que se solapan
  perform pg_advisory_xact_lock(hashtext('cita:' || p_fecha::text));

  -- Anti-spam: limites por numero de WhatsApp y limite global de seguridad
  if (select count(*) from appointments where client_phone = v_tel and status in ('pending','confirmed') and appointment_date >= v_hoy) >= 2 then
    raise exception 'Ya tienes 2 citas vigentes con este numero. Escribenos por WhatsApp para cambiar o agregar otra';
  end if;
  if (select count(*) from appointments where client_phone = v_tel and created_at > now() - interval '24 hours') >= 4 then
    raise exception 'Demasiados intentos con este numero. Escribenos por WhatsApp';
  end if;
  if (select count(*) from appointments where created_at > now() - interval '1 hour') >= 40 then
    raise exception 'Alta demanda en este momento. Reserva por WhatsApp o intenta en unos minutos';
  end if;

  if exists (
    select 1 from appointments a left join items i on i.id = a.item_id
    where a.appointment_date = p_fecha and a.status in ('pending','confirmed')
      and v_ini < (split_part(a.appointment_time,':',1)::int*60 + split_part(a.appointment_time,':',2)::int + coalesce(i.duration_minutes, 90))
      and (split_part(a.appointment_time,':',1)::int*60 + split_part(a.appointment_time,':',2)::int) < v_ini + v_dur
  ) then
    raise exception 'Ese turno ya fue reservado, elige otro';
  end if;

  begin
    insert into appointments (item_id, client_name, client_phone, client_email, appointment_date, appointment_time, notes)
    values (p_item_id, trim(p_nombre), v_tel, nullif(trim(coalesce(p_email,'')),''), p_fecha, p_hora, nullif(left(coalesce(p_notas,''),500),''))
    returning id into v_id;
  exception when unique_violation then
    raise exception 'Ese turno ya fue reservado, elige otro';
  end;
  return v_id;
end $$;
revoke all on function public.crear_cita(bigint,text,text,text,date,text,text) from public;
grant execute on function public.crear_cita(bigint,text,text,text,date,text,text) to anon, authenticated;
