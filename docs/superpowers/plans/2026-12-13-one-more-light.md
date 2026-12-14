# 《只许再开一盏灯》首周 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在 2026-12-20 前交付可离线盲选的原创山水浮雕、一次补光实验的可复核记录、独立 Cycles 抽检和 1080p 备用影片。

**Architecture:** 同一份坐标和灯表驱动两条渲染路径：解析高度场负责受控实验，Cycles 负责独立复核与展品。选灯仅接收匿名初帧，观测服务对每种策略只交付一次补光；评估器在预测落盘后读取真值。课堂网页只读展示资产，不能作为评测证据。

**Tech Stack:** Windows 11、Python 3.11、NumPy、SciPy、Numba、Pillow、pytest、Blender 4.5 LTS / Cycles、原生 HTML/CSS/JavaScript、Node 24 内置测试、FFmpeg / FFprobe。

**Spec:** [已批准的项目设计书 V1.0](../specs/2026-12-13-one-more-light-design.md)（执行者须同时阅读设计书与本计划）。

## Global Constraints

- 首周是可演示版本，非最终交付。所有数量和耗时均为计划，不是已有结果。按项目根目录执行；不修改 `course_pdfs/`、原设计书、系统 Python 或显卡驱动。
- 新工具、独立环境、可配置缓存优先在 `E:\CV-Tools\`；RTX 3060 Laptop 6 GB。首周不依赖 GPU 版 PyTorch、CUDA 编译器、Mitsuba、云服务或网络播放。
- G 真几何 / N 法线平面是正式配对；B 烘焙平面只用于开场。展示原稿与测试隔离。盲选仅一个共享的新光照条件，揭晓后才能自由探索。
- 相机沿 −Z，+X 向右，+Y 向上。初灯 +Z；16 方位 × 2 仰角（15°、35°）；公共区域各边去掉 5%，统一白参考与线性曝光。表格只取受控计算路径。
- 每族 4 开发、8 测试底图，三族；峰谷高度为宽度的 1%、3%、6%。主实验 256 × 256、σ=0.01、每条件 20 次、左右均衡。统计单位为底图；族内配对重采样 2,000 次。
- E0、E1、E2、E4 和 E3 去反向解释首周必做。E5、完整 E3 与每族至少 20 张全新底图另属终版；本轮不看终版数据，不以首周趋势宣称提升。
- 根目录不是 Git 仓库。每个任务通过后将日期、文件、命令、退出码和证据路径写入 `docs/progress.md`。不初始化仓库、不提交、不上传。已有输出按运行号另存，失败记录保留。

## Review Focus

1. 投影坐标与数组行号相反，灯从上方照时阴影应向屏幕下方延伸（T2）。
2. 同一原稿换名、旋转或裁切后不能进入另一集合；无来源记录直接拒绝（T3）。
3. 平坦首帧或 NaN 不可使算法静默默认第 0 号灯；分别记录退回、拒绝非法输入（T5）。
4. 同轮重复曝光、无效灯号和左右互换不得改变选灯公平性（T6）。
5. 离线缺图、图片解码失败、双击确认不得露出旧帧或多开一次灯（T9）。

---

## 首周安排与决策点

| 日期（2026 年） | 任务及前置依赖 | 当天能检查什么 | 未通过时怎么办 |
|---|---|---|---|
| 12/14 | T1 → T2；早点测 Cycles | 灯位表、白平面、单脊正反阴影，解析误差 | 方向或 E0 错误，禁止批量生成 |
| 12/15 | T3 → T4 小样；均依赖 T2 | 山水原稿、正面 G/B/N、掠射光、截面 | 初帧泄题先查 UV、法线、曝光；保留对照 |
| 12/16 | T5 → T6；展示帧可在 T4 小样通过后渲染 | 开发集上一次选灯、一次判别、拒绝二次取帧 | 不读取测试集调参；先用合成小例复现 |
| 12/17 | T7 步骤 1–3 依赖 T3、T5、T6 | 开发集最佳固定灯、耗时外推、冻结清单 | 耗时不够先优化缓存与射线遍历，不减样本 |
| 12/18 | T7 步骤 4–5 → T8（还需 T4）；T9 用 T4 展品与 T7 冻结灯位 | 主表、逐底图差异、E4 抽检和盲选流程 | 主评测与展示分开标记，缺项不计通过 |
| 12/19 | T9 → T10，取 T8 已核实的结果 | 可断网运行的五幕演示、影片初剪、复算记录 | 取消装饰性特效，保留截面和离线备份 |
| 12/20 | T11 依赖 T8–T10 | 五轮现场彩排、可复核的首周验收单 | 逐项写明阻塞原因和结论边界 |

**优先级：** 先证明光学对照成立，再做主视觉小样，再锁定评测。若实际开工晚，不把未执行的日程标成完成。每个复选框是一项可单独核验的动作；长渲染的启动和验收分开，完成时间以实测为准。

## 文件职责与调用约定

| 位置（均为拟新增） | 职责 |
|---|---|
| `src/lights.py`、`src/optics.py` | 唯一灯表、公共裁剪、法线与光线可见性 |
| `src/assets.py`、`assets/hero/`、`experiments/split.json` | 底图谱系、展品原稿与分组 |
| `scenes/probe.py`、`scenes/cycles.py`、`src/export.py` | 设备计时、独立物理渲染与数据交换 |
| `src/policy.py`、`src/observe.py`、`src/worker.py` | 选灯、限次观测、隔离进程 |
| `experiments/run.py`、`experiments/stats.py`、`experiments/audit.py` | 分组执行、冻结、聚合与独立核查 |
| `demo/`、`presentation/`、`results/` | 本机离线页面、影片与答辩材料、原始记录和证据 |
| `tests/`、`README.md`、`docs/progress.md` | 测试、复现入口、任务证据 |

命令示例均给执行者在获批后使用，不是本轮已运行的命令。使用项目根目录 PowerShell；`$py` 为 T1 新环境解释器，`$bl` 为核验后的 Blender 绝对路径。Python 示例中 `np` 指 `numpy`，`A` 指 `numpy.ndarray`，`Path` 指 `pathlib.Path`；测试从本任务标明的模块导入接口。使用 `python -m` 的等价 PowerShell 写法以保证项目根可导入。每个测试文件先写断言，再执行同一条命令看红、看绿，最后记证据。

### Task 1: 可重复的环境与灯位编号

**Files:** Create `requirements.txt`, `src/__init__.py`, `src/lights.py`, `scenes/probe.py`, `docs/progress.md`; Test: `tests/test_lights.py`。

**Interfaces:** Consumes Python 3.11、官方校验清单；Produces `lights() -> A`（33×3，0–31 候选，32 初灯）、`crop(a:A) -> A`（前两维等大）、`results/env.json`。

- [ ] 1. 确认 E 盘目标未被占用。在新环境里用二进制包安装依赖；若目录已有其他用途，改用新的带日期目录并记录，不覆盖。`requirements.txt` 写入下列版本；保留解析出的二级依赖清单。

```text
numpy==2.1.3
scipy==1.14.1
numba==0.61.2
Pillow==11.3.0
pytest==8.4.1
```

```powershell
python -I -m venv E:\CV-Tools\PythonEnvs\oml-20261213
```

```powershell
$py='E:\CV-Tools\PythonEnvs\oml-20261213\Scripts\python.exe'; $env:PIP_CACHE_DIR='E:\CV-Tools\Cache\pip'; $env:NUMBA_CACHE_DIR='E:\CV-Tools\Cache\numba'; & $py -I -m pip install --only-binary=:all: -r requirements.txt
```

- [ ] 2. 官方 [4.5 目录](https://download.blender.org/release/Blender4.5/)选同一补丁号的 Windows x64 ZIP 和 SHA256 清单，各置独立新空目录，校验文件名及 SHA256 完全一致后解压到另一个新空目录。脚本留在项目中。记录 `$bl` 路径与构建号；校验失败则停止，不执行下载内容。
- [ ] 3. 写最小灯表测试，先运行下方 pytest，预期因模块未实现而失败。

```python
def test_light_ids():
    v = lights()
    assert v.shape == (33,3) and len(np.unique(v,axis=0)) == 33
    assert np.allclose(np.linalg.norm(v,axis=1),1)
    assert np.allclose(v[32],[0,0,1]) and v[4,1] > 0 and v[16,2] > v[0,2]
    assert crop(np.zeros((256,256))).shape == (230,230)
