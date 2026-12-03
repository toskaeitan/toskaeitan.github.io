---
title: 几何级数与幂加权级数
published: 2026-12-03
publishedAt: 2026-12-03T17:04:00+08:00
description: 几何级数的有限和与无穷和、逐项求导得到的幂加权级数，以及公平硬币计算中常用的三个求和值。
category: 数学
tags: [级数, 概率论]
draft: false
lang: zh_CN
series: statistics
seriesOrder: 1
---

独立抛一枚公平硬币，第一次正面恰好出现在第 k 次的概率是二分之一的 k 次幂。算平均等待次数时，要给这项概率乘上 k；算二阶矩时，权重就变成 k 的平方。两种和都可以从同一条几何级数算出来。

## 有限和与无穷和

把首项为 a、公比为 r 的有限和乘以 r，整列向后错开一项。两式相减后，中间各项抵消，只留下首尾：

$$
\sum_{k=0}^{N}ar^k=\frac{a(1-r^{N+1})}{1-r},\qquad r\ne1
$$

这里从第 0 项数到第 N 项，共 N 加一项。若公比为 1，和就是首项乘项数。若公比的绝对值小于 1，末项随 N 增大趋于零，便得到无穷和：

$$
\sum_{k=0}^\infty ar^k=\frac a{1-r},\qquad |r|<1
$$

下面把首项系数 a 取为 1。从 k 等于 1 开始求和，要扣掉 k 等于 0 时的常数项：

$$
\sum_{k=0}^\infty r^k=\frac1{1-r},\qquad
\sum_{k=1}^\infty r^k=\frac r{1-r}
$$

## 给第 k 项乘上 k

在收敛区间内可以逐项求导。指数 k 移到了系数的位置，但幂次也随之减了一：

$$
\sum_{k=1}^\infty kr^{k-1}=\frac1{(1-r)^2}
$$

再乘回一个 r，就得到了原幂次所对应的加权和：

$$
\boxed{\sum_{k=1}^\infty kr^k=\frac r{(1-r)^2}}
$$

## 平方权重与连续求导

直接连续求两次导，第二次乘下来的是 k 减一：

$$
\sum_{k=2}^\infty k(k-1)r^{k-2}=\frac2{(1-r)^3}
$$

要得到 k 的平方，应该从刚才已经补回 r 的一次加权和继续。对右侧求导：

$$
\frac{\mathrm d}{\mathrm dr}\left(\frac r{(1-r)^2}\right)
=\frac1{(1-r)^2}+\frac{2r}{(1-r)^3}
=\frac{1+r}{(1-r)^3}
$$

左边每项又乘下来一个 k。再补回 r，就得到了平方权重：

$$
\boxed{\sum_{k=1}^\infty k^2r^k=\frac{r(1+r)}{(1-r)^3}}
$$

对公平硬币取 r 为二分之一，可以把三个常见的和值放在一起：

$$
\sum_{k=0}^\infty\frac1{2^k}=2,\qquad
\sum_{k=1}^\infty\frac{k}{2^k}=2,\qquad
\sum_{k=1}^\infty\frac{k^2}{2^k}=6
$$

第一项从第 0 项起算。后两项从第 1 项起算，分别给出首次正面出现的轮数的一阶矩 2 和二阶矩 6。平均等待两次也可以把每一轮仍要继续抛的概率加起来，这就是[尾和公式](/posts/tail-sum-integral/)的算法。

## 更高次的权重

把 m 次幂的加权和记为

$$
S_m(r)=\sum_{k=1}^\infty k^mr^k,\qquad |r|<1
$$

每多要一层权重，就求一次导并乘回 r：

$$
\boxed{S_{m+1}(r)=r\frac{\mathrm d}{\mathrm dr}S_m(r)}
$$

从无权重的几何级数出发，这个递推可以连写成

$$
\boxed{S_m(r)=\left(r\frac{\mathrm d}{\mathrm dr}\right)^m
\frac r{1-r}}
$$

例如重复三次可得

$$
\sum_{k=1}^\infty k^3r^k=\frac{r(1+4r+r^2)}{(1-r)^4}
$$
