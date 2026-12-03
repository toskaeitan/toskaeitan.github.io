---
title: 尾和与尾积分
published: 2026-11-11
description: 用示性函数推导离散尾和与尾积分公式，以及一阶矩和 n 阶原点矩的特例。
category: 数学
tags: [概率论]
draft: false
lang: zh_CN
series: statistics
seriesOrder: 2
---

## 一、示性函数

事件 A 的示性函数只记录该事件是否发生：

$$
\mathbf{1}_A(\omega)=
\begin{cases}
1,&\omega\in A,\\
0,&\omega\notin A.
\end{cases}
$$

示性函数的期望等于事件的概率：

$$
E[\mathbf{1}_A]=1\cdot P(A)+0\cdot P(A^c)=P(A)
$$

特别地，固定阈值 x 后，X > x 是一个随机事件，因此：

$$
E[\mathbf{1}_{\{X>x\}}]=P(X>x)
$$

示性函数还可以把随机的求和或积分范围改成固定范围。对非负整数值 X：

$$
\sum_{k=0}^{X-1}a_k
=\sum_{k=0}^{\infty}a_k\mathbf{1}_{\{X>k\}}
$$

当 X = 3 时，只保留 k = 0、1、2 三项；当 X = 0 时，左边是空和，规定为 0。

积分中也一样：示性函数只保留 0 到 X 之间的部分，关闭后面的部分。单个端点是否保留，不影响普通积分的值。

## 二、离散情形

设 X 取非负整数值，g 在非负整数上单调不减，且 g(0) 有限，则：

$$
\boxed{E[g(X)]=g(0)+\sum_{k=0}^{\infty}[g(k+1)-g(k)]P(X>k)}
$$

### 证明

裂项：

$$
g(X)=g(0)+\sum_{k=0}^{X-1}[g(k+1)-g(k)]
$$

再用示性函数把随机上限改成固定的无穷：

$$
g(X)=g(0)+\sum_{k=0}^{\infty}[g(k+1)-g(k)]\mathbf{1}_{\{X>k\}}
$$

例如 X = 3 时，示性函数只保留 k = 0、1、2 三项，后面的项全部为 0；X = 0 时不保留任何一项。

两边取期望。g(0) 是常数，而每个函数增量非负，可用 Tonelli 定理交换期望与求和：

$$
E[g(X)]=g(0)+\sum_{k=0}^{\infty}E\!\left([g(k+1)-g(k)]\mathbf{1}_{\{X>k\}}\right)
$$

固定下标 k 后，函数增量是确定的数，可以提出期望：

$$
E\!\left([g(k+1)-g(k)]\mathbf{1}_{\{X>k\}}\right)
=[g(k+1)-g(k)]E[\mathbf{1}_{\{X>k\}}]
$$

示性函数的期望就是事件的概率：

$$
E[\mathbf{1}_{\{X>k\}}]
=1\cdot P(X>k)+0\cdot P(X\le k)=P(X>k)
$$

代回即得离散尾公式。单调条件下，等式允许两边为正无穷，不需要预先假定期望有限。

## 三、积分情形

设 X 非负，可以服从连续、离散或混合分布；g 在每个有限区间上绝对连续且单调不减，g(0) 有限，则：

$$
\boxed{E[g(X)]=g(0)+\int_0^{\infty}g'(x)P(X>x)\,\mathrm{d}x}
$$

### 证明

由微积分基本定理，逐个样本结果成立：

$$
g(X)-g(0)=\int_0^Xg'(x)\,\mathrm{d}x
$$

用示性函数把随机上限改成固定范围：

$$
g(X)-g(0)=\int_0^{\infty}g'(x)\mathbf{1}_{\{X>x\}}\,\mathrm{d}x
$$

例如 X = 3 时，只保留 0 到 3 之间的部分。

两边取期望：

$$
E[g(X)]=g(0)+E\!\left[\int_0^{\infty}g'(x)\mathbf{1}_{\{X>x\}}\,\mathrm{d}x\right]
$$

因为 g 单调不减，导数几乎处处非负，可用 Tonelli 定理交换期望与积分：

$$
E\!\left[\int_0^{\infty}g'(x)\mathbf{1}_{\{X>x\}}\,\mathrm{d}x\right]
=\int_0^{\infty}E[g'(x)\mathbf{1}_{\{X>x\}}]\,\mathrm{d}x
$$

固定积分变量 x 后，导数值是确定的数，随机性只在示性函数里：

$$
E[g'(x)\mathbf{1}_{\{X>x\}}]
=g'(x)E[\mathbf{1}_{\{X>x\}}]
=g'(x)P(X>x)
$$

代回即得积分尾公式。导数未定义的零测集不影响积分；单调条件下，等式同样允许两边为正无穷。

两种证明的共同步骤是：用示性函数固定范围，交换期望与求和或积分，将确定的权重提出期望，最后把示性函数的期望变成尾概率。

## 四、特例

### 一阶矩

取 g(x) = x。对非负整数值 X：

$$
E[X]=\sum_{k=0}^{\infty}P(X>k)
=\sum_{k=1}^{\infty}P(X\ge k)
$$

对任意非负 X：

$$
E[X]=\int_0^{\infty}P(X>x)\,\mathrm{d}x
$$

### n 阶原点矩

取 g(x) = x 的 n 次幂，其中 n 为正整数。对非负整数值 X：

$$
E[X^n]=\sum_{k=0}^{\infty}[(k+1)^n-k^n]P(X>k)
$$

对任意非负 X：

$$
E[X^n]=\int_0^{\infty}nx^{n-1}P(X>x)\,\mathrm{d}x
$$

当 n = 2 时，离散版本为：

$$
E[X^2]=\sum_{k=0}^{\infty}(2k+1)P(X>k)
$$

若二阶矩有限，则一阶矩也有限，可以整理得到：

$$
\sum_{k=0}^{\infty}kP(X>k)=\frac{E[X^2]-E[X]}{2}
$$

这些非负求和与积分公式允许取正无穷；涉及期望相减时，需要相应有限性条件，避免无穷减无穷。
