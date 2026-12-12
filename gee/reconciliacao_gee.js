/**
 * RECONCILIAÇÃO CONTÁBIL - Tabulação cruzada unificada em 4 dimensões
 * Projeto de tese PPG-BIONORTE/UFMA - Thomas V. S. M. Rocha
 *
 * Código posicional de 4 dígitos (MB2000 | MB_ano | tc>=30 | perda):
 *   dígito 1 (milhares): floresta MapBiomas em 2000 (1 = floresta, 2 = não floresta, 0 = excluído)
 *   dígito 2 (centenas): floresta MapBiomas no ano de análise (idem)
 *   dígito 3 (dezenas):  Hansen treecover2000 >= LIMIAR (1 = sim, 0 = não)
 *   dígito 4 (unidades): perda acumulada do Hansen até o ano de análise (1 = sim, 0 = não)
 */
var PILOTO = ee.Geometry.Rectangle([-46.6, -5.2, -45.2, -3.9]);
var ANOS = [2018, 2022];
var LIMIAR = 30;
var MB_VERSAO = 'v1';

var mbCol = ee.ImageCollection('projects/mapbiomas-public/assets/brazil/lulc/v1')
  .filter(ee.Filter.eq('collection_id', 10))
  .filter(ee.Filter.eq('version', MB_VERSAO));

function mbNativo(ano) {
  return mbCol.filter(ee.Filter.eq('year', ano)).first().select('classification');
}

function mbBin(ano) {
  return mbNativo(ano).remap(
    [3, 5, 6, 4, 9, 11, 12, 13, 15, 19, 20, 21, 23, 24, 25, 27, 29, 30, 31, 32, 33, 35, 36, 39, 40, 41, 46, 47, 48, 49, 50, 62, 75],
    [1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 0, 2, 2, 2, 0, 2, 2, 0, 2, 0, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
    0
  );
}

var PROJ_MB = mbNativo(2022).projection();
var hansen = ee.Image('UMD/hansen/global_forest_change_2024_v1_12');
var PROJ_H = hansen.select('treecover2000').projection();
var tc = hansen.select('treecover2000');
var AREA_HA = ee.Image.pixelArea().divide(10000);

function cruzar(ano, proj) {
  var perda = hansen.select('lossyear').gt(0).and(hansen.select('lossyear').lte(ano - 2000));
  var codigo = mbBin(2000).multiply(1000)
    .add(mbBin(ano).multiply(100))
    .add(tc.gte(LIMIAR).multiply(10))
    .add(perda)
    .rename('codigo')
    .toInt();

  return AREA_HA.addBands(codigo).reduceRegion({
    reducer: ee.Reducer.sum().group({groupField: 1, groupName: 'codigo'}),
    geometry: PILOTO,
    crs: proj,
    maxPixels: 1e11,
    tileScale: 8
  });
}

ANOS.forEach(function (ano) {
  [['grade_MapBiomas', PROJ_MB], ['grade_Hansen', PROJ_H]].forEach(function (g) {
    var r = cruzar(ano, g[1]);
    print('Cruzamento ' + ano + ' em ' + g[0] + ' (MB2000 | MB' + ano + ' | tc>=' + LIMIAR + ' | perda):', r.get('groups'));
    var fc = ee.FeatureCollection(ee.List(r.get('groups')).map(function (d) {
      d = ee.Dictionary(d);
      return ee.Feature(null, {
        ano: ano,
        grade: g[0],
        codigo: d.get('codigo'),
        area_ha: d.get('sum')
      });
    }));
    Export.table.toDrive({
      collection: fc,
      description: 'reconciliacao_' + ano + '_' + g[0],
      fileNamePrefix: 'reconciliacao_' + ano + '_' + g[0],
      fileFormat: 'CSV',
      selectors: ['ano', 'grade', 'codigo', 'area_ha']
    });
  });
});

print('Área do recorte (ha):', AREA_HA.rename('ha').reduceRegion({
  reducer: ee.Reducer.sum(),
  geometry: PILOTO,
  crs: PROJ_MB,
  maxPixels: 1e11,
  tileScale: 8
}).get('ha'));
