import { cp, mkdir, readdir, readFile, writeFile, rename, stat } from 'node:fs/promises'
import { esc, readPost, postList } from './content.mjs'
import { publicProjects, renderProjects, selectProjects } from '../projects.js'

const base = 'https://zongyandev.github.io'
const template = await readFile('index.html', 'utf8')
const [header, body] = template.split('<main id="main">')
const [home, footer] = body.split('</main>')
const stack = home.match(/<dl>[\s\S]*?<\/dl>/)[0]
const posts = postList(await Promise.all((await readdir('posts'))
  .filter(file=>file.endsWith('.md') && !file.startsWith('_'))
  .map(async file=>readPost(file,await readFile('posts/'+file,'utf8')))))
const pages = new Map()

function page(path, title, desc, content, script='') {
  const section = path.split('/')[1]
  const head = header.replace(/<title>.+?<\/title>/,()=>'<title>'+esc(title)+'</title>')
    .replace(/<meta name="description".+?>/,()=>'<meta name="description" content="'+esc(desc)+'">')
    .replace(/<meta property="og:title".+?>/,()=>'<meta property="og:title" content="'+esc(title)+'">')
    .replace('<!-- page-meta -->','<link rel="canonical" href="'+base+path+'">\n  <meta property="og:url" content="'+base+path+'">'+
      (script ? '\n  <script type="module" src="/'+script+'"></script>' : ''))
    .replace('<a href="/'+section+'/">','<a aria-current="page" href="/'+section+'/">')
  pages.set(path, head+'<main id="main">'+content+'</main>'+footer)
}
function heading(label,title,intro) {
  return '<div class="lead"><div class="eyebrow"><i></i>'+label+'</div><h1>'+title+'<b>。</b></h1><p>'+intro+'</p></div>'
}
function list(items) {
  return '<ol class="notes">'+items.map(p=>`
    <li><a href="${p.url}"><time datetime="${p.date}">${p.date.replaceAll('-',' / ')}</time>
    <div><h3>${esc(p.title)}</h3><p>${esc(p.summary)}</p></div><span aria-hidden="true">↗</span></a></li>`).join('')+'</ol>'
}
const latest = `<section class="wrap latest" aria-labelledby="writing"><div class="eyebrow">01 / BLOG</div>
<div class="row-title"><h2 id="writing">最新筆記</h2><a class="inline" href="/blog/">全部筆記 →</a></div>${list(posts.slice(0,3))}</section>`
page('/', '宗彥 ZongyanDev · 軟體開發與測試', '宗彥的開發筆記。從 C#、.NET 到 TypeScript，透過小型實作探索測試驅動開發。', home.replace('<!-- latest-posts -->',()=>latest))
page('/blog/', '技術筆記 · ZongyanDev','用實際程式碼討論測試案例、邊界條件與自動化流程。',
  '<section class="wrap inner">'+heading('BLOG','技術筆記','從一個具體的問題開始，拆開看程式怎麼運作。')+list(posts).replaceAll('h3>','h2>')+'</section>')
for (const p of posts) {
  const others = posts.filter(x=>x!==p).slice(0,2)
  page(p.url, p.title+' · ZongyanDev', p.summary,`
    <article class="wrap prose">
      <div class="meta"><a href="/blog/">← 技術筆記</a><time datetime="${p.date}">${p.date}</time></div>
      <h1>${esc(p.title)}</h1>${p.html}
      <div class="more"><a class="inline" href="/blog/">全部筆記</a>
      ${others.map(n=>'<a href="'+n.url+'">'+esc(n.title)+' →</a>').join('')}</div>
    </article>`)
}

let projects
try { projects = await publicProjects() }
catch {
  console.warn('GitHub unavailable. Using the public project snapshot.')
  projects = selectProjects(JSON.parse(await readFile('scripts/public-repos.json','utf8')))
}
page('/projects/', '公開作品 · ZongyanDev','查看宗彥在 GitHub 公開維護的專案與原始碼。',`
  <section class="wrap inner">
    ${heading('PROJECTS','公開作品','這裡收錄我公開維護的專案。點選名稱可以直接看原始碼。')}
    <div class="sync"><span id="sync" role="status">建置時收錄 ${projects.length} 個作品</span>
    <a href="https://github.com/ZongyanDev?tab=repositories">全部 Repo ↗</a></div>
    <ul id="repos">${renderProjects(projects)}</ul>
  </section>`, 'projects.js')

