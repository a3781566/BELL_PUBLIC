(() => {
  'use strict';

  const catalog = {
    ...window.Adventure.gear,
    speed: ['光速', 5000, 'bolt', '每回合多走 1 步，永久有效。'],
    seal: ['固锁器', 10000, 'lock', '锁住爱心，抵挡一次伤害。'],
    shield: ['多功能护盾', 10000, 'shield', '增加 1 层护盾，抵挡一次伤害。'],
    cards: ['防护卡 ×5', 40000, 'shield', '一包 5 张，每张能抵挡一次伤害。'],
    free: ['无限免费卡', 40000, 'heart', '在恢复站补充爱心，永远免费。'],
    triple: ['三层护盾', 50000, 'shield', '增加 3 层护盾，每层抵挡一次伤害。'],
    key: ['解锁卡', 100000, 'key', '获得一次传送机会。'],
    magic: ['万能卡', 100000, 'star', '永久免伤，采到的矿石翻倍。'],
    half: ['半价交易卡', 100000, 'coin', '商店里的商品永久半价。'],
    bike: ['自行车', 3000, 'bike', '在陆地上骑行，随时可以下车。'],
    boat: ['小船', 5000, 'boat', '坐船在海上移动，随时可以下船。']
  };
  const ids = Object.keys(catalog);
  const permanent = [...Object.keys(window.Adventure.gear), 'speed', 'free', 'magic', 'half', 'bike', 'boat'];
  const initial = () => Object.fromEntries(ids.map(id => [id, 5]));
  const price = (p, id) => ids.includes(id) ? catalog[id][1] / (p.active.half ? 2 : 1) : 0;

  function buy(p, stock, id) {
    if (!ids.includes(id)) return '没有这件商品。';
    if (permanent.includes(id) && (p.bag[id] || p.active[id])) return '你已经有这件道具啦！';
    if (!(stock[id] >= 1)) return '暂时卖完了，等补货后再来吧。';
    const cost = price(p, id);
    if (!(p.cash >= cost)) return '金币不够，先去卖矿石吧。';
    p.cash -= cost;
    stock[id]--;
    p.bag[id] = (p.bag[id] || 0) + (id === 'cards' ? 5 : 1);
    return '';
  }

  function use(p, id) {
    if (!ids.includes(id) || !(p.bag[id] >= 1)) return '背包里没有这件道具。';
    if (id === 'bike' || id === 'boat') {
      p.active[id] = !p.active[id];
    } else if (permanent.includes(id)) {
      if (p.active[id]) return '这件道具已经生效啦！';
      p.active[id] = true;
    } else {
      const effect = id === 'key' ? 'key' : 'guard';
      p.bag[id]--;
      p.active[effect] = (p.active[effect] || 0) + (id === 'triple' ? 3 : 1);
    }
    return '';
  }

  function restock(stock) {
    let total = 0;
    for (const id of ids) {
      const added = Math.min(2, 5 - stock[id]);
      if (added > 0) {
        stock[id] += added;
        total += added;
      }
    }
    return total;
  }

  function damage(p, n) {
    if (!Number.isSafeInteger(n) || n <= 0 || p.life <= 0) return '没有损失爱心。';
    if (p.active.magic) return '万能卡挡住了伤害！';
    if (p.active.guard > 0) {
      p.active.guard--;
      return '护盾挡住了伤害，还剩 ' + p.active.guard + ' 层。';
    }
    const lost = Math.min(p.life, n);
    p.life -= lost;
    return '掉了 ' + lost + ' 颗爱心。';
  }

  function sell(p, id, grams) {
    if (id !== 'gold' && id !== 'silver') return 0;
    if (!Number.isSafeInteger(grams) || grams <= 0 || !(p[id] >= grams)) return 0;
    const income = grams * (id === 'gold' ? 50 : 10);
    if (!Number.isSafeInteger(p.cash + income)) return 0;
    p[id] -= grams;
    p.cash += income;
    return income;
  }

  window.BoardMarket = {catalog, initial, price, buy, use, restock, damage, sell};
})();
