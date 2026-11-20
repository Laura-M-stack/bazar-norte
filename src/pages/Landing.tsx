import { Icon } from '../components/Icon.tsx';
import type { IconName } from '../components/Icon.tsx';
import { ToggleTema } from '../components/AppShell.tsx';
import { BoxMark } from '../components/Logo.tsx';
import { rutas } from '../router.ts';

const CONTACTO = 'https://laura-moyano-web.pages.dev/es#contacto';
const PORTFOLIO = 'https://laura-moyano-web.pages.dev/es/portfolio';

const PROBLEMAS: Array<{ titulo: string; texto: string }> = [
  { titulo: 'Facturás, pero ¿cuánto te queda?', texto: 'Entre costo, comisión, impuestos y envío, una venta de $24.900 puede dejarte $2.200. Sin verlo publicación por publicación, es fácil vender mucho y ganar poco.' },
  { titulo: 'Los costos suben, los precios se quedan', texto: 'Cada aumento del proveedor corre el margen. Actualizar a mano cientos de precios lleva horas y siempre queda alguno atrás.' },
  { titulo: 'Sin stock, la publicación no vende', texto: 'Enterarte tarde de que algo se agotó es perder ventas. Y comprar de más deja la plata parada en un depósito.' },
];

const MODULOS: Array<{ icono: IconName; titulo: string; texto: string }> = [
  { icono: 'panel', titulo: 'Panel del día', texto: 'Cuánto facturaste, cuánto te quedó y qué requiere atención hoy, en una sola pantalla.' },
  { icono: 'tag', titulo: 'Margen real por publicación', texto: 'Lo que te queda por venta después de todos los costos, con aviso de las que pierden plata.' },
  { icono: 'percent', titulo: 'Precios que siguen a la inflación', texto: 'Subí los costos un porcentaje y mirá al instante qué precios quedaron cortos para corregirlos juntos.' },
  { icono: 'box', titulo: 'Stock con aviso a tiempo', texto: 'Para cuántos días alcanza cada producto, cuánto pedir y cuánta plata tenés parada.' },
  { icono: 'truck', titulo: 'Despachos del día', texto: 'Qué hay que armar y despachar, ordenado por fecha límite, para no llegar tarde.' },
];

export function Landing() {
  return (
    <div className="landing">
      <p className="demo-banner">
        Sitio de demostración: Bazar Norte es un negocio ficticio. Diseñado y desarrollado por Laura Moyano.
      </p>
      <header className="l-header">
        <a href={rutas.landing} className="brand" aria-label="Bazar Norte, inicio">
          <span className="brand__mark"><BoxMark size={26} /></span>
          <span className="brand__name">Bazar Norte</span>
        </a>
        <div className="l-header__right">
          <nav aria-label="Principal" className="l-nav">
            <a href="#modulos">Qué incluye</a>
            <a href="#a-medida">A medida</a>
          </nav>
          <ToggleTema />
        </div>
      </header>

      <main id="contenido">
        <section className="l-hero">
          <div className="l-hero__text">
            <p className="eyebrow">Demo de panel de gestión para quienes venden online</p>
            <h1 className="l-hero__title">Vendés mucho. ¿Sabés cuánto te queda?</h1>
            <p className="l-hero__lead">
              Un panel hecho a medida para vendedores de Mercado Libre y tiendas online: margen real por publicación, precios al ritmo de la inflación, stock con aviso a tiempo y los despachos del día.
            </p>
            <div className="l-hero__cta">
              <a href={rutas.panel} className="btn btn--primary btn--lg">
                Probar el panel <Icon name="arrow" size={18} />
              </a>
            </div>
            <p className="l-hero__note">Los datos son de ejemplo y se guardan solo en tu navegador.</p>
          </div>

          <div className="l-hero__visual" aria-hidden="true">
            <div className="mini">
              <p className="mini__title">Set de 3 bowls de acero inoxidable</p>
              <p className="mini__sub">Una venta a $24.900, con envío gratis</p>
              <ul className="mini__rows">
                <li><span>Costo de la mercadería</span><b>- $12.500</b></li>
                <li><span>Comisión</span><b>- $4.482</b></li>
                <li><span>Impuestos</span><b>- $1.494</b></li>
                <li><span>Envío que pagás vos</span><b>- $4.200</b></li>
              </ul>
              <div className="mini__total">
                <span>Te queda</span>
                <strong>$2.224</strong>
                <i className="mini__tag">9 %</i>
              </div>
              <p className="mini__note">Con una comisión de ejemplo del 18 %.</p>
            </div>
          </div>
        </section>

        <section className="l-section" aria-labelledby="h-problemas">
          <p className="eyebrow">Lo que pasa cuando se crece</p>
          <h2 id="h-problemas" className="l-section__title">Tres cosas que se escapan sin un panel propio</h2>
          <ul className="l-grid">
            {PROBLEMAS.map((p) => (
              <li key={p.titulo} className="l-card">
                <h3 className="l-card__title">{p.titulo}</h3>
                <p className="l-card__text">{p.texto}</p>
              </li>
            ))}
          </ul>
        </section>

        <section id="modulos" className="l-section" aria-labelledby="h-modulos">
          <p className="eyebrow">Qué incluye</p>
          <h2 id="h-modulos" className="l-section__title">Cinco pantallas, una por cada decisión del día</h2>
          <ul className="l-grid">
            {MODULOS.map((m) => (
              <li key={m.titulo} className="l-card">
                <span className="l-card__icon"><Icon name={m.icono} size={22} /></span>
                <h3 className="l-card__title">{m.titulo}</h3>
                <p className="l-card__text">{m.texto}</p>
              </li>
            ))}
          </ul>
        </section>

        <section id="a-medida" className="l-section l-cta" aria-labelledby="h-medida">
          <div>
            <p className="eyebrow">Software a medida</p>
            <h2 id="h-medida" className="l-section__title">Esto es un ejemplo. El tuyo se arma con tus productos y tus reglas.</h2>
            <p className="l-cta__text">
              Bazar Norte muestra cómo puede verse un panel interno hecho para un negocio concreto. Si hoy llevás ventas, costos y stock en planillas, lo conversamos y lo armamos con tus propios datos, tus comisiones y tu forma de trabajar. Y si querés vender también fuera de la plataforma, una tienda propia o una página de producto suman otro canal.
            </p>
          </div>
          <div className="l-cta__actions">
            <a href={CONTACTO} className="btn btn--primary btn--lg" target="_blank" rel="noreferrer">
              Quiero algo así para mi negocio <span className="sr-only">(se abre en una pestaña nueva)</span>
            </a>
            <a href={PORTFOLIO} className="link-arrow" target="_blank" rel="noreferrer">
              Ver otros proyectos <span className="sr-only">(se abre en una pestaña nueva)</span>
            </a>
          </div>
        </section>
      </main>

      <footer className="l-footer">
        <p>Bazar Norte es un negocio ficticio creado como demostración. Los productos, compradores, precios y porcentajes son inventados y no corresponden a las tarifas reales de ninguna plataforma.</p>
      </footer>
    </div>
  );
}
