/**
 * DIAGNÓSTICO - Verificação de reprojeção, máscara de dados e amostragem (2000 vs. 2022)
 * Projeto de Tese PPG-BIONORTE - Thomas V. S. M. Rocha
 */

var PILOTO = ee.Geometry.Rectangle([-46.6, -5.2, -45.2, -3.9]);
var MB_VERSAO = 'v1';

var mbCol = ee.ImageCollection('projects/mapbiomas-public/assets/brazil/lulc/v1')
  .filter(ee.Filter.eq('collection_id', 10))
  .filter(ee.Filter.eq('version', MB_VERSAO))
  .filterBounds(PILOTO);

function mbNativo(ano) { return mbCol.filter(ee.Filter.eq('year', ano)).first().select('classification'); }
function mbFloresta(ano) { return mbNativo(ano).remap([3, 5, 6], [1, 1, 1], 0).eq(1).rename('f'); }

var PROJ_MB = mbNativo(2022).projection();
var hansen = ee.Image('UMD/hansen/global_forest_change_2024_v1_12');
var tc = hansen.select('treecover2000');
var dm = hansen.select('datamask');
var PROJ_H = tc.projection();
var AREA_HA = ee.Image.pixelArea().divide(10000);

function somaHa(mascara, proj) {
  return AREA_HA.updateMask(mascara).rename('ha').reduceRegion({
    reducer: ee.Reducer.sum(),
    geometry: PILOTO,
    crs: proj,
    maxPixels: 1e11,
    tileScale: 8
  }).get('ha');
}

// 1) Verificação de reprojeção (grade nativa Hansen vs. grade MapBiomas 30 m)
print('1) treecover2000 >= 30% (ha) - grade nativa Hansen:', somaHa(tc.gte(30), PROJ_H));
print('1) treecover2000 >= 30% (ha) - grade MapBiomas:', somaHa(tc.gte(30), PROJ_MB));
print('1) Floresta MapBiomas 2022 (ha):', somaHa(mbFloresta(2022), PROJ_MB));
print('1) Floresta MapBiomas 2000 (ha):', somaHa(mbFloresta(2000), PROJ_MB));

// 2) Histograma de treecover2000 dentro da floresta do MapBiomas (faixas de 10%)
var faixa = tc.divide(10).floor().min(9).rename('faixa');
function histograma(mascara, rotulo) {
  var r = AREA_HA.updateMask(mascara).addBands(faixa).reduceRegion({
    reducer: ee.Reducer.sum().group({groupField: 1, groupName: 'faixa'}),
    geometry: PILOTO,
    crs: PROJ_MB,
    maxPixels: 1e11,
    tileScale: 8
  });
  print(rotulo, r.get('groups'));
}
histograma(mbFloresta(2022), '2) Histograma treecover2000 na Floresta MB 2022:');
histograma(mbFloresta(2000), '2) Histograma treecover2000 na Floresta MB 2000:');

// 3) Verificação de pixels nulos ou água no Hansen dentro da floresta do MapBiomas 2022
print('3) Floresta MB 2022 com datamask = 0 (ha):', somaHa(mbFloresta(2022).and(dm.eq(0)), PROJ_MB));
print('3) Floresta MB 2022 com treecover2000 mascarado (ha):', somaHa(mbFloresta(2022).and(tc.mask().not()), PROJ_MB));
print('3) Floresta MB 2022 com datamask = 2 (água, ha):', somaHa(mbFloresta(2022).and(dm.eq(2)), PROJ_MB));

// 4) Amostra aleatória de 50 pontos (Floresta MB 2022 com treecover2000 < 10%)
var alvo = mbFloresta(2022).and(tc.lt(10)).and(dm.eq(1));
var pilha = ee.Image.cat([
  tc.rename('treecover2000'),
  dm.rename('datamask'),
  mbNativo(2000).rename('mb2000'),
  mbNativo(2022).rename('mb2022')
]).updateMask(alvo);

var amostra = pilha.sample({
  region: PILOTO,
  scale: 30,
  numPixels: 300,
  seed: 1,
  dropNulls: true,
  geometries: true
}).limit(50).map(function(f) {
  var coords = f.geometry().coordinates();
  return f.set({lon: coords.get(0), lat: coords.get(1)});
});

Export.table.toDrive({
  collection: amostra,
  description: 'diagnostico_pontos_50',
  fileNamePrefix: 'diagnostico_pontos_50',
  fileFormat: 'CSV',
  selectors: ['lon', 'lat', 'treecover2000', 'datamask', 'mb2000', 'mb2022']
});
