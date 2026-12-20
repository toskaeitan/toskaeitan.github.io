---
published: 2026-12-20T07:57:38+08:00
tags: [期权定价, 波动率]
draft: false
---

**接下来的学习路线 · 波动率**

1. **曲面的变化**　用相邻交易日的[沪深300期权报价](/posts/csi300-volatility-surface/)，分别按执行价和 Delta 对齐。控制剩余期限后，比较 [Sticky Strike 和 Sticky Delta](https://emanuelderman.com/wp-content/uploads/1999/03/risk-regimes_of_volatility.pdf) 对各执行价隐含波动率的预测误差。
2. **微笑插值**　按 [Castagna 和 Mercurio 的方法](https://www.deriscope.com/docs/The_Vanna_Volga_method_for_implied_volatilities_Castagna_Mercurio_2007.pdf)，用三个执行价的报价估计第四个执行价的隐含波动率，再与市场报价核对。
3. **波动率模型**　从 Dupire 局部波动率出发，接着学习 [Heston](https://doi.org/10.1093/rfs/6.2.327) 和 [SABR](https://mobile.next-finance.net/IMG/pdf/pdf_SABR.pdf)。用同一批期权比较各模型当天的拟合误差和次日的 Delta 对冲误差。
4. **曲面拟合**　用 SVI 拟合单个到期日的微笑，再用 SSVI 连接不同期限，检查蝶式套利和日历套利。
5. **远期方差**　结合方差互换学习 [Bergomi 模型](https://www.lorenzobergomi.com/_files/ugd/c4ff5c_9748846043a64f0db20d069e4c5484b5.pdf)，从一个月和三个月的总方差推算从第一个月末到第三个月末的平均远期方差。
6. **对冲后的盈亏**　读 Lorenzo Ravagli 关于 [Volga](https://www.risk.net/ja/node/2437085) 和 [Vanna](https://www.risk.net/cutting-edge/7959625/harvesting-the-fx-skew-premium) 的研究，用每日数据分解盈亏，检验波动率风险溢价。
7. **延伸阅读**　比较 Bergomi 和 Rough Bergomi 对短期限偏斜的刻画。
