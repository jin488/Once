// Icono de tres líneas (menú), usado como botón para recoger el panel de formación.
// Con «cerrar» dibuja una ✕ (es la que se ve en el móvil, donde el panel es una hoja que sube desde abajo).
export default function IconoMenu({ tam = 22, cerrar = false }) {
  return (
    <svg viewBox="0 0 24 24" width={tam} height={tam} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      {cerrar ? (
        <>
          <line x1="6" y1="6" x2="18" y2="18" />
          <line x1="18" y1="6" x2="6" y2="18" />
        </>
      ) : (
        <>
          <line x1="4" y1="7" x2="20" y2="7" />
          <line x1="4" y1="12" x2="20" y2="12" />
          <line x1="4" y1="17" x2="20" y2="17" />
        </>
      )}
    </svg>
  );
}
