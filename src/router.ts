import { useEffect, useState } from 'react';

export type Route =
  | { name: 'landing' }
  | { name: 'panel' }
  | { name: 'publicaciones' }
  | { name: 'precios' }
  | { name: 'stock' }
  | { name: 'despachos' }
  | { name: 'noEncontrada' };

// Un Map y no un objeto: asi "constructor" o "toString" en la URL no resuelven a propiedades heredadas.
const SECCIONES = new Map<string, Route>([
  ['publicaciones', { name: 'publicaciones' }],
  ['precios', { name: 'precios' }],
  ['stock', { name: 'stock' }],
  ['despachos', { name: 'despachos' }],
]);

/** Rutas por hash (#/app/precios): funcionan en GitHub Pages sin configurar redirecciones. */
export function parseHash(hash: string): Route {
  const path = hash.replace(/^#/, '').replace(/\/+$/, '') || '/';
  if (path === '/') return { name: 'landing' };
  // Un hash sin barra (#a-medida) es un ancla dentro de la landing, no una ruta.
  if (!path.startsWith('/')) return { name: 'landing' };
  const partes = path.split('/').filter(Boolean);
  if (partes[0] !== 'app') return { name: 'noEncontrada' };
  if (partes.length === 1) return { name: 'panel' };
  const seccion = SECCIONES.get(partes[1]);
  if (seccion && partes.length === 2) return seccion;
  return { name: 'noEncontrada' };
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash));
  useEffect(() => {
    const onChange = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}

export const rutas = {
  landing: '#/',
  panel: '#/app',
  publicaciones: '#/app/publicaciones',
  precios: '#/app/precios',
  stock: '#/app/stock',
  despachos: '#/app/despachos',
};
