/**
 * ETAPA 2 - Análise Multirregional (Transição MA, Arco do Desmatamento, Amazônia Central)
 * Integração de MapBiomas Col. 10, Hansen v1.12, PRODES/INPE e TerraClass Amazônia (2018, 2020, 2022)
 */
var REGIOES = {
  'Transicao_MA': ee.Geometry.Rectangle([-46.6, -5.2, -45.2, -3.9]),
  'Arco_Desmatamento': ee.Geometry.Rectangle([-55.8, -10.5, -54.4, -9.2]),
  'Amazonia_Central': ee.Geometry.Rectangle([-63.5, -4.5, -62.1, -3.2])
};

var ANOS = [2018, 2020, 2022];
var mbCol = ee.ImageCollection('projects/mapbiomas-public/assets/brazil/lulc/v1')
  .filter(ee.Filter.eq('collection_id', 10))
  .filter(ee.Filter.eq('version', 'v1'));

var hansen = ee.Image('UMD/hansen/global_forest_change_2024_v1_12');
var areaHa = ee.Image.pixelArea().divide(10000);
var proj = mbCol.first().projection();

function mbBin(ano) {
  var img = mbCol.filter(ee.Filter.eq('year', ano)).first().select('classification');
  return img.remap(
    [3, 5, 6, 4, 9, 11, 12, 13, 15, 19, 20, 21, 23, 24, 25, 27, 29, 30, 31, 32, 33, 35, 36, 39, 40, 41, 46, 47, 48, 49, 50, 62, 75],
    [1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 0, 2, 2, 2, 0, 2, 2, 0, 2, 0, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
    0
  );
}

function hansenBin(ano) {
  var perda = hansen.select('lossyear').gt(0).and(hansen.select('lossyear').lte(ano - 2000));
  var flor = hansen.select('datamask').eq(1).and(hansen.select('treecover2000').gte(30)).and(perda.not());
  return ee.Image(2).where(flor, 1).where(hansen.select('datamask').neq(1), 0);
}

Object.keys(REGIOES).forEach(function(regNome) {
  var geom = REGIOES[regNome];
  ANOS.forEach(function(ano) {
    var mb = mbBin(ano);
    var hn = hansenBin(ano);
    var par = mb.multiply(10).add(hn).rename('par').toInt();
    var res = areaHa.addBands(par).reduceRegion({
      reducer: ee.Reducer.sum().group({groupField: 1, groupName: 'par'}),
      geometry: geom, crs: proj, maxPixels: 1e11, tileScale: 8
    });
    print(regNome + ' | ' + ano + ' (MB x Hansen):', res.get('groups'));
  });
});
