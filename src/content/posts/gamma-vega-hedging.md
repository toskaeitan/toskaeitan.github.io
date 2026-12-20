---
title: 同时对冲 Gamma 和 Vega 时到期日的作用
published: 2026-12-20
description: 选同一到期日的三个执行价，Castagna 和 Mercurio 可以匹配三项敏感度。换成 Gamma 和 Vega，两个方程却可能只有一个独立条件。用一笔对冲算清期限的作用。
category: 金融
tags: [期权定价, BSM, 波动率]
lang: zh_CN
draft: false
---

手里有一个期权组合，Gamma 为 −3。隐含波动率整体上升一个百分点，按一阶近似，组合亏 30 元。

现在买入三个月后到期的期权，直到组合的 Vega 回到零。再看 Gamma，已经从 −3 变成了 +3。如果少买一半，Gamma 正好为零，波动率上升一个百分点却还要亏 15 元。

这笔对冲只用了一个执行价。再加一个执行价，看起来有两个未知数，正好解两个方程。把系数写出来，才能看出第二个方程能不能提供新的条件。

## 单独对冲 Vega

沿用[上一篇](/posts/bsm-vega-mean-reversion/)的记号，V 表示价格对波动率的偏导。波动率从 20% 变到 21%，增量是 0.01。开头那笔组合的 Vega 因而是

$$
V_P=\frac{-30}{0.01}=-3000.
$$

设一份对冲期权的 Vega 为正，买入 x 份，要求

$$
V_P+xV_1=0.
$$

解得

$$
x=-\frac{V_P}{V_1}.
$$

**只对冲 Vega，一种 Vega 非零的期权就够了。** 它和原持仓可以同一天到期。这里暂时允许买卖任意份数，每份对应一股。

## 同一期限里，每增加一单位 Gamma 会带来多少 Vega

先按[无股利股票的 BSM 方程](/posts/bsm-european-options/)计算。所有期权都是同一股票上的欧式期权，采用同一个常数波动率。记剩余期限为 τ，按年计。

看涨期权的 Delta 为

$$
\Delta=N(d_1),\qquad
d_1=\frac{\ln(S/K)+(r+\tfrac12\sigma^2)\tau}
{\sigma\sqrt{\tau}}.
$$

对股价求导，得到 Gamma。这里的 φ 是标准正态密度函数。

$$
\begin{aligned}
\Gamma
&=\phi(d_1)\frac{\partial d_1}{\partial S}
=\frac{\phi(d_1)}{S\sigma\sqrt{\tau}},\\
V&=S\phi(d_1)\sqrt{\tau}.
\end{aligned}
$$

两式相除，含有执行价的那一项恰好约掉了。

$$
\boxed{\frac{V}{\Gamma}=S^2\sigma\tau}
$$

看跌期权的 Delta 比看涨期权少 1，对股价再求导，这个常数就消失了。由看涨看跌平价关系，同执行价、同到期日的两份期权也有相同的 Vega。

取股价 100 元，年化波动率 20%。三个月的期权每增加一单位 Gamma，同时带来的 Vega 为

$$
100^2\times0.2\times\frac{3}{12}=500.
$$

换执行价会改变每份期权的 Gamma，买卖份数也要跟着调。只要总共补了 3 单位 Gamma，就一定补了 1500 单位 Vega。原组合还剩 −1500 的 Vega，这就是开头那 15 元的来历。

## 两个方程只有一个独立条件

选两种期权，分别买入 x 份和 y 份，负数表示卖出。要把组合的 Gamma 和 Vega 同时调到零，需要解

$$
\begin{bmatrix}
\Gamma_1&\Gamma_2\\
V_1&V_2
\end{bmatrix}
\begin{bmatrix}x\\y\end{bmatrix}
=
\begin{bmatrix}3\\3000\end{bmatrix}.
$$

如果两份期权都在三个月后到期，第二行的系数等于第一行的 500 倍。把第二行除以 500，两个条件就成了

$$
\begin{aligned}
x\Gamma_1+y\Gamma_2&=3,\\
x\Gamma_1+y\Gamma_2&=6.
\end{aligned}
$$

同一笔交易不可能既补 3 单位 Gamma，又补 6 单位 Gamma。系数矩阵的秩为 1，这个方程组无解。

若原组合本身也全是三个月后到期的期权，同样的 Gamma 为 −3，Vega 就只能是 −1500。两个方程化简后右边都是 3。此时有无穷多组解，甚至只用其中一种期权就可以同时对冲。

矩阵不满秩，说明两个风险量无法独立调整。能否恰好把它们一起调到零，还取决于原持仓。

## 把第二份期权换成一年期

回到原来的 −3 和 −3000。第二份期权改成一年后到期，每增加一单位 Gamma，带来的 Vega 就是 2000。

为方便手算，用 a 和 b 分别表示两个头寸贡献的 Gamma。

$$
a=x\Gamma_1,\qquad b=y\Gamma_2.
$$

