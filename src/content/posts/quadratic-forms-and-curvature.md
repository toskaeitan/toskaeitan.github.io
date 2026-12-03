---
title: 二次型的梯度与正定性
published: 2026-12-03
publishedAt: 2026-12-03T17:03:30+08:00
description: 从一个非对称矩阵算起，推导二次型的梯度与海森矩阵，再用配方判断最小值是否唯一。
category: 数学
tags: [线性代数, 矩阵求导]
lang: zh_CN
draft: false
series: applied-linear-algebra
seriesOrder: 2
---

取一个实矩阵 A，用它和列向量 x 构造二次型。

$$
A=\begin{pmatrix}2&1\\3&4\end{pmatrix},
\qquad
x=\begin{pmatrix}x_1\\x_2\end{pmatrix},
\qquad
f(x)=x^{\mathsf T}Ax.
$$

A 的右上角是 1，左下角是 3。展开乘积，这两个数都乘在同一个交叉项上，系数相加得到 4。

$$
f(x)=2x_1^2+4x_1x_2+4x_2^2.
$$

分别对两个分量求偏导，按列排成梯度。如果直接套用对称矩阵的求导公式，两个分量的系数都对不上。

$$
\nabla f(x)=
\begin{pmatrix}4x_1+4x_2\\4x_1+8x_2\end{pmatrix},
\qquad
2Ax=
\begin{pmatrix}4x_1+2x_2\\6x_1+8x_2\end{pmatrix}.
$$

## 交叉项只保留对称部分

把 A 的两个非对角元素都换成它们的平均数 2，交叉项系数仍然是 4，函数也就完全相同。一般地，对任意实方阵 A，二次型是标量，转置不改变它的值。把原式和转置后的式子取平均，就得到

$$
x^{\mathsf T}Ax=x^{\mathsf T}A^{\mathsf T}x
=x^{\mathsf T}Sx,
\qquad
S=\frac{A+A^{\mathsf T}}{2}.
$$

S 称为 A 的对称部分。两个矩阵只要对称部分相同，就给出相同的二次型，也有相同的梯度。

## 用微分求梯度和海森矩阵

固定 A，让 x 发生微小变动。乘积两端的 x 都会变化，按乘积法则分别求微分。第一项是标量，可以转置，把两个微分都写在右侧。

$$
\begin{aligned}
\mathrm df
&=(\mathrm dx)^{\mathsf T}Ax+x^{\mathsf T}A\,\mathrm dx\\
&=x^{\mathsf T}(A^{\mathsf T}+A)\,\mathrm dx.
\end{aligned}
$$

按列梯度约定，微分等于梯度转置乘以向量的微分。读出梯度后，再对 x 求一次导数，就得到由二阶偏导数组成的海森矩阵。

$$
\nabla f(x)=(A+A^{\mathsf T})x=2Sx,
\qquad
\nabla^2 f(x)=A+A^{\mathsf T}=2S.
$$

若 A 对称，它的对称部分就是 A，梯度和海森矩阵可直接写成

$$
\nabla f(x)=2Ax,\qquad \nabla^2 f(x)=2A.
$$

## 曲率如何决定最小值

对称矩阵 S 半正定，指的是沿每个方向 h，下面的二次型都非负。如果对每个非零方向都严格为正，就称 S 正定。

$$
\begin{aligned}
S\succeq 0 &\iff h^{\mathsf T}Sh\geq 0\quad\text{对所有 }h,\\
S\succ 0 &\iff h^{\mathsf T}Sh>0\quad\text{对所有非零 }h.
\end{aligned}
$$

再看开头的例子。配方以后，两个平方项只有在原点才同时为零。

$$
f(x)=2(x_1+x_2)^2+2x_2^2.
$$

因此这个例子的对称部分正定，原点是唯一的全局最小点。如果删去最后一项，剩下的函数仍处处非负，但沿整条直线都能取得最小值零。

$$
x_1+x_2=0.
$$

同样的判别也适用于带一次项的二次函数。设 b、c 固定，取它的任意一个驻点。从驻点沿 h 移动时，一阶项恰好为零，函数值的变化可以精确写出。

$$
\begin{aligned}
q(x)&=x^{\mathsf T}Sx+b^{\mathsf T}x+c,
\qquad \nabla q(x_*)=2Sx_*+b=0,\\
q(x_*+h)-q(x_*)&=h^{\mathsf T}Sh.
\end{aligned}
$$

这个等式对任意大小的 h 都成立。所以 S 半正定时，只要驻点存在，它就是全局最小点。S 正定时，任意非零位移都会增大函数值，最小点唯一。

一般光滑函数的海森矩阵会随位置改变。驻点处的海森矩阵正定，只能据此判定严格局部最小。例如下面这个一元函数在原点导数为零、二阶导数为正，但走到 2 时，函数值已经低于原点。

$$
g(t)=t^2-t^4,
\qquad g'(0)=0,
\qquad g''(0)=2,
\qquad g(2)=-12<g(0).
$$

最小二乘的残差平方和恰好是二次函数。样本按列排列时，它的海森矩阵是格拉姆矩阵的两倍。沿任意方向计算二次型，结果就是一个平方范数的两倍。

$$
h^{\mathsf T}(2XX^{\mathsf T})h=2\lVert X^{\mathsf T}h\rVert_2^2.
$$

这个量总是非负。X 满行秩时，只有零向量才能使右侧为零，因此最小二乘的系数解唯一。
