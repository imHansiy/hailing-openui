"""Aggregate licenses from the lockfile for redistributing this build."""
from pathlib import Path
from collections import defaultdict
import json
groups=defaultdict(list)
packages=json.loads(Path('package-lock.json').read_text())['packages']
for path,meta in packages.items():
    if not path or meta.get('dev'):continue
    p=Path(path)
    if not p.is_dir():continue
    files=[f for f in p.iterdir() if f.is_file() and f.name.lower().split('.')[0] in {'copying','license','licence','notice','license-mit','license-apache'}]
    ref=path.split('node_modules/')[-1]+' '+meta['version']+' ('+meta.get('license','See upstream')+')'
    key='\n'.join(f.read_text(errors='replace') for f in sorted(files)) or 'Refer to the upstream package license for this module.'
    groups[key].append(ref)
Path('../THIRD_PARTY_NOTICES.txt').write_text('OpenUI and dependencies in the build environment\n\n'+'\n\n'.join('\n'.join(names)+'\n\n'+body for body,names in groups.items()))
