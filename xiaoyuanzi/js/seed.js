/* 示範用的預約：從前兩個月到後三個月，同一天打開永遠排出同一份。飼主和電話都是假的。 */
import { each, nights, plus } from './stay.js?v=64da60be';
/* [飼主, 寵物, 品種, 體型] */
const PEOPLE = `林小姐,可樂,柴犬,m|陳先生,布丁,黃金獵犬,l|黃小姐,糯米,馬爾濟斯,s|張先生,來福,米克斯,m|李小姐,咪咪,橘貓,cat|王先生,多多,柯基,m|吳小姐,花花,三花貓,cat|劉先生,大福,拉不拉多,l|蔡小姐,豆豆,吉娃娃,s|楊先生,黑糖,黑貓,cat|許小姐,妞妞,比熊,s|鄭先生,旺財,台灣犬,m|謝小姐,湯圓,英國短毛貓,cat|洪先生,皮皮,傑克羅素,s|郭小姐,雪球,薩摩耶,l|邱先生,阿福,哈士奇,l|曾小姐,小米,博美,s|廖先生,歐歐,臘腸,s|賴小姐,橘子,橘貓,cat|徐先生,拿鐵,邊境牧羊犬,m|周小姐,毛毛,雪納瑞,s|葉先生,大寶,伯恩山犬,l|蘇小姐,芝麻,米克斯,m|莊先生,波波,巴哥,s|呂小姐,虎子,虎斑貓,cat|江先生,樂樂,米格魯,m`.split('|').map((x, i) => { const [owner, pet, kind, size] = x.split(','); return { owner, pet, kind, size, phone: `0900-000-${101 + i}` }; });
const NOTES = ['', '', '', '怕打雷', '飯要分兩次餵', '早晚各一顆藥，已分好', '不喜歡別人碰腳', '看到球會很激動'], WAYS = ['cash', 'cash', 'bank', 'line'], WEB = ['line', 'line', 'jko', 'px'];

export function seed(stay) {
  const T = stay.today, Y = stay.y, out = [], busy = new Map(); let s = 20261;
  const rnd = n => { s = (s * 1103515245 + 12345) % 2147483648; return Math.floor(s / 65536) % n; };
  const clash = (room, unit, from, to) => each(from, to).some(d => busy.has(`${room}|${unit}|${d}`) || stay.occ.has(`${room}|${unit}|${d}`));
  const put = b => {
    if (clash(b.room, b.unit, b.from, b.to)) return;
    /* web 是在網站上付清的 [方式, 哪天付]；cash 是接走時收的 */
    const { web, cash, ...r } = b, x = { by: 'demo', count: 1, extra: [], note: '', care: [], pays: [], ...r }, n = x.price = stay.price(x).total;
    if (web) { x.vac = true; x.pays.push({ how: web[0], at: web[1], amt: n, web: true }); if (x.state === 'cancel') x.pays.push({ how: web[0], at: plus(web[1], 1), amt: -n, web: true }); } else if (cash) x.pays.push({ how: cash, at: x.to, amt: n });
    if (x.state !== 'cancel') each(x.from, x.to).forEach(d => busy.set(`${x.room}|${x.unit}|${d}`, 1)); out.push(x);
  };
  /* 首屏那五隻，聯絡簿就是首屏看到的內容 */
  const spot = [['m', 'std', 0, '高小姐'], ['s', 'std', 1, '方先生'], ['l', 'big', 0, '潘小姐'], ['cat', 'cat', 0, '簡先生'], ['s', 'yard', 0, '沈小姐']];
  Y.guests.forEach((g, i) => { const [size, room, unit, owner] = spot[i % 5]; put({ guest: i, pet: g.name, kind: g.kind, owner, phone: `0900-000-${201 + i}`, size, room, unit, from: plus(T, -g.d[0]), to: plus(T, g.d[1]), state: 'in', log: { [T]: { eat: g.eat, walk: g.walk, play: g.play, word: g.word } } }); });
  /* 今天一定有人來、有人走、有人等確認 */
  const at = (i, room, unit, a, b, state, more) => put({ ...PEOPLE[i], room, unit, from: plus(T, a), to: plus(T, b), state, ...more });
  at(0, 'std', 2, -3, 0, 'in', { extra: ['bath'] }); at(1, 'big', 1, -2, 0, 'in'); at(4, 'cat', 1, 0, 3, 'ok'); at(2, 'std', 3, 0, 2, 'ok', { note: '飯要分兩次餵' });
  at(3, 'std', 2, 3, 6, 'wait', { extra: ['walk'], care: ['med'], note: '早晚各一顆，已經分好', web: ['line', T] }); at(6, 'cat', 1, 5, 8, 'wait', { care: ['shy', 'first'], note: '會躲起來，不用硬抱', web: ['jko', T] }); at(8, 'std', 3, 4, 5, 'wait', { care: ['touch'], note: '不要碰右後腳', web: ['px', plus(T, -1)] }); at(9, 'cat', 2, -1, 2, 'in'); at(5, 'std', 4, -2, 3, 'in');
  /* 其餘的隨機排，越後面越空。貓咪房和大房間各留一間不排，才訂得到長住 */
  for (const room of Object.keys(Y.room)) for (const unit of stay.units(room)) {
    const keep = ['cat', 'big'].includes(room) && unit === Y.room[room].n - 1;
    for (let d = plus(T, -62 + rnd(4)); d < plus(T, 88);) {
      const n = 1 + rnd(5), to = plus(d, n), ahead = nights(T, d), who = PEOPLE.filter(p => Y.room[room].for.includes(p.size)), p = who[rnd(who.length)], twice = out.some(b => b.owner === p.owner && b.pet === p.pet && b.from < to && b.to > d);
      if (!twice && !(keep && to >= T) && !(ahead < 0 && to >= T) && ahead !== 0) {
        const past = to < T, gone = rnd(14) === 0, state = gone ? 'cancel' : past ? 'out' : 'ok', web = rnd(3) ? [WEB[rnd(4)], plus(ahead > 0 ? T : d, -2 - rnd(18))] : null;
        put({ ...p, room, unit, from: d, to, state, note: NOTES[rnd(NOTES.length)], extra: [rnd(4) === 0 && 'walk', rnd(3) === 0 && 'bath', rnd(6) === 0 && 'ride'].filter(Boolean), ...(web ? { web } : state === 'out' && to < plus(T, -2) ? { cash: WAYS[rnd(4)] } : {}) });
      }
      d = plus(to, rnd(3) + (ahead > 0 ? Math.floor(ahead / 9) : 0));
    }
  }
  return out.sort((a, b) => a.from < b.from ? -1 : 1).map((b, i) => ({ no: 'Y' + (1001 + i), ...b }));
}
