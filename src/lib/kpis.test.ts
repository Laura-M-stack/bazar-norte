import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addDays } from './dates.ts';
import { calcularKpis, repartoEntre, variacionPorcentual } from './kpis.ts';
import { crearDatosDemo } from './seed.ts';

const hoy = '2026-11-20';

test('el reparto suma exactamente lo facturado', () => {
  const data = crearDatosDemo(hoy);
  const r = repartoEntre(data, addDays(hoy, -29), hoy);
  const suma = r.costo + r.comision + r.impuestos + r.envios + r.ganancia;
  assert.ok(Math.abs(suma - r.ingresos) < 0.01, `${suma} vs ${r.ingresos}`);
});

test('los datos de ejemplo muestran una situacion realista', () => {
  const k = calcularKpis(crearDatosDemo(hoy), hoy);
  assert.ok(k.ingresos30 > 0);
  assert.ok(k.reparto.ganancia > 0, 'en conjunto hay ganancia');
  assert.ok(k.margen30 > 5 && k.margen30 < 40, `margen ${k.margen30}`);
  assert.equal(k.publicacionesPierden, 2);
  assert.ok(k.publicacionesMargenBajo >= 3);
  assert.ok(k.capitalParado > 0);
  assert.ok(k.enRiesgoDeStock >= 2);
  assert.equal(k.despachosVencidos, 2);
  assert.equal(k.ultimosSieteDias.length, 7);
  assert.equal(k.ultimosSieteDias[6].fecha, hoy);
});

test('los datos de un mismo dia son siempre iguales', () => {
  assert.deepEqual(crearDatosDemo(hoy), crearDatosDemo(hoy));
});

test('el historial siempre termina hoy: cada dia genera sus propios datos', () => {
  const otro = crearDatosDemo('2026-12-05');
  assert.ok(otro.ventas.some((v) => v.fecha === '2026-12-05'));
  assert.ok(otro.ventas.every((v) => v.fecha <= '2026-12-05'));
  assert.equal(otro.generadoEl, '2026-12-05');
});

test('un velador agotado no tiene ventas en los ultimos dias', () => {
  const data = crearDatosDemo(hoy);
  const velador = data.publicaciones.find((p) => p.sku === 'ILU-019')!;
  assert.equal(velador.stock, 0);
  assert.ok(!data.ventas.some((v) => v.publicacionId === velador.id && v.fecha > addDays(hoy, -3)));
});

test('variacion porcentual sin base de comparacion es null', () => {
  assert.equal(variacionPorcentual(100, 0), null);
  assert.equal(variacionPorcentual(110, 100), 10);
  assert.equal(variacionPorcentual(90, 100), -10);
});

test('un mes sin ventas no rompe los indicadores', () => {
  const data = { ...crearDatosDemo(hoy), ventas: [] };
  const k = calcularKpis(data, hoy);
  assert.equal(k.ingresos30, 0);
  assert.equal(k.margen30, 0);
  assert.equal(k.variacionIngresos, null);
  assert.ok(k.capitalParado > 0, 'sin ventas todo el stock sobra');
});

test('el resumen por publicacion suma lo mismo que el reparto total', async () => {
  const { resumirPublicaciones } = await import('./resumen.ts');
  const data = crearDatosDemo(hoy);
  const filas = resumirPublicaciones(data, hoy);
  const total = repartoEntre(data, addDays(hoy, -29), hoy);
  const suma = filas.reduce((acc, f) => acc + f.ganancia30, 0);
  assert.ok(Math.abs(suma - total.ganancia) < 0.01);
  assert.equal(filas.length, data.publicaciones.length);
  assert.ok(filas.every((f) => f.reponer >= 0 && f.sobrantes >= 0));
});

test('una publicacion sin ventas figura sin rotacion y con todo el stock sobrante', async () => {
  const { resumirPublicaciones } = await import('./resumen.ts');
  const filas = resumirPublicaciones(crearDatosDemo(hoy), hoy);
  const rallador = filas.find((f) => f.pub.sku === 'COC-044')!;
  assert.equal(rallador.estado, 'sin_rotacion');
  assert.equal(rallador.sobrantes, rallador.pub.stock);
  assert.equal(rallador.dias, null);
});

test('cifras cortas para las tarjetas', async () => {
  const { formatMoneyShort } = await import('./text.ts');
  assert.equal(formatMoneyShort(11_595_300), '$ 11,6 M');
  assert.equal(formatMoneyShort(467_010), '$ 467 mil');
  assert.equal(formatMoneyShort(850), '$ 850');
  assert.equal(formatMoneyShort(0), '$ 0');
  assert.equal(formatMoneyShort(-52_208), '-$ 52 mil');
});
