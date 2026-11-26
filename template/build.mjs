import * as esbuild from 'esbuild';
import fs from 'fs';
const r = await esbuild.build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', write: false,
  loader: { '.otf': 'dataurl', '.webp': 'dataurl', '.mp3': 'dataurl', '.jpg': 'dataurl', '.png': 'dataurl', '.svg': 'text' } });
const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const html = fs.readFileSync('src/template.html', 'utf8').replace('/*BUNDLE*/', () => js);
fs.writeFileSync('build/index.html', html);
console.log('ok', (html.length / 1e6).toFixed(2), 'MB');
