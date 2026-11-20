import type { Config, Publicacion, TipoPublicacion } from '../state/types.ts';

export interface Desglose {
  precio: number;
  costo: number;
  comision: number;
  impuestos: number;
  envio: number;
  ganancia: number;
  /** Ganancia sobre el precio, en porcentaje. */
  margen: number;
}

export type NivelMargen = 'pierde' | 'bajo' | 'ok';

export const MAX_AUMENTO = 300;
export const MIN_AUMENTO = -50;
export const PRECIO_MAXIMO = 10_000_000;

export function comisionPct(tipo: TipoPublicacion, config: Config): number {
  return tipo === 'premium' ? config.comisionPremium : config.comisionClasica;
}

/** Lo que paga el vendedor de envio por unidad: cero si lo paga el comprador. */
export function envioDe(pub: Pick<Publicacion, 'envioGratis' | 'costoEnvio'>): number {
  return pub.envioGratis ? pub.costoEnvio : 0;
}

export function desglosar(
  precio: number,
  costo: number,
  tipo: TipoPublicacion,
  envio: number,
  config: Config,
): Desglose {
  const comision = (precio * comisionPct(tipo, config)) / 100;
  const impuestos = (precio * config.impuestos) / 100;
  const ganancia = precio - costo - comision - impuestos - envio;
  return {
    precio,
    costo,
    comision,
    impuestos,
    envio,
    ganancia,
    margen: precio > 0 ? (ganancia / precio) * 100 : 0,
  };
}

export function desglosarPublicacion(pub: Publicacion, config: Config): Desglose {
  return desglosar(pub.precio, pub.costo, pub.tipo, envioDe(pub), config);
}

/**
 * Precio que deja el margen buscado despues de comision e impuestos, redondeado hacia arriba a $10.
 * Devuelve null si las comisiones mas el margen se comen todo el precio (no hay precio que lo logre).
 */
export function precioMinimo(
  costo: number,
  tipo: TipoPublicacion,
  envio: number,
  config: Config,
  margenPct: number,
): number | null {
  const parte = (comisionPct(tipo, config) + config.impuestos + margenPct) / 100;
  const divisor = 1 - parte;
  if (divisor <= 0.01) return null;
  return Math.ceil((costo + envio) / divisor / 10) * 10;
}

export function precioSugerido(pub: Publicacion, config: Config): number | null {
  return precioMinimo(pub.costo, pub.tipo, envioDe(pub), config, config.margenObjetivo);
}

export function nivelMargen(d: Pick<Desglose, 'ganancia' | 'margen'>, objetivo: number): NivelMargen {
  if (d.ganancia <= 0) return 'pierde';
  if (d.margen < objetivo) return 'bajo';
  return 'ok';
}

/** Costo despues de un aumento (o baja) porcentual, en pesos enteros y nunca menor a $1. */
export function aplicarAumento(costo: number, pct: number): number {
  return Math.max(1, Math.round(costo * (1 + pct / 100)));
}

export function validarAumento(pct: number): string | null {
  if (!Number.isFinite(pct)) return 'Ingresá un porcentaje.';
  if (pct === 0) return 'El porcentaje no puede ser cero.';
  if (pct < MIN_AUMENTO) return `La baja máxima es ${MIN_AUMENTO}%.`;
  if (pct > MAX_AUMENTO) return `El aumento máximo es ${MAX_AUMENTO}%.`;
  return null;
}

export function validarPrecio(precio: number): string | null {
  if (!Number.isFinite(precio) || !Number.isInteger(precio)) return 'Ingresá el precio en pesos enteros.';
  if (precio <= 0) return 'El precio tiene que ser mayor a cero.';
  if (precio > PRECIO_MAXIMO) return 'El precio es demasiado alto.';
  return null;
}

export function validarConfig(c: Config): string | null {
  const campos: Array<[string, number]> = [
    ['La comisión clásica', c.comisionClasica],
    ['La comisión premium', c.comisionPremium],
    ['Los impuestos', c.impuestos],
    ['El margen objetivo', c.margenObjetivo],
  ];
  for (const [nombre, valor] of campos) {
    if (!Number.isFinite(valor)) return `${nombre} tiene que ser un número.`;
    if (valor < 0) return `${nombre} no puede ser negativo.`;
    if (valor > 60) return `${nombre} no puede superar el 60%.`;
  }
  if (c.margenObjetivo < 1) return 'El margen objetivo tiene que ser de al menos 1%.';
  if (c.comisionClasica + c.impuestos + c.margenObjetivo >= 99) {
    return 'Comisión, impuestos y margen suman casi todo el precio: no hay precio posible.';
  }
  if (c.comisionPremium + c.impuestos + c.margenObjetivo >= 99) {
    return 'Comisión, impuestos y margen suman casi todo el precio: no hay precio posible.';
  }
  return null;
}
