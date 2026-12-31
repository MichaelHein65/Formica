import {readFileSync as read, writeFileSync as write, mkdirSync} from 'node:fs'
import {chromium} from 'playwright'


export function handbook(lang) {
const en=lang==='en'
const repo='https://github.com/MichaelHein65/Formica'
const link=(file,label)=>`<a href="${repo}/blob/main/${file}">${label}</a>`
const fig=(file,label)=>`<figure><img src="${file.includes('/')?file:'bilder/'+file+'.jpg'}" alt="${label}"><figcaption>${label}</figcaption></figure>`
const duo=(a,b)=>'<div class="duo">'+a+b+'</div>'
const para=(title,body)=>`<div><h2>${title}</h2><p>${body}</p></div>`
const tip=t=>'<aside>'+t+'</aside>'
const docs=[]
const page=(category,title,lead,body)=>docs.push(`<section><header><span>Formica</span>${category}</header>
<h1>${title}</h1><p class="lead">${lead}</p><article>${body}</article>
<footer><span>${en?'Woodland terrarium':'Waldterrarium'} &nbsp; / &nbsp; Lasius niger</span><b>${String(docs.length+1).padStart(2,'0')}</b></footer></section>`)
const data=file=>read('docs/'+file+'.csv','utf8').trim().split('\n').slice(1).map(l=>l.split(',').map((x,i)=>i<2?x:Number(x)))
const a=data('Aufbau'),b=data('Winterstart')
const months=en?['Start','Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']:['Start','Jan','Feb','Mär','Apr','Mai','Jun','Jul','Aug','Sep','Okt','Nov','Dez']
const mark=read('web/index.html','utf8').match(/<svg.*?<\/svg>/s)[0]
const x=i=>48+49*i,y=n=>286-n*.415
const line=(series,color)=>`<polyline fill="none" stroke="${color}" stroke-width="4" points="${series.map((r,i)=>x(i)+','+y(r[3])).join(' ')}"/>`+series.map((r,i)=>`<circle cx="${x(i)}" cy="${y(r[3])}" r="5" fill="${color}"/>`).join('')
const chart=`<svg viewBox="0 0 680 340" aria-label="${en?'Monthly worker counts. Both peak in September at 584 and 219.':'Arbeiterinnen an den Monatsenden, Höchstwerte im September mit 584 und 219'}">
${[0,150,300,450,600].map(n=>`<path stroke="#cdd4c6" d="M48 ${y(n)}H650"/><text text-anchor="end" x="37" y="${y(n)+5}">${n}</text>`).join('')}
${months.map((m,i)=>`<text x="${x(i)}" y="316" text-anchor="middle">${m}</text>`).join('')}
${line(a,'#ae4e1b')}${line(b,'#006958')}
<text x="489" y="28" fill="#ae4e1b">584</text><text x="490" y="179" fill="#006958">219</text></svg>`
  return {repo,link,fig,duo,para,tip,docs,page,a,b,months,mark,chart}
}

