/**
 * DIAGNÓSTICO ESPACIAL DO HANSEN - Verificação de grades, máscara e amostra estratificada (50 pontos)
 */
var PILOTO = ee.Geometry.Rectangle([-46.6, -5.2, -45.2, -3.9]);
var mbCol = ee.ImageCollection('projects/mapbiomas-public/assets/brazil/lulc/v1')
  .filter(ee.Filter.eq('collection_id', 10))
  .filter(ee.Filter.eq('version', 'v1'));

var mb2000 = mbCol.filter(ee.Filter.eq('year', 2000)).first().select('classification');
var mb2022 = mbCol.filter(ee.Filter.eq('year', 2022)).first().select('classification');
var hansen = ee.Image('UMD/hansen/global_forest_change_2024_v1_12');
var tc = hansen.select('treecover2000');
var dm = hansen.select('datamask');
var areaHa = ee.Image.pixelArea().divide(10000);

print('1. tc>=30 grade Hansen (ha):', areaHa.updateMask(tc.gte(30)).reduceRegion({
  reducer: ee.Reducer.sum(), geometry: PILOTO, crs: tc.projection(), maxPixels: 1e11, tileScale: 8
}));
print('2. tc>=30 grade MapBiomas (ha):', areaHa.updateMask(tc.gte(30)).reduceRegion({
  reducer: ee.Reducer.sum(), geometry: PILOTO, crs: mb2022.projection(), maxPixels: 1e11, tileScale: 8
}));

var mbFlor2022 = mb2022.eq(3).or(mb2022.eq(5)).or(mb2022.eq(6));
var div = mbFlor2022.and(tc.lt(10)).and(dm.eq(1));
var pts = tc.rename('tc2000').addBands(dm.rename('datamask'))
  .addBands(mb2000.rename('mb2000')).addBands(mb2022.rename('mb2022'))
  .updateMask(div)
  .sample({region: PILOTO, scale: 30, numPixels: 50, seed: 42, geometries: true});

Export.table.toDrive({
  collection: pts,
  description: 'diagnostico_pontos_50',
  fileFormat: 'CSV'
});
