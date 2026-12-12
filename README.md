# Avaliação Comparativa de Produtos de Uso e Cobertura da Terra (LULC) na Amazônia Brasileira

Repositório de scripts em **Google Earth Engine (JavaScript)** e **Python** para análise de consistência temática, reconciliação contábil e modelagem de incertezas nas estimativas de emissões de GEE (PPG-BIONORTE / UFMA).

## Estrutura do Repositório

```text
lulc_amazonia_gee/
├── README.md
├── gee/
│   ├── piloto_gee_v2.js          # Comparação binária MapBiomas x Hansen e sensibilidade (T10–T80 + ganho)
│   ├── diagnostico_hansen.js     # Auditoria de grades, máscara (datamask) e amostra de 50 pontos
│   ├── reconciliacao_gee.js      # Tabulação cruzada unificada em 4 dimensões (2018 e 2022)
│   └── etapa2_multi_regiao.js    # Integração MapBiomas, TerraClass, PRODES e Hansen nas 3 regiões
└── python/
    └── metricas_pontius.py       # Cálculo de Concordância Global e Discordância de Quantidade e Alocação
```

## Autor
* **Discente:** Thomas Victor de Sousa Malheiros Rocha (PPG-BIONORTE / UFMA)
* **Orientador:** Prof. Dr. Celso Henrique Leite Silva Júnior
* **Coorientador:** Prof. Dr. Sergio Souza Costa