page('/tools/', '開發工具 · ZongyanDev','在瀏覽器格式化 JSON、壓成單行，或將中英文標題轉成網址片段。',`
  <section class="wrap inner">
    ${heading('TOOLS','開發工具','輸入內容只在這個分頁處理，不上傳，也不儲存。')}
    <noscript>請啟用 JavaScript 以使用工具。</noscript>
    <section class="utility" id="json"><div><h2>JSON 格式化</h2>
      <p>整理 API 回傳的資料或壓成一行。保留原有鍵名順序與數字精度。</p></div>
      <div><label for="json-input">JSON 內容</label>
      <textarea id="json-input" rows="7" maxlength="100000" spellcheck="false" autocomplete="off">{"name":"ZongyanDev","tools":["C#","TypeScript"],"tested":true}</textarea>
      <div class="actions"><button id="pretty">格式化</button><button id="compact">壓成一行</button><button id="copy-json">複製</button></div>
      <div id="json-message" class="notice" role="status"></div></div>
    </section>
    <section class="utility" id="slug"><div><h2>標題轉網址</h2>
      <p>保留中文與數字，英文轉小寫，把標點或空白合併為連字號。</p></div>
      <div><label for="title-input">標題</label><input id="title-input" value="My First Post 01" autocomplete="off" maxlength="200">
      <label for="slug-result">網址片段</label><input id="slug-result" readonly>
      <div class="actions"><button id="copy-slug">複製網址片段</button></div><div class="notice" id="slug-message" role="status"></div></div>
    </section>
  </section>`, 'tools.js')

page('/about/', '關於宗彥 · ZongyanDev','我用 C# 與 .NET 開發後端服務，也用 TypeScript 和 JavaScript 做前端。',`
  <section class="wrap inner about">
    <div class="about-intro">
      <div>${heading('ABOUT','我是宗彥','我用 C# 和 .NET 開發後端服務，也用 TypeScript 和 JavaScript 做前端。')}
        <p>我習慣先問「哪些輸入最容易讓人誤會？」把答案寫成測試後，再開始實作。日後調整程式結構，也能回頭確認規則有沒有跟著改變。</p>
        <p>這個網站收錄我寫測試、做工具和維護專案時遇到的問題。你可以從<a href="/blog/">技術筆記</a>開始，或直接到<a href="/projects/">作品頁</a>看程式碼。</p>
        <a class="inline" href="https://github.com/ZongyanDev">GitHub · ZongyanDev ↗</a></div>
      <img src="/assets/chick.jpg" width="340" height="340" alt="宗彥的白色大眼雞頭像">
    </div>
    <section class="pair"><h2>常用技術</h2>${stack}</section>
  </section>`)

// Reject broken internal links before changing the publish directory.
for (const [route, html] of pages) {
  for (const [,href] of html.matchAll(/(?:href|src)="([^"]*)"/g)) {
    const target = new URL(href.replaceAll('&amp;','&'), base+route)
    if (target.origin!==base) continue
    const path=target.pathname
    if (pages.has(path)) {
      if (target.hash && !pages.get(path).includes('id="'+decodeURIComponent(target.hash.slice(1))+'"'))
        throw Error('Missing anchor at '+route+' → '+href)
    } else if (!/^\/(assets\/[^/]+|style\.css|pet\.css|pet\.js|pages\.css|site\.js|tools\.js|projects\.js)$/.test(path) ||
      !(await stat(path.slice(1))).isFile()) throw Error('Missing internal link at '+route+' → '+href)
  }
}
const stage = '.build-'+Date.now()
await mkdir(stage)
for(const [path, html] of pages){
  await mkdir(stage+path,{recursive:true})
  await writeFile(stage+path+'index.html',html)
}
for(const file of ['assets','pet.css','pet.js','style.css','site.js','pages.css','tools.js','projects.js']) {
  await cp(file,stage+'/'+file,{recursive:true})
}
await writeFile(stage+'/notes.json', JSON.stringify(posts.slice(0,3).map(({title,date,url})=>({title,date,url})))+'\n')
await writeFile(stage+'/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+
  [...pages.keys()].map(p=>'<url><loc>'+base+p+'</loc></url>').join('')+'</urlset>')
try { await rename('dist',stage+'-previous') } catch(e) { if(e.code!=='ENOENT') throw e }
await rename(stage,'dist')
console.log('Built '+pages.size+' pages, '+posts.length+' posts, '+projects.length+' public projects.')
