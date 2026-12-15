---
title: 用 Monte Carlo 模拟为欧式期权定价
published: 2026-12-14
description: 从几何布朗运动生成欧式期权的到期股价，比较 Euler–Maruyama 离散法与对数股价的精确模拟，用十万条独立路径估计看涨期权价格和置信区间。
category: 金融
series: option-numerical-pricing
seriesOrder: 3
tags: [期权定价, Monte Carlo, 随机过程, BSM]
lang: zh_CN
draft: false
---

一份执行价为 100 元的欧式看涨期权，沿两条模拟路径走到到期日，股价分别为 80 元和 120 元。两条路径的平均股价正好是 100 元，按这个价格行权，收益为零。逐条计算，到期收益分别是 0 元和 20 元，平均为 10 元。

沿用[《BSM 方程》](/posts/bsm-european-options/)中的记号，右上角的加号表示取正部。每份期权对应一股股票，K 为执行价，T 为到期时刻。欧式看涨和看跌期权的到期收益（payoff）分别为

$$
\begin{aligned}
(S_T-K)^+&\coloneqq\max\{S_T-K,0\},\\
(K-S_T)^+&\coloneqq\max\{K-S_T,0\}.
\end{aligned}
$$

看涨期权收益是到期股价的凸函数。由 [Jensen 不等式](/posts/bessel-correction/)，在风险中性测度 Q 下有

$$
E^Q[(S_T-K)^+]\ge (E^Q[S_T]-K)^+
$$

开头的两条路径分居执行价两侧，先求股价平均值就把向上那条路径的收益抵消了。Monte Carlo 法保留每条路径的到期收益，用这些收益的样本均值估计左边的期望。

## 一段时间内的股价变化

设当前时刻为零，无风险利率 r、连续股息率 q 和波动率 σ 均为常数。风险中性测度下，股价服从几何布朗运动。

$$
dS_t=(r-q)S_t\,dt+\sigma S_t\,dW_t
$$

在长度为 h 的时间段上积分，得到

$$
S_{t+h}-S_t=(r-q)\int_t^{t+h}S_s\,ds
+\sigma\int_t^{t+h}S_s\,dW_s
$$

两个积分里都有随时间变化的股价。Euler–Maruyama 离散法用每一步起点的股价代替步内的股价。用帽号标记近似值，得到更新式

$$
\widehat S_{t+h}=\widehat S_t
\left[1+(r-q)h+\sigma\sqrt h\,Z\right]
$$

根号来自布朗运动（Brownian motion）的增量。长度为 h 的增量方差为 h，标准差为它的平方根。

$$
W_{t+h}-W_t=\sqrt h\,Z,\qquad Z\sim N(0,1)
$$

各个互不重叠的时间段使用独立的标准正态随机数。直接离散股价会产生步长误差，Z 取足够大的负值时，方括号还可能变成负数。

## 对数股价的精确模拟

对股价取对数，用 Itô 引理得到

$$
d\ln S_t=\left(r-q-\frac{\sigma^2}{2}\right)dt+\sigma\,dW_t
$$

股价从两个系数中消失了。常数可以直接提到积分号外，积分再取指数便得到

$$
S_{t+h}=S_t\exp\left[
\left(r-q-\frac{\sigma^2}{2}\right)h+\sigma\sqrt h\,Z
\right]
$$

以无股利股票为例，初始股价 20 元，年利率 14%，年化波动率 20%，步长 0.01 年。给两种方法同一个随机数 0.52，第一步分别得到

$$
\begin{aligned}
\widehat S_{0.01}&=20(1+0.0014+0.0104)=20.2360,\\
S_{0.01}&=20\exp(0.0012+0.0104)\approx20.2334.
\end{aligned}
$$

两次计算的差异来自步内股价的处理。即便把同一步长下的模拟次数增加到一百万次，Euler–Maruyama 法的离散化偏差也不会随抽样误差一起消失。

对普通欧式期权，收益只取决于到期股价。在上述恒定参数模型下，将 h 直接取为 T，一次抽样就能生成一条路径所需的终值，且没有时间离散化误差。按月取平均价的亚式期权则要保留各个月末的股价。

## 标准正态随机数的两种生成方法

### 十二个均匀随机数之和

设十二个随机变量相互独立，都服从零到一之间的均匀分布。单个变量的均值为 1/2，方差为 1/12。相加之后均值为 6，方差为 1。

$$
Z_{12}=\sum_{j=1}^{12}U_j-6
$$

