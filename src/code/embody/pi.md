---
icon: pipi2
---

# pi

> - 2026.8，去上海见 absx 的时候，还在跟他说 pi05 的底层原理，很自豪的跟他说我要去 jd 做这个方向上的研究，那个时候一切都还欣欣向荣市场还很有希望。
> - 2026.12，四个月过去，skidive、GPT-ada 的相继推出， pi 已经成为具身行业的淘汰品了

## 问题

抛开众所周知的 **zero-shot 泛化能力差**和对数据依赖极高的众所周知的缺点不说，我们测下来发现了这些问题

- pi05 的视觉捷径和依赖极其严重，就算在 pi05 里面加入等量的反事实数据，pi05 依旧是看啥抓啥，很难有语言的 following 能力
- 应该是 pi05 在训练的时候已经把 VLM 的语义理解能力训崩了，**因为 pi 在训练的时候并没有加入足够的 CoT 监督**，我们用同样的反事实数据换到 ERVLA 上面做训练，发现就能有相当好的语言跟随。原因应该在于，ERVLA 无论是 backbone（Qwen 3.5）还是预训练过程，都加入了相当多的预训练语料，保证了 VLM 具有一定的语义理解能力，能听语言的话 !!（pi 完全就是看到啥就抓啥……）!!

## 八股

> 当时准备面试时记录的八股，贴在这了

### pi 系列

#### 论文

