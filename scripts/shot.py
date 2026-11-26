import sys, asyncio, json
from playwright.async_api import async_playwright
async def main():
    url=sys.argv[1]; mode=sys.argv[2]
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required'])
        pg=await b.new_page(viewport={'width':1920,'height':1080})
        pg.on('console', lambda m: print('CONSOLE',m.text))
        pg.on('pageerror', lambda e: print('PAGEERR',e))
        await pg.goto(url)
        if mode=='eval':
            await pg.wait_for_function('document.title=="DONE"',timeout=20000)
            print(await pg.evaluate(sys.argv[3]))
        else:
            await pg.wait_for_function('window.__ready===true',timeout=60000)
            await pg.evaluate("document.getElementById('ctrl').style.display='none'")
            await pg.wait_for_timeout(300)
            times=json.loads(sys.argv[3]); outdir=sys.argv[4]
            for t in times:
                await pg.evaluate(f'window.__render({t})')
                await pg.screenshot(path=f'{outdir}/t{t:06.2f}.png',clip={'x':0,'y':0,'width':1920,'height':1080})
        await b.close()
asyncio.run(main())
