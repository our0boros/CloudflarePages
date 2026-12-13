# PatchWorld 项目页改造指南

参考对象：[Memory Tax 项目页](https://hexuan21.github.io/MemoryTax/)  
目标页面：`public/projects/patchworld/index.html`  
本文记录参考页面的证据对应关系、改造建议和本次实施结果。

仓库约定：根目录此前只有 `README.md` 一份 Markdown，没有 `docs/` 目录；本文放在新建的 `docs/` 下，位于 `public/` 构建产物之外。

## 0. 结论先行

Memory Tax 页面值得借鉴的不是配色，而是四件事：

1. **每个数字都带分母和口径**（哪个 benchmark、哪个 backbone、多少题）。
2. **论文表格重排成网页表格**，用参考行差值着色，而不是截图贴表。
3. **把论文的一句话结论做成独立的 takeaway 条**，紧跟对应证据。
4. **动态元素只做“切换视图”**（数据集、成本口径、案例），不做无数据支撑的动画。

PatchWorld 当前页面（初查时）在“可信度”上已经做得比多数项目页好：demo 明确说只回放记录、不执行模型；结果区写了 H=3 不一定最好、zero-LLM 只限 frozen predictor。主要缺口是**没有表格、没有成本、没有限制条件、没有可跳转的章节导航**，以及 `0.795` 和 `Simple leads live success` 两处容易被误读。

## 1. 证据来源与访问限制

| 来源 | URL | 核实用途 | 限制 |
|---|---|---|---|
| Memory Tax 项目页 | https://hexuan21.github.io/MemoryTax/ | 页面结构、区块、动态脚本、图表文件名 | 抓取于 2026-12-13；未用浏览器实际渲染，交互行为读自内联 JS/CSS |
| Memory Tax 论文（arXiv HTML） | https://arxiv.org/html/2610.34073v1 | 章节、Table 1–3、Figure 1–9、Limitations | 以 HTML 版为准；§6.1 的 src-aug 表在 HTML 中未编号/未文本化，未能逐格核对 |
| Memory Tax 论文（PDF 链接） | https://hexuan21.github.io/MemoryTax/Memory_Tax.pdf | 仅确认存在 | 直接下载多次 TLS 中断/超时，未作为核对依据 |
| Memory Tax arXiv 摘要页 | https://arxiv.org/abs/2610.34073 | 标题、作者、摘要、提交日期 | 无 |
| PatchWorld 论文（本地 PDF） | `public/projects/patchworld/PatchWorld.pdf` | 21 页全文，Table 1–16、Figure 1–6、§3–§6 | 以本地 PDF 为准 |
| PatchWorld arXiv 摘要页 | https://arxiv.org/abs/2605.30880 | 确认 v5（2026-12-07）标题/作者/摘要与本地 PDF 一致 | 未逐字 diff 全文 |
| PatchWorld 页面与数据 | `public/projects/patchworld/index.html`、`demo.js`、`maze-task163*.json` | 现有页面元素、demo 口径 | 未在浏览器中实际点击 |

一条可复用的取证结果：Memory Tax 页面的 `static/figures/4_oracle_compare.png` 与 arXiv HTML 的 `Figures/4_oracle_compare.png` **字节完全相同**（SHA-256 `b99cc3f9dcec58b6d405df78c2eb4efbc48b3576f6565d3ad40048353d991535`，270,801 bytes）。至少这张“论文图”是原图复用，不是重画。

## 2. Memory Tax 页面拆解

页面是一篇“可滚动论文”：顶部 sticky 导航 + 3px 阅读进度条，五个编号区块，每块先给一句问题/结论，再给图或表，最后一条 takeaway。

| 区块 | 页面呈现 | 动态行为 |
|---|---|---|
| Hero | 标题、作者、单位、arXiv/PDF/Code/Results/X 按钮、机构 logo、TL;DR、4 个统计卡 | 渐变光斑漂移、鼠标聚光；统计卡 hover 抬升 |
| 01 Leaderboard | 文字说明 + 两张 Pareto 图（token cost / LLM calls，各 3 个数据集）+ 11 个 memory 系统加 5 个基线的 9 列大表 | pill 切换 Pareto 数据集；表格首列 sticky；单元格按相对 RAG 的差值着色，best 加粗、second 下划线 |
| 02 Benefit vs Tax | 问答式引子、`net = benefit − tax` 的彩色公式块、系统账本、右侧“收据”、机制 pill、左右对照案例 | backbone/benchmark pill 重排账本并显示净值和 token 倍数；点击行生成 receipt；机制 pill 切换 benefit/tax 成对案例 |
| 03 Inside the Tax | 三张带色边的卡片：Faithfulness / Accessibility / Robustness，加一张 Benchmark Headroom；每张配图、案例抽屉、takeaway | `<details>` 折叠案例；检索轮次回放；鲁棒性掉点动画（IntersectionObserver 触发） |
| 04 Generalization | 经验记忆柱图、世界模型记忆表 + 三张场景帧 | 无 |
| 05 Design Implications | 三张改造卡 + src-aug/recursive 结果表 | 左卡高度对齐右表 |
| 末尾 | BibTeX、Code/Results 链接、回到顶部 | 滚动 900px 后出现回顶按钮 |

页面自己新增、论文里没有的内容：

- arXiv 季度论文数柱图（注释写明 arXiv API 查询日期 2026-10-26，2026 Q4 截至 10-25）。
- 系统名墙（两行滚动），JS 注释称来自论文加两篇综述（arXiv 2512.13564、2602.06052）。
- “Memory Tax Receipt”的题数拆分（both / only memory / only RAG），论文只给 Figure 2 的 Venn 图，未印这些计数。
- `net = benefit − tax` 的公式化展示。论文 §4.1 以文字定义“balance defines net value”，arXiv HTML 版未见这条显式公式。
- 统计卡里的 `200+ runs`、`20B+ tokens`、`10M+ calls`：论文正文未见这三个总数。

## 3. Memory Tax：页面元素 → 论文内容

| 页面元素 | 对应论文内容 | 证据强度 |
|---|---|---|
| 标题/作者/单位/按钮 | 标题页；arXiv 2610.34073；GitHub；HF Results | 高：逐字一致 |
| TL;DR“many dedicated memory systems underperform naive RAG” | Abstract、§1、§3.2 | 高 |
| 统计卡 `11` | §3.1 的 11 个 memory systems（4 类） | 高 |
| 统计卡 `90 / 99` | 11 systems × 3 benchmarks × 3 backbones；按 Table 1 的差值逐格重数，正好 90 个负值 | 高：可从 Table 1 复算 |
| 统计卡 `200+ / 20B+ / 10M+` | 论文未给总数 | 低：页面自算，无法从论文复核 |
| Leaderboard 数值 | Table 1（含 `RAG (2rd)` 参考、best/second 规则） | 高：抽查一致，页面数据与 Table 1 同源 |
| 单元格底色 | Table 1 的“相对 RAG (2rd) 的偏离程度” | 高：页面用同一规则重绘 |
| Pareto 图（tokens / LLM calls） | 附录 Figure 27–29 的左右两栏（LME-s Luna、PersonaMem-v2 27B、MINT-Eval 4B）；正文 Figure 1 只展示其中 LME-27B 与 MINT-4B 的 token 图 | 高：页面文件名与附录图注一一对应 |
| `net = benefit − tax` | §4.1 的文字定义 + Figure 2 的逐题对照 | 中：概念一致，公式是页面形式化 |
| 账本 / 收据 | §4.1、Figure 2 的逐题 Venn 数据 | 中：概念对应；具体计数未在论文正文，未核对 HF 数据 |
| 机制 pill + 左右案例 | 附录 D.1（benefit）、D.4（double-edged mechanisms） | 中高：案例结构一致 |
| Faithfulness 图 | §4.2、Figure 3（original vs. gold memory units）、Table 2（NL/PL/ML/NU 标注） | 高：图片字节一致 |
| Accessibility 两图 | §4.3、Figure 4（检索轮次）、Figure 5（similarity drift） | 高：文件名/图注一致 |
| 检索轮次回放案例 | 附录 D.3 | 中高 |
| Robustness 动画 | §4.4、Figure 6（固定 construction model，换 QA model 的掉点） | 中高：结构与图注一致，页面数值抽查吻合 |
| Benchmark Headroom | §4.5、Figure 7、附录 C.5 | 高 |
| Generalization 柱图/表/帧 | §5.1 Figure 8；§5.2 Table 3、Figure 9 | 高 |
| Implications 表 | §6.1 的 src-aug 表 | 中：基础分与 Table 1 一致；src-aug/recursive 列因 HTML 表格未文本化，未逐格核对 |
| takeaway 条 | §4.2–§4.5 的原句（如 “Information loss ... becomes a direct cause of memory tax”） | 高：近逐字 |
| BibTeX | 论文元数据 | 高 |
| 名墙 / arXiv 趋势图 | 论文之外 | 不适用：页面自加，已明确标注来源 |

## 4. PatchWorld 页面现状

| 位置（选择器） | 现有内容 | 与论文的对应 |
|---|---|---|
| `.pw-hero` | 标题、作者、单位、摘要、Paper/Code/Replay 链接 | 标题页 + Abstract |
| 第 1 个 `.pw-section`（01 The idea） | `fig1-cabinet.svg`、三张卡（Induce/Validate/Repair）、`fig3-induction.svg` | Figure 1、§4.1–4.3、Figure 3 |
| `#demo`（02 Browser replay） | Maze 回放、counterfactual、只读 Python、poster | Figure 4、released `maze_world_model.py` |
| 第 3 个 `.pw-section`（03 Reported results） | 3 个统计卡、`fig-fidelity-utility.svg`、图注、caveat | Table 2/3 的摘要 + Figure 6 |
| `.pw-footer` | 返回 work、署名 | 无 |

本节按初查时的 HEAD 版本（`d6a6f1d`）记录，因此用选择器而非行号；工作区当前另有未提交改动，以页面实际结构为准。

demo 数据已核对：`maze-task163.json` 为 `task_idx=163`、`start=[3,1]`、`goal=[1,11]`、`transitions=12`；`maze-task163-counterfactual.json` 明确 `after_actions=4`。页面“task 163 / 12 actions / belief after step 4”的说法成立。

## 5. 对 PatchWorld 的具体改造建议

以下建议来自初查页面；实施现状见第 8 节。

第 5 节作为审计记录保留了较完整的候选建议和证据。当前实现按用户反馈收回页面密度，不把所有附录逐项铺成宽表。

### P0：先消除误读（不改结构也能做）

1. **给 `0.795` 加“不是全场最高”的注**。  
   论文 Table 2 / Table 6：神经模型 Word2World 的 L1 是 `0.856`，但 L2 只有 `0.456`，且每步约 `24–52` 次 GPU 调用；PatchWorld-BeliefExec 是 `0.795`，L2 `0.693`。  
   建议文案：  
   > 0.795 is the best **code-based** macro L1. The neural Word2World reference reaches 0.856 L1 but 0.456 L2 and needs 24–52 GPU calls per step, so it is not a like-for-like program baseline.
2. **修正 “Simple leads live success” 的范围**。  
   在 DeepSeek-V4-Flash 的三个 arm 里，Simple 64.2% > BeliefExec 64.0%，H=1 65.4%；但用 Qwen3-Coder-480B 合成的 Simple 是 68.4%。建议改成：  
   > Among the DeepSeek-V4-Flash arms, Simple leads live success (64.2%) while BeliefExec leads fidelity (0.795); Qwen3-Coder-480B synthesis lifts Simple to 68.4%.
3. **把“zero LLM calls”与控制器成本放在一起**。  
   冻结 predictor 确实是 0 次调用，但 H=3 controller 在 500 episodes 上消耗 `21.10M–22.47M` tokens，H=1 为 `18.93M`，ReAct 为 `7.84M`（Table 16）。建议在统计卡旁加一行：  
   > Zero predictor calls, not zero agent cost: the H=3 controller uses 21.1–22.5M tokens versus 7.8M for ReAct.
4. **给 “tied with PoE-World” 补一句互补性**。  
   论文 §5.3：两者同为 64.0%，`p=1.000`，但强项领域不同；九族 BabyAI 去重后 PoE 领先 `0.44–0.89 pp`，不显著。放在 caveat 里即可，避免写成“追平/超过”。

### P1：借 Memory Tax 的信息层级

5. **加 sticky 章节导航 + 阅读进度**。  
   Memory Tax 用 `nav.top` + `#progress` + IntersectionObserver 高亮当前节。PatchWorld 可设：`Idea / Replay / Results / Evidence / Limits`，最后两节是新增的。轻量实现即可，不必引入库。
6. **Hero 加 4 个统计卡，每个都带分母**。  
   建议：`0.795` macro L1（10 interfaces, BeliefExec, DSV4F）· `64.0%` live SR（500 episodes, 50 tasks × 10）· `+11.4 pp` vs POMDP-Coder（paired, Holm p≤0.0176）· `0` predictor LLM calls（controller cost below）。  
   不要放 `2,775` 这种没有上下文的数字；若放，标签写 “held-out test transitions”。
7. **补两张网页表格，而不是继续只放图**。  
   表 A（离线，DSV4F，Table 2）：Word2World `0.856/0.456/0.785/0.780`（神经参考，浅灰、不参与排名）；BeliefExec `0.795/0.693/0.730/0.603`；TextRes `0.791/0.698/0.733/0.585`；Simple `0.783/0.694/0.721/0.573`；POMDP-Coder `0.691/0.479/0.571/0.539`；WorldCoder `0.659/0.554/0.552/0.487`；PoE-World `0.625/0.601/0.521/0.489`；GGP-CWM `0.474/0.527/0.405/0.315`。列：L1 / L2 / Rollout / Top-1。  
   表 B（在线，Table 3）：ReAct 53.2、Pure-WM 26.8、POMDP-Coder 52.6、WorldCoder 55.0、GGP-CWM 58.8、PoE-World 64.0、TextRes 62.6、BeliefExec 64.0、BeliefExec H=1 65.4、Simple 64.2（Qwen 合成 68.4、MiMo 54.2 可放 pill 后）。列：10 个环境 + Macro + ΔReAct。  
   规则照 Memory Tax：首列 sticky、`overflow-x:auto`、best 加粗、second 下划线、相对参考行（建议 POMDP-Coder 或 Simple）做差值底色，并给图例。
8. **给 Pareto 图加“视图切换”，而不是再加一张静态图**。  
   现有 `fig-fidelity-utility.svg` 就是 Figure 6（左全图 + 右 62–65% zoom）。可加 pill：`All 10 env` / `Frontier zoom`，或 `Fidelity vs live SR` / `Rollout F1 vs k`（后者需要 Figure 5 的矢量版，没有就不要做）。图下补一句 `Spearman rs=+0.068`（50 cells, p=0.639；70 cells 为 +0.058），让“两个排名不一致”有数字支撑。
9. **做一张“成本收据”卡（Memory Tax receipt 的对应物）**。  
   行：`Induction 234 calls / 3.33M tokens`、`Predictor 0 calls / CPU`、`Controller H=3 21.10–22.47M`、`Controller H=1 18.93M`、`ReAct 7.84M`，脚注 “per 500 shared episodes; controller cost is higher than ReAct, the saving is predictor-side”。来源 Table 16 / §5.5。
10. **加一条 ablation 证据带**（Table 5）：  
    Full `0.783/0.694/0.721/0.573`，4-env SR 69.5%，3.33M tokens；−CEGIS `0.507/0.445/0.432/0.413`，57.0%，1.96M；−Contrastive `0.749/0.715/0.693/0.650`，67.0%，3.98M；−Staged `0.642/0.575/0.587/0.596`，70.5%，3.23M。  
    必须标注 “4-Env SR is descriptive, not comparable to the 10-env macro”。另外可提 §5.4 的 `5,197 → 2,305` violations（−55.6%）和 no-CEGIS 时 Maze 88→36。
11. **把 Figure 4 的反例做成可折叠案例**，像 Memory Tax 的 `<details class="cases">`。  
    内容可直接取自论文 Figure 4（节选）：obs `... current position is at position 7, 7. There are walls to your left, below you.`、action `move left`、expected `position 7, 7`、actual `position 6, 7`，以及修复后的 guard / `agent_y -= 1`。这比 poster 更能证明“可检查、可局部修补”。
12. **加三条 takeaway 条**（各一句，来自论文）：  
    - “Fidelity is not utility.”（§5.5，rs=+0.068）
    - “Zero LLM calls applies to the frozen predictor, not the controller.”（§5.5 / §6）
    - “PatchWorld targets deterministic symbolic beliefs, not calibrated posteriors.”（§3 / §6）
13. **加 Limitations 小节**（论文 §6）：deterministic symbolic beliefs；stochastic BALROG spawn / Wordle target 不在范围；open-vocabulary 仍需外层 LLM proposer/selector（Pure-WM 26.8%）；H=3 未显著优于 H=1 (65.4%) 或 Simple (64.2%)；Maze 上 belief patches 接受为零、fallback 使 L2 0.459→0.455。
14. **补 BibTeX 与 Code/Results 链接**（页面已有 Paper/Code，可再加 BibTeX 折叠块与 split manifests 说明）。

### P2：视觉与交互

15. 借 Memory Tax 的**表格规范**：`font-variant-numeric: tabular-nums`、圆角表框、首列 sticky、移动端横向滚动、`prefers-reduced-motion` 下关闭动画。不要借它的 serif 正文、粉色渐变球、名墙和 CDN 图标依赖；PatchWorld 现在的无衬线 + 本地字体更符合站点整体。
16. 保留现有 `01/02/03` 编号，新增 `04 / Evidence`、`05 / Limits`，并在每节开头用一句话说“这节回答什么问题”。
17. 不要复制 “tax” 的命名。PatchWorld 自己的对立面是 **fidelity vs utility**，这是论文的核心措辞，改名会丢论证。

## 6. 不能从论文推出 / 容易误读的内容

| 不要写成 | 论文实际 | 依据 |
|---|---|---|
| “PatchWorld 观测保真度最高” | 仅在 **code-based** 方法中最高；神经 Word2World L1 0.856 更高，但 L2 0.456、每步 24–52 GPU calls | Table 2、Table 6、§5.4 |
| “在线超过 PoE-World” | 64.0% 对 64.0%，p=1.000；BabyAI 去重后 PoE 高 0.44–0.89 pp，不显著 | §5.3、附录 B |
| “H=3 搜索最好” | H=1 65.4%、Simple 64.2% 都高于 BeliefExec H=3 64.0%，均不显著；H=3 只把 Maze 步数 12.4→10.3，且放大 Wordle 漂移 | §5.3、§5.5、§6 |
| “零 LLM 成本” | 仅 frozen predictor 为 0；H=3 controller 21.10–22.47M tokens，高于 ReAct 7.84M | Table 16 |
| “端到端更快/更省” | 论文给的是 calls/tokens，不是 wall-clock；控制器 token 反而更高 | Table 16、§5.5 |
| “随机环境也能建模” | 目标是 deterministic symbolic belief；stochastic spawn、Wordle 后验未覆盖 | §3、§6 |
| “CEGIS 在所有域都必要/都有效” | 是受控 ablation（R=0 时 L1 0.507、Maze 88→36）；Maze 上 belief patches 实际接受为零 | Table 5、§5.3、§5.4 |
| “Simple 是最强 arm” | 仅在 DSV4F 三臂中 live 最高；Qwen 合成 Simple 68.4%，H=1 65.4% | Table 3 |
| “demo 的反事实是 benchmark 结果” | 页面已注明是 step 4 记录 belief 上的诊断，非 held-out 结果 | `#demo` 的 caveat、counterfactual JSON |
| “单条 Maze trace 可代表 10 个环境” | 只是一个 locked-test 任务；10 个 interface 的结果在 Table 2/3 | Table 1、demo 数据 |
| “10 个独立领域” | 7 个 AgentGym + 3 个 BALROG interface，存在同族（BabyAI/BALROG-BabyAI） | Table 1 |
| “induction 无 LLM” | 合成与修复都用 LLM；只有冻结后的预测器是 0 调用 | §4、Table 16 |

## 7. 证据缺口（明确标注）

- Memory Tax 的 `200+ runs`、`20B+ tokens`、`10M+ calls` 未在论文中找到出处；属于页面自算，不能当论文事实引用。
- Memory Tax 的 receipt 计数（both / only memory / only RAG）未在论文正文；推测来自发布的 results 数据，本次未核对 HF 数据集。
- Memory Tax §6.1 的 src-aug/recursive 数值：基础分与 Table 1 对得上，但 arXiv HTML 中该表未编号/未文本化，`82.8`、`76.4`、`80.0` 等增量未逐格核对。
- Memory Tax 的交互（账本重排、receipt、动画）只读代码，未在浏览器实际触发；移动端表现也未实测。
- PatchWorld 的 `maze_world_model.py` 只确认存在并被页面展示，未执行；demo 的 prediction/outcome 文本未与论文附录逐条比对。
- PatchWorld 本地 PDF 与 arXiv v5 只核对了标题、作者、摘要和关键数字，未做全文 diff。
- “Figure 4 反例”的 exact 文本取自本地 PDF，页面若要引用需再核对一次排版字符（如 `’` 与 `'`）。

## 8. 本次实施记录（2026-12-13）

PatchWorld 项目页使用独立的 `public/projects/patchworld/patchworld.css`，不再继承主站排版。参考 Memory Tax 的顶部导航、居中论文页眉、首屏摘要与关键指标、短标题和证据解读；内容主列上限为 940px。作者上标保留，机构只列文本，不放 logo。

| 页面位置 | 最终实现 | 论文证据 |
|---|---|---|
| Hero / 作者 | 标题、17 位作者及上标机构编号、7 条纯文本机构信息、PDF/arXiv/Code 链接 | PDF 标题页 |
| Key results | 0.795 code-based L1、64.0% H=3 live、+11.4 pp paired gain、5,197→2,305 repair violations | Tables 2/3/7/11 |
| Overview / Method | Figure 1 紧接论文页眉；方法区用门和墙的例子解释训练、修复、三种模型变体，并区分沿日志动作做的开环预测与边执行边重规划 | Figures 1/3、§4.4、§5.2 |
| Replay | Maze 逐帧只显示 belief 已观察到的墙；含滑块、counterfactual probe 和可展开的只读模型源码 | task 163 JSON / released model |
| Offline results | 切换三种合成 backbone 比较十接口宏指标；DeepSeek 显示扩展指标，Qwen/MiMo 显示四个核心指标。固定的 Word2World 神经参考不参与最佳值高亮 | Tables 2/8 |
| Live results | 成功率图与离线表同步切换 backbone；Qwen/MiMo 只展示论文已报告的 PatchWorld-Simple（H=3）以及固定的 ReAct 参考。完整十接口逐环境结果放在原生 `<details>` 内 | Table 3；10 interfaces × 50 shared tasks |
| Ablations & generalization | 组件消融、三 backbone、seen/unseen F1、rollout horizon、同任务胜负计数、三 seed 平均成绩；置信区间和检验细节链接到论文，split/model inventory 折叠 | Tables 2/5/9–12/14–15 |
| Fidelity vs. utility | `public/projects/patchworld/fig6-web.svg` 用 Tables 2/3 的七个 DeepSeek 数据点按正文全宽重绘 Figure 6；用 BeliefExec 与 PoE-World 的具体例子解释预测与任务成功的区别 | Figure 6、Tables 2/3 |
| Repair / Cost | Repair 摘要保留 5,197→2,305，并折叠逐接口表；成本表区分 induction、predictor 与 controller | Tables 7/16、§5–6 |

移动端导航换行，宽表在容器内横向滚动。结果区的交互曲线图、分环境成功率条形图分别读取页面上的表 10、表 3，不另存一份数据。Maze 支持主动播放和暂停，滚动进度条用于定位阅读进度；装饰性动效遵循 `prefers-reduced-motion`。标题使用 GPT Image 生成的迷宫图作背景，链接图标内联 SVG。页面没有引入外部字体、图表库或动画依赖。
