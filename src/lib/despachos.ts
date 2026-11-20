import { diffDays } from './dates.ts';
import type { Despacho, EstadoDespacho, TipoEnvio } from '../state/types.ts';

export type Urgencia = 'vencido' | 'hoy' | 'proximo';

export const ESTADO_LABEL: Record<EstadoDespacho, string> = {
  pendiente: 'Para armar',
  armado: 'Armado',
  despachado: 'Despachado',
};

export const ENVIO_LABEL: Record<TipoEnvio, string> = {
  flex: 'Flex (moto)',
  correo: 'Correo',
  retiro: 'Retiro en punto',
};

const SIGUIENTE: Record<EstadoDespacho, EstadoDespacho | null> = {
  pendiente: 'armado',
  armado: 'despachado',
  despachado: null,
};

export function siguienteEstado(estado: EstadoDespacho): EstadoDespacho | null {
  return SIGUIENTE[estado];
}

/** Solo se avanza de a un paso: no se despacha algo que no se armo, ni se vuelve atras. */
export function puedePasar(desde: EstadoDespacho, hacia: EstadoDespacho): boolean {
  return SIGUIENTE[desde] === hacia;
}

/** Urgencia segun la fecha limite. Un despacho ya hecho no tiene urgencia. */
export function urgencia(d: Pick<Despacho, 'limite' | 'estado'>, hoy: string): Urgencia | null {
  if (d.estado === 'despachado') return null;
  const dias = diffDays(hoy, d.limite);
  if (dias < 0) return 'vencido';
  if (dias === 0) return 'hoy';
  return 'proximo';
}

const PESO_URGENCIA: Record<Urgencia, number> = { vencido: 0, hoy: 1, proximo: 2 };

/** Primero lo pendiente (vencido, hoy, proximo) y al final lo ya despachado. */
export function ordenarDespachos(lista: Despacho[], hoy: string): Despacho[] {
  const peso = (d: Despacho) => {
    const u = urgencia(d, hoy);
    return u === null ? 3 : PESO_URGENCIA[u];
  };
  return [...lista].sort((a, b) => peso(a) - peso(b) || a.limite.localeCompare(b.limite) || a.id.localeCompare(b.id));
}

export function contarPendientes(lista: Despacho[], hoy: string): { pendientes: number; vencidos: number } {
  let pendientes = 0;
  let vencidos = 0;
  for (const d of lista) {
    const u = urgencia(d, hoy);
    if (u === null) continue;
    pendientes += 1;
    if (u === 'vencido') vencidos += 1;
  }
  return { pendientes, vencidos };
}

/** Cuando vence, dicho como lo diria una persona: "Hoy", "Mañana", "Hace 2 días". */
export function etiquetaLimite(limite: string, hoy: string): string {
  const dias = diffDays(hoy, limite);
  if (dias === 0) return 'Hoy';
  if (dias === 1) return 'Mañana';
  if (dias === -1) return 'Ayer';
  return dias < 0 ? `Hace ${-dias} días` : `En ${dias} días`;
}