const css=`
@page{size:A4;margin:0}
@font-face{font-family:Lora;src:url(../node_modules/@fontsource/lora/files/lora-latin-500-normal.woff2)}
@font-face{font-family:Manrope;src:url(../node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2);font-weight:200 800}
*{box-sizing:border-box}
body{margin:0;background:#d3d8d1;color:#203a31;font:500 17px/1.49 Manrope,Arial,sans-serif}
section{width:210mm;height:296.8mm;margin:auto;position:relative;background:#faf9f2;break-after:page;padding:42px 54px 74px}
section:last-child{break-after:auto}
header,footer,.index,.logo,.legend,.devices,.qr{display:flex;align-items:center;justify-content:space-between}
header,footer,.index{letter-spacing:1.75px;text-transform:uppercase;font-size:13px;font-weight:800}
header{border-bottom:1px solid #bec9bc;padding-bottom:14px;color:#884415}
header span,.logo{font:500 27px Lora,serif;color:#153a2b;text-transform:none;letter-spacing:-.7px}
footer{bottom:32px;left:54px;right:54px;position:absolute;border-top:1px solid #bcc5b8;padding-top:13px;color:#4f6655}
footer b{font-size:15px}
h1,h2,p,figure,pre{margin:0}
h1{font:500 42px/1.15 Lora,serif;margin:26px 0 15px;letter-spacing:-1.3px}
.lead{font-size:19px;line-height:1.45;margin-bottom:23px}
article{display:flex;flex-direction:column;gap:21px}
h2{font-size:20px;line-height:1.25;color:#0f523d;font-weight:800;margin-bottom:7px}
.duo{display:grid;grid-template-columns:1fr 1fr;gap:22px}
figure img{width:100%;display:block}
article>figure img{max-height:368px;object-fit:cover}
article>figure img[src*="start."],article>figure img[src*="versorgung."],article>figure img[src*="bericht."]{max-height:394px;object-fit:contain;background:#101511}
figcaption,.small{font-size:14px;color:#466251;margin-top:8px;line-height:1.42}
aside,blockquote{background:#e5eee3;padding:17px 21px;border-left:4px solid #568365;font-size:16px}
blockquote{margin:0;background:#f6e8d1;border-color:#ae551e;font:500 20px/1.42 Lora,serif}
a{color:#006550;text-underline-offset:3px}
pre{background:#112e24;color:#fff4d9;padding:16px 21px;font:16px/1.45 monospace}
code{font:15px monospace}
.legend{font-size:16px}
article svg{font:600 14px Manrope}
table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;font-size:16px}
th,td{text-align:right;padding:7px 10px;border-bottom:1px solid #d5dacd}
thead tr:first-child th{text-align:center;background:#184537;color:white}
thead tr:first-child th:nth-child(2){background:#934619}
th:first-child{text-align:left}
tbody tr:nth-child(odd){background:#edf1e8}
td:nth-child(2),td:nth-child(6){font-weight:800;color:#9e451b;border-left:1px solid #d0d5c9}
td:nth-child(6){color:#005d49}
.devices img{width:76%;height:326px;object-fit:contain}
.devices img+img{width:24%}
.qr{justify-content:flex-start;gap:22px}
.qr img{width:124px}
.cover{background:#112b21;color:#fff6e3;padding-top:60px}
.cover footer,.cover .logo{color:#f5ca87;border-color:#59715e}
.logo{justify-content:flex-start;gap:11px;font-size:35px}
.cover h1{font-size:81px;line-height:1.05;letter-spacing:-3px;margin:55px 0 26px}
.cover p{font-size:21px;line-height:1.45}
.cover img{display:block;width:calc(100% + 108px);height:426px;object-fit:cover;margin:40px -54px 37px}
.index{font-size:13px;letter-spacing:1.15px}
.index b{color:#f5ca87}
body{font-size:16px;line-height:1.43}
h1{font-size:40px;margin:21px 0 12px}
h2{font-size:19px;margin-bottom:6px}
.lead{font-size:18px;margin-bottom:19px}
article{gap:16px}
article>figure img{max-height:341px}
aside{font-size:15px;padding:14px 18px}
section:nth-child(2) article>h2{margin-bottom:-10px}
section:nth-child(10) article>figure img,section:nth-child(14) article>figure img{max-height:291px}
th,td{padding:5px 10px}
table{font-size:15px}
blockquote{font-size:19px}
@media screen{section{margin:26px auto;box-shadow:0 12px 40px #223a3122}}
`
export async function publish(docs,lang) {
const en=lang==='en'
const name=en?'Handbook':'Handbuch'
const title=en?'A Year Underground':'Ein Jahr unter der Erde'
const html=`<!doctype html><html lang="${lang}"><meta charset="utf-8"><title>Formica · ${title}</title><style>${css}</style><body>${docs.join('')}</body></html>`
mkdirSync('output/pdf',{recursive:true})
write(`docs/${name}.html`,html)
const browser=await chromium.launch({channel:'chrome'})
try{
const view=await browser.newPage()
await view.route('http://formica.local/**',route=>route.fulfill({path:new URL(route.request().url()).pathname.slice(1)}))
await view.goto(`http://formica.local/docs/${name}.html`)
await view.emulateMedia({media:'print'})
const gaps=await view.evaluate(async()=>{
  await document.fonts.ready
  for(const img of document.images){
    await img.decode()
    if(img.naturalWidth<=850)continue
    const canvas=document.createElement('canvas')
    canvas.width=Math.min(img.naturalWidth,Math.ceil(img.width*2))
    canvas.height=Math.round(img.naturalHeight*canvas.width/img.naturalWidth)
    canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height)
    img.src=canvas.toDataURL('image/jpeg',.91)
    await img.decode()
  }
  return [...document.querySelectorAll('footer')].map(e=>Math.floor(e.getBoundingClientRect().top-e.previousElementSibling.getBoundingClientRect().bottom))
})
console.log('Footer clearance (px)',gaps)
if(gaps.some(n=>n<10))throw Error('Check page breaks')
await view.pdf({path:`output/pdf/Formica-${name}.pdf`,printBackground:true,preferCSSPageSize:true,outline:true,tagged:true})
}finally{await browser.close()}
}
