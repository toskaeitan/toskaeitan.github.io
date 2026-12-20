---
title: 矩阵求导规则与最小二乘
published: 2026-12-03
publishedAt: 2026-12-03T17:03:30+08:00
description: 标量函数的列梯度、雅可比矩阵与五条矩阵求导规则，以及样本按列时最小二乘估计量的两种推导。
category: 数学
tags: [线性代数, 矩阵求导, 最优化, 计量经济学]
lang: zh_CN
draft: false
series: applied-linear-algebra
seriesOrder: 3
---

对最小二乘的残差平方和求导，有两种算法。保留残差的写法，链式法则只用一次；把平方和展开，则能看清回归式里的每个矩阵为什么出现在那个位置。

这里把每个样本放在数据矩阵 X 的一列。n 个样本、k 个系数，拟合值就要用 X 的转置乘系数列向量。给定 X 和观测值 Y，要最小化的是

$$
Q(\beta)=\|Y-X^{\mathrm{T}}\beta\|_2^2.
$$

## 沿残差求导

先把记号写短些。A 表示设计矩阵，x 是待估参数，b 是观测值。残差 r 和平方和 Q 分别为

$$
r=b-Ax,
\qquad Q=r^{\mathrm{T}}r.
$$

某个残差分量增加一点时，平方和的变化率就是该分量的两倍。把所有偏导排成一列，得到

$$
\nabla_r Q=2r.
$$

从残差回到参数还要再走一步。参数增加 dx，残差便减少 A 乘 dx，所以残差对参数的雅可比矩阵是负的 A。按[列梯度的链式法则](/posts/gradients-and-jacobians/)，左乘这个雅可比矩阵的转置：

$$
\nabla_x Q=(-A)^{\mathrm{T}}(2r)
=-2A^{\mathrm{T}}(b-Ax).
$$

换回回归记号，A 对应 X 的转置，b 对应 Y。于是梯度左边出现的是 X：

$$
\boxed{\nabla_\beta Q=-2X(Y-X^{\mathrm{T}}\beta).}
$$

如果把损失定义为残差平方和的一半，这里的因子 2 也会约去，极小点仍在同一处。

## 展开后的三项

另一种算法先把平方范数写成残差向量与自身的内积。两个交叉项都是标量，转置后相等，可以合并：

$$
Q(\beta)
=Y^{\mathrm{T}}Y-2\beta^{\mathrm{T}}XY
+\beta^{\mathrm{T}}XX^{\mathrm{T}}\beta.
$$

第一项只含数据，梯度为零。第二项是系数的线性函数。对于固定向量 a，线性型的梯度就是它的系数：

$$
\boxed{\nabla_x(a^{\mathrm{T}}x)=a.}
$$

第三项要用二次型的求导规则。一般的实方阵 A 给出

$$
\boxed{\nabla_x(x^{\mathrm{T}}Ax)=(A+A^{\mathrm{T}})x.}
$$

这个转置来自乘积法则。二次型里同一个 x 出现两次，取微分时，两处各贡献一项：

$$
f=x^{\mathrm{T}}Ax,
\qquad
df=(dx)^{\mathrm{T}}Ax+x^{\mathrm{T}}A\,dx.
$$

把第一项转置，再把两项的 dx 都放到右边，就能读出列梯度：

$$
df=x^{\mathrm{T}}(A^{\mathrm{T}}+A)dx
=\big[(A+A^{\mathrm{T}})x\big]^{\mathrm{T}}dx.
$$

在残差平方和里，夹在系数向量中间的矩阵恰好对称，两项梯度相等。合上前面的常数项和线性项，得到

$$
\nabla_\beta Q=0-2XY+2XX^{\mathrm{T}}\beta.
$$

提取左侧公因子 X，便回到了沿残差求出的梯度。同一条对称二次型规则也适用于[组合方差对权重的求导](/posts/covariance-and-portfolio-variance/)。

## 正规方程与唯一解

令梯度为零，把含系数的项移到左边：

$$
XX^{\mathrm{T}}\widehat\beta=XY.
$$

只要 X 满行秩，左边的 Gram matrix 就可逆，系数有唯一解。

$$
\boxed{\widehat\beta=(XX^{\mathrm{T}})^{-1}XY.}
$$

还能从曲率看出这个解为什么是最小值。对刚才的梯度再求一次导，得到残差平方和的 Hessian。

$$
\nabla_\beta^2Q=2XX^{\mathrm{T}}.
$$

它总是半正定；满行秩时正定，目标函数沿每个非零参数方向都向上弯曲。秩不足时正规方程仍然成立，但可能有多组系数给出相同的拟合值。[二次型与正定矩阵](/posts/quadratic-forms-and-curvature/)里有对应的范数证明。

## 参数排成矩阵时

如果同时拟合多列响应，可以把每一列的参数并排放进矩阵 M。用 B 存放各列观测值，A 仍是共同的设计矩阵。此时所有残差元素的平方和就是 Frobenius 范数的平方。每列按前面的公式求导，再把各列拼回去：

$$
\boxed{\nabla_M\|AM-B\|_F^2=2A^{\mathrm{T}}(AM-B).}
$$

只拟合一列时，这条式子就回到了向量情形。至于拟合后的残差有哪些性质、怎样从残差估计系数的标准误，可接着读[普通最小二乘法](/posts/ordinary-least-squares/)。
