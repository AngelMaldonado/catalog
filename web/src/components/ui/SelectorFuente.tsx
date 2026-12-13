import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { CATEGORIAS_FUENTE, FUENTES, cargarFuente } from '../../lib/fuentes'
import { cn } from '../../lib/utils'

/** Selector desplegable de fuente con vista previa real en cada opción, agrupado por estilo.
 *  Las fuentes se cargan bajo demanda al abrir la lista para no inflar el bundle inicial. */
export function SelectorFuente({
  valor,
  onCambio,
  familiaTema,
  id,
}: {
  valor: string
  onCambio: (id: string) => void
  familiaTema?: string
  id?: string
}) {
  const [abierto, setAbierto] = useState(false)
  const cont = useRef<HTMLDivElement>(null)
  const actual = FUENTES.find((f) => f.id === valor)

  // carga la fuente seleccionada para que el botón la muestre en su propia letra
  useEffect(() => {
    if (valor) void cargarFuente(valor)
  }, [valor])

  // al abrir el menú, dispara la carga del resto de las fuentes para la vista previa
  useEffect(() => {
    if (!abierto) return
    FUENTES.forEach((f) => void cargarFuente(f.id))
    const fuera = (e: PointerEvent) => {
      if (cont.current && !cont.current.contains(e.target as Node)) setAbierto(false)
    }
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAbierto(false)
    }
    document.addEventListener('pointerdown', fuera)
    document.addEventListener('keydown', tecla)
    return () => {
      document.removeEventListener('pointerdown', fuera)
      document.removeEventListener('keydown', tecla)
    }
  }, [abierto])

  return (
    <div ref={cont} className="space-y-1.5">
      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={abierto}
        onClick={() => setAbierto((v) => !v)}
        className="flex h-11 w-full items-center justify-between gap-2 rounded-2xl border border-input bg-background px-4 text-left outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 dark:bg-input/30"
      >
        <span className="min-w-0 flex-1 truncate text-base" style={{ fontFamily: actual?.familia ?? familiaTema }}>
          {actual ? actual.nombre : 'Del tema'}
        </span>
        <ChevronDown className={cn('size-4 shrink-0 text-muted-foreground transition-transform', abierto && 'rotate-180')} />
      </button>
      {abierto && (
        <div
          role="listbox"
          data-vaul-no-drag
          className="max-h-64 overflow-y-auto rounded-2xl border bg-popover p-1.5 shadow-md"
        >
          <button
            type="button"
            role="option"
            aria-selected={!valor}
            onClick={() => {
              onCambio('')
              setAbierto(false)
            }}
            className={cn(
              'flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm transition-colors hover:bg-muted',
              !valor && 'bg-acento-tinte text-acento-texto',
            )}
          >
            <span style={{ fontFamily: familiaTema }}>Del tema</span>
            {!valor && <Check className="size-4 shrink-0" />}
          </button>
          {CATEGORIAS_FUENTE.map((cat) => (
            <div key={cat} className="mt-1.5">
              <p className="px-3 py-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">{cat}</p>
              {FUENTES.filter((f) => f.categoria === cat).map((f) => {
                const activa = valor === f.id
                return (
                  <button
                    key={f.id}
                    type="button"
                    role="option"
                    aria-selected={activa}
                    onClick={() => {
                      onCambio(f.id)
                      setAbierto(false)
                    }}
                    className={cn(
                      'flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left transition-colors hover:bg-muted',
                      activa && 'bg-acento-tinte text-acento-texto',
                    )}
                  >
                    <span className={cn('truncate', f.id === 'pixel' ? 'text-xs' : 'text-lg leading-snug')} style={{ fontFamily: f.familia }}>
                      {f.nombre}
                    </span>
                    {activa && <Check className="size-4 shrink-0" />}
                  </button>
                )
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
