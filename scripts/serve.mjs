import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'

const base = resolve('dist')
const mime = {'.json':'application/json','.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.jpg':'image/jpeg','.webp':'image/webp','.xml':'application/xml'}
const port = 5188
createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url,'http://localhost').pathname)
    const file = resolve(base, '.'+path+(path.endsWith('/') ? 'index.html' : ''))
    if (!file.startsWith(base + sep)) throw Error()
    const data = await readFile(file)
    res.writeHead(200, {'Content-Type': mime[extname(file)] || 'application/octet-stream'})
    res.end(data)
  } catch {
    res.writeHead(404)
    res.end('Not found')
  }
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port))
