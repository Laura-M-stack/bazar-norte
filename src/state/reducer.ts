import { puedePasar } from '../lib/despachos.ts';
import { crearDatosDemo } from '../lib/seed.ts';
import { aplicarAumento, validarAumento, validarConfig, validarPrecio } from '../lib/rentabilidad.ts';
import { ajustarStock } from '../lib/stock.ts';
import type { AppData, Categoria, Config, EstadoDespacho } from './types.ts';

export type Accion =
  | { type: 'precio/fijar'; id: string; precio: number }
  | { type: 'precios/aplicar'; cambios: Array<{ id: string; precio: number }> }
  | { type: 'costos/aumentar'; pct: number; categoria: Categoria | 'todas' }
  | { type: 'stock/ajustar'; id: string; delta: number }
  | { type: 'despacho/estado'; id: string; estado: EstadoDespacho }
  | { type: 'config/guardar'; config: Config }
  | { type: 'reiniciar'; hoy: string };

export function reducer(data: AppData, accion: Accion): AppData {
  switch (accion.type) {
    case 'precio/fijar': {
      if (validarPrecio(accion.precio)) return data;
      if (!data.publicaciones.some((p) => p.id === accion.id)) return data;
      return {
        ...data,
        publicaciones: data.publicaciones.map((p) => (p.id === accion.id ? { ...p, precio: accion.precio } : p)),
      };
    }
    case 'precios/aplicar': {
      // Se descartan los cambios invalidos en vez de aplicar solo una parte de la lista a medias.
      const validos = new Map(accion.cambios.filter((c) => !validarPrecio(c.precio)).map((c) => [c.id, c.precio]));
      if (validos.size === 0) return data;
      return {
        ...data,
        publicaciones: data.publicaciones.map((p) => (validos.has(p.id) ? { ...p, precio: validos.get(p.id)! } : p)),
      };
    }
    case 'costos/aumentar': {
      if (validarAumento(accion.pct)) return data;
      return {
        ...data,
        publicaciones: data.publicaciones.map((p) =>
          accion.categoria === 'todas' || p.categoria === accion.categoria
            ? { ...p, costo: aplicarAumento(p.costo, accion.pct) }
            : p,
        ),
      };
    }
    case 'stock/ajustar': {
      if (!Number.isInteger(accion.delta) || accion.delta === 0) return data;
      return {
        ...data,
        publicaciones: data.publicaciones.map((p) =>
          p.id === accion.id ? { ...p, stock: ajustarStock(p.stock, accion.delta) } : p,
        ),
      };
    }
    case 'despacho/estado': {
      const actual = data.despachos.find((d) => d.id === accion.id);
      if (!actual || !puedePasar(actual.estado, accion.estado)) return data;
      return {
        ...data,
        despachos: data.despachos.map((d) => (d.id === accion.id ? { ...d, estado: accion.estado } : d)),
      };
    }
    case 'config/guardar': {
      if (validarConfig(accion.config)) return data;
      return { ...data, config: { ...accion.config } };
    }
    case 'reiniciar':
      return crearDatosDemo(accion.hoy);
  }
}
