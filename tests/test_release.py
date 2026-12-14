import os,json,pytest
from pathlib import Path


@pytest.mark.skipif(os.getenv('OML_RELEASE')!='1',reason='release only')
def test_release():
    for p in ['demo/index.html','demo/data.js','presentation/one-more-light.mp4','README.md','docs/ai-use.md','docs/sources.md','results/week1/audit.md']:
        assert Path(p).stat().st_size>0
    for prefix,n in [('',8640),('clean-',432)]:
        p=Path('results/week1/'+prefix+'predictions.jsonl')
        rows=[json.loads(x) for x in p.read_text().splitlines()]
        assert len(rows)==len({(r['trial'],r['method']) for r in rows})==n
        assert all(r['exposures']==1 for r in rows)
