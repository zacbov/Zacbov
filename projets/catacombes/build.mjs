import {build} from 'esbuild'; import {readFileSync,writeFileSync,mkdirSync} from 'fs';
import {garde} from './garde.mjs'; garde();
const r=await build({entryPoints:['src/main.js'],bundle:true,minify:true,format:'iife',target:'es2020',write:false,logLevel:'warning'});
const js=r.outputFiles[0].text.replace(/<\/script/g,'<\\/script'); const h=readFileSync('src/shell.html','utf8'); if(!h.includes('<!--JEU-->')) throw 'repère absent';
mkdirSync('dist',{recursive:true}); writeFileSync('dist/catacombes.html',h.replace('<!--JEU-->',()=>'<script>'+js+'</script>')); writeFileSync('dist/jeu.js',js); console.log((h.length+js.length)/1024|0,'Ko');
