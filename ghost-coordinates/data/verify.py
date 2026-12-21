"""Read-only UT99 AI Toolkit comparison. Run with Python 3 without -O."""
import sys, hashlib, math, json, collections
from pathlib import Path
if not __debug__ or len(sys.argv)!=3:
    raise SystemExit('Run python verify.py TOOLKIT_DIRECTORY MAP_DIRECTORY')
sys.path.insert(0,str(Path(sys.argv[1])/'tools'/'mapatlas'))
import atlas_read, unrpkg
def markers(filename, expected):
    path=Path(sys.argv[2])/filename
    if isinstance(expected,str):expected=(expected,)
    if hashlib.sha1(path.read_bytes()).hexdigest() not in expected:
        raise SystemExit(f'Unexpected file version for {filename}')
    p=unrpkg.Pkg(str(path))
    out={e['name']:atlas_read.actor_props(p,e)[0] for e in p.exports if p.class_name(e)=='InventorySpot'}
    print(filename, len(out))
    return out
city=markers('CityIntro.unr',('07ea8b2224195687f5e44a8d7b414667a9d132b6','2bce5ae348b2d7ef33d54a78f859fe55189192cd'))
beta=markers('CTF-DrearyBETA.unr','e603b132e0b5897bcdea0de0a1f71a5bb3a1fc3e')
retail=markers('CTF-Dreary.unr','609c5320f36e825908bc23f26ed3a6a0d098e116')
assert city.keys()==beta.keys() and len(city)==52 and len(retail)==56
offset=(1664,6656,3840)
totals=collections.Counter()
errors=[]
exact=0
for row in json.loads(Path(__file__).with_name('data.json').read_text()):
    name=row['name']
    c,b=city[name],beta[name]
    assert c['OldLocation']==row['old'] and c['Location']==row['city']
    assert b['Location']==row['beta'] and b.get('markedItem')==row['item']
    errors.append(math.dist([x+d for x,d in zip(c['Location'],offset)],b['Location']))
    exact+=sum(x==y for x,y in zip(c['OldLocation'],b['Location']))
    def paths(obj):
        return {k:v for k,v in obj.items() if k.split('[')[0] in ('Paths','PrunedPaths','upstreamPaths')}
    assert paths(c)==paths(b)
    assert row['cityPaths']==row['betaPaths']
    assert len(paths(c))==sum(map(len,row['cityPaths'].values()))
    for field,values in row['cityPaths'].items():
        for i,v in enumerate(values):
            key=field+(f'[{i}]' if i else '')
            assert c[key]==v
            totals[field]+=1
print('Maximum position error',max(errors))
print('Exact OldLocation coordinates',exact,'of 156')
print('Matching indices',sum(totals.values()),dict(totals))
print('InventorySpot14 in Dreary', beta['InventorySpot14']['markedItem'])
assert len(errors)==52 and max(errors)<.00052 and exact==155 and sum(totals.values())==529
