---
icon: code
---

# 具身

## 采训推 infra

![采训推 infra 示意图](/images/pasted-image-20261230-134338-591-1d7b33.png)

> 很工程的事情，但是一套数据闭环管线确实是能切实提效的

- 数据平台标准化
- 训练平台标准化
- 评测平台标准化->跨本体的模型评测

![数据闭环验证](/images/pasted-image-20261230-134546-194-a9c930.png)

## VLA / WAM

- [pi 系列](./pi.md)
    > 已经是过去式了
- CoT-VLA(**ERVLA 为首**)
- Ora [repo](https://github.com/ora-omni/ora-omni.github.io) [web](https://ora-omni.github.io/)

## RUA （Robot Use Agent）

- GPT 6 Astra 发布后，RUA 重新火了一波
    > **个人评价**：效率太低了，最后落地肯定还是得靠 VLA or WAM，且完全依靠基模的能力，能力不在公司自己手上，而且最终 harness 一定会被基模吞掉。应该只是过渡期的权宜之策，会有更强大的解决方案

### 前期

> 淹没在历史的车辙印里咯

- Agent as Policy（[ASPIRE](https://arxiv.org/abs/2607.00272)）
- Code as Policy
- Hybrid Policy

### 后期

- [PEAR](https://arxiv.org/abs/2611.18562)、[Neso](https://arxiv.org/abs/2612.02557)、[Fast-RUA](https://arxiv.org/abs/2612.06021) 的 sim-to-real RL 后训练方案
- Skydive（全双工方案）
    - 一出来的时候所有人都懵了，认为 CUA 被解决 RUA 也是马上要来的事，社媒也把 Skydive 吹的天花乱坠的，但是实际测下来实在是一般。
    - Skydive 的语义理解能力很强，但是空间能力很差。而且实际操作也没有官方所述提高十余倍
- [GPT-Ada](https://openai.com/zh-Hans-CN/index/gpt-ada-physics/)
    - Openai 推出的具身模型（据说还有其他能力）
    - 官网 demo 演示视频用了动态的加速倍率，把 thinking 慢的地方设置高倍加速，动作快的地方原速播放，能想出这法子的也是神人
