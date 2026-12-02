// Símbolo de ServiGest (opción «Bloque»): un bloque con dos cortes que dibujan una S. Toma el color del texto.
export default function Logo({ className = 'size-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path fill="currentColor" fillRule="evenodd" d="M10 4h12a6 6 0 0 1 6 6v12a6 6 0 0 1-6 6H10a6 6 0 0 1-6-6V10a6 6 0 0 1 6-6ZM12 11h16v4H12ZM4 17h16v4H4Z" />
    </svg>
  );
}
