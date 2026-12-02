export const labelTemplates = new Map([
  ['library', {
    name: 'Library book',
    note: 'Prints the library name, accession barcode and call number.',
    stock: '50x25',
    fields: {
      heading: 'SVITB LIBRARY', field: 'accession', barcodePrefix: 'Accn No',
      bottom: 'call', bottomPrefix: 'Call No', alignment: 'left'
    },
    sampleFile: '/barcode-designer/library-sample.csv',
    sample: 'accession,callno\n000044,624 BHA\n000048,624 BHA\n'
  }],
  ['retail', {
    name: 'Retail price',
    note: 'Scan the SKU and show the MRP below it.',
    stock: '50x25',
    fields: { heading: 'RETAIL STOCK', field: 'sku', bottom: 'mrp', bottomPrefix: 'MRP INR' },
    sample: 'sku,mrp\nSKU-001,150.00\nSKU-002,175.50\n'
  }],
  ['asset', {
    name: 'Asset tag',
    note: 'Scan the asset ID and show the equipment name.',
    stock: '50x25',
    fields: { heading: 'ASSET TAG', field: 'sku', barcodePrefix: 'ID', bottom: 'product' },
    sample: 'sku,product\nASSET-014,Laptop\nASSET-025,Label printer\n'
  }],
  ['location', {
    name: 'Warehouse location',
    note: 'Scan the bin code and show the location description.',
    stock: '60x40',
    fields: { heading: 'WAREHOUSE LOCATION', field: 'location', bottom: 'product' },
    sample: 'location,product\nA-03-B-02,Aisle 3 Shelf B\nA-04-C-01,Aisle 4 Shelf C\n'
  }]
]);
