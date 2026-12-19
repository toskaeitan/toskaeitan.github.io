---
title: BSM 模型中 Vega 的数学含义与局限
published: 2026-12-20
description: 同一份欧式看涨期权，两种模型都定价 10.45 元。只改变初始波动率，或把全年的波动率一起调高，两种 Vega 的差别可以用均值回归方程算出来。
category: 金融
tags: [期权定价, BSM, 波动率, Heston]
lang: zh_CN
draft: false
---

[《BSM 方程》](/posts/bsm-european-options/)里有一份价格为 10.45 元的欧式看涨期权。股价和执行价都是 100 元，股票不付股利，离到期还有一年。无风险年利率为 5%，连续复利，年化波动率为 20%。

推导方程时，我们把波动率设为常数。算 Vega 时，又对这个常数求了偏导。我起初觉得这两步有些矛盾。

把波动率从 20% 调到 21%，重新代入 BSM 公式，期权价格就从 10.45 元涨到了 10.83 元。两次计算用的都是常数。容易忽略的是，第二次计算中，**从今天到到期日，整整一年用的都是 21%**。

如果只把今天的波动率调到 21%，以后逐渐回到 20% 附近，同一份期权的价格就可能只涨到 10.62 元。

## 固定一个参数，得到一个解

先看一个熟悉的常微分方程。给定常数 k，

$$
\frac{dy}{dt}=-ky,\qquad y(0)=1.
$$

取 k 为 1 和 2，初值相同，衰减速度不同。

$$
y_1(t)=e^{-t},\qquad y_2(t)=e^{-2t}.
$$

把这一族解写在一起，记作

$$
y(t;k)=e^{-kt}.
$$

沿着同一条曲线往后走，k 始终不变。把时间固定在第 1 秒，比较不同曲线在这一刻的高度，得到的就是一个关于 k 的函数。

$$
y(1;k)=e^{-k},\qquad
\frac{\partial y}{\partial k}(1;k)=-e^{-k}.
$$

BSM 方程里的波动率也可以这样处理。记 t 为日历时间，T 为到期日。对每个给定的波动率，求解

$$
\begin{aligned}
C_t+rSC_S+\tfrac12\sigma^2S^2C_{SS}-rC&=0,\\
C(S,T)&=(S-K)^+.
\end{aligned}
$$

终值条件相同，二阶偏导前的系数随波动率改变，解也跟着变。把波动率写在分号后面，分别记两个解为

$$
\begin{aligned}
f_1(S,t)&=C(S,t;\sigma_1),\\
f_2(S,t)&=C(S,t;\sigma_2).
\end{aligned}
$$

在同一时刻、同一股价下，用两个解的差除以波动率之差，再取极限，就得到 Vega。

$$
\boxed{
\mathrm{Vega}(\sigma_1)=
\lim_{\sigma_2\to\sigma_1}
\frac{f_2(S,t)-f_1(S,t)}{\sigma_2-\sigma_1}
}
$$

回到 Itô 引理。在任意一次 BSM 定价中，波动率沿时间都不变。即使偏导数不为零，它对这段时间内价格变化的贡献仍为零。

$$
d\sigma=0,\qquad
\frac{\partial C}{\partial\sigma}\,d\sigma=0.
$$

## Vega、Volga 和 Vanna

沿用上一篇的记号，剩余期限按年计。N 是标准正态分布函数，φ 是它的密度函数。

$$
\begin{aligned}
\tau&=T-t,\\
d_1&=\frac{\ln(S/K)+(r+\tfrac12\sigma^2)\tau}
{\sigma\sqrt{\tau}},\\
d_2&=d_1-\sigma\sqrt{\tau}.
\end{aligned}
$$

看涨期权的价格为

$$
C=SN(d_1)-Ke^{-r\tau}N(d_2).
$$

两项都含有波动率。对它们分别求导时，可以先用标准正态密度的公式算一个比值。

$$
\frac{\phi(d_2)}{\phi(d_1)}
=e^{(d_1^2-d_2^2)/2}
=\frac{S}{K}e^{r\tau}.
$$

乘回股价和执行价的现值，便有

$$
S\phi(d_1)=Ke^{-r\tau}\phi(d_2).
$$

由链式法则，

$$
\begin{aligned}
\frac{\partial C}{\partial\sigma}
&=S\phi(d_1)\frac{\partial d_1}{\partial\sigma}
-Ke^{-r\tau}\phi(d_2)\frac{\partial d_2}{\partial\sigma}\\
&=S\phi(d_1)\frac{\partial(d_1-d_2)}{\partial\sigma}\\
&=S\phi(d_1)\sqrt{\tau}.
\end{aligned}
$$

开头的例子里，Vega 约为 37.524。波动率从 20% 升到 21%，代入公式的增量是 0.01。按一阶近似，期权涨价约 0.3752 元，直接重算的涨幅为 0.3757 元。

