---
title: BSM 方程
published: 2026-12-14
description: 用热核卷积和 Feynman–Kac 定理分别求解 BSM 方程，推导无股利股票的欧式看涨和看跌期权价格。
category: 金融
tags: [期权定价, 随机过程, BSM]
lang: zh_CN
draft: false
---

执行价为 100 元的欧式看涨期权，到期股价为 108 元时，持有人可以用 100 元买入一股价值 108 元的股票。把这 8 元写成两笔现金流，有一个容易漏掉的条件。只有在行权时，持有人才会同时取得股票、支付执行价。

记到期股价超过执行价的事件为 A。右上角的加号表示取正部，即保留正值，把负值和零都记为零。每份期权对应一股股票，到期收益可以写成

$$
\begin{aligned}
A&=\{S_T>K\},\\
(S_T-K)^+&\coloneqq\max\{S_T-K,0\}\\
&=S_T\mathbf 1_A-K\mathbf 1_A.
\end{aligned}
$$

两项乘的是同一个示性函数。可是在 Black–Scholes–Merton（BSM）公式里，第一项用的是一个正态分布值，第二项却用了另一个。

$$
C=S N(d_1)-K e^{-r\tau}N(d_2)
$$

区别在于每次行权支付的金额都等于 K，收到的股票却可能值 108 元，也可能值 150 元。计算股票这一项时，每种结果还要按当时的股价加权。两个正态分布值的差别就出在这一步。

## 从股价变化到期权价格变化

用 t 表示当前时刻，T 表示到期日，剩余期限按年计。下文的 S 表示当前股价，r 是连续复利无风险年利率，波动率和利率均为常数。

$$
S=S_t>0,\qquad \tau=T-t,\qquad K>0,\quad \sigma>0
$$

股票不支付股利。市场允许连续交易和卖空，借贷利率相同，交易不产生费用。现实概率测度下，股价服从几何布朗运动，W 是标准布朗运动。

$$
dS=\mu S\,dt+\sigma S\,dW
$$

期权价格写成股价和时间的函数 f。下标表示偏导数。到期前，先对一个短时间段内的价格变化作二阶泰勒展开。

$$
\begin{aligned}
\Delta f={}&f_t\Delta t+f_S\Delta S
+\tfrac12 f_{SS}(\Delta S)^2\\
&+f_{St}\Delta S\Delta t
+\tfrac12 f_{tt}(\Delta t)^2+R
\end{aligned}
$$

R 是余项。布朗运动增量的标准差等于时间长度的平方根。把一段长度为 h 的时间等分成 n 份，各段增量独立，平方和的期望和方差分别为

$$
\begin{aligned}
E\left[\sum_{j=1}^n(\Delta W_j)^2\right]
&=n\frac hn=h,\\
\operatorname{Var}\left[\sum_{j=1}^n(\Delta W_j)^2\right]
&=2n\left(\frac hn\right)^2=\frac{2h^2}{n}.
\end{aligned}
$$

方差随分割加细趋于零，平方和依均方收敛到 h。单个增量的平方仍是随机的。伊藤微积分用下面的记号表示这种累积效果。

$$
(dW)^2=dt,\qquad dt\,dW=0,\qquad (dt)^2=0
$$

在到期前的光滑区间上，泰勒展开中的混合项、时间二阶项和高阶余项累加后趋于零。股价增量的平方留下了扩散项的贡献。

$$
(dS)^2=(\mu S\,dt+\sigma S\,dW)^2
=\sigma^2S^2\,dt
$$

代入展开式便得到伊藤引理在这里的形式。

$$
\begin{aligned}
df&\equiv f_t\,dt+f_S\,dS+\tfrac12 f_{SS}(dS)^2\\
&=\left(f_t+\mu Sf_S+\tfrac12\sigma^2 S^2 f_{SS}\right)dt\\
&\quad+\sigma Sf_S\,dW
\end{aligned}
$$

期权的随机项来自股价的一阶变化。股价每受到一次随机冲击，期权价格的瞬时响应为这次冲击乘以 Delta。二阶项则把价格曲率对波动的反应计入了漂移。

## 自融资对冲与 BSM 方程

卖出一份期权，同时买入一定数量的股票。记持股数为 Delta。本次调仓完成后，股票和期权的净市值为

$$
\Pi=\Delta S-f
$$

在下一次调仓前，这两笔持仓的损益为

