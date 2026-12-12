# -*- coding: utf-8 -*-
"""
Métricas de Consistência Espacial de Pontius & Millones (2011)
Calcula Concordância Global, Discordância de Quantidade e Discordância de Alocação
a partir de matrizes de contingência em área (ha).
"""
import numpy as np
import pandas as pd


def pontius_millones(matriz_area: np.ndarray) -> dict:
    """
    Recebe uma matriz quadrada C x C (linhas = Mapa A, colunas = Mapa B) em hectares.
    Retorna proporções (%) de concordância e discordâncias de quantidade e alocação.
    """
    total = np.sum(matriz_area)
    if total <= 0:
        raise ValueError("A matriz de contingência possui soma zero.")
    p = matriz_area / total
    concordancia = np.trace(p)
    discordancia_total = 1.0 - concordancia

    margem_linha = np.sum(p, axis=1)
    margem_coluna = np.sum(p, axis=0)
    discordancia_quantidade = 0.5 * np.sum(np.abs(margem_linha - margem_coluna))
    discordancia_alocacao = discordancia_total - discordancia_quantidade

    return {
        "concordancia_pct": round(concordancia * 100, 2),
        "discordancia_total_pct": round(discordancia_total * 100, 2),
        "discordancia_quantidade_pct": round(discordancia_quantidade * 100, 2),
        "discordancia_alocacao_pct": round(discordancia_alocacao * 100, 2),
    }


if __name__ == "__main__":
    # Exemplo: Recorte-piloto 2022 (MapBiomas x Hansen, T30)
    # [[Floresta-Floresta, Floresta-NãoFloresta], [NãoFloresta-Floresta, NãoFloresta-NãoFloresta]]
    m_2022 = np.array([
        [55490.0, 1009021.0],
        [15512.0, 1130070.0]
    ])
    print("Resultados Piloto 2022:", pontius_millones(m_2022))
