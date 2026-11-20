import { useMemo, useState } from 'react';
import { EmptyState } from '../components/EmptyState.tsx';
import { EstadoDespachoBadge, UrgenciaBadge } from '../components/Estados.tsx';
import { PageHeader } from '../components/PageHeader.tsx';
import { ENVIO_LABEL, contarPendientes, etiquetaLimite, ordenarDespachos, siguienteEstado, urgencia } from '../lib/despachos.ts';
import { plural } from '../lib/text.ts';
import { useApp } from '../state/store.tsx';

type Filtro = 'pendientes' | 'despachados' | 'todos';

export function Despachos() {
  const { data, hoy, dispatch, avisar } = useApp();
  const [filtro, setFiltro] = useState<Filtro>('pendientes');

  const { pendientes, vencidos } = contarPendientes(data.despachos, hoy);
  const hechos = data.despachos.length - pendientes;
  const filas = useMemo(
    () =>
      ordenarDespachos(data.despachos, hoy).filter(
        (d) => filtro === 'todos' || (filtro === 'pendientes' ? d.estado !== 'despachado' : d.estado === 'despachado'),
      ),
    [data.despachos, hoy, filtro],
  );
  const titulo = (id: string) => data.publicaciones.find((p) => p.id === id)?.titulo ?? 'Producto';

  return (
    <>
      <PageHeader
        titulo="Despachos"
        descripcion={`${plural(pendientes, 'venta', 'ventas')} para despachar${vencidos > 0 ? `, ${plural(vencidos, 'vencida', 'vencidas')}` : ''}. Despachar tarde puede afectar tu reputación como vendedor.`}
      />

      <div className="toolbar">
        <div className="chips" role="group" aria-label="Filtrar">
          <button type="button" className="chip" aria-pressed={filtro === 'pendientes'} onClick={() => setFiltro('pendientes')}>
            Para despachar <span className="chip__count">{pendientes}</span>
          </button>
          <button type="button" className="chip" aria-pressed={filtro === 'despachados'} onClick={() => setFiltro('despachados')}>
            Despachados <span className="chip__count">{hechos}</span>
          </button>
          <button type="button" className="chip" aria-pressed={filtro === 'todos'} onClick={() => setFiltro('todos')}>Todos</button>
        </div>
      </div>

      <p className="sr-only" role="status" aria-live="polite">{plural(filas.length, 'resultado', 'resultados')}</p>

      {filas.length === 0 ? (
        <EmptyState titulo={filtro === 'pendientes' ? 'No hay nada para despachar' : 'No hay despachos para mostrar'}>
          {filtro === 'pendientes' ? 'Todo lo vendido ya salió.' : 'Probá con otro filtro.'}
        </EmptyState>
      ) : (
        <div className="card card--flush">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Producto</th>
                <th scope="col">Comprador</th>
                <th scope="col">Envío</th>
                <th scope="col">Despachar antes de</th>
                <th scope="col">Estado</th>
                <th scope="col"><span className="sr-only">Acción</span></th>
              </tr>
            </thead>
            <tbody>
              {filas.map((d) => {
                const u = urgencia(d, hoy);
                const sig = siguienteEstado(d.estado);
                const nombre = titulo(d.publicacionId);
                return (
                  <tr key={d.id}>
                    <td data-label="Producto">
                      <span className="strong">{nombre}</span>
                      <span className="muted block">{plural(d.cantidad, 'unidad', 'unidades')}</span>
                    </td>
                    <td data-label="Comprador">
                      <span className="strong">{d.comprador}</span>
                      <span className="muted block">{d.localidad}</span>
                    </td>
                    <td data-label="Envío">{ENVIO_LABEL[d.envio]}</td>
                    <td data-label="Despachar antes de">
                      {etiquetaLimite(d.limite, hoy)} {u && <UrgenciaBadge urgencia={u} />}
                    </td>
                    <td data-label="Estado"><EstadoDespachoBadge estado={d.estado} /></td>
                    <td data-label="Acción">
                      {sig ? (
                        <button
                          type="button"
                          className={`btn btn--sm ${sig === 'despachado' ? 'btn--primary' : 'btn--soft'}`}
                          aria-label={`Marcar como ${sig === 'armado' ? 'armado' : 'despachado'}: ${nombre} para ${d.comprador}`}
                          onClick={() => {
                            dispatch({ type: 'despacho/estado', id: d.id, estado: sig });
                            avisar(`${nombre}: ${sig === 'armado' ? 'armado' : 'despachado'}.`);
                          }}
                        >
                          {sig === 'armado' ? 'Marcar armado' : 'Marcar despachado'}
                        </button>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
