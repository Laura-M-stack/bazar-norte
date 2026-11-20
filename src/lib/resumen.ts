import { addDays } from './dates.ts';
import { repartoPorPublicacion } from './kpis.ts';
import { desglosarPublicacion, nivelMargen, precioSugerido } from './rentabilidad.ts';
import type { Desglose, NivelMargen } from './rentabilidad.ts';
import { diasDeStock, estadoStock, sugerirReposicion, unidadesSobrantes, unidadesVendidas, ventasPorDia } from './stock.ts';
import type { EstadoStock } from './stock.ts';
import type { AppData, Publicacion } from '../state/types.ts';

export interface FilaPublicacion {
  pub: Publicacion;
  /** Lo que queda por unidad al precio actual. */
  unitario: Desglose;
  nivel: NivelMargen;
  unidades30: number;
  ingresos30: number;
  ganancia30: number;
  porDia: number;
  estado: EstadoStock;
  dias: number | null;
  sugerido: number | null;
  reponer: number;
  sobrantes: number;
}

/** Una fila por publicacion con todo lo que las pantallas necesitan para mostrar y ordenar. */
export function resumirPublicaciones(data: AppData, hoy: string): FilaPublicacion[] {
  const desde = addDays(hoy, -29);
  const repartos = repartoPorPublicacion(data, desde, hoy);
  return data.publicaciones.map((pub) => {
    const unitario = desglosarPublicacion(pub, data.config);
    const porDia = ventasPorDia(data.ventas, pub.id, hoy);
    const r = repartos.get(pub.id);
    return {
      pub,
      unitario,
      nivel: nivelMargen(unitario, data.config.margenObjetivo),
      unidades30: unidadesVendidas(data.ventas, pub.id, desde, hoy),
      ingresos30: r?.ingresos ?? 0,
      ganancia30: r?.ganancia ?? 0,
      porDia,
      estado: estadoStock(pub, porDia),
      dias: diasDeStock(pub.stock, porDia),
      sugerido: precioSugerido(pub, data.config),
      reponer: sugerirReposicion(pub, porDia),
      sobrantes: unidadesSobrantes(pub.stock, porDia),
    };
  });
}
