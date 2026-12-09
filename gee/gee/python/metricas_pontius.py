"""
Cálculo de concordância global, discordância de quantidade e discordância de alocação
(Pontius & Millones, 2011) a partir das matrizes de contingência exportadas do GEE.

Referência:
PONTIUS, R. G.; MILLONES, M. Death to kappa: birth of quantity disagreement and
allocation disagreement for accuracy assessment. International Journal of Remote
Sensing, v. 32, n. 15, p. 4407-4429, 2011.
"""

import numpy as np
import pandas as pd


def calcular_pontius_millones(matriz_area: np.ndarray) -> dict:
    """
    Recebe uma matriz de contingência quadrada (n x n) em unidades de área (ha)
    ou proporção e retorna concordância, discordância de quantidade e alocação (%).
    """
    total = np.sum(matriz_area)
    if total <= 0:
        raise ValueError("A soma da matriz de contingência deve ser maior que zero.")

    p = matriz_area / total
    concordancia = np.trace(p)
    discordancia_total = 1.0 - concordancia

    # Discordância de quantidade por classe j: |p_+j - p_j+|
    soma_colunas = np.sum(p, axis=0)
    soma_linhas = np.sum(p, axis=1)
    q_j = np.abs(soma_colunas - soma_linhas)
    discordancia_quantidade = 0.5 * np.sum(q_j)

    # Discordância de alocação por classe j: 2 * min(p_+j - p_jj, p_j+ - p_jj)
    diag = np.diag(p)
    a_j = 2.0 * np.minimum(soma_colunas - diag, soma_linhas - diag)
    discordancia_alocacao = 0.5 * np.sum(a_j)

    return {
        "area_total_ha": float(total),
        "concordancia_pct": round(float(concordancia * 100), 2),
        "discordancia_total_pct": round(float(discordancia_total * 100), 2),
        "discordancia_quantidade_pct": round(float(discordancia_quantidade * 100), 2),
        "discordancia_alocacao_pct": round(float(discordancia_alocacao * 100), 2),
    }


def processar_csv_gee(caminho_csv: str) -> pd.DataFrame:
    """
    Processa o CSV exportado do script `piloto_gee_v2.js` no nível binário
    (1 = Floresta, 2 = Não floresta; exclui classe 0).
    """
    df = pd.read_csv(caminho_csv)
    df = df[(df["nivel"] == "bin_tri") & (df["a"].isin([1, 2])) & (df["b"].isin([1, 2, 3]))].copy()

    # Mapeia Hansen tri-classe para binário (1 = Floresta; 2 e 3 = Não floresta)
    df["b_bin"] = df["b"].replace({3: 2})

    registros = []
    for (ano, variante), grupo in df.groupby(["ano", "variante"]):
        piv = (
            grupo.pivot_table(index="a", columns="b_bin", values="area_ha", aggfunc="sum", fill_value=0.0)
            .reindex(index=[1, 2], columns=[1, 2], fill_value=0.0)
        )
        metricas = calcular_pontius_millones(piv.to_numpy())
        registros.append({
            "ano": ano,
            "variante": variante,
            "floresta_mb_ha": round(float(piv.loc[1].sum()), 1),
            "floresta_hansen_ha": round(float(piv[1].sum()), 1),
            **metricas,
        })

    return pd.DataFrame(registros)


if __name__ == "__main__":
    # Exemplo de execução com o arquivo exportado do GEE
    tabela_resultados = processar_csv_gee("piloto_v2_resultados.csv")
    print(tabela_resultados.to_string(index=False))
