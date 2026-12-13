import { useEffect, useState, type DragEvent, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ImagePlus, LoaderCircle, TriangleAlert, X } from 'lucide-react'
import { toast } from 'sonner'
import type { Catalog, GarmentTemplate } from '../lib/types'
import { useCategorias, usePlantillas } from '../lib/datos'
import { useNegocio } from '../lib/negocio'
import { leerDiseno } from '../lib/mockup/navegador'
import { coloresPara, crearProductos, crearProductosDirectos, totalRenders, variantesDe } from '../lib/mockup/productos'
import { Hoja } from '../components/shell/Hoja'
import { Button } from '../components/ui/button'
import { Interruptor } from '../components/ui/controles'
import { cn } from '../lib/utils'

type Elegido = { archivo: File; url: string; avisos: string[] | null }

// Arrastrar N diseños, elegir prendas y colores UNA vez, y generar diseño × prenda con un
// render por color (decidido en el interrogatorio, Q3).
export function NuevosProductos({ catalogo, abierta, onClose }: { catalogo: Catalog; abierta: boolean; onClose: () => void }) {
  const qc = useQueryClient()
  const { data: todas = [] } = usePlantillas()
  // las variantes (p. ej. «Sudadera sin gorro») no se eligen como prenda: van debajo de la suya
  const plantillas = todas.filter((t) => !t.variant_of)
  const { data: categorias = [] } = useCategorias()
  const { data: negocio } = useNegocio()
  const [elegidos, setElegidos] = useState<Elegido[]>([])
  const [yaEsMockup, setYaEsMockup] = useState(false)
  const [prendaDirecta, setPrendaDirecta] = useState('')
  const [prendas, setPrendas] = useState<string[]>([])
  // por prenda con variantes, las elegidas (todas por defecto)
  const [variantes, setVariantes] = useState<Record<string, string[]>>({})
  const [colores, setColores] = useState<string[]>(['Blanco', 'Negro'])
  const [encima, setEncima] = useState(false)
  const [progreso, setProgreso] = useState<{ hechos: number; total: number; etapa: string } | null>(null)

  useEffect(() => {
    if (plantillas.length && !prendas.length) setPrendas(plantillas.map((p) => p.id))
    if (plantillas.length && !prendaDirecta) setPrendaDirecta(plantillas[0].id)
  }, [plantillas, prendas.length, prendaDirecta])
  useEffect(() => {
    if (!todas.length || Object.keys(variantes).length) return
    setVariantes(Object.fromEntries(todas.filter((t) => !t.variant_of).map((t) => [t.id, variantesDe(t, todas).map((v) => v.id)])))
  }, [todas, variantes])
  const ofrecidas = (t: GarmentTemplate) => variantesDe(t, todas).filter((v) => (variantes[t.id] ?? [t.id]).includes(v.id))

  const todosColores = [...new Map(plantillas.flatMap((p) => p.colors).map((c) => [c.name, c])).values()]
  // una prenda con variantes y ninguna elegida no genera nada
  const usadas = plantillas.filter((p) => prendas.includes(p.id) && ofrecidas(p).length)
  const plantillaElegida = plantillas.find((p) => p.id === prendaDirecta) ?? plantillas[0]
  const total = yaEsMockup
    ? elegidos.length
    : elegidos.length * usadas.reduce((n, t) => n + totalRenders(ofrecidas(t), coloresPara(t, colores).map((c) => c.name)), 0)

  function validarLista(items: Elegido[], directo: boolean) {
    items.forEach((it) =>
      leerDiseno(it.archivo, { directo }).then(
        (d) => setElegidos((e) => e.map((x) => (x.url === it.url ? { ...x, avisos: d.avisos } : x))),
        () => setElegidos((e) => e.map((x) => (x.url === it.url ? { ...x, avisos: ['No se pudo leer el archivo.'] } : x))),
      ),
    )
  }

  function cambiarModo(directo: boolean) {
    setYaEsMockup(directo)
    if (elegidos.length) validarLista(elegidos, directo)
  }

  function agregar(lista: FileList | null) {
    const permitidos = yaEsMockup ? ['image/png', 'image/webp', 'image/jpeg'] : ['image/png', 'image/webp']
    const nuevos = [...(lista ?? [])].filter((f) => permitidos.includes(f.type))
    if (lista && nuevos.length < lista.length) toast.warning(yaEsMockup ? 'Sólo se aceptan imágenes PNG, WebP o JPG.' : 'Sólo se aceptan diseños PNG o WebP.')
    const items = nuevos.map((archivo) => ({ archivo, url: URL.createObjectURL(archivo), avisos: null }))
    setElegidos((e) => [...e, ...items])
    validarLista(items, yaEsMockup)
  }
  const quitar = (url: string) => setElegidos((e) => e.filter((x) => x.url !== url))
  const soltar = (ev: DragEvent) => {
    ev.preventDefault()
    setEncima(false)
    agregar(ev.dataTransfer.files)
  }
  const alternar = (lista: string[], v: string) => (lista.includes(v) ? lista.filter((x) => x !== v) : [...lista, v])

  async function generar() {
    if (!negocio) return
    try {
      const n = yaEsMockup
        ? await crearProductosDirectos({
            catalogo, archivos: elegidos.map((e) => e.archivo), plantilla: plantillaElegida!, categorias,
            marca: negocio.business_name,
            onProgreso: (hechos, total, etapa) => setProgreso({ hechos, total, etapa }),
          })
        : await crearProductos({
            catalogo, archivos: elegidos.map((e) => e.archivo), plantillas: usadas, variantes, todas, colores, categorias,
            marca: negocio.business_name,
            onProgreso: (hechos, total, etapa) => setProgreso({ hechos, total, etapa }),
          })
      toast.success(n === 1 ? '1 producto creado' : `${n} productos creados`)
      setElegidos([])
      onClose()
    } catch (e) {
      console.error(e)
      toast.error('Algo falló al generar. Los productos que alcanzaron a crearse siguen ahí.')
    } finally {
      setProgreso(null)
      qc.invalidateQueries({ queryKey: ['products', catalogo.id] })
      qc.invalidateQueries({ queryKey: ['libro', catalogo.id] })
    }
  }

  const ocupado = progreso !== null
  const listo = yaEsMockup ? elegidos.length > 0 && !!plantillaElegida : elegidos.length > 0 && usadas.length > 0
  return (
    <Hoja
      abierta={abierta}
      onClose={() => !ocupado && onClose()}
      titulo="Nuevos productos"
      descripcion={yaEsMockup ? 'Suelta tus mockups ya listos; se muestran tal cual en el catálogo.' : 'Suelta tus diseños; se crea un producto por cada prenda, con una imagen por color.'}
      pie={
        ocupado ? (
          <div className="space-y-2">
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${(progreso.hechos / Math.max(1, progreso.total)) * 100}%` }} />
            </div>
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <LoaderCircle className="size-4 animate-spin" /> {progreso.hechos} de {progreso.total} imágenes · {progreso.etapa}
            </p>
          </div>
        ) : (
          <Button size="lg" className="w-full" disabled={!listo} onClick={generar}>
            {yaEsMockup
              ? `Agregar ${elegidos.length || ''} ${elegidos.length === 1 ? 'producto' : 'productos'}`
              : `Generar ${elegidos.length * usadas.length || ''} productos${total ? ` · ${total} imágenes` : ''}`}
          </Button>
        )
      }
    >
      <div className="space-y-5">
        <div className="rounded-2xl border px-4 py-1">
          <Interruptor
            etiqueta="La imagen ya es el mockup"
            ayuda="Se muestra tal cual en el catálogo, sin estamparla en una prenda ni elegir colores."
            activo={yaEsMockup}
            onCambio={cambiarModo}
            deshabilitado={ocupado}
          />
        </div>

        <label
          onDragOver={(e) => {
            e.preventDefault()
            setEncima(true)
          }}
          onDragLeave={() => setEncima(false)}
          onDrop={soltar}
          className={cn(
            'flex cursor-pointer flex-col items-center justify-center gap-2 rounded-3xl border-2 border-dashed p-6 text-center transition-colors',
            encima ? 'border-acento bg-acento-tinte' : 'border-border hover:bg-muted',
            ocupado && 'pointer-events-none opacity-50',
          )}
        >
          <ImagePlus className="size-8 text-muted-foreground" />
          <span className="font-semibold">{yaEsMockup ? 'Arrastra tus mockups o toca para elegir' : 'Arrastra tus diseños o toca para elegir'}</span>
          <span className="text-sm text-muted-foreground">{yaEsMockup ? 'PNG, WebP o JPG' : 'PNG o WebP con fondo transparente, ≥ 1000 px por lado'}</span>
          <input type="file" accept={yaEsMockup ? 'image/png,image/webp,image/jpeg' : 'image/png,image/webp'} multiple className="sr-only" onChange={(e) => agregar(e.target.files)} />
        </label>

        {elegidos.length > 0 && (
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {elegidos.map((e) => (
              <li key={e.url} className="relative overflow-hidden rounded-2xl border bg-[conic-gradient(#eee_25%,#fff_0_50%,#eee_0_75%,#fff_0)] bg-[length:16px_16px]">
                <img src={e.url} alt={e.archivo.name} className="aspect-square w-full object-contain p-2" />
                {e.avisos?.length ? (
                  <span title={e.avisos.join('\n')} className="absolute bottom-1 left-1 flex items-center gap-1 rounded-full bg-aviso px-1.5 py-0.5 text-[10px] font-semibold text-aviso-foreground">
                    <TriangleAlert className="size-3" /> {e.avisos.length}
                  </span>
                ) : null}
                {!ocupado && (
                  <button type="button" aria-label="Quitar" onClick={() => quitar(e.url)} className="absolute top-1 right-1 rounded-full bg-background/90 p-1">
                    <X className="size-3.5" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
        {elegidos.some((e) => e.avisos?.length) && (
          <ul className="space-y-1 rounded-2xl bg-aviso/15 p-3 text-sm">
            {elegidos.filter((e) => e.avisos?.length).map((e) => (
              <li key={e.url}><b>{e.archivo.name}:</b> {e.avisos!.join(' ')}</li>
            ))}
          </ul>
        )}

        <fieldset className="space-y-2" disabled={ocupado}>
          <legend className="text-sm font-medium">{yaEsMockup ? 'Tipo de prenda (define categoría, precio y tallas)' : 'Prendas'}</legend>
          <div className="flex flex-wrap gap-2">
            {plantillas.map((p) => (
              <Chip
                key={p.id}
                activo={yaEsMockup ? prendaDirecta === p.id : prendas.includes(p.id)}
                onClick={() => (yaEsMockup ? setPrendaDirecta(p.id) : setPrendas((l) => alternar(l, p.id)))}
              >
                {p.name}
              </Chip>
            ))}
          </div>
          {!yaEsMockup && plantillas.filter((p) => prendas.includes(p.id) && variantesDe(p, todas).length > 1).map((p) => (
            <div key={p.id} className="flex flex-wrap items-center gap-2 rounded-2xl bg-muted/60 p-2">
              <span className="px-1 text-sm text-muted-foreground">{p.name}:</span>
              {variantesDe(p, todas).map((v) => {
                const activo = (variantes[p.id] ?? []).includes(v.id)
                return (
                  <Chip key={v.id} activo={activo}
                    onClick={() => setVariantes((m) => ({ ...m, [p.id]: activo ? (m[p.id] ?? []).filter((x) => x !== v.id) : [...(m[p.id] ?? []), v.id] }))}>
                    {v.variant_name || v.name}
                  </Chip>
                )
              })}
            </div>
          ))}
        </fieldset>

        {!yaEsMockup && (
          <fieldset className="space-y-2" disabled={ocupado}>
            <legend className="text-sm font-medium">Colores</legend>
            <div className="flex flex-wrap gap-2">
              {todosColores.map((c) => (
                <Chip key={c.name} activo={colores.includes(c.name)} onClick={() => setColores((l) => alternar(l, c.name))}>
                  <span className="size-5 rounded-full ring-1 ring-black/15" style={{ background: c.hex }} />
                  {c.name}
                </Chip>
              ))}
            </div>
          </fieldset>
        )}
      </div>
    </Hoja>
  )
}

// Chip de selección múltiple con un radio: lleno si está en la selección, hueco si no.
function Chip({ activo, onClick, children }: { activo: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={activo} onClick={onClick}
      className={cn('flex h-10 items-center gap-2 rounded-full border pr-4 pl-3 text-sm font-medium transition-colors', activo ? 'border-acento bg-acento-tinte text-acento-texto' : 'text-muted-foreground')}>
      <span aria-hidden className={cn('flex size-4 shrink-0 items-center justify-center rounded-full border-2 transition-colors', activo ? 'border-acento' : 'border-muted-foreground/50')}>
        {activo && <span className="size-2 rounded-full bg-acento" />}
      </span>
      {children}
    </button>
  )
}
