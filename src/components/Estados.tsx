import { ESTADO_LABEL } from '../lib/despachos.ts';
import type { Urgencia } from '../lib/despachos.ts';
import type { NivelMargen } from '../lib/rentabilidad.ts';
import type { EstadoStock } from '../lib/stock.ts';
import type { EstadoDespacho } from '../state/types.ts';
import { Badge } from './Badge.tsx';
import type { Tono } from './Badge.tsx';

const MARGEN: Record<NivelMargen, [Tono, string]> = {
  ok: ['ok', 'Margen sano'],
  bajo: ['warn', 'Margen bajo'],
  pierde: ['danger', 'Pierde plata'],
};

export function NivelMargenBadge({ nivel }: { nivel: NivelMargen }) {
  const [tono, texto] = MARGEN[nivel];
  return <Badge tono={tono}>{texto}</Badge>;
}

const STOCK: Record<EstadoStock, [Tono, string]> = {
  agotado: ['danger', 'Sin stock'],
  critico: ['danger', 'Reponer ya'],
  atencion: ['warn', 'Reponer pronto'],
  ok: ['ok', 'En orden'],
  sobrestock: ['info', 'Sobrestock'],
  sin_rotacion: ['neutral', 'Sin ventas'],
};

export function EstadoStockBadge({ estado }: { estado: EstadoStock }) {
  const [tono, texto] = STOCK[estado];
  return <Badge tono={tono}>{texto}</Badge>;
}

const DESPACHO: Record<EstadoDespacho, Tono> = {
  pendiente: 'warn',
  armado: 'info',
  despachado: 'ok',
};

export function EstadoDespachoBadge({ estado }: { estado: EstadoDespacho }) {
  return <Badge tono={DESPACHO[estado]}>{ESTADO_LABEL[estado]}</Badge>;
}

const URGENCIA: Record<Urgencia, [Tono, string]> = {
  vencido: ['danger', 'Vencido'],
  hoy: ['warn', 'Hoy'],
  proximo: ['neutral', 'Próximo'],
};

export function UrgenciaBadge({ urgencia }: { urgencia: Urgencia }) {
  const [tono, texto] = URGENCIA[urgencia];
  return <Badge tono={tono}>{texto}</Badge>;
}
