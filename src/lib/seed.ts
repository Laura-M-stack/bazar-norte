import { addDays } from './dates.ts';
import type { AppData, Config, Despacho, Publicacion, Venta } from '../state/types.ts';

export const CONFIG_INICIAL: Config = {
  comisionClasica: 13,
  comisionPremium: 18,
  impuestos: 6,
  margenObjetivo: 20,
};

/** Generador pseudoaleatorio con semilla: los datos de un mismo dia son siempre iguales. */
export function mulberry32(semilla: number): () => number {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function semillaDe(texto: string): number {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

interface Base extends Omit<Publicacion, 'id'> {
  /** Ventas promedio por dia de los ultimos 30 dias. */
  porDia: number;
  /** Dias sin ventas al final (una publicacion agotada deja de vender). */
  sinVentas?: number;
}

const BASE: Base[] = [
  { titulo: 'Organizador de cajones extensible, 4 piezas', sku: 'ORG-014', categoria: 'Organización', costo: 9500, precio: 17900, stock: 140, tipo: 'clasica', envioGratis: false, costoEnvio: 0, diasReposicion: 15, porDia: 3.2 },
  { titulo: 'Set de 3 bowls de acero inoxidable', sku: 'COC-022', categoria: 'Cocina', costo: 12500, precio: 24900, stock: 60, tipo: 'premium', envioGratis: true, costoEnvio: 4200, diasReposicion: 20, porDia: 2.4 },
  { titulo: 'Tabla de picar de bambú grande', sku: 'COC-031', categoria: 'Cocina', costo: 7200, precio: 15900, stock: 25, tipo: 'clasica', envioGratis: false, costoEnvio: 0, diasReposicion: 15, porDia: 2.5 },
  { titulo: 'Cortina de baño antihongos 180x180', sku: 'BAN-005', categoria: 'Baño', costo: 8900, precio: 16500, stock: 48, tipo: 'clasica', envioGratis: true, costoEnvio: 3800, diasReposicion: 18, porDia: 1.1 },
  { titulo: 'Alfombra de baño de microfibra', sku: 'BAN-012', categoria: 'Baño', costo: 5400, precio: 11900, stock: 90, tipo: 'clasica', envioGratis: false, costoEnvio: 0, diasReposicion: 15, porDia: 1.6 },
  { titulo: 'Taladro percutor 650 W', sku: 'HER-003', categoria: 'Herramientas', costo: 58000, precio: 79900, stock: 12, tipo: 'premium', envioGratis: true, costoEnvio: 7900, diasReposicion: 25, porDia: 0.5 },
  { titulo: 'Set de destornilladores, 24 piezas', sku: 'HER-017', categoria: 'Herramientas', costo: 9800, precio: 19900, stock: 70, tipo: 'clasica', envioGratis: false, costoEnvio: 0, diasReposicion: 20, porDia: 1.8 },
  { titulo: 'Caja de herramientas 19 pulgadas', sku: 'HER-021', categoria: 'Herramientas', costo: 14800, precio: 24900, stock: 6, tipo: 'clasica', envioGratis: true, costoEnvio: 5600, diasReposicion: 20, porDia: 0.6 },
  { titulo: 'Lámpara de escritorio LED recargable', sku: 'ILU-008', categoria: 'Iluminación', costo: 11200, precio: 22900, stock: 85, tipo: 'premium', envioGratis: false, costoEnvio: 0, diasReposicion: 18, porDia: 1.4 },
  { titulo: 'Tira LED RGB de 5 m con control remoto', sku: 'ILU-015', categoria: 'Iluminación', costo: 6900, precio: 13900, stock: 210, tipo: 'clasica', envioGratis: false, costoEnvio: 0, diasReposicion: 20, porDia: 0.7 },
  { titulo: 'Velador táctil con base de madera', sku: 'ILU-019', categoria: 'Iluminación', costo: 11500, precio: 21900, stock: 0, tipo: 'premium', envioGratis: true, costoEnvio: 4600, diasReposicion: 18, porDia: 0.9, sinVentas: 3 },
  { titulo: 'Estante flotante, pack de 2', sku: 'ORG-027', categoria: 'Organización', costo: 8800, precio: 15500, stock: 55, tipo: 'clasica', envioGratis: false, costoEnvio: 0, diasReposicion: 20, porDia: 0.9 },
  { titulo: 'Percha de pie metálica', sku: 'ORG-033', categoria: 'Organización', costo: 15600, precio: 27900, stock: 30, tipo: 'clasica', envioGratis: true, costoEnvio: 6200, diasReposicion: 25, porDia: 0.8 },
  { titulo: 'Juego de ollas antiadherentes, 5 piezas', sku: 'COC-040', categoria: 'Cocina', costo: 41000, precio: 69900, stock: 38, tipo: 'premium', envioGratis: false, costoEnvio: 0, diasReposicion: 25, porDia: 0.3 },
  { titulo: 'Rallador multiuso de acero', sku: 'COC-044', categoria: 'Cocina', costo: 3200, precio: 7900, stock: 80, tipo: 'clasica', envioGratis: false, costoEnvio: 0, diasReposicion: 12, porDia: 0 },
  { titulo: 'Cesto de ropa plegable', sku: 'ORG-038', categoria: 'Organización', costo: 6200, precio: 13500, stock: 120, tipo: 'clasica', envioGratis: false, costoEnvio: 0, diasReposicion: 15, porDia: 0.2 },
];

const DIAS_HISTORIAL = 60;

function ventasDe(
  pubId: string,
  base: Base,
  hoy: string,
  azar: () => number,
  factorAnterior: number,
  contador: { n: number },
): Venta[] {
  const out: Venta[] = [];
  for (let atras = 0; atras < DIAS_HISTORIAL; atras++) {
    if (base.sinVentas !== undefined && atras < base.sinVentas) continue;
    const reciente = atras < 30;
    const esperado = base.porDia * (reciente ? 1 : factorAnterior);
    const entero = Math.floor(esperado);
    let unidades = entero + (azar() < esperado - entero ? 1 : 0);
    if (entero >= 2 && azar() < 0.3) unidades += azar() < 0.5 ? 1 : -1;
    if (unidades <= 0) continue;
    contador.n += 1;
    out.push({
      id: `v-${String(contador.n).padStart(4, '0')}`,
      fecha: addDays(hoy, -atras),
      publicacionId: pubId,
      cantidad: unidades,
      precio: base.precio,
      // Los costos subieron con el tiempo: las ventas viejas tienen un costo un poco menor.
      costo: Math.round(base.costo * (reciente ? 0.98 : 0.94)),
    });
  }
  return out;
}

const COMPRADORES = [
  ['Martina G.', 'Pilar'], ['Lucas P.', 'Rosario'], ['Camila R.', 'La Plata'], ['Joaquín S.', 'Córdoba'],
  ['Valentina M.', 'Mar del Plata'], ['Tomás B.', 'Tigre'], ['Sofía L.', 'San Isidro'], ['Mateo D.', 'Mendoza'],
  ['Julieta F.', 'Quilmes'], ['Bruno A.', 'Bahía Blanca'],
] as const;

function crearDespachos(hoy: string, pubs: Publicacion[]): Despacho[] {
  const pub = (sku: string) => pubs.find((p) => p.sku === sku)?.id ?? pubs[0].id;
  const plan: Array<Omit<Despacho, 'id' | 'comprador' | 'localidad'> & { c: number }> = [
    { c: 0, publicacionId: pub('HER-017'), cantidad: 1, envio: 'correo', limite: addDays(hoy, -1), estado: 'pendiente' },
    { c: 1, publicacionId: pub('COC-022'), cantidad: 2, envio: 'correo', limite: addDays(hoy, -1), estado: 'pendiente' },
    { c: 2, publicacionId: pub('ORG-014'), cantidad: 1, envio: 'flex', limite: hoy, estado: 'pendiente' },
    { c: 3, publicacionId: pub('COC-031'), cantidad: 1, envio: 'flex', limite: hoy, estado: 'pendiente' },
    { c: 4, publicacionId: pub('ILU-008'), cantidad: 1, envio: 'retiro', limite: hoy, estado: 'pendiente' },
    { c: 5, publicacionId: pub('BAN-012'), cantidad: 3, envio: 'flex', limite: hoy, estado: 'armado' },
    { c: 6, publicacionId: pub('ORG-027'), cantidad: 1, envio: 'correo', limite: addDays(hoy, 1), estado: 'pendiente' },
    { c: 7, publicacionId: pub('BAN-005'), cantidad: 1, envio: 'correo', limite: addDays(hoy, 1), estado: 'pendiente' },
    { c: 8, publicacionId: pub('HER-003'), cantidad: 1, envio: 'correo', limite: hoy, estado: 'despachado' },
    { c: 9, publicacionId: pub('ORG-033'), cantidad: 1, envio: 'correo', limite: addDays(hoy, -1), estado: 'despachado' },
  ];
  return plan.map(({ c, ...resto }, i) => ({
    ...resto,
    id: `d-${String(i + 1).padStart(3, '0')}`,
    comprador: COMPRADORES[c][0],
    localidad: COMPRADORES[c][1],
  }));
}

/** Datos de ejemplo para el dia `hoy`: el historial siempre termina hoy, asi la demo nunca se ve vieja. */
export function crearDatosDemo(hoy: string): AppData {
  const azar = mulberry32(semillaDe(hoy));
  const contador = { n: 0 };
  const publicaciones: Publicacion[] = [];
  const ventas: Venta[] = [];
  BASE.forEach((b, i) => {
    const id = `p-${String(i + 1).padStart(3, '0')}`;
    const { porDia: _porDia, sinVentas: _sinVentas, ...datos } = b;
    publicaciones.push({ id, ...datos });
    ventas.push(...ventasDe(id, b, hoy, azar, 0.78 + azar() * 0.3, contador));
  });
  return {
    version: 1,
    generadoEl: hoy,
    config: { ...CONFIG_INICIAL },
    publicaciones,
    ventas,
    despachos: crearDespachos(hoy, publicaciones),
  };
}
