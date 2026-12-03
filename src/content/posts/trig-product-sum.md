---
title: 三角函数积化和差与和差化积
published: 2026-12-03
publishedAt: 2026-12-03T16:54:00+08:00
description: 四条积化和差公式、四条和差化积公式，以及米字图口诀和半和、半差的推导。
category: 数学
tags: [三角函数]
draft: false
lang: zh_CN
---

积化和差把两个三角函数的乘积改写为和或差，和差化积则反向改写为乘积。公式对任意实数角成立，用于积分、求导时通常采用弧度制。

## 积化和差

### 正弦乘余弦

$$
\sin(\alpha)\cos(\beta)
=\frac{1}{2}\left[\sin(\alpha+\beta)+\sin(\alpha-\beta)\right]
$$

### 余弦乘正弦

$$
\cos(\alpha)\sin(\beta)
=\frac{1}{2}\left[\sin(\alpha+\beta)-\sin(\alpha-\beta)\right]
$$

### 余弦乘余弦

$$
\cos(\alpha)\cos(\beta)
=\frac{1}{2}\left[\cos(\alpha+\beta)+\cos(\alpha-\beta)\right]
$$

### 正弦乘正弦

$$
\sin(\alpha)\sin(\beta)
=-\frac{1}{2}\left[\cos(\alpha+\beta)-\cos(\alpha-\beta)\right]
$$

最后一条也可以写成“差角余弦减和角余弦”，此时前面的系数为正二分之一。

## 和差化积

### 正弦之和

$$
\sin(\alpha)+\sin(\beta)
=2\sin\left(\frac{\alpha+\beta}{2}\right)\cos\left(\frac{\alpha-\beta}{2}\right)
$$

### 正弦之差

$$
\sin(\alpha)-\sin(\beta)
=2\cos\left(\frac{\alpha+\beta}{2}\right)\sin\left(\frac{\alpha-\beta}{2}\right)
$$

### 余弦之和

$$
\cos(\alpha)+\cos(\beta)
=2\cos\left(\frac{\alpha+\beta}{2}\right)\cos\left(\frac{\alpha-\beta}{2}\right)
$$

### 余弦之差

$$
\cos(\alpha)-\cos(\beta)
=-2\sin\left(\frac{\alpha+\beta}{2}\right)\sin\left(\frac{\alpha-\beta}{2}\right)
$$

## 米字图记忆法

![三角函数米字图，四条线分别连接乘积与对应的和或差。](/images/posts/trig-mnemonic.svg)

> 同线互化，纵轴负号，化积乘二，化差减半。

图中 s 表示正弦，c 表示余弦，省略了角度。沿竖轴从两个余弦之差读到两个正弦的乘积，系数为负二。反向读，系数为负二分之一。

## 半和与半差的推导

令和差化积右侧的两个角分别为 u 和 v。

$$
u=\frac{\alpha+\beta}{2},\qquad v=\frac{\alpha-\beta}{2}
$$

两角相加、相减，分别还原原来的两个角。

$$
u+v=\alpha,\qquad u-v=\beta
$$

把积化和差第一条的角换成 u 和 v，再将两边乘以 2，就得到正弦之和的和差化积公式。其余三条也按相同方式得到，因此八条公式可以按四组互相推回。

## 易错点

1. **差角顺序固定。**上文始终采用第一个角减第二个角。反过来写时，正弦会变号，余弦不变。
2. **负号取决于排列。**正弦乘正弦若改写成“差角余弦减和角余弦”，整体负号就消失。口诀的“纵轴负号”对应上文固定顺序。
3. **乘积中的角有先后。**和差化积右侧第一个函数取和的一半，第二个函数取差的一半。因此，正弦之差对应“余弦乘正弦”。

## 相关内容

- 基础公式速查涵盖有限求和、幂和与代数公式。
- 遇到三角函数乘积的积分，可以先积化和差，再逐项积分。
