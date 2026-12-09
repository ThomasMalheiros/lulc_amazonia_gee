# lulc_amazonia_gee
# Avaliação Comparativa de Produtos LULC e Emissões de GEE na Amazônia Brasileira

Repositório oficial de códigos geoespaciais (Google Earth Engine / JavaScript) e análises estatísticas (Python) da tese de doutorado desenvolvida no **Programa de Pós-Graduação em Biodiversidade e Biotecnologia – Rede BIONORTE (UFMA)**.

- **Discente:** Thomas Victor de Sousa Malheiros Rocha
- **Orientador:** Prof. Dr. Celso Henrique Leite Silva Júnior (UFMA)
- **Coorientador:** Prof. Dr. Sergio Souza Costa (UFMA)
- **Grupo de Pesquisa:** LambdaGEO – Laboratório de Computação e Geotecnologias (UFMA)

## Estrutura do Repositório

- `gee/piloto_gee_v2.js`: Tabulação cruzada pixel a pixel (30 m), análise de sensibilidade a limiares de cobertura arbórea (`T10` a `T80` + ganho) e decomposição da floresta do MapBiomas (Coleção 10) frente ao Hansen/GFW (v1.12) no recorte-piloto da transição Amazônia–Cerrado (oeste do Maranhão, 22.334 km²).
- `gee/diagnostico_hansen.js`: Diagnóstico de reprojeção entre grades nativas, verificação de máscaras (`datamask`) e extração de amostra aleatória de 50 pontos para checagem histórica (2000 vs. 2022).
- `gee/etapa2_multi_regiao.js`: Fluxo expandido para as três regiões amostrais do bioma Amazônia (Transição MA, Arco do Desmatamento e Amazônia Central), com suporte à integração de *assets* do TerraClass Amazônia e PRODES/INPE e amostragem estratificada para validação visual (Olofsson et al., 2014).
- `python/metricas_pontius.py`: Cálculo das métricas de concordância global, discordância de quantidade e discordância de alocação (Pontius & Millones, 2011) a partir das tabelas exportadas do Google Earth Engine.
