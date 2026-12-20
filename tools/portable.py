"""Run python -m tools.portable from the project root with Node and Vite installed."""
from pathlib import Path
import base64,json,subprocess
from backend.seed import initial
from backend.language import ALIASES,NOUNS,COLORS,NUMBERS

def bundle():
    subprocess.run(["node","--input-type=module","-e","import {build} from 'vite';await build({build:{outDir:'work/standalone',rolldownOptions:{output:{codeSplitting:false}}}})"],check=True)
    p=Path("work/standalone/assets")
    js=next(p.glob("*.js")).read_text(encoding="utf8")
    css=next(p.glob("*.css")).read_text(encoding="utf8")
    data=dict(seeds=initial(),vectors=json.loads(Path("backend/vectors.json").read_text()),aliases=ALIASES,nouns=sorted(NOUNS),colors=sorted(COLORS),numbers=NUMBERS)
    photos={name:'data:image/webp;base64,'+base64.b64encode(Path(f'public/{name}.webp').read_bytes()).decode() for name in ('loft','gallery','lab')}
    stub='window.sceneImages='+json.dumps(photos)+';window.trainingBundle='+json.dumps(data)+';\n'+Path('tools/offline.js').read_text(encoding='utf8')
    css=css.replace('url(/loft.webp)','none')
    output='<!doctype html><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1"><title>ClueGraph · Offline training</title><style>'+css+'</style><div id="root"></div><script type="module">'+stub+'\n;'+js.replace('</script','<\\/script')+'</script>'
    Path('ClueGraph.html').write_text(output,encoding='utf8')
if __name__=="__main__":bundle()
