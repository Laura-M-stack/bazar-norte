import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Dialog } from '../components/Dialog.tsx';
import { EmptyState } from '../components/EmptyState.tsx';
import { NivelMargenBadge } from '../components/Estados.tsx';
import { Field } from '../components/Field.tsx';
import { Icon } from '../components/Icon.tsx';
import { PageHeader } from '../components/PageHeader.tsx';
import { comisionPct, desglosar, envioDe, nivelMargen, validarPrecio } from '../lib/rentabilidad.ts';
import { resumirPublicaciones } from '../lib/resumen.ts';
import type { FilaPublicacion } from '../lib/resumen.ts';
import { formatMoney, formatPct, matchesQuery, plural } from '../lib/text.ts';
import { useApp } from '../state/store.tsx';

type Filtro = 'todas' | 'pierden' | 'bajo';
type Orden = 'ganancia' | 'margen' | 'ventas';

const ORDENES: Record<Orden, { etiqueta: string; fn: (a: FilaPublicacion, b: FilaPublicacion) => number }> = {
  ganancia: { etiqueta: 'Más ganancia en 30 días', fn: (a, b) => b.ganancia30 - a.ganancia30 },
  margen: { etiqueta: 'Menor margen primero', fn: (a, b) => a.unitario.margen - b.unitario.margen },
  ventas: { etiqueta: 'Más vendidas', fn: (a, b) => b.unidades30 - a.unidades30 },
};

function PrecioDialog({ fila, onCerrar }: { fila: FilaPublicacion; onCerrar: () => void }) {
  const { data, dispatch, avisar } = useApp();
  const { pub } = fila;
  const [texto, setTexto] = useState(String(pub.precio));
  const [error, setError] = useState('');

  const nuevo = Number(texto);
  const valido = texto.trim() !== '' && validarPrecio(nuevo) === null;
  const d = valido ? desglosar(nuevo, pub.costo, pub.tipo, envioDe(pub), data.config) : null;
  const nivel = d ? nivelMargen(d, data.config.margenObjetivo) : null;

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const msg = validarPrecio(nuevo);
    if (msg || texto.trim() === '') {
      setError(msg ?? 'Ingresá el precio.');
      return;
    }
    dispatch({ type: 'precio/fijar', id: pub.id, precio: nuevo });
    avisar(`Nuevo precio de ${pub.titulo}: ${formatMoney(nuevo)}.`);
    onCerrar();
  };

  return (
    <Dialog open onClose={onCerrar} title="Ajustar precio">
      <form onSubmit={enviar} noValidate className="form">
        <p className="strong">{pub.titulo}</p>
        <Field label="Precio de venta" hint={`Costo: ${formatMoney(pub.costo)}. Comisión ${pub.tipo === 'premium' ? 'premium' : 'clásica'} de ejemplo: ${comisionPct(pub.tipo, data.config)} %.`}>
          <input className="input" inputMode="numeric" value={texto} onChange={(e) => { setTexto(e.target.value); setError(''); }} autoComplete="off" />
        </Field>
        {fila.sugerido !== null ? (
          <button type="button" className="btn btn--soft btn--sm" onClick={() => { setTexto(String(fila.sugerido)); setError(''); }}>
            Usar precio sugerido: {formatMoney(fila.sugerido)}
          </button>
        ) : (
          <p className="muted">Con estas comisiones no hay un precio que llegue al margen objetivo.</p>
        )}
        <div className="resultado" aria-live="polite">
          {d && nivel ? (
            <>
              <p className="strong">Cada venta te dejaría {formatMoney(Math.round(d.ganancia))} ({formatPct(d.margen)})</p>
              <NivelMargenBadge nivel={nivel} />
            </>
          ) : (
            <p className="muted">Ingresá un precio para ver cuánto te queda.</p>
          )}
        </div>
        {error && <p className="form__error" role="alert">{error}</p>}
        <div className="form__actions">
          <button type="button" className="btn btn--ghost" onClick={onCerrar}>Cancelar</button>
          <button type="submit" className="btn btn--primary">Guardar precio</button>
        </div>
      </form>
    </Dialog>
  );
}

