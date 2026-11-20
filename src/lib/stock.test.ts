import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ajustarStock,
  diasDeStock,
  estadoStock,
  sugerirReposicion,
  unidadesSobrantes,
  unidadesVendidas,
  validarCantidad,
  ventasPorDia,
} from './stock.ts';
import type { Venta } from '../state/types.ts';

const venta = (fecha: string, cantidad: number, publicacionId = 'p1'): Venta => ({
  id: `${fecha}-${publicacionId}`, fecha, publicacionId, cantidad, precio: 100, costo: 50,
});

test('unidades vendidas: incluye los dos extremos y filtra por publicacion', () => {
  const ventas = [venta('2026-11-01', 2), venta('2026-11-10', 3), venta('2026-11-11', 4), venta('2026-11-10', 9, 'p2')];
  assert.equal(unidadesVendidas(ventas, 'p1', '2026-11-01', '2026-11-10'), 5);
  assert.equal(unidadesVendidas(ventas, 'p1', '2026-11-11', '2026-11-11'), 4);
  assert.equal(unidadesVendidas(ventas, 'p3', '2026-11-01', '2026-11-30'), 0);
});

test('ventas por dia: promedio de la ventana de 30 dias que termina hoy', () => {
  const hoy = '2026-11-30';
  const ventas = [venta('2026-11-30', 30), venta('2026-11-01', 30), venta('2026-10-31', 99)];
  assert.equal(ventasPorDia(ventas, 'p1', hoy), 2); // 60 / 30; el dia 31/10 queda fuera
});

test('dias de stock: null si no hay ventas', () => {
  assert.equal(diasDeStock(10, 0), null);
  assert.equal(diasDeStock(10, 2), 5);
});

test('estado de stock segun la demora de reposicion', () => {
  const pub = (stock: number) => ({ stock, diasReposicion: 15 });
  assert.equal(estadoStock(pub(0), 2), 'agotado');
  assert.equal(estadoStock(pub(0), 0), 'agotado');
  assert.equal(estadoStock(pub(20), 2), 'critico'); // 10 dias < 15
  assert.equal(estadoStock(pub(40), 2), 'atencion'); // 20 dias < 22
  assert.equal(estadoStock(pub(60), 2), 'ok'); // 30 dias
  assert.equal(estadoStock(pub(200), 2), 'sobrestock'); // 100 dias
  assert.equal(estadoStock(pub(50), 0), 'sin_rotacion');
});

test('reposicion sugerida cubre la demora mas 30 dias, descontando lo que hay', () => {
  assert.equal(sugerirReposicion({ stock: 20, diasReposicion: 15 }, 2), 70); // 2 * 45 - 20
  assert.equal(sugerirReposicion({ stock: 500, diasReposicion: 15 }, 2), 0);
  assert.equal(sugerirReposicion({ stock: 0, diasReposicion: 10 }, 0), 0);
  assert.equal(sugerirReposicion({ stock: 0, diasReposicion: 10 }, 0.3), 12); // ceil(0.3 * 40)
});

test('unidades sobrantes: lo que excede 90 dias de ventas', () => {
  assert.equal(unidadesSobrantes(100, 1), 10);
  assert.equal(unidadesSobrantes(50, 1), 0);
  assert.equal(unidadesSobrantes(80, 0), 80);
  assert.equal(unidadesSobrantes(0, 0), 0);
});

test('el stock nunca baja de cero', () => {
  assert.equal(ajustarStock(5, 10), 15);
  assert.equal(ajustarStock(5, -9), 0);
});

test('validacion de cantidades', () => {
  assert.equal(validarCantidad(12), null);
  assert.ok(validarCantidad(0));
  assert.ok(validarCantidad(-3));
  assert.ok(validarCantidad(2.5));
  assert.ok(validarCantidad(Number.NaN));
  assert.ok(validarCantidad(1_000_000));
});
