"""Package the courtyard independently of the frozen week-one bundle."""
from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
import hashlib,json
from experiments.run import frozen

frozen(Path("results/week1"))
out=Path("presentation/moonlit-court-classroom.zip")
files=sorted(p for p in Path("demo").rglob("*") if p.is_file())
files += list(map(Path,["presentation/moonlit-court.mp4","docs/courtyard.md","docs/ai-use.md","docs/sources.md","results/week1/report.md","results/week1/paired.svg","results/week1/failure.png"]))
with ZipFile(out,"w",compression=ZIP_DEFLATED) as z:
    z.writestr("打开说明.txt",("月下渡口 · 只许再开一盏灯\r\n完整解压后双击 demo/index.html。\r\n"
        "右上角漫游庭院可走动。先移灯看山影，再进入四关辨真。\r\n"
        "演示说明见 docs/courtyard.md。原版实验室在 demo/lab.html。\r\n"
        "无声实机录屏在 presentation/moonlit-court.mp4。").encode("utf-8-sig"))
    for p in files:z.write(p,p.as_posix())
with ZipFile(out) as z:
    assert z.testzip() is None
    assert all(z.read(p.as_posix())==p.read_bytes() for p in files)
    digest=hashlib.sha256(out.read_bytes()).hexdigest()
    dst=Path(".tools/court-check")/digest[:12]
    z.extractall(dst)
    result=dict(sha256=digest,bytes=out.stat().st_size,files=len(z.namelist()),entry=(dst/"demo/index.html").as_posix())
    Path("results/courtyard/package.json").write_text(json.dumps(result,indent=2))
    print(result)

