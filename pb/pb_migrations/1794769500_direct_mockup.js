/// <reference path="../../pb_data/types.d.ts" />
// Direct mockup products: the uploaded image is already the finished product mockup (no template
// compositing, no color selection).
//   products.direct_mockup   true when the image is shown as-is
//   products.colors          optional so direct-mockup products can store []
//   designs.file             also allows image/jpeg for ready-made mockup photos

migrate(
  (app) => {
    const products = app.findCollectionByNameOrId('products')
    products.fields.add(new BoolField({ name: 'direct_mockup' }))
    products.fields.getByName('colors').required = false
    app.save(products)

    const designs = app.findCollectionByNameOrId('designs')
    designs.fields.getByName('file').mimeTypes = ['image/png', 'image/webp', 'image/jpeg']
    app.save(designs)
  },
  (app) => {
    const designs = app.findCollectionByNameOrId('designs')
    designs.fields.getByName('file').mimeTypes = ['image/png', 'image/webp']
    app.save(designs)

    const products = app.findCollectionByNameOrId('products')
    products.fields.removeByName('direct_mockup')
    products.fields.getByName('colors').required = true
    app.save(products)
  },
)
