---
title: 协方差矩阵与组合方差
published: 2026-12-03
publishedAt: 2026-12-03T17:03:30+08:00
description: 固定权重下的组合方差、权重梯度与一阶因子风险近似。
category: 数学
tags: [线性代数, 组合风险]
lang: zh_CN
draft: false
series: applied-linear-algebra
seriesOrder: 5
---

两项资产即使各自波动相同，放在一起也可能得到很不一样的组合。设两项资产的权重固定，把组合收益的方差展开：

$$
\operatorname{Var}(R_p)
=w_1^2\sigma_1^2+w_2^2\sigma_2^2
+2w_1w_2\operatorname{Cov}(R_1,R_2).
$$

前两项只用到各自的方差。第三项记录两项收益怎样一起变化。权重都为正时，负协方差压低组合方差，正协方差抬高组合方差。

## 从两项资产到一个矩阵

把各资产收益排成列向量 R，假设它们的二阶矩有限。协方差矩阵就是收益偏离均值的向量与其转置相乘，再取期望：

$$
\Sigma=\operatorname{E}\left[(R-\operatorname{E}R)(R-\operatorname{E}R)^{\mathrm{T}}\right].
$$

把固定权重排成列向量 w，矩阵的对角元给出各资产方差，非对角元给出成对的协方差。上面的两资产算式便能写成一个[二次型](/posts/quadratic-forms-and-curvature/)：

$$
R_p=w^{\mathrm{T}}R,\qquad
\boxed{\operatorname{Var}(R_p)=w^{\mathrm{T}}\Sigma w.}
$$

任何一组固定权重的方差都非负，所以协方差矩阵半正定。如果权重本身随同一期收益变化，就得把权重也当作随机量处理。

## 权重变动时的边际风险

协方差矩阵对称。沿用[二次型的求导规则](/posts/least-squares-normal-equations/)，组合方差对各项权重的偏导数组成一列：

$$
\boxed{\nabla_w\operatorname{Var}(R_p)=2\Sigma w.}
$$

它的第 i 项是资产 i 收益与整个组合收益的协方差的两倍。若总权重必须保持为 1，加仓一种资产还得从别处减仓，实际的方差变化要同时计入这些权重的变动。

## 把权重换成因子敏感度

同一个式子还可用来估算头寸风险。把组合对各市场因子的敏感度排成 d，把因子变动的协方差排成 C。用一阶近似表示头寸价值的变化，有

$$
\Delta V\approx d^{\mathrm{T}}\Delta z,
\qquad
\operatorname{Var}(\Delta V)\approx d^{\mathrm{T}}Cd.
$$

这里 d 来自头寸，C 来自因子的共同波动。前面的固定权重收益是线性组合，这里的头寸变化只在局部近似线性。因子变动较大时，期权的二阶敏感度也可能明显影响结果。

组合方差开方后，是收益的标准差。[回归系数的标准误](/posts/ordinary-least-squares/)同样来自一个协方差矩阵，衡量的则是估计系数在重复抽样中的波动。
