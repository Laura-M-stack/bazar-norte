export type TipoPublicacion = 'clasica' | 'premium';
export type Categoria = 'Cocina' | 'Baño' | 'Organización' | 'Herramientas' | 'Iluminación';
export type TipoEnvio = 'flex' | 'correo' | 'retiro';
export type EstadoDespacho = 'pendiente' | 'armado' | 'despachado';

export interface Publicacion {
  id: string;
  titulo: string;
  sku: string;
  categoria: Categoria;
  /** Costo de la mercadería por unidad, en pesos. */
  costo: number;
  /** Precio de venta publicado, en pesos. */
  precio: number;
  stock: number;
  tipo: TipoPublicacion;
  /** Si el envío es gratis para el comprador, lo paga el vendedor. */
  envioGratis: boolean;
  /** Lo que cuesta el envío al vendedor cuando es gratis para el comprador. */
  costoEnvio: number;
  /** Días que tarda el proveedor en entregar una reposición. */
  diasReposicion: number;
}

/** Una venta guarda el precio y el costo de ese momento: cambiarlos después no reescribe la historia. */
export interface Venta {
  id: string;
  fecha: string;
  publicacionId: string;
  cantidad: number;
  precio: number;
  costo: number;
}

export interface Despacho {
  id: string;
  publicacionId: string;
  cantidad: number;
  comprador: string;
  localidad: string;
  envio: TipoEnvio;
  /** Fecha límite para despachar sin afectar la reputación. */
  limite: string;
  estado: EstadoDespacho;
}

export interface Config {
  /** Porcentajes de ejemplo editables. No son las tarifas reales de Mercado Libre. */
  comisionClasica: number;
  comisionPremium: number;
  impuestos: number;
  margenObjetivo: number;
}

export interface AppData {
  version: 1;
  generadoEl: string;
  config: Config;
  publicaciones: Publicacion[];
  ventas: Venta[];
  despachos: Despacho[];
}
