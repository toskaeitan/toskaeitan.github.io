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

标准差描述单个随机量的波动；多个资产组成组合时，还要知道它们怎样共同变化。协方差矩阵记录各自方差与两两协方差，组合风险则写成[二次型](/posts/quadratic-forms-and-curvature/)。

## 定义与前提

设 R 是资产收益组成的列向量，各分量二阶矩有限。协方差矩阵为：

$$
\Sigma=\operatorname{E}\left[(R-\operatorname{E}R)(R-\operatorname{E}R)^{\mathrm{T}}\right].
$$

对角线是单个资产收益的方差，非对角线是两个资产收益的协方差。该矩阵对称、半正定，但不一定正定或可逆。

## 固定权重下的组合方差

若 w 是给定的非随机权重列向量，则组合收益与方差为：

$$
R_p=w^{\mathrm{T}}R,\qquad
\boxed{\operatorname{Var}(R_p)=w^{\mathrm{T}}\Sigma w.}
$$

两个资产时，展开为：

$$
\operatorname{Var}(R_p)
=w_1^2\sigma_1^2+w_2^2\sigma_2^2
+2w_1w_2\operatorname{Cov}(R_1,R_2).
$$

因此，组合方差一般不是各资产方差按权重直接相加，更不能忽略共同变化。权重若与同一期收益相关，不能直接把随机权重当成固定常数套用本式。

## 对权重求导

利用[矩阵求导规则与最小二乘](/posts/least-squares-normal-equations/)中的对称二次型规则：

$$
\boxed{\nabla_w\operatorname{Var}(R_p)=2\Sigma w.}
$$

这描述组合方差对权重的局部敏感度。若目标中另有收益项，或要求权重之和为 1，还需在目标函数和约束中分别处理，仅凭上述梯度无法确定最优组合。

## 组合 Greeks 与因子风险

组合 Greeks 汇总头寸对市场因子的敏感度。计算风险还需要这些因子的共同波动。若敏感度向量为 d，因子变动的协方差矩阵为 C，在局部线性近似下：

$$
\Delta V\approx d^{\mathrm{T}}\Delta z,
\qquad
\operatorname{Var}(\Delta V)\approx d^{\mathrm{T}}Cd.
$$

这是“敏感度加波动模型”得到的风险近似，不能把敏感度本身当成方差。因子变动较大或头寸非线性明显时，还需考虑凸性带来的二阶项。

## 标准差与标准误

组合收益的标准差是组合方差的平方根；它衡量收益的波动。[普通最小二乘法](/posts/ordinary-least-squares/)中的标准误衡量估计量的抽样波动。二者都涉及协方差运算，但对象与概率含义不同。