$$
\begin{aligned}
\Delta\,dS-df
={}&\left[\mu S(\Delta-f_S)-f_t
-\tfrac12\sigma^2 S^2 f_{SS}\right]dt\\
&+\sigma S(\Delta-f_S)\,dW.
\end{aligned}
$$

股票和期权受同一个布朗运动驱动。令持股数等于期权价格对股价的偏导数，随机项和含有股票预期收益率的项同时消失。

$$
\Delta=f_S,\qquad
\Delta\,dS-df=-\left(f_t+\tfrac12\sigma^2 S^2f_{SS}\right)dt
$$

这里算的是按期初持仓取得的损益。Delta 随股价和时间变化，重新买入股票要花钱，卖出股票则收回现金。自融资策略把调仓款计入现金账户。如果直接对净市值求全微分，还需要把这些资金往来一起记账。

设建仓时以无风险利率借入净市值所对应的金额。净市值为负时，多余的现金存入账户。这样建仓净投入为零，扣除融资成本后的瞬时损益也必须为零，否则持有该策略或其反向头寸就能套利。

$$
-\left(f_t+\tfrac12\sigma^2 S^2f_{SS}\right)dt
=r(Sf_S-f)\,dt
$$

移项得到 BSM 偏微分方程。

$$
\boxed{f_t+rSf_S+\tfrac12\sigma^2 S^2 f_{SS}-rf=0}
$$

看涨和看跌期权满足同一个方程，区别在到期收益。记到期收益函数为 g，在至多线性增长的解中求满足下列终值条件的价格。

$$
f(S,T)=g(S),\qquad
g(S)=
\begin{cases}
(S-K)^+ & \text{看涨期权}\\
(K-S)^+ & \text{看跌期权}
\end{cases}
$$

## 解法一　把定价方程化为热传导方程

到期日给出了已知的函数值。改用剩余期限计时，到期日就对应零时刻。再取对数股价，使偏导数前的系数化为常数。

$$
x=\ln S,\qquad f(S,t)=u(x,T-t)
$$

由链式法则，

$$
f_t=-u_\tau,\qquad f_S=\frac{u_x}{S}
$$

第二次对股价求导时，分母也随股价变化。

$$
f_{SS}=\frac{\partial}{\partial S}\left(\frac{u_x}{S}\right)
=\frac{u_{xx}-u_x}{S^2}
$$

代入 BSM 方程，记 a 为对数股价在风险中性测度下的漂移率。

$$
a=r-\tfrac12\sigma^2
$$

$$
u_\tau=\tfrac12\sigma^2u_{xx}+au_x-ru,
\qquad u(x,0)=g(e^x)
$$

一阶导数对应坐标平移，末项对应折现。取

$$
y=x+a\tau,\qquad u(x,\tau)=e^{-r\tau}v(y,\tau)
$$

保持 x 不变对剩余期限求导时，y 也在变化。

$$
\begin{aligned}
u_\tau&=e^{-r\tau}(v_\tau+av_y-rv),\\
u_x&=e^{-r\tau}v_y,\qquad
u_{xx}=e^{-r\tau}v_{yy}.
\end{aligned}
$$

等式两边的一阶导数项和折现项相消，剩下热传导方程及其初值。

$$
v_\tau=\tfrac12\sigma^2 v_{yy},\qquad v(y,0)=g(e^y)
$$

这条方程的热核是均值为零、方差随时间线性增长的正态密度。

$$
H(w,\tau)=\frac{1}{\sigma\sqrt{2\pi\tau}}
\exp\left(-\frac{w^2}{2\sigma^2\tau}\right)
$$

直接求导可以验证热核满足同一方程。

$$
\frac{H_\tau}{H}
=-\frac{1}{2\tau}+\frac{w^2}{2\sigma^2\tau^2}
=\frac{\sigma^2}{2}\frac{H_{ww}}{H}
$$

在一根无限长、均匀的细杆上，从位置 y 释放一个单位的热量。经过一段时间，热量沿细杆向两侧扩散。取 ξ 为终点，落在两个端点之间的热量占比为

$$
\int_{\xi_1}^{\xi_2} H(\xi-y,\tau)\,d\xi
$$

热核在整条实线上的积分为 1，表示总热量守恒。时间越短，热量越集中在出发点 y 附近。

把 y 固定为平移后的坐标，ξ 取遍可能的到期对数股价。热核给出从 y 出发的无漂移扩散在各终点的概率密度。每个终点对应一笔到期收益（payoff），用这笔收益给落在该处的概率加权，再对所有终点积分。

