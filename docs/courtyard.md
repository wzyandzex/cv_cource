# 月下渡口 · 课堂演示

完整解压后，用支持 WebGL 2 的浏览器打开 demo/index.html。右上角可打开声音，或通过问号切换流畅画质。切换画质和刷新都会重置本轮。没有三维加速时可直接打开 demo/lab.html。presentation/moonlit-court.mp4 是 60 秒的无声操作录屏，展示庭院、移灯、四关、看关键处与回看原图。原版研究影片仍是 presentation/one-more-light.mp4。

## 怎样带大家看

1. 先把左侧灯笼拖到右侧，请大家盯住山脊后方的暗部。拖背景转动视角，滚轮或双指缩放。也可以选「漫游庭院」，用 WASD 或摇杆在近处的临水平台上走动。拖动环视，Esc 返回。
2. 进入挑战。问大家如果两幅图都能跟着灯变亮，怎样找出真的那一幅？用左右键或箭头按钮转动光源，上下键或高低按钮改变仰角。两枚金箭头表示预选方向。点亮前画面保持正光，点亮后只可作答。A 选甲，B 选乙，空格选证据不足。
3. 答题后观察侧面，再点「投影」。橙色表示被遮挡且本应受光的位置。试着改变方向，再按「算法选灯」与自己的灯位比较。网格模式稀疏显示。四关各一分，甲乙每轮随机交换。回庭院会重新计分。前三关答题后可用「看关键处」定位两幅石刻上的对应区域，再同步放大 3.6 倍。按住画面、触屏或 F 可临时回看原图，Esc 退出放大。第四关无光照差异，使用「放大对照」观察中央区域，不显示金框。
4. 第一关是明暗印在平面上的山水。第二、三关的莲花和楼阁使用法线平面，重点看下层花瓣或屋檐下是否出现投影。第四关闭投影，正面匹配的法线使每一个灯位都给出相同的直接光照，正确答案是证据不足。揭晓时为方便观察将这一关的起伏放大 16 倍。

## 口径和边界

庭院是风格化的互动教学场景。山水取自原始高度场，教学第一关的最大高度调至画幅宽的 9.9%。莲花和楼阁由程序生成。远山和天空使用着色器，临水平台、楼阁、舟、石刻和树木采用三维网格。漫游范围限于平台。

展品光照独立于环境装饰光。浏览器根据法线和灯向量实时计算明暗，使用从 512 × 512 高度场离线计算的 32 组遮挡掩码。庭院和揭晓使用起伏网格，盲选通过正面平面显示同一坐标系下的两幅着色结果，排除透视泄题。两边共享灯向量，按 16 个方位和 15°、35° 两档仰角选灯。算法回放用原选灯器从各关正光图预先选灯，未读取玩家选择。游戏内没有测量算法准确率。课题实证以原版实验报告为准，游戏分数和增强模型不进入首周结果。

## 维护与来源

场景、美术生成、交互和测试代码由 Codex 按项目需求制作，含 Three.js 0.174.0 及其示例模块，许可见 demo/court/Three-License.txt。音效用 Web Audio 合成。原有模型与实验归属见 docs/ai-use.md 和 docs/sources.md。原版 60 秒研究影片保留在项目 presentation 目录中，与本页 60 秒操作录屏用途不同。

开发机在项目根目录执行以下命令。运行成品无需安装开发工具。

~~~powershell
npm install --prefix .tools/studio three@0.174.0 esbuild@0.25.5
npm install --prefix .tools/browser --ignore-scripts playwright-core@1.55.0
$env:NUMBA_CACHE_DIR="$PWD/.tools/cache/numba"
.tools/env/Scripts/python.exe -m studio.assets
node studio/build.cjs
node --test tests/court-state.mjs
node tests/courtyard.cjs demo/index.html results/moonrise/source
node studio/record.cjs
.tools/env/Scripts/python.exe -m studio.pack
~~~

试玩会离线打开页面，检查四关、灯位、定位与放大、原图回看、移动视口和无 WebGL 回退，并将小体积 JPEG 预览保存在结果目录的 preview 子目录。录制前先确认浏览器试玩通过，再运行录屏命令。重建课堂包会校验 ZIP CRC 和包内文件，并写入 results/courtyard/package.json。

