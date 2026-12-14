# 版本与恢复

main 保留确认过的可演示版本。带注释的 v2.0.0 是 2026-12-14 月下渡口的起点，含 60 秒录屏、四关、原版实验室与首周冻结记录。每个独立方向从已确认的基线开 explore/主题 分支，分步提交，推送同名远端。只有经体验确认后才通过合并请求回到 main。不要覆盖旧标签。

## 并排查看原版

在仓库根目录运行，目标目录使用一个未占用的名字。此操作不会切换当前工作目录，也不会改动实验数据。

~~~powershell
git clone --no-hardlinks --branch v2.0.0 . ../court-v2-review
Start-Process ../court-v2-review/demo/index.html
~~~

## 另试一个方向

先用 git status 确认当前分支的工作已提交。若想从同一版出发可将下方 origin/main 换为 v2.0.0。先开分支再动源文件。

~~~powershell
git fetch origin --tags
git switch --no-track -c explore/another-route origin/main
git push -u origin HEAD
~~~

## 哪些内容可恢复

Git 保留可直接离线打开的 demo、场景源稿、构建代码、研究输入和逐试次输出。文件不自动转换行尾，确保冻结哈希不变。以 README 和 docs/courtyard.md 为准重建依赖。修改 studio 后同步构建并提交 demo/court/app.js。切换分支不会切换忽略目录，录屏和打包时要核对所在分支、输入哈希和输出文件名。

工具、缓存、课程讲义、生产用中间数组、原始渲染、截图、帧序列与 ZIP 留在本地。仅从 Git 克隆即可游玩、看影片和读报告。复核首周原始图像必须恢复同批数据，不能把新跑的图像混入 week1。课堂 ZIP 可从对应版本执行 python -m studio.pack 重新生成，时间戳会影响 ZIP 自身的哈希。
