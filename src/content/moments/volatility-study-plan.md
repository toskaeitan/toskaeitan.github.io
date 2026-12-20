---
published: 2026-12-20T07:57:38+08:00
tags: [期权定价, 波动率]
draft: false
---

写 [Vega 那篇文章](/posts/bsm-vega-mean-reversion/)时，我一直纠结于一件事。BSM 里明明把波动率当成常数，算 Vega 时又要对它求导。想通以后，我反倒想把当时从 [Heston 模型](https://doi.org/10.1093/rfs/6.2.327) 里省掉的随机项加回来，看看它对定价有多大影响。

接下来想先找两天的 SPX 期权报价，挑一天指数跌得比较多的，和前一天比一比。就看剩余期限一个月的那条曲线，先把执行价对齐，再把 Delta 对齐。两张图放在一起，应该能看出 [Derman 写的 Sticky Strike 和 Sticky Delta](https://emanuelderman.com/wp-content/uploads/1999/03/risk-regimes_of_volatility.pdf) 哪个更接近那天的行情。

还有个小实验。把曲线上一个点的报价遮住，看看用 [Castagna 和 Mercurio 的方法](https://www.deriscope.com/docs/The_Vanna_Volga_method_for_implied_volatilities_Castagna_Mercurio_2007.pdf)，只凭另外三个点，能把它猜得多准。

模型这边，打算先过一遍 Dupire，再分别用 Heston 和 [SABR](https://mobile.next-finance.net/IMG/pdf/pdf_SABR.pdf) 拟合这条曲线。我更想知道，今天拟合得最准的那个模型，用它算出的 Delta 做对冲，第二天的盈亏会不会也更接近零。

SVI 和 SSVI 留到画整张曲面时再学。往后读 [Bergomi](https://www.lorenzobergomi.com/_files/ugd/c4ff5c_9748846043a64f0db20d069e4c5484b5.pdf) 和 Rough Bergomi，得先补一补方差互换和远期方差。Ravagli 写的 [Volga](https://www.risk.net/ja/node/2437085) 和 [Vanna](https://www.risk.net/cutting-edge/7959625/harvesting-the-fx-skew-premium) 也先记在这儿，等有了自己的对冲记录，再拿来对照着读。
