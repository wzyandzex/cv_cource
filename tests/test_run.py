import pytest
from experiments.run import schedule,credit


def test_balance():
    rows=[dict(origin='case',split='test')]
    runs=list(schedule(rows,'test'))
    assert len(runs)==60 and sum(x[-1]=='A' for x in runs)==30
    assert [credit(i,'A') for i in ('A','B','?')]==[1,0,.5]
    with pytest.raises(ValueError): credit('X','A')
