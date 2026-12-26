![caption](/images/pasted-image-20261217-112012-103-b71a83.png)

### Key point

- 多 LLM 协作的闭环验证的资产生成管线

#### 资产生成

- Planner LLM（Gemini 3.8 Flash）确定组成结构
  | 信息类别    | 具体内容                           |
  | ----------- | ---------------------------------- |
  | Parts       | 部件名称、功能、形状、包围盒、数量 |
  | Geometry    | 尺寸、位置、对称关系、子部件       |
  | Joint       | 类型、运动轴、旋转中心、运动范围   |
  | Material    | 材质、实心、空心、薄壳结构         |
  | Physics     | 质量、阻尼、摩擦、弹簧             |
  | Interaction | 拉、推、旋转、按压及抓取位置       |
  | Dependency  | 操作不同部件的前后依赖关系         |
  | Acceptance  | 可验证的生成要求                   |
- Coding LLM （Gemini 3.8 Flash 和 Gemini 4 Argon）编写资产生成程序，基于已有的 3DCodeVerse 框架进行扩展。生成 Blender Python，构造每一个刚体部件的几何形状；URDF，定义不同部件之间的运动学关系；物理属性声明，描述质量、材质、摩擦、阻尼和安装条件。
- Mujuco 环境的物理验证：
  | 测试 | 具体检查内容 | 可能发现的问题 |
  |---|---|---|
  | Loading | 能否正确加载，部件位姿是否正确 | URDF 错误、部件错位 |
  | Interpenetration | 初始状态是否存在部件穿透 | 抽屉与柜体重叠 |
  | Joint Limits | 关闭重力后能否驱动至关节两端 | 门只能打开一半 |
  | Gravity Stability | 有重力且没有驱动时是否稳定 | 物体倾倒、抽屉自行滑出 |
  | Gripper Operability | 夹爪能否实际操作可动部件 | 抓不到把手、无法拉开 |
- 防止 Agent 为了通过测试而破坏资产，拿了另外一个模型（Gemini 4 Argon）去检查本次修改的增量，看看修改是否合理

#### 轨迹生成

- [MimicGen](https://arxiv.org/abs/2310.17596)（待研究）
