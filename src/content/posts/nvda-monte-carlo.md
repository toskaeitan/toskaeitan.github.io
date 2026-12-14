---
title: NVIDIA 股价的 Monte Carlo 模拟与欧式看涨期权定价
published: 2026-12-06
description: 以 2026 年 11 月 4 日为估值日，模拟 NVIDIA 股价，用 Monte Carlo 法和 Black–Scholes 公式给同一份欧式看涨期权定价，并与 12 月 4 日的实际收盘价比对。
category: 金融
series: quantitative-practice
seriesOrder: 1
tags: [期权定价, Monte Carlo, 波动率]
lang: zh_CN
draft: false
---

估值日为 2026 年 11 月 4 日，到期日为 2026 年 12 月 4 日。标的为 NVIDIA 普通股（NASDAQ: NVDA），股价与期权价格均以美元/股计。

## 数据与参数估计

取 2025 年 11 月 4 日至 2026 年 11 月 4 日的 252 个交易日收盘价，按美分取整。相邻两天的收盘价给出一个对数收益率，样本共含 251 个收益率，收益不含现金股息。估值日之后的收盘价仅用于检验。

用当天收盘价除以前一天的收盘价，再取自然对数，得到日对数收益率。对这 251 个观测值计算样本均值和样本标准差。

$$
u_i=\ln\frac{S_i}{S_{i-1}},\qquad
\bar u=\frac{1}{n}\sum_{i=1}^{n}u_i=0.0029\%.
$$

$$
s_u=\sqrt{\frac{1}{n-1}\sum_{i=1}^{n}(u_i-\bar u)^2}=2.3453\%.
$$

以年为时间单位，假设股价服从几何布朗运动。下式中的 μ 为股价漂移率，σ 为波动率，W 为标准布朗运动。

$$
\mathrm dS_t=\mu S_t\,\mathrm dt+\sigma S_t\,\mathrm dW_t.
$$

对股价取自然对数时，一阶导数为股价的倒数，二阶导数为股价平方倒数的负值。股价随机项的二次变差给出伊藤公式中的修正项。

$$
(\mathrm dS_t)^2=\sigma^2 S_t^2\,\mathrm dt,\qquad
\mathrm d\ln S_t
=\frac{\mathrm dS_t}{S_t}-\frac{(\mathrm dS_t)^2}{2S_t^2}
=\left(\mu-\frac{\sigma^2}{2}\right)\mathrm dt+\sigma\,\mathrm dW_t.
$$

将上式积分一年，再取期望。布朗运动增量的期望为零，所得一年期对数收益率及其期望为

$$
\ln\frac{S_{t+1}}{S_t}
=\mu-\frac{\sigma^2}{2}+\sigma(W_{t+1}-W_t),\qquad
\mathbb E\!\left[\ln\frac{S_{t+1}}{S_t}\right]=\mu-\frac{\sigma^2}{2}.
$$

每日对数收益率可以相加。按每年 252 个交易日折算，年期望对数收益率的估计值约为 0.725%。加回半个年化方差，即得股价漂移率。

$$
\hat\sigma=\sqrt{252}\,s_u=37.23\%,\qquad
\hat\mu=252\bar u+\frac{\hat\sigma^2}{2}=7.66\%.
$$

## 现实概率下的股价模拟

11 月 4 日，NVIDIA 收于 200.13 美元。以该价格为起点，按历史样本估计的漂移率和波动率，模拟随后 21 个交易日的股价。每条路径每天独立抽取一个标准正态随机数，按下式更新股价。

$$
\Delta t=\frac{1}{252},\qquad Z_j\sim N(0,1).
$$

$$
S_{j+1}=S_j\exp\!\left[\left(\hat\mu-\frac{\hat\sigma^2}{2}\right)\Delta t
+\hat\sigma\sqrt{\Delta t}\,Z_j\right].
$$

![NVIDIA 2026 年 11 月 4 日至 12 月 4 日的股价路径](./assets/nvda-paths-20261104-20261204.png)

图 1 中，灰线为前 5 条模拟路径，橙色虚线为 100 条路径的逐日均值，蓝色实线为实际收盘价。

12 月 4 日，100 条路径的期末均价为 202.26 美元，实际收盘价为 138.81 美元。模拟均值高出 63.45 美元，以实际收盘价为分母计算的相对误差为 45.71%。同一模型下的理论均值为

$$
\mathbb E[S_{21}]=200.13\exp\!\left(\hat\mu\,\frac{21}{252}\right)=201.41\ \text{美元}.
$$

模拟均值与理论均值相差 0.85 美元。按估计参数计算，期末股价的第 2.5 和第 97.5 百分位数分别为 162.22 和 247.20 美元。检验期内股价下跌 30.64%，实际收盘价低于模型中央 95% 区间的下限。