```

```powershell
& $py -m pytest tests/test_lights.py -q
```

- [ ] 4. 实现唯一编号规则并复跑。预期全绿，导出灯表时只读此函数，不在网页重算。

```python
def lights():
    p=np.radians(np.arange(32)%16*22.5)
    a=np.radians(np.repeat([15,35],16))
    v=np.column_stack((np.cos(a)*np.cos(p),np.cos(a)*np.sin(p),np.sin(a)))
    return np.vstack((v,[0.,0.,1.]))

def crop(a):
    k=round(a.shape[0]*0.05)
    return a[k:-k,k:-k] if k else a
```

- [ ] 5. `probe.py` 以默认立方体、128²、8 样本、固定相机计时 CPU 与可用显卡，输出设备名、首帧耗时、失败信息、最终所选设备。每轮独立登记录入 `results/env.json`，若 GPU 初始化失败，重开 Blender 进程用 CPU，不能以设备枚举代替实测。

```python
import bpy, time
s=bpy.context.scene
s.render.engine='CYCLES'; s.cycles.samples=8
s.render.resolution_x=s.render.resolution_y=128; s.render.resolution_percentage=100
prefs=bpy.context.preferences.addons['cycles'].preferences
# GPU 轮在渲染前设 prefs.compute_device_type='OPTIX' 或 'CUDA'，再执行以下选择。
def enable_gpu(kind):
    prefs.compute_device_type=kind; prefs.get_devices()
    for d in prefs.devices: d.use=(d.type==kind)
    if not any(d.use for d in prefs.devices): raise RuntimeError('no matching GPU')
    s.cycles.device='GPU'

def time_frame():
    start=time.perf_counter(); bpy.ops.render.render()
    return time.perf_counter()-start
```

```powershell
& $bl --background --factory-startup --python-exit-code 1 --python scenes/probe.py
```

- [ ] 6. 记 T1：灯表测试输出、版本、哈希、设备与计时。T2 可以在非 GPU 环境继续。

### Task 2: 解析渲染与 E0/E1 对照

**Files:** Create `src/optics.py`, `experiments/controls.py`; Test: `tests/test_optics.py`。

**Interfaces:** Consumes `lights()`, `crop(a)`；Produces `pair(h:A,i:int,shadows:bool=True,step:float=0.5) -> tuple[A,A,A]`，依次为 G、N 和 G 的可见布尔掩码。高度单位为图宽，像素间距 `1/n`，返回完整帧。

- [ ] 1. 先写单脊、平面和共同法线的反例测试。首跑应缺 `pair`，不是因依赖损坏失败。

```python
def test_ridge_and_null():
    h=np.zeros((64,64)); h[32,:]=0.05
    for i in range(33):
        g,n,_=pair(h,i,False)
        assert np.max(abs(g-n)) <= 1e-6
    g,n,v=pair(h,4)
    assert not v[36,30] and v[28,30] and g[36,30] < n[36,30]
    assert not pair(h,12)[2][28,30]
    assert pair(h*0,0)[2].all() and pair(h*1e-5,4)[2].all()
