import { useState } from 'react';

const CLAVE = 'servigest-tema';

// El tema inicial lo aplica el script de index.html; aquí solo se alterna y se recuerda.
export function useTema() {
  const [oscuro, setOscuro] = useState(() => document.documentElement.classList.contains('dark'));
  function alternar() {
    const siguiente = !oscuro;
    document.documentElement.classList.toggle('dark', siguiente);
    try { localStorage.setItem(CLAVE, siguiente ? 'oscuro' : 'claro'); } catch { /* sin almacenamiento: dura hasta recargar */ }
    setOscuro(siguiente);
  }
  return { oscuro, alternar };
}
