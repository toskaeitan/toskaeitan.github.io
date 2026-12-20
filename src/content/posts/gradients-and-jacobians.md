---
title: 梯度与雅可比矩阵
published: 2026-12-03
publishedAt: 2026-12-03T17:03:30+08:00
description: 列梯度、雅可比矩阵、链式法则与二阶敏感度。
category: 数学
tags: [线性代数, 矩阵求导]
lang: zh_CN
draft: false
series: applied-linear-algebra
seriesOrder: 1
---

同一个标量函数对向量求导，一本书把结果写成一列，另一本却写成一行。差别在偏导数怎么排。沿用列梯度的约定，可以从微分直接看出链式法则里的转置是从哪里来的。

## 一个函数值的变化

设 f 给每个 p 维列向量 x 指派一个实数。沿各坐标分别改变 x，把对应的偏导数排成列，就得到梯度：

$$
\nabla_x f=
\begin{pmatrix}
\partial f/\partial x_1\\
\vdots\\
\partial f/\partial x_p
\end{pmatrix}\in\mathbb R^{p\times1}.
$$

把方向也写成列向量 dx，两列的内积给出函数值的一阶变化：

$$
df=(\nabla_x f)^{\mathrm{T}}dx.
$$

## 多个输出排成一张矩阵

如果 z 有 m 个输出，各输出各占一行，各输入各占一列。把这张雅可比矩阵乘上输入的改变量，就得到各个输出的微分：

$$
J_{z,x}=\left[\frac{\partial z_i}{\partial x_j}\right]_{m\times p},
\qquad dz=J_{z,x}dx.
$$

例如固定 A 和 b，平移 b 对变化量没有影响，雅可比直接等于 A：

$$
z=Ax+b\quad\Longrightarrow\quad J_{z,x}=A.
$$

若只剩一个输出，雅可比就只剩一行，正好是前面列梯度的转置。

## 链式法则里的转置

现在让 f 通过 z 间接依赖 x。在 f 的微分里，用雅可比乘 dx 替换 dz：

$$
df=(\nabla_z f)^{\mathrm{T}}dz
=(\nabla_z f)^{\mathrm{T}}J_{z,x}dx.
$$

要读出对 x 的列梯度，取 dx 左侧那一行的转置即可：

$$
\boxed{\nabla_x f=J_{z,x}^{\mathrm{T}}\nabla_z f.}
$$

[矩阵求导规则与最小二乘](/posts/least-squares-normal-equations/)里，z 就是每个样本的残差，f 是它们的平方和。这一步把对残差的导数换成了对回归系数的导数。

## 再求一次导

梯度本身也有多个分量。对梯度再取雅可比，就得到 Hessian。函数二阶连续可微时，它出现在局部展开的二次项中：

$$
H_f=\left[\frac{\partial^2f}{\partial x_i\partial x_j}\right],
\qquad
f(x+h)\approx f(x)+(\nabla f)^{\mathrm{T}}h+\frac12h^{\mathrm{T}}H_fh.
$$

在期权头寸上，Gamma 描述价格对标的价格的二阶敏感度，Vanna 描述标的价格与波动率的交叉敏感度。汇总多个合约时，要先对齐因子单位和持仓乘数。在[二次型与正定矩阵](/posts/quadratic-forms-and-curvature/)里，同一个二阶项用来判断函数沿不同方向的曲率。