```

```powershell
& $py -m pytest tests/test_optics.py -q
```

- [ ] 2. `src/optics.py` 先实现单点射线。对数组行取负 Y，行进距离 t 为像素；越界即停。下方是语义参考实现，批量前把 `visible` 和逐像素掩码循环单独用 Numba `njit` 编译，每张图只算一次最高点，射线高过该点即可提前结束。以参考实现逐像素校验加速版，保持双精度，预热不混入正式耗时。

```python
def visible(h,r,c,l,step):
    n=len(h); q=np.hypot(l[0],l[1])
    if q < 1e-12: return True
    t=step
    while True:
        y=r-t*l[1]/q; x=c+t*l[0]/q
        if not (0<=x<n-1 and 0<=y<n-1): return True
        j=int(y); k=int(x); a=y-j; b=x-k
        z=(1-a)*((1-b)*h[j,k]+b*h[j,k+1])+a*((1-b)*h[j+1,k]+b*h[j+1,k+1])
        if z>h[r,c]+t*l[2]/(n*q)+1e-8: return False
        t+=step
```

- [ ] 3. 实现 `pair`，用 `dr,dc=np.gradient(h,1/len(h))`，法线 `(-dc,dr,1)` 单位化。N 为点积余弦截断，G 仅比 N 多一个可见性因子；拒绝非方阵、非有限输入或非正步长。复跑 pytest 至通过。

```python
def pair(h,i,shadows=True,step=0.5):
    if h.ndim!=2 or len(h)<3 or h.shape[1]!=len(h) or not np.isfinite(h).all() or step<=0 or not 0<=i<=32:
        raise ValueError('invalid surface, lamp or step')
    dr,dc=np.gradient(h,1/len(h)); l=lights()[i]
    n=np.maximum(0,(-dc*l[0]+dr*l[1]+l[2])/np.sqrt(1+dc*dc+dr*dr))
    v=np.ones_like(h,dtype=bool)
    if shadows:
        for r in range(len(h)):
            for c in range(len(h)): v[r,c]=visible(h,r,c,l,step)
    return n*v,n,v
```

- [ ] 4. 以平面、单脊、极浅脊运行控制脚本。逐灯保存 `max(abs(G-N))`、`max(abs((N-G)-N*(~V)))` 和两种步长在公共区域的掩码不一致率。零差异误差超过 10⁻⁶ 或掩码变化超过 1% 时禁止进入主评测，复查方向和采样。记录 T2 至 `results/controls.json` 与进度表。

```powershell
& $py -m experiments.controls
```

### Task 3: 山水原稿和严格分组

**Files:** Create `src/assets.py`, `assets/hero/layers.svg`, `assets/hero/relief.npy`, `assets/hero/provenance.md`, `experiments/split.json`; Test: `tests/test_assets.py`。

**Interfaces:** Consumes T2 高度单位；Produces `surface(family:str,seed:int,n:int) -> A`（0–1 原稿）、`validate(rows:list[dict]) -> None`；每行 `origin,family,seed,split,sha256`。`origin` 继承原始底图，禁止对派生图重新分配。

- [ ] 1. 先运行分组测试，预期导入失败；用同一来源不同摘要模拟裁切换名。

```python
def test_origin_leak():
    row=dict(origin='rock-1',family='rock',seed=1,split='dev',sha256='a'*64)
    for other in [dict(row,split='test',sha256='b'*64),dict(row,split='test',origin=''),dict(row,split='test',origin='x')]:
        with pytest.raises(ValueError): validate([row,other])
```

```powershell
& $py -m pytest tests/test_assets.py -q
```

- [ ] 2. 编写独立底图生成器。三个族从不同种子重新生成布局，不在同一原图上转角冒充独立样本。形状旋转方向、频谱和峰位均写入参数记录。

```python
from scipy.ndimage import gaussian_filter

def surface(family,seed,n):
    rng=np.random.default_rng(seed); y,x=np.mgrid[0:n,0:n]/n
    if family=='rock':
        h=sum(np.exp(-((y-rng.uniform(.2,.8)-.06*np.sin(x*rng.uniform(5,22)+rng.uniform(0,6)))**2)/rng.uniform(.0003,.004)) for _ in range(5))
    elif family=='groove':
        t=rng.uniform(0,np.pi); u=x*np.cos(t)+y*np.sin(t)
        h=np.sin(rng.uniform(18,64)*u)+.35*np.cos(rng.uniform(12,40)*(u+y*y))
    elif family=='noise': h=gaussian_filter(rng.normal(size=(n,n)),rng.uniform(2,10)*n/256)
    else: raise ValueError(family)
    return (h-h.min())/np.ptp(h)

def validate(rows):
    for key in ('origin','sha256'):
        vals=[r.get(key) for r in rows]
        if not all(vals) or len(set(vals))!=len(vals): raise ValueError(key)
