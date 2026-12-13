/// <reference path="../../pb_data/types.d.ts" />
// Darker black swatch (#141416 instead of #1d1d1f) on garment templates so black garments
// render as deep black cotton rather than dark charcoal.

function cambiarNegro(app, de, a) {
  const templates = app.findAllRecords('garment_templates')
  for (const r of templates) {
    const raw = r.getString('colors')
    if (!raw) continue
    let colors
    try {
      colors = JSON.parse(raw)
    } catch (_) {
      continue
    }
    if (!Array.isArray(colors)) continue
    let cambio = false
    const nuevos = colors.map((c) => {
      if (c && c.name === 'Negro' && c.hex === de) {
        cambio = true
        return { ...c, hex: a }
      }
      return c
    })
    if (cambio) {
      r.set('colors', nuevos)
      app.save(r)
    }
  }
}

migrate(
  (app) => cambiarNegro(app, '#1d1d1f', '#141416'),
  (app) => cambiarNegro(app, '#141416', '#1d1d1f'),
)
