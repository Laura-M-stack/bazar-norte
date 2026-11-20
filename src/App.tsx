import { AppShell } from './components/AppShell.tsx';
import { Despachos } from './pages/Despachos.tsx';
import { Landing } from './pages/Landing.tsx';
import { NoEncontrada } from './pages/NoEncontrada.tsx';
import { Panel } from './pages/Panel.tsx';
import { Precios } from './pages/Precios.tsx';
import { Publicaciones } from './pages/Publicaciones.tsx';
import { Stock } from './pages/Stock.tsx';
import { useRoute } from './router.ts';
import type { Route } from './router.ts';
import { AppProvider } from './state/store.tsx';

function Pantalla({ route }: { route: Route }) {
  switch (route.name) {
    case 'panel':
      return <Panel />;
    case 'publicaciones':
      return <Publicaciones />;
    case 'precios':
      return <Precios />;
    case 'stock':
      return <Stock />;
    case 'despachos':
      return <Despachos />;
    case 'landing':
    case 'noEncontrada':
      return <NoEncontrada />;
  }
}

export function App() {
  const route = useRoute();
  if (route.name === 'landing') return <Landing />;
  return (
    <AppProvider>
      <AppShell route={route}>
        <Pantalla route={route} />
      </AppShell>
    </AppProvider>
  );
}
