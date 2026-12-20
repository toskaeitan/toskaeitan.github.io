---
title: 普通最小二乘法
published: 2026-12-03
publishedAt: 2026-12-03T17:16:50+08:00
description: 样本按列排列时的正规方程、残差条件与系数标准误。
category: 数学
tags: [线性代数, 回归]
lang: zh_CN
draft: false
series: applied-linear-algebra
seriesOrder: 4
---

回归算出系数之后，还会留下每个样本的残差。残差之和是否为零，可以直接从正规方程看出来。要给系数算出标准误，则要进一步说明观测误差之间的关系。

## 拟合后的残差

每个样本占 X 的一列，n 是样本数，p 是参数数。若含截距，X 中全为 1 的那一行也计入 p。最小二乘选择使残差平方和最小的系数：

$$
Y=X^{\mathrm{T}}\beta+\mu,
\qquad
Q(\beta)=\|Y-X^{\mathrm{T}}\beta\|_2^2.
$$

由[矩阵求导规则与最小二乘](/posts/least-squares-normal-equations/)中的推导，把梯度设为零就得到正规方程：

$$
XX^{\mathrm{T}}\widehat\beta=XY.
$$

若 X 满行秩，系数有唯一解，[Gram matrix 的正定性](/posts/quadratic-forms-and-curvature/)解释了唯一性从何而来。

$$
\boxed{\widehat\beta=(XX^{\mathrm{T}})^{-1}XY.}
$$

把正规方程移项，左侧就能认出拟合后的残差 e：

$$
e=Y-X^{\mathrm{T}}\widehat\beta,\qquad Xe=0.
$$

也就是说，每一行解释变量都和残差向量正交。如果模型含截距，与全为 1 的那一行正交，就意味着所有残差相加为零。更一般地，只要常数向量在这些行张成的空间里，结论就成立。到这一步，计算完全依赖观测数据，无须假设误差服从正态分布。

## 从残差到系数标准误

要讨论换一批样本后系数会波动多少，就得引入误差模型。在正确设定的线性模型中，给定 X，误差的条件均值为零时，系数估计无偏。若各观测误差的条件方差相同、彼此不相关，则

$$
\operatorname{Var}(\widehat\beta\mid X)=\sigma^2(XX^{\mathrm{T}})^{-1}.
$$

在这些条件下，高斯—马尔可夫定理还保证，最小二乘估计在线性无偏估计中方差最小。

式中剩下的未知量是误差方差。样本数大于参数数时，用残差平方和除以剩余自由度来估计它。把这个估计代回系数的协方差矩阵，取第 j 个对角元的平方根，就是第 j 个系数的标准误：

$$
s^2=\frac{e^{\mathrm{T}}e}{n-p},\qquad
\widehat V=s^2(XX^{\mathrm{T}})^{-1},\qquad
\operatorname{se}(\widehat\beta_j)=\sqrt{\widehat V_{jj}}.
$$

这也解释了为什么两个系数即便来自同一组残差，标准误也可能相差很大。它们共用残差均方，但逆矩阵的对角元取决于各解释变量在样本中的变化及相互关系。
