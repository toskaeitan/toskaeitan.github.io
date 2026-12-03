---
title: 几何级数与幂加权级数
published: 2026-12-03
publishedAt: 2026-12-03T17:04:00+08:00
description: 从有限几何和推导一次、二次和三次幂加权和，再用公平硬币的首次正面等待次数验算。
category: 数学
tags: [级数, 概率论]
draft: false
lang: zh_CN
series: statistics
seriesOrder: 1
---

一枚公平硬币要抛多少次才会第一次出现正面？恰好在第 k 次出现正面，需要前面全是反面，再抛出一次正面。各次抛掷独立，这个事件的概率便是二分之一的 k 次方。要算平均次数，得把每个次数乘上相应的概率，再加起来。

$$
\frac{1}{2}+\frac{2}{2^2}+\frac{3}{2^3}+\frac{4}{2^4}+\cdots
$$

先把分子都换成 1，就成了几何级数。要把次数乘回每一项，对公比求一次导数就够了，关键在于求导后再乘一次公比。

## 从有限和取极限

设首项为 a，公比为 r，下标从 0 数到 N，一共有 N 加 1 项。把这串数的和乘以 r，所有项便向后错开一位。两式相减，中间项逐项抵消。

$$
\begin{aligned}
S_N&=a+ar+\cdots+ar^N,\\
rS_N&=ar+ar^2+\cdots+ar^{N+1},\\
(1-r)S_N&=a-ar^{N+1}.
\end{aligned}
$$

因此有限和为

$$
S_N=
\begin{cases}
\displaystyle\frac{a(1-r^{N+1})}{1-r},&r\ne1,\\[6pt]
(N+1)a,&r=1.
\end{cases}
$$

公比的绝对值小于 1 时，末项随 N 增大而趋于零。取首项为 1，从第 0 项开始的无穷和，以及去掉第 0 项后的无穷和，分别是

$$
\sum_{k=0}^{\infty}r^k=\frac{1}{1-r},
\qquad
\sum_{k=1}^{\infty}r^k=\frac{r}{1-r},
\qquad |r|<1.
$$

## 给每一项乘上它的下标

在收敛区间内部，幂级数可以逐项求导。每项的指数 k 落到系数的位置，幂次同时降了一级。再乘 r，就把原来的幂次补回来了。

$$
\begin{aligned}
\frac{\mathrm d}{\mathrm dr}\sum_{k=0}^{\infty}r^k
&=\sum_{k=1}^{\infty}kr^{k-1}
=\frac{1}{(1-r)^2},\\[3pt]
\sum_{k=1}^{\infty}kr^k
&=\frac{r}{(1-r)^2}.
\end{aligned}
$$

这两步可以合写成一个算子 D。它作用一次，每项的系数就多一个 k，而 r 的幂次保持不变。

$$
D=r\frac{\mathrm d}{\mathrm dr},\qquad D(r^k)=kr^k.
$$

## 连续求两次导，系数会差在哪里

直接连续求两次导，第二次落下来的指数比第一次少 1。

$$
\sum_{k=2}^{\infty}k(k-1)r^{k-2}=\frac{2}{(1-r)^3}.
$$

如果想要的是 k 的平方，就在第一次求导后先补回 r，再做一遍同样的操作。对一次加权和应用 D，得到

$$
\begin{aligned}
\sum_{k=1}^{\infty}k^2r^k
&=r\frac{\mathrm d}{\mathrm dr}\left(\frac{r}{(1-r)^2}\right)\\
&=r\left(\frac{1}{(1-r)^2}+\frac{2r}{(1-r)^3}\right)\\
&=\frac{r(1+r)}{(1-r)^3}.
\end{aligned}
$$

这个办法可以继续用。对任意非负整数 m，从第 1 项开始定义幂加权和，在同一收敛区间内有

$$
S_m(r)=\sum_{k=1}^{\infty}k^m r^k,\qquad
S_0(r)=\frac{r}{1-r}.
$$

$$
S_{m+1}(r)=D S_m(r),\qquad
S_m(r)=D^m\!\left(\frac{r}{1-r}\right).
$$

算子上的指数表示重复操作的次数。比如对二次加权和再做一次“求导、乘 r”，就得到三次加权和。

$$
\sum_{k=1}^{\infty}k^3r^k
=\frac{r(1+4r+r^2)}{(1-r)^4}.
$$

## 回到第一次正面的等待时间

用 T 表示抛到第一次正面为止的总次数，出现正面的那一次也算在内。把公比取为二分之一，几何级数给出总概率，一次、二次幂加权和分别给出一阶矩和二阶原点矩。

$$
\sum_{k=1}^{\infty}\Pr(T=k)
=\sum_{k=1}^{\infty}\frac{1}{2^k}=1.
$$

$$
\operatorname E[T]=\sum_{k=1}^{\infty}\frac{k}{2^k}=2,
\qquad
\operatorname E[T^2]=\sum_{k=1}^{\infty}\frac{k^2}{2^k}=6.
$$

所以平均要抛两次，等待次数的方差是

$$
\operatorname{Var}(T)=6-2^2=2.
$$

这里的概率从第 1 次算起。换一种算法，先问“前 k 次都没有抛出正面”的概率，再把这些尾概率从第 0 项加起，也会得到相同的期望。[《尾和与尾积分》](/posts/tail-sum-integral/)
