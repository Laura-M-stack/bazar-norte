import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Dialog } from '../components/Dialog.tsx';
import { EmptyState } from '../components/EmptyState.tsx';
import { EstadoStockBadge } from '../components/Estados.tsx';
import { Field } from '../components/Field.tsx';
import { Icon } from '../components/Icon.tsx';
import { PageHeader } from '../components/PageHeader.tsx';
import { resumirPublicaciones } from '../lib/resumen.ts';
import type { FilaPublicacion } from '../lib/resumen.ts';
import { ESTADO_STOCK_GRAVEDAD, validarCantidad } from '../lib/stock.ts';
import { formatMoney, matchesQuery, plural } from '../lib/text.ts';
import { useApp } from '../state/store.tsx';

type Filtro = 'todas' | 'reponer' | 'sobra';

const REPONER = new Set(['agotado', 'critico', 'atencion']);
const SOBRA = new Set(['sobrestock', 'sin_rotacion']);

function IngresoDialog({ fila, onCerrar }: { fila: FilaPublicacion; onCerrar: () => void }) {
  const { dispatch, avisar } = useApp();
  const [tipo, setTipo] = useState<'entrada' | 'salida'>('entrada');
  const [cantidad, setCantidad] = useState(fila.reponer > 0 ? String(fila.reponer) : '');
  const [error, setError] = useState('');

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const n = Number(cantidad);
    const msg = cantidad.trim() === '' ? 'Ingresá la cantidad.' : validarCantidad(n);
    if (msg) {
      setError(msg);
      return;
    }
    if (tipo === 'salida' && n > fila.pub.stock) {
      setError(`Solo hay ${fila.pub.stock} unidades en stock.`);
      return;
    }
    dispatch({ type: 'stock/ajustar', id: fila.pub.id, delta: tipo === 'entrada' ? n : -n });
    avisar(`${fila.pub.titulo}: ${tipo === 'entrada' ? 'entraron' : 'salieron'} ${plural(n, 'unidad', 'unidades')}.`);
    onCerrar();
  };

  return (
    <Dialog open onClose={onCerrar} title="Ajustar stock">
      <form onSubmit={enviar} noValidate className="form">
        <p className="strong">{fila.pub.titulo}</p>
        <p className="muted">Stock actual: {plural(fila.pub.stock, 'unidad', 'unidades')}.{fila.reponer > 0 ? ` Reposición sugerida: ${fila.reponer}.` : ''}</p>
        <fieldset className="radios">
          <legend className="field__label">Tipo de movimiento</legend>
          <label className="radio"><input type="radio" name="tipo" checked={tipo === 'entrada'} onChange={() => setTipo('entrada')} /> Entrada (llegó mercadería)</label>
          <label className="radio"><input type="radio" name="tipo" checked={tipo === 'salida'} onChange={() => setTipo('salida')} /> Salida (ajuste o rotura)</label>
        </fieldset>
        <Field label="Cantidad">
          <input className="input" inputMode="numeric" value={cantidad} onChange={(e) => { setCantidad(e.target.value); setError(''); }} autoComplete="off" />
        </Field>
        {error && <p className="form__error" role="alert">{error}</p>}
        <div className="form__actions">
          <button type="button" className="btn btn--ghost" onClick={onCerrar}>Cancelar</button>
          <button type="submit" className="btn btn--primary">Guardar movimiento</button>
        </div>
      </form>
    </Dialog>
  );
}

function diasTexto(f: FilaPublicacion): string {
  if (f.pub.stock <= 0) return 'Sin stock';
  if (f.dias === null) return 'Sin ventas';
  return `Para ${Math.floor(f.dias)} días`;
}

