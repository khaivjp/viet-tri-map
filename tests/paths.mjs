import assert from 'node:assert/strict'
import {readdirSync,readFileSync,existsSync} from 'node:fs'
import {Script} from 'node:vm'
const root=new URL('../docs/',import.meta.url)
const read=name=>readFileSync(new URL(name,root),'utf8')
const html=read('index.html')
const base=new URL('https://khaivjp.github.io/viet-tri-map/')
const refs=[...html.matchAll(/(?:src|href)="([^"]+)"|url\(([^)]+)\)/g)].map(m=>m[1]||m[2])
for(const name of readdirSync(root).filter(n=>n.endsWith('.js'))){
  for(const [,path] of read(name).matchAll(/from ['"](.+?)['"]/g))refs.push(path)
}
for(const ref of refs){
  if(/^(?:#|data:|https?:|mailto:)/.test(ref))continue
  const url=new URL(ref,base)
  assert.ok(url.href.startsWith(base.href),ref+' outside Pages path')
  assert.ok(existsSync(new URL(url.href.slice(base.href.length),root)),ref+' missing')
}
for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) new Script(m[1])
assert.ok(html.includes('#ban-mach')&&html.includes('#bai-moi'))
assert.ok(existsSync(new URL('.nojekyll',root)))
assert.equal(readFileSync(new URL('parts.png',root)).subarray(0,8).toString('hex'),'89504e470d0a1a0a')
console.log('OK · Tài nguyên, đường dẫn GitHub Pages và mã nội tuyến.')
