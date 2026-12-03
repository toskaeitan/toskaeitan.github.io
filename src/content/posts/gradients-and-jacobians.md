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
seriesOrder: 2
---

标量函数对列向量使用列梯度，向量函数对向量使用雅可比矩阵。本文采用列梯度，避免混用不同资料中的行导数写法。

## 列梯度：一个输出、多个输入

设 x 是 p 维列向量，f 是可微的实值函数。梯度把各方向的偏导数排成列：

$$
\nabla_x f=
\begin{pmatrix}
\partial f/\partial x_1\\
\vdots\\
\partial f/\partial x_p
\end{pmatrix}\in\mathbb R^{p\times1}.
$$

若对 x 作微小改变，一阶变化为：

$$
df=(\nabla_x f)^{\mathrm{T}}dx.
$$

梯度刻画局部敏感度，不是随机变量的概率，也不是估计量的标准误。

## 雅可比：多个输出、多个输入

若 z 有 m 个分量，x 有 p 个分量，雅可比的行对应输出、列对应输入：

$$
J_{z,x}=\left[\frac{\partial z_i}{\partial x_j}\right]_{m\times p},
\qquad dz=J_{z,x}dx.
$$

例如：

$$
z=Ax+b\quad\Longrightarrow\quad J_{z,x}=A.
$$

标量可以看作一个分量的输出，但此时其雅可比是一行，等于本页列梯度的转置。看见两份公式互为转置，应先检查这一约定。

## 列梯度的链式法则

令 f 是 z 的标量函数，而 z 又依赖 x。将微分代入：

$$
df=(\nabla_z f)^{\mathrm{T}}dz
=(\nabla_z f)^{\mathrm{T}}J_{z,x}dx.
$$

与列梯度定义比较，得到：

$$
\boxed{\nabla_x f=J_{z,x}^{\mathrm{T}}\nabla_z f.}
$$

这条规则把[普通最小二乘法](/posts/ordinary-least-squares/)中“对残差的梯度”，转成“对回归参数的梯度”。

## 二阶敏感度与金融应用

可微梯度的雅可比是海森矩阵，记录二阶和交叉偏导。函数二阶连续可微时：

$$
H_f=\left[\frac{\partial^2f}{\partial x_i\partial x_j}\right],
\qquad
f(x+h)\approx f(x)+(\nabla f)^{\mathrm{T}}h+\frac12h^{\mathrm{T}}H_fh.
$$

Gamma、Vanna 等度量头寸对具体风险因子的二阶敏感度。计算组合 Greeks 时，需要把各合约的敏感度汇总到组合。把不同因子排成向量时，仍需核对单位、时间变量与持仓乘数。

[二次型与正定矩阵](/posts/quadratic-forms-and-curvature/)说明海森矩阵的正定性怎样支持最小值判断。残差平方和的求导过程见[矩阵求导规则与最小二乘](/posts/least-squares-normal-equations/)。
