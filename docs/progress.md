# SDD ledger — plan: docs/superpowers/plans/2026-12-13-one-more-light.md
2026-12-13 · 首周记录（设计书和计划见 superpowers）。
Ruling: 无 Git，工具目录尚不存在无法授权，使用本项目 E 盘 .tools 和本台账 — 不初始化仓库或修改系统 — 迁移时需重建环境，保留此记录。
预检：T1→2/4/5/6 灯号、裁剪一致；T2→3/4/5/7 高度同单位；T3→4/7 同源分组；T5→6/7/9 统一选灯；T6→7 曝光一次；T4→8/9 线性帧与显示帧分开；T7→8/9 冻结灯位；T8/9→10→11 主表及离线资产。无 Git 专用 task 脚本不可用，按已读计划逐节执行、记录实测。

## 2026-12-13 至 14 日 · 续接与首周执行

原设计与计划保留原文。计划文件实际有 52 项复选框，按 T1–T11 登记。运行入口、解释器变量与复现步骤见根目录 README.md。下列通过项最终进程退出码均为 0，早期未通过情形单列。未初始化 Git，未上传。

| 任务 | 执行与证据 |
|---|---|
| T1 · 12/13 | 续用项目 .tools/env，uv 在独立环境安装依赖。results/requirements-lock.txt、blender-version.txt 与 env.json 留档。灯表先因模块缺失失败，再通过 pytest。scenes/setup.ps1 校验官方 SHA256 后解压 4.5.17。三次 scenes/probe.py 128²、8 样本，CPU 0.018、OptiX 3.106、CUDA 0.308 秒。CPU 用于预览，OptiX 用于正式批次。 |
| T2 · 12/13 | pytest tests/test_optics.py 和 python -m experiments.controls 通过。初版退出 1，控制档 controls-initial.json 保留。网格线补采样后 controls.json 最大变化 0.0892%。 |
| T3 · 12/13 | python -m src.assets、src.hero。分组与重现测试通过，experiments/split.json 36 个唯一来源，assets/hero 保留分层文件及三版样张。修正日轮截断、山石过密和边缘坡度。 |
| T4 · 12/13 | src.export 和 scenes/cycles.py，首次预览出现 180° 相机翻转。保留 renders/preview。固定相机后 preview2 的 0 号灯与解析图相关系数 0.99763。正式 1024²、32 样本，含白板及侧视的 101 次输出中位耗时 0.647 秒。renders/hero/manifest.json、scenes/hero.blend。 |
| T5 · 12/13 | src/policy.py 与 tests/test_policy.py 通过。无信息退回、非法值、交换、正向 128 次、完整 256 次代理调用均核验。实测耗时见 summary.json。 |
| T6 · 12/13 | src/observe.py、src/worker.py 及 tests/test_observe.py。首次取图失败后拒绝重试。独立目录只复制五个文件，JSON 字段白名单拒绝额外标签。 |
| T7 · 12/13 | python -m experiments.run 分 dev、test 两次。12 张开发图选出 12 号灯，平均 0.86944。pilot 18.08 秒，预计 434 秒，完整测试 436.49 秒。冻结摘要、日志与缓存见 results/week1、results/development.log 及 test-run.log。 |
| T8 · 12/13–14 | experiments.stats、experiments.audit、experiments.recheck、experiments.verify_assets。主差 1.25 个百分点，区间跨零。54 帧 E4 与 4,752 基础帧分别核验。反例绘图初版错误地对代理重复裁边，断言失败。恢复与冻结策略相同的代理全幅均值后复算一致。没有改动冻结代码或结果。 |
| T9 · 12/13 | presentation.pack、node --test tests/state.test.cjs、node tests/browser.cjs。初次盲选发现几何边缘残差，改为共同裁边与合成正光。file 模式禁止画布像素导出，改用同一个内存画布和浏览器截图验证。最终 browser/checks.json 无控制台错误。 |
| T10 · 12/13–14 | presentation.film、FFmpeg、FFprobe、node tests/playback.cjs。五幕无声字幕影片及 20.33 秒真实交互录屏。film.json 读回 1800 帧，playback.json 断网播放到片尾。说明见 presentation/story.md、defense.md、docs/sources.md 和 ai-use.md。 |
| T11 · 12/14 | 发布检查初次因缺 index.html 退出 1。最终 OML_RELEASE=1，pytest 14 项及 Node 2 项通过，无跳过。核验脚本首次用文件名代替 e0、e1 键失败，更正后 229 张网络离线资产均可解码。独立实现复核所有 9,072 条判别。见 results/week1/acceptance.md。 |

### 包验证与范围

