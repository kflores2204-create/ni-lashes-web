// Conexion con la plataforma Confianza OS: el catalogo de servicios y las reservas viven alla.
// Se activa solo si las variables de entorno estan definidas; si no, la web sigue con su flujo anterior.
import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_PLATAFORMA_URL || '';
const key = import.meta.env.VITE_PLATAFORMA_ANON_KEY || '';
export const SLUG_RESERVAS = import.meta.env.VITE_RESERVAS_SLUG || '';
const URL_RESERVAS = import.meta.env.VITE_RESERVAS_URL || ''; // ej. https://<plataforma>/reservar/ni-lashes

export const plataformaActiva = Boolean(url && key && SLUG_RESERVAS && url.includes('supabase.co'));
const cliente = plataformaActiva ? createClient(url, key, { auth: { persistSession: false } }) : null;

/** Lleva a la clienta a la pagina de reserva de la plataforma (con el servicio elegido, si hay). */
export function irAReservar(servicio) {
  if (!URL_RESERVAS) return false;
  const destino = new URL(URL_RESERVAS);
  if (servicio?.plataforma_id) destino.searchParams.set('servicio', servicio.plataforma_id);
  window.location.assign(destino.toString());
  return true;
}

/** Servicios publicados en la plataforma, con la forma que usa el catalogo de esta web. */
export async function serviciosDePlataforma() {
  const { data, error } = await cliente.rpc('reservas_publico', { p_slug: SLUG_RESERVAS });
  if (error) throw new Error('No se pudo cargar el catálogo. Intenta de nuevo en unos minutos.');
  return (data?.servicios || []).map((s) => {
    const total = Number(s.precio);
    const base = Number((total / 1.18).toFixed(2));
    return {
      id: s.id,
      plataforma_id: s.id,
      type: 'service',
      name: s.nombre,
      description: s.descripcion,
      category: s.categoria || 'Servicios',
      image_url: s.imagen,
      duration_minutes: s.duracion,
      is_active: true,
      price: base,
      igv_percent: 18,
      igv_amount: Number((total - base).toFixed(2)),
      total_price: total,
    };
  });
}
