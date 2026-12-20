// Exécuter avec Node.js après toute modification des fichiers, avant publication.
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const root=__dirname, sw=path.join(root,'sw.js');
const files=fs.readdirSync(root).filter(n=>fs.statSync(path.join(root,n)).isFile()&&!['sw.js','build-cache.cjs','_headers'].includes(n)).sort();
const hash=crypto.createHash('sha256');for(const n of files){hash.update(n);hash.update(fs.readFileSync(path.join(root,n)))}
let s=fs.readFileSync(sw,'utf8');
s=s.replace(/const CACHE=.*?;/, "const CACHE='mes-comptes-"+hash.digest('hex').slice(0,16)+"';");
s=s.replace(/const ASSETS=.*?;/,'const ASSETS='+JSON.stringify(files.map(n=>'./'+n))+';');
fs.writeFileSync(sw,s);
