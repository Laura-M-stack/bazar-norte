import { useMemo } from 'react';
import { BarChart } from '../components/BarChart.tsx';
import { DesgloseReparto } from '../components/Desglose.tsx';
import { EmptyState } from '../components/EmptyState.tsx';
import { EstadoStockBadge, NivelMargenBadge, UrgenciaBadge } from '../components/Estados.tsx';
import { PageHeader } from '../components/PageHeader.tsx';
import { etiquetaLimite, ordenarDespachos, urgencia } from '../lib/despachos.ts';
import { calcularKpis } from '../lib/kpis.ts';
import { resumirPublicaciones } from '../lib/resumen.ts';
import { ESTADO_STOCK_GRAVEDAD } from '../lib/stock.ts';
import { formatMoney, formatMoneyShort, formatPct, plural } from '../lib/text.ts';
import { rutas } from '../router.ts';
import { useApp } from '../state/store.tsx';

export function Panel() {
  const { data, hoy } = useApp();
  const k = useMemo(() => calcularKpis(data, hoy), [data, hoy]);
  const filas = useMemo(() => resumirPublicaciones(data, hoy), [data, hoy]);

  const urgentes = useMemo(
    () => ordenarDespachos(data.despachos, hoy).filter((d) => ['vencido', 'hoy'].includes(urgencia(d, hoy) ?? '')).slice(0, 4),
    [data.despachos, hoy],
  );
  const sinStock = useMemo(
    () =>
      filas
        .filter((f) => f.estado === 'agotado' || f.estado === 'critico')
        .sort((a, b) => ESTADO_STOCK_GRAVEDAD[a.estado] - ESTADO_STOCK_GRAVEDAD[b.estado] || b.porDia - a.porDia)
        .slice(0, 4),
    [filas],
  );
  const pierden = useMemo(
    () => filas.filter((f) => f.nivel === 'pierde').sort((a, b) => a.unitario.ganancia - b.unitario.ganancia),
    [filas],
  );
  const mejores = useMemo(() => [...filas].sort((a, b) => b.ganancia30 - a.ganancia30).slice(0, 5), [filas]);

  const variacion =
    k.variacionIngresos === null
      ? 'Sin datos de los 30 días anteriores'
      : `${k.variacionIngresos >= 0 ? '+' : ''}${k.variacionIngresos}% contra los 30 días anteriores`;
  const parteVende = k.ingresos30 > 0 ? 100 - (k.reparto.ganancia / k.ingresos30) * 100 : 0;

  return (
    <>
      <PageHeader titulo="Panel" descripcion="Cuánto vendiste, cuánto te quedó y qué requiere tu atención hoy." />

      <section aria-label="Indicadores" className="kpis">
        <article className="kpi kpi--accent">
          <h2 className="kpi__label">Facturación, 30 días</h2>
          <p className="kpi__value">{formatMoneyShort(k.ingresos30)}</p>
          <p className="kpi__hint">{formatMoney(Math.round(k.ingresos30))} · {variacion}</p>
        </article>
        <article className="kpi">
          <h2 className="kpi__label">Te quedó, 30 días</h2>
          <p className="kpi__value">{formatMoneyShort(k.reparto.ganancia)}</p>
          <p className="kpi__hint">{formatMoney(Math.round(k.reparto.ganancia))} · {formatPct(k.margen30)} de lo facturado</p>
        </article>
        <article className="kpi">
          <h2 className="kpi__label">Publicaciones que pierden plata</h2>
          <p className="kpi__value">{k.publicacionesPierden}</p>
          <p className="kpi__hint">{plural(k.publicacionesMargenBajo, 'más con margen bajo', 'más con margen bajo')}</p>
        </article>
        <article className="kpi">
          <h2 className="kpi__label">Plata parada en stock</h2>
          <p className="kpi__value">{formatMoneyShort(k.capitalParado)}</p>
          <p className="kpi__hint">{formatMoney(Math.round(k.capitalParado))} en mercadería que excede 90 días de ventas</p>
        </article>
      </section>

      <p className="notice">
        <span>
          De cada $100 que facturaste, <strong>{formatMoney(Math.round(parteVende))}</strong> se fueron en costos, comisiones, impuestos y envíos. Te quedaron <strong>{formatMoney(Math.round(100 - parteVende))}</strong>.
        </span>
      </p>

      <div className="grid-panel">
        <section className="card card--wide" aria-labelledby="h-hoy">
          <div className="card__head">
            <h2 id="h-hoy" className="card__title">Para hacer hoy</h2>
          </div>
          {urgentes.length === 0 && sinStock.length === 0 && pierden.length === 0 ? (
            <EmptyState titulo="Todo en orden">No hay despachos urgentes, faltantes de stock ni publicaciones con pérdida.</EmptyState>
          ) : (
            <ul className="list">
              {urgentes.map((d) => {
                const f = filas.find((x) => x.pub.id === d.publicacionId);
                const u = urgencia(d, hoy);
                return (
                  <li key={d.id} className="list__item">
                    <span className="list__main">
                      <a href={rutas.despachos} className="strong-link">Despachar a {d.comprador}</a>
                      <span className="muted">{f?.pub.titulo ?? 'Producto'} · {etiquetaLimite(d.limite, hoy)}</span>
                    </span>
                    {u && <UrgenciaBadge urgencia={u} />}
                  </li>
                );
              })}
              {sinStock.map((f) => (
                <li key={f.pub.id} className="list__item">
                  <span className="list__main">
                    <a href={rutas.stock} className="strong-link">{f.pub.titulo}</a>
                    <span className="muted">
                      {f.pub.stock === 0 ? 'Sin stock: la publicación no vende' : `Alcanza para ${Math.floor(f.dias ?? 0)} días y el proveedor tarda ${f.pub.diasReposicion}`}
                    </span>
                  </span>
                  <EstadoStockBadge estado={f.estado} />
                </li>
              ))}
              {pierden.map((f) => (
                <li key={f.pub.id} className="list__item">
                  <span className="list__main">
                    <a href={rutas.publicaciones} className="strong-link">{f.pub.titulo}</a>
                    <span className="muted">Cada venta te deja {formatMoney(Math.round(f.unitario.ganancia))}. Precio sugerido: {f.sugerido ? formatMoney(f.sugerido) : 'sin precio posible'}</span>
                  </span>
                  <NivelMargenBadge nivel={f.nivel} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card" aria-labelledby="h-reparto">
          <div className="card__head">
            <h2 id="h-reparto" className="card__title">A dónde fue lo que facturaste</h2>
          </div>
          <DesgloseReparto reparto={k.reparto} />
        </section>

        <section className="card" aria-labelledby="h-7">
          <div className="card__head">
            <h2 id="h-7" className="card__title">Facturación, últimos 7 días</h2>
          </div>
          <BarChart datos={k.ultimosSieteDias} />
        </section>

        <section className="card card--wide" aria-labelledby="h-mejores">
          <div className="card__head">
            <h2 id="h-mejores" className="card__title">Lo que más plata te dejó en 30 días</h2>
            <a href={rutas.publicaciones} className="link-arrow">Ver todas</a>
          </div>
          <ul className="list">
            {mejores.map((f) => (
              <li key={f.pub.id} className="list__item">
                <span className="list__main">
                  <span className="strong">{f.pub.titulo}</span>
                  <span className="muted">{plural(f.unidades30, 'venta', 'ventas')} · margen {formatPct(f.unitario.margen)} por unidad</span>
                </span>
                <span className="amount">{formatMoney(Math.round(f.ganancia30))}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