```

- [ ] 3. 生成固定清单：三族按上述顺序编号 f=0..2，每族 j=0..11，种子 `1000*(f+1)+j`，j<4 为开发，j=4 为 E4 抽检，其余同属测试。`origin=族名-种子`；保存小端 float64 数组字节的 SHA256。生成时仅公布测试摘要，验证每族 4/8、共 36 个唯一来源，三档高度派生时才乘比例。不使用通用外部图片导入。复跑分组测试。
- [ ] 4. 单独画山水分层稿：日轮在右上，远峰低缓、中峰沿斜轴、近景水纹细密，四边平整。SVG 留存构图，按同一控制点在 1024² 高度图逐层生成山脊和水纹，柔化接缝，峰谷差先定 0.05。记录控制点和版本，不纳入 `split.json`。

```python
# x,y 为从左上角起算的归一化网格
sun=np.clip(1-((x-.72)**2+(y-.23)**2)/.09**2,0,1)**.5
ridge=.59-.27*np.exp(-((x-.39)/.19)**2)+.025*np.sin(39*x)
peak=np.exp(-((y-ridge)/.065)**2)
far=.5*np.exp(-((y-.39-.05*np.sin(11*x))/.075)**2)
water=.08*(1+np.cos(154*y+3*np.sin(11*x)))*np.exp(-((y-.8)/.09)**2)
rim=np.clip((np.minimum.reduce([x,y,1-x,1-y])-.055)/.045,0,1)
h=gaussian_filter(rim*(.38*sun+far+peak+water),1.5)
h=.05*(h-h.min())/np.ptp(h)
```

- [ ] 5. 用 `pair(h,32)`、`pair(h,0)`、`pair(h,8)` 查看无阴影首帧与两侧投影，检查水纹、山脊能分别读出；若像机械条纹，先重画轮廓再进入 T4。保存前后小样与 T3 摘要。

### Task 4: Blender 真几何、烘焙和平面法线小样

**Files:** Create `src/export.py`, `scenes/cycles.py`, `scenes/hero.blend`, `renders/hero/manifest.json`; Test: `tests/test_export.py`。

**Interfaces:** Consumes `lights()`, `pair(h,i)`, `assets/hero/relief.npy`；Produces `encode(h:A) -> tuple[A,A]`（切线 RGB、烘焙灰度），`src.export --set hero|audit` 输出 `scenes/jobs/{set}.json` 与数值数组。`cycles.py` 读作业清单，写 `G/00.exr` 至 `G/32.exr` 等同编号的线性 EXR、统一显示 PNG 和 `side.png`，清单保留设备、分辨率与采样数。

- [ ] 1. 测试 +Y 法线符号及纹理量程，首跑预期缺模块。

```python
def test_encode():
    h=np.indices((32,32))[0]/3200
    rgb,b=encode(h)
    assert (rgb[...,1]>.5).all() and np.allclose(b,pair(h,32)[0])
    assert np.allclose(np.linalg.norm(rgb*2-1,axis=-1),1)
```

```powershell
& $py -m pytest tests/test_export.py -q
```

- [ ] 2. 编码后复测。G 网格点位于像素中心 `((c+.5)/n-.5,.5-(r+.5)/n,h[r,c])`，从 +Z 看面顶点逆时针。N/B 采用同范围平面，UV 对齐像素中心。Blender `pixels` 从底行写入，仅在导入时翻转数组行，不再翻转绿色通道。

```python
def encode(h):
    dr,dc=np.gradient(h,1/len(h)); v=np.stack([-dc,dr,np.ones_like(h)],-1)
    return .5+.5*v/np.linalg.norm(v,axis=-1,keepdims=True),pair(h,32)[0]
```

- [ ] 3. 用 Blender 自带 `bpy`、NumPy 读取 `allow_pickle=False` 的数据，勿依赖外部环境的 SciPy。场景清空默认物体；正交相机位于 (0,0,2)，尺度 1；黑环境、漫反射节点、平行光。N 用 Non-Color 浮点贴图接 Tangent Normal Map，B 用首帧除以白参考贴漫反射颜色。G 使用平滑几何法线；检查相同白板、相同灯强。显式设定灯的传播方向与向光向量相反。

```python
from mathutils import Vector
sun.rotation_euler=(-Vector(direction)).to_track_quat('-Z','Y').to_euler()
sun.data.angle=0.0
scene.render.engine='CYCLES'; scene.cycles.max_bounces=0
scene.cycles.use_denoising=False; scene.cycles.seed=42
scene.render.image_settings.file_format='OPEN_EXR'
scene.render.image_settings.color_depth='32'
scene.view_settings.view_transform='Standard'; scene.view_settings.exposure=0
```

- [ ] 4. 先生成 256²、8 样本小样，限初灯和两侧灯；将 G 对 B、G 对 N 的初帧线性公共区 MAE 分别写到清单。与 0.01 目标对照，检查侧视厚度、山脊投影、水纹清晰度和掩码边界。任一泄题则回查或标明“原理演示”，不作严格盲测宣传。

```powershell
& $py -m src.export --set hero
```

```powershell
& $bl --background --factory-startup --python-exit-code 1 --python scenes/cycles.py -- --job scenes/jobs/hero.json --preview
```

- [ ] 5. 通过后正式输出 1024²、32 样本起步，三种表示各 33 帧共 99 帧及侧视截面。按帧原子保存和校验，已验证的同配置输出才可续跑；保留 `.blend`、法线、深度及白板参考在非网页路径。用实测帧耗估算总时长。记录 T4。

```powershell
& $bl --background --factory-startup --python-exit-code 1 --python scenes/cycles.py -- --job scenes/jobs/hero.json
```

### Task 5: 冻结前的候选解释与基线

**Files:** Create `src/policy.py`; Test: `tests/test_policy.py`。

**Interfaces:** Consumes `pair`, `crop`, `lights`；Produces `choose(a:A,b:A,method:str,fixed:int,draw:int) -> tuple[int,A,bool]`（灯号、32 项分数、是否退回）。`draw` 仅为独立随机基线抽签，不是噪声种子。方法键 `random,side,fixed,gradient,mean,positive`；`positive` 只去掉反向起伏，其他设置不变。

- [ ] 1. 先测无信息、非法数值与交换不变性。首跑应因没有策略实现而失败。

```python
def test_policy():
    a=np.ones((256,256)); b=a.copy()
    i,s,f=choose(a,b,'mean',7,3)
    assert i==7 and f and s.shape==(32,)
    b[:,120:]=.7
    assert choose(a,b,'gradient',7,3)[0]==choose(b,a,'gradient',7,3)[0]
    b[0,0]=np.nan
    with pytest.raises(ValueError): choose(a,b,'mean',7,3)
