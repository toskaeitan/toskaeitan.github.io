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

## 几何级数

把等比数列各项相加，得到几何级数。公比的绝对值小于 1 时，无穷和为

$$
\sum_{k=0}^\infty ar^k=\frac a{1-r},\qquad |r|<1
$$

从第 0 项到第 N 项的有限和为

$$
\sum_{k=0}^{N}ar^k=\frac{a(1-r^{N+1})}{1-r},\qquad r\ne1
$$

先证明有限和，再让 N 趋于无穷，可严谨地得到无穷和。取 a 为 1，分别从第 0 项和第 1 项开始求和，可得

$$
\sum_{k=0}^\infty r^k=\frac1{1-r},\qquad
\sum_{k=1}^\infty r^k=\frac r{1-r}
$$

## 第一次求导

在收敛区间内可逐项求导。

$$
\sum_{k=1}^\infty kr^{k-1}=\frac1{(1-r)^2}
$$

两边再乘 r。

$$
\boxed{\sum_{k=1}^\infty kr^k=\frac r{(1-r)^2}}
$$

## 第二次求导的两种路线

直接对第一次求导的结果再求导，得到下降阶乘。

$$
\sum_{k=2}^\infty k(k-1)r^{k-2}=\frac2{(1-r)^3}
$$

若要平方系数，则先乘 r 再求导。

$$
\frac{\mathrm d}{\mathrm dr}\left(\frac r{(1-r)^2}\right)
=\frac1{(1-r)^2}+\frac{2r}{(1-r)^3}
=\frac{1+r}{(1-r)^3}
$$

两边再乘 r，就得到平方系数的加权和。

$$
\boxed{\sum_{k=1}^\infty k^2r^k=\frac{r(1+r)}{(1-r)^3}}
$$

先求导，再乘 r，重复这两个步骤即可得到平方系数。若连续求导两次，得到的是下降阶乘。

## 高阶通式

记 m 次幂的加权和为

$$
S_m(r)=\sum_{k=1}^\infty k^mr^k,\qquad |r|<1
$$

由逐项求导可得递推式及其通式。

$$
\boxed{S_{m+1}(r)=r\frac{\mathrm d}{\mathrm dr}S_m(r)}
$$

$$
\boxed{S_m(r)=\left(r\frac{\mathrm d}{\mathrm dr}\right)^m
\frac r{1-r}}
$$

括号的幂表示重复求导并乘 r 的次数。取 m 为 3，得到

$$
\sum_{k=1}^\infty k^3r^k=\frac{r(1+4r+r^2)}{(1-r)^4}
$$

## 公平硬币用到的值

$$
\sum_{k=0}^\infty\frac1{2^k}=2,\qquad
\sum_{k=1}^\infty\frac{k}{2^k}=2,\qquad
\sum_{k=1}^\infty\frac{k^2}{2^k}=6
$$

抛硬币的等待次数服从几何分布，也可以用[离散尾和公式](/posts/tail-sum-integral/)计算它的期望。

## 金融应用

这些加权和可用于计算等待次数的矩。金融中的相关问题包括离散观察下的泊松到达与做市订单的成交概率。
