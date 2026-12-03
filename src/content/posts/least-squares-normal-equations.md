---
title: 普通最小二乘：正规方程、残差与标准误
published: 2026-12-03
publishedAt: 2026-12-03T17:03:30+08:00
description: 从一条过原点的回归线推导正规方程，比较样本按行和按列的写法，再看哪些统计条件决定系数的标准误。
category: 数学
tags: [线性代数, 回归]
draft: false
lang: zh_CN
series: applied-linear-algebra
seriesOrder: 3
---

用一条过原点的直线拟合两个观测点 (1, 1) 和 (2, 3)。如果斜率取 1，第一个点正好落在线上，第二个点的实际值比拟合值大 1。普通最小二乘法允许两个点都有残差，选择让残差平方和最小的斜率。

$$
Q(\beta)=(1-\beta)^2+(3-2\beta)^2
$$

令导数为零，得到斜率和两个残差。

$$
Q'(\beta)=10\beta-14,\qquad
\widehat\beta=\frac75
$$

$$
e_1=-\frac25,\qquad e_2=\frac15
$$

两个残差相加不为零，但分别乘以各自的解释变量后再相加，恰好抵消。这个等式就是只有一个解释变量时的正规方程。

$$
1\cdot e_1+2\cdot e_2=0
$$

## 多个系数怎样一起求

沿用上例，把每个样本排成 X 的一列。若有 n 个样本、p 个待估系数，X 就有 p 行、n 列。若要估计截距，在 X 中加一行全为 1 的数，并把截距计入 p。用 Y 表示观测值组成的列向量，给定系数时，残差向量与平方和为

$$
r(\beta)=Y-X^{\mathsf T}\beta,\qquad Q(\beta)=r(\beta)^{\mathsf T}r(\beta).
$$

求导时 X 和 Y 固定。平方和对残差的梯度是两倍残差，残差对系数的雅可比矩阵是设计矩阵转置的相反数。用列梯度的链式法则，

$$
\nabla_\beta Q=-2Xr(\beta)=-2X(Y-X^{\mathsf T}\beta).
$$

也可以把平方和展开。中间两项互为转置，又都是标量，合并后只剩一个线性项。

$$
Q(\beta)=Y^{\mathsf T}Y-2\beta^{\mathsf T}XY
+\beta^{\mathsf T}XX^{\mathsf T}\beta.
$$

最后一项是对称二次型，因此两种求导方法给出的正规方程相同。

$$
XX^{\mathsf T}\widehat\beta=XY
$$

若 X 满行秩，目标函数的海森矩阵正定，平方和有唯一的最小点。

$$
\nabla_\beta^2 Q=2XX^{\mathsf T},\qquad
\widehat\beta=(XX^{\mathsf T})^{-1}XY.
$$

如果两个解释变量完全相同，改变其中一个系数、再从另一个系数里减去相同的量，拟合值仍然一样。此时仍能求得最小残差平方和，但无法从数据中分别确定这两个系数。

### 换成每行一个样本

很多教材把设计矩阵写成 n 行、p 列。记这个矩阵为 D，用它代入刚才的正规方程即可。两种排列算出同一组系数。

$$
D=X^{\mathsf T},\qquad
D^{\mathsf T}D\widehat\beta=D^{\mathsf T}Y.
$$

## 残差与谁正交

把最小二乘解代回模型，得到样本残差 e。正规方程也可以写成

$$
e=Y-X^{\mathsf T}\widehat\beta,\qquad Xe=0.
$$

X 的每一行都是一个解释变量在全部样本上的取值。矩阵乘积为零，表示残差向量与每一行都正交。若模型含截距，其中一行为全 1，正交便意味着残差和为零。更一般地，只要这些行的线性组合可以得到全 1 向量，也有同样的结论。开头的过原点回归没有这样的行组合，所以两个残差相加仍有余量。

### 如果每个样本有多个响应值

沿用样本按行的 D，把几组响应并排放进矩阵 B，每列响应各有一列待估系数，合起来记为 M。所有残差的平方和正好是残差矩阵的弗罗贝尼乌斯范数的平方。逐列套用向量求导公式，再把各列排回去，就得到与 M 形状相同的梯度。

$$
F(M)=\lVert DM-B\rVert_F^2,\qquad
\nabla_M F=2D^{\mathsf T}(DM-B).
$$

## 从最小二乘解到系数标准误

求出使平方和最小的系数，只用到了观测数据。要谈无偏性和标准误，还要给误差规定统计条件。设线性模型正确、X 满行秩，误差在给定 X 时的条件均值为零，则最小二乘估计量条件无偏。

$$
Y=X^{\mathsf T}\beta+\varepsilon,\qquad
\operatorname E(\varepsilon\mid X)=0
$$

若给定 X 时误差同方差，且不同观测的误差不相关，系数的条件协方差为

$$
\operatorname{Var}(\varepsilon\mid X)=\sigma^2 I_n,\qquad
\operatorname{Var}(\widehat\beta\mid X)=\sigma^2(XX^{\mathsf T})^{-1}.
$$

这些条件下，高斯–马尔可夫定理保证最小二乘估计量在线性无偏估计量中方差最小。推导这个结论无需假设误差服从正态分布。回归系数能否解释为因果效应，还取决于研究设计。

若样本量 n 大于参数个数 p，用残差均方估计误差方差。把它代入协方差公式，对第 j 个对角元素开平方，就得到第 j 个系数的标准误。

$$
s^2=\frac{e^{\mathsf T}e}{n-p},\qquad
\widehat V=s^2(XX^{\mathsf T})^{-1}
$$

$$
\operatorname{se}(\widehat\beta_j)=\sqrt{\widehat V_{jj}}
$$

开头的例子有两个样本、一个系数。若上述误差条件成立，斜率的常规标准误可以直接用那两个残差算出来。

$$
s^2=\frac{(-2/5)^2+(1/5)^2}{2-1}=\frac15,\qquad
\operatorname{se}(\widehat\beta)=\sqrt{\frac{1/5}{1^2+2^2}}=\frac15.
$$

这里的标准误衡量斜率估计的抽样波动。若关心某个位置上的拟合均值，估计对象换成了系数的线性组合，需要按该组合重新计算方差。
