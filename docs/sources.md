# 研究与素材来源

首周只做任务和信息预算对照。五项均已核对题录，下面区分摘要与查阅过的正文部分。没有逐篇通读，也没有跨论文比较性能。

| 文献 | 核对范围与观测预算 | 目标和本项目的区别 |
|---|---|---|
| Deschaintre 等，Single-Image SVBRDF Capture with a Rendering-Aware Deep Network，SIGGRAPH 2018，[作者项目页](https://www-sop.inria.fr/reves/Basilic/2018/DADDB18/) | 摘要、作者版正文网络输入和结果段。单张闪光照片。 | 从照片估计空间变化材质。这里限定两件配对表面，从正光出发再选一个方向。 |
| Tanikawa、Kawahara、Okabe，Online Illumination Planning for Shadow-Robust Photometric Stereo，IW-FCV 2022，80–93，[机构摘要](https://okayama.elsevierpure.com/ja/publications/online-illumination-planning-forshadow-robust-photometric-stereo/) | 摘要。根据已摄图像逐次增加光源，考虑可见性和方向线性独立性。 | 针对阴影下的法线估计。本项目利用被遮挡区域的能量损失进行判别。 |
| Chan 等，ReLeaPS，ICCV 2023，[论文](https://openaccess.thecvf.com/content/ICCV2023/papers/Chan_ReLeaPS__Reinforcement_Learning-based_Illumination_Planning_for_Generalized_Photometric_Stereo_ICCV_2023_paper.pdf) | 摘要、正文问题定义和消融段。按序选择多个方向，有限照明预算。 | 以强化学习规划广义光度立体观测。本项目在 32 个离散方向上进行一次启发式决策。 |
| Kavoosighafi 等，Adaptive Sampling for BRDF Acquisition，Computer Graphics Forum，2025 年在线发表，[出版页](https://doi.org/10.1111/cgf.70289) | 摘要、图 1 与结论。以单图分配后续稀疏采样数量和位置。 | 重建材料反射函数。这里把后续次数固定为一次，测量几何可辨性。 |
| Chan 等，COIL-PS，Optics Express 2026，[收录页](https://pubmed.ncbi.nlm.nih.gov/42071382/) | 核对题录与题名。连续空间在线照明规划，具体观测预算待查原文。 | 目标为光度立体重建。这里关注固定相机、离散灯位和匹配法线平面。 |

## 资产与软件

- 原稿《渡口》由本项目在 AI 辅助下程序构造，见 assets/hero/provenance.md。未外引纹理、音乐、人物图片、论文插图或字体文件。实验底图由 src/assets.py 生成。未对原创成果另行授予开放许可。
- Blender 4.5.17 LTS 便携版采用官方 SHA256 清单核验，ZIP 取自南京大学镜像。Blender 为 GPL 软件，Cycles 核心采用 Apache 2.0。课堂压缩包只含输出成品和网页。
- Python 3.11、NumPy、SciPy、Numba、Pillow、pytest 的安装记录见 results/requirements-lock.txt。Python 采用 PSF 许可，前三个计算包以 BSD 类许可发布，Pillow 使用 HPND 类许可，pytest 为 MIT。以各安装包所附许可及第三方声明为准。
- FFmpeg 本机构建使用 libx264 编码，未分发二进制。Playwright Core 用于自动化测试，Chrome 为本机安装。Windows 宋体和微软雅黑用于本机合成字幕或网页字体回退，课堂包不附字体。课程讲义仅为作业背景，原件保留在 course_pdfs，未放入展示压缩包。
