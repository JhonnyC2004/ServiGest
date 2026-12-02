import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ApiRequestError } from '@/api/admin';
import { obtenerCarga, type CargaTecnico } from '@/api/solicitudes';
import Pildora from '@/components/Pildora';
import { Button } from '@/components/ui/button';
import { ESTADOS, venceEn, type Tono } from '@/lib/solicitudes';

const panel = 'overflow-hidden rounded-xl border bg-card';
const tonoCarga = (activas: number, max: number): Tono => (activas >= max ? 'danger' : activas >= max * 0.8 ? 'warning' : 'info');

export default function CargaTecnicosPage() {
  const [tecnicos, setTecnicos] = useState<CargaTecnico[] | null>(null);
  const [error, setError] = useState('');
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let activo = true;
    obtenerCarga()
      .then((t) => { if (activo) { setTecnicos(t); setError(''); } })
      .catch((e: unknown) => { if (activo) setError(e instanceof ApiRequestError ? e.message : 'No se pudo cargar la carga de los técnicos.'); });
    return () => { activo = false; };
  }, [intento]);

  return (
    <>
      <header>
        <h1 className="text-lg font-semibold tracking-tight">Carga de técnicos</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">Solicitudes asignadas, en proceso o esperando al cliente, frente a la carga máxima de cada técnico.</p>
      </header>
      {error ? (
        <div role="alert" className={`${panel} flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm`}>
          <span>{error}</span><Button type="button" variant="outline" onClick={() => setIntento((n) => n + 1)}>Reintentar</Button>
        </div>
      ) : !tecnicos ? <p role="status" className="text-sm text-muted-foreground">Cargando técnicos…</p> : !tecnicos.length ? (
        <div className={`${panel} px-4 py-3 text-sm`}>
          <p className="font-medium">No hay técnicos activos.</p>
          <p className="text-muted-foreground">Créalos con sus especialidades en <Link className="text-accent-text hover:underline" to="/admin">Clientes y catálogos</Link>.</p>
        </div>
      ) : (
        <ul className={`${panel} divide-y`}>
          {tecnicos.map((t) => {
            const tono = tonoCarga(t.activas.length, t.cargaMax);
            return (
              <li key={t.id}>
                <div className="flex min-h-10 flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2 text-sm">
                  <span className="font-medium">{t.nombre}</span>
                  <span className="min-w-0 flex-1 basis-40 truncate text-muted-foreground">{t.especialidades.map((e) => e.nombre).join(', ') || 'Sin especialidades'}</span>
                  {!t.disponible && <Pildora tono="neutral">No disponible</Pildora>}
                  <span className="flex items-center gap-3">
                    <span className="text-xs text-muted-foreground">Activas</span>
                    <span className="h-1 w-24 overflow-hidden rounded-full bg-muted" role="meter" aria-valuemin={0} aria-valuemax={t.cargaMax} aria-valuenow={t.activas.length} aria-label={`Carga de ${t.nombre}`}>
                      <span className="block h-full rounded-full" style={{ width: `${Math.min(100, (t.activas.length / t.cargaMax) * 100)}%`, background: `var(--tone-${tono}-dot)` }} />
                    </span>
                    <span className="tnum min-w-14 text-right">{t.activas.length} / {t.cargaMax}{t.activas.length >= t.cargaMax ? ' · sin cupo' : ''}</span>
                  </span>
                </div>
                {t.activas.length ? (
                  <ul>
                    {t.activas.map((s) => (
                      <li key={s.id} className="flex min-h-9 flex-wrap items-center justify-between gap-x-3 gap-y-1 py-1.5 pl-8 pr-4 text-sm hover:bg-accent/50 max-md:min-h-11">
                        <Link className="font-mono text-accent-text hover:underline" to={`/solicitudes/${s.id}`}>{s.codigo}</Link>
                        <span className="flex items-center gap-3">
                          <Pildora tono={ESTADOS[s.estado].tono}>{ESTADOS[s.estado].nombre}</Pildora>
                          <span className="tnum min-w-24 text-right text-xs text-muted-foreground">{new Date(s.fechaLimite) < new Date() ? 'Vencida' : venceEn(s.fechaLimite)}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : <p className="pb-2 pl-8 pr-4 text-xs text-muted-foreground">Sin solicitudes activas.</p>}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
