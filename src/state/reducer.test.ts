import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reducer } from './reducer.ts';
import { crearDatosDemo } from '../lib/seed.ts';

const hoy = '2026-11-20';
const base = () => crearDatosDemo(hoy);

test('fijar un precio valido lo cambia; uno invalido deja todo igual', () => {
  const data = base();
  const id = data.publicaciones[0].id;
  assert.equal(reducer(data, { type: 'precio/fijar', id, precio: 20000 }).publicaciones[0].precio, 20000);
  assert.equal(reducer(data, { type: 'precio/fijar', id, precio: 0 }), data);
  assert.equal(reducer(data, { type: 'precio/fijar', id, precio: -1 }), data);
  assert.equal(reducer(data, { type: 'precio/fijar', id: 'no-existe', precio: 100 }), data);
});

test('aplicar varios precios ignora los invalidos y no toca el resto', () => {
  const data = base();
  const [a, b, c] = data.publicaciones;
  const nuevo = reducer(data, {
    type: 'precios/aplicar',
    cambios: [{ id: a.id, precio: 11111 }, { id: b.id, precio: -5 }],
  });
  assert.equal(nuevo.publicaciones[0].precio, 11111);
  assert.equal(nuevo.publicaciones[1].precio, b.precio);
  assert.equal(nuevo.publicaciones[2].precio, c.precio);
  assert.equal(reducer(data, { type: 'precios/aplicar', cambios: [] }), data);
});

test('aumentar costos afecta solo la categoria elegida', () => {
  const data = base();
  const nuevo = reducer(data, { type: 'costos/aumentar', pct: 10, categoria: 'Cocina' });
  data.publicaciones.forEach((p, i) => {
    const despues = nuevo.publicaciones[i];
    if (p.categoria === 'Cocina') assert.equal(despues.costo, Math.round(p.costo * 1.1));
    else assert.equal(despues.costo, p.costo);
  });
});

test('aumentar costos a todas y con porcentaje invalido', () => {
  const data = base();
  const todas = reducer(data, { type: 'costos/aumentar', pct: 5, categoria: 'todas' });
  assert.ok(todas.publicaciones.every((p, i) => p.costo >= data.publicaciones[i].costo));
  assert.equal(reducer(data, { type: 'costos/aumentar', pct: 0, categoria: 'todas' }), data);
  assert.equal(reducer(data, { type: 'costos/aumentar', pct: 1000, categoria: 'todas' }), data);
});

test('subir costos no cambia las ventas ya hechas', () => {
  const data = base();
  const nuevo = reducer(data, { type: 'costos/aumentar', pct: 50, categoria: 'todas' });
  assert.deepEqual(nuevo.ventas, data.ventas);
});

test('ajustar stock: suma, resta y nunca baja de cero', () => {
  const data = base();
  const { id, stock } = data.publicaciones[0];
  assert.equal(reducer(data, { type: 'stock/ajustar', id, delta: 5 }).publicaciones[0].stock, stock + 5);
  assert.equal(reducer(data, { type: 'stock/ajustar', id, delta: -100000 }).publicaciones[0].stock, 0);
  assert.equal(reducer(data, { type: 'stock/ajustar', id, delta: 0 }), data);
  assert.equal(reducer(data, { type: 'stock/ajustar', id, delta: 1.5 }), data);
});

test('los despachos avanzan de a un paso y no retroceden', () => {
  const data = base();
  const pendiente = data.despachos.find((d) => d.estado === 'pendiente')!;
  assert.equal(reducer(data, { type: 'despacho/estado', id: pendiente.id, estado: 'despachado' }), data);
  const armado = reducer(data, { type: 'despacho/estado', id: pendiente.id, estado: 'armado' });
  assert.equal(armado.despachos.find((d) => d.id === pendiente.id)!.estado, 'armado');
  const hecho = reducer(armado, { type: 'despacho/estado', id: pendiente.id, estado: 'despachado' });
  assert.equal(hecho.despachos.find((d) => d.id === pendiente.id)!.estado, 'despachado');
  assert.equal(reducer(hecho, { type: 'despacho/estado', id: pendiente.id, estado: 'armado' }), hecho);
});

test('la configuracion invalida no se guarda', () => {
  const data = base();
  assert.equal(reducer(data, { type: 'config/guardar', config: { ...data.config, impuestos: 99 } }), data);
  const ok = reducer(data, { type: 'config/guardar', config: { ...data.config, margenObjetivo: 25 } });
  assert.equal(ok.config.margenObjetivo, 25);
});

test('reiniciar vuelve a los datos de ejemplo', () => {
  const data = reducer(base(), { type: 'costos/aumentar', pct: 50, categoria: 'todas' });
  assert.deepEqual(reducer(data, { type: 'reiniciar', hoy }), crearDatosDemo(hoy));
});
