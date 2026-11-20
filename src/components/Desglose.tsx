import { formatMoney, formatPct } from '../lib/text.ts';
import type { Reparto } from '../lib/kpis.ts';

const PARTES = [
  { clave: 'costo', nombre: 'Costo de la mercadería', clase: 'costo' },
  { clave: 'comision', nombre: 'Comisión de la plataforma', clase: 'comision' },
  { clave: 'impuestos', nombre: 'Impuestos', clase: 'impuestos' },
  { clave: 'envios', nombre: 'Envíos que pagás vos', clase: 'envios' },
  { clave: 'ganancia', nombre: 'Te queda', clase: 'ganancia' },
] as const;

/** A donde va cada peso facturado: barra apilada con la lista equivalente al lado (el color no es lo unico que informa). */
export function DesgloseReparto({ reparto }: { reparto: Reparto }) {
  const total = reparto.ingresos;
  const parte = (v: number) => (total > 0 ? Math.max(0, (v / total) * 100) : 0);
  return (
    <div className="reparto">
      <div className="reparto__bar" aria-hidden="true">
        {PARTES.map((p) => (
          <span key={p.clave} className={`reparto__seg reparto__seg--${p.clase}`} style={{ width: `${parte(reparto[p.clave])}%` }} />
        ))}
      </div>
      <dl className="reparto__list">
        {PARTES.map((p) => (
          <div key={p.clave} className="reparto__row">
            <dt>
              <span className={`reparto__dot reparto__seg--${p.clase}`} aria-hidden="true" />
              {p.nombre}
            </dt>
            <dd>
              <span className="strong">{formatMoney(Math.round(reparto[p.clave]))}</span>
              <span className="muted"> · {formatPct(parte(reparto[p.clave]))}</span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
