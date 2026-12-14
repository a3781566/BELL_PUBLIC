const fs = require('node:fs');
const path = require('node:path');
const base = path.resolve(__dirname,'..');
const read = file => fs.readFileSync(path.join(base,file),'utf8');
const data = file => 'data:image/'+(file.endsWith('.jpg')?'jpeg':'png')+';base64,'+fs.readFileSync(path.join(base,file)).toString('base64');
const art = {};
for (const name of 'hero avatar coin bag shop book shield silver gold'.split(' ')) {
  art[name] = data('assets/'+name+'.png');
}
art.sketch = data('assets/design-map.jpg');
art.wares = data('assets/design-shop.jpg');
art.rules = data('assets/design-rules.jpg');
const fields = {
  ...art, island:data('assets/island.png'), art: JSON.stringify(art),
  css:['src/base','src/panel','src/trials','src/mine','src/irrigation','src/fire','src/duo','src/adventure'].map(n=>read(n+'.css')).join('\n'),
  js:['src/audio','src/mine','src/irrigation','src/fire','src/icons','src/trials','src/adventure','src/market','src/rival','src/duo','src/game'].map(n=>read(n+'.js')).join('\n;\n')
};
new Function(fields.js);
const out = read('src/page.html').replace(/\{\{(\w+)\}\}/g,(_,n)=>fields[n]);
const game = path.join(base,'涵涵的冒险岛.html');
fs.writeFileSync(game,out);
console.log('Built',game,fs.statSync(game).size);

