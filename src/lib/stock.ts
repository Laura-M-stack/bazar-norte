import { addDays } from './dates.ts';
import type { Publicacion, Venta } from '../state/types.ts';

export const VENTANA_DIAS = 30;
export const DIAS_AVISO_EXTRA = 7;
export const DIAS_SOBRESTOCK = 90;
export const COBERTURA_OBJETIVO = 30;

export type EstadoStock = 'agotado' | 'critico' | 'atencion' | 'ok' | 'sobrestock' | 'sin_rotacion';

/** Unidades vendidas de una publicacion entre dos fechas (inclusive). */
export function unidadesVendidas(ventas: Venta[], publicacionId: string, desde: string, hasta: string): number {
  let total = 0;
  for (const v of ventas) {
    if (v.publicacionId === publicacionId && v.fecha >= desde && v.fecha <= hasta) total += v.cantidad;
  }
  return total;
}

/** Ventas por dia, promedio de la ventana que termina hoy. */
export function ventasPorDia(ventas: Venta[], publicacionId: string, hoy: string, dias = VENTANA_DIAS): number {
  return unidadesVendidas(ventas, publicacionId, addDays(hoy, -(dias - 1)), hoy) / dias;
}

/** Para cuantos dias alcanza el stock al ritmo actual, o null si no hay ventas. */
export function diasDeStock(stock: number, porDia: number): number | null {
  if (porDia <= 0) return null;
  return stock / porDia;
}

export function estadoStock(pub: Pick<Publicacion, 'stock' | 'diasReposicion'>, porDia: number): EstadoStock {
  if (pub.stock <= 0) return 'agotado';
  const dias = diasDeStock(pub.stock, porDia);
  if (dias === null) return 'sin_rotacion';
  if (dias < pub.diasReposicion) return 'critico';
  if (dias < pub.diasReposicion + DIAS_AVISO_EXTRA) return 'atencion';
  if (dias > DIAS_SOBRESTOCK) return 'sobrestock';
  return 'ok';
}

/** Unidades a pedir para cubrir el tiempo de entrega mas la cobertura buscada. Nunca negativo. */
export function sugerirReposicion(
  pub: Pick<Publicacion, 'stock' | 'diasReposicion'>,
  porDia: number,
  cobertura = COBERTURA_OBJETIVO,
): number {
  if (porDia <= 0) return 0;
  return Math.max(0, Math.ceil(porDia * (pub.diasReposicion + cobertura)) - pub.stock);
}

/** Unidades que exceden lo que se vende en `diasMax` dias (todo el stock si no hay ventas). */
export function unidadesSobrantes(stock: number, porDia: number, diasMax = DIAS_SOBRESTOCK): number {
  if (stock <= 0) return 0;
  if (porDia <= 0) return stock;
  return Math.max(0, stock - Math.ceil(porDia * diasMax));
}

export function ajustarStock(actual: number, delta: number): number {
  return Math.max(0, actual + delta);
}

export function validarCantidad(valor: number): string | null {
  if (!Number.isFinite(valor) || !Number.isInteger(valor)) return 'Ingresá un número entero.';
  if (valor <= 0) return 'La cantidad tiene que ser mayor a cero.';
  if (valor > 100_000) return 'La cantidad es demasiado grande.';
  return null;
}

export const ESTADO_STOCK_GRAVEDAD: Record<EstadoStock, number> = {
  agotado: 0,
  critico: 1,
  atencion: 2,
  sin_rotacion: 3,
  sobrestock: 4,
  ok: 5,
};
