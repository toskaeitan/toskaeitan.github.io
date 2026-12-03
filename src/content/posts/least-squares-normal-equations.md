---
title: 矩阵求导规则与最小二乘
published: 2026-12-03
publishedAt: 2026-12-03T17:03:30+08:00
description: 标量函数的列梯度、雅可比矩阵与五条矩阵求导规则，以及样本按列时最小二乘估计量的两种推导。
category: 数学
tags: [线性代数, 矩阵求导, 最优化, 计量经济学]
lang: zh_CN
draft: false
series: applied-linear-algebra
seriesOrder: 1
---

无常数项回归的残差平方和是标量，待估系数组成一个列向量。求残差平方和对系数的梯度，可以直接使用矩阵求导规则，不必逐个样本展开求和。

## 一、向量与矩阵的记号

本篇只讨论实数。向量默认写成列向量；矩阵元素的下标按“左行、右列”理解：

$$
x=\begin{pmatrix}x_1\\x_2\\\vdots\\x_p\end{pmatrix}\in\mathbb R^{p\times1},
\qquad
x^{\mathrm{T}}=(x_1,x_2,\ldots,x_p).
$$

对向量 x 求导时，其他固定的向量、矩阵都视为常数。

例如，对系数向量求导时，样本数据 X、Y 固定；对投资组合权重求导时，已给定的预期收益和协方差矩阵固定。

### 样本按列排列

每个样本占 X 的一列，每个解释变量占一行：

$$
x_i=(X_{1i},\ldots,X_{ki})^{\mathrm{T}},\qquad
X=(x_1,\ldots,x_n)\in\mathbb R^{k\times n}.
$$

因此模型写成：

$$
Y=X^{\mathrm{T}}\beta+\mu.
$$

很多教材与软件把每个样本排成一行，设计矩阵正好是这里的转置。**两种排列都可以，但模型和求导公式必须整套配合，不能只把“行”改成“列”。**

## 二、列梯度与雅可比矩阵

### 1. 标量函数的列梯度

若 f 是一个实数，x 有 p 个分量，则定义：

$$
\nabla_x f=
\begin{pmatrix}
\dfrac{\partial f}{\partial x_1}\\[4pt]
\dfrac{\partial f}{\partial x_2}\\
\vdots\\
\dfrac{\partial f}{\partial x_p}
\end{pmatrix}
\in\mathbb R^{p\times1}.
$$

它表示沿每个坐标方向改变 x 时，f 如何变化。定义中列出偏导数，不等于实际计算时必须逐项展开；实际可以直接使用下面的矩阵规则。

有的资料把标量对向量的导数写成行向量。本文采用列梯度。比较两个结果时，应先核对梯度的排列约定。

### 2. 向量函数的雅可比矩阵

若输出 z 有 m 个分量、输入 x 有 p 个分量，则雅可比矩阵有 m 行、p 列：行对应输出，列对应输入。

$$
J_{z,x}=\left[\frac{\partial z_i}{\partial x_j}\right]_{m\times p}.
$$

例如 z 是 x 的线性变换：

$$
z=Ax+b
\quad\Longrightarrow\quad
J_{z,x}=A.
$$

这里的雅可比矩阵与前面的列梯度不是同一形状约定。将标量视作只有一个分量的输出时，它的雅可比是一行，等于列梯度的转置。

## 三、常用求导规则

以下 a、A、B、C、b 均不随 x 变化。公式用列梯度约定。

### 规则 1：常数、求和与常数倍

$$
\nabla_x c=0,
$$

$$
\nabla_x\{af(x)+bg(x)\}
=a\nabla_x f(x)+b\nabla_x g(x).
$$

第二式中的 a、b 是固定的标量。这与普通求导的线性规则相同。

### 规则 2：线性型

对固定的 p 维列向量 a：

$$
\boxed{\nabla_x(a^{\mathrm{T}}x)=a.}
$$

因为标量转置后不变，两个内积写法等价：