$$
v(y,\tau)=\int_{-\infty}^{\infty}
\underbrace{g(e^\xi)}_{\text{到期收益}}\,
\underbrace{H(\xi-y,\tau)}_{\text{终点密度}}\,d\xi
$$

例如，看涨期权在到期股价低于执行价时的收益为零。这些终点仍有概率，给价格的贡献却为零。

从热传导初值问题看，已知的是整根细杆的初始温度，求的是经过一段时间后 y 处的温度。此时要把各初始位置 ξ 传到 y 的贡献相加。两种读法给出同一个卷积，因为去掉漂移后的热核关于原点对称。

$$
H(y-\xi,\tau)=H(\xi-y,\tau)
$$

对 y 求两次导数与对热核的空间变量求两次导数相同，积分因而满足热传导方程。时间趋于零时，终点分布集中到 y，积分趋于该点的初值。

$$
\lim_{\tau\downarrow 0}v(y,\tau)=g(e^y)
$$

还原到股价坐标后，当前对数股价是 x。漂移已经计入了 y，因而终点分布的均值 m 等于 y，标准差记为 s。

$$
m=\ln S+a\tau,\qquad s=\sigma\sqrt{\tau}
$$

$$
z=\frac{\xi-m}{s},\qquad
\phi(z)=\frac{e^{-z^2/2}}{\sqrt{2\pi}}
$$

用标准正态密度表示终点分布，再乘回折现因子，得到

$$
\boxed{
f(S,t)=e^{-r\tau}\int_{-\infty}^{\infty}
g(e^{m+sz})\phi(z)\,dz
}
$$

## 解法二　用 Feynman–Kac 定理表示期权价格

从同一个 BSM 方程出发，移项后得到

$$
f_t+rSf_S+\tfrac12\sigma^2S^2f_{SS}=rf
$$

左边恰好是对 f 使用伊藤引理时的漂移系数，前提是股价的漂移率取 r。为此，在风险中性测度 Q 下，从时刻 t 的股价 S 出发，取过程

$$
dS_u=rS_u\,du+\sigma S_u\,dW_u^Q,\qquad t\le u\le T
$$

现实中的预期收益率在对冲时已经消去。这里的 r 来自定价方程中一阶导数的系数，与投资者对未来涨幅的预测无关。

Feynman–Kac 定理把这类方程的解表示成折现后的条件期望。在本题中，对折现后的期权价格再用一次伊藤引理就能看清这层关系。记

$$
Y_u=e^{-r(u-t)}f(S_u,u)
$$

按乘积法则求微分，所有偏导数都在当前股价和时刻处计算。

$$
\begin{aligned}
dY_u=e^{-r(u-t)}\big[&
(f_t+rS_uf_S+\tfrac12\sigma^2S_u^2f_{SS}-rf)\,du\\
&+\sigma S_u f_S\,dW_u^Q\big]
\end{aligned}
$$

括号内的漂移系数由 BSM 方程给出，恰好为零。对看涨和看跌期权，价格至多随股价线性增长，有限期限内几何布朗运动的最大值有有限二阶矩。这个界保证折现价格从局部鞅成为鞅，具体检验见[《鞅的定义与判定》](/posts/martingale-criteria/)。给定当前信息，折现价格满足

$$
Y_t=E_t^Q[Y_T],\qquad
f(S,t)=e^{-r\tau}E_t^Q[g(S_T)]
$$

执行价处的到期收益有折点。上面的微分在到期前进行，最后利用价格的连续性和可积性令 u 趋于 T。

余下的工作是确定到期股价的分布。对股价取对数时，一阶导数为股价的倒数，二阶导数为股价平方倒数的相反数。

$$
\begin{aligned}
d\ln S_u
&=\frac{dS_u}{S_u}-\frac{(dS_u)^2}{2S_u^2}\\
&=\left(r-\tfrac12\sigma^2\right)du+\sigma\,dW_u^Q
\end{aligned}
$$

从 t 积分到 T，布朗运动增量独立于当前信息，服从均值为零、方差为剩余期限的正态分布。

$$
\begin{aligned}
\ln S_T
&=\ln S+\left(r-\tfrac12\sigma^2\right)\tau
+\sigma(W_T^Q-W_t^Q)\\
&=m+sZ,\qquad Z\sim\mathcal N(0,1)
\end{aligned}
$$

