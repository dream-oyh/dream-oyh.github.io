### Keypoints

1. 主要面向场景构建和简单轨迹 scale up，复杂轨迹看 [cite](./3.md)
2. 将开放式的语义结构规划与确定性的几何求解解耦 -> infra 的核心思想
3. 资产生成管线（VLM 的介入，prompt engineering）
4. 基于原子技能有向无环图（DAG）的轨迹生成和基于随机化的数据 scale up（随机化感觉效果应该一般）

### 局限

1. cuRobo 是输入当前的状态和机械臂目标状态，通过 cuRobo 规划出一条不碰撞且连续的轨迹。但是，其实他只对刚体做了处理，而且没有关心手内物体是否滑落，夹持力是否足够等问题。
2. 另外，对于关节物体的运动学约束也没有考虑，以及像类似于搅拌液体这种有轨迹约束的问题也无法建模生成

![room-level 的资产生成](/images/pasted-image-20261216-224727-160-a8a53f.png)

主要面向 room-level 的资产生成，搭建了一套从文本到仿真的资产生成管线

#### 资产管线

1. assets generation：定义了两个事。第一个是**从已有的开源资产库里去找**，第二个是**通过 [SAM3D](https://arxiv.org/abs/2511.16624) 去生成**。最后需要做一波检查：语义正确性、几何完整性、场景兼容性\
   主要是生成：
    ```
    Cabinet
    ├── Visual Mesh
    ├── Texture
    ├── Collision Mesh
    ├── Scale
    ├── Orientation
    └── Physical Parameters
    ```
2. 资产物理行为构建：分为关节物体、变形物体、流体物体；构建特性->物理验证
   | 资产类别 | 构建方法 |
   |---|---|
   | 关节 | [Articraft](https://arxiv.org/abs/2605.15187) + LLM + SDK |
   | 变形 | Volumetric Representation + Material Properties |
   | 流体 | Geometry + Solver-specific Physical Parameters |
3. 场景生成：将开放式的语义结构规划与确定性的几何求解解耦
    - VLM 负责决定场景中应该有什么，物体之间应该具有什么关系。
    - Layout Solver 负责计算这些物体具体应该摆放在哪个位置、哪个朝向。
    - 物理仿真器和 [CuRobo](https://arxiv.org/abs/2310.17274) 负责检查场景是否物理合理、机器人是否能够操作。

#### 场景编辑

- 感觉是比较重要的一环，“将开放式的语义结构规划与确定性的几何求解解耦”这个点会是一个搭建 infra 的基本思想
- 提供了四种操作：添加物体、替换物体、调整尺寸、重新定位。这样就能批量化生产仿真环境

#### 动作轨迹生成

- 通过预定义的原子技能展开动作（附录 Table S1）
- 通过抓取标注确定目标位姿 ${}^{W}T_{\mathrm{grasp}}={}^{W}T_{\mathrm{object}}\cdot {}^{O}T_{\mathrm{grasp}}$, ${}^{W}T_{\mathrm{object}}$ 为物体在世界坐标系中的位姿，${}^{O}T_{\mathrm{grasp}}$ 为物体局部坐标系中的抓取位姿，${}^{W}T_{\mathrm{grasp}}$ 为机械臂需要到达的目标抓取位姿。
- 通过 [cuRobo](https://arxiv.org/abs/2310.17274) 生成机械臂轨迹
- 失败轨迹恢复：`inspect`, `build`, `run`, `revise`, `finish` 也是构建工具去恢复（最多允许 30 次反馈修正）

#### 动作轨迹 scale up

- 三级随机化：干扰物的类别、实例、数量｜目标物体和干扰物的位置、朝向｜光照、背景纹理、相机位姿、机器人初始位姿（感觉一般化）