```

```powershell
& $py -m pytest tests/test_policy.py -q
```

- [ ] 2. 校验 256² 有限帧和有效灯号。只取 `crop((a+b)/2)`，高斯尺度 2、6；5%–95% 分位差任一小于 0.001 记录退回。将裁剪区域缩到 64² 做预测，代理区域视作单位宽，不二次裁剪；正反两档×两尺度×两深度。代码核心如下。

```python
from scipy.ndimage import gaussian_filter,zoom

def choose(a,b,method,fixed,draw):
    if a.shape!=(256,256) or b.shape!=a.shape or not np.isfinite([a,b]).all(): raise ValueError('frame')
    if fixed not in range(32) or draw not in range(32): raise ValueError('lamp')
    static={'side':0,'fixed':fixed,'random':draw}
    if method in static:
        i=static[method]; return i,np.eye(32)[i],False
    if method not in ('gradient','mean','positive'): raise ValueError('method')
    x=crop((a+b)/2); proxies=[]
    for blur in (2,6):
        z=gaussian_filter(x,blur); lo,hi=np.percentile(z,[5,95])
        if hi-lo<.001: return fixed,np.zeros(32),True
        u=zoom(np.clip((z-lo)/(hi-lo),0,1),64/len(x),order=1)
        for v in ([u] if method=='positive' else [u,1-u]):
            proxies.extend([v*.02,v*.05])
    if method=='gradient':
        dy,dx=np.gradient(x); d=np.stack([dx.ravel(),-dy.ravel()]); axis=np.linalg.eigh(d@d.T)[1][:,-1]
        s=np.r_[np.round(abs(lights()[:16,:2]@axis),12),np.zeros(16)]
    else:
        s=np.zeros(32)
        for h in proxies:
            for i in range(32):
                g,n,_=pair(h,i); s[i]+=np.mean(abs(n-g))/len(proxies)
    return int(np.argmax(s)),s,False
```

- [ ] 3. 复跑测试；增加阶跃亮度沿 X 的 `gradient` 应选 0，`positive` 恰调用 128 次代理渲染、`mean` 256 次。预热计时，以 20 次有噪首帧估算全量时间；若重复开销大，合并共享代理的分数，但验证优化前后 32 项误差 ≤10⁻⁶。记 T5。

### Task 6: 一次曝光和统一判别

**Files:** Create `src/observe.py`, `src/worker.py`; Test: `tests/test_observe.py`。

**Interfaces:** Consumes `choose`, `crop`；Produces `Shot(fetch).take(i:int) -> tuple[A,A]`，`fetch(i)` 为私有帧读取回调；`judge(a:A,b:A,sigma:float) -> tuple[str,float]` 返回 `A/B/?` 和 s。选灯子进程输入只有匿名数组及方法参数，输出 JSON `lamp,scores,fallback,elapsed_ms`。

- [ ] 1. 首跑限次与反号测试应失败。

```python
def test_budget():
    x=np.ones((32,32)); y=x*.8; shot=Shot(lambda i:(x,y))
    with pytest.raises(ValueError): shot.take(32)
    shot.take(0)
    with pytest.raises(RuntimeError): shot.take(1)
    assert [judge(a,b,.01)[0] for a,b in [(x,y),(y,x),(x,x)]]==['B','A','?']
```

```powershell
& $py -m pytest tests/test_observe.py -q
```

- [ ] 2. 仅在灯号合法且锁定后取图。读取失败令该轮无效，不允许换另一个灯。实现阈值并复跑。

```python
class Shot:
    def __init__(self,fetch): self.fetch=fetch; self.used=False
    def take(self,i):
        if self.used: raise RuntimeError('spent')
        if type(i) is not int or i not in range(32): raise ValueError('lamp')
        self.used=True
        return self.fetch(i)

def judge(a,b,sigma):
    d=crop(b-a); s=float(d.mean()); tau=max(1e-6,3*sigma*np.sqrt(2/d.size))
    return ('?' if abs(s)<=tau else ('A' if s>0 else 'B')),s
```

- [ ] 3. 选灯器在独立临时目录运行，只复制 `__init__.py,lights.py,optics.py,policy.py,worker.py` 到其中 `src/`，不要复制任何原始资产。通过标准输入输出逐行 JSON 传输首帧（小端 float64、base64）、固定灯和独立抽签。连续处理，避免每次重新编译。仅允许固定字段；不传原始文件名、标签或噪声种子。独立工作目录是防误读措施，不宣称操作系统级隔离。

```python
import base64, json, sys, time
from src.policy import choose

def decode(s):
    return np.frombuffer(base64.b64decode(s,validate=True),dtype='<f8').reshape(256,256)

def serve():
    for line in sys.stdin:
        q=json.loads(line)
        if set(q)!={'a','b','method','fixed','draw'}: raise ValueError('fields')
        a,b=decode(q['a']),decode(q['b']); t=time.perf_counter()
        i,s,f=choose(a,b,q['method'],q['fixed'],q['draw'])
        print(json.dumps(dict(lamp=i,scores=s.tolist(),fallback=f,elapsed_ms=1000*(time.perf_counter()-t)),allow_nan=False),flush=True)
