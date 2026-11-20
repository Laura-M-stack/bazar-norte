import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Dialog } from '../components/Dialog.tsx';
import { EmptyState } from '../components/EmptyState.tsx';
import { Field } from '../components/Field.tsx';
import { PageHeader } from '../components/PageHeader.tsx';
import {
  aplicarAumento,
  desglosar,
  desglosarPublicacion,
  envioDe,
  nivelMargen,
  precioMinimo,
  validarAumento,
  validarConfig,
} from '../lib/rentabilidad.ts';
import { resumirPublicaciones } from '../lib/resumen.ts';
import { formatMoney, formatPct, plural } from '../lib/text.ts';
import { useApp } from '../state/store.tsx';
import type { Categoria, Config, TipoPublicacion } from '../state/types.ts';

const CATEGORIAS: Categoria[] = ['Cocina', 'Baño', 'Organización', 'Herramientas', 'Iluminación'];

/** Numero escrito por una persona: acepta coma o punto decimal. Vacio es NaN, no cero. */
function numero(texto: string): number {
  const limpio = texto.trim().replace(',', '.');
  return limpio === '' ? Number.NaN : Number(limpio);
}

function ConfirmarPrecios({ cantidad, onCerrar, onConfirmar }: { cantidad: number; onCerrar: () => void; onConfirmar: () => void }) {
  return (
    <Dialog open onClose={onCerrar} title="Aplicar precios sugeridos">
      <div className="form">
        <p>Se van a cambiar los precios de {plural(cantidad, 'publicación', 'publicaciones')}.</p>
        <p className="muted">Subir un precio puede bajar las ventas de esa publicación. Conviene mirar antes cuáles se mueven mucho.</p>
        <div className="form__actions">
          <button type="button" className="btn btn--ghost" onClick={onCerrar}>Cancelar</button>
          <button type="button" className="btn btn--primary" onClick={onConfirmar}>Aplicar cambios</button>
        </div>
      </div>
    </Dialog>
  );
}

