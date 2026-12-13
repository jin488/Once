// Icono de candado (dibujado, no depende de fuentes de emoji)
export default function Candado({ tam = 14 }) {
  return (
    <svg viewBox="0 0 24 24" width={tam} height={tam} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="candado-icono">
      <rect x="5" y="11" width="14" height="10" rx="2" fill="currentColor" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}
