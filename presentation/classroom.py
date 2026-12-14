"""Export portable teaching material only; no original datasets or tool installation."""
from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
import hashlib,json

out=Path('presentation/one-more-light-classroom.zip')
paths=[p for p in Path('demo').rglob('*') if p.is_file()]
paths+=list(map(Path,['presentation/one-more-light.mp4','presentation/story.md','presentation/defense.md','docs/sources.md','docs/ai-use.md']))
paths+=[Path('results/week1')/n for n in ['report.md','audit.md','summary.json','failure.png','recheck.json','paired.svg','verification.json','interaction.mp4']]
with ZipFile(out,'x',compression=ZIP_DEFLATED) as archive:
    archive.writestr('打开说明.txt','只许再开一盏灯 · 渡口\r\n\r\n完整解压后，双击 demo 目录里的 index.html。\r\n备用视频在 presentation 目录，文件名 one-more-light.mp4。\r\n同目录含讲稿 story.md 和答辩提纲 defense.md。\r\n首周报告见 results/week1/report.md。课堂包不含原始评测缓存和开发环境。'.encode('utf-8-sig'))
    for p in paths: archive.write(p,p.as_posix())
with ZipFile(out) as archive:
    assert archive.testzip() is None
    for p in paths: assert archive.read(p.as_posix())==p.read_bytes()
    info=dict(sha256=hashlib.sha256(out.read_bytes()).hexdigest(),bytes=out.stat().st_size,files=len(archive.namelist()))
    print(info)
    Path('results/week1/package.json').write_text(json.dumps(info,indent=2))
    dst=Path('.tools/classroom-check'); dst.mkdir()
    archive.extractall(dst)
