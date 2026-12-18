#!/bin/bash
set -euo pipefail
cd output/图集/看一眼-v1
python3 - <<'PY'
from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
from hashlib import sha256
out=Path('../PulseRadar-看一眼-静态图集-v1.zip')
files=['看一眼.html','总览.jpg']+[f'{fmt}/{n}.{fmt.lower()}' for fmt in ['PNG','WebP'] for n in range(1,7)]
with ZipFile(out,'w',ZIP_DEFLATED) as z:
    for name in files:
        z.write(name)
with ZipFile(out) as z:
    assert z.namelist()==files and z.testzip() is None
    for name in files:
        assert sha256(z.read(name)).digest()==sha256(Path(name).read_bytes()).digest()
print(len(files),'verified',out.stat().st_size,'bytes')
PY