$$
a^{\mathrm{T}}x=x^{\mathrm{T}}a,
\qquad
\nabla_x(x^{\mathrm{T}}a)=a.
$$

例：若 a 的两个分量为 2、3，则函数为两个变量的线性组合，梯度为：

$$
f(x)=2x_1+3x_2,
\qquad
\nabla_x f=\begin{pmatrix}2\\3\end{pmatrix}.
$$

### 规则 3：向量自身的平方和

$$
x^{\mathrm{T}}x=x_1^2+\cdots+x_p^2,
$$

$$
\boxed{\nabla_x(x^{\mathrm{T}}x)=2x.}
$$

这是普通公式“平方求导得到两倍原变量”的向量版本。这里的平方和也叫欧氏范数的平方。

### 规则 4：一般二次型

[二次型与正定矩阵](/posts/quadratic-forms-and-curvature/)给出这类函数的对称性与最小值判断；这里先记求导规则。

A 是 p 行、p 列的固定矩阵：

$$
\boxed{\nabla_x(x^{\mathrm{T}}Ax)=(A+A^{\mathrm{T}})x.}
$$

**如果 A 对称**，才可以简化为：

$$
A=A^{\mathrm{T}}
\quad\Longrightarrow\quad
\boxed{\nabla_x(x^{\mathrm{T}}Ax)=2Ax.}
$$

若目标函数前面恰好有一个二分之一，则：

$$
\nabla_x\left(\frac12x^{\mathrm{T}}Ax\right)=Ax
\qquad\text{（A 对称）}.
$$

### 规则 5：矩阵线性型

若 a、x 为 p 维列向量，B 为 p 行、p 列的固定矩阵：

$$
\boxed{\nabla_x(a^{\mathrm{T}}Bx)=B^{\mathrm{T}}a,}
$$

$$
\boxed{\nabla_x(x^{\mathrm{T}}Ba)=Ba.}
$$

判断方法：先将整个表达式写成“某个固定列向量的转置乘 x”，再用规则 2。

例如：

$$
a^{\mathrm{T}}Bx=(B^{\mathrm{T}}a)^{\mathrm{T}}x.
$$

## 四、链式法则与残差平方和

设中间变量为：

$$
z=Ax+b,
\qquad f(x)=h(z).
$$

在列梯度约定下：

$$
\boxed{\nabla_x f=J_{z,x}^{\mathrm{T}}\nabla_z h=A^{\mathrm{T}}\nabla_z h.}
$$

先对中间变量 z 求梯度，再乘中间变换雅可比矩阵的转置。转置保证所得梯度与 x 的维度一致。

### 残差平方和的梯度

先用常见的“每个样本占一行”排列。A 有 n 行、p 列，x 有 p 个参数，b 有 n 个观测。令：

$$
r=b-Ax,
\qquad Q=r^{\mathrm{T}}r.
$$

对中间变量 r 求梯度：

$$
\nabla_r Q=2r.
$$

而 r 对 x 的雅可比矩阵为负的 A，因此：

$$
\nabla_x Q=(-A)^{\mathrm{T}}(2r)
=-2A^{\mathrm{T}}(b-Ax).
$$

得到可直接使用的公式：

$$
\boxed{\nabla_x\|b-Ax\|_2^2=2A^{\mathrm{T}}(Ax-b).}
$$

**若目标函数含二分之一，导数中的 2 就相应消失。**

## 五、样本按列时的最小二乘估计

这是[普通最小二乘法](/posts/ordinary-least-squares/)的矩阵实现：通过残差平方和的梯度构造正规方程。

把样本排成 X 的列，模型为：

$$
\underbrace{Y}_{n\times1}
=\underbrace{X^{\mathrm{T}}}_{n\times k}
\underbrace{\beta}_{k\times1}+\mu.
$$

Y、X 是数据，求导变量是系数向量。

### 方法一：残差平方和的梯度

$$
Q(\beta)=\|Y-X^{\mathrm{T}}\beta\|_2^2.
$$

