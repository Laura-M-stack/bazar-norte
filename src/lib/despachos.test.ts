import { test } from 'node:test';
import assert from 'node:assert/strict';
import { contarPendientes, ordenarDespachos, puedePasar, siguienteEstado, urgencia } from './despachos.ts';
import type { Despacho, EstadoDespacho } from '../state/types.ts';

const hoy = '2026-11-20';
const d = (id: string, limite: string, estado: EstadoDespacho = 'pendiente'): Despacho => ({
  id, publicacionId: 'p', cantidad: 1, comprador: 'X', localidad: 'Y', envio: 'correo', limite, estado,
});

test('solo se avanza un paso por vez', () => {
  assert.equal(puedePasar('pendiente', 'armado'), true);
  assert.equal(puedePasar('armado', 'despachado'), true);
  assert.equal(puedePasar('pendiente', 'despachado'), false);
  assert.equal(puedePasar('armado', 'pendiente'), false);
  assert.equal(puedePasar('despachado', 'armado'), false);
  assert.equal(siguienteEstado('despachado'), null);
});

test('urgencia segun la fecha limite; lo despachado no tiene', () => {
  assert.equal(urgencia(d('a', '2026-11-19'), hoy), 'vencido');
  assert.equal(urgencia(d('a', '2026-11-20'), hoy), 'hoy');
  assert.equal(urgencia(d('a', '2026-11-21'), hoy), 'proximo');
  assert.equal(urgencia(d('a', '2026-11-01', 'despachado'), hoy), null);
});

test('orden: vencidos, de hoy, proximos y al final lo despachado', () => {
  const lista = [
    d('4', '2026-11-19', 'despachado'),
    d('3', '2026-11-22'),
    d('2', '2026-11-20'),
    d('1', '2026-11-18'),
  ];
  assert.deepEqual(ordenarDespachos(lista, hoy).map((x) => x.id), ['1', '2', '3', '4']);
});

test('ordenar no modifica la lista original', () => {
  const lista = [d('b', '2026-11-22'), d('a', '2026-11-18')];
  ordenarDespachos(lista, hoy);
  assert.deepEqual(lista.map((x) => x.id), ['b', 'a']);
});

test('conteo de pendientes y vencidos', () => {
  const lista = [d('1', '2026-11-18'), d('2', '2026-11-20', 'armado'), d('3', '2026-11-25'), d('4', '2026-11-10', 'despachado')];
  assert.deepEqual(contarPendientes(lista, hoy), { pendientes: 3, vencidos: 1 });
  assert.deepEqual(contarPendientes([], hoy), { pendientes: 0, vencidos: 0 });
});

test('etiqueta del limite en lenguaje natural', async () => {
  const { etiquetaLimite } = await import('./despachos.ts');
  assert.equal(etiquetaLimite('2026-11-20', hoy), 'Hoy');
  assert.equal(etiquetaLimite('2026-11-21', hoy), 'Mañana');
  assert.equal(etiquetaLimite('2026-11-19', hoy), 'Ayer');
  assert.equal(etiquetaLimite('2026-11-17', hoy), 'Hace 3 días');
  assert.equal(etiquetaLimite('2026-11-25', hoy), 'En 5 días');
});
