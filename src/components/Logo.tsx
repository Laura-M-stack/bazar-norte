/** Caja de envio simple hecha con formas basicas (dibujo propio). */
export function BoxMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <path d="M16 3 28 9.500v13L16 29 4 22.500v-13L16 3Z" fill="currentColor" />
      <path d="M4 9.500 16 16l12-6.500M16 16v13" fill="none" stroke="var(--on-accent)" strokeWidth="1.800" strokeLinejoin="round" />
      <path d="M10 6.200 22 12.800v4.200" fill="none" stroke="var(--on-accent)" strokeWidth="1.800" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