```

- [ ] 4. 用同一首帧和抽签重跑，篡改未选灯的帧或标签后断言 `lamp,scores,fallback` 不变；向请求加 `label` 键必须失败。记录 T6 观测次数与首帧摘要；禁止把失败请求当成证据不足。

### Task 7: 开发集定标、冻结与批次执行

**Files:** Create `experiments/__init__.py`, `experiments/run.py`, `experiments/protocol.json`; Test: `tests/test_run.py`。

**Interfaces:** Consumes T3 清单、T5 键、T6 worker 和 `Shot`；Produces `schedule(rows:list[dict],split:str) -> iterator[tuple]`、`credit(answer:str,truth:str) -> float`、`results/week1/freeze.json`、`results/week1/predictions.jsonl` 与隔离的 `results/week1/truth.jsonl`。

- [ ] 1. 先用单底图测试重复数、均衡和计分，预期运行模块缺失。

```python
def test_balance():
    rows=[dict(origin='case',split='test')]
    runs=list(schedule(rows,'test'))
    assert len(runs)==60 and sum(x[-1]=='A' for x in runs)==30
    assert [credit(i,'A') for i in ('A','B','?')]==[1,0,.5]
```

```powershell
& $py -m pytest tests/test_run.py -q
```

- [ ] 2. 固定试次顺序和随机流，不用随进程变化的 Python `hash()`。无噪声另建只含每个条件 1 次的文件，不混入 E2。噪声按物理帧生成后再换位，初灯编号 32。抽签独立于标签。

```python
def schedule(rows,split):
    for r in rows:
        if r['split']!=split: continue
        for depth in (1,3,6):
            for rep in range(20): yield r['origin'],depth,rep,('A' if rep%2==0 else 'B')

def credit(answer,truth):
    if truth not in ('A','B') or answer not in ('A','B','?'): raise ValueError('label')
    return .5 if answer=='?' else float(answer==truth)

def noisy(frame,seed,depth,rep,lamp,object_id):
    rng=np.random.default_rng([20261213,seed,depth,rep,lamp,object_id])
    return frame+rng.normal(0,.01,frame.shape)
```

- [ ] 3. `--stage dev` 仅打开开发底图。离线评分器逐灯遍历开发集，统一 `judge` 与 `credit`，取平均得分最大的最小编号。记录配置、初灯、裁剪、种子、方法、模型参数、清单和源码 SHA256，固定灯位写入 `freeze.json`。控制检查不通过不能冻结。复跑单测后计时一个底图全流程，用测得秒数 ×24 估算主批次，保留余量。

```powershell
& $py -m experiments.run --stage dev --run week1
```

- [ ] 4. `--stage test` 只接受冻结摘要一致且输出为空的新批次。逐底图逐高度生成 `pair` 的 G/N 33 帧，写入独立数值缓存；对每种方法新建一次 `Shot`，先持久化选灯，再取图和判别。预测行字段为 `trial,method,input_hash,lamp,scores,fallback,elapsed_ms,exposures,answer,s`，真值行只写 `trial,origin,family,depth,rep,truth,seed`。拒绝重复键、第二次曝光、短写或 SHA256 变化。完成前不显示测试得分。

```python
# 评测器中对已落盘的选择逐一验收，防止整批重复或缺失
from collections import Counter

def check_predictions(rows,methods):
    counts=Counter((r['trial'],r['method']) for r in rows)
    assert all(v==1 for v in counts.values())
    assert all(r['exposures']==1 and r['lamp'] in range(32) for r in rows)
    assert len({r['trial'] for r in rows})==1440
    assert set(r['method'] for r in rows)==set(methods) and len(rows)==1440*len(methods)
```

- [ ] 5. 冻结后才允许执行下方命令。若失败仅恢复已校验且未曝光的单元；已曝光却丢失记录的试次使本批无效。写 T7 批次状态，不把部分记录作为完整结果。

```powershell
& $py -m experiments.run --stage test --run week1
```

### Task 8: E2/E3 统计、E4 独立复核

**Files:** Create `experiments/stats.py`, `experiments/audit.py`, `results/week1/summary.json`, `results/week1/audit.md`; Test: `tests/test_stats.py`。

**Interfaces:** Consumes T7 预测与标签、T4 `--set audit`；Produces `interval(d:A) -> tuple[float,float,float]`，输入 3×8 的底图级配对得分差，输出百分点估计及区间。`summary.json` 提供 `effect_pp,ci95_pp,by_family,by_depth,ablation,unsupported_rate,decisive_accuracy,latency_ms,fallback_rate,regret`。

- [ ] 1. 先检验常数差与伪重复输入，首次预期缺模块。

```python
def test_units():
    assert np.allclose(interval(np.full((3,8),.05)),[5,5,5])
    with pytest.raises(ValueError): interval(np.ones((3,480)))
```

```powershell
& $py -m pytest tests/test_stats.py -q
```

- [ ] 2. 逐试次匹配真值，先按底图平均 3 档 ×20 次，再按族等权；明确作答为零时写 `null` 和分母 0。实现并复跑测试。

```python
def interval(d):
    if d.shape!=(3,8) or not np.isfinite(d).all(): raise ValueError('24 originals required')
    rng=np.random.default_rng(20261213)
    idx=rng.integers(0,8,(2000,3,8))
    b=d[np.arange(3)[None,:,None],idx].mean(axis=(1,2))
    return (100*d.mean(),*np.percentile(100*b,[2.5,97.5]))
