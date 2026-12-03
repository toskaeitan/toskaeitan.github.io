---
title: ES 与 NQ 的期权关键位
published: 2026-12-03
description: 从期权报价和成交计算 C1、P1 与 0 Gamma，将指数点位映射到 ATAS X 的期货图表。
category: 工程
tags: [期权, 市场数据]
draft: false
lang: zh_CN
---

我用 SPXW 给 ES 图表画期权关键位，用 NDXP 给 NQ 画。Python 引擎每分钟计算一次关键位，ATAS X 指标再用同期的期货价格做基差换算。常规盘可以直接用当日成交的期权链。到了隔夜，ES 仍有 SPXW 数据，NQ 盘前用的却是从前一交易日推算的点位。

| 时段 | 期权数据 |
| --- | --- |
| ES、NQ 常规盘 | 当日最近到期链的成交和报价 |
| ES 隔夜 | 隔夜实际收到的 SPXW 成交和报价 |
| NQ 盘前 | 前一交易日的未到期链，结合当夜 NQ 行情估算 |

## 用报价估计指数参考价

在分钟切点 t，引擎用各合约当时可用的买卖报价中间价。对同到期、同行权价的 Call 和 Put，按忽略贴现的平价关系生成候选价。选取两边权利金最接近的三个行权价，取候选价的中位数。这里的指数参考价 S 来自期权链。

$$
S_t = \operatorname{median}_{K \in \mathcal{K}_t}
      \bigl(K + C_t(K) - P_t(K)\bigr)
$$

引擎用二分法反解隐含波动率，并把反解结果带回定价式核对价格。同一行权价有一侧反解失败时，可以借用另一侧的有效隐波。两侧都失败时，该行权价缺少可用的 Gamma 输入。对合约 i，令 K 为行权价、σ 为隐波、τ 为剩余年数，φ 为标准正态密度。模型在候选指数价 x 处的 Gamma 如下。 [定价模型来源](https://doi.org/10.1016/0304-405X(76)90024-6)

$$
d_{1,i}(x) =
\frac{\log(x/K_i)}{\sigma_i\sqrt{\tau_i}}
+\frac{\sigma_i\sqrt{\tau_i}}{2},
\qquad
\Gamma_i(x) = \frac{\varphi(d_{1,i}(x))}{x\,\sigma_i\sqrt{\tau_i}}.
$$

## C1、P1 和 0 Gamma

把当时的指数参考价代入 Gamma，并以截至该分钟的累计成交张数 V 加权。同一行权价的 Call 记正、Put 记负，合并得到该行权价的分数。公式里的常数用于缩放敞口数值。

$$
G_t(K) = 10^{-6} S_t^2
\sum_{i:\,K_i=K} s_i V_{i,t}\Gamma_i(S_t),
\qquad
s_i =
\begin{cases}
+1 & \text{Call},\\
-1 & \text{Put}.
\end{cases}
$$

C1 是正分最高的行权价，P1 是负分最低的行权价。报价与模型输入相同的情况下，新增 Put 成交会拉低该行权价的分数。排名是否变化取决于它与其他行权价的分差。

计算 0 Gamma 时，引擎只纳入行权价筛选范围内、有有效隐波和累计成交量的合约。它固定各合约的隐波和截至该分钟的累计成交量，用不同的候选指数价重新计算 Gamma。为处理临近到期的反解，搜索用的隐波以至少一天的期限反解，重算 Gamma 时仍用实际剩余期限。

$$
H_t(x) = x^2\sum_i s_i V_{i,t}\Gamma_i(x),
\qquad H_t(x_0)=0.
$$

常规盘和 ES 隔夜都在指数参考价附近以 1 点为步长搜索变号区间，再做线性插值。有多个过零点时取离参考价最近的一个，搜索范围内没有变号就留空。假设在指数价 7,400 和 7,401 处，曲线值分别是 −3 和 +1，插值得到的 0 Gamma 是 7,400.75。

若期货基差是 +18.25，图上的位置就是 7,419.00。基差默认取最近五个分钟点内有效的「期货价格减指数参考价」样本的中位数。 [计算与排名](https://github.com/toskaeitan/ATAS-Option-KeyLevels/blob/main/engine/core.py) · [基差实现](https://github.com/toskaeitan/ATAS-Option-KeyLevels/blob/main/plugin/src/Core/BasisAndLabels.cs)

## NQ 盘前估算

引擎从前一交易日的报价和成交重建当前最近到期的期权链，已经到期的合约排除在外。NQ 盘前以 4 个指数点为搜索步长，每分钟按当时的剩余期限重算候选根。权重先用归一化的成交量，待未平仓量发布后，再加上单独归一化的未平仓量。

插件用 NQ 相对于源快照切点的价格变化来移动参考价，再选离参考价最近的候选根。把参考价和根都换到期货坐标后，记作 A 和 R。有有效候选根时，图上的估算价为

$$
\widehat{Z}_t = A_t + w(R_t-A_t).
$$

使用校准模型时，某分钟没有有效候选根，插件就用该分钟的参考价 A。权重从 0、0.25、0.5、0.75、1 中选。每个有记录的交易日，用开盘后 15 分钟内第一个有效的常规盘 0 Gamma 计算绝对误差。下一交易日只用过去最多 30 个有效样本选出累计误差最小的权重，样本少于 15 个时用 0.5。夜间 NQ 移动时，参考价 A 随之移动，也可能选中另一条根。 [盘前候选根](https://github.com/toskaeitan/ATAS-Option-KeyLevels/blob/main/engine/premarket.py) · [权重校准](https://github.com/toskaeitan/ATAS-Option-KeyLevels/blob/main/plugin/src/Core/NqGammaCalibration.cs)

## 断线和历史补数

常规盘，两条链共用 Theta Terminal 的一条行情连接。恢复时，历史接口按成交时间和合约补回逐笔成交及对应报价，分钟报价用于重建盘口状态。重算从已有的累计成交量接续，补回的成交会影响后续的累计量和关键位。收盘归档前按交易日检查应有的分钟点，半日市用提前收盘的时刻。若还有分钟数据缺失，引擎继续补取，同时保留已有的完整版本。 [ThetaData 成交与报价](https://thetadata.net/docs/operations/option_history_trade_quote.html) · [分钟报价](https://thetadata.net/docs/operations/option_history_quote.html)

ES 隔夜还检查每分钟的合约报价记录数。假设该分钟应收到六张合约的报价记录，重复传来的同一张只算一次。如果只有四张，就将该分段留待补取。报价记录齐全之后，仍须有可用的 Call/Put 配对才能得到指数参考价。 [隔夜校验](https://github.com/toskaeitan/ATAS-Option-KeyLevels/blob/main/engine/overnight.py)

[GitHub 源码](https://github.com/toskaeitan/ATAS-Option-KeyLevels) · [项目一览](/projects/)