把条件期望写成积分，得到

$$
f(S,t)=e^{-r\tau}\int_{-\infty}^{\infty}
g(e^{m+sz})\phi(z)\,dz
$$

第一种解法里，m 是平移后的坐标，s 是热核的标准差。第二种解法里，它们恰好是给定当前股价后，到期对数股价的条件均值和条件标准差。对数股价的转移密度就是前面用到的平移后的热核。

## 从共同的积分式到条件期望

两种解法得到的积分对任意满足上述条件的到期收益 g 都成立。积分中的标准正态密度给出了 Z 的分布。把积分写回条件期望，便能直接代入每种期权的到期收益。

$$
\begin{aligned}
f(S,t)
&=e^{-r\tau}\int_{-\infty}^{\infty}g(e^{m+sz})\phi(z)\,dz\\
&=e^{-r\tau}E_t^Q[g(e^{m+sZ})]\\
&=e^{-r\tau}E_t^Q[g(S_T)].
\end{aligned}
$$

下标 t 表示给定当前信息。看涨和看跌期权分别保留到期股价高于和低于执行价的部分。

$$
\begin{aligned}
C&=e^{-r\tau}E_t^Q[(S_T-K)^+],\\
P&=e^{-r\tau}E_t^Q[(K-S_T)^+].
\end{aligned}
$$

两种收益都在到期股价等于 K 时变为零。剩余期限为正时，s 大于零，股价随 z 严格递增。令到期股价等于 K，解出积分的分界点。

$$
e^{m+sz}=K
\iff z=\frac{\ln K-m}{s}=-d_2
$$

$$
d_2=\frac{m-\ln K}{s}
=\frac{\ln(S/K)+(r-\tfrac12\sigma^2)\tau}
{\sigma\sqrt{\tau}}
$$

沿用[《尾和与尾积分》](/posts/tail-sum-integral/)中的示性函数记号，把两个行权区间写进期望。

$$
\begin{aligned}
C&=e^{-r\tau}E_t^Q[(e^{m+sZ}-K)\mathbf 1_{\{Z>-d_2\}}],\\
P&=e^{-r\tau}E_t^Q[(K-e^{m+sZ})\mathbf 1_{\{Z<-d_2\}}].
\end{aligned}
$$

将期望展开成积分，示性函数取零的区间就可以略去。分界点是看涨期权的积分下限，也是看跌期权的积分上限。

## 欧式看涨期权的两项积分

行权时收到一股股票，支付 K。按这两笔现金流拆开积分，得到

$$
\begin{aligned}
C&=e^{-r\tau}\int_{-d_2}^{\infty}(e^{m+sz}-K)\phi(z)\,dz\\
&=e^{-r\tau}\int_{-d_2}^{\infty}e^{m+sz}\phi(z)\,dz\\
&\quad-Ke^{-r\tau}\int_{-d_2}^{\infty}\phi(z)\,dz.
\end{aligned}
$$

先算第二项。记标准正态分布函数为 N。

$$
N(b)=\int_{-\infty}^b\phi(z)\,dz
$$

由标准正态密度的对称性，行权的风险中性概率为

$$
Q_t(A)=\int_{-d_2}^\infty\phi(z)\,dz=N(d_2)
$$

每次行权恰好支付 K，这笔付款的现值是

$$
K e^{-r\tau}N(d_2)
$$

收到股票的那一项仍从相同的临界值开始积分。到期股价随 z 变化，必须留在积分号内。

$$
e^{-r\tau}E_t^Q[S_T\mathbf 1_A]
=e^{-r\tau}\int_{-d_2}^\infty e^{m+sz}\phi(z)\,dz
$$

把股价和标准正态密度中的指数合并，再配方。

$$
m+sz-\frac{z^2}{2}
=m+\frac{s^2}{2}-\frac{(z-s)^2}{2}
$$

因而

$$
e^{m+sz}\phi(z)=e^{m+s^2/2}\phi(z-s)
$$

其中与 z 无关的部分乘上折现因子，正好等于当前股价。

$$
\begin{aligned}
e^{-r\tau+m+s^2/2}
&=\exp\left[-r\tau+\ln S+
(r-\tfrac12\sigma^2)\tau+\tfrac12\sigma^2\tau\right]\\
&=S
\end{aligned}
$$

剩下的密度向右平移了 s。令 w 等于 z 减去 s，积分下限同步平移。