```

- [ ] 3. 验收 4,752 张测试基础帧、1,440 个有噪试次、6 方法共 8,640 条预测；无噪声另 432 条。事后逐方向计算随机期望、最佳判别参考与真实差距，绝不回传。出主表、逐底图散点、分组分母、P50/P95、退回率、`mean−positive` 消融；按 `mean−fixed` 取最低、第 12、高位第 24 个底图，平分按来源排序。记录至少两类困难条件，无增益如实呈现。

```powershell
& $py -m experiments.stats --run week1
```

- [ ] 4. E4 仅取预定三个来源、3% 高度，灯号 `[32,0,4,8,12,16,20,24,28]`，各 G/N 两份。不得用主视觉顶替。

```powershell
& $py -m src.export --set audit
```

```powershell
& $bl --background --factory-startup --python-exit-code 1 --python scenes/cycles.py -- --job scenes/jobs/audit.json
```

- [ ] 5. `audit.py` 核对 54 个唯一的 `(origin,representation,lamp)`、EXR 实际存在且线性数组有限，按公共白板缩放。报告首帧 MAE 和阴影位置对照：掩码用 `N−G>0.02`，与对应解析差值掩码算交并比，空并集写“不适用”。报告差异，不合并两条路径的统计量。记 T8。

```python
def overlap(a,b):
    x=a>.02; y=b>.02; union=np.count_nonzero(x|y)
    return float(np.count_nonzero(x&y)/union) if union else None
```

```powershell
& $py -m experiments.audit --run week1
```

### Task 9: 离线盲选与揭晓

**Files:** Create `demo/index.html`, `demo/style.css`, `demo/state.js`, `demo/view.js`, `demo/data.js`, `presentation/pack.py`; Test: `tests/state.test.cjs`。

**Interfaces:** Consumes T4 的 99 张展品 PNG、侧视图、T5 `choose` 与冻结灯位；Produces 可直接双击打开的 `demo/index.html`，`transition(phase,event) -> string`、`ready(images) -> Promise<boolean>`。普通脚本标签，`state.js` 同时导出 CommonJS 供 Node 测试，避免 `file:` 下模块请求与远程 CDN。

- [ ] 1. 先写状态和缺图测试；第一次运行应提示模块不存在。

```javascript
const test=require('node:test'), assert=require('node:assert/strict');
const {transition,ready}=require('../demo/state.js');
test('one exposure',()=>{
  assert.equal(transition('pick','confirm'),'locked');
  assert.throws(()=>transition('locked','confirm'));
  assert.throws(()=>transition('pick','reveal'));
  assert.equal(transition('answer','uncertain'),'review');
});
test('broken frames',async()=>{
  assert.equal(await ready([]),false);
  const bad={decode:async()=>{throw Error('decode')}};
  assert.equal(await ready(Array(66).fill(bad)),false);
});
```

```powershell
node --test tests/state.test.cjs
```

- [ ] 2. 实现并复测。同步锁定再等待图片解码；失败清空两张画布，停止本轮并提示缺失资源。按展示模式只预载当前配对的 66 张图片，按需释放上一组。

```javascript
function transition(phase,event){
  const next={pick:{confirm:'locked'},locked:{shown:'answer'},
    answer:{A:'review',B:'review',uncertain:'review'},review:{reset:'pick'}};
  const value=next[phase]?.[event];
  if(!value)throw Error('invalid transition');
  return value;
}
async function ready(images){
  if(images.length!==66)return false;
  try{await Promise.all(images.map(i=>i.decode()));return images.every(i=>i.naturalWidth>0)}
  catch{return false}
}
if(typeof module!=='undefined')module.exports={transition,ready};
```

- [ ] 3. `pack.py` 将展品路径转成相对路径，逐帧验大小、唯一性和可解码性；用展品 G/N 首帧等比缩到 256²，按同一白参考运行选灯，输出预选灯号。生成本地 `data.js`，仅含展品与复盘数据，不附测试集、深度真值或标签文件。复盘信息不进盲选页面的标题、替代文本和提示。

```python
from PIL import Image
import json

def save_demo(data):
    for name in ('G','B','N'):
        paths=data[name]
        if len(set(paths))!=33 or len(paths)!=33: raise ValueError(name)
        for p in paths:
            with Image.open(Path('demo')/p) as image: image.verify()
    Path('demo/data.js').write_text('window.SHOW='+json.dumps(data)+';',encoding='utf8')
```

- [ ] 4. 首页用横向双画幅、两圈各 16 个可键盘操作的方位按钮、文字角度与一次确认键；只显示 A/B。确认后同时换图；回答后分栏显示“你的选择”和“算法独立回放”，提供山脊/水纹同步放大、同尺度差值图、E0/E1 可见性切换及侧视截面。E0/E1 用另存的同源解析对照帧并标注来源。首周采用设计书允许的预制截面，无需联网加载 WebGL 库。每轮重抽左右，开场 B 不计入算法排名。

```javascript
// 两张图已经解码；lock 在事件回调中同步完成，双击不排队。
function expose(ui,left,right){
  if(ui.phase!=='pick')return;
  ui.phase=transition(ui.phase,'confirm');
  const start=performance.now();
  requestAnimationFrame(()=>{
    ui.left.src=left.src;ui.right.src=right.src;
    requestAnimationFrame(()=>{ui.times.push(performance.now()-start);
      ui.phase=transition(ui.phase,'shown')});
  });
}
```

- [ ] 5. 断网用浏览器打开 `demo/index.html`，检验键盘、双击、证据不足、换位、缺图副本、复盘标签和 1366×768 投影布局。记录确认至双帧刷新代理耗时，注明非精确屏显时延。保存 T9 录屏与异常清单。

### Task 10: 影片、复现包与答辩证据

**Files:** Create `presentation/story.md`, `presentation/film.py`, `presentation/one-more-light.mp4`, `presentation/defense.md`, `README.md`, `docs/sources.md`, `docs/ai-use.md`; Test: `tests/test_film.py`。

**Interfaces:** Consumes `demo/data.js` 对应展品、E0/E1 对照、T8 结果；Produces `cuts() -> list[tuple[str,int]]`，单位秒；输出 `presentation/frames/00000.png` 起连续 1920×1080 帧，30 fps、60 秒、H.264。

- [ ] 1. 首跑测试预期缺影片模块。五幕时码和总时长必须先可验证。

```python
def test_timing():
    assert [s for _,s in cuts()]==[15,10,12,13,10]
    assert sum(s for _,s in cuts())*30==1800
