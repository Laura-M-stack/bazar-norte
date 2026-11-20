import { addDays } from './dates.ts';
import { desglosar, desglosarPublicacion, envioDe, nivelMargen } from './rentabilidad.ts';
import { estadoStock, unidadesSobrantes, ventasPorDia } from './stock.ts';
import { contarPendientes } from './despachos.ts';
import type { AppData } from '../state/types.ts';

export interface PuntoIngreso {
  fecha: string;
  total: number;
}

/** A donde fue cada peso facturado. Las partes suman exactamente `ingresos`. */
export interface Reparto {
  ingresos: number;
  costo: number;
  comision: number;
  impuestos: number;
  envios: number;
  ganancia: number;
}

export interface Kpis {
  ingresos30: number;
  ingresosPrevios30: number;
  /** Variacion contra los 30 dias anteriores, o null si no hay base de comparacion. */
  variacionIngresos: number | null;
  gananciaPrevios30: number;
  reparto: Reparto;
  /** Ganancia sobre ingresos de los ultimos 30 dias, en porcentaje. */
  margen30: number;
  publicacionesPierden: number;
  publicacionesMargenBajo: number;
  /** Plata puesta en mercaderia que excede lo que se vende en 90 dias. */
  capitalParado: number;
  enRiesgoDeStock: number;
  despachosPendientes: number;
  despachosVencidos: number;
  ultimosSieteDias: PuntoIngreso[];
}

function repartoVacio(): Reparto {
  return { ingresos: 0, costo: 0, comision: 0, impuestos: 0, envios: 0, ganancia: 0 };
}

/** Reparto de las ventas de cada publicacion entre dos fechas (inclusive). */
export function repartoPorPublicacion(data: AppData, desde: string, hasta: string): Map<string, Reparto> {
  const porId = new Map(data.publicaciones.map((p) => [p.id, p]));
  const out = new Map<string, Reparto>();
  for (const v of data.ventas) {
    if (v.fecha < desde || v.fecha > hasta) continue;
    const pub = porId.get(v.publicacionId);
    if (!pub) continue;
    const d = desglosar(v.precio, v.costo, pub.tipo, envioDe(pub), data.config);
    const r = out.get(pub.id) ?? repartoVacio();
    r.ingresos += d.precio * v.cantidad;
    r.costo += d.costo * v.cantidad;
    r.comision += d.comision * v.cantidad;
    r.impuestos += d.impuestos * v.cantidad;
    r.envios += d.envio * v.cantidad;
    r.ganancia += d.ganancia * v.cantidad;
    out.set(pub.id, r);
  }
  return out;
}

/** Reparto de todas las ventas entre dos fechas (inclusive). */
export function repartoEntre(data: AppData, desde: string, hasta: string): Reparto {
  const total = repartoVacio();
  for (const r of repartoPorPublicacion(data, desde, hasta).values()) {
    total.ingresos += r.ingresos;
    total.costo += r.costo;
    total.comision += r.comision;
    total.impuestos += r.impuestos;
    total.envios += r.envios;
    total.ganancia += r.ganancia;
  }
  return total;
}

export function variacionPorcentual(actual: number, anterior: number): number | null {
  if (anterior <= 0) return null;
  return Math.round(((actual - anterior) / anterior) * 100);
}

export function ultimosDias(data: AppData, hoy: string, cantidad = 7): PuntoIngreso[] {
  const out: PuntoIngreso[] = [];
  for (let i = cantidad - 1; i >= 0; i--) {
    const fecha = addDays(hoy, -i);
    out.push({ fecha, total: Math.round(repartoEntre(data, fecha, fecha).ingresos) });
  }
  return out;
}

export function calcularKpis(data: AppData, hoy: string): Kpis {
  const reparto = repartoEntre(data, addDays(hoy, -29), hoy);
  const previo = repartoEntre(data, addDays(hoy, -59), addDays(hoy, -30));

  let pierden = 0;
  let margenBajo = 0;
  let riesgo = 0;
  let capitalParado = 0;
  for (const pub of data.publicaciones) {
    const nivel = nivelMargen(desglosarPublicacion(pub, data.config), data.config.margenObjetivo);
    if (nivel === 'pierde') pierden += 1;
    if (nivel === 'bajo') margenBajo += 1;
    const porDia = ventasPorDia(data.ventas, pub.id, hoy);
    const estado = estadoStock(pub, porDia);
    if (estado === 'agotado' || estado === 'critico') riesgo += 1;
    capitalParado += pub.costo * unidadesSobrantes(pub.stock, porDia);
  }
  const { pendientes, vencidos } = contarPendientes(data.despachos, hoy);

  return {
    ingresos30: reparto.ingresos,
    ingresosPrevios30: previo.ingresos,
    variacionIngresos: variacionPorcentual(reparto.ingresos, previo.ingresos),
    gananciaPrevios30: previo.ganancia,
    reparto,
    margen30: reparto.ingresos > 0 ? (reparto.ganancia / reparto.ingresos) * 100 : 0,
    publicacionesPierden: pierden,
    publicacionesMargenBajo: margenBajo,
    capitalParado,
    enRiesgoDeStock: riesgo,
    despachosPendientes: pendientes,
    despachosVencidos: vencidos,
    ultimosSieteDias: ultimosDias(data, hoy, 7),
  };
}
