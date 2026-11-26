import sys, asyncio
from playwright.async_api import async_playwright
FPS=60; N=int(32.68*FPS)+1
async def worker(k, K):
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files'])
        pg=await b.new_page(viewport={'width':1920,'height':1080}, device_scale_factor=1)
        await pg.goto('file:///home/claude/mp/build/index.html')
        await pg.wait_for_function('window.__ready===true',timeout=120000)
        await pg.evaluate("document.getElementById('ctrl').style.display='none'")
        await pg.wait_for_timeout(500)
        for f in range(k, N, K):
            await pg.evaluate(f'window.__render({f/FPS})')
            await pg.screenshot(path=f'frames/f_{f:05d}.png', clip={'x':0,'y':0,'width':1920,'height':1080})
            if f % 120 == k: print(k, f, flush=True)
        await b.close()
async def main():
    K=int(sys.argv[1]); await asyncio.gather(*[worker(k,K) for k in range(K)])
asyncio.run(main())
