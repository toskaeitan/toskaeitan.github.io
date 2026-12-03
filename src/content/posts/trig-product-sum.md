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

八条公式在米字图上只占四条线。沿一条线从乘积读向和差，系数是二分之一；反过来读，系数是二。竖线还多一个负号。

![三角函数米字图，四条线分别连接乘积与对应的和或差。](/images/posts/trig-mnemonic.svg)

> 同线互化，纵轴负号，化积乘二，化差减半。

图里的 s 代表正弦，c 代表余弦。先沿竖线读一次：余弦之差化成两个正弦相乘，前面放负二；从正弦的乘积读回去，前面放负二分之一。这里始终把差角写作第一个角减第二个角。

## 从乘积读到和差

正弦乘余弦、余弦乘正弦，得到的都是两个正弦。把乘积里正弦和余弦的位置对调，右侧差角那一项就变号：

$$
\sin(\alpha)\cos(\beta)
=\frac{1}{2}\left[\sin(\alpha+\beta)+\sin(\alpha-\beta)\right]
$$

$$
\cos(\alpha)\sin(\beta)
=\frac{1}{2}\left[\sin(\alpha+\beta)-\sin(\alpha-\beta)\right]
$$

两个余弦相乘，得到余弦之和。两个正弦相乘，走的是口诀里带负号的竖线：

$$
\cos(\alpha)\cos(\beta)
=\frac{1}{2}\left[\cos(\alpha+\beta)+\cos(\alpha-\beta)\right]
$$

$$
\sin(\alpha)\sin(\beta)
=-\frac{1}{2}\left[\cos(\alpha+\beta)-\cos(\alpha-\beta)\right]
$$

最后一式如果交换括号里两项的顺序，写成「差角的余弦减和角的余弦」，外面的负号就可以去掉。

## 反过来读，角要折半

把两个新角分别取为原来两角的半和、半差：

$$
u=\frac{\alpha+\beta}{2},\qquad v=\frac{\alpha-\beta}{2}
$$

它们相加、相减，恰好还原原来的两个角：

$$
u+v=\alpha,\qquad u-v=\beta
$$

在第一条积化和差公式里换入这两个新角，两边乘二，便得到了正弦之和的公式。正弦之和与正弦之差并排写，能看出两个因子的次序：

$$
\sin(\alpha)+\sin(\beta)
=2\sin\left(\frac{\alpha+\beta}{2}\right)\cos\left(\frac{\alpha-\beta}{2}\right)
$$

$$
\sin(\alpha)-\sin(\beta)
=2\cos\left(\frac{\alpha+\beta}{2}\right)\sin\left(\frac{\alpha-\beta}{2}\right)
$$

余弦的两条式子也按同样的方法得到，余弦之差仍在竖线上：

$$
\cos(\alpha)+\cos(\beta)
=2\cos\left(\frac{\alpha+\beta}{2}\right)\cos\left(\frac{\alpha-\beta}{2}\right)
$$

$$
\cos(\alpha)-\cos(\beta)
=-2\sin\left(\frac{\alpha+\beta}{2}\right)\sin\left(\frac{\alpha-\beta}{2}\right)
$$

临时记不清最后一式的正负，可以取第一个角为180 度、第二个角为零。左边等于负二，右边两个正弦都等于一，前面的负号便定下来了。
