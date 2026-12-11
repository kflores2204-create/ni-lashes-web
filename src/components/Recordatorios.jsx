import React, { useState, useEffect } from 'react';
import { MessageCircle, CheckCircle2, RefreshCw, Send } from 'lucide-react';
import {
  fetchAppointments, getWhatsAppUrl, normalizePhone, reminderMessage,
  markReminderSent, localDateStr
} from '../services/api';

// Recordatorios sin costo: cada boton abre WhatsApp con el mensaje listo.
// WhatsApp no permite enviar a varias personas en un solo clic, por eso
// "Enviar a todas" las recorre una por una con el boton "Siguiente".
export default function Recordatorios() {
  const [dia, setDia] = useState(localDateStr(1)); // por defecto: manana
  const [citas, setCitas] = useState([]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(null);
  const [cola, setCola] = useState(null); // indice actual del envio masivo

  const cargar = async () => {
    setCargando(true);
    setError(null);
    try {
      const data = await fetchAppointments(dia, 'all');
      setCitas(data.filter(a => a.status === 'pending' || a.status === 'confirmed'));
    } catch (e) {
      setError(e.message);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => { setCola(null); cargar(); }, [dia]);

  const enviar = async (cita) => {
    window.open(getWhatsAppUrl(reminderMessage(cita), normalizePhone(cita.client_phone)), '_blank');
    try {
      await markReminderSent(cita.id);
      setCitas(prev => prev.map(c => c.id === cita.id ? { ...c, reminder_sent_at: new Date().toISOString() } : c));
    } catch (e) {
      setError(e.message);
    }
  };

  const pendientes = citas.filter(c => !c.reminder_sent_at);
  const actual = cola !== null ? pendientes[0] : null;

  const iniciarCola = () => setCola(0);
  const siguiente = async () => {
    if (actual) await enviar(actual);
    if (pendientes.length <= 1) setCola(null);
  };

  return (
    <div className="space-y-5">
      <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 text-xs font-semibold text-slate-600">
          <span>Día:</span>
          <input type="date" value={dia} onChange={(e) => setDia(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          <button onClick={() => setDia(localDateStr(1))} className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200">Mañana</button>
          <button onClick={() => setDia(localDateStr(0))} className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200">Hoy</button>
          <button onClick={cargar} className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200" aria-label="Actualizar">
            <RefreshCw className={`w-4 h-4 ${cargando ? 'animate-spin' : ''}`} />
          </button>
        </div>
        <button
          onClick={iniciarCola}
          disabled={pendientes.length === 0 || cola !== null}
          className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white rounded-xl text-xs font-bold"
        >
          <Send className="w-4 h-4" />
          <span>Enviar a todas ({pendientes.length})</span>
        </button>
      </div>

      {error && <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">{error}</div>}

      {actual && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-emerald-900">
            Siguiente: <strong>{actual.client_name}</strong> · {actual.appointment_time} hrs
            <span className="text-emerald-700"> ({pendientes.length} por enviar)</span>
          </div>
          <div className="flex gap-2">
            <button onClick={siguiente} className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold">
              Abrir WhatsApp y continuar
            </button>
            <button onClick={() => setCola(null)} className="px-3 py-2 bg-white border border-emerald-200 rounded-xl text-xs">Detener</button>
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
        {citas.length === 0 && !cargando && (
          <div className="p-8 text-center text-xs text-slate-400">No hay citas vigentes para este día.</div>
        )}
        {citas.map(c => (
          <div key={c.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm">
              <div className="font-bold text-slate-900">{c.appointment_time} · {c.client_name}</div>
              <div className="text-xs text-slate-500">{c.item?.name || 'Servicio'} · {c.client_phone}</div>
            </div>
            {c.reminder_sent_at ? (
              <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="w-4 h-4" /> Enviado
                <button onClick={() => enviar(c)} className="ml-2 underline text-slate-500 font-normal">reenviar</button>
              </span>
            ) : (
              <button onClick={() => enviar(c)} className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold">
                <MessageCircle className="w-4 h-4" /> Recordar por WhatsApp
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
