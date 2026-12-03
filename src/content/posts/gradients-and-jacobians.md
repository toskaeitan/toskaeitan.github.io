---
title: 梯度与雅可比矩阵：链式法则里的转置从哪来
published: 2026-12-03
publishedAt: 2026-12-03T17:03:30+08:00
description: 用两个参数预测三个观测值，从残差的一阶变化推导列梯度的链式法则。
category: 数学
tags: [线性代数, 矩阵求导]
lang: zh_CN
draft: false
series: applied-linear-algebra
seriesOrder: 1
---

三个观测值分别是 2、1、1。模型用第一个参数预测第一项，用第二个参数预测第二项，用两个参数之和预测第三项。如果只调高第二个参数，后两项预测都会升高。它们对总误差各有多大影响？

## 雅可比矩阵的一列记录什么

把两个参数排成列向量 x，观测值排成列向量 b。预测值由矩阵 A 乘以 x 得到，观测值减去预测值就是残差 r。

$$
A=
\begin{pmatrix}
1&0\\
0&1\\
1&1
\end{pmatrix},
\qquad
b=\begin{pmatrix}2\\1\\1\end{pmatrix},
\qquad
r=b-Ax.
$$

现在只动第二个参数。第一项残差不变，第二个参数每增加一个单位，第二、三项残差就各减少一个单位。这三个变化率合起来，正是雅可比矩阵的第二列。

$$
J_{r,x}
=\left[\frac{\partial r_i}{\partial x_j}\right]
=-A
=\begin{pmatrix}
-1&0\\
0&-1\\
-1&-1
\end{pmatrix}.
$$

**每一行对应一个输出，每一列对应一个输入。** 给定两个参数的微分，左乘这个三行两列的矩阵，就得到三项残差各自的微分。

$$
\mathrm{d}r=J_{r,x}\,\mathrm{d}x.
$$

## 从三个残差到一个损失

用残差平方和的一半衡量总误差。系数二分之一让平方项求导时的系数恰好抵消。

$$
h(r)=\frac12\sum_{i=1}^{3} r_i^2,
\qquad
\nabla_r h
=\begin{pmatrix}
\frac{\partial h}{\partial r_1}\\
\frac{\partial h}{\partial r_2}\\
\frac{\partial h}{\partial r_3}
\end{pmatrix}
=r.
$$

这里把三个偏导数排成**列梯度**。要算损失的一阶变化，需将每个偏导数乘以对应残差的微分，再相加。写成内积时，梯度要转成一行。

$$
\mathrm{d}h=\sum_{i=1}^{3}r_i\,\mathrm{d}r_i
=(\nabla_r h)^{\mathsf T}\,\mathrm{d}r.
$$

## 转置出现在取列梯度的那一步

把损失看作参数 x 的函数，记为 f。将残差的微分代入，便能从参数的变化直接算出损失的一阶变化。

$$
f(x)=h(r(x)),
\qquad
\mathrm{d}f=(\nabla_r h)^{\mathsf T}J_{r,x}\,\mathrm{d}x.
$$

乘在参数微分左边的是一行，其中两项分别是 f 对两个参数的偏导数。这一行就是标量函数 f 对 x 的雅可比矩阵，等于列梯度的转置。把这一行转回一列，乘积中的两个因子交换顺序，就得到链式法则。

$$
(\nabla_x f)^{\mathsf T}=(\nabla_r h)^{\mathsf T}J_{r,x},
\qquad
\nabla_x f=J_{r,x}^{\mathsf T}\nabla_r h.
$$

取两个参数为 1 和 2，此时预测值为 1、2、3，残差为 1、−1、−2。损失对两个参数的梯度为

$$
\nabla_x f
=\begin{pmatrix}-1&0&-1\\0&-1&-1\end{pmatrix}
\begin{pmatrix}1\\-1\\-2\end{pmatrix}
=\begin{pmatrix}1\\3\end{pmatrix}.
$$

第二个分量 3 可以直接从残差读出来。调高第二个参数会让后两项预测偏得更高，这两项对损失变化率的贡献分别是 1 和 2。只把第二个参数增加 0.01，按梯度估计，损失增加 0.03。代回平方和可得实际增量 0.0301，多出的 0.0001 是两项残差增量的平方和的一半。

## 用线性函数验算

取固定列向量 a 和固定矩阵 B，维度使下式的乘积有定义。沿任意方向微调 x 时，标量函数的微分为

$$
f(x)=a^{\mathsf T}Bx,\qquad
\mathrm{d}f=a^{\mathsf T}B\,\mathrm{d}x.
$$

可以先试着读出梯度。把微分前的行向量转成列，就得到

$$
\nabla_x f=B^{\mathsf T}a.
$$

若 B 是单位矩阵，这条规则便退化为熟悉的线性函数求导：梯度的每个分量就是对应变量的系数。