export function Publicaciones() {
  const { data, hoy } = useApp();
  const [q, setQ] = useState('');
  const [filtro, setFiltro] = useState<Filtro>('todas');
  const [orden, setOrden] = useState<Orden>('ganancia');
  const [editando, setEditando] = useState<string | null>(null);

  const todas = useMemo(() => resumirPublicaciones(data, hoy), [data, hoy]);
  const pierden = todas.filter((f) => f.nivel === 'pierde').length;
  const bajos = todas.filter((f) => f.nivel === 'bajo').length;

  const filas = useMemo(
    () =>
      todas
        .filter((f) => (filtro === 'todas' || f.nivel === (filtro === 'pierden' ? 'pierde' : 'bajo')) && matchesQuery(q, f.pub.titulo, f.pub.sku, f.pub.categoria))
        .sort(ORDENES[orden].fn),
    [todas, filtro, q, orden],
  );
  const seleccionada = todas.find((f) => f.pub.id === editando);

  return (
    <>
      <PageHeader
        titulo="Publicaciones"
        descripcion={`${plural(todas.length, 'publicación', 'publicaciones')}. El margen es lo que te queda después de costo, comisión, impuestos y envío.`}
      />

      <div className="toolbar">
        <div className="search">
          <Icon name="search" size={18} />
          <input className="input input--search" type="search" placeholder="Buscar publicación" aria-label="Buscar publicaciones" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="chips" role="group" aria-label="Filtrar">
          <button type="button" className="chip" aria-pressed={filtro === 'todas'} onClick={() => setFiltro('todas')}>Todas</button>
          <button type="button" className="chip" aria-pressed={filtro === 'pierden'} onClick={() => setFiltro('pierden')}>
            Pierden plata <span className="chip__count">{pierden}</span>
          </button>
          <button type="button" className="chip" aria-pressed={filtro === 'bajo'} onClick={() => setFiltro('bajo')}>
            Margen bajo <span className="chip__count">{bajos}</span>
          </button>
        </div>
        <label className="sort">
          <span className="sort__label">Ordenar</span>
          <select className="input input--auto" value={orden} onChange={(e) => setOrden(e.target.value as Orden)}>
            {(Object.keys(ORDENES) as Orden[]).map((o) => <option key={o} value={o}>{ORDENES[o].etiqueta}</option>)}
          </select>
        </label>
      </div>

      <p className="sr-only" role="status" aria-live="polite">{plural(filas.length, 'resultado', 'resultados')}</p>

      {filas.length === 0 ? (
        <EmptyState titulo="No hay publicaciones para mostrar">Probá con otra búsqueda o con otro filtro.</EmptyState>
      ) : (
        <div className="card card--flush">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Publicación</th>
                <th scope="col">Precio / costo</th>
                <th scope="col">Te queda por venta</th>
                <th scope="col">Ventas, 30 días</th>
                <th scope="col">Ganancia, 30 días</th>
                <th scope="col"><span className="sr-only">Acción</span></th>
              </tr>
            </thead>
            <tbody>
              {filas.map((f) => (
                <tr key={f.pub.id}>
                  <td data-label="Publicación">
                    <span className="strong">{f.pub.titulo}</span>
                    <span className="muted block">{f.pub.sku} · {f.pub.categoria} · {f.pub.tipo === 'premium' ? 'Premium' : 'Clásica'}{f.pub.envioGratis ? ' · Envío gratis' : ''}</span>
                  </td>
                  <td data-label="Precio / costo">
                    <span className="strong">{formatMoney(f.pub.precio)}</span>
                    <span className="muted block nowrap">costo {formatMoney(f.pub.costo)}</span>
                  </td>
                  <td data-label="Te queda por venta">
                    <span className="strong nowrap">{formatMoney(Math.round(f.unitario.ganancia))} · {formatPct(f.unitario.margen)}</span>
                    <span className="block"><NivelMargenBadge nivel={f.nivel} /></span>
                  </td>
                  <td data-label="Ventas, 30 días">{f.unidades30}</td>
                  <td data-label="Ganancia, 30 días"><span className="strong">{formatMoney(Math.round(f.ganancia30))}</span></td>
                  <td data-label="Acción">
                    <button type="button" className="btn btn--soft btn--sm" aria-label={`Ajustar precio de ${f.pub.titulo}`} onClick={() => setEditando(f.pub.id)}>
                      Ajustar precio
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {seleccionada && <PrecioDialog key={seleccionada.pub.id} fila={seleccionada} onCerrar={() => setEditando(null)} />}
    </>
  );
}
