// يجمع src في ملفين: dist/shater.html (فيه المعلّم المدمج) و dist/shater-artifact.html (لنشره داخل Claude)
import {readFileSync as read, writeFileSync, mkdirSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {build} from 'esbuild';

const root = new URL('.', import.meta.url).pathname;
const text = p => read(root + p, 'utf8');
const safe = s => s.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');

const lib = await build({
  stdin: {contents: 'export {Wllama} from "@wllama/wllama"', resolveDir: root},
  bundle: true, minify: true, write: false, format: 'iife', globalName: 'wllamaLib', platform: 'browser', charset: 'ascii', logLevel: 'error',
  // كروم يرفض module worker من blob لما تنفتح الصفحة كملف (file://)، والنوع العادي يشتغل في الحالتين
  plugins: [{name: 'classic-worker', setup(b) {
    b.onLoad({filter: /wllama[\\/]esm[\\/]index\.js$/}, a => {
      const src = String(read(a.path)), out = src.replace('new Worker(workerURL, { type: "module" })', 'new Worker(workerURL)');
      if (out === src) throw new Error('wllama تغيّر: راجع إنشاء الـ worker');
      return {contents: out, loader: 'js'};
    });
  }}]
});
// محرّك llama.cpp مضغوط داخل الصفحة، ينفك أول ما يشغّل المستخدم المعلّم
const engine = gzipSync(read(root + 'node_modules/@wllama/wllama/esm/wasm/wllama.wasm'), {level: 9}).toString('base64');

const fonts = [['Playpen Sans Arabic', 'playpen-sans-arabic', [500, 700]], ['IBM Plex Sans Arabic', 'ibm-plex-sans-arabic', [400, 600]]];
const ranges = {arabic: 'U+0600-06FF,U+0750-077F,U+200C-200F,U+FB50-FDFF,U+FE70-FEFF', latin: 'U+0000-00FF,U+2010-2027,U+2030-206F,U+20AC,U+2122'};
let css = '';
for (const [name, pkg, weights] of fonts) for (const w of weights) for (const s in ranges) {
  const data = read(`${root}node_modules/@fontsource/${pkg}/files/${pkg}-${s}-${w}-normal.woff2`).toString('base64');
  css += `@font-face{font-family:'${name}';font-weight:${w};src:url(data:font/woff2;base64,${data}) format('woff2');unicode-range:${ranges[s]}}`;
}

const js = n => '<script>' + safe(n === 'wllama' ? lib.outputFiles[0].text : text('src/' + n)) + '</script>';
let html = text('src/index.html');
const swap = (a, b) => { if (!html.includes(a)) throw Error('ما لقيت في index.html: ' + a); html = html.replace(a, () => b); };
swap('</title>', '</title>\n<!-- MIT. PDF.js: Apache-2.0, JSZip: MIT, wllama and llama.cpp: MIT, fonts: SIL OFL 1.1 -->');
swap(html.match(/<link href="https:\/\/fonts[^>]*>/)[0], `<style>${css}</style>`);
swap('<script src="pdf.min.js"></script>', js('pdf.worker.min.js') + js('pdf.min.js'));
swap('<script src="jszip.min.js"></script>', js('jszip.min.js'));
swap('<script src="files.js"></script>', js('files.js'));
const artifact = html.replace('<script src="app.js"></script>', () => js('app.js'));
swap('<script src="app.js"></script>', '<script type="text/plain" id="wllama-wasm">' + engine + '</script>' + js('wllama') + js('app.js') + js('local.js'));

mkdirSync(root + 'dist', {recursive: true});
for (const [name, data] of [['shater.html', html], ['shater-artifact.html', artifact]]) {
  writeFileSync(root + 'dist/' + name, data);
  console.log('dist/' + name, (data.length / 1048576).toFixed(1), 'MB');
}
