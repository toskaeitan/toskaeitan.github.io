---
published: 2026-12-20T07:57:38+08:00
tags: [期权定价, 波动率]
draft: false
---

刚写完[那篇 Vega](/posts/bsm-vega-mean-reversion/)，又在一道对冲题上卡了一会儿。用同一个波动率，拿同一期限的两份期权[对冲 Gamma 和 Vega](/posts/gamma-vega-hedging/)，算到最后，矩阵第二行居然是第一行的 500 倍。翻到 [Castagna 和 Mercurio 的论文](https://www.deriscope.com/docs/The_Vanna_Volga_method_for_implied_volatilities_Castagna_Mercurio_2007.pdf)，也是同一期限，人家却能用三个执行价解三个未知数。回头一看，原来他们配的是 Vega、Vanna 和 Volga。

上次只画了一天的[沪深300波动率曲面](/posts/csi300-volatility-surface/)。接下来想找两天的报价，把图叠起来看看。以前我总觉得左边高就是大家买 Put 避险。先拿同一个执行价的 Call 和 Put 对一下，再跟着 [Derman](https://emanuelderman.com/wp-content/uploads/1999/03/risk-regimes_of_volatility.pdf) 换个横轴，试试 Sticky Strike 和 Sticky Delta。

再照 Castagna 的方法，用三个报价推第四个，看能差多少。

模型先学 [Heston](https://doi.org/10.1093/rfs/6.2.327)，上次为了算均值回归把随机项去掉了，这次把它加回来。然后拿 [SABR](https://mobile.next-finance.net/IMG/pdf/pdf_SABR.pdf) 也拟合一下同一条微笑。今天拟合得更好，明天拿它的 Delta 对冲，误差未必更小。这个得算算。

再往后读 [Bergomi](https://www.lorenzobergomi.com/_files/ugd/c4ff5c_9748846043a64f0db20d069e4c5484b5.pdf)，把三个月的总方差拆成头一个月和后两个月。最后看 Ravagli 写的 [Volga](https://www.risk.net/ja/node/2437085) 和 [Vanna](https://www.risk.net/cutting-edge/7959625/harvesting-the-fx-skew-premium)，试着把做完对冲以后每天的盈亏一笔笔算出来。
