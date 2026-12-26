---
icon: diary
toc:
  levels: [2, 2]
---

# 论文

## 读论文需要关注的点

> 读论文读多了发现很多点对于不同的论文是一样的，而且是可以形成一个工作流的，特此归纳

1. **模型架构**：现在的 VLA 和 RUA 论文，其实在架构上都是通的，基本上都是围绕 pi05 / qwen3.5-4B / Astra 为核心搭建 pipeline / 打补丁，所以这块其实关心的东西反倒是最少的（顶尖的论文除外）
2. **数据**
    1. 训练使用的数据量
    2. 数据是否开放
    3. 如何构建的数据
    4. 数据如何在训练时使用（监督信号怎么构建）
3. **实验结果**
    1. 仿真中的成功率如何（主要看用了哪些 benchmark）
    2. benchmark 中是和哪些工作相比较的
    3. 真机的成功率如何
4. **模型**
    1. 模型推理的延迟
    2. 模型的参数量
    3. 模型训练需要多少张卡
    4. 论文的工作做了全量微调还是 lora
    5. 训练分几个阶段
    6. 模型的输入和输出分别是？
5. **Harness**：Agent 论文需要关注 Harness 的使用
    1. 用了哪套 Harness（Codex / 自研 / 无 Harness）
    2. 上下文管理是如何优化的
6. **关于开源**
    1. 模型权重 / 数据集 / 代码 是否开源

## 大仿真时代

> 在 jd 最后的半个月打算看看仿真的并行

<!-- more -->

<paperTable>

<template #embodied-smith>

<!-- @include: ./sim/EmbodiedSmith.md -->

</template>

<template #robo-code-verse>

<!-- @include: ./sim/RoboCodeVerse.md -->

</template>

<template #real2worlds2real>

<!-- @include: ./sim/Real2Worlds2Real.md -->

</template>

</paperTable>

沉淀：

- 并行仿真大概分为 3 部分：资产生成、仿真随机化、轨迹生成
- 资产生成：资产 USD 建模生成、场景自动排布
- 仿真随机化
- 轨迹生成
