// 架空CSVのみ。script.js から parseCSV と依存関数を切り出して評価する（DOM不要）。
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'assets/js/script.js'), 'utf8');
function extract(name) {
  const start = src.indexOf(`function ${name}(`);
  if (start < 0) return '';
  let depth = 0, i = src.indexOf('{', start);
  for (let j = i; j < src.length; j++) {
    if (src[j] === '{') depth++;
    if (src[j] === '}' && --depth === 0) return src.slice(start, j + 1);
  }
  throw new Error('unbalanced ' + name);
}
eval(extract('parseCSVRows') + '\n' + extract('parseCSV') + '\n' + extract('parseSenderCSV'));
const H = 'order_id,shipping_postal_code,shipping_state,shipping_city,shipping_address_1,shipping_address_2,shipping_name';
let fail = 0;
function check(name, csv, want) {
  let got;
  try { got = parseCSV(csv); } catch (e) { got = 'THREW: ' + e.message; }
  const ok = JSON.stringify(got) === JSON.stringify(want);
  console.log((ok ? 'PASS' : 'FAIL') + ' ' + name + (ok ? '' : '\n  got  ' + JSON.stringify(got) + '\n  want ' + JSON.stringify(want)));
  if (!ok) fail++;
}
check('plain', H + '\nA1,7000000,サンプル県,サンプル市,中央1-2-3,,山田 太郎\n',
  [{orderId:'A1',postalCode:'7000000',address:'サンプル県サンプル市中央1-2-3',name:'山田 太郎'}]);
check('quoted comma in address', H + '\nA2,7000001,サンプル県,サンプル市,"中央1-2-3, 4号棟",501号室,佐藤 花子\n',
  [{orderId:'A2',postalCode:'7000001',address:'サンプル県サンプル市中央1-2-3, 4号棟501号室',name:'佐藤 花子'}]);
check('quoted newline', H + '\nA3,7000002,サンプル県,サンプル市,"中央1-2-3\n裏通り",,鈴木 一郎\n',
  [{orderId:'A3',postalCode:'7000002',address:'サンプル県サンプル市中央1-2-3\n裏通り',name:'鈴木 一郎'}]);
check('escaped quote', H + '\nA4,7000003,サンプル県,サンプル市,"中央""A""棟",,高橋\n',
  [{orderId:'A4',postalCode:'7000003',address:'サンプル県サンプル市中央"A"棟',name:'高橋'}]);
check('CRLF', H + '\r\nA5,7000004,サンプル県,サンプル市,中央5,,田中\r\n',
  [{orderId:'A5',postalCode:'7000004',address:'サンプル県サンプル市中央5',name:'田中'}]);
check('short row does not throw', H + '\nA6,7000005\n',
  [{orderId:'A6',postalCode:'7000005',address:'',name:''}]);

// 送り主CSV（parseSenderCSV）
const SH = 'organization,name,postal_code,address,website';
function checkSender(name, csv, want) {
  let got;
  try { got = parseSenderCSV(csv); } catch (e) { got = 'THREW: ' + e.message; }
  const ok = JSON.stringify(got) === JSON.stringify(want);
  console.log((ok ? 'PASS' : 'FAIL') + ' sender: ' + name + (ok ? '' : '\n  got  ' + JSON.stringify(got) + '\n  want ' + JSON.stringify(want)));
  if (!ok) fail++;
}
checkSender('plain', SH + '\nサンプル店,山田 太郎,700-0000,サンプル県サンプル市中央1-2-3,https://example.com\n',
  {organization:'サンプル店',name:'山田 太郎',postalCode:'700-0000',address:'サンプル県サンプル市中央1-2-3',website:'https://example.com'});
checkSender('CRLF', SH + '\r\nサンプル店,山田 太郎,700-0000,サンプル県サンプル市中央1-2-3,https://example.com\r\n',
  {organization:'サンプル店',name:'山田 太郎',postalCode:'700-0000',address:'サンプル県サンプル市中央1-2-3',website:'https://example.com'});
checkSender('quoted comma in address', SH + '\nサンプル店,佐藤 花子,700-0001,"サンプル市中央1-2-3, 4号棟",https://example.com\n',
  {organization:'サンプル店',name:'佐藤 花子',postalCode:'700-0001',address:'サンプル市中央1-2-3, 4号棟',website:'https://example.com'});
checkSender('quoted newline', SH + '\nサンプル店,鈴木 一郎,700-0002,"サンプル市中央1-2-3\n裏通り",https://example.com\n',
  {organization:'サンプル店',name:'鈴木 一郎',postalCode:'700-0002',address:'サンプル市中央1-2-3\n裏通り',website:'https://example.com'});
checkSender('escaped quote', SH + '\n"サンプル""A""店",高橋,700-0003,サンプル市中央,https://example.com\n',
  {organization:'サンプル"A"店',name:'高橋',postalCode:'700-0003',address:'サンプル市中央',website:'https://example.com'});
checkSender('short row does not throw', SH + '\nサンプル店,田中\n',
  {organization:'サンプル店',name:'田中',postalCode:'',address:'',website:''});
checkSender('header only returns null', SH + '\n', null);
checkSender('missing required header returns null', 'organization,name,postal_code,address\nサンプル店,田中,700-0000,サンプル市\n', null);
process.exit(fail ? 1 : 0);