Vega 本身也随波动率改变。Vega 对波动率的偏导叫 Volga。先把标准正态分布函数的自变量拆成两项。

$$
\begin{aligned}
d_1&=\frac{\ln(S/K)+r\tau}{\sigma\sqrt\tau}
+\frac{\sigma\sqrt\tau}{2},\\
\frac{\partial d_1}{\partial\sigma}
&=-\frac{\ln(S/K)+r\tau}{\sigma^2\sqrt\tau}
+\frac{\sqrt\tau}{2}
=-\frac{d_2}{\sigma}.
\end{aligned}
$$

利用标准正态密度的导数，

$$
\phi'(x)=-x\phi(x),
$$

得到

$$
\begin{aligned}
\mathrm{Volga}
&=\frac{\partial\mathrm{Vega}}{\partial\sigma}\\
&=S\sqrt\tau\,\phi'(d_1)
\left(-\frac{d_2}{\sigma}\right)\\
&=\mathrm{Vega}\,\frac{d_1d_2}{\sigma}.
\end{aligned}
$$

本例的 Volga 约为 9.85。把 Taylor 展开的二阶项补上，正好解释了一阶近似少算的约 0.0005 元。

$$
\tfrac12\times9.85\times(0.01)^2
\approx 0.00049.
$$

如果关心对冲所需的股票数量，就要看 Delta 随波动率变了多少。对看涨期权的 Delta 求导，得到 Vanna。

$$
\begin{aligned}
\Delta&=N(d_1),\\
\mathrm{Vanna}
&=\frac{\partial\Delta}{\partial\sigma}
=-\phi(d_1)\frac{d_2}{\sigma}.
\end{aligned}
$$

到期前，波动率和股价都为正时，BSM 价格函数的混合偏导可以交换次序。对 Vega 求股价偏导也得到 Vanna。

$$
\frac{\partial\Delta}{\partial\sigma}
=\frac{\partial^2 C}{\partial\sigma\,\partial S}
=\frac{\partial\mathrm{Vega}}{\partial S}.
$$

把不同波动率下的期权价格曲线画在一起，横轴是股价。固定股价，Vega 衡量曲线高度随波动率变化的快慢，Vanna 衡量同一点的斜率随波动率变化的快慢。每条曲线都用一个固定的波动率。

本例的 Vanna 约为 −0.2814。卖出对应 10,000 股的看涨期权后，若只把波动率上调一个百分点，按一阶近似，维持 Delta 中性所需的股票就要减少约 28 股。

## 改变今天的波动率