## 风险中性定价

设一份 12 月 4 日到期、行权价为 190 美元的欧式看涨期权，持有人仅能在到期日行权。估值日至到期日共 30 个自然日，定价期限取 30/365 年。按课程模型忽略股息。NVIDIA 在检验期内于 12 月 2 日每股除息 0.25 美元，这一简化会使看涨期权估价略高。

以估值日美国财政部一个月期国债平价收益率近似同期限美元无风险收益率。年化报价 y 为 4.01%，按半年复利换算为连续复利年利率。

$$
r=2\ln(1+y/2)=3.9703\%.
$$

风险中性概率下的股价漂移率取 r，波动率沿用历史估计值 37.23%。这份合约的支付只取决于到期股价，每次模拟可直接抽取一个终值。

$$
S_T^{(i)}=S_0\exp\!\left[\left(r-\frac{\hat\sigma^2}{2}\right)T
+\hat\sigma\sqrt{T}\,Z_i\right],\qquad Z_i\overset{\mathrm{iid}}{\sim}N(0,1).
$$

到期股价超过行权价 K 时，持有人取得两者之差，其余情形支付为零。每次支付折现后取样本均值，得到期权在 11 月 4 日的估价。

$$
X_i=e^{-rT}\max(S_T^{(i)}-K,0),\qquad
\widehat C_0=\frac{1}{N}\sum_{i=1}^{N}X_i.
$$

10 万次独立抽样中，单次折现支付的样本标准差为 16.63 美元。样本均值的标准误和估价的近似 95% 置信区间分别为

$$
\mathrm{SE}(\widehat C_0)=\frac{s_X}{\sqrt N},\qquad
\widehat C_0\pm1.96\,\mathrm{SE}(\widehat C_0).
$$

表 1 列出期权的期初估价及抽样误差，金额单位为美元/股。

| 项目 | 数值 |
|---|---:|
| Monte Carlo 估价 | 14.7893 |
| 标准误 | 0.0526 |
| 估价的 95% 置信区间 | 14.6862 至 14.8923 |
| Black–Scholes 解析价格 | 14.7468 |

相同参数下，Black–Scholes 公式给出欧式看涨期权的解析价格。Φ 为标准正态分布函数。

$$
C_0=S_0\Phi(d_1)-Ke^{-rT}\Phi(d_2).
$$

$$
d_1=\frac{\ln(S_0/K)+(r+\hat\sigma^2/2)T}{\hat\sigma\sqrt T},\qquad
d_2=d_1-\hat\sigma\sqrt T.
$$

Monte Carlo 估价比解析价格高 0.0425 美元，约为 0.81 个标准误。表中置信区间只反映给定参数下的抽样误差。12 月 4 日实际收盘价为 138.81 美元，低于 190 美元的行权价，合约到期支付为零。

## 数据来源

股价取自 NVDA 历史行情的日收盘价字段 Close。[Yahoo Finance 历史行情](https://finance.yahoo.com/quote/NVDA/history/)

利率取自 2026 年 11 月 4 日美国财政部每日国债平价收益率曲线的 1 Mo 栏。[美国财政部 2026 年 11 月数据](https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve&field_tdr_date_value_month=202611)

## 附录　Monte Carlo 模拟的核心代码

以下两段摘自实验脚本 `simulate.py`。价格以美元/股计，利率、漂移率和波动率均已年化。

### 现实概率下的 100 条股价路径

每条路径从估值日收盘价 `spot` 出发，按历史漂移率 `mu` 和波动率 `sigma` 逐日更新，`steps` 为 21。

```python
rng = random.Random(3101)
paths = []
for i in range(100):
    path = [spot]
    for j in range(steps):
        shock = rng.gauss(0, 1)
        path.append(path[-1] * math.exp((mu - sigma**2 / 2) / 252 + sigma / math.sqrt(252) * shock))
    paths.append(path)
```

### 风险中性概率下的 10 万次期权支付

`term` 为按自然日折算的剩余年数，`rate` 为连续复利无风险年利率。`values` 保存每次模拟的折现支付，其均值 `price` 为估值日的期权价格估计值。

```python
term = (datetime.fromisoformat(expiry) - datetime.fromisoformat(valuation)).days / 365
rng = random.Random(3102)
discount = math.exp(-rate * term)
values = []
for i in range(100_000):
    z = rng.gauss(0, 1)
    terminal = spot * math.exp((rate - sigma**2 / 2) * term + sigma * math.sqrt(term) * z)
    values.append(discount * max(terminal - strike, 0))
price = mean(values)
se = stdev(values) / math.sqrt(len(values))
```