- [pi0](https://arxiv.org/html/2410.24164v1)
- [pi0.5](https://arxiv.org/abs/2504.16054)
- [pi0.6](https://arxiv.org/abs/2511.14759)
- [pi0.7](https://arxiv.org/abs/2604.15483)
- [pi1](https://www.pi.website/blog/pi1)

#### 简述

- pi0.5 和 pi0 的主要区别
    1. $\tau$ 的注入方式不一致
        1. pi0 的 tau 是通过三层 MLP 压缩成一个 embedding 向量后，拼在 action token 后面作为一个输入给到 action expert 的
        2. pi0.5 的 tau 是注入到 action expert 的每一层的 RMSNorm 中，来调制每一层归一化输出的
    2. state token 的处理方式不一样
        1. pi0 的 state token 是交给 action expert 去处理的，到动作预测阶段才融合
        2. pi0.5 的 state token 是做了离散化之后，连接在 language token 后面一起注入给 VLM 的，在 VLM 里面就已经融合了，而不是注入 action expert，这让 KV cache 里面就包含了机器人本体的状态信息，图像、语言和状态之间可以做双向的 attention
    3. 知识隔离（见后文）
- pi0.5 的 tau 具体是怎么调制 RMSNorm 输出的
    1. tau 需要先编码成一个正余弦向量， $e_{\tau}=[sin(\omega_1 \tau), \ldots, sin(\omega_d \tau), cos(\omega_1 \tau), \ldots, cos(\omega_d \tau)]$
    2. 然后过两层 MLP 得到一个 embedding 向量 $c_{\tau} = SiLu(W_2 SiLu(W_1 e_{\tau}))$
    3. 将 $c_\tau$ 编码成三个向量： $[s_\tau, b_\tau, g_\tau] = W_{mod}c_{\tau}$
    4. 原来的 RMSNorm 输出 $RMSNorm(h) = \frac{h}{\sqrt{mean(h^2)+\epsilon}}$,但是 pi0.5 里面还把最后的这个输出改成了：$\hat{h} = (1+s_\tau)\odot RMSNorm(h)+b_{\tau}$
    5. 最后的输出是 $g_\tau \odot F(\hat{h})$，F 指的是前向传播层 or 注意力机制的输出层
    6. 每个层都会有自己的 $W_{mod}$，所以在同一个 $\tau$ 下，依旧可以产生不同的调制效果
- pi0.6
    - 为了这个 flow matching，绕了一个大弯来做 VLA 的强化学习。
    - 关键的点提出了 ReCap 的强化学习框架，主要维护一个 value model 为机器人的轨迹打分，将此作为优势函数去调控 fm 的动作生成
    - 后续由于 GPT 的出现，打分这个事不再需要维护一个 value model 了，而是直接让 astra 输出连续的轨迹得分
- pi0.7
    - pi 团队最后还是把世界模型加进去了
    - 但是我们自己尝试复刻了一下，用 cosmos3 作为视频生成模型，会发现世界模型只会生成见过的图像，语言 follow 能力比 pi 本身 backbone 都还低，加入世界模型后反而让模型的语言遵循能力降低
- pi1
    > 简单写写，都是过去式了
    - 在 skydive 发布的第二天，pi 团队紧急放出 pi1，VLA 最后的绝唱
    - 实验结果看下来，任务成功率都打不过基模的能力，pi1 把前面的 5，6，7 提取出来的经验做了一个集大成：同时在 backbone 里预测未来视频流、预测轨迹优劣，把 Recap 里的优势函数换成连续值、换 Backbone 从零训 ViT，看到了很多想法的影子
    - 但是整篇文章都在体现：泛化能力打不过基模、成功率打不过基模、只能衡量任务执行速度，比基模快了数十倍~~（VLA 仅存的一点优势了）~~。

### pi05 论文 breakdown

- 不像是 LLM 里面使用因果关系 attention，这边用的是双向注意力机制
- 机器人的本体状态是被离散化，然后注入到语言 token 后边当作一个 token 输入给 VLM 的，细节见论文附件 E
- action 的预测，不仅使用了 FAST 的 tokenization，还使用了速度场的迭代积分
    - noisy action -> 一层线性投影 -> transformer embedding -> action expert -> action token -> 线性投影 -> 速度场 -> ODE 积分 -> 干净的动作
- 整个模型的损失函数，包含了输出 token 和真实值的交叉熵，还有一个 flow matching 的损失项，FM 损失项在预训练的时候不加入，后训练动作头才加入
    - 这个损失函数能方便地跨多模态数据，在交叉熵上做掩码就行。诸如：只有文本和图像标注数据；只有图像文本和动作数据；有语言图像文本和动作数据
- 模型预训练的时候用了很多种数据：移动机械臂、非移动机械臂、跨具身的实验室数据、子任务预测标签、互联网数据标签
- fast action token 和连续的 action 序列之间有严格的 attention mask，二者之间无法互相交互，避免信息泄漏
- noisy action 是直接通过线性层投影得到 embedding token 输入给 action expert 的
- embedding token 宽度：
    - prefix: 2048
    - suffix: 1024
- pi0.5 中，VLA 给 action expert 的输入是什么
    1. 是一个 action token，这个 token 通过一个 decoder 解码成动作序列输入给 action expert，action expert 输出速度场，再通过 flow matching 对这个 action token 解码出的 noisy actions 做 ODE 的步进积分拿到干净的动作
    2. 这里面的 tau 的注入方式和 pi0 是不一样的，pi0.5 是这样：注意力结构的层级和 VLM 是对齐的，而 action expert 的每一层 attention 都能拿到 VLM 对应层的 KV cache，这个会包含在模型的推理 train 过程中，子任务等信息其实已经在 KV cache 里面被包含了。然后再加上 tau 的注入调制（这一点上面已经提到过了），就可以让 action expert 在每一层的注意力机制中都能感知到子任务信息和 tau 信息，从而更好地预测动作。
- 知识隔离（Knowledge Insulation）
    - 我们在微调 VLA 网络的时候，用 FAST tokenization 的 discreted action token 去微调 VLM，而不是直接用 action expert 的 loss gradient 去微调 VLM，这样连续动作和离散动作的知识就被隔离开了，避免灾难性遗忘。动作专家的梯度不会流向 VLM
    - 本身 VLM 就适合 token 的自回归预测，直接用 action token 去做 VLM 的训练，能够让 VLM 学习到的信息不包含 action expert 初始权重的干扰
    - 方便训练的时候把没有 action 的数据库，即：一般视觉语言数据加进来
- FAST Tokenization **（动作归一化+DCT 频域特征提取+量化频率系数+BPE 压缩 token 长度）**
    - 动作归一化：用分数归一化，消除量纲影响，统一至[-1, 1]区间
    - DCT 离散余弦变换，把每一个关节的动作在时序上做频域变换，得到低频特征
    - 量化频率系数：缩放后四舍五入，然后再 Flatten 展开
    - BPE 压缩整数序列：压缩整数 token 序列里的常见片段，把较长的整数序列变成更短的 dense token 序列
- attention mask
    - VLM 部分：因果 / AR，用于 text token 和 FAST action token 的 NTP
    - Action Expert 内部：双向，因为它一次处理整个 noisy action chunk
    - Action Expert -> VLM KV：单向读取，类似 cross-attention；前向能看，反向梯度断开

### 遥操细节

- 现在遥操的实机设备？
    - 第一版用 manus 手套+腕部 tracker；手部关键点+腕部 ee 重映射到机械臂+sharpa 上；好处是可以做手部高自由度映射。缺点是腕部 tracker 不稳定，而且腕部活动比较受限（人手要跟着机器一起 1:1 地转）
    - 另一个方案是用 VR quest 手柄做腕部的增量式 ee。相当于手柄有一个按钮，按下时把 ee 的增量变化映射到机械臂。这样就不用受限在人手的活动范围了，而且可以稳定在某一个位置

### 杂

- 原子技能怎么解决技能切换时动作衔接的问题
    - 调整 - 中间策略
    - 面向遥操的设计，对中间过程的衔接依赖弱，最后应该是通过示教数据来蒸馏到一个大的模型里面，后面的动作头应该要做 RTC 的优化来保证实时性
- 普适意义上，action chunk 的衔接问题（异步推理 + REACT）
    - 异步推理（RTC）：
        1. 分为 training RTC 和 inference RTC 这两个论文
        2. inference RTC：在训练的时候正常做同步训练，而在推理的时候做异步推理。推理的时间大概要花 d 步 action chunk 的时间，这 d 步有已经将要执行的动作 chunk，而推理 RTC 在输出速度场后，会拿这 d 步将要执行的动作做一次 **vjp 伪逆修正**，保证 RTC 去噪后的动作是能够和这 d 步 chunk 衔接的上的
            > VJP 伪逆修正：假设我们有 $a=f(x)$，而我们希望有：$a_{new}=a_{old}=f(x+\Delta x)$，等号右边可以写成：$f(x+\Delta x)=f(x)+\Delta x \cdot \frac{\partial f(x)}{\partial x}$，而实际上 $a_{new}$ 与 $a_{old}$ 是有误差的，满足： $e = a_{new} - a_{old}$，所以我需要找到一个 $\Delta x$，使得 $J \Delta x = e$，则 $\Delta x = J^{-1} e$，这个就是伪逆修正， $J^{-1}$ 叫做伪逆矩阵
        3. training RTC：在训练的时候就把 RTC 的过程加进去，即：异步推理的时候，把由于推理延迟造成的这段将要执行的 action chunk 作为固定输入，在已知这个 action chunk 输入的条件下去预测之后的 action chunk 分布。这样就把推理式优化程序转变为了一个在流匹配训练过程中被学习到的条件生成问题。训练时候做了一个优化，去噪时，推理时间的 d 步前缀动作 chunk 的 tau 会设置为 1，而 loss 会根据这个掩码，忽略这些前缀位置，效果比 inference 的好
        4. 依旧存在观测新鲜度和动作连续性的 trade-off，短 chunk 的输入更新快，但是动作抖动大；长 chunk 的输入更新慢，但是动作连续性佳
    - REACT——改进方法，滚动降噪
- 早期 OpenVLA 了解
    - 没有动作头的训练，而是通过 LLM 自回归生成 action token，再解码回动作序列
    - 两个视觉编码器：DINOv2 + SigLIP，前者提取空间、形状、位置等视觉特征，后者提取图像和文字语义对应的特征
    - 缺点：直接用机器人的数据去重新覆盖互联网学习到的语言 knowledge，会导致灾难性遗忘，模型退化很快
- action token 和连续 action 的区别
    - 长的 token 序列做自回归时间太慢
    - 把 action 分桶，会导致存在误差和信息损失
- ACT 工作
    - 提出了 action chunk 的概念，这个其实也解决了非马尔可夫性质的问题
    - RTC：每一个时间步都重新推理，生成动作块，动作块的重叠部分采用指数加权平均
    - CVAE：条件 VAE，编码器只输入当前关节位置+示教数据序列，解码器输入 image，关节位置和隐变量，输出是 action chunk。重构损失采用 L1 损失（更适配精细动作的建模）+KL 散度损失（正则化，让隐变量的分布更加贴合高斯先验）
- 注意力机制中为什么要除以 $\sqrt{d_k}$
    - 避免 QK 乘积数值过大，避免 softmax 饱和导致的梯度消失，让训练更稳定
- pi05 全量微调的 loss 函数？
    - 依旧是 flow matching 的速度场损失函数，L2
    - RL 接管的手部 action 数据依旧参与损失函数计算，我们发现如果把 RL 接管的手部 action 数据去掉，成功率会下降，原因在两方面：1. 去掉这部分数据后，本身可用于训练的数据就少了，分布变窄；2. action chunk 里的 attention 是双向的，前面的 action 能够看到后面的 action，所以在 skill 做切换的环节，如果不对手内动作加以约束，这部分动作污染会反过来影响到启动 skill 前的 action 序列，导致任务的失败
- 有关触觉注入的思考
    - 触觉开启的时机，门控，如果一直开着触觉的话，其实模型很难聚焦到滑移、偏转动作的关键特征上
    - 触觉的注入机制，如何发挥作用，VQ-VAE or sth else
    - 如何做到及时响应，触觉这种高频信息应该是用于及时快速反馈系统出现的问题，比如滑移、偏转等，应该关注如何实时修正动作。

### RL

- KL loss 的计算方式

用来衡量两个概率分布之间的相似性，两个概率分布越相近，KL 散度越小。计算方式是： $D_{KL}(P||Q) = \sum P(x) \log \frac{P(x)}{Q(x)} = E_{x\sim P(x)}[\log \frac{P(x)}{Q(x)}]$

- 重要性采样

$E_{x\sim P(x)}[f(x)] = E_{x\sim Q(x)}[f(x) \frac{P(x)}{Q(x)}]$ 重要性采样能够把一个均值的计算转化成采样另一个分布来计算均值，然后乘上一个重要性采样权重。重要性采样的原因不是因为原来 P 的分布不可知，而是因为 P 的分布太复杂，采样出来的数据有很大的方差，导致均值的计算很不稳定，而 Q 是一个比较简单的分布，采样出来的数据方差很小，能够稳定估计均值。

## 面经

### 超维动力

有几个问题我觉得还是问的有水平的

1. 他说你为什么用 VLA 而不用 VLM，貌似用 VLA 做这种 pick and place 有点太杀鸡用牛刀了（直接没答上来）
   然后他们看出来了我们是抄的 sharpa 那篇工作，直接点出来了，说你们是不是照着 sharpa 削苹果的工作做的，我说是是是

> 其一是，modeVLA 工作本身不开源，实习生如果能复现出来这个工作其实是挺有含金量的了，另外，现在用 VLA 做 pick and place 任务才是主流，VLM 太重了，且工作性质类似于 underwater VLA

2. 衔接的问题，他说如果你有 100 个原子技能，那你还是用这种索引的方式去调吗，那动作的衔接你们怎么考虑？包括如果索引到 100 你们能否保证 action 就这么准确地选到技能，如果出错了怎么办

> 关于 100 个原子技能这个点，这样答：
>
> 现在我们是受制于资源和数据量，所以参考 modeVLA 来调用原子 skill 的方法。但是我们原子技能最大的意义是服务于数采阶段，因为这些灵巧操作目前对于数采的要求和成本是非常高的，而利用 RL 原子技能可以非常高效的完成数据采集。如果后期能够形成足够多的原子技能数据库，最好的方案肯定是直接蒸馏到一个大一统的 VLA 或 WAM 里面去。现阶段这个方案更多的是验证这条链路的可行性
>
> 不过蒸馏到 VLA 里面存在问题，目前 RL 原子技能需要 30Hz 的高频闭环观测才能实现。后期蒸馏到 VLA，需要做一些实时性方面的优化，对齐这种高频响应来支撑灵巧操作。（顺着可以提一下 react 那个工作）

有关原子技能选择出错的事：

> 我们后面考虑去加大各个原子技能之间选择的 condition gap，目前的想法是通过 prompt 去做区分，比如抓个橙子、或者拧灯泡，他们天然地就具有一个区分的特性；另外一个想法是把感知里面的一路相机空出来，给里面输入一张我们需要使用物品的图片，这样也能加大这个 gap

有关调整任务：加中间段的原子技能，诸如调整转向之类的

3. 那个点出来我们抄 sharpa 的人提了一个点，用残差 RL 的视角去解决这个原子技能的问题

### 新智具身

1. 终于问了 pi0 和 pi05 的区别，正常答了一下
2. 他说为什么你们的 pi05 输入是直接用的 joint，pi0 的官方操作是用的 EF 的 6D 位姿，然后通过 IK 解算关节位置，你们直接用 joint 是有什么考量吗？（答：没考虑那么多直接用的哈哈哈哈）
3. 触觉信息在 VLA 里面是高频但是冗余的，你觉得在整个 VLA 里面应该怎么融入触觉的信息，有没有什么想法或者方案（这个是我提了 T-Rex 之后他问的问题，然后我就没拿 T-Rex 那个方案了，现编了一个，说可以考虑一下 pi0-FAST 的工作，FAST 是在频域上做处理，然后把频域信息去做 token embedding，手内操作的话很多都是具有周期性的，从频域的角度去拿信息或许会有效一点）
