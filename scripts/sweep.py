import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=await b.new_page(viewport={'width':1280,'height':800})
        errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append('C:'+m.text) if m.type in ('error','warning') else None)
        await pg.goto('file:///home/claude/mp/build/index.html')
        await pg.wait_for_function('window.__ready===true',timeout=60000)
        r=await pg.evaluate('''()=>{const out=[];const tm=[];for(let f=0;f<=1960;f++){const t=f/60;const a=performance.now();try{window.__render(t)}catch(e){out.push(t.toFixed(3)+' '+e.message)};tm.push([performance.now()-a,t]);
          const bad=[...document.querySelectorAll('#stage *')].filter(e=>e.getAttribute&&((e.getAttribute('style')||'').includes('NaN')||(e.getAttribute('transform')||'').includes('NaN')));
          if(bad.length&&out.length<40) out.push(t.toFixed(3)+' NaN in '+bad.slice(0,3).map(e=>e.className&&e.className.baseVal!==undefined?e.id:e.className).join('|'));}
          tm.sort((a,b)=>b[0]-a[0]);return {out,slow:tm.slice(0,8)}}''')
        print('\n'.join(r['out'][:40])); print('slowest',r['slow']); print('errs',errs[:10])
        await b.close()
asyncio.run(main())