在 [Heston 模型](https://doi.org/10.1093/rfs/6.2.327)里，瞬时方差本身随时间变化。为方便计算，从今天起算时间，用 s 表示已经过去的年数。风险中性测度下，方差满足

$$
dv_s=\kappa(\theta-v_s)\,ds+\xi\sqrt{v_s}\,dW_s.
$$

θ 是长期平均方差，κ 决定方差向长期均值回归的速度，ξ 控制随机扰动的大小。今天的瞬时方差等于初始波动率的平方。

$$
v_0=\sigma_0^2.
$$

给定其他参数，记期权价格为 H。方差对波动率的导数是波动率的两倍。按链式法则，

$$
\frac{\partial H}{\partial\sigma_0}
=2\sigma_0\frac{\partial H}{\partial v_0}.
$$

同样可以算出这里的 Vanna 和 Volga。对上式再求一次导数，下标表示求导的变量。

$$
\begin{aligned}
H_{S\sigma_0}&=2\sigma_0 H_{S v_0},\\
H_{\sigma_0\sigma_0}
&=2H_{v_0}+4\sigma_0^2H_{v_0v_0}.
\end{aligned}
$$

第二行用了乘积求导法则。初始波动率前的系数是 2，所以第一项恰好是期权价格对初始方差的偏导乘以 2。

在 BSM 里，把年化波动率调高一个百分点，这个变化会持续到期。在 Heston 模型里，只改初值，长期平均方差仍然不变。即使今天的价格相同，这两种改法也可能算出相差很大的 Vega。

## 一个均值回归的反例

先令 ξ 为零，保留均值回归。这个特例里的方差路径完全确定，刚好可以用开头的常微分方程来算。

$$
\frac{d(v_s-\theta)}{ds}=-\kappa(v_s-\theta).
$$

因此

$$
v_s=\theta+(v_0-\theta)e^{-\kappa s}.
$$

上式对初始方差求导，可以看出初值的影响随时间按指数衰减。

$$
\frac{\partial v_s}{\partial v_0}=e^{-\kappa s}.
$$

### 从各段方差算到期股价

把剩余期限等分成很多小段。沿用[模拟欧式期权时的对数股价公式](/posts/monte-carlo-option-pricing/)，第 i 段暂时采用该段起点的方差。

这一小段的对数收益率近似为

$$
\Delta\ln S_i
\approx\left(r-\frac{v_{s_i}}{2}\right)\Delta s
+\sqrt{v_{s_i}\Delta s}\,\varepsilon_i.
$$

各段的标准正态随机数相互独立，方差路径又已经确定，所以这些对数收益率的方差可以直接相加。分段越来越细，累加得到

$$
\sum_i v_{s_i}\Delta s\longrightarrow
\int_0^\tau v_s\,ds.
$$

记这段时间的平均方差为

$$
\bar v=\frac1\tau\int_0^\tau v_s\,ds.
$$

对数收益率的均值也可以逐段相加。合在一起，到期股价的对数服从正态分布，

$$
\ln S_T\sim\mathcal N\!\left(
\ln S+(r-\tfrac12\bar v)\tau,\ \bar v\tau
\right).
$$

在 BSM 公式里取一个等效波动率，就能得到同样的到期分布。

$$
\bar\sigma=\sqrt{\bar v}.
$$

欧式看涨期权的到期收益只取决于到期股价。两种模型给出相同的到期分布，按同一利率折现，价格自然相同。这里先平均方差，再开平方。

### 对初始波动率求导

把方差路径代入积分，

$$
\begin{aligned}
\bar v
&=\theta+\frac{v_0-\theta}{\tau}
\int_0^\tau e^{-\kappa s}\,ds\\
&=\theta+(v_0-\theta)
\frac{1-e^{-\kappa\tau}}{\kappa\tau}.
\end{aligned}
$$

把最后这个系数记作 A。用波动率写出等式两边，

$$
\bar\sigma^2=\theta+(\sigma_0^2-\theta)A,\qquad
A=\frac{1-e^{-\kappa\tau}}{\kappa\tau}.
$$

固定长期平均方差，对初始波动率求导，

$$
2\bar\sigma\frac{\partial\bar\sigma}{\partial\sigma_0}
=2\sigma_0 A.
$$

刚才已经得到这个特例的期权价格。为简洁起见，省去股价和时间两个自变量。

$$
H(\sigma_0)=C_{\mathrm{BSM}}(\bar\sigma).
$$

再用一次链式法则，

$$
\begin{aligned}
\frac{\partial H}{\partial\sigma_0}
&=\frac{\partial C_{\mathrm{BSM}}}{\partial\bar\sigma}
\frac{\partial\bar\sigma}{\partial\sigma_0}\\
&=\mathrm{Vega}_{\mathrm{BSM}}(\bar\sigma)
\frac{\sigma_0}{\bar\sigma}A.
\end{aligned}
$$

**先求导，再代入初始方差等于长期平均方差的条件。** 如果一开始就让长期平均方差跟着初始方差一起变，比较的就成了两条水平的方差路径。

取初始波动率为 20%，长期平均方差固定为 0.04。此时整条路径上的波动率都是 20%，两种模型都给出 10.45 元。由于等效波动率与初始波动率相等，两个 Vega 的比值简化为

$$
\boxed{
\frac{\partial H/\partial\sigma_0}
{\mathrm{Vega}_{\mathrm{BSM}}(\sigma_0)}
=\frac{1-e^{-\kappa\tau}}{\kappa\tau}
}
$$

### 同一份期权，两次重新定价

剩余期限仍为一年。下表只改变均值回归速度，最后一列按初始波动率提高一个百分点作一阶估算。

| 均值回归速度（每年） | 两个 Vega 的比值 | 估算涨幅（元） |
| ---: | ---: | ---: |
| 0.01 | 99.50% | 0.3734 |
| 0.1 | 95.16% | 0.3571 |
| 1 | 63.21% | 0.2372 |
| 2 | 43.23% | 0.1622 |
| 5 | 19.87% | 0.0745 |

取表中第四行，把今天的波动率从 20% 调到 21%。这次直接算价格，保留长期平均方差 0.04。

$$
\begin{aligned}
\bar v
&=0.04+(0.21^2-0.04)\frac{1-e^{-2}}{2}\\
&\approx 0.041773,\\
\bar\sigma&\approx 20.4383\%.
\end{aligned}
$$

用 20.4383% 代入 BSM 公式，期权值 10.62 元。若整年都用 21%，价格便是开头算出的 10.83 元。

表里的比值只适用于上面推导的特例。保留 Heston 模型的随机扰动以后，未来的方差路径也随之变成随机的，不能照搬表里的比例。

回到这份期权。如果市场报出的[隐含波动率](/posts/csi300-volatility-surface/)从 20% 变成 21%，其他报价条件不变，按 BSM 公式换算出的价格就是 10.83 元。要得到 10.62 元，升到 21% 的是今天的瞬时波动率。这时从期权价格反推出来的一年期隐含波动率只有 20.4383%。