function PreciosSugeridos() {
  const { data, hoy, dispatch, avisar } = useApp();
  const [confirmando, setConfirmando] = useState(false);
  const filas = useMemo(
    () => resumirPublicaciones(data, hoy).filter((f) => f.sugerido !== null && f.pub.precio < f.sugerido),
    [data, hoy],
  );
  const cambios = filas.map((f) => ({ id: f.pub.id, precio: f.sugerido as number }));

  const aplicar = () => {
    dispatch({ type: 'precios/aplicar', cambios });
    avisar(`Se actualizaron ${plural(cambios.length, 'precio', 'precios')}.`);
    setConfirmando(false);
  };

  return (
    <section className="card card--wide" aria-labelledby="h-sug">
      <div className="card__head">
        <h2 id="h-sug" className="card__title">Precios por debajo de tu margen objetivo ({data.config.margenObjetivo} %)</h2>
        {filas.length > 0 && (
          <button type="button" className="btn btn--primary btn--sm" onClick={() => setConfirmando(true)}>
            Aplicar los {filas.length} precios sugeridos
          </button>
        )}
      </div>
      {filas.length === 0 ? (
        <EmptyState titulo="Todos los precios llegan al margen objetivo">Si subís los costos, acá aparecen los que hay que actualizar.</EmptyState>
      ) : (
        <table className="table table--plain">
          <thead>
            <tr>
              <th scope="col">Publicación</th>
              <th scope="col">Precio actual</th>
              <th scope="col">Precio sugerido</th>
              <th scope="col">Margen hoy</th>
              <th scope="col"><span className="sr-only">Acción</span></th>
            </tr>
          </thead>
          <tbody>
            {filas.map((f) => (
              <tr key={f.pub.id}>
                <td data-label="Publicación"><span className="strong">{f.pub.titulo}</span></td>
                <td data-label="Precio actual">{formatMoney(f.pub.precio)}</td>
                <td data-label="Precio sugerido"><span className="strong">{formatMoney(f.sugerido as number)}</span></td>
                <td data-label="Margen hoy">{formatPct(f.unitario.margen)}</td>
                <td data-label="Acción">
                  <button
                    type="button"
                    className="btn btn--soft btn--sm"
                    aria-label={`Aplicar el precio sugerido a ${f.pub.titulo}`}
                    onClick={() => {
                      dispatch({ type: 'precio/fijar', id: f.pub.id, precio: f.sugerido as number });
                      avisar(`${f.pub.titulo}: nuevo precio ${formatMoney(f.sugerido as number)}.`);
                    }}
                  >
                    Aplicar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {confirmando && <ConfirmarPrecios cantidad={filas.length} onCerrar={() => setConfirmando(false)} onConfirmar={aplicar} />}
    </section>
  );
}

function AumentoCostos() {
  const { data, dispatch, avisar } = useApp();
  const [pct, setPct] = useState('');
  const [categoria, setCategoria] = useState<Categoria | 'todas'>('todas');
  const [error, setError] = useState('');

  const valor = numero(pct);
  const valido = validarAumento(valor) === null;
  const afectadas = data.publicaciones.filter((p) => categoria === 'todas' || p.categoria === categoria);
  // Vista previa: cuantas publicaciones quedarian por debajo del objetivo si el precio no se mueve.
  const empeoran = valido
    ? afectadas.filter((p) => {
        const antes = nivelMargen(desglosarPublicacion(p, data.config), data.config.margenObjetivo);
        const despues = nivelMargen(
          desglosar(p.precio, aplicarAumento(p.costo, valor), p.tipo, envioDe(p), data.config),
          data.config.margenObjetivo,
        );
        return antes === 'ok' && despues !== 'ok';
      }).length
    : 0;

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const msg = validarAumento(valor);
    if (msg) {
      setError(msg);
      return;
    }
    dispatch({ type: 'costos/aumentar', pct: valor, categoria });
    avisar(`Costos actualizados ${valor > 0 ? '+' : ''}${valor} % en ${plural(afectadas.length, 'publicación', 'publicaciones')}.`);
    setPct('');
    setError('');
  };

  return (
    <section className="card" aria-labelledby="h-costos">
      <div className="card__head">
        <h2 id="h-costos" className="card__title">Actualizar costos por inflación</h2>
      </div>
      <form onSubmit={enviar} noValidate className="form">
        <div className="form__grid">
          <Field label="Porcentaje" hint="Usá un número negativo si el proveedor bajó.">
            <input className="input" inputMode="decimal" value={pct} onChange={(e) => { setPct(e.target.value); setError(''); }} autoComplete="off" placeholder="Por ejemplo, 12" />
          </Field>
          <Field label="Categoría">
            <select className="input" value={categoria} onChange={(e) => setCategoria(e.target.value as Categoria | 'todas')}>
              <option value="todas">Todas</option>
              {CATEGORIAS.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </Field>
        </div>
        <p className="muted" aria-live="polite">
          {valido
            ? `Afecta a ${plural(afectadas.length, 'publicación', 'publicaciones')}. ${empeoran === 0 ? 'Ninguna sale de su margen sano.' : `${plural(empeoran, 'publicación sale', 'publicaciones salen')} de su margen sano si no tocás el precio.`}`
            : 'Ingresá el porcentaje para ver cuánto afecta.'}
        </p>
        {error && <p className="form__error" role="alert">{error}</p>}
        <div className="form__actions">
          <button type="submit" className="btn btn--primary">Aplicar a los costos</button>
        </div>
      </form>
    </section>
  );
}

function Calculadora() {
  const { data } = useApp();
  const [costo, setCosto] = useState('');
  const [tipo, setTipo] = useState<TipoPublicacion>('clasica');
  const [envioGratis, setEnvioGratis] = useState(false);
  const [envio, setEnvio] = useState('');

  const c = numero(costo);
  const e = envioGratis ? numero(envio) : 0;
  const completo = Number.isFinite(c) && c > 0 && Number.isFinite(e) && e >= 0;
  const minimo = completo ? precioMinimo(c, tipo, e, data.config, data.config.margenObjetivo) : null;
  const d = minimo !== null ? desglosar(minimo, c, tipo, e, data.config) : null;

  return (
    <section className="card" aria-labelledby="h-calc">
      <div className="card__head">
        <h2 id="h-calc" className="card__title">Calculadora de precio</h2>
      </div>
      <div className="form">
        <div className="form__grid">
          <Field label="Costo de la mercadería">
            <input className="input" inputMode="decimal" value={costo} onChange={(ev) => setCosto(ev.target.value)} autoComplete="off" />
          </Field>
          <Field label="Tipo de publicación">
            <select className="input" value={tipo} onChange={(ev) => setTipo(ev.target.value as TipoPublicacion)}>
              <option value="clasica">Clásica</option>
              <option value="premium">Premium</option>
            </select>
          </Field>
        </div>
        <label className="radio">
          <input type="checkbox" checked={envioGratis} onChange={(ev) => setEnvioGratis(ev.target.checked)} /> Ofrezco envío gratis
        </label>
        {envioGratis && (
          <Field label="Lo que te cuesta el envío">
            <input className="input" inputMode="decimal" value={envio} onChange={(ev) => setEnvio(ev.target.value)} autoComplete="off" />
          </Field>
        )}
        <div className="resultado" aria-live="polite">
          {!completo ? (
            <p className="muted">Ingresá el costo para calcular el precio mínimo.</p>
          ) : d && minimo !== null ? (
            <>
              <p className="strong">Precio mínimo: {formatMoney(minimo)}</p>
              <p className="muted">Con ese precio te quedan {formatMoney(Math.round(d.ganancia))} ({formatPct(d.margen)}) por venta, después de {formatMoney(Math.round(d.comision))} de comisión y {formatMoney(Math.round(d.impuestos))} de impuestos.</p>
            </>
          ) : (
            <p className="strong">Con estas comisiones no hay un precio que llegue al margen objetivo.</p>
          )}
        </div>
      </div>
    </section>
  );
}

function Reglas() {
  const { data, dispatch, avisar } = useApp();
  const [vals, setVals] = useState({
    comisionClasica: String(data.config.comisionClasica),
    comisionPremium: String(data.config.comisionPremium),
    impuestos: String(data.config.impuestos),
    margenObjetivo: String(data.config.margenObjetivo),
  });
  const [error, setError] = useState('');

  const cambiar = (clave: keyof typeof vals) => (ev: { target: { value: string } }) => {
    setVals((v) => ({ ...v, [clave]: ev.target.value }));
    setError('');
  };

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const config: Config = {
      comisionClasica: numero(vals.comisionClasica),
      comisionPremium: numero(vals.comisionPremium),
      impuestos: numero(vals.impuestos),
      margenObjetivo: numero(vals.margenObjetivo),
    };
    const msg = validarConfig(config);
    if (msg) {
      setError(msg);
      return;
    }
    dispatch({ type: 'config/guardar', config });
    avisar('Reglas de cálculo guardadas.');
  };

  return (
    <section className="card" aria-labelledby="h-reglas">
      <div className="card__head">
        <h2 id="h-reglas" className="card__title">Reglas de cálculo</h2>
      </div>
      <form onSubmit={enviar} noValidate className="form">
        <p className="muted">Porcentajes de ejemplo para la demo. En un sistema real se cargan los tuyos, con tus costos y tus condiciones.</p>
        <div className="form__grid">
          <Field label="Comisión clásica (%)"><input className="input" inputMode="decimal" value={vals.comisionClasica} onChange={cambiar('comisionClasica')} autoComplete="off" /></Field>
          <Field label="Comisión premium (%)"><input className="input" inputMode="decimal" value={vals.comisionPremium} onChange={cambiar('comisionPremium')} autoComplete="off" /></Field>
          <Field label="Impuestos (%)"><input className="input" inputMode="decimal" value={vals.impuestos} onChange={cambiar('impuestos')} autoComplete="off" /></Field>
          <Field label="Margen objetivo (%)"><input className="input" inputMode="decimal" value={vals.margenObjetivo} onChange={cambiar('margenObjetivo')} autoComplete="off" /></Field>
        </div>
        {error && <p className="form__error" role="alert">{error}</p>}
        <div className="form__actions">
          <button type="submit" className="btn btn--primary">Guardar reglas</button>
        </div>
      </form>
    </section>
  );
}

export function Precios() {
  return (
    <>
      <PageHeader titulo="Precios" descripcion="Que la inflación no se coma tu margen: actualizá costos, mirá qué precios quedaron cortos y corregilos juntos." />
      <div className="grid-precios">
        <PreciosSugeridos />
        <AumentoCostos />
        <Calculadora />
        <Reglas />
      </div>
    </>
  );
}
