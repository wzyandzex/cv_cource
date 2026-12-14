# 只许再开一盏灯 · 月下渡口

[进入三维庭院](demo/index.html) · [试灯廊 Blender 源稿](scenes/gallery.blend) · [玩法和构建说明](docs/courtyard.md) · [版本与恢复](docs/versions.md)

当前为试灯廊探索版。打开庭院后选「探访试灯廊」，在三处展位给同一朵莲换光，看看印好的明暗、法线平面和石刻各自会露出什么破绽。第三处点暗斑，试着让光穿过，再沿剖面找到挡光的花瓣。也可以直接进入原四关。

把灯拖过山脊，看清光影后进入四关辨真。也可选「漫游庭院」，用 WASD 和鼠标探索平台。前三关可「看关键处」，先定位再放大两幅图的对应区域，并按住回看原图。建议在支持 WebGL 2 的浏览器中运行。课堂包请完整解压。若显卡不支持，可直接打开原版实验室。三维演示与首周评测分开。

[60 秒录屏](presentation/moonlit-court.mp4)和本机[离线课堂包](presentation/moonlit-court-classroom.zip)保留 V2 的四关与关键处放大，不含新长廊。探索版可直接打开 demo/index.html。下列前两条命令离线试玩，后两条会更新录屏和课堂包。完整命令和口径见 [课堂说明](docs/courtyard.md)。

~~~powershell
node tests/gallery.cjs demo/index.html results/trail/final
node tests/courtyard.cjs demo/index.html results/trail/court-final
node studio/record.cjs
.tools/env/Scripts/python.exe -m studio.pack
~~~

## 原版实验室

双击 [demo/lab.html](demo/lab.html) 进入离线挑战。选灯后同时照亮两幅作品，提交 A、B 或证据不足。第一轮是烘焙平面，第二轮起为法线平面。揭晓后可对比自己的灯位与算法回放，查看山脊、水纹、差值和截面。打开帮助可见键盘操作。请整包解压，保持 demo 目录结构。

[60 秒影片](presentation/one-more-light.mp4) · [五幕讲稿](presentation/story.md) · [答辩问题](presentation/defense.md) · [首周报告](results/week1/report.md) · [验收](results/week1/acceptance.md) · [AI 使用说明](docs/ai-use.md) · [来源](docs/sources.md)

首周测试中，自适应候选法比 12 号固定灯高 1.25 个百分点，95% 区间跨零。主表测量含证据不足半分的辨别得分。课堂页面使用预渲染图。盲选开场共用一张由两幅正光显示图等权合成的参考，展示图统一取中央 90%，斜视和截线保留全幅。评测使用原始线性数组，网页互动不进入统计。

## 在现有目录验证

以下均在项目根目录用 PowerShell。工具在 E 盘项目的 .tools 内。无需为了演示重新安装软件。

~~~powershell
$py='.tools/env/Scripts/python.exe'
$bl='.tools/portable/blender-4.5.17-windows-x64/blender.exe'
$env:NUMBA_CACHE_DIR="$PWD/.tools/cache/numba"
$env:BLENDER_USER_RESOURCES="$PWD/.tools/cache/blender"
$env:OPENBLAS_NUM_THREADS='1'
$env:PYTHONUTF8='1'
$env:OML_RELEASE='1'
& $py -m pytest -q -rs
node --test tests/state.test.cjs
& $py -m experiments.recheck
& $py -m experiments.verify_assets
~~~

仅运行一个开发底图的例子，不打开封闭集或清单。预期初灯差值为 0。

~~~powershell
& $py -c "from src.assets import surface; from src.optics import pair; h=surface('rock',1000,256)*.03; print([(i,float(abs(g-n).mean())) for i in (32,4,12) for g,n,v in [pair(h,i)]])"
~~~

## 复现顺序

在新的工作副本中从头生成。首周输出和冻结文件应保留。下列创建命令仅用于没有对应产物的副本。只复算统计时，保留原始数据，从第 5 步的 stats 开始即可。

