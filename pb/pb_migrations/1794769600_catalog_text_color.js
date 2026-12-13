/// <reference path="../../pb_data/types.d.ts" />
// Optional text color override on catalogs (empty = automatic contrast against each page background).

migrate(
  (app) => {
    const c = app.findCollectionByNameOrId('catalogs')
    c.fields.add(new TextField({ name: 'text_color', max: 20 }))
    app.save(c)
  },
  (app) => {
    const c = app.findCollectionByNameOrId('catalogs')
    c.fields.removeByName('text_color')
    app.save(c)
  },
)
