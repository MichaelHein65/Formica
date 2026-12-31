// Tailscale Serve terminates TLS, strips client identity headers and supplies
// the authenticated login. Listen only on a private Unix socket.
import http from 'node:http'
import {pathToFileURL} from 'node:url'
const reads=new Set(['state','observations'])
const writes=new Set(['mist','water','feed','drop','attach','drain','resume','detach','meadowMist','heathMist'])
export function gateway(owner,socketPath='/run/formica/server.sock'){
  if(!owner)throw Error('Missing Formica owner')
  return http.createServer((req,res)=>{
    res.setHeader('Cache-Control','no-store')
    res.setHeader('Content-Type','application/json')
    function fail(code,error){res.writeHead(code);res.end(JSON.stringify({error}))}
    const h=req.headers
    if(h['tailscale-user-login']!==owner || h['x-formica-app']!=='2' || h.origin || h['sec-fetch-site'])
      return fail(403,'Nur für deine Formica-App über Tailscale.')
    const key=req.url.slice(5),post=req.method==='POST'
    if(!req.url.startsWith('/api/') || !(post?writes.has(key):req.method==='GET' && reads.has(key)))
      return fail(404,'Unbekannte Aktion.')
    if(h['transfer-encoding'] || Number(h['content-length']||0)!==0)return fail(400,'Keine Nutzdaten erwartet.')
    const id=h['x-formica-id']
    if(post && !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id))return fail(400,'Ungültige Kennung.')
    const upstream=http.request({socketPath,path:req.url,method:req.method,
      headers:post?{'X-Formica':'1','X-Formica-Id':id}:{}},reply=>{
      res.writeHead(reply.statusCode)
      reply.on('error',()=>res.destroy())
      reply.pipe(res)
    })
    upstream.setTimeout(15000,()=>upstream.destroy())
    upstream.on('error',()=>res.headersSent?res.destroy():fail(503,'Kolonie vorübergehend nicht erreichbar.'))
    upstream.end()
  })
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  gateway(process.env.FORMICA_OWNER).listen('/run/formica-app/api.sock')
