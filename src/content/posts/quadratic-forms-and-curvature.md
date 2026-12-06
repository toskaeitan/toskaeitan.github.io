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
seriesOrder: 2
---

最小二乘里，把梯度设为零就能找到一组最优系数；要说这组系数是唯一的，还得看损失函数有没有平坦的方向。这个区别可以直接从二次型看出来。

## 二次型只取决于矩阵的对称部分

对实列向量 x 和固定方阵 A，下面的乘积是一个数：

$$
f(x)=x^{\mathrm{T}}Ax.
$$

标量取转置等于自身。把原式和它的转置取平均，就得到

$$
x^{\mathrm{T}}Ax=x^{\mathrm{T}}\left(\frac{A+A^{\mathrm{T}}}{2}\right)x.
$$

因此，按[列梯度](/posts/gradients-and-jacobians/)求导时，一般式里会同时出现 A 和它的转置：

$$
\nabla_x f=(A+A^{\mathrm{T}})x.
$$

若 A 本来就对称，两项相等，再求一次导便得到常数海森矩阵：

$$
\boxed{\nabla_x f=2Ax,\qquad H_f=2A.}
$$

## 平坦方向与唯一性

对实对称矩阵 A，如果任意 x 都满足下面的式子，就称 A 半正定：

$$
x^{\mathrm{T}}Ax\ge0,
$$

若对每个非零 x 都有严格不等式，A 就是正定的：

$$
x^{\mathrm{T}}Ax>0,
$$

差别在等号能在哪里取到。比如两个坐标的平方和只在原点等于零；如果只保留第一个坐标的平方，沿第二个坐标怎么移动，函数值都不变。

## 回到最小二乘

将每个样本排成 X 的一列。[残差平方和的海森矩阵](/posts/least-squares-normal-equations/)是格拉姆矩阵的两倍。把任意参数方向 v 放到格拉姆矩阵两侧，得到一个平方范数：

$$
v^{\mathrm{T}}XX^{\mathrm{T}}v
=\|X^{\mathrm{T}}v\|_2^2\ge0.
$$

X 满行秩时，只有零向量能让右侧为零，所以[普通最小二乘法](/posts/ordinary-least-squares/)有唯一解。若有一个非零方向也能让它为零，沿这个方向改动系数，所有样本的拟合值都一样。

同样的区别也出现在[协方差矩阵](/posts/covariance-and-portfolio-variance/)上。任意组合的方差都非负，但若两项资产收益完全相同，做多一份、做空另一份就给出了方差为零的非零权重方向。对一般光滑函数，驻点处的海森矩阵正定只能保证严格局部最小。要像这个二次型一样得到全局结论，还需要考察整个定义域上的曲率。