```

```powershell
& $py -m pytest tests/test_film.py -q
```

- [ ] 2. 用 Pillow 画布合成左右同步图及字幕，使用本机可用的中文字体，不分发字体文件。0–15 秒 B 揭晓，15–25 秒 N 反转，25–37 秒选灯与独立回放，37–50 秒阴影对照和截面，末 10 秒总结。实验帧硬切不插值；仅字幕可淡入。先抽查首帧与各分界帧，再导出全部帧。测试复跑通过。

```python
def cuts():
    return [('烘焙纹理',15),('法线反转',10),('只选一次',12),('遮挡与截面',13),('适用边界',10)]
```

```powershell
ffmpeg -n -framerate 30 -start_number 0 -i presentation/frames/%05d.png -frames:v 1800 -c:v libx264 -crf 17 -pix_fmt yuv420p -movflags +faststart presentation/one-more-light.mp4
```

```powershell
ffprobe -v error -select_streams v:0 -show_entries stream=codec_name,width,height,nb_frames,duration -of json presentation/one-more-light.mp4
```

- [ ] 3. 核实 H.264、1920×1080、1,800 帧和 60 秒，关网从头播放一次。附五幕讲稿，明确标注解析图与 Cycles 图，禁止把预渲染切灯说成实时路径追踪。
- [ ] 4. README 按 T1、T2、T3、T4、T7、T8、T9、T10 的实际运行入口逐一记录命令、输入摘要、输出和失败恢复；留一条不触碰封闭集即可复跑的开发底图示例。`docs/sources.md` 对设计书所列五篇研究逐条区分题录、摘要与已核原文，注明观测预算、目标和差异；未读取全文的不比较性能。另列原稿权属、工具和许可。
- [ ] 5. 在 AI 使用说明中据实区分构思、计划、代码与人工核验；答辩稿逐条回答设计书 §8.3 的五个问题，重点演示为何“预渲染 32 帧”不等于“算法试了 32 次”。保存 T10 的视频核验和复算证据。

### Task 11: 首周独立验收

**Files:** Create `results/week1/acceptance.md`; Modify `docs/progress.md`; Test: `tests/test_release.py`。

**Interfaces:** Consumes T8 主表、T9 离线包、T10 影片和说明；Produces 每项“通过 / 未通过 / 未验证”、证据路径、原始值、影响与处理建议。

- [ ] 1. 在未打包的目录先验证缺件会使发布测试失败。发布测试与日常单测分开，以 `OML_RELEASE=1` 显式启用；不能把跳过当作验收成功。

```python
import os, json
from pathlib import Path
import pytest

@pytest.mark.skipif(os.getenv('OML_RELEASE')!='1',reason='release only')
def test_release():
    for p in ['demo/index.html','demo/data.js','presentation/one-more-light.mp4','README.md','docs/ai-use.md','docs/sources.md','results/week1/audit.md']:
        assert Path(p).stat().st_size>0
    p=Path('results/week1/predictions.jsonl')
    rows=[json.loads(x) for x in p.read_text(encoding='utf8').splitlines()]
    assert len(rows)==len({(r['trial'],r['method']) for r in rows})==8640
    assert all(r['exposures']==1 for r in rows)
```

- [ ] 2. 从根目录复跑全套测试和 Node 检查，确认发布测试实际执行，无跳过、无失败；另从 `predictions.jsonl` 与真值表手工复算首个底图的 60 对分数差，与汇总中对应行比较，误差 ≤10⁻⁶。失败只修真实原因，不改主指标或删试次。

```powershell
$env:OML_RELEASE='1'; & $py -m pytest -q -rs
```

```powershell
node --test tests/state.test.cjs
```

- [ ] 3. 断网连续完成 5 轮，覆盖一次左右换位、一次证据不足、一次算法复盘；逐轮记录预加载后双帧刷新耗时，目标每轮 ≤300 毫秒。检查缺图时禁止开始、侧面不提前露出、影片完整可播。截图与计时文件留档。
- [ ] 4. 按设计书 §8.1 五项逐项签收，再单列 §8.2 的八维证据和十项否决条件。早期样本不评定最终 ≥95 分；若首帧泄题、E4 缺失、无法复算或不稳定，明确写“未通过”。保留首周主表，不以新方法覆盖原批次。
- [ ] 5. 写出“观察—原因—适用范围”三句结论，附与假设不一致的样例。终版另行评审：新增每族至少 20 张未看底图、稳健下四分位策略与完整 E3、E5、±1% 增益偏差、文献全文核对及正式报告。仅在独立终测主差值 ≥5 个百分点且 95% 区间下界大于零时声称有实际意义的提升。

## 计划审批与执行方式

本文件只批准后续执行的范围，不代表工作已启动。建议在同一会话按顺序落实，最后独立复核全套产物；也可以逐任务交给独立执行者并在每项后审查。无论采用哪一种，都不能在 T7 冻结前查看封闭评测反馈。