现在方程组为

$$
\begin{cases}
a+b=3,\\
500a+2000b=3000.
\end{cases}
$$

第二行减去第一行的 500 倍，得到

$$
1500b=1500,\qquad b=1,\quad a=2.
$$

| 头寸 | Gamma | Vega |
|:---|---:|---:|
| 原组合 | −3 | −3000 |
| 三个月期权 | +2 | +1000 |
| 一年期权 | +1 | +2000 |
| 合计 | 0 | 0 |

表里的 2 和 1 是 Gamma 的贡献。实际要买的份数还得除以每份期权的 Gamma。

$$
x=\frac{2}{\Gamma_1},\qquad y=\frac{1}{\Gamma_2}.
$$

期权成交后，组合的 Delta 也变了。最后用股票对冲剩余 Delta。股票的 Gamma 和 Vega 都为零，表中两列不受影响。

记最初的两行系数构成的矩阵为 A。把两份期权各自的 Vega 代入，得到

$$
\begin{aligned}
\det A
&=\Gamma_1 V_2-\Gamma_2 V_1\\
&=\Gamma_1\Gamma_2 S^2\sigma(\tau_2-\tau_1).
\end{aligned}
$$

两个 Gamma 都非零，股价和波动率都为正时，两个到期日不同就能保证唯一解。两个期限靠得很近，即使有唯一解，所需的头寸也可能很大。上例中若把一年换成四个月，三个月的头寸要贡献 −6 单位 Gamma，四个月的头寸要贡献 +9 单位。

## Castagna 和 Mercurio 用同一到期日的三个执行价

[Castagna 和 Mercurio 的 Vanna-Volga 方法](https://www.deriscope.com/docs/The_Vanna_Volga_method_for_implied_volatilities_Castagna_Mercurio_2007.pdf)从外汇市场同一期限的三个报价出发，估算其他执行价的隐含波动率。他们用三份基准期权匹配目标期权的 Vega、Vanna 和 Volga，再用基准期权的市场价格修正定价。

为看清执行价的作用，仍用无股利股票的公式，在同一个基准波动率下算各项偏导。每列对应一份基准期权，系数矩阵为

$$
\begin{bmatrix}
V_1 & V_2 & V_3\\
\mathrm{Vanna}_1 & \mathrm{Vanna}_2 & \mathrm{Vanna}_3\\
\mathrm{Volga}_1 & \mathrm{Volga}_2 & \mathrm{Volga}_3
\end{bmatrix}.
$$

把每一列除以该期权的 Vega，第一行全是 1。另两行由[上一篇的推导](/posts/bsm-vega-mean-reversion/)得到

$$
\frac{\mathrm{Vanna}}{V}
=-\frac{d_2}{S\sigma\sqrt{\tau}},\qquad
\frac{\mathrm{Volga}}{V}
=\frac{d_1d_2}{\sigma}.
$$

为了看清三行之间的关系，给第 i 列换一个简短的记号。

$$
z_i=d_{2,i},\qquad d_{1,i}=z_i+\sigma\sqrt{\tau}.
$$

三行依次是常数、关于 z 的一次式和二次式。消去第三行里的一次项，再把各行的常数因子除掉，矩阵就化成

$$
\begin{bmatrix}
1&1&1\\
z_1&z_2&z_3\\
z_1^2&z_2^2&z_3^2
\end{bmatrix}.
$$

它的行列式为

$$
(z_2-z_1)(z_3-z_1)(z_3-z_2).
$$

三个执行价互不相同，三个 z 的取值也不同，行列式非零。这里换执行价确实给出了三个独立条件。

## 波动率曲面上的两种变化

再看表中已经对冲好的组合。假设原组合全部是半年期权，Gamma 为 −3，按上面的公式，Vega 恰好是 −3000。

把三个头寸按到期日从近到远排列。所有期限的隐含波动率同时上升一个百分点，只算 Vega 这一项，盈亏相互抵消。

$$
10-30+20=0.
$$

如果三个月的隐含波动率上升两个百分点，半年上升一个百分点，一年期不动，按同样的顺序算，

$$
1000\times0.02-3000\times0.01+2000\times0
=-10.
$$

这就是一次非平行移动。总 Vega 为零，只抵消了各处隐含波动率等幅变化带来的一阶盈亏。

在[沪深300的波动率曲面](/posts/csi300-volatility-surface/)上，同一期限的隐含波动率随执行价变化。若用每份期权各自的隐含波动率计算 BSM 偏导，对股价求导时固定各自的隐含波动率，则

$$
\frac{V_i}{\Gamma_i}=S^2\sigma_i\tau_i.
$$

在这个口径下，同一到期日的两个执行价也可能给出不同的比值。反过来，两个到期日即使不同，两个比值也可能相等。选对冲期权时，直接比较这两个比值，就能判断两笔头寸能否独立调整 Gamma 和 Vega。
