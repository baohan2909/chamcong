// QUÉT JS CHẾT — cần `npm i acorn acorn-walk` (cài ở thư mục ngoài kho rồi đặt NODE_PATH).
//   node tools/quet_js.js .                      → liệt kê hàm/biến cấp cao nhất không ai gọi (đánh dấu – quét từ index.html + mã chạy ngay)
//   node tools/quet_js.js . --xoa ten1,ten2      → xoá các tên đó (từ chối tên còn nơi gọi)
//   node tools/quet_js.js . --thieu              → nút gọi hàm KHÔNG tồn tại (chạy sau mỗi lần gộp nhánh)
const fs=require('fs'),path=require('path'),acorn=require('acorn'),walk=require('acorn-walk');
const G=process.argv[2];
if(process.argv[3]==='--thieu'){
const ls2=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?ls2(d+'/'+e.name):/\.js$/.test(e.name)?[d+'/'+e.name]:[]);
const def=new Set(),S={};for(const f of ls2(G+'/js')){const s=S[f]=fs.readFileSync(f,'utf8');const a=acorn.parse(s,{ecmaVersion:2023});walk.full(a,n=>{if(n.type==='FunctionDeclaration')def.add(n.id.name);if(n.type==='VariableDeclarator'&&n.id.type==='Identifier')def.add(n.id.name);if(n.type==='AssignmentExpression'){const l=n.left;if(l.type==='MemberExpression'&&!l.computed)def.add(l.property.name);if(l.type==='Identifier')def.add(l.name)}if(/Function/.test(n.type))for(const p of n.params)if(p.type==='Identifier')def.add(p.name)})}
S['index.html']=fs.readFileSync(G+'/index.html','utf8');const BO=new Set('if event this return document window setTimeout clearTimeout location alert parseInt Number String Math JSON confirm encodeURIComponent toggle getElementById try catch typeof var function click Object Array void requestAnimationFrame Supabase supabase matchMedia fetch navigator Date isNaN parseFloat FormData Promise QRCode XLSX ort caches Notification IntersectionObserver ResizeObserver MutationObserver'.split(' '));
const ra={};for(const f in S){for(const m of S[f].matchAll(/\bon(?:click|change|input|blur|focus|keydown|keyup|submit|error|load)=\\?["']([^"]{0,200})/g))for(const k of m[1].matchAll(/(?<![.\w$'])([A-Za-z_$][\w$]*)\s*\(/g))if(!def.has(k[1])&&!BO.has(k[1]))(ra['ON '+k[1]]=ra['ON '+k[1]]||[]).push(path.basename(f));
for(const m of S[f].matchAll(/typeof\s+(?:window\.)?([A-Za-z_$][\w$]*)\s*[!=]==?\s*['"]function/g))if(!def.has(m[1])&&!BO.has(m[1]))(ra['TYPEOF '+m[1]]=ra['TYPEOF '+m[1]]||[]).push(path.basename(f));}
for(const k in ra)console.log(k.replace('ON ','nút gọi: ').replace('TYPEOF ','chỉ hỏi typeof: '),ra[k].length,[...new Set(ra[k])].join(' '));
  process.exit(0);
}
 const ls=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?ls(d+'/'+e.name):/\.js$/.test(e.name)?[d+'/'+e.name]:[]);
const files=[...ls(G+'/js').filter(f=>!/vendor/.test(f)),G+'/sw.js']; const html=fs.readFileSync(G+'/index.html','utf8').replace(/<!--[\s\S]*?-->/g,'');
const src={},defs=[];
for(const f of files){ let s=fs.readFileSync(f,'utf8'); const cm=[]; const ast=acorn.parse(s,{ecmaVersion:2023,onComment:cm});
  let t=s.split(''); for(const c of cm) for(let i=c.start;i<c.end;i++) if(t[i]!=='\n')t[i]=' '; src[f]=t.join('');
  walk.ancestor(ast,{FunctionDeclaration(n,a){defs.push({f,ten:n.id.name,a:n.start,b:n.end,loai:'fn',sau:a.length>2})},
   ExpressionStatement(n){const e=n.expression; if(e.type==='AssignmentExpression'&&e.operator==='='&&e.left.type==='MemberExpression'&&!e.left.computed&&e.left.object.type==='Identifier'&&e.left.object.name==='window'&&/Function|Arrow|Identifier/.test(e.right.type)) defs.push({f,ten:e.left.property.name,a:n.start,b:n.end,loai:'win',ve:e.right.type==='Identifier'?e.right.name:null})},
   VariableDeclaration(n,a){ if(n.declarations.length===1&&n.declarations[0].id.type==='Identifier'&&(n.declarations[0].init==null||/Function|Arrow|Literal|Object|Array|New|Unary/.test(n.declarations[0].init.type))&&/Program|BlockStatement/.test(a[a.length-2].type)) defs.push({f,ten:n.declarations[0].id.name,a:n.start,b:n.end,loai:'var',sau:a.length>2})}});
}
const chet=new Map(); // ten → defs
const all={}; for(const d of defs)(all[d.ten]=all[d.ten]||[]).push(d);
const pos={}; const re=/[A-Za-z_$][\w$]*/g;
for(const f of files){let m; while(m=re.exec(src[f]))(pos[m[0]]=Object.prototype.hasOwnProperty.call(pos,m[0])?pos[m[0]]:[]).push([f,m.index]);}
const htmlW=new Set(html.match(re)||[]);

// đánh dấu – quét: gốc = index.html + mã ngoài mọi định nghĩa; tên sống → mọi tên trong thân nó sống
const theoTep={}; for(const d of defs)(theoTep[d.f]=theoTep[d.f]||[]).push(d);
const chu=(f,i)=>{let k=null;for(const d of theoTep[f]||[])if(i>=d.a&&i<d.b&&(!k||d.b-d.a<k.b-k.a))k=d;return k};
const gocT=new Set(htmlW), trongDef=new Map();
for(const t in all){ if(all[t].every(d=>d.loai==='var'&&d.sau)){gocT.add(t);} }
for(const t in pos){ if(!Object.prototype.hasOwnProperty.call(all,t))continue; for(const[f,i]of pos[t]){ let k=chu(f,i); if(k&&all[t].includes(k)&&/^(async\s+)?(function\s*\*?\s*|window\.|let |const |var )$/.test(src[f].slice(k.a,i))) continue; // chính chỗ khai báo
   if(!k){ gocT.add(t); continue; } if(!trongDef.has(k))trongDef.set(k,new Set()); trongDef.get(k).add(t);} }
const song=new Set(); const ngan=[...gocT].filter(t=>all[t]&&Object.prototype.hasOwnProperty.call(all,t));
while(ngan.length){const t=ngan.pop(); if(song.has(t))continue; song.add(t); for(const d of all[t])for(const u of trongDef.get(d)||[])if(!song.has(u)&&Object.prototype.hasOwnProperty.call(all,u))ngan.push(u);}
for(const t of Object.keys(all))if(!song.has(t)&&!all[t].some(d=>d.loai==='var'&&d.sau))chet.set(t,all[t]);
if(process.argv[3]==='--xoa'){ const ten=new Set(process.argv[4].split(',')); const cat={};
  for(const t of ten){const ds=chet.get(t); if(!ds){console.log('KHÔNG XOÁ (còn nơi gọi):',t);continue} for(const d of ds)(cat[d.f]=cat[d.f]||[]).push(d)}
  for(const f in cat){let s=fs.readFileSync(f,'utf8'); for(const d of cat[f].sort((x,y)=>y.a-x.a)){ let a=d.a,b=d.b; if(cat[f].some(o=>o!==d&&o.a<=a&&o.b>=b))continue; while(s[b]===';'||s[b]===' ')b++; 
      // chú thích liền trên (không cách dòng trống)
      let L=s.lastIndexOf('\n',a-1)+1; if(s.slice(L,a).trim()==='')a=L;
      for(;;){const q=s.lastIndexOf('\n',a-2)+1; const dong=s.slice(q,a).trim(); if(a>0&&/^\/\/(?! ?[═─━=-]{3})/.test(dong)||/^\/\*.*\*\/$/.test(dong)){a=q}else break}
      const cmt=s.slice(b).match(/^[ \t]*\/\/[^\n]*/); if(cmt)b+=cmt[0].length; if(s[b]==='\n')b++; if(s[a-2]==='\n'||a===0)while(s[b]==='\n')b++;
      s=s.slice(0,a)+s.slice(b);} acorn.parse(s,{ecmaVersion:2023}); fs.writeFileSync(f,s); console.log(path.relative(G,f),cat[f].length)}
} else { const o=[...chet].map(([t,ds])=>({t,ds})); o.sort((x,y)=>x.ds[0].f<y.ds[0].f?-1:1); let n=0; for(const{t,ds}of o){const l=ds.reduce((s,d)=>s+src[d.f].slice(d.a,d.b).split('\n').length,0);n+=l;console.log(path.relative(G,ds[0].f).padEnd(44),String(l).padStart(5),ds.map(d=>d.loai+(d.sau?'(trong)':'')).join('/'),t)} console.log('hàm',o.length,'dòng',n); }