1. Python 3.11.4 独立环境和 Blender 4.5.17。迁移时重建 venv，使用 results/requirements-lock.txt。scenes/setup.ps1 对应官方同版本 SHA256，镜像下载名 nju.zip。早期中断的同名官方残包不能用于安装。设备探针每次在新 Blender 进程运行。

~~~powershell
python -I -m venv .tools/env
& $py -I -m pip install --only-binary=:all: -r results/requirements-lock.txt
& ./scenes/setup.ps1
foreach ($d in 'CPU','OPTIX','CUDA') { & $bl -b --factory-startup --python-exit-code 1 -P scenes/probe.py -- $d }
~~~

2. 做单脊和零差异控制，再生成清单与独立原稿。原稿层次、种子和修订见 assets/hero/provenance.md。清单已存在时直接用它，不覆盖。最大掩码变化须 ≤1%。

~~~powershell
& $py -m experiments.controls
& $py -m src.assets
& $py -m src.hero
& $py -m src.export --set hero
& $bl -b --factory-startup --python-exit-code 1 -P scenes/cycles.py -- --job scenes/jobs/hero.json --preview --out renders/preview2
~~~

3. 检查小样方向、首帧 MAE 和侧视后渲染。正式采用 OptiX，若不可用可在新的输出目录改为 CPU。原始 EXR、从 EXR 读回的线性 NPY 和统一显示 PNG 均由 manifest.json 校验。完全相同的配置可续跑。任何输入、设备或脚本变化均须新目录。

~~~powershell
& $bl -b --factory-startup --python-exit-code 1 -P scenes/cycles.py -- --job scenes/jobs/hero.json --device OPTIX
~~~

4. 使用空运行号。原始首周批次为 week1。新复现用 replay01。开发阶段会生成冻结记录和一张底图的全流程 pilot，完成后才可启动 test。保留源码、行尾、清单及锁文件的字节内容。首周冻结摘要为 e3ffc05a259fbe4d8c25b47506d7e5590714ca57f503b304a7c49fab4ea26dd3。试次已经曝光但记录遗失时保留失败批次，重新用空运行号从 dev 开始。禁止拼接结果。

~~~powershell
& $py -m experiments.run --stage dev --run replay01
& $py -m experiments.run --stage test --run replay01
~~~

5. 对已有 week1 计算统计和独立复核。若复算 replay01，将下方 --run 替换为 replay01。E4 只使用清单中预定的三张中档底图。recheck、verify_assets 和展品打包脚本默认核验首周路径。

~~~powershell
& $py -m experiments.stats --run week1
& $py -m src.export --set audit
& $bl -b --factory-startup --python-exit-code 1 -P scenes/cycles.py -- --job scenes/jobs/audit.json --device OPTIX
& $py -m experiments.audit --run week1
~~~

6. 离线包与影片。浏览器自动化使用本机 Chrome 与独立安装的 playwright-core，页面本身无依赖。FFmpeg 与 FFprobe 来自本机 PATH。先查看 storyboard.png 再生成连续 PNG，同镜头相同帧采用 NTFS 硬链接。重做需新 frames 目录、未占用的输出文件名。影片配文对应冻结首周结果。

~~~powershell
& $py -m presentation.pack
npm install --prefix .tools/browser --ignore-scripts playwright-core@1.55.0
node tests/browser.cjs results/week1/browser-repeat
& $py -m presentation.film
& $py -m presentation.film --render
ffmpeg -n -framerate 30 -start_number 0 -i presentation/frames/%05d.png -frames:v 1800 -c:v libx264 -crf 17 -pix_fmt yuv420p -movflags +faststart presentation/one-more-light.mp4
ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=codec_name,width,height,nb_frames,nb_read_frames,r_frame_rate,duration -of json presentation/one-more-light.mp4
node tests/playback.cjs
ffmpeg -n -f concat -safe 0 -i results/week1/recording/frames.txt -vf fps=30 -c:v libx264 -pix_fmt yuv420p -crf 18 results/week1/interaction.mp4
~~~

浏览器故障先确认解压完整，缺图会停轮并清空画面。若五轮连续同侧，自动测试会报告未覆盖换位，可另存新一轮测试证据。环境变更或看过测试集之后的新方法需要新的独立终测。
