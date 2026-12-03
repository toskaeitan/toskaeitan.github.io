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

普通最小二乘法选择一组系数，使样本实际值与拟合值的残差平方和最小。它是[矩阵求导规则与最小二乘](/posts/least-squares-normal-equations/)的主要应用，不必每次先展开所有样本的求和。

## 排列约定与目标函数

每个样本占 X 的一列，X 有 p 行、n 列。p 是待估参数总数；若模型含常数项，就把常数行 1 计入 p。

$$
Y=X^{\mathrm{T}}\beta+\mu,
\qquad
Q(\beta)=\|Y-X^{\mathrm{T}}\beta\|_2^2.
$$

## 求导、正规方程与唯一解

由[梯度与雅可比矩阵](/posts/gradients-and-jacobians/)中的链式法则，或对称二次型规则：

$$
\nabla_\beta Q=-2X(Y-X^{\mathrm{T}}\beta).
$$

令梯度为零，得到正规方程：

$$
XX^{\mathrm{T}}\widehat\beta=XY.
$$

若 X 满行秩，则：

$$
\boxed{\widehat\beta=(XX^{\mathrm{T}})^{-1}XY.}
$$

唯一性由[二次型与正定矩阵](/posts/quadratic-forms-and-curvature/)解释：满行秩时，目标函数的海森矩阵正定。如果改为每行一个样本，必须把模型和所有公式一起转置；软件接口的排列方式不改变估计结果。

## 残差与统计条件

$$
e=Y-X^{\mathrm{T}}\widehat\beta,\qquad Xe=0.
$$

这是最小化的一阶条件，不需要误差正态分布。只有常数向量属于解释变量张成的空间时，才保证残差和为零；无常数项时不保证成立。

若模型正确、误差具有零条件均值，估计量无偏。若还满足同方差和不同观测误差不相关，则：

$$
\operatorname{Var}(\widehat\beta\mid X)=\sigma^2(XX^{\mathrm{T}})^{-1}.
$$

在上述条件下，高斯—马尔可夫定理保证最小二乘估计量在线性无偏估计量中方差最小。回归相关性本身不足以建立因果关系。

## 标准误与标准差的区别

当 n 大于 p 时，用残差均方估计误差方差：

$$
s^2=\frac{e^{\mathrm{T}}e}{n-p},\qquad
\widehat V=s^2(XX^{\mathrm{T}})^{-1},\qquad
\operatorname{se}(\widehat\beta_j)=\sqrt{\widehat V_{jj}}.
$$

标准差是一般随机量的离散尺度；标准误专指估计量抽样波动的标准差估计。系数标准误与预测均值标准误对应不同的估计对象，公式也不同。

[协方差矩阵与组合方差](/posts/covariance-and-portfolio-variance/)展示另一种同样的线性组合方差运算，但它计算的是资产收益风险，不是回归系数的抽样误差。
