import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cargarDatos, esDatosValidos, guardarDatos } from './storage.ts';
import { crearDatosDemo } from './seed.ts';

const hoy = '2026-11-20';
const falso = (inicial: string | null) => {
  let valor = inicial;
  return {
    getItem: () => valor,
    setItem: (_k: string, v: string) => {
      valor = v;
    },
    leer: () => valor,
  };
};

test('sin datos guardados se crean los de ejemplo', () => {
  assert.deepEqual(cargarDatos(hoy, falso(null)), crearDatosDemo(hoy));
});

test('lo guardado hoy se recupera tal cual', () => {
  const data = crearDatosDemo(hoy);
  data.publicaciones[0].stock = 7;
  const almacen = falso(null);
  guardarDatos(data, almacen);
  assert.equal(cargarDatos(hoy, almacen).publicaciones[0].stock, 7);
});

test('datos de otro dia se descartan para que la demo no quede vieja', () => {
  const ayer = crearDatosDemo('2026-11-19');
  const almacen = falso(JSON.stringify(ayer));
  assert.equal(cargarDatos(hoy, almacen).generadoEl, hoy);
});

test('JSON roto o estructura invalida se descartan sin romper', () => {
  assert.equal(cargarDatos(hoy, falso('{no es json')).generadoEl, hoy);
  assert.equal(cargarDatos(hoy, falso('{"version":1}')).generadoEl, hoy);
  assert.equal(esDatosValidos(null), false);
  assert.equal(esDatosValidos({ ...crearDatosDemo(hoy), config: { comisionClasica: 'x' } }), false);
});

test('si el almacenamiento falla, la demo sigue en memoria', () => {
  const roto = { getItem: () => { throw new Error('bloqueado'); }, setItem: () => { throw new Error('lleno'); } };
  assert.equal(cargarDatos(hoy, roto).generadoEl, hoy);
  assert.doesNotThrow(() => guardarDatos(crearDatosDemo(hoy), roto));
});