$$
\begin{aligned}
e^{-r\tau}E_t^Q[S_T\mathbf 1_A]
&=S\int_{-d_2}^\infty\phi(z-s)\,dz\\
&=S\int_{-d_2-s}^\infty\phi(w)\,dw\\
&=S N(d_2+s)
\end{aligned}
$$

记新的分布函数自变量为

$$
d_1=d_2+\sigma\sqrt{\tau}
=\frac{\ln(S/K)+(r+\tfrac12\sigma^2)\tau}
{\sigma\sqrt{\tau}}
$$

这里始终只有一个行权事件。股票价值加权使正态密度发生平移，两个分布函数的自变量因此相差一个剩余期限内的对数收益率标准差。

收到股票的现值减去支付执行价的现值，得到无股利股票的欧式看涨期权价格。

$$
\boxed{C=S N(d_1)-Ke^{-r\tau}N(d_2)}
$$

## 欧式看跌期权的两项积分

看跌期权行权时收到 K，交付一股股票。积分区间换到分界点左侧，两笔现金流的方向也随之交换。

$$
\begin{aligned}
P&=e^{-r\tau}\int_{-\infty}^{-d_2}(K-e^{m+sz})\phi(z)\,dz\\
&=Ke^{-r\tau}\int_{-\infty}^{-d_2}\phi(z)\,dz\\
&\quad-e^{-r\tau}\int_{-\infty}^{-d_2}e^{m+sz}\phi(z)\,dz.
\end{aligned}
$$

第一项直接用标准正态分布函数求值。

$$
Ke^{-r\tau}\int_{-\infty}^{-d_2}\phi(z)\,dz
=Ke^{-r\tau}N(-d_2)
$$

第二项沿用看涨期权中的配方结果。令 w 等于 z 减去 s，负无穷的下限不变，上限则减去 s。

$$
\begin{aligned}
e^{-r\tau}\int_{-\infty}^{-d_2}e^{m+sz}\phi(z)\,dz
&=S\int_{-\infty}^{-d_2}\phi(z-s)\,dz\\
&=S\int_{-\infty}^{-d_2-s}\phi(w)\,dw\\
&=S N(-d_1).
\end{aligned}
$$

收到执行价的现值减去交付股票的现值，得到欧式看跌期权价格。

$$
\boxed{P=Ke^{-r\tau}N(-d_2)-S N(-d_1)}
$$

## 平价关系与数值检验

将两个独立求出的价格相减，利用标准正态分布的对称性，可以还原看涨看跌平价关系。

$$
\begin{aligned}
C-P&=S[N(d_1)+N(-d_1)]\\
&\quad-Ke^{-r\tau}[N(d_2)+N(-d_2)]\\
&=S-Ke^{-r\tau}.
\end{aligned}
$$

取股价和执行价各 100 元，剩余期限一年，无风险连续复利年利率为 5%，年化波动率为 20%。此时

$$
d_2=0.15,\qquad d_1=0.35
$$

看涨期权的风险中性行权概率约为 55.96%。行权时收到股票这笔或有现金流的现值约为 63.68 元，支付执行价这笔或有现金流的现值约为 53.23 元。用未舍入的数值相减，看涨期权值 10.45 元，看跌期权值 5.57 元。

## 用尾积分检验执行价的影响

前面的积分变量是标准正态变量 z。现在把到期股价固定下来，沿价格轴从 K 开始逐层计量收益。这里的 x 表示价格水平。

$$
(S_T-K)^+=\int_K^\infty\mathbf 1_{\{S_T>x\}}\,dx
$$

股价为 108 元、执行价为 100 元时，从 100 到 108 的每一层都贡献 1，超过 108 的部分贡献 0。被积函数非负，按 Tonelli 定理可以交换条件期望和积分的次序。

$$
C=e^{-r\tau}\int_K^\infty Q_t(S_T>x)\,dx
$$

固定当前股价和期限，执行价每提高一点，积分左端就少一小段。对执行价求导便有

$$
\frac{\partial C}{\partial K}
=-e^{-r\tau}Q_t(S_T>K)
=-e^{-r\tau}N(d_2)
$$

在这个例子里，执行价从 100 元提高到 100.01 元，看涨期权价格约下降 0.00532 元。按一阶近似，降幅等于这一分钱乘以风险中性行权概率，再折现到今天。股价涨到 108 元与涨到 150 元时，行权人多付的金额相同。
