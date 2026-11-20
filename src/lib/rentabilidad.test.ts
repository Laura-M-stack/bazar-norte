import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  aplicarAumento,
  desglosar,
  desglosarPublicacion,
  envioDe,
  nivelMargen,
  precioMinimo,
  precioSugerido,
  validarAumento,
  validarConfig,
  validarPrecio,
} from './rentabilidad.ts';
import { CONFIG_INICIAL } from './seed.ts';
import type { Publicacion } from '../state/types.ts';

const cfg = CONFIG_INICIAL; // clasica 13, premium 18, impuestos 6, objetivo 20

const pub = (extra: Partial<Publicacion> = {}): Publicacion => ({
  id: 'p', titulo: 't', sku: 's', categoria: 'Cocina', costo: 10000, precio: 20000, stock: 10,
  tipo: 'clasica', envioGratis: false, costoEnvio: 0, diasReposicion: 10, ...extra,
});

test('desglose: lo que queda es precio menos costo, comision, impuestos y envio', () => {
  const d = desglosar(20000, 10000, 'clasica', 0, cfg);
  assert.equal(d.comision, 2600);
  assert.equal(d.impuestos, 1200);
  assert.equal(d.ganancia, 6200);
  assert.equal(d.margen, 31);
});

test('la comision premium es mayor que la clasica', () => {
  const clasica = desglosar(20000, 10000, 'clasica', 0, cfg);
  const premium = desglosar(20000, 10000, 'premium', 0, cfg);
  assert.ok(premium.ganancia < clasica.ganancia);
});

test('el envio solo cuenta cuando es gratis para el comprador', () => {
  assert.equal(envioDe(pub({ envioGratis: false, costoEnvio: 5000 })), 0);
  assert.equal(envioDe(pub({ envioGratis: true, costoEnvio: 5000 })), 5000);
  const con = desglosarPublicacion(pub({ envioGratis: true, costoEnvio: 5000 }), cfg);
  const sin = desglosarPublicacion(pub(), cfg);
  assert.equal(sin.ganancia - con.ganancia, 5000);
});

test('un precio en cero no divide por cero', () => {
  const d = desglosar(0, 100, 'clasica', 0, cfg);
  assert.equal(d.margen, 0);
  assert.ok(d.ganancia < 0);
});

test('niveles de margen: pierde, bajo y ok', () => {
  assert.equal(nivelMargen({ ganancia: -1, margen: -0.1 }, 20), 'pierde');
  assert.equal(nivelMargen({ ganancia: 0, margen: 0 }, 20), 'pierde');
  assert.equal(nivelMargen({ ganancia: 100, margen: 19.9 }, 20), 'bajo');
  assert.equal(nivelMargen({ ganancia: 100, margen: 20 }, 20), 'ok');
});

test('precio minimo: con ese precio se llega al margen buscado', () => {
  for (const tipo of ['clasica', 'premium'] as const) {
    for (const envio of [0, 4200]) {
      const precio = precioMinimo(12500, tipo, envio, cfg, 20);
      assert.ok(precio !== null);
      const d = desglosar(precio, 12500, tipo, envio, cfg);
      assert.ok(d.margen >= 20 - 1e-9, `margen ${d.margen} con ${tipo} y envio ${envio}`);
      // Y es el minimo: $10 menos ya no alcanza.
      const menos = desglosar(precio - 10, 12500, tipo, envio, cfg);
      assert.ok(menos.margen < 20);
    }
  }
});

test('precio minimo se redondea hacia arriba a multiplos de $10', () => {
  const precio = precioMinimo(9999, 'clasica', 0, cfg, 20);
  assert.equal(precio! % 10, 0);
});

test('precio minimo es null si comisiones y margen se comen todo el precio', () => {
  const extremo = { ...cfg, comisionClasica: 50, impuestos: 30 };
  assert.equal(precioMinimo(1000, 'clasica', 0, extremo, 20), null);
});

test('precio sugerido usa el margen objetivo y el envio de la publicacion', () => {
  const sugerido = precioSugerido(pub({ envioGratis: true, costoEnvio: 4000 }), cfg);
  assert.ok(sugerido !== null);
  const d = desglosarPublicacion(pub({ envioGratis: true, costoEnvio: 4000, precio: sugerido }), cfg);
  assert.ok(d.margen >= cfg.margenObjetivo - 1e-9);
});

test('aumento de costos: redondea a pesos enteros y nunca baja de $1', () => {
  assert.equal(aplicarAumento(1000, 10), 1100);
  assert.equal(aplicarAumento(333, 10), 366);
  assert.equal(aplicarAumento(1000, -50), 500);
  assert.equal(aplicarAumento(1, -50), 1);
});

test('validacion del porcentaje de aumento', () => {
  assert.equal(validarAumento(12), null);
  assert.equal(validarAumento(-10), null);
  assert.ok(validarAumento(0));
  assert.ok(validarAumento(Number.NaN));
  assert.ok(validarAumento(301));
  assert.ok(validarAumento(-51));
});

test('validacion del precio', () => {
  assert.equal(validarPrecio(15900), null);
  assert.ok(validarPrecio(0));
  assert.ok(validarPrecio(-5));
  assert.ok(validarPrecio(10.5));
  assert.ok(validarPrecio(Number.NaN));
  assert.ok(validarPrecio(50_000_000));
});

test('validacion de la configuracion', () => {
  assert.equal(validarConfig(cfg), null);
  assert.ok(validarConfig({ ...cfg, comisionClasica: -1 }));
  assert.ok(validarConfig({ ...cfg, impuestos: 70 }));
  assert.ok(validarConfig({ ...cfg, margenObjetivo: 0 }));
  assert.ok(validarConfig({ ...cfg, comisionClasica: Number.NaN }));
  assert.ok(validarConfig({ ...cfg, comisionClasica: 40, impuestos: 40, margenObjetivo: 20 }));
  assert.ok(validarConfig({ ...cfg, comisionPremium: 40, impuestos: 40, margenObjetivo: 20 }));
});
