import { describe, expect, it, vi } from 'vitest'
import { INTER, aSiluetaBlanca, elegirTinta, luminanciaHex, parsearOpacidad, pintarProducto, type ContextoPintado, type ProductoPintable } from './pintar'

describe('aSiluetaBlanca', () => {
  it('convierte la prenda a blanco puro y descarta píxeles tenues como la marca de agua', () => {
    // transparente, marca de agua (alfa 71 ≈ 0.28), borde (alfa 172), prenda sólida (alfa 255)
    const px = new Uint8ClampedArray([
      10, 20, 30, 0,
      0, 0, 0, 71,
      40, 50, 60, 172,
      20, 20, 25, 255,
    ])
    aSiluetaBlanca(px)
    expect(Array.from(px.slice(0, 4))).toEqual([255, 255, 255, 0])
    expect(Array.from(px.slice(4, 8))).toEqual([255, 255, 255, 0])
    expect(px[8]).toBe(255)
    expect(px[11]).toBeGreaterThan(0)
    expect(px[11]).toBeLessThan(255)
    expect(Array.from(px.slice(12, 16))).toEqual([255, 255, 255, 255])
  })
})

describe('pintarProducto con realce brillo', () => {
  it('pinta las capas de brillo siguiendo el contorno del render en vez de un círculo radial', () => {
    const llamadas: { blur: number; color: string }[] = []
    const ctx = {
      shadowColor: 'transparent',
      shadowBlur: 0,
      shadowOffsetX: 0,
      shadowOffsetY: 0,
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 0,
      font: '',
      textAlign: 'left',
      save: vi.fn(),
      restore: vi.fn(function (this: { shadowBlur: number; shadowColor: string }) {
        this.shadowBlur = 0
        this.shadowColor = 'transparent'
      }),
      createRadialGradient: vi.fn(),
      drawImage: vi.fn(function (this: { shadowBlur: number; shadowColor: string }) {
        llamadas.push({ blur: this.shadowBlur, color: this.shadowColor })
      }),
      measureText: vi.fn(() => ({ width: 20 })),
      fillText: vi.fn(),
      beginPath: vi.fn(),
      arc: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
    } as unknown as CanvasRenderingContext2D

    const render = { width: 480, height: 480 } as ImageBitmap
    const producto: ProductoPintable = { id: 'p1', category: 'c1', sort: 0, name: 'Playera', price: 250, colores: [], render }
    const contexto: ContextoPintado = {
      catalogo: 'Test',
      negocio: { nombre: 'Tienda', whatsapp: '', instagram: '', facebook: '', tiktok: '', direccion: '' },
      moneda: 'MXN',
      porPagina: 4,
      paleta: { background: '#1a1222', ink: '#fff', accent: '#ff7a00' },
      fuenteTitulo: 'Georgia',
      fuenteTexto: INTER,
      fondos: {},
      realce: 'brillo',
    }

    pintarProducto(ctx, { x: 0, y: 0, w: 200, h: 300 }, 5, producto, contexto)

    expect(ctx.createRadialGradient).not.toHaveBeenCalled()
    // dos capas de resplandor con blur > 0 en blanco y después la prenda limpia sin sombra
    expect(llamadas).toHaveLength(3)
    expect(llamadas[0].blur).toBeGreaterThan(llamadas[1].blur)
    expect(llamadas[0].color).toMatch(/^rgba\(255,255,255,/)
    expect(llamadas[1].color).toMatch(/^rgba\(255,255,255,/)
    expect(llamadas[2].blur).toBe(0)
  })
})

describe('elegirTinta (contraste contra el fondo)', () => {
  it('conserva la tinta del tema cuando cumple contraste suficiente', () => {
    expect(elegirTinta('#2a2118', luminanciaHex('#f4efe6')!)).toBe('#2a2118')
    expect(elegirTinta('#fff3e6', luminanciaHex('#1a1222')!)).toBe('#fff3e6')
  })
  it('cambia a blanco sobre fondo negro aunque el tema traiga tinta oscura', () => {
    expect(elegirTinta('#2a2118', luminanciaHex('#000000')!)).toBe('#ffffff')
  })
  it('cambia a carbón sobre fondo blanco aunque el tema traiga tinta clara', () => {
    expect(elegirTinta('#fff3e6', luminanciaHex('#ffffff')!)).toBe('#141416')
  })
  it('respeta siempre el color elegido manualmente', () => {
    expect(elegirTinta('#2a2118', luminanciaHex('#000000')!, '#f5c542')).toBe('#f5c542')
  })
})

describe('parsearOpacidad', () => {
  it('vacío o inválido equivale a 100 % (1); valores 0–100 se acotan a 0–1', () => {
    expect(parsearOpacidad('')).toBe(1)
    expect(parsearOpacidad(undefined)).toBe(1)
    expect(parsearOpacidad('0')).toBe(0)
    expect(parsearOpacidad('45')).toBe(0.45)
    expect(parsearOpacidad('100')).toBe(1)
    expect(parsearOpacidad('150')).toBe(1)
    expect(parsearOpacidad('-10')).toBe(0)
  })
})
