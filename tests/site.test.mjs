import test from 'node:test'
import assert from 'node:assert/strict'
import { readPost, postList } from '../scripts/content.mjs'
import { selectProjects, publicProjects, renderProjects } from '../projects.js'
import { formatJSON, slugify } from '../tools.js'
const sample = '# 範例\n\n這是 **測試**。\n\n## 說明\n\n內文'
const file = '2026-12-13-first-note.md'
const repo = { owner:{ login:'ZongyanDev' }, name:'sample', private:false }

test('Markdown title, plain summary, Windows newlines and permalink',()=>{
  const p=readPost(file,sample.replaceAll('\n','\r\n'))
  assert.equal(p.title,'範例')
  assert.equal(p.summary,'這是 測試。')
  assert.equal(p.url,'/blog/first-note/')
  assert.match(p.html,/<h2>說明<\/h2>/)
})
test('bad date, missing heading or empty paragraph stops build',()=>{
  for(const name of ['2026-02-29-note.md','bad.md','2026-12-13-../p.md'])
    assert.throws(()=>readPost(name,sample))
  for(const body of ['# 無摘要','無標題','## 錯誤\n\n摘要']) assert.throws(()=>readPost(file,body))
})
test('prevent duplicate URLs and sort by date',()=>{
  const p=readPost(file,sample)
  const other=readPost('2026-01-01-start.md',sample)
  assert.equal(postList([other,p])[0],p)
  assert.throws(()=>postList([p,{...p,date:'2026-12-12'}]))
})
test('raw HTML and dangerous links are not executed',()=>{
  const p=readPost(file,sample+'\n\n<script>alert(1)</script>\n\n[x](javascript:alert(1))')
  assert.doesNotMatch(p.html,/<script|href="javascript:/)
})
test('filter nonpublic, archived, unrelated and profile repos',()=>{
  const cases=[repo,{...repo,private:true},{...repo,archived:true},{...repo,fork:true},
    {...repo,name:'ZongyanDev'},{...repo,owner:{ login:'other' }},{...repo,name:'bad/name'}]
  assert.deepEqual(selectProjects(cases).map(p=>p.name),['sample'])
})
test('repository descriptions are escaped',()=>{
  assert.doesNotMatch(renderProjects(selectProjects([{...repo,description:'<img src=x>'}])),/<img/)
})
test('request all pages and handle unavailable API',async()=>{
  let pages=0
  const result=await publicProjects(async()=>({ok:true,json:async()=> ++pages===1 ? Array(100).fill(repo) : [repo]}))
  assert.equal(result.length,101)
  await assert.rejects(publicProjects(async()=>({ok:false,status:403})))
})
test('JSON preserves duplicate keys, large numbers and punctuation inside strings',()=>{
  const s='{"key":9007199254740993,"key":"a,] : \\" b","obj":[{},[],false,1.50e+2,null]}'
  assert.equal(formatJSON(formatJSON(s),true),s)
  assert.equal(formatJSON(' [1, 2] '),'[\n  1,\n  2\n]')
  assert.equal(formatJSON(' "Hi" '),'"Hi"')
})
test('broken JSON and excessively deep formatting fail cleanly',()=>{
  assert.throws(()=>formatJSON('{"a":}'))
  assert.throws(()=>formatJSON('['.repeat(103)+'0'+']'.repeat(103)),RangeError)
})
test('title conversion handles mixed text',()=>{
  assert.equal(slugify(' 測試 --- Hello 42! '),'測試-hello-42')
  assert.equal(slugify('！？'), '')
})
