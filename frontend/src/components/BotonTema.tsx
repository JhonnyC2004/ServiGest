import { Moon, Sun } from 'lucide-react';
import { useTema } from '@/lib/tema';

export default function BotonTema() {
  const { oscuro, alternar } = useTema();
  return (
    <button
      type="button"
      onClick={alternar}
      aria-label={oscuro ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
      className="grid size-8 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground max-md:size-9"
    >
      {oscuro ? <Sun className="size-4" strokeWidth={1.75} aria-hidden="true" /> : <Moon className="size-4" strokeWidth={1.75} aria-hidden="true" />}
    </button>
  );
}
