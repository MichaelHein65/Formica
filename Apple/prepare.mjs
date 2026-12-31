import english from '../web/en.js'
import {writeFileSync as write,readFileSync as read,copyFileSync as copy} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {build} from '../output/apps/tools/node_modules/esbuild/lib/main.js'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
// Ship the same translations to SwiftUI and the embedded browser.
write('Apple/Scene/en.json',JSON.stringify(english,null,2)+'\n')
// WKWebView treats independent file: URLs as opaque origins for WebGL.
// Use exact original PNG bytes as same-document sources for texture uploads.
const textures=Object.fromEntries(['soil','bark','moss'].map(name=>
  [name,'data:image/png;base64,'+read('web/materials/'+name+'.png').toString('base64')]))
copy('node_modules/three/LICENSE','Apple/Scene/THREE-LICENSE.txt')
await build({entryPoints:['Apple/bridge.js'],bundle:true,format:'iife',target:'safari17',minify:true,outfile:'Apple/Scene/render.js',
  plugins:[{name:'native',setup(b){
    b.onResolve({filter:/three\.module\.js$/},()=>({path:process.cwd()+'/node_modules/three/build/three.module.js'}))
    b.onLoad({filter:/web\/habitat\.js$/},args=>({loader:'js',contents:read(args.path,'utf8')
      .replace("loader.load('/'+url+'.png',()=>scene.userData.revision++)",
        "loader.load("+JSON.stringify(textures)+"[url],()=>{scene.userData.revision++;window.textureLoaded(url)},undefined,()=>window.textureFailed(url))")
      .replace('0xffd5a4,14,12','0xffddbc,44,16')
      .replace('nestLight.position.set(-37,-6,15)','nestLight.position.set(-38,-6,19)')
      .replace('scene.add(nestLight)',`scene.add(nestLight)
        const edge=new T.DirectionalLight(0xffedcd,1.15)
        edge.position.set(-30,20,-28)
        scene.add(edge)`)}))
    b.onLoad({filter:/web\/workers\.js$/},args=>({loader:'js',contents:read(args.path,'utf8')
      .replace('pixels<44','pixels<27')
      .replace('1,22,16','1,32,22')
      .replace('1,8,5','1,12,8')
      .replace('.68,1,1,6','.68,1,1,10')}))
    b.onLoad({filter:/web\/scene\.js$/},args=>({loader:'js',contents:read(args.path,'utf8')
      .replaceAll('antialias:false','antialias:true')
      .replace('1.75,devicePixelRatio,2100/w','2.5,Math.max(1.5,devicePixelRatio),2560/w')
      .replace('  frame()\n','  frame()\n  window.didDraw?.()\n')
      .replace('Aktiviere die Grafikbeschleunigung im Browser.','Bitte öffne Formica erneut.')}))
  }}]})
