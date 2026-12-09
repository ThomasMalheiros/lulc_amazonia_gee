/**
 * PILOTO v2 - Consistência Temática, Sensibilidade de Limiar e Decomposição (MapBiomas C10 x Hansen v1.12)
 * Projeto de Tese PPG-BIONORTE - Thomas V. S. M. Rocha
 * Recorte-piloto: Transição Amazônia-Cerrado, oeste do Maranhão (22.334 km²)
 */

var PILOTO = ee.Geometry.Rectangle([-46.6, -5.2, -45.2, -3.9]);
var ANOS = [2018, 2020, 2022];
var LIMIARES = [10, 25, 30, 50, 80];
var LIMIAR_BASE = 30;
var MB_VERSAO = 'v1';

// Remapeamento LCCS (11 classes harmonizadas) e nível binário (1 = Floresta, 2 = Não floresta, 0 = Excluído)
var MB_DE   = [3, 4, 5, 6, 9, 11, 12, 13, 15, 19, 20, 21, 23, 24, 25, 27, 29, 30, 31, 32, 33, 35, 36, 39, 40, 41, 46, 47, 48, 49, 50, 62, 75];
var MB_PARA = [1, 3, 4, 4, 7,  4,  3,  3,  5,  6,  6,  0,  9,  8,  9,  0,  9,  9, 10,  4, 10,  6,  6,  6,  6,  6,  6,  6,  6,  3,  3,  6,  8];
var MB_BIN  = [1, 2, 1, 1, 2,  2,  2,  2,  2,  2,  2,  0,  2,  2,  2,  0,  2,  2,  0,  2,  0,  2,  2,  2,  2,  2,  2,  2,  2,  2,  2,  2,  2];

var mbCol = ee.ImageCollection('projects/mapbiomas-public/assets/brazil/lulc/v1')
  .filter(ee.Filter.eq('collection_id', 10))
  .filter(ee.Filter.eq('version', MB_VERSAO))
  .filterBounds(PILOTO);

function mbNativo(ano) { return mbCol.filter(ee.Filter.eq('year', ano)).first().select('classification'); }
function mbHarm(ano)   { return mbNativo(ano).remap(MB_DE, MB_PARA, 0).rename('harm'); }
function mbBin(ano)    { return mbNativo(ano).remap(MB_DE, MB_BIN, 0).rename('bin'); }

var PROJ = mbNativo(ANOS[0]).projection();
var hansen = ee.Image('UMD/hansen/global_forest_change_2024_v1_12');

// Classes Hansen: 1 = Floresta (>= limiar em 2000 sem perda), 2 = Baixa cobertura (< limiar em 2000), 3 = Perda acumulada
function hansenTri(ano, limiar, comGanho) {
  var tc = hansen.select('treecover2000');
  var perda = hansen.select('lossyear').gt(0).and(hansen.select('lossyear').lte(ano - 2000));
  var base = tc.gte(limiar);
  if (comGanho) { base = base.or(hansen.select('gain').eq(1)); }
  var floresta = base.and(perda.not());
  var perdeu = base.and(perda);
  var excluir = hansen.select('datamask').neq(1);
  return ee.Image(2).where(floresta, 1).where(perdeu, 3).where(excluir, 0).rename('tri');
}

var AREA_HA = ee.Image.pixelArea().divide(10000);

function cruzar(a, b, ano, variante, nivel) {
  var codigo = a.multiply(100).add(b).rename('codigo');
  var r = AREA_HA.addBands(codigo.toInt()).reduceRegion({
    reducer: ee.Reducer.sum().group({groupField: 1, groupName: 'codigo'}),
    geometry: PILOTO,
    crs: PROJ,
    maxPixels: 1e11,
    tileScale: 8
  });
  var grupos = ee.List(ee.Algorithms.If(r.contains('groups'), r.get('groups'), []));
  return ee.FeatureCollection(grupos.map(function(g) {
    g = ee.Dictionary(g);
    var c = ee.Number(g.get('codigo'));
    return ee.Feature(null, {
      ano: ano,
      variante: variante,
      nivel: nivel,
      a: c.divide(100).floor(),
      b: c.mod(100),
      area_ha: g.get('sum')
    });
  }));
}

var resultados = [];
ANOS.forEach(function(ano) {
  var mbB = mbBin(ano);
  var mbH = mbHarm(ano);
  LIMIARES.forEach(function(t) {
    resultados.push(cruzar(mbB, hansenTri(ano, t, false), ano, 'T' + t, 'bin_tri'));
  });
  resultados.push(cruzar(mbB, hansenTri(ano, LIMIAR_BASE, true), ano, 'T30_ganho', 'bin_tri'));
  resultados.push(cruzar(mbH, hansenTri(ano, LIMIAR_BASE, false), ano, 'T30', 'harm_tri'));
});

Export.table.toDrive({
  collection: ee.FeatureCollection(resultados).flatten(),
  description: 'piloto_v2_resultados',
  fileNamePrefix: 'piloto_v2_resultados',
  fileFormat: 'CSV',
  selectors: ['ano', 'variante', 'nivel', 'a', 'b', 'area_ha']
});
