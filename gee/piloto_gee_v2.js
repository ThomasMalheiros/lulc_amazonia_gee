/**
 * ESTUDO-PILOTO - Consistência temática e análise de sensibilidade (MapBiomas Col. 10 x Hansen v1.12)
 * Recorte: Transição Amazônia-Cerrado (Oeste do Maranhão)
 */
var PILOTO = ee.Geometry.Rectangle([-46.6, -5.2, -45.2, -3.9]);
var ANOS = [2018, 2020, 2022];
var LIMIARES = [10, 25, 30, 50, 80];

var mbCol = ee.ImageCollection('projects/mapbiomas-public/assets/brazil/lulc/v1')
  .filter(ee.Filter.eq('collection_id', 10))
  .filter(ee.Filter.eq('version', 'v1'));

function mbBin(ano) {
  var img = mbCol.filter(ee.Filter.eq('year', ano)).first().select('classification');
  return img.remap(
    [3, 5, 6, 4, 9, 11, 12, 13, 15, 19, 20, 21, 23, 24, 25, 27, 29, 30, 31, 32, 33, 35, 36, 39, 40, 41, 46, 47, 48, 49, 50, 62, 75],
    [1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 0, 2, 2, 2, 0, 2, 2, 0, 2, 0, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
    0
  );
}

var hansen = ee.Image('UMD/hansen/global_forest_change_2024_v1_12');
var tc = hansen.select('treecover2000');
var loss = hansen.select('lossyear');
var gain = hansen.select('gain');
var datamask = hansen.select('datamask');
var areaHa = ee.Image.pixelArea().divide(10000);
var proj = mbCol.first().projection();

ANOS.forEach(function(ano) {
  var mb = mbBin(ano);
  var perdaAcum = loss.gt(0).and(loss.lte(ano - 2000));
  LIMIARES.forEach(function(lim) {
    var hFlor = datamask.eq(1).and(tc.gte(lim)).and(perdaAcum.not());
    var hBin = ee.Image(2).where(hFlor, 1).where(datamask.neq(1), 0);
    var par = mb.multiply(10).add(hBin).rename('par').toInt();
    var stats = areaHa.addBands(par).reduceRegion({
      reducer: ee.Reducer.sum().group({groupField: 1, groupName: 'par'}),
      geometry: PILOTO, crs: proj, maxPixels: 1e11, tileScale: 8
    });
    print('Piloto ' + ano + ' | T' + lim + ':', stats.get('groups'));
  });
});
