---
title: 二次型与正定矩阵
published: 2026-12-03
publishedAt: 2026-12-03T17:03:30+08:00
description: 二次型的对称部分、正定性与最小二乘解的唯一性。
category: 数学
tags: [线性代数, 矩阵求导]
lang: zh_CN
draft: false
series: applied-linear-algebra
seriesOrder: 3
---

[矩阵求导规则与最小二乘](/posts/least-squares-normal-equations/)中的平方损失，以及[协方差矩阵与组合方差](/posts/covariance-and-portfolio-variance/)中的风险函数，都是二次型。二次型给出函数形状；正定性帮助判断最小值是否唯一。

## 二次型与对称部分

对实列向量 x、固定方阵 A，二次型是标量：

$$
f(x)=x^{\mathrm{T}}Ax.
$$

它只取决于 A 的对称部分：

$$
x^{\mathrm{T}}Ax=x^{\mathrm{T}}\left(\frac{A+A^{\mathrm{T}}}{2}\right)x.
$$

因此，按[梯度与雅可比矩阵](/posts/gradients-and-jacobians/)的列梯度约定：

$$
\nabla_x f=(A+A^{\mathrm{T}})x.
$$

只有 A 对称时，才简化为：

$$
\boxed{\nabla_x f=2Ax,\qquad H_f=2A.}
$$

## 半正定与正定

以下讨论实对称矩阵 A。若所有向量都满足：

$$
x^{\mathrm{T}}Ax\ge0,
$$

则 A 半正定。若进一步对每个非零向量都满足：

$$
x^{\mathrm{T}}Ax>0,
$$

则 A 正定。仅检验一个向量，或只检查矩阵元素是否非负，都不足以判断正定性。

对应二次函数，半正定海森矩阵保证凸性；正定海森矩阵保证严格凸性。对一般光滑函数，驻点处的正定海森矩阵给出严格局部最小值；不能不加条件地把局部结论扩展为全局结论。

## 最小二乘中的格拉姆矩阵

按每列一个样本的排列，X 有 p 行、n 列。对任意向量 v：

$$
v^{\mathrm{T}}XX^{\mathrm{T}}v
=\|X^{\mathrm{T}}v\|_2^2\ge0.
$$

因此，该格拉姆矩阵总是半正定。若 X 满行秩，非零 v 不可能满足转置后的 X 乘 v 为零，所以上式严格大于零。

[普通最小二乘法](/posts/ordinary-least-squares/)的海森矩阵为两倍该矩阵；满行秩时，目标函数严格凸，最小二乘系数唯一。

## 协方差与多因子曲率

- [协方差矩阵与组合方差](/posts/covariance-and-portfolio-variance/)中的协方差矩阵半正定，因为任何组合的方差都不能为负；但存在冗余资产等情形时，它可以是奇异矩阵，不能默认可逆。
- 头寸对指定风险因子的凸性描述该方向的局部曲率。某一个因子的二阶导为正，不足以证明多因子海森矩阵正定，也不等于组合无风险。
