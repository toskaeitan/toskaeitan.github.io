---
title: 用米字图记三角函数的积化和差与和差化积
published: 2026-12-03
publishedAt: 2026-12-03T16:54:00+08:00
description: 米字图的四条线对应八条三角恒等式。沿线读出函数，再补上系数、和角与差角。
category: 数学
tags: [三角函数]
draft: false
lang: zh_CN
---

米字图的每条线都可以来回读。从乘积的一端出发，读出来的是积化和差公式。从另一端出发，同一条线就给出和差化积公式。

## 米字图怎么读

![米字图的四组对应关系：左下的 sc 对右上的 s+s，左侧的 cs 对右侧的 s−s，左上的 cc 对右下的 c+c，顶部的 ss 对底部的 c−c。竖轴的系数为负。](/images/posts/trig-mnemonic.svg)

> 同线互化，纵轴负号，化积乘二，化差减半。

图中 s 表示正弦，c 表示余弦。沿一条直线穿过中心，两端就是一组公式。从乘积读到和差，先写两角之和，再写两角之差，系数取二分之一。反向读，第一个因子取两角之和的一半，第二个取两角之差的一半，系数取二。

从竖轴底端的余弦之差往上读，顶端的 ss 表示两个正弦相乘。化积乘二，再添上竖轴的负号。以 3x 和 x 为例，和的一半是 2x，差的一半是 x。

$$
\cos(3x)-\cos x=-2\sin(2x)\sin x
$$

## 四条线，八条公式

每组第一式是积化和差，第二式是和差化积。差角始终用第一个角减第二个角。公式对任意实数角都成立，用于积分或求导时通常采用弧度制。

### 左下到右上 · 正弦乘余弦

$$
\sin a\cos b
=\frac{1}{2}\left[\sin(a+b)+\sin(a-b)\right]
$$

$$
\sin a+\sin b
=2\sin\left(\frac{a+b}{2}\right)\cos\left(\frac{a-b}{2}\right)
$$

### 横线 · 余弦乘正弦

$$
\cos a\sin b
=\frac{1}{2}\left[\sin(a+b)-\sin(a-b)\right]
$$

$$
\sin a-\sin b
=2\cos\left(\frac{a+b}{2}\right)\sin\left(\frac{a-b}{2}\right)
$$

### 左上到右下 · 余弦乘余弦

$$
\cos a\cos b
=\frac{1}{2}\left[\cos(a+b)+\cos(a-b)\right]
$$

$$
\cos a+\cos b
=2\cos\left(\frac{a+b}{2}\right)\cos\left(\frac{a-b}{2}\right)
$$

### 竖线 · 正弦乘正弦

$$
\sin a\sin b
=-\frac{1}{2}\left[\cos(a+b)-\cos(a-b)\right]
$$

$$
\cos a-\cos b
=-2\sin\left(\frac{a+b}{2}\right)\sin\left(\frac{a-b}{2}\right)
$$

竖轴第一式按“和角余弦减差角余弦”的顺序写，所以括号外有负号。若写成“差角余弦减和角余弦”，括号外的系数就变为正二分之一。

## 为什么反过来要取一半

已知两个角 a 和 b，要倒推出乘积中的两个角 u 和 v，可以取

$$
u=\frac{a+b}{2},\qquad v=\frac{a-b}{2}
$$

相加还原 a，相减还原 b。

$$
u+v=a,\qquad u-v=b
$$

例如，把 u 和 v 代入“正弦乘余弦”这一式，两边乘以 2，便得到

$$
2\sin u\cos v=\sin a+\sin b
$$

从右往左看，就是两个正弦相加的和差化积公式。其余三条线也用同一组半和、半差。
