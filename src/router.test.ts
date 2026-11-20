import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseHash } from './router.ts';

test('la raiz y el hash vacio son la landing', () => {
  assert.deepEqual(parseHash(''), { name: 'landing' });
  assert.deepEqual(parseHash('#/'), { name: 'landing' });
});

test('los anclas sin barra se quedan en la landing', () => {
  assert.deepEqual(parseHash('#a-medida'), { name: 'landing' });
  assert.deepEqual(parseHash('#modulos'), { name: 'landing' });
});

test('cada seccion del panel tiene su ruta, con o sin barra final', () => {
  assert.deepEqual(parseHash('#/app'), { name: 'panel' });
  assert.deepEqual(parseHash('#/app/'), { name: 'panel' });
  assert.deepEqual(parseHash('#/app/publicaciones'), { name: 'publicaciones' });
  assert.deepEqual(parseHash('#/app/precios/'), { name: 'precios' });
  assert.deepEqual(parseHash('#/app/stock'), { name: 'stock' });
  assert.deepEqual(parseHash('#/app/despachos'), { name: 'despachos' });
});

test('lo desconocido es pagina no encontrada', () => {
  assert.deepEqual(parseHash('#/a-medida'), { name: 'noEncontrada' });
  assert.deepEqual(parseHash('#/app/clientes'), { name: 'noEncontrada' });
  assert.deepEqual(parseHash('#/app/stock/otra'), { name: 'noEncontrada' });
  assert.deepEqual(parseHash('#/app/constructor'), { name: 'noEncontrada' });
});