python -m presentation.classroom 生成 presentation/one-more-light-classroom.zip。248 个文件，逐项比对内容并验证 CRC。解压到 .tools/classroom-check 后 node tests/browser.cjs results/week1/browser-package .tools/classroom-check/demo/index.html 返回 0。五轮左右换位、缺图保护、无网络及回放通过，刷新代理耗时 37.3、15.7、17.3、24.1、19.7 毫秒。详见 results/week1/package.json、browser-package/checks.json。当前仍需本人核对 AI 使用记录及课堂设备展示。未开启终版新数据、完整 E3、E5 或相机增益实验。

### 2026-12-14 · 月下渡口 V2

三维网页使用 demo/index.html，V1 完整入口移至 demo/lab.html。离线教学说明与口径见 docs/courtyard.md。增加漫游、移灯、四关辨真、投影与法线和简化网格显示。录屏在 presentation/moonlit-court.mp4，1600 × 900，30 fps，925 帧，无声。程序化场景、美术和录屏由 Codex 完成。

本机 Chrome 断网运行了 tests/courtyard.cjs 和解压副本，使用 AMD Radeon Graphics。1366 × 768 入口的短时浏览器回调采样分别约为 106 和 101 帧/秒，不能推断其他设备表现。覆盖 32 个灯位、四关、触控视口、横屏、无 WebGL 回退和旧实验入口。检查见 results/courtyard/check.json、package/check.json、package.json、lab/checks.json。V2 课堂包 247 项，CRC 和逐文件内容比对通过。原实验冻结的 13 项文件未改变。14 项 Python 测试和 4 项 Node 状态测试通过。尚未在实际手机及教室设备测试。

### 2026-12-14 · 看关键处、录屏与课堂包续验

完成「看关键处」续接。前三关先在全图标出位置，再同步放大两幅石刻相同区域 3.6 倍，按住、触屏或按 F 可回看原图。第四关使用「放大对照」且不画差异金框。测试覆盖全部 32 个灯位、手机竖屏与横屏、触控回看、reduced motion 和 WebGL 回退。无控制台错误。源码目录和最终解压的 classroom 包各跑一次 tests/courtyard.cjs，通过。证据分别在 results/moonrise/source/check.json 和 results/moonrise/package/check.json。视频关键帧与试玩关键帧转换为 JPEG 后再检查，每张预览限制 320 KiB，原始截图仍保留。

重录 presentation/moonlit-court.mp4。录制清单 results/moonrise/recording.json 中的应用源文件 SHA-256 全部与当前文件相符。成片 SHA-256 为 df3483c80fd671a0f3d9ad570a1a7bf1af286a1a23113de31c65977bd3d28ce7。FFprobe 核验 H.264、1600 × 900、30 fps、1800 帧、60 秒，无音轨。抽查庭院、四关、先定位后放大、按住回看及第四关均可见。最终课堂 ZIP 经 CRC 与逐文件比较，包含相同视频、更新后的说明和页面文件，共 248 个文件，大小 110,978,886 字节，SHA-256 为 09559b040d490d5e94a18b83d8d72972b69118551d278b191468641d95f09143。解压页面断网浏览器试玩通过，包内影片实际播放至片尾，报告 60 秒、1600 × 900。元数据写入 results/courtyard/package.json。

本轮重新运行 14 项 Python 测试和 4 项 Node 状态测试，全部通过。尚未在真实手机及课堂设备测试。

### 2026-12-15 · 试灯廊探索分支

用户已授权初始化 Git，原首周无 Git 的记录仅适用于当时。main 和 v2.0.0 保留在 f01d7d0。后续工作在 explore/light-trail，体验确认前不合并。入口 demo/index.html，建筑源稿 scenes/gallery.blend，导出和试玩步骤见 docs/courtyard.md。原 V2 影片、录制清单与课堂 ZIP 保持原版。

三处试灯依次观察固定明暗、法线平面和实际遮挡。石上莲可选暗斑，局部移除遮挡，再沿光线查看等比例剖面。青色菱形标示来光首先碰到的凸起，金圈标示原选点。可在同一灯位切换到背光对照并返回，换灯会清除旧验证。阶段目标是让体验者自己发现随光改变的明暗不足以证明几何起伏。

本机 Blender 打开场景，核对 GLB 内三个锚点的位置。离线 Chrome 试玩见 results/trail/final，含 99 张截图及 angles.json。对 16 个方向分别核对投影和背光圈心的截图变化、周围像素与双标记间距。四关、漫游、栈桥、放灯和无 WebGL 回退复测见 results/trail/court-final/check.json。14 项 Python 测试、9 项 Node 测试和首周冻结校验通过。截图和试玩记录留在本机，可用测试命令重新生成。

仍需真实设备和首次接触者试玩。重点观察玩家会不会自己发现背光对照、能否在不看提示时说明暗处的成因，以及离开导览后能否自主找到展位。下一轮可依据这些观察改进廊内的空间引导。
