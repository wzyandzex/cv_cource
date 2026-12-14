from presentation.film import cuts


def test_timing():
    assert [s for _,s in cuts()]==[15,10,12,13,10]
    assert sum(s for _,s in cuts())*30==1800
