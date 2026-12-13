/// <reference path="../../pb_data/types.d.ts" />
// Optional background image opacity (0–100 as string; empty = 100%) on catalogs.

migrate(
  (app) => {
    const c = app.findCollectionByNameOrId('catalogs')
    c.fields.add(new TextField({ name: 'bg_opacity', max: 4 }))
    app.save(c)
  },
  (app) => {
    const c = app.findCollectionByNameOrId('catalogs')
    c.fields.removeByName('bg_opacity')
    app.save(c)
  },
)