将上一节公式中的 A 换成这里的 X 的转置，直接得到：

$$
\boxed{\nabla_\beta Q=-2X(Y-X^{\mathrm{T}}\beta).}
$$

### 方法二：展开二次型

只在矩阵层面展开，不展开各个样本：

$$
Q(\beta)
=Y^{\mathrm{T}}Y-2\beta^{\mathrm{T}}XY
+\beta^{\mathrm{T}}XX^{\mathrm{T}}\beta.
$$

三项依次是常数、线性型、二次型；二次型中的矩阵是对称的。因此：

$$
\nabla_\beta Q=0-2XY+2XX^{\mathrm{T}}\beta.
$$

整理后即为方法一所得的梯度。

### 正规方程与估计量

$$
XX^{\mathrm{T}}\widehat\beta=XY.
$$

若 X 满行秩，左侧矩阵可逆：

$$
\boxed{\widehat\beta=(XX^{\mathrm{T}})^{-1}XY.}
$$

之所以“求导为零”在这里能找到最小值，是因为该目标函数是凸二次函数。其海森矩阵，即二阶偏导数组成的矩阵，为：

$$
\nabla_\beta^2Q=2XX^{\mathrm{T}}.
$$

满行秩时它正定，所以最小值唯一。为什么格拉姆矩阵正定，见[二次型与正定矩阵](/posts/quadratic-forms-and-curvature/)。一般函数仅有导数为零，不一定就是最小值。

## 六、二次型求导的微分推导

dx 表示对 x 作一个很小的改动，df 表示函数值对应的一阶变化。列梯度与微分的关系为：

$$
df=(\nabla_x f)^{\mathrm{T}}dx.
$$

对于固定矩阵 A，使用乘积法则：

$$
f=x^{\mathrm{T}}Ax,
\qquad
df=(dx)^{\mathrm{T}}Ax+x^{\mathrm{T}}A\,dx.
$$

第一项是标量，等于它自己的转置：

$$
(dx)^{\mathrm{T}}Ax=x^{\mathrm{T}}A^{\mathrm{T}}dx.
$$

所以：

$$
df=x^{\mathrm{T}}(A^{\mathrm{T}}+A)dx
=\big[(A+A^{\mathrm{T}})x\big]^{\mathrm{T}}dx.
$$

对照微分与列梯度的关系，即得规则 4。这是**直接在矩阵层面推导**，不必把所有下标展开。

## 七、组合方差与权重的梯度

[协方差矩阵与组合方差](/posts/covariance-and-portfolio-variance/)把单个资产的标准差扩展为多个资产共同变化下的组合风险。本节只计算风险函数对权重的梯度。

设 w 是资产权重组成的列向量，收益协方差矩阵为对称矩阵，记为大写的希腊字母西格玛。组合方差为：

$$
f(w)=w^{\mathrm{T}}\Sigma w.
$$

因为协方差矩阵对称，直接得到：

$$
\boxed{\nabla_w f=2\Sigma w.}
$$

若均值—方差目标写成：

$$
L(w)=\frac12w^{\mathrm{T}}\Sigma w-\lambda m^{\mathrm{T}}w,
$$

其中 m 是预期收益列向量，λ 是固定的权衡参数，则：

$$
\boxed{\nabla_w L=\Sigma w-\lambda m.}
$$

这里仅计算目标函数梯度。现实组合优化若有“权重之和为 1”或不允许卖空等约束，还需处理约束，不能直接把这个无约束梯度设为零就当成最终组合。

## 八、标量函数对矩阵求导

设 M、C 都是 r 行、s 列矩阵，标量函数对 M 的梯度按元素定义，形状也为 r 行、s 列：

$$
\nabla_M f=\left[\frac{\partial f}{\partial M_{ij}}\right]_{r\times s}.
$$

最直观的例子，是把矩阵每个位置的差平方后相加，即 Frobenius 范数的平方：