export function Stock() {
  const { data, hoy } = useApp();
  const [q, setQ] = useState('');
  const [filtro, setFiltro] = useState<Filtro>('todas');
  const [ajuste, setAjuste] = useState<string | null>(null);

  const todas = useMemo(() => resumirPublicaciones(data, hoy), [data, hoy]);
  const aReponer = todas.filter((f) => REPONER.has(f.estado));
  const conSobra = todas.filter((f) => SOBRA.has(f.estado));
  const inversion = aReponer.reduce((acc, f) => acc + f.reponer * f.pub.costo, 0);
  const parado = todas.reduce((acc, f) => acc + f.sobrantes * f.pub.costo, 0);

  const filas = useMemo(
    () =>
      todas
        .filter((f) => (filtro === 'todas' || (filtro === 'reponer' ? REPONER.has(f.estado) : SOBRA.has(f.estado))) && matchesQuery(q, f.pub.titulo, f.pub.sku, f.pub.categoria))
        .sort((a, b) => ESTADO_STOCK_GRAVEDAD[a.estado] - ESTADO_STOCK_GRAVEDAD[b.estado] || b.porDia - a.porDia),
    [todas, filtro, q],
  );
  const seleccionada = todas.find((f) => f.pub.id === ajuste);

  return (
    <>
      <PageHeader titulo="Stock" descripcion="Cuánto te dura cada producto al ritmo de venta actual, y cuándo conviene pedir." />

      <section aria-label="Resumen de stock" className="kpis kpis--dos">
        <article className="kpi">
          <h2 className="kpi__label">Para reponer</h2>
          <p className="kpi__value">{aReponer.length}</p>
          <p className="kpi__hint">Inversión estimada: {formatMoney(Math.round(inversion))}</p>
        </article>
        <article className="kpi">
          <h2 className="kpi__label">Plata parada</h2>
          <p className="kpi__value">{formatMoney(Math.round(parado))}</p>
          <p className="kpi__hint">En {plural(conSobra.length, 'producto', 'productos')} que sobran o no rotan</p>
        </article>
      </section>

      <div className="toolbar">
        <div className="search">
          <Icon name="search" size={18} />
          <input className="input input--search" type="search" placeholder="Buscar producto" aria-label="Buscar productos" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="chips" role="group" aria-label="Filtrar">
          <button type="button" className="chip" aria-pressed={filtro === 'todas'} onClick={() => setFiltro('todas')}>Todas</button>
          <button type="button" className="chip" aria-pressed={filtro === 'reponer'} onClick={() => setFiltro('reponer')}>
            Para reponer <span className="chip__count">{aReponer.length}</span>
          </button>
          <button type="button" className="chip" aria-pressed={filtro === 'sobra'} onClick={() => setFiltro('sobra')}>
            Sobra stock <span className="chip__count">{conSobra.length}</span>
          </button>
        </div>
      </div>

      <p className="sr-only" role="status" aria-live="polite">{plural(filas.length, 'resultado', 'resultados')}</p>

      {filas.length === 0 ? (
        <EmptyState titulo="No hay productos para mostrar">Probá con otra búsqueda o con otro filtro.</EmptyState>
      ) : (
        <div className="card card--flush">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Producto</th>
                <th scope="col">Stock</th>
                <th scope="col">Se vende</th>
                <th scope="col">Estado</th>
                <th scope="col">Pedir</th>
                <th scope="col"><span className="sr-only">Acción</span></th>
              </tr>
            </thead>
            <tbody>
              {filas.map((f) => (
                <tr key={f.pub.id}>
                  <td data-label="Producto">
                    <span className="strong">{f.pub.titulo}</span>
                    <span className="muted block">{f.pub.sku} · el proveedor tarda {f.pub.diasReposicion} días</span>
                  </td>
                  <td data-label="Stock">
                    <span className="strong nowrap">{plural(f.pub.stock, 'unidad', 'unidades')}</span>
                    <span className="muted block">{diasTexto(f)}</span>
                  </td>
                  <td data-label="Se vende" className="nowrap">{f.porDia > 0 ? `${f.porDia.toFixed(1).replace('.', ',')} por día` : 'Sin ventas'}</td>
                  <td data-label="Estado"><EstadoStockBadge estado={f.estado} /></td>
                  <td data-label="Pedir">
                    {f.reponer > 0 ? (
                      <>
                        <span className="strong nowrap">{plural(f.reponer, 'unidad', 'unidades')}</span>
                        <span className="muted block">{formatMoney(f.reponer * f.pub.costo)}</span>
                      </>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td data-label="Acción">
                    <button type="button" className="btn btn--soft btn--sm" aria-label={`Ajustar stock de ${f.pub.titulo}`} onClick={() => setAjuste(f.pub.id)}>
                      Ajustar stock
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {seleccionada && <IngresoDialog key={seleccionada.pub.id} fila={seleccionada} onCerrar={() => setAjuste(null)} />}
    </>
  );
}
