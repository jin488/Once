// Pestaña vertical pegada al borde derecho: abre el panel de formación.
// Cuando el panel está abierto la pestaña desaparece y el panel trae su propio botón para recogerse.
export default function PestanaLateral({ abierto, alAlternar, controla, className = "" }) {
  return (
    <button
      type="button"
      className={`pestana-lateral ${abierto ? "abierta" : ""} ${className}`}
      onClick={alAlternar}
      aria-expanded={abierto}
      aria-controls={controla}
      aria-label="Panel de formación"
      title={abierto ? "Ocultar el panel de formación" : "Mostrar el panel de formación"}
    >
      {/* Icono de ajustes */}
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <line x1="4" y1="6" x2="20" y2="6" />
        <line x1="4" y1="12" x2="20" y2="12" />
        <line x1="4" y1="18" x2="20" y2="18" />
        <circle cx="9" cy="6" r="2.2" fill="var(--fondo)" />
        <circle cx="15" cy="12" r="2.2" fill="var(--fondo)" />
        <circle cx="8" cy="18" r="2.2" fill="var(--fondo)" />
      </svg>
      <span className="pestana-texto">Formación</span>
      <span className="pestana-flecha" aria-hidden="true">‹</span>
    </button>
  );
}