减去 6 就把均值移回了零。选择十二个样本省去了除以标准差的步骤。根据中心极限定理（Central Limit Theorem），随着样本量增加，这些独立变量的和经标准化后依分布收敛到标准正态分布。固定取十二个时，正态近似仍有误差，尤其是这个和永远不会走出负六到正六的范围。

### 逆变换抽样

记标准正态分布的累积分布函数为 Φ。从开区间零到一均匀抽取 U，再求相应的分位数。

$$
Z=\Phi^{-1}(U)
$$

由于 Φ 严格递增，有

$$
P(Z\le z)=P(U\le\Phi(z))=\Phi(z)
$$

例如 U 取 0.975，对应的 Z 约为 1.96。逆变换法在理论上给出标准正态分布，数值计算中要避开两个端点。Excel 可以用 `=NORM.S.INV(RAND())` 实现这一变换。

## 从路径收益构造置信区间

设每条路径都从同一初始股价出发，独立模拟 M 次。先在到期日计算看涨期权的收益、样本均值和样本方差。

$$
Y_i=(S_T^{(i)}-K)^+,\qquad
\bar Y=\frac1M\sum_{i=1}^M Y_i
$$

$$
s_Y^2=\frac1{M-1}\sum_{i=1}^M(Y_i-\bar Y)^2
$$

样本方差的分母来自 [Bessel 校正](/posts/bessel-correction/)。M 是独立路径数。把一条路径分成更多时间步，不会增加这里的样本量。

只要到期收益方差有限且非零，独立同分布的样本在大样本下满足

$$
\frac{\bar Y-E^Q[Y]}{s_Y/\sqrt M}
\xrightarrow{d}N(0,1)
$$

到期收益期望的近似 95% 置信区间为

$$
\bar Y\pm1.96\frac{s_Y}{\sqrt M}
$$

将两个端点按同一个无风险折现因子折回今天，得到期权价格的近似 95% 置信区间。

$$
e^{-rT}\left(\bar Y\pm1.96\frac{s_Y}{\sqrt M}\right)
$$

区间反映给定模型下的抽样误差。其他条件相同，若希望区间半宽减半，独立路径数约需增至原来的四倍。看涨期权有不少路径收益恰好为零，尤其在深度虚值时，少数有正收益的路径可能主导估计结果。若样本中没有一条路径行权，算出的零标准误并不能说明期权价值已经确定为零。

[NVIDIA 股价的 Monte Carlo 模拟与欧式看涨期权定价](/posts/nvda-monte-carlo/)用同一只股票分别模拟了现实概率下的股价路径和风险中性测度下的期权收益。前者使用历史数据估计漂移率，后者使用无风险利率扣除连续股息率后的漂移率。

## 十万条路径的平均收益与折现

取初始股价和执行价各 100 元，期限一年，连续复利年利率 5%，年化波动率 20%，股票不分红。用逆变换抽样直接生成到期股价。下面的 Python 代码固定随机种子，使用标准库即可复算。

```python
from math import exp, sqrt
from random import Random
from statistics import NormalDist, mean, stdev

rng = Random(2026)
normal = NormalDist()
S0, K, T = 100, 100, 1
r, q, sigma = 0.05, 0, 0.20
M = 100_000
payoffs = []
while len(payoffs) < M:
    u = rng.random()
    if u == 0:
        continue
    z = normal.inv_cdf(u)
    drift = (r - q - sigma**2 / 2) * T
    ST = S0 * exp(drift + sigma * sqrt(T) * z)
    payoffs.append(max(ST - K, 0))

average = mean(payoffs)
discount = exp(-r * T)
price = discount * average
se = discount * stdev(payoffs) / sqrt(M)
print(average, price, price - 1.96 * se, price + 1.96 * se)
```

这次模拟的到期收益样本标准差约为 15.4156 元，折现后价格估计的标准误约为 0.0464 元。近似 95% 置信区间为 10.3037 元至 10.4855 元。同一组参数下，Black–Scholes–Merton 公式给出的价格约为 10.4506 元。

十万条路径中，未行权路径的收益按零计入，分母仍为十万。先算出到期收益的平均值，再折现一年，得到今天的看涨期权价格估计值。

$$
\begin{aligned}
\bar Y&=\frac{1}{100000}\sum_{i=1}^{100000}
(S_T^{(i)}-K)^+\approx10.9275,\\
\widehat C_0&=e^{-0.05}\bar Y\approx10.3946\ \text{元}.
\end{aligned}
$$