$$
f(M)=\|M-C\|_F^2=\sum_{i=1}^{r}\sum_{j=1}^{s}(M_{ij}-C_{ij})^2,
$$

$$
\boxed{\nabla_M f=2(M-C).}
$$

更一般地，对固定的 A、B，维度相容时：

$$
\boxed{\nabla_M\|AM-B\|_F^2=2A^{\mathrm{T}}(AM-B).}
$$

这与向量版最小二乘规则相同。矩阵函数对矩阵求导还可能涉及更高阶的对象。

## 九、求导条件与矩阵运算

1. **先明确对谁求导。** 对系数求导时，数据固定；不能把数据矩阵也当作系数的函数。
2. **导数的形状要匹配。** 标量对 p 维列向量的梯度也是 p 维列向量。
3. **不是所有二次型都直接得到两倍 A 乘 x。** 先检查 A 是否对称。
4. **转置乘积要反序。**

$$
(AB)^{\mathrm{T}}=B^{\mathrm{T}}A^{\mathrm{T}}.
$$

5. **对固定矩阵的逆，不需要求导。** OLS 对参数求导时，数据的格拉姆矩阵并不随参数变化；先求正规方程，再用逆矩阵解方程即可。
6. **矩阵除法不要照搬数字除法。** 解矩阵方程时应明确从左边还是右边乘逆矩阵。
7. **求导规则不随数据摆放自动改变。** 样本按列时，模型中要有相应的转置；Python 软件接口按行接收数据，故传入转置后的数组。
8. **区分常数项、线性型与对称二次型。** 残差平方和展开后，可以按这三类分别求导。

## 十、练习与答案

以下各题对列向量 x 求梯度，A 在题 3 中为固定对称矩阵，其他矩阵、向量均固定且维度相容。

### 练习

题 1：

$$
f(x)=3a^{\mathrm{T}}x.
$$

题 2：

$$
f(x)=\frac12x^{\mathrm{T}}x-b^{\mathrm{T}}x.
$$

题 3：

$$
f(x)=x^{\mathrm{T}}Ax-2b^{\mathrm{T}}x.
$$

题 4：

$$
f(x)=\frac12\|b-Cx\|_2^2.
$$

题 5：A 不对称时，为什么不能不加检查地使用两倍 A 乘 x？用下面的矩阵核对：

$$
A=\begin{pmatrix}2&1\\3&4\end{pmatrix},\qquad x=\begin{pmatrix}x_1\\x_2\end{pmatrix}.
$$

### 答案

题 1：

$$
\nabla_x f=3a.
$$

题 2：

$$
\nabla_x f=x-b.
$$

题 3：

$$
\nabla_x f=2Ax-2b.
$$

题 4：

$$
\nabla_x f=C^{\mathrm{T}}(Cx-b).
$$

题 5：

$$
f(x)=2x_1^2+4x_1x_2+4x_2^2,
$$

$$
\nabla_x f=\begin{pmatrix}4x_1+4x_2\\4x_1+8x_2\end{pmatrix}
=(A+A^{\mathrm{T}})x,
$$

而直接写两倍 A 乘 x 会给出不同结果，说明“对称”的前提不能省略。

## 相关概念

- [梯度与雅可比矩阵](/posts/gradients-and-jacobians/)区分标量输出与向量输出，说明行导数和列梯度的关系。
- [二次型与正定矩阵](/posts/quadratic-forms-and-curvature/)给出二次型的求导条件，以及最小值唯一的条件。
- [普通最小二乘法](/posts/ordinary-least-squares/)从残差平方和的梯度推导正规方程，并讨论无偏性和标准误。
- [协方差矩阵与组合方差](/posts/covariance-and-portfolio-variance/)以权重的二次型计算组合方差及其对权重的敏感度。
- 组合 Greeks 与头寸分析使用局部导数汇总头寸风险，还需结合波动、协方差和情景分析。
- 期权凸性涉及某个风险因子的局部曲率，多变量海森矩阵的正定性则涉及各方向的曲率。
