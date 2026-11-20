# Bazar Norte

Demo de panel de gestión para un vendedor de Mercado Libre de artículos para el hogar y ferretería. Es un **negocio ficticio** pensado para mostrar qué tipo de sistema a medida se puede construir. No es un producto terminado ni está conectado a Mercado Libre.

Hecho por [Laura Moyano](https://github.com/Laura-M-stack).

## Qué muestra

- **Panel**: facturación, cuánto queda realmente después de costos, comisiones, impuestos y envíos, y qué hacer hoy.
- **Publicaciones**: margen real por publicación y ajuste de precio con vista previa.
- **Precios**: precios sugeridos para llegar al margen objetivo, aumento de costos por inflación y calculadora de precio mínimo.
- **Stock**: cuántos días dura cada producto frente al plazo del proveedor, sugerencia de reposición y capital parado.
- **Despachos**: ventas para despachar, ordenadas por urgencia.

## Datos y límites

- Los datos son de ejemplo y se regeneran cada día con una semilla fija por fecha.
- Los cambios se guardan en el navegador (`localStorage`). "Restaurar datos" vuelve al ejemplo.
- Comisiones (13 % clásica, 18 % premium), impuestos (6 %) y costos de envío son **valores de ejemplo**, no las tarifas reales de Mercado Libre. Se pueden editar en Precios > Reglas.
- No hay integración con la API de Mercado Libre. Conectarla exigiría registrar una aplicación, pedir permisos y respetar límites de uso; eso se define con cada negocio.

## Cálculo

`ganancia = precio - costo - comisión - impuestos - envío`

Las ventas guardan el precio y el costo del momento, así cambiar precios hoy no reescribe el pasado.

## Desarrollo

```powershell
npm install
npm run check   # tipos
npm test        # pruebas
npm run dev
npm run build
```

Stack: Vite, React 19, TypeScript estricto, router por hash, CSS plano con tokens y `node:test`.
