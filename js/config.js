/* ============================================================
 *  ★画面が止まったことを、その場で知らせる
 *
 *  2026年9月5日、消し忘れた1行でマネージのトップが止まりました。
 *  画面は途中まで描いて終わり、**どこにも何も出ませんでした**。
 *  出ていたのは、普段誰も開かない開発者ツールの中だけです。
 *  たまたま別件でそこを見た人がいたから見つかりました。
 *
 *  CLAUDE.md の「黙って失敗しない」は、保存には効いていましたが
 *  （storeFail → showStoreError）、**コードの止まりには効いていません**でした。
 *  ここでそろえます。
 *
 *  ★見た目は CSS に頼りません。シフトの提出ページは style.css を読まないので、
 *    そこでも必ず出るように、字と色をこの中に書いています。
 *  ★このファイルは4つのアプリ全てが一番はじめに読みます。
 *    だから、ここに置けば全部に効きます。
 * ============================================================ */
(function () {
  // ★ブラウザ以外で読まれることがあります。検算は jsc で config.js を
  //   読み込むので、ここで window を当てにすると**検算が落ちます**
  //   （2026-09-05、実際に シフトの test.js を落としました）。
  if (typeof window === 'undefined'
      || typeof window.addEventListener !== 'function') return;

  var 出したもの = '';

  function 知らせる(なに, どこ) {
    try {
      var 印 = String(なに) + '|' + String(どこ);
      if (印 === 出したもの) return;      // 同じものを何度も出しません
      出したもの = 印;

      var 帯 = document.getElementById('appError');
      if (!帯) {
        var 親 = document.body || document.documentElement;
        if (!親) return;
        帯 = document.createElement('div');
        帯.id = 'appError';
        帯.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:9500;'
          + 'background:#c0392b;color:#fff;font-size:14px;font-weight:700;'
          + 'line-height:1.5;text-align:center;'
          + 'padding:12px 16px calc(12px + env(safe-area-inset-bottom));';
        親.appendChild(帯);
      }
      帯.textContent = '⚠ アプリで問題が起きました。この画面を見せてください。'
        + '（' + なに + ' ／ ' + どこ + '）';
    } catch (e) {
      /* 知らせる側で転ばないこと。ここで投げると、また黙って終わります */
    }
  }

  /**
   * どのファイルの何行目か
   *
   * ★非同期の中で転ぶと e.filename が空になります（2026-09-05に実際そうでした）。
   *   そのときは stack の1本目から拾います。**場所が一番知りたい情報**です。
   */
  function 場所(err, ファイル, 行) {
    if (ファイル) return String(ファイル).split('/').pop() + ':' + (行 || '?');
    var st = (err && err.stack) || '';
    var m = st.match(/([^/\s()]+\.js):(\d+)/);
    return m ? (m[1] + ':' + m[2]) : '';
  }

  window.addEventListener('error', function (e) {
    // 画像の読み込み失敗などは e.message を持ちません。そこは拾いません
    if (!e || !e.message) return;
    知らせる(e.message, 場所(e.error, e.filename, e.lineno) || '場所は分かりません');
  });

  window.addEventListener('unhandledrejection', function (e) {
    if (!e) return;
    var r = e.reason;
    知らせる((r && r.message) || String(r), 場所(r) || '待っていた処理');
  });
})();

/* ============================================================
 *  設定ファイル
 *  ここだけ編集すれば「店舗」「確認項目」を変更できます。
 *  他のファイルは触らなくてOKです。
 * ============================================================ */

const APP = {
  title: 'T3 Works',
  company: 'T3Dining株式会社',
  logo: 'img/t3dining.png', // ヘッダーに出る会社ロゴ

  // ★月間表（縦=確認項目／横=1〜31日のマトリクス）を使うかどうか
  //   false … 「日別／月間表」の切替ボタンごと消えて、日別だけになります
  //   true  … 月間表が復活します（機能は消していないので、ここを true にするだけ）
  showMonthView: false,

  // ★全店舗で共有するための接続先（同期と ping。シフトの提出もここへ）
  //   空のあいだは今までどおり「この端末の中だけ」で動きます。
  //   ★2026-09-19 から Cloudflare の口です（決裁.md「Cloudflare 移行」）。切り替える（GAS の `切り替える`）までは、
  //     Cloudflare が頼みを GAS へそのまま回します（中継）。記録の本体はシートのままです。
  //   ★戻すときは、ここを下の gasUrl と同じにして公開します（Cloudflare を通らなくなります）
  syncUrl: 'https://t3works-sync.t3dining.workers.dev/',

  // ★Apps Script のウェブアプリURL（ジャーナル・日報の頼みごと＝Sync.ask はここへ）
  //   ★GAS の版の確かめ（道具/公開する.py・ダブルクリック/*.command）も、この URL を見ます
  gasUrl: 'https://script.google.com/macros/s/AKfycbzzLm89vm45kaMHcAMPb9DsrYxFeZwW-Q6UDo2NITHEPBUK3hSslVWiLONEPGxpPCVW/exec',

  // ★「今日」が切り替わる時刻（時）
  //   締め作業が0時をまたぐことが多いので、朝までは前の日あつかいにします。
  //   6 … 朝6時に翌日へ切り替わる（0 にすると 0時ちょうどで切り替わります）
  dayStartHour: 6,

  storageKey: 't3d-check-v1', // ← 変更するとデータが分かれるので通常は触らない
};

/**
 * ワークスを**配るとき**の URL と、その QR コード（2026-09-18、ko-dai さんの指示）
 *
 * ★T3Dining の欄の一番下「QRコード・URL」で出します（js/share.js）。
 *   シフト提出の分は、シフトの見出しの `SHIFT_SHARE_URL` ／ `SHIFT_QR_IMG` を使います（同じ考え方です）。
 * ★うしろの `?openExternalBrowser=1` は **LINE の決まりごと**です。LINE の中のブラウザでは
 *   合言葉や番号を覚えておけず、ホーム画面にも足せないので、LINE で読んでも Safari などで開くようにします。
 *   アプリはこの印を読まないので、動きは変わりません（js/update.js は元の印を残したまま自分の印を足します）。
 * ★**QR の絵（`img/works-qr.png`）はこの URL から作ってあります。**
 *   URL を変えたら、`swift 素材/ワークスのQRを作る.swift` で作り直してください。
 *   道具はここを読んで作り、読み直して1文字も同じか確かめます。
 * ★**合言葉も番号も入れません。**全員が同じ QR を使います。
 */
const WORKS_SHARE_URL = 'https://t3dining.github.io/T3Works/?openExternalBrowser=1';
const WORKS_QR_IMG = 'img/works-qr.png';

/**
 * 業務上の「今日」
 *
 * 朝 APP.dayStartHour 時より前は、前の日として扱います。
 * 例）8月14日の 1:00 → 「8月13日」。
 *     26時までの締め作業でも、開くページは前の日のままです。
 */
function businessDate(now) {
  const d = now ? new Date(now) : new Date();
  d.setHours(d.getHours() - (APP.dayStartHour || 0));
  return d;
}

/* ------------------------------------------------------------
 *  全角で入れたものを半角に直す
 *
 *  iPhone や iPad の日本語キーボードのままだと「１２．６」のように
 *  全角で入ってしまい、そのままでは数字として読めません。
 *  数字を入れる欄では、入力中に半角へ直しています。
 *
 *  ※ そのために、数字の欄は type="number" ではなく type="text" です。
 *    type="number" は全角が入った瞬間に中身を空にしてしまい、
 *    こちらから読み取って直すことすらできないためです。
 *
 *  ※ 日本語を書く欄（備考・項目名・名前など）は直しません。
 *    文章の中の全角は、書いた人がそのつもりで書いているためです。
 * ---------------------------------------------------------- */

/**
 * 全角の英数字・記号を半角にする
 *   ＡＢＣ１２３ → ABC123 ／ 全角スペース → 半角スペース
 * ひらがな・カタカナ・漢字はそのままです。
 */
function toHalfWidth(text) {
  return String(text == null ? '' : text)
    // 全角の ！ 〜 ～ は、半角の ! 〜 ~ より 0xFEE0 だけ後ろに並んでいます
    .replace(/[！-～]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xFEE0))
    .replace(/　/g, ' ');
}

/**
 * 数字として読めるように直す
 *   １２．６ → 12.6 ／ ６。２ → 6.2 ／ ３，３８０ → 3380
 */
function toHalfWidthNumber(text) {
  return toHalfWidth(text)
    .replace(/。/g, '.')          // 句点 → 小数点（テンキーで出やすい）
    .replace(/[、,]/g, '')        // 桁区切り → 取り除く
    .replace(/[‐―ー−]/g, '-')    // 全角のハイフンいろいろ
    .replace(/\s/g, '');          // 空白は取り除く
}

/**
 * 日本語の変換を決めるために押されたエンターか
 *
 *  「たいむかーど」と打って変換を決めるときのエンターも、ふつうのエンターと
 *  同じ keydown で飛んできます。見分けずに「決定」あつかいにすると、
 *  変換の途中で入力が終わってしまい、言葉が途中で切れます。
 *
 *  ★エンターで何かを決める欄には、必ずこれを通してください。
 *    isComposing を見ない古い端末のために、229（変換中の合図）も見ています。
 */
function imeEnter(e) {
  return !!(e.isComposing || e.keyCode === 229 || e.which === 229);
}

/**
 * 入力欄に「全角で入れても半角に直す」動きを付ける
 * （入力中と、欄から離れたときの2回直します）
 *
 *   kind = 'number' … 数字の欄（桁区切りや空白も落とします）
 *   kind = 'code'   … PINなど、半角で書くと決まっている欄
 */
function bindHalfWidthInput(input, kind) {
  if (!input) return;
  const conv = kind === 'number' ? toHalfWidthNumber : toHalfWidth;
  const fix = () => {
    const fixed = conv(input.value);
    if (fixed === input.value) return;
    const atEnd = input.selectionStart === input.value.length;
    input.value = fixed;
    // 途中を直しているときにカーソルが飛ばないよう、末尾のときだけ戻します
    if (atEnd) {
      try { input.setSelectionRange(fixed.length, fixed.length); } catch (e) { /* 対応していない欄 */ }
    }
  };
  input.addEventListener('input', fix);
  input.addEventListener('blur', fix);
}

/** 数字の欄むけ（一番よく使うので短く呼べるようにしています） */
function bindNumericInput(input) {
  bindHalfWidthInput(input, 'number');
}

/* ------------------------------------------------------------
 *  1) 店舗一覧
 *     id は英数字で固定（あとから変えるとデータが紐付かなくなります）
 * ---------------------------------------------------------- */
/*  logo … img フォルダの画像。ファイルがない場合は color の丸印を表示します。
 *        差し替えるときは同じファイル名で img フォルダに上書きするだけでOK。   */
const STORES = [
  // color … 選択中タブや進捗バーに使う店舗カラー。
  //          白文字を載せるので、明るすぎる色は読みにくくなります
  // closedDays … 毎週の定休日の初期値（0=日 1=月 2=火 3=水 4=木 5=金 6=土）。
  //          その曜日は確認チェック不要になり、確認漏れにも数えません。
  //          省略すれば定休日なし。複数なら [2, 3] のように並べます。
  //          ★アプリの「⚙ 設定 → 定休日」で変更でき、そちらが優先されます
  { id: 'kojare',   name: 'こじゃれ',       short: 'こじゃれ', color: '#c0392b', logo: 'img/kojare.png' },
  { id: 'sumimaro', name: '炭まろ',         short: '炭まろ',   color: '#a9453c', logo: 'img/sumimaro.png' },
  { id: 'chacoru',  name: 'ちゃこる',       short: 'ちゃこる', color: '#c14a1e', logo: 'img/chacoru.png', closedDays: [0] },
  { id: 'baguru',   name: 'バグる',         short: 'バグる',   color: '#bf5480', logo: 'img/baguru.png', closedDays: [2] },
  // popo は焦げ茶(#5a3728)だと暗くて表の色が沈むので、明るいキャラメル色にしています
  { id: 'popo',     name: 'popo',           short: 'popo',     color: '#946444', logo: 'img/popo.png' },
  { id: 'oiden',    name: 'おいでんテラス', short: 'おいでん', color: '#b3690c', logo: 'img/oiden.png', closedDays: [2] },
];

/* ------------------------------------------------------------
 *  2) 担当者リストの初期値
 *     日付の下のプルダウンに並ぶ名前です。
 *     アプリの「⚙ 設定」からいつでも追加・削除できます
 *     （設定で変更した内容が優先され、こちらは初期値としてのみ使われます）。
 * ---------------------------------------------------------- */
const STAFF = [
  // ★ここは**空にしてあります**（2026-09-05）。
  //
  //   前は12人の名字が書いてありました。このファイルは GitHub Pages で
  //   **誰でも読めます**。会社名も6店舗の名前も同じ場所にあるので、
  //   「この会社の従業員は誰か」が名字で分かる状態でした。
  //   本人たちの同意を取って出したものではありません。
  //
  //   名前は**マネージで登録**します（スプレッドシート側＝非公開に入ります）。
  //   キャッチをする人（CATCH_STAFF）や日報フォルダと同じ形です。
  //   ★ここに名前を書き戻さないでください。書いた瞬間、また公開されます。
];

/* ------------------------------------------------------------
 *  3) 確認項目（★あとから追加・変更する場所★）
 *
 *  section = 見出しのかたまり
 *    id    : 英数字で固定
 *    title : 画面に出る見出し
 *    items : 項目の配列
 *
 *  item
 *    id    : 英数字で固定（★変えると過去データが消えて見えるので注意★）
 *    label : 画面に出る項目名
 *    hint  : 補足説明（省略可）
 *    type  : 'check'  → チェックだけ（既定）
 *            'number' → チェック＋数値入力（売上・客数など）
 *            'text'   → チェック＋文字入力（引継ぎ事項など）
 *    unit  : 'number' のときの単位（省略可）
 *    onlyDays : その日だけ出す項目（省略可）
 *               例）onlyDays: [28] → 28日だけ表示。他の日は出ず、確認漏れにも数えない
 *    hideOnDows : その曜日は出さない項目（省略可）
 *               0=日 1=月 2=火 3=水 4=木 5=金 6=土
 *               例）hideOnDows: [5, 6] → 金・土だけ出ない。出ない日は確認漏れにも数えない
 *
 *  ↓ いまは「よくある項目」を仮で入れています。実際の項目に差し替えてください。
 * ---------------------------------------------------------- */
const CHECKLIST = [
  {
    id: 'open',
    title: '開店前',
    items: [
      { id: 'op01', label: '冷蔵庫・冷凍庫の温度確認', type: 'number', unit: '℃' },
      { id: 'op02', label: 'レジ釣銭・開始金の確認',   type: 'check' },
      { id: 'op03', label: '予約表の確認（人数・時間・要望）', type: 'check' },
      { id: 'op04', label: '仕込み・在庫の確認',       type: 'check' },
      { id: 'op05', label: '店内・トイレ清掃の確認',   type: 'check' },
      { id: 'op06', label: '身だしなみ・制服の確認',   type: 'check' },
    ],
  },
  {
    id: 'during',
    title: '営業中',
    items: [
      { id: 'dr01', label: '予約席のセッティング完了', type: 'check' },
      { id: 'dr02', label: '品切れメニューの共有',     type: 'text', hint: '品切れがあれば内容を記入' },
      { id: 'dr03', label: 'ピークアウト後の店内清掃', type: 'check' },
    ],
  },
  {
    id: 'report',
    title: '日報入力（売上・仕入・人件費）',
    items: [
      { id: 'rp01', label: '現金売上の入力',   type: 'number', unit: '円' },
      { id: 'rp02', label: 'クレジット売上の入力', type: 'number', unit: '円' },
      { id: 'rp03', label: '電子マネー売上の入力', type: 'number', unit: '円' },
      { id: 'rp04', label: '当日客数の入力',   type: 'number', unit: '人' },
      { id: 'rp05', label: '仕入伝票の入力',   type: 'check' },
      { id: 'rp06', label: '人件費（勤怠）の締め', type: 'check' },
      { id: 'rp07', label: '来店経路の入力',   type: 'check' },
      { id: 'rp08', label: 'レジ締めと現金の実査が一致', type: 'check' },
    ],
  },
  {
    id: 'close',
    title: '閉店後',
    items: [
      { id: 'cl01', label: '火元・ガス元栓の確認', type: 'check' },
      { id: 'cl02', label: '冷蔵庫・冷凍庫の閉め忘れ確認', type: 'check' },
      { id: 'cl03', label: '売上金の保管・入金',   type: 'check' },
      { id: 'cl04', label: '施錠・戸締りの確認',   type: 'check' },
    ],
  },
];

/* ------------------------------------------------------------
 *  4) 店舗ごとに項目を変えたい場合だけ設定
 *     例）popo だけ別の項目にする
 *     const CHECKLIST_OVERRIDES = { popo: [ { id:'open', title:'開店前', items:[...] } ] };
 * ---------------------------------------------------------- */
const CHECKLIST_OVERRIDES = {

  /* ===== バグる ===== */
  baguru: [
    {
      id: 'hall',
      title: 'ホール',
      items: [
        { id: 'bg-h01', label: 'ゴミ落ちていないか' },
        { id: 'bg-h02', label: '椅子が上がっているか' },
        { id: 'bg-h03', label: 'A卓の荷物かご' },
        { id: 'it-mso432ijcg7', label: 'C卓の荷物かご', addedAt: '2026-08-11', type: 'check' },
        { id: 'bg-h04', label: 'バッシやり忘れ' },
        { id: 'bg-h05', label: 'ランチメニュー', hideOnDows: [5, 6], pauses: [{"from": "2026-08-10", "to": "2026-08-14"}] },
        { id: 'bg-h06', label: '肉の日POP入れ忘れ（２８日のみ）', onlyDays: [28] },
        { id: 'bg-h07', label: '肉の日POP抜き忘れ（２９日のみ）', onlyDays: [29] },
        { id: 'bg-h08', label: '卓上備品補充' },
        { id: 'bg-h09', label: '洗濯物' },
        { id: 'bg-h10', label: 'シルバー拭きなど洗濯機入れ忘れないか' },
        { id: 'bg-h11', label: '岩塩・BP・ガーリックチップ補充' },
        { id: 'bg-h12', label: 'スープ移し' },
        { id: 'bg-h13', label: '使用済みコップ残っていないか' },
        { id: 'bg-h14', label: 'ロールカーテン' },
        { id: 'bg-h15', label: 'ケミガード補充' },
        { id: 'bg-h16', label: 'スープレードル定位置にあるか' },
        { id: 'bg-h17', label: '明日の予約確認' },
        { id: 'it-msljqvepslk', label: '通信テスト', addedAt: '2026-08-09', retiredAt: '2026-08-10', type: 'check' },
      ],
    },
    {
      id: 'kitchen',
      title: 'キッチン',
      items: [
        { id: 'bg-k01', label: '仕込み表' },
        { id: 'bg-k02', label: '唐揚げ在庫チェック（F卓も）' },
        { id: 'bg-k03', label: 'タコライス在庫チェック' },
        { id: 'it-mslkg6qy82j', label: 'ミックスチーズ補充', addedAt: '2026-08-09', type: 'check' },
        { id: 'bg-k04', label: '米移し' },
        { id: 'bg-k05', label: '米ラップチェック' },
        { id: 'bg-k06', label: 'ハンバーグのラップ・蓋' },
        { id: 'bg-k07', label: 'グリドル・コンロ清掃' },
        { id: 'bg-k08', label: 'スチコン締め' },
        { id: 'bg-k24', label: 'フライヤーの火チェック' },
        { id: 'bg-k09', label: '炭移し' },
        { id: 'bg-k10', label: 'IH電源' },
        { id: 'bg-k11', label: 'ペレット電源' },
        { id: 'bg-k12', label: '炊飯器保温' },
        { id: 'bg-k13', label: 'ビールサーバー締め' },
        { id: 'bg-k14', label: '油補充' },
        { id: 'bg-k15', label: '洗剤補充' },
        { id: 'it-mso44ss87yq', label: 'ケミクール補充', addedAt: '2026-08-11', type: 'check' },
        { id: 'bg-k16', label: 'ごみ捨て' },
        { id: 'bg-k18', label: 'シンク清掃チェック' },
        { id: 'bg-k17', label: 'シンクのゴミかごチェック' },
        { id: 'bg-k19', label: '洗浄機横清掃チェック' },
        { id: 'bg-k20', label: '洗えた物戻し忘れ' },
        { id: 'bg-k21', label: '冷蔵庫・冷凍庫扉チェック' },
        { id: 'bg-k22', label: 'F卓ショーケース扉チェック' },
        { id: 'bg-k23', label: 'F卓ショーケース水受けチェック' },
      ],
    },
    {
      id: 'toilet',
      title: 'トイレ',
      items: [
        { id: 'bg-t01', label: 'トイレ掃除チェック' },
        { id: 'bg-t02', label: 'トイレ備品補充チェック' },
        { id: 'bg-t03', label: 'トイレマット干し' },
        { id: 'bg-t04', label: 'エアコンチェック' },
        { id: 'bg-t05', label: '水回りチェック' },
      ],
    },
    {
      id: 'sec-mso2tufee2',
      title: '2階',
      items: [
        { id: 'it-mso2u7nqkma', label: '2階電気', addedAt: '2026-08-11', type: 'check' },
        { id: 'it-mso2uk8wfck', label: 'エアコン', addedAt: '2026-08-11', type: 'check' },
        { id: 'it-mso2uoo0lg8', label: '階段の電気', addedAt: '2026-08-11', type: 'check' },
      ],
    },
    {
      id: 'whole',
      title: '全体',
      items: [
        { id: 'bg-z01', label: '発注（FAX流し忘れないか）' },
        { id: 'bg-z07', label: '売上金チェック' },
        { id: 'bg-z08', label: '入金帳・封筒チェック' },
        { id: 'bg-z09', label: '両替金チェック' },
        { id: 'bg-z10', label: '日報入力' },
        { id: 'bg-z11', label: 'ジャーナルLINE' },
        { id: 'bg-z03', label: 'エアコン電源' },
        { id: 'bg-z04', label: '電気' },
        { id: 'bg-z02', label: '入口・車庫扉施錠' },
        { id: 'bg-z12', label: 'キッチン出入り口施錠' },
        { id: 'bg-z05', label: '洗濯機水栓' },
        { id: 'bg-z06', label: 'ガス元栓' },
      ],
    },
  ],

  /* ===== こじゃれ ===== */
  kojare: [
    {
      id: 'kj-kitchen',
      title: 'キッチン',
      items: [
        { id: 'kj-k03', label: 'まな板漂白' },
        { id: 'kj-k07', label: '冷蔵庫・冷凍庫扉チェック' },
        { id: 'kj-k13', label: '炊飯器の米移し' },
        { id: 'kj-k14', label: '炊飯器の保温切られているか' },
        { id: 'it-msojdvsxqsl', label: '米のラップがしっかりされているか', addedAt: '2026-08-11', type: 'check' },
        { id: 'kj-k15', label: '台上食材の確認' },
        { id: 'kj-k18', label: 'ディスペンサー補充、しまってあるか', addedAt: '2026-08-12' },
        { id: 'kj-k19', label: '乾物補充', addedAt: '2026-08-12' },
        { id: 'kj-k20', label: '揚げ場補充', addedAt: '2026-08-12' },
        { id: 'kj-k21', label: '油補充', addedAt: '2026-08-12' },
        { id: 'kj-k22', label: 'レンジ拭き', addedAt: '2026-08-12' },
        { id: 'kj-k09', label: 'ドリンクサーバー電源' },
        { id: 'kj-k10', label: 'お湯ポット' },
        { id: 'kj-k11', label: 'ビールサーバー締め' },
        { id: 'kj-k16', label: 'おしぼり出す' },
        { id: 'kj-k05', label: '裏口の戸締り' },
        { id: 'kj-k04', label: '賄い後シンク、ゴミ受けカゴ' },
        { id: 'kj-k12', label: 'ゴミ袋を縛ってあるか' },
        { id: 'kj-k06', label: '水道が閉まっているか' },
        { id: 'kj-k08', label: 'ガスの元栓' },
        { id: 'kj-k02', label: 'エアコン確認' },
        { id: 'kj-k01', label: '電気' },
      ],
    },
    {
      id: 'kj-hall',
      title: '1階ホール',
      items: [
        { id: 'kj-h10', label: '掃除機ゴミ捨て', addedAt: '2026-08-12' },
        { id: 'kj-h05', label: 'セットの確認' },
        { id: 'kj-h03', label: '各部屋エアコン確認' },
        { id: 'kj-h08', label: '灰皿', addedAt: '2026-08-12' },
        { id: 'kj-h04', label: '喫煙所' },
        { id: 'kj-h06', label: 'トイレ' },
        { id: 'kj-h07', label: '賄い後テーブル' },
        { id: 'kj-h09', label: '全体エアコン確認', addedAt: '2026-08-12' },
        { id: 'kj-h01', label: '外看板' },
        { id: 'kj-h02', label: '電気' },
      ],
    },
    {
      id: 'kj-2f',
      title: '2階',
      items: [
        { id: 'kj-f03', label: 'ユーセン確認', onlyDows: [5, 6] },
        { id: 'kj-f07', label: '製氷機電源ON', onlyDows: [4] },
        { id: 'kj-f08', label: '製氷機電源OFF', onlyDows: [6] },
        { id: 'kj-f04', label: '洗浄機', onlyDows: [5, 6] },
        { id: 'kj-f05', label: 'ビールサーバー締め', onlyDows: [5, 6] },
        { id: 'kj-f06', label: 'ドリンクサーバー締め', onlyDows: [5, 6] },
        { id: 'kj-f02', label: 'エアコン確認', onlyDows: [5, 6] },
        { id: 'kj-f01', label: '電気', onlyDows: [5, 6] },
      ],
    },
    {
      id: 'kj-irregular',
      title: 'イレギュラー',
      items: [
        { id: 'kj-i01', label: '仕込み移し後2階ストッカー出しっ放し' },
      ],
    },
    {
      id: 'kj-all',
      title: '全体',
      items: [
        { id: 'kj-z01', label: '発注（FAX流し忘れないか）' },
        { id: 'kj-z02', label: '売上金チェック' },
        { id: 'kj-z03', label: '入金帳・封筒チェック' },
        { id: 'kj-z04', label: '両替金チェック' },
        { id: 'kj-z05', label: '日報入力' },
        { id: 'kj-z06', label: 'ジャーナルLINE' },
        { id: 'kj-z07', label: 'ファックス転送' },
        { id: 'kj-z08', label: '各タブレット、決済端末' },
        { id: 'kj-z09', label: '玄関鍵' },
      ],
    },
  ],

  /* ===== 炭まろ ===== */
  sumimaro: [
    {
      id: 'sm-kitchen',
      title: 'キッチン',
      items: [
        { id: 'sm-k17', label: 'まな板漂白' },
        { id: 'sm-k01', label: '冷蔵庫・冷凍庫扉チェック' },
        { id: 'sm-k06', label: '炊飯器の米移し' },
        { id: 'sm-k28', label: '炊飯器の保温切られているか' },
        { id: 'sm-k07', label: '米のラップがしっかりされているか' },
        { id: 'sm-k02', label: '台上食材の確認' },
        { id: 'sm-k10', label: 'ディスペンサー補充、しまってあるか' },
        { id: 'sm-k11', label: '乾物補充' },
        { id: 'sm-k12', label: '揚げ場補充' },
        { id: 'sm-k16', label: '油補充' },
        { id: 'sm-k19', label: 'レンジ拭き' },
        { id: 'sm-k20', label: 'コンロ掃除' },
        { id: 'sm-k22', label: 'by準備されてるか', onlyDows: [4] },
        { id: 'sm-k21', label: '氷寄せ', onlyDows: [4] },
        { id: 'sm-k09', label: 'セットの確認' },
        { id: 'sm-k08', label: 'ドリ場ショーケース水受け' },
        { id: 'sm-k15', label: 'アルコール類少ないの新品に買える' },
        { id: 'sm-k18', label: 'おしぼりいっぱいなら外に出してあるか' },
        { id: 'sm-k23', label: 'ゴミ箱洗ってあるか', onlyDows: [5, 6] },
        { id: 'sm-k24', label: 'プリンター電源' },
        { id: 'sm-k25', label: 'ビールサーバー締め' },
        { id: 'sm-k26', label: 'フライヤー締めてあるか', onlyDows: [5, 6] },
        { id: 'sm-k27', label: 'フライヤー電源' },
        { id: 'sm-k13', label: '賄い後シンク、ゴミ受けカゴ' },
        { id: 'sm-k14', label: 'シンクゴミ' },
        { id: 'sm-k03', label: '炭壺閉まってるか' },
        { id: 'sm-k05', label: 'ゴミ袋を縛ってあるか' },
        { id: 'sm-k04', label: '水道が閉まっているか' },
      ],
    },
    {
      id: 'sm-1f-hall',
      title: '1階ホール',
      items: [
        { id: 'sm-h01', label: '掃除機ゴミ捨て' },
        { id: 'sm-h07', label: 'セットの確認' },
        { id: 'sm-h04', label: '個室の３つの暖房電源', onlyMonths: [11, 12, 1, 2, 3] },
        { id: 'sm-h02', label: '外灰皿' },
        { id: 'sm-h03', label: 'ユーセン確認' },
        { id: 'sm-h06', label: '業務用エアコン×3確認' },
        { id: 'sm-h05', label: 'ガスの元栓' },
        { id: 'sm-h08', label: '電気' },
      ],
    },
    {
      id: 'sm-2f',
      title: '2階',
      items: [
        { id: 'sm-f02', label: '冷蔵庫・冷凍庫扉チェック' },
        { id: 'sm-f06', label: 'ドリンク少ないの新品に変える' },
        { id: 'sm-f08', label: '家庭用エアコン×1確認' },
        { id: 'sm-f04', label: '掃除機ゴミ捨て' },
        { id: 'sm-f05', label: 'セットの確認' },
        { id: 'sm-f03', label: 'ストッカー扉' },
        { id: 'sm-f01', label: '窓戸締り' },
        { id: 'sm-f07', label: '業務用エアコン×1確認' },
        { id: 'sm-f09', label: 'トイレ電気' },
        { id: 'sm-f10', label: '電気' },
      ],
    },
    {
      id: 'sm-all',
      title: '全体',
      items: [
        { id: 'sm-z01', label: '発注（FAX流し忘れないか）' },
        { id: 'sm-z02', label: '売上金チェック' },
        { id: 'sm-z03', label: '入金帳・封筒チェック' },
        { id: 'sm-z04', label: '両替金チェック' },
        { id: 'sm-z05', label: '日報入力' },
        { id: 'sm-z06', label: 'ジャーナルLINE' },
        { id: 'sm-z07', label: 'ファックス転送' },
        { id: 'sm-z08', label: '各タブレット、決済端末' },
        { id: 'sm-z09', label: '玄関鍵' },
      ],
    },
  ],

  /* ===== ちゃこる ===== */
  chacoru: [
    {
      id: 'ch-kitchen',
      title: 'キッチン',
      items: [
        { id: 'ch-a27', label: 'まな板漂白' },
        { id: 'ch-a01', label: '冷蔵庫・冷凍庫扉チェック' },
        { id: 'ch-a12', label: '炊飯器の米移し' },
        { id: 'ch-a33', label: '炊飯器の保温切られているか', addedAt: '2026-08-12' },
        { id: 'it-msojcofnv3k', label: '米のラップがしっかりされているか', addedAt: '2026-08-11', type: 'check' },
        { id: 'ch-a05', label: '台上食材の確認' },
        { id: 'ch-a18', label: 'ディスペンサー補充、しまってあるか' },
        { id: 'ch-a19', label: '乾物補充' },
        { id: 'ch-a21', label: '揚げ場補充' },
        { id: 'ch-a26', label: '油補充' },
        { id: 'ch-d06', label: '余り米、冷凍or他店舗に渡す', onlyDows: [6] },
        { id: 'ch-a29', label: 'レンジ拭き' },
        { id: 'ch-a30', label: 'コンロ掃除' },
        { id: 'ch-d02', label: 'by準備されてるか', onlyDows: [4, 5] },
        { id: 'ch-d01', label: '氷寄せ', onlyDows: [4, 5] },
        { id: 'ch-d04', label: 'by解凍の再冷凍', onlyDows: [6] },
        { id: 'ch-a13', label: 'ドリ場ショーケース水受け' },
        { id: 'ch-a24', label: 'アルコール類少ないの新品に買える' },
        { id: 'ch-d05', label: 'ゴミ箱洗ってあるか', onlyDows: [6] },
        { id: 'ch-a10', label: 'プリンター電源' },
        { id: 'ch-a14', label: 'ビールサーバー締め' },
        { id: 'ch-d03', label: 'フライヤー締めてあるか', onlyDows: [5, 6] },
        { id: 'ch-a16', label: 'フライヤー元栓' },
        { id: 'ch-a02', label: '裏口の戸締り' },
        { id: 'ch-a32', label: '賄い後シンク、ゴミ受けカゴ' },
        { id: 'ch-a23', label: 'シンクゴミ' },
        { id: 'ch-a07', label: '炭壺閉まってるか' },
        { id: 'ch-a09', label: 'ゴミ袋を縛ってあるか' },
        { id: 'ch-a08', label: '水道が閉まっているか' },
        { id: 'ch-a06', label: 'ガスの元栓' },
        { id: 'ch-d07', label: '2階の開きかけの生樽おろす', onlyDows: [6], retiredAt: '2026-08-13' },
      ],
    },
    {
      id: 'ch-1f-hall',
      title: '1階ホール',
      items: [
        { id: 'ch-a11', label: '掃除機ゴミ捨て' },
        { id: 'ch-a15', label: 'セットの確認' },
        { id: 'ch-a04', label: 'エアコン確認F1' },
        { id: 'ch-a20', label: '外灰皿' },
        { id: 'ch-a25', label: 'ユーセン確認' },
        { id: 'ch-a17', label: '納品されたおしぼり中に入れてあるか' },
        { id: 'ch-a28', label: 'おしぼりいっぱいなら外に出してあるか' },
        { id: 'ch-a22', label: '賄い後テーブル' },
        { id: 'ch-a31', label: '外看板' },
        { id: 'ch-a03', label: '業務用エアコン×2確認' },
      ],
    },
    {
      id: 'ch-2f',
      title: '2階',
      items: [
        { id: 'ch-b04', label: '冷蔵庫・冷凍庫扉チェック' },
        { id: 'ch-b08', label: 'ドリンク少ないの新品に変える' },
        { id: 'ch-d07', label: '2階の開きかけの生樽おろす', onlyDows: [6], addedAt: '2026-08-12' },
        { id: 'ch-b07', label: 'セットの確認' },
        { id: 'ch-b03', label: '窓戸締り' },
        { id: 'ch-b01', label: '業務用エアコン×1確認' },
        { id: 'ch-b02', label: '家庭用エアコン×4確認' },
        { id: 'ch-b05', label: 'トイレ電気' },
        { id: 'ch-b06', label: '外照明' },
      ],
    },
    {
      id: 'ch-3f',
      title: '3階',
      items: [
        { id: 'ch-c03', label: 'ストッカー扉' },
        { id: 'ch-c04', label: '掃除機ゴミ捨て' },
        { id: 'ch-c02', label: '窓戸締り' },
        { id: 'ch-c05', label: '更衣室　扇風機、エアコン確認' },
        { id: 'ch-c01', label: '電気' },
      ],
    },
    {
      id: 'ch-all',
      title: '全体',
      items: [
        { id: 'ch-z01', label: '発注（FAX流し忘れないか）' },
        { id: 'ch-z02', label: '売上金チェック' },
        { id: 'ch-z03', label: '入金帳・封筒チェック' },
        { id: 'ch-z04', label: '両替金チェック' },
        { id: 'ch-z05', label: '日報入力' },
        { id: 'ch-z06', label: 'ジャーナルLINE' },
        { id: 'ch-z07', label: 'ファックス転送' },
        { id: 'ch-z08', label: '各タブレット、決済端末' },
        { id: 'ch-z09', label: '玄関鍵' },
      ],
    },
  ],

  /* ===== popo ===== */
  popo: [
    {
      id: 'pp-kitchen',
      title: 'キッチン',
      items: [
        { id: 'it-msoj9sz58bc', label: 'まな板漂白', addedAt: '2026-08-11', type: 'check' },
        { id: 'pp-k01', label: '水が出しっぱになってないか' },
        { id: 'pp-k24', label: '洗浄機確認' },
        { id: 'pp-k14', label: 'モナン系とグラノラ補充確認' },
        { id: 'pp-k02', label: 'IH電源' },
        { id: 'pp-k03', label: '炊飯器洗えてるか' },
        { id: 'pp-k04', label: '炊飯器保温切れてるか' },
        { id: 'pp-k05', label: 'コンロのガス確認' },
        { id: 'pp-k06', label: 'ボイラー電源' },
        { id: 'pp-k07', label: 'プリンター電源' },
        { id: 'pp-k25', label: 'ビールサーバー確認' },
        { id: 'pp-k23', label: 'コーヒーマシン電源' },
        { id: 'pp-k08', label: 'スチコン' },
        { id: 'pp-k12', label: 'ホットプレートコンセント抜く' },
        { id: 'pp-k13', label: '野菜、乾物、デザートトッピング系補充確認' },
        { id: 'pp-k19', label: 'レンジ拭けてるか' },
        { id: 'pp-k21', label: 'パスタ場、パティ等しっかりラップされてるか' },
        { id: 'pp-k09', label: 'パンケーキグリドル電源' },
        { id: 'pp-k10', label: 'ソフトマシン確認' },
        { id: 'pp-k16', label: 'パティとランチ確認' },
        { id: 'pp-k30', label: 'ランチとパティ回収するか確認' },
        { id: 'pp-k11', label: 'クロッフルマシンとかき氷器コンセント抜く' },
        { id: 'pp-k22', label: 'フライヤー電源' },
        { id: 'pp-k15', label: '冷蔵冷凍庫、ストッカー扉確認' },
        { id: 'pp-k18', label: 'ドリ場ショーケース下の水捨て' },
        { id: 'pp-k17', label: 'エアコン確認' },
        { id: 'pp-k20', label: '計りが拭けてるか' },
        { id: 'pp-k26', label: '残飯残ってないか' },
        { id: 'pp-k27', label: 'ゴミ袋縛ってあるか' },
        { id: 'pp-k28', label: 'コースがあれば盛り込み等確認' },
        { id: 'pp-k29', label: '仕込み表確認' },
        { id: 'pp-k31', label: '電気' },
      ],
    },
    {
      id: 'pp-hall',
      title: 'ホール',
      items: [
        { id: 'pp-h01', label: 'リザーブ表確認' },
        { id: 'pp-h02', label: 'セット確認' },
        { id: 'pp-h03', label: '更衣室扉施錠' },
        { id: 'pp-h04', label: '更衣室のショーケース確認' },
        { id: 'pp-h05', label: 'デシャップ下、更衣室ショーケース下の水捨て' },
        { id: 'pp-h06', label: 'トイレ確認' },
        { id: 'pp-h07', label: '灰皿確認' },
        { id: 'pp-h08', label: 'レジiPad系電源' },
        { id: 'pp-h09', label: 'ウーバーPad画面暗くする' },
        { id: 'pp-h10', label: '食べログとインスタ確認' },
      ],
    },
    {
      id: 'pp-all',
      title: '全体',
      items: [
        { id: 'pp-z01', label: '発注（FAX流し忘れないか）' },
        { id: 'pp-z02', label: '売上金チェック' },
        { id: 'pp-z03', label: '入金帳・封筒チェック' },
        { id: 'pp-z04', label: '両替金チェック' },
        { id: 'pp-z05', label: '日報入力' },
        { id: 'pp-z06', label: 'ジャーナルLINE' },
        { id: 'pp-z07', label: '入り口、レジ小窓、大扉施錠' },
        { id: 'pp-z08', label: '翌日の事前オーダー確認' },
        { id: 'pp-z09', label: '電気' },
        { id: 'pp-z10', label: 'ガス元栓' },
        { id: 'it-mso3xwzhe1x', label: '入口施錠', addedAt: '2026-08-11', type: 'check' },
      ],
    },
  ],

  /* ===== おいでんテラス ===== */
  oiden: [
    {
      id: 'od-all',
      title: '全体',
      items: [
        { id: 'od-z01', label: '電気6箇所全て切ったか' },
        { id: 'od-z02', label: 'ドリバ窓、扉閉まってるか' },
        { id: 'od-z03', label: 'キッチン窓、扉閉まってるか' },
        { id: 'od-z04', label: 'ガスの元栓2箇所閉めたか' },
        { id: 'od-z05', label: '冷蔵庫冷凍庫11箇所異常ないか' },
        { id: 'od-z06', label: 'エアコン2箇所切ったか' },
        { id: 'od-z07', label: 'フライヤー切ったか' },
      ],
    },
  ],

};

/* ------------------------------------------------------------
 *  4) 週間掃除の項目
 *
 *  毎日のチェックとは別に、「週に1回まわす掃除」を1か月の表で管理します。
 *  縦が項目、横が週（日曜はじまり）です。
 *
 *  item
 *    id    : 英数字で固定（★変えると過去の記録が消えて見えるので注意★）
 *    label : 画面に出る項目名
 *    group : 見出し（掃除する場所）。WEEKLY_GROUPS のどれか。
 *            省略すると「その他」にまとまります
 *    every : 'week'   … 毎週やる（省略時はこちら）
 *            'biweek' … 2週間に1回でよい
 *            'month'  … 月に1回でよい（1か月で区切る店舗だけ。WEEKLY_MONTH_FROM）
 *    addedAt / retiredAt … 管理アプリで追加・削除した日（過去の記録を守るため）
 *
 *  ここに書いてあるのは初期値です。管理アプリで店舗ごとに
 *  追加・削除・並べ替え・頻度の変更ができ、そちらが優先されます。
 * ---------------------------------------------------------- */

/* 見出しの並び順。ここに書いた順に上から出ます。
   場所を増やしたくなったら、この行に足してください */
const WEEKLY_GROUPS = ['ホール', 'キッチン', 'トイレ', '外'];

/* 見出しの決まっていない項目のいき先 */
const WEEKLY_GROUP_OTHER = 'その他';

const WEEKLY_DEFAULT = [
  { id: 'wk-seat',    label: '2名席ガタつき確認',     group: 'ホール' },
  { id: 'wk-station', label: 'ステーション備品補充',   group: 'ホール' },
  { id: 'wk-floor',   label: '床の黒ずみ・机の溝掃除', group: 'ホール' },
  { id: 'wk-fridge',  label: '冷蔵庫フィルター',       group: 'キッチン' },
  { id: 'wk-steam',   label: 'スチコンフィルター',     group: 'キッチン' },
  { id: 'wk-case',    label: 'ショーケースサッシ掃除', group: 'キッチン' },
  { id: 'wk-gutter',  label: '溝掃除',                 group: 'キッチン' },
  { id: 'wk-grease',  label: 'グリスト',               group: 'キッチン' },
  { id: 'wk-stocker', label: 'ストッカー霜取り',       group: 'キッチン' },
  { id: 'wk-shelf',   label: '食器棚拭き掃除',         group: 'キッチン' },
  { id: 'wk-toilet',  label: 'トイレの洗面所水垢取り', group: 'トイレ' },
];

/* ------------------------------------------------------------
 *  2週間の区切り（期）の起点
 *
 *  ここに書いた日曜から、2週間ずつ区切っていきます。
 *  全店舗で同じ区切りになるので、6店舗まとめて比べられます。
 *  ずらしたくなったら、この日付を別の日曜に書き換えるだけです
 *  （過去の記録は週ごとに持っているので、消えたりしません）。
 * ---------------------------------------------------------- */
const PERIOD_ANCHOR = '2026-08-02';

/* ------------------------------------------------------------
 *  1か月で区切る店舗（2026-11-25、ko-dai さん）
 *
 *  ここに書いた店舗は、週間掃除の表・提出・達成率が「1か月」で1区切りになり、
 *  項目の頻度に「毎月」を選べるようになります。
 *  書いていない店舗は今までどおり2週間（期）です。
 *
 *  値は「その月から」。★実際に切り替わるのは、その月に入ってから最初の期の区切りです
 *  （期の途中で切ると、その期の提出と達成率が半分になるため）。
 *  それより前の週は今までどおり期で見せるので、過去の記録・提出・達成率は変わりません。
 *
 *  ★こじゃれは切り替える前から「2週」の項目を使っています。その記録は期の1週目の行にあり、
 *    切り替えたあとも、切り替える前の期を開けば今までどおり見えます。
 * ---------------------------------------------------------- */
const WEEKLY_MONTH_FROM = {
  kojare:   '2026-12',
  sumimaro: '2026-12',
  chacoru:  '2026-12',
};

/* 店舗ごとに初期値を変えたいときはここに書きます。
   （書かなければ全店舗 WEEKLY_DEFAULT から始まります）
   例）const WEEKLY_OVERRIDES = { popo: [ { id:'wk-a', label:'…' } ] }; */
const WEEKLY_OVERRIDES = {

  /* ---- バグる ----
     お店の掃除表から写したものです。上から順に「ホール」→「キッチン」。
     頻度が「週1回」「2週に1回」以外のものは入れていません
     （夏前・毎週月曜日・暇な時・汚くなったら の6項目）。 */
  baguru: [
    { id: 'bg-sash',         label: '窓サッシ',                     group: 'ホール' },
    { id: 'bg-chair',        label: '椅子の足裏',                   group: 'ホール',   every: 'biweek' },
    { id: 'bg-light',        label: 'ライト周り',                   group: 'ホール' },
    { id: 'bg-dishup',       label: 'デシャップ周り拭き掃除',       group: 'ホール' },
    { id: 'bg-dishup-towel', label: 'デシャップ周りタオル交換',     group: 'ホール',   every: 'biweek' },
    { id: 'bg-water',        label: 'ウォーターサーバー周り',       group: 'ホール',   every: 'biweek' },
    { id: 'bg-btable',       label: 'B卓椅子と壁の間',              group: 'ホール',   every: 'biweek' },
    { id: 'bg-ac',           label: 'エアコンフィルター',           group: 'ホール',   every: 'biweek' },
    { id: 'bg-register',     label: 'レジ周り拭き掃除',             group: 'ホール' },

    { id: 'bg-griddle',      label: 'グリドル壁',                   group: 'キッチン', every: 'biweek' },
    { id: 'bg-conro',        label: 'コンロ',                       group: 'キッチン' },
    { id: 'bg-steam-around', label: 'スチコン周り',                 group: 'キッチン' },
    { id: 'bg-yakidai',      label: '焼き台壁のしつこい汚れ',       group: 'キッチン', every: 'biweek' },
    { id: 'bg-ih-wall',      label: 'IH周りの壁',                   group: 'キッチン', every: 'biweek' },
    // 掃除表では「毎週月曜日」。曜日の指定はできないので、毎週の項目として入れています
    { id: 'bg-fridge-low',   label: '全冷蔵庫下段拭き掃除',         group: 'キッチン' },
    { id: 'bg-stocker',      label: 'ストッカー霜取り',             group: 'キッチン' },
    { id: 'bg-drink-sash',   label: 'ドリンク冷蔵庫サッシ',         group: 'キッチン' },
    { id: 'bg-inside',       label: '庫内清掃',                     group: 'キッチン' },
    { id: 'bg-gutter',       label: '溝掃除',                       group: 'キッチン' },
    { id: 'bg-chawan',       label: '茶碗棚タオル',                 group: 'キッチン', every: 'biweek' },
    { id: 'bg-mixer',        label: '肉ミキサー周り',               group: 'キッチン' },
    { id: 'bg-f-hamburg',    label: 'ハンバーグ冷蔵庫フィルター×2', group: 'キッチン' },
    { id: 'bg-f-fryer',      label: 'フライヤー横冷蔵庫フィルター', group: 'キッチン' },
    { id: 'bg-f-steamside',  label: 'スチコン横冷蔵庫フィルター',   group: 'キッチン' },
    { id: 'bg-f-ih',         label: 'IH下冷蔵庫フィルター',         group: 'キッチン' },
    { id: 'bg-f-drink',      label: 'ドリンク冷蔵庫フィルター',     group: 'キッチン' },
    { id: 'bg-f-steam',      label: 'スチコンフィルター',           group: 'キッチン' },
    { id: 'bg-ih-tray',      label: 'IHフィルターと受け皿',         group: 'キッチン' },
    { id: 'bg-pellet',       label: 'ペレットウォーマー受け皿',     group: 'キッチン' },
    { id: 'bg-f-server',     label: 'サーバーフィルター',           group: 'キッチン' },
    { id: 'bg-f-ice',        label: '製氷機フィルター',             group: 'キッチン' },
    { id: 'bg-f-case',       label: 'F卓右側ショーケースフィルター', group: 'キッチン' },
    { id: 'bg-case-tray',    label: 'ショーケース受け皿×2',         group: 'キッチン' },
  ],

  /* ---- popo ----
     お店の掃除表から写したものです。表の順どおり。
     掃除表で「月1回」だったものは、2週に1回として入れています。
     決まった間隔がないもの（暇なとき・汚くなったら）は、この表ではなく
     ANYTIME_OVERRIDES の「随時掃除」に入れています。
     ※「トイレの洗面所水垢取り」は、掃除表でホールの欄にあるので
        ここでもホールに入れてあります */
  popo: [
    { id: 'pp-sash',         label: '窓サッシ',                 group: 'ホール',   every: 'biweek' },
    { id: 'pp-chair',        label: '椅子の足裏',               group: 'ホール',   every: 'biweek' },
    { id: 'pp-light',        label: 'ライト周り',               group: 'ホール',   every: 'biweek' },
    { id: 'pp-dishup',       label: 'デシャップ周り',           group: 'ホール' },
    { id: 'pp-towel',        label: '食器タオル交換',           group: 'ホール',   every: 'biweek' },
    { id: 'pp-toilet-basin', label: 'トイレの洗面所水垢取り',   group: 'ホール' },
    { id: 'pp-ac',           label: 'エアコンフィルター',       group: 'ホール',   every: 'biweek' },
    { id: 'pp-register',     label: 'レジ周り',                 group: 'ホール' },
    { id: 'pp-vacuum10',     label: '10卓後ろの掃除機がけ',     group: 'ホール' },
    { id: 'pp-station',      label: 'ステーション掃除',         group: 'ホール' },
    { id: 'pp-locker',       label: '更衣室冷蔵庫掃除',         group: 'ホール' },

    { id: 'pp-soft',         label: 'ソフトマシン洗浄',         group: 'キッチン' },
    { id: 'pp-shelf',        label: '棚掃除（皿どかして）',     group: 'キッチン', every: 'biweek' },

    /* フィルター類。もとは「スチコンフィルター」「サーバー・冷蔵庫フィルター」の
       2つでしたが、どれをやったか分かるように1台ずつに分けました。
       頻度・場所は分ける前と同じ（2週に1回・キッチン）です */
    { id: 'pp-f-fridge4',    label: '四面冷蔵庫フィルター',     group: 'キッチン', every: 'biweek' },
    { id: 'pp-f-server',     label: 'サーバーフィルター',       group: 'キッチン', every: 'biweek' },
    { id: 'pp-f-drink',      label: 'ドリンク冷蔵庫フィルター', group: 'キッチン', every: 'biweek' },
    { id: 'pp-f-ice',        label: '製氷機フィルター',         group: 'キッチン', every: 'biweek' },
    { id: 'pp-f-rice',       label: '炊飯器横冷蔵庫フィルター', group: 'キッチン', every: 'biweek' },
    { id: 'pp-f-steamside',  label: 'スチコン横冷蔵庫フィルター', group: 'キッチン', every: 'biweek' },
    { id: 'pp-f-patty',      label: 'パティ冷凍庫フィルター',   group: 'キッチン', every: 'biweek' },
    { id: 'pp-f-steam',      label: 'スチコンフィルター',       group: 'キッチン', every: 'biweek' },
    { id: 'pp-f-fryer',      label: 'フライヤー横冷凍庫フィルター', group: 'キッチン', every: 'biweek' },
    { id: 'pp-f-griddle',    label: 'パンケーキグリドル下冷蔵庫フィルター', group: 'キッチン', every: 'biweek' },
    { id: 'pp-f-soft',       label: 'ソフトクリームメーカーフィルター', group: 'キッチン', every: 'biweek' },
    { id: 'pp-f-dishup',     label: 'デシャップ冷蔵庫フィルター', group: 'キッチン', every: 'biweek' },
    { id: 'pp-f-water',      label: 'ウォーターサーバーのフィルター', group: 'キッチン', every: 'biweek' },

    { id: 'pp-rice',         label: '炊飯器周り',               group: 'キッチン' },
    { id: 'pp-stocker',      label: 'ストッカー霜取り',         group: 'キッチン', every: 'biweek' },
    { id: 'pp-case-sash',    label: 'ショーケース冷蔵庫サッシ', group: 'キッチン' },
    { id: 'pp-gutter',       label: '溝掃除',                   group: 'キッチン' },
    { id: 'pp-washer',       label: '洗浄機周り',               group: 'キッチン', every: 'biweek' },

    { id: 'pp-smoke',        label: '上の煙感知器綺麗にする',   group: '外',       every: 'biweek' },
  ],

};

/* ------------------------------------------------------------
 *  4-2) 随時掃除（決まった間隔がない掃除）
 *
 *  「暇なとき」「汚くなったら」のように、いつやると決まっていない掃除です。
 *  期限がないので達成率は出さず、代わりに **最後にやった日** を残します。
 *
 *    id    : 英数字で固定（★変えると過去の記録が消えて見えます★）
 *    label : 画面に出る項目名
 *    group : 見出し（WEEKLY_GROUPS と同じ並び）
 *    note  : 掃除表に書いてあった目安（「暇なとき」など）。省略可
 * ---------------------------------------------------------- */
const ANYTIME_DEFAULT = [];

const ANYTIME_OVERRIDES = {

  /* ---- バグる ---- */
  baguru: [
    { id: 'bg-a-f-ac',    label: 'F卓エアコンフィルター', group: 'ホール',   note: '夏前' },
    // 目安（頻度）の指定がないので note なし。決まったら足せます
    { id: 'bg-a-entrance', label: '入口床黒ずみ掃除',    group: 'ホール' },

    { id: 'bg-a-sink',    label: 'シンク下',         group: 'キッチン', note: '暇なとき' },
    { id: 'bg-a-fryer',   label: 'フライヤー作業台下', group: 'キッチン', note: '暇なとき' },
    { id: 'bg-a-washer',  label: '洗浄機周り',       group: 'キッチン', note: '汚くなったら' },
    { id: 'bg-a-server',  label: 'サーバー周り',     group: 'キッチン', note: '汚くなったら' },
    { id: 'bg-a-griddle', label: 'グリドル下',       group: 'キッチン', note: '暇なとき' },
    { id: 'bg-a-griddle-sink', label: 'グリドルシンク下', group: 'キッチン', note: '暇なとき' },

    { id: 'bg-a-toilet-ac', label: 'トイレエアコンフィルター', group: 'トイレ', note: '夏前' },
  ],

  /* ---- popo ---- */
  popo: [
    { id: 'pp-a-floor',   label: '床の黒ずみ・机の溝掃除', group: 'ホール',   note: '暇なとき' },
    { id: 'pp-a-machine', label: 'サーバー・ソフト・コーヒーマシン下', group: 'キッチン', note: '暇なとき' },
    { id: 'pp-a-griddle', label: 'パンケーキグリドル削り', group: 'キッチン', note: '汚くなったら' },
    { id: 'pp-a-fryer',   label: 'フライヤー周りの油汚れ掃除', group: 'キッチン', note: '暇なとき' },
    { id: 'pp-a-fridge4', label: '4面冷蔵庫庫内清掃', group: 'キッチン', note: '暇なとき' },
    { id: 'pp-a-sink',    label: 'シンク下',         group: 'キッチン', note: '暇な時' },
    { id: 'pp-a-mogura',  label: 'もぐら',           group: 'キッチン', note: '暇なとき' },
    { id: 'pp-a-floor-t', label: 'トイレ床',         group: 'トイレ',   note: '汚くなったら' },
  ],

};

/** 店舗の随時掃除の項目（初期値） */
function defaultAnytime(storeId) {
  return ANYTIME_OVERRIDES[storeId] || ANYTIME_DEFAULT;
}

/** 店舗の随時掃除の項目を取得（管理アプリで変更された内容が優先されます） */
function getAnytime(storeId) {
  return typeof Anytimes !== 'undefined' ? Anytimes.items(storeId) : defaultAnytime(storeId);
}

/**
 * その項目を現場（ワークス・マイン）に出すか
 *
 * 週間掃除と同じ考え方です。マネージは消したものも含めて全部見えます。
 *
 *   ・`draft`     … マネージで足しただけで、まだ名前がない
 *   ・`retiredAt` … 消した項目
 *
 * ★随時掃除は週ごとの表を持たず、達成率にも入りません。
 *   「最後にやった日」だけを見せる作りなので、消したら現場からは下ろします。
 *   記録（`店舗id/ANYTIME`）は消しません。同じ id で足し直せば戻ります。
 */
function anytimeShows(item) {
  return !item.draft && !item.retiredAt;
}

/** 随時掃除の記録は、日付ではなく1つのまとまりに入れます（storeId/ANYTIME） */
const ANYTIME_KEY = 'ANYTIME';

/* ------------------------------------------------------------
 *  4-4) 現金売上（ジャーナルの写真から読み取る）
 *
 *  閉店したときにレジから出す「精算」の紙を撮ると、その中の
 *  現金売上の金額を読み取ります。読み取りは Google のOCRで、
 *  文字を返すところまでが Apps Script（gas/現金売上.gs）の役目です。
 *  ★どこが現金売上かを見つけるのは、ここでやります。
 *    レシートの形が変わっても、貼り直しではなく公開で直せるようにするためです。
 *
 *  記録の入れ先は、その日のクローズの記録と同じ場所です。
 *  項目の1つ（CASH_ITEM）として持たせているので、
 *  Apps Script 側を直さなくても、そのまま全端末へ配られます。
 *
 *  1日分の中身（JSON）
 *    sales   : ジャーナルの現金売上（円）
 *    counted : 封筒に避けた金額（円）。まだ数えていなければ null
 *    photo   : ドライブに残した写真のID
 *    ocr     : OCRが読んだ生の金額（人が直したかどうかが分かります）
 *    at, by  : 入れた日時と人
 * ---------------------------------------------------------- */

/** その日の記録の中で、現金売上を入れておく項目名（チェック項目とはぶつかりません） */
const CASH_ITEM = '__cash';

/**
 * 手で入れる分の「書きかけ」を入れておく項目名
 *
 * ★なぜ CASH_ITEM と分けるか。
 *   CASH_ITEM は「記録した日」の印にもなっていて、月の一覧や週の表が
 *   それを見て『記録ずみ』を数えます。書きかけをそこに混ぜると、
 *   まだ記録していない日が記録ずみに見えてしまいます。
 *
 * ★中身
 *   m      … 出前館・ウーバー・ロケットナウ（NIPPOU_LABELS のキー）
 *   shiire … 仕入明細   { '仕入先の名前': { f: 当日現金, g: 掛仕入 } }
 *   jinken … 人件費     { '社員': { f: 人数, g: 金額 } }
 *
 *   どれも「入れた文字そのまま」です（計算式のまま覚えます）。
 */
const CASH_HAND = '__cashHand';

/** その日が入る週の月曜（'YYYY-MM-DD'）を返します */
function cashWeekStart(y, m, d) {
  const t = new Date(y, m - 1, d);
  // getDay() は 0=日 なので、月曜からの日数に直します（日曜は6日前が月曜）
  const back = (t.getDay() + 6) % 7;
  t.setDate(t.getDate() - back);
  const p2 = (n) => String(n).padStart(2, '0');
  return `${t.getFullYear()}-${p2(t.getMonth() + 1)}-${p2(t.getDate())}`;
}

/** 月曜から日曜までの7日分（'YYYY-MM-DD' の並び） */
function cashWeekDays(startStr) {
  const [y, m, d] = startStr.split('-').map(Number);
  const p2 = (n) => String(n).padStart(2, '0');
  const out = [];
  for (let i = 0; i < 7; i++) {
    const t = new Date(y, m - 1, d + i);
    out.push(`${t.getFullYear()}-${p2(t.getMonth() + 1)}-${p2(t.getDate())}`);
  }
  return out;
}

/** 「9/1（月）〜 9/7（日）」のような表記 */
function cashWeekLabel(startStr) {
  const days = cashWeekDays(startStr);
  const [, sm, sd] = days[0].split('-').map(Number);
  const [, em, ed] = days[6].split('-').map(Number);
  return `${sm}/${sd}（月）〜 ${em}/${ed}（日）`;
}

/** 週を送る（n 週あと。マイナスなら前） */
function cashWeekShift(startStr, n) {
  const [y, m, d] = startStr.split('-').map(Number);
  return cashWeekStart(y, m, d + n * 7);
}

/**
 * ジャーナルの支払いの欄が始まる目印
 *
 * ★店舗ごとに決め打ちにせず、3つとも探します。
 *   OCRは1文字読みまちがえることがあるので、当たる目印が多い方が強いためです。
 *     おいでんテラス          … 支払方法
 *     こじゃれ                … 支払内訳
 *     炭まろ・ちゃこる・バグる・popo … 支払情報
 */
const CASH_SECTION_MARKS = ['支払方法', '支払内訳', '支払情報', '支払明細'];

/** 支払いの欄が終わる目印（ここから先の「現金」は数えません） */
const CASH_SECTION_END = ['現金以外', '割引', '割増', 'クレジット明細', 'その他支払明細',
  'ドロア', '釣銭', '預かり', '締め', '担当'];

/**
 * 現金の次に来る、他の支払い方法
 *
 * ★紙によっては「現金」「7件」「￥3,940」が別々の行に分かれて出てきます。
 *   そこで、現金の行から下へ少し探しに行きます。
 *   ただし、他の支払い方法に当たったらそこで止めます
 *   （止めないと、クレジットの金額を現金として拾ってしまいます）。
 */
const CASH_OTHER_ROWS = ['クレジット', 'カード', '電子マネー', 'ポイント', '商品券',
  '掛売', '売掛', 'QR', 'その他支払', 'コード決済', '小計', '合計', '値引'];

/** 現金の行から、何行下まで金額を探しに行くか */
const CASH_LOOK_AHEAD = 3;

/** 「現金」に見えるが、現金売上ではない行 */
const CASH_NOT_ROWS = ['現金以外', '現金売上', '預かり現金', '現金釣銭', '現金有高', '現金過不足'];

/** 目印を探すとき用。空きを全部取り除きます（OCRは「現 金」のように離すことがあります） */
function cashPlain(line) {
  return cashNormalize(line).replace(/[\s\u3000]/g, '');
}

/** 全角の数字と記号を半角にして、数字の中の区切りを取り除く */
function cashNormalize(line) {
  return String(line || '')
    .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/[，、]/g, ',')
    .replace(/[￥]/g, '¥')
    .replace(/,\s+(?=\d)/g, ',')    // 「300, 000」のように空きが入ることがあります
    // ★OCRが旧字や似た字で読むことがあります。実際に「消費稅」と出ました
    // ★旧字・異体字をそろえます。実際に出たもの：
    //   「消費稅」／「(內消費税」（内ではなく內）。
    //   一文字ちがうだけで「内消費税を除く」が効かなくなり、
    //   8%の内消費税を合計と取りちがえました
    .replace(/稅/g, '税')
    .replace(/內/g, '内')
    .replace(/賣/g, '売')
    .replace(/數/g, '数')
    .replace(/當/g, '当')
    .replace(/營/g, '営')
    .replace(/圓/g, '円');
}

/** 文字を数にする（「3,940」「3.940」→ 3940。数でなければ null） */
function cashNumOf(text) {
  const n = Number(String(text).replace(/[,.\s]/g, ''));
  return Number.isFinite(n) ? n : null;
}

/**
 * 1行から「¥ か 円 の付いた金額」を取り出す
 *
 * ★これが一番確かな目印なので、まずこれだけで探します。
 */
function cashMarkedOf(line) {
  const s = cashNormalize(line);
  const out = [];
  const re = /¥\s*([\d][\d,.]*)|([\d][\d,.]*)\s*円/g;
  let m;
  while ((m = re.exec(s)) !== null) {
    const v = cashNumOf(m[1] !== undefined ? m[1] : m[2]);
    if (v !== null) out.push(v);
  }
  return out.length ? out[out.length - 1] : null;
}

/**
 * 1行から「目印のない数字」を取り出す（最後の手だて）
 *
 * ★ここが一番間違えやすいところです。実際に、OCRが「7件」を「714」と
 *   読んでいて、それを金額として拾ってしまいました。
 *   なので **0円 か、1000円以上** しか受け付けません。
 *   件数（0〜99くらい）を金額とまちがえないためです。
 *   本当に1000円未満だった日は読み取れませんが、そのときは手で入れてもらいます
 *   （まちがった金額が入るより、入らない方が安全です）。
 */
function cashBareOf(line, 同じ行) {
  const s = cashNormalize(line);
  const out = [];
  const re = /([\d][\d,.]*)\s*([件点%個人])?/g;
  let m;
  while ((m = re.exec(s)) !== null) {
    if (m[2]) continue;                       // 「4件」のような数え方は外します
    const v = cashNumOf(m[1]);
    if (v === null) continue;
    /* 件数らしい小さな数は受け付けません。
       ★ただし**その項目の名前と同じ行にある数**だけは受け付けます（2026-09-16）。
         場所から組み直した文字では「客数 111」のように名前と数が1行に並びます。
         離れた行の小さな数は当てになりませんが、名前のとなりの数は別です。
         ★これがないと、組み直した文で**客数が読めません**（実物で確かめました）。 */
    if (v !== 0 && v < 1000 && !同じ行) continue;
    out.push(v);
  }
  return out.length ? out[out.length - 1] : null;
}

/**
 * 名前だけが先に並んでいるときの読み方
 *
 * 「現金」の下に、金額の付かない支払い方法の名前が続き、そのあとに
 * 金額がまとめて出てくる形です。名前の並びの**先頭が現金のとき**だけ、
 * そのあとの最初の金額を現金のものとします。
 *
 * ★先頭でなければ、あきらめて null を返します。順番がずれていると、
 *   よその支払いの金額を現金として入れてしまうためです。
 */
function cashStackedOf(lines, at) {
  const isLabel = (t) => CASH_OTHER_ROWS.some((k) => cashPlain(t).includes(k));

  // 現金のすぐ上が、他の支払い方法の名前なら、並びの先頭ではありません
  const above = lines[at - 1];
  if (above && isLabel(above) && cashMarkedOf(above) === null) return null;

  let names = 0;
  for (let j = at + 1; j < Math.min(at + 10, lines.length); j++) {
    const line = lines[j];
    const plain = cashPlain(line);
    if (CASH_SECTION_END.some((k) => plain.includes(k))) return null;

    const money = cashMarkedOf(line);
    if (money !== null) {
      // 名前が2つ以上つづいたあとの、最初の金額。そこまで来ていなければ見送ります
      return names >= 2 ? money : null;
    }
    if (isLabel(line)) names += 1;
  }
  return null;
}

/**
 * 読み取った文字から、現金売上を取り出す
 *
 * 返り値
 *   { yen: 数字, how: 'read' }   … 現金の行から読めた
 *   { yen: 0,    how: 'none' }   … 支払いの欄はあったが、現金の行がない（＝現金なしの日）
 *   { yen: null, how: 'ng' }     … 読み取れない（現金の行はあるのに金額が拾えない場合も含む）
 *
 * ★「現金の行はあるのに金額が読めない」ときに 0円 を入れてはいけません。
 *   本当は売上があった日を 0円 で記録してしまうためです。'ng' にして、
 *   人に入れてもらいます。
 */
function parseJournalCash(text) {
  const lines = String(text || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  let from = -1;
  for (let i = 0; i < lines.length && from < 0; i++) {
    if (CASH_SECTION_MARKS.some((mark) => cashPlain(lines[i]).includes(mark))) from = i;
  }
  if (from < 0) return { yen: null, how: 'ng' };

  let sawCash = false;   // 現金の行そのものは見つかったか
  for (let i = from + 1; i < lines.length; i++) {
    const line = lines[i];
    const plain = cashPlain(line);
    if (CASH_SECTION_END.some((mark) => plain.includes(mark))) break;
    if (!plain.includes('現金')) continue;
    if (CASH_NOT_ROWS.some((ng) => plain.includes(ng))) continue;
    // 「(含む 現金釣銭 ¥0)」のような、かっこ書きの但し書きは数えません
    if (/^[(（]/.test(plain)) continue;
    sawCash = true;

    // 「現金」の行から少し下までを、金額をさがす範囲にします
    // （炭まろ・ちゃこる・バグる・popo の紙は、件数と金額が下の行に分かれます）
    const window = [];
    const last = Math.min(i + CASH_LOOK_AHEAD, lines.length - 1);
    for (let j = i; j <= last; j++) {
      if (j > i) {
        const p = cashPlain(lines[j]);
        // 他の支払い方法まで来てしまったら、そこで止めます
        if (CASH_OTHER_ROWS.some((k) => p.includes(k))) break;
        if (CASH_SECTION_END.some((k) => p.includes(k))) break;
      }
      window.push(lines[j]);
    }

    // ★2段に分けて探します。
    //   ① ¥ か 円 の付いた金額（一番確か）を、範囲全部から
    //   ② それが1つもないときだけ、目印のない数字から
    //   1行ずつ「①→②」で見てしまうと、「7件」を読みまちがえた「714」を
    //   先に拾ってしまいます（実際にそうなりました）
    for (const one of window) {
      const v = cashMarkedOf(one);
      if (v !== null) return { yen: v, how: 'read' };
    }
    for (const one of window) {
      const v = cashBareOf(one);
      if (v !== null) return { yen: v, how: 'read' };
    }

    // ★ここまでで見つからないとき。
    //   紙によっては、支払い方法の**名前だけが先に並び、金額はそのあとに
    //   まとめて出る**ことがあります（こじゃれの紙で実際に起きました）。
    //     現金 ／ クレジット ／ その他支払 0点 売掛金 ／ … ／ 250,000円 ／ 80,000円
    //   このときは、名前の並びのあとに出てくる**最初の金額**が現金のものです。
    const stacked = cashStackedOf(lines, i);
    if (stacked !== null) return { yen: stacked, how: 'read' };
  }

  // 現金の行はあったのに、金額だけ拾えなかったとき。
  // ここで 0円 にすると、売上があった日を 0円 で残してしまいます
  if (sawCash) return { yen: null, how: 'ng' };

  // 支払いの欄はあったのに現金の行がない＝その日は現金の会計が1件もなかった
  // （おいでんテラスの紙は、現金がない日は行ごと出ません）
  return { yen: 0, how: 'none' };
}

/* ------------------------------------------------------------
 *  ジャーナル（日計レポート／精算レポート）から、日報に入れる数を読む
 *
 *  ★考え方
 *    OCRは必ずまちがえます。実際に「38件」が「3814」、
 *    「電子マネー」が「電子又一」と読まれた例があります。
 *    そこで、読んだ数をそのまま信じません。
 *    レシート自身が持っている計算式で検算し、
 *    合わないものは【入れません】。空欄の方が安全です。
 *
 *    さらに、1つだけ読めなかったときは、
 *    他の数から【計算で埋めます】（当てずっぽうではなく引き算です）。
 * ---------------------------------------------------------- */

/** 読む行。OCRで名前が崩れるので、短い手がかりをいくつも並べます */
const JOURNAL_FIELDS = [
  { key: 'guests', name: '客数',
    // ★exact … その行そのものがこの字だけのときも、その項目とみなします。
    //   「客数」の「数」が落ちて「客」だけになることがありました。
    //   hit に入れると「111客」まで項目名に見えてしまうので、分けています
    hit: ['客数'], exact: ['客'],
    skip: ['組数', '客単価', '男性', '女性', '選択なし'], unit: '客人名' },
  { key: 'men', name: '男性',
    hit: ['男性'], skip: [], unit: '客人名' },
  { key: 'women', name: '女性',
    hit: ['女性'], skip: [], unit: '客人名' },
  { key: 'nosel', name: '選択なし',
    hit: ['選択なし'], skip: [], unit: '客人名' },
  { key: 'per', name: '客単価（税込）',
    hit: ['客単価(税込)', '客単価（税込）', '客単価'], skip: ['税抜'] },
  { key: 'gross', name: '売上',
    hit: ['総売上', '売上'], skip: ['純売上', '売上点数', '控除', '点'] },
  { key: 'tax', name: '消費税',
    hit: ['消費税'], skip: ['内消費税', '(内'] },
  { key: 'net', name: '純売上',
    hit: ['純売上'], skip: ['控除後純売上'] },
  { key: 'cash', name: '現金',
    hit: ['現金'], skip: ['現金以外', '現金売上', '預かり現金', '現金釣銭', '現金約銭', '現金有高', '現金過不足'] },
  { key: 'credit', name: 'クレジット',
    hit: ['クレジット', 'クレシ', 'カード'], skip: ['明細'] },
  { key: 'point', name: 'ポイント',
    hit: ['ポイント'], skip: ['明細'] },
  { key: 'emoney', name: '電子マネー',
    hit: ['電子マネー', '電子マネ', '電子又', '電子'], skip: ['明細'] },
  { key: 'voucher1', name: '商品券（釣無し）',
    hit: ['商品券(釣無', '商品券（釣無', '商品券(釣無し'], skip: ['未使用'] },
  { key: 'voucher2', name: '商品券（釣有り）',
    hit: ['商品券(釣有', '商品券（釣有'], skip: ['釣銭', '約銭'] },
  { key: 'kake', name: '掛売',
    hit: ['掛売', '売掛'], skip: [] },
  { key: 'received', name: 'お預かり現金',
    hit: ['お預かり現金', '預かり現金', 'お預り現金'], skip: [] },
  { key: 'change', name: 'おつり',
    hit: ['おつり', 'お釣り', '釣銭合計'], skip: ['商品券'] },
];

/** 支払方法（合計すると売上になるもの） */
const JOURNAL_PAY = ['cash', 'credit', 'point', 'emoney', 'voucher1', 'voucher2', 'kake'];

/** 金額を探すとき、何行先まで見るか */
const JOURNAL_AHEAD = 3;

/**
 * その行に、ちがう項目名がいくつ入っているか
 *
 * ★「総売上 純売上」のように2つ並んだ見出し行から金額を取ると、
 *   よその数を取りちがえます（実際にこじゃれで起きました）。
 *   2つ以上あったら、その行は使いません。
 */
function journalLabelCount(line) {
  const p = cashPlain(line);
  if (!p) return 0;
  // ★「その項目ではない」と分かっているもの（skip）は数えません。
  //   これがないと「純売上」の行が『売上と純売上の2つ』に見えて、捨ててしまいます
  return JOURNAL_FIELDS.filter((f) =>
    f.hit.some((h) => p.includes(cashPlain(h)))
    && !f.skip.some((ng) => p.includes(cashPlain(ng)))).length;
}

/** その行が、どれかの項目名に見えるか */
function journalIsLabel(line) {
  const p = cashPlain(line);
  if (!p) return false;
  return JOURNAL_FIELDS.some((f) => f.hit.some((h) => p.includes(cashPlain(h))));
}

/** 「120客」「60人」のように、単位のついた数を取り出す */
function journalUnitOf(line, units) {
  const s = cashNormalize(line);
  const re = new RegExp(`([\\d][\\d,.]*)\\s*[${units}]`);
  const m = re.exec(s);
  return m ? cashNumOf(m[1]) : null;
}

/* ------------------------------------------------------------
 *  「項目名だけの列 → 値だけの列」で出てきたときの対応づけ
 *
 *  紙を斜めから撮ると、OCRが左の列を上から下まで読んでから、
 *  右の列を上から下まで読むことがあります。実際にこうなりました。
 *
 *      客数 / 男性 / 女性 / 選択なし / 客単価(税込) / …      ← 名前だけ
 *      6205 / 120客 / 40客 / 80客 / 客 / ¥1,250 / …        ← 値だけ
 *
 *  ★うしろからそろえます。紙の上の方は写真から切れやすく、
 *    名前が1つ足りないことがあるためです（上の例では「組数」が切れています）。
 * ---------------------------------------------------------- */

/** 名前だけの行（数字も ¥ もない） */
function journalWordOnly(line) {
  const s = cashNormalize(line).trim();
  if (!s) return false;
  return !/[\d¥]/.test(s);
}

/** 値だけの行。数が読めなかった単位だけの行（「客」など）も、場所取りとして数えます */
function journalValueOnly(line) {
  const s = cashNormalize(line).trim();
  if (!s) return false;
  if (/^[¥\d]/.test(s)) return true;
  return /^[客人点組件円]$/.test(s);
}

/** 項目名の行番号 → その値の行 */
function journalPairs(lines) {
  const out = {};
  let i = 0;
  while (i < lines.length) {
    let a = i;
    while (a < lines.length && journalWordOnly(lines[a])) a++;
    let b = a;
    while (b < lines.length && journalValueOnly(lines[b])) b++;
    // 名前が3つ以上ならび、そのあとに値が3つ以上ならんだときだけ、対応づけます
    if (a - i >= 3 && b - a >= 3) {
      const n = Math.min(a - i, b - a);
      for (let k = 0; k < n; k++) out[a - 1 - k] = lines[b - 1 - k];
      i = b;
    } else {
      i = Math.max(i + 1, a);
    }
  }
  return out;
}

/**
 * 支払の欄だけ、名前の並びと金額の並びを順番どおりに対応づけます
 *
 * ★支払の欄は、名前も金額も必ず同じ順で出ます。途中で行がずれても、
 *   何番目かは変わりません。実際にこうなりました：
 *     電子又一 / 2514 / 商品券(釣無L) 0件 / ¥20,000 / ¥0
 *   （¥20,000 は電子マネーの金額で、商品券の行より下に出ています）
 *   かっこ書き（「(含む商品券未使用金額 ¥0)」など）は数に入れません。
 */
function journalPaySeq(lines) {
  const mine = JOURNAL_FIELDS.filter((f) =>
    JOURNAL_PAY.indexOf(f.key) >= 0 || f.key === 'received' || f.key === 'change');

  let from = -1;
  for (let i = 0; i < lines.length; i++) {
    if (CASH_SECTION_MARKS.some((m) => cashPlain(lines[i]).includes(m))) { from = i; break; }
  }
  if (from < 0) return {};

  const labels = [];
  const amounts = [];
  for (let i = from + 1; i < lines.length; i++) {
    const p = cashPlain(lines[i]);
    if (!p) continue;
    // かっこ書きは、その上の項目の内わけなので数えません
    if (/^[(（]/.test(p) || p.indexOf('含') >= 0) continue;
    const f = mine.find((x) => !x.skip.some((ng) => p.includes(cashPlain(ng)))
      && x.hit.some((h) => p.includes(cashPlain(h))));
    if (f && !labels.some((l) => l === f.key)) labels.push(f.key);
    const v = cashMarkedOf(lines[i]);
    if (v !== null) amounts.push(v);
  }

  const out = {};
  const n = Math.min(labels.length, amounts.length);
  for (let k = 0; k < n; k++) out[labels[k]] = amounts[k];
  return out;
}

/**
 * 支払方法ごとの「◯件」を読みます
 *
 * ★2026年8月3日のバグるの紙（ko-dai さん）。支払の欄が、名前と件数だけ先に
 *   まとまって出ていました。
 *
 *     電子マネー / ◯◯件 / 商品券(釣無し) / 0件 / ¥◯◯,◯◯◯ / ¥0
 *
 *   このとき**電子マネーの金額が商品券に入り**、電子マネーは0円になりました。
 *   ★★それでも「支払方法の合計 ＝ 売上」は通ります。**入れ替えても合計は同じ**だからです。
 *   合計の検算は「いくらか」は守れますが、「どの欄か」は守れません。
 *
 * ★そこで件数を使います。**0件なら0円、1件以上なら0円ではない。**
 *   上の紙では、商品券(釣無し)が0件なのに金額が入っていて、すぐ分かります。
 *   これは選び分けにも効きます（検算が一番通る組み合わせが選ばれるため）。
 */
function journalPayCounts(lines) {
  const mine = JOURNAL_FIELDS.filter((f) => JOURNAL_PAY.indexOf(f.key) >= 0);
  let from = -1;
  for (let i = 0; i < lines.length; i++) {
    if (CASH_SECTION_MARKS.some((m) => cashPlain(lines[i]).includes(m))) { from = i; break; }
  }
  if (from < 0) return {};
  const out = {};
  let いま = '';
  for (let i = from + 1; i < lines.length; i++) {
    const p = cashPlain(lines[i]);
    if (!p) continue;
    // かっこ書きは、その上の項目の内わけなので数えません
    if (/^[(（]/.test(p) || p.indexOf('含') >= 0) continue;
    const f = mine.find((x) => !x.skip.some((ng) => p.includes(cashPlain(ng)))
      && x.hit.some((h) => p.includes(cashPlain(h))));
    // ★同じ名前が2度出たら、あとは見ません。取りちがえるより読まない方が安全です
    if (f) いま = out[f.key] === undefined ? f.key : '';
    else if (journalIsLabel(lines[i])) いま = '';    // よその見出しが来たら、そこで切ります
    if (!いま) continue;
    const m = /([\d][\d,]*)\s*件/.exec(cashNormalize(lines[i]));
    if (m) { out[いま] = cashNumOf(m[1]); いま = ''; }
  }
  return out;
}

/**
 * 1つの項目の数の「候補」を集めます
 *
 * ★読み取りは、値が項目名の【下】に来ることも【上】に来ることもあります。
 *   実際に、同じ紙の中で
 *     売上 …「¥250,000 → 売上 → ¥220,000」（値が上）
 *     現金 …「現金 → 38件 → ¥130,000」（値が下）
 *   と、途中で向きが変わっていました。
 *   どちらか片方だけ見ていると、必ずどこかで取りちがえます。
 *
 *   そこで【上・下・列の対応づけ】を候補として集めておき、
 *   どれが正しいかは、レシート自身の計算式（検算）に決めてもらいます。
 */
function journalCandidates(lines, field, pairs, seq) {
  for (let i = 0; i < lines.length; i++) {
    const p = cashPlain(lines[i]);
    if (!p) continue;
    if (field.skip.some((ng) => p.includes(cashPlain(ng)))) continue;
    const same = (field.exact || []).some((e) => p === cashPlain(e));
    if (!same && !field.hit.some((h) => p.includes(cashPlain(h)))) continue;
    if (!same && journalLabelCount(lines[i]) > 1) continue;   // 見出しが2つ並んだ行は使いません

    // ★2まわりします。1まわり目は「¥や単位のついた、たしかな数」だけ。
    //   2まわり目でようやく、目印のない数字を見ます。
    //   こうしないと「38件」が「3814」と崩れたとき、それを金額にしてしまいます
    const sure1 = (line) => {
      if (field.unit) {
        const u = journalUnitOf(line, field.unit);
        if (u !== null) return u;
      }
      return cashMarkedOf(line);
    };
    // ★窓の中の「¥や単位のついた数」は、全部を候補にします。
    //   1つずれて出ることがあるためです。実際にこうなりました：
    //     掛売 / 0件 / お預かり現金 / ¥0 / ¥71,240 / おつり / ¥18,630
    //   （¥0 は掛売の金額で、お預かりは その次）
    //   目印のない数字は最後の手だてなので、1つだけ・見つからなかったときだけ見ます
    const scan = (from, to, step) => {
      const got = [];
      for (let j = from; step > 0 ? j <= to : j >= to; j += step) {
        if (j !== i && journalIsLabel(lines[j])) break;
        const v = sure1(lines[j]);
        if (v !== null && got.indexOf(v) < 0) got.push(v);
      }
      if (got.length) return got;
      // ★支払の項目では、目印のない数字を金額にしません。
      //   「25件」が「2514」と崩れると、それを金額にしてしまうためです。
      //   読めなければ「読めず」にして、引き算で埋めさせます
      if (JOURNAL_PAY.indexOf(field.key) >= 0) return [];
      for (let j = from; step > 0 ? j <= to : j >= to; j += step) {
        if (j !== i && journalIsLabel(lines[j])) break;
        // ★j === i は「その項目の名前が書いてある行そのもの」です（上の説明）
        const v = cashBareOf(lines[j], j === i);
        if (v !== null) return [v];
      }
      return [];
    };

    // ① その行と、下の行
    const down = scan(i, Math.min(i + JOURNAL_AHEAD, lines.length - 1), 1);
    // ② 上の行
    const up = scan(i - 1, Math.max(0, i - JOURNAL_AHEAD), -1);
    // ③ 名前の列と値の列に分かれていたときの、対応づけ
    const pairedLine = pairs && pairs[i];
    const paired = pairedLine
      ? (sure1(pairedLine) !== null ? sure1(pairedLine) : cashBareOf(pairedLine))
      : null;

    // ★「N件」があるときは、上を見ません。
    //   支払の欄は必ず「項目名 → N件 → 金額」の順に出るので、
    //   ここで上も候補にすると、1つずつずれた並びでも合計が合ってしまい、
    //   検算が守りになりません（実際にそうなりました）。
    const cnt = /(^|[^\d])\d+\s*件/;
    const next = i + 1 < lines.length ? cashNormalize(lines[i + 1]).trim() : '';
    const after = i + 2 < lines.length ? cashNormalize(lines[i + 2]) : '';
    const anchored = cnt.test(cashNormalize(lines[i]))
      || cnt.test(next)
      // 「38件」が「3814」のように崩れることがあります。
      // 数字だけの行のあとに金額が続いていれば、それは件数の行です
      || (/^\d+$/.test(next) && /¥\s*\d/.test(after));

    const out = [];
    const push = (v) => { if (v !== null && out.indexOf(v) < 0) out.push(v); };
    down.forEach(push);
    push(seq && seq[field.key] !== undefined ? seq[field.key] : null);
    push(paired);
    if (!anchored) up.forEach(push);
    // ★下の行から取れなかったときは、当てにならないので「読めず」も候補に入れます。
    //   実際に「ポイント」で、上にあったクレジットの金額を拾ってしまいました
    if (!down.length && out.length) out.push(null);
    // ★支払の項目が 0 と読めたときは「読めず」も候補にします。
    //   よその「¥0」を掴むと、0 として通ってしまい、
    //   引き算で埋める機会を失います（8/6の電子マネーが実際にそうなりました）。
    //   本当に0なら、引き算しても0になるので、害はありません
    if (JOURNAL_PAY.indexOf(field.key) >= 0 && out.indexOf(0) >= 0 && out.indexOf(null) < 0) {
      out.push(null);
    }
    /* 「N件」があるのに金額が読めなかったときは、素直に「読めず」にします。

       ★ただし**並び順からの答え（seq）だけは残します**（2026年8月5日のバグるの紙）。

           電子マネー / ◯◯件 / 商品券(釣無し) / 0件 / ¥◯◯,◯◯◯ / ¥0

         支払の名前と件数だけ先にまとまって出る紙では、名前のすぐ下に金額がありません。
         ここで捨てると、**電子マネーが「読めず」のまま**になります（実際になりました）。
       ★seq は近くの行からの当てずっぽうではなく、「支払の名前の順」と
         「金額の順」を突き合わせたものです。ずれていれば合計が合わなくなります。
       ★そのうえで、**件数の検算**（0件なら0円、1件以上なら0円でない）が確かめます。
       ★「読めず」も候補に残すので、当てはまらなければ、これまでどおり読めずになります。 */
    if (anchored && !down.length) {
      const s = seq && seq[field.key] !== undefined ? seq[field.key] : null;
      return s === null ? [] : [s, null];
    }
    return out;
  }
  return [];
}

/**
 * 足りないものを、他の数から埋めます（当てずっぽうではなく引き算です）
 *
 * ★選ぶとき（journalPick）にも通します。そうしないと
 *   「よその0を掴んだ組み合わせ」と「読めずの組み合わせ」が同じ点になり、
 *   埋めれば正しくなる方を選べません
 */
function journalFill(v) {
  const out = { ...v };
  const fixed = [];
  const has = (k) => out[k] !== null && out[k] !== undefined;

  // ★埋める前に、ありえない値でないか見ます。
  //   歯止めがなかったせいで「現金 −134,760／商品券 243,870」でも
  //   計算だけは辻褄が合ってしまい、それが選ばれました
  if (!has('cash') && has('received') && has('change') && out.received >= out.change) {
    out.cash = out.received - out.change; fixed.push('現金');
  }
  if (has('gross')) {
    const miss = JOURNAL_PAY.filter((k) => !has(k));
    if (miss.length === 1) {
      const rest = JOURNAL_PAY.filter((k) => k !== miss[0]).reduce((a, k) => a + out[k], 0);
      const d = out.gross - rest;
      if (d >= 0 && d <= out.gross) {
        out[miss[0]] = d;
        fixed.push((JOURNAL_FIELDS.find((f) => f.key === miss[0]) || {}).name);
      }
    }
  }
  if (!has('net') && has('gross') && has('tax')) { out.net = out.gross - out.tax; fixed.push('純売上'); }
  if (!has('gross') && has('net') && has('tax')) { out.gross = out.net + out.tax; fixed.push('売上'); }
  return { v: out, fixed };
}

/**
 * ありえない組み合わせでないか
 *
 * ★これがないと、検算の式だけは満たす「めちゃくちゃな組み合わせ」が選ばれます。
 *   実際に 現金 −134,760／商品券 243,870 が選ばれました。
 */
function journalSane(v) {
  const has = (k) => v[k] !== null && v[k] !== undefined;
  for (let i = 0; i < JOURNAL_PAY.length; i++) {
    const k = JOURNAL_PAY[i];
    if (!has(k)) continue;
    if (v[k] < 0) return false;                          // 支払がマイナスはありません
    if (has('gross') && v[k] > v.gross) return false;    // 売上より多い支払もありません
  }
  if (has('received') && has('change') && v.received < v.change) return false;
  if (has('guests') && v.guests < 0) return false;
  if (has('net') && has('gross') && v.net > v.gross) return false;
  if (has('tax') && v.tax < 0) return false;
  return true;
}

/** 検算をして、通った数・落ちた数を返します */
function journalCheck(v, 件数) {
  const has = (k) => v[k] !== null && v[k] !== undefined;
  const sumPay = () => JOURNAL_PAY.reduce((a, k) => a + (v[k] || 0), 0);
  const checks = [];
  const add = (name, left, right, covers) => {
    checks.push({ name, left, right, ok: left === right, covers });
  };

  if (has('gross')) add('支払方法の合計 ＝ 売上', sumPay(), v.gross, JOURNAL_PAY.concat(['gross']));
  if (has('gross') && has('tax') && has('net')) {
    add('売上 − 消費税 ＝ 純売上', v.gross - v.tax, v.net, ['gross', 'tax', 'net']);
  }
  if (has('received') && has('change') && has('cash')) {
    add('お預かり − おつり ＝ 現金', v.received - v.change, v.cash, ['cash', 'received', 'change']);
  }
  if (has('men') && has('women') && has('guests')) {
    add('男性＋女性＋選択なし ＝ 客数', v.men + v.women + (v.nosel || 0), v.guests,
      ['guests', 'men', 'women', 'nosel']);
  }
  // 客単価が 0 のときは、読めていないだけなので検算しません
  if (has('per') && v.per > 0 && has('guests') && has('gross') && v.guests) {
    const calc = Math.round(v.gross / v.guests);
    checks.push({
      name: '売上 ÷ 客数 ＝ 客単価（税込）', left: calc, right: v.per,
      ok: Math.abs(calc - v.per) <= 2, covers: ['guests', 'per', 'gross'],
    });
  }
  /* ★件数と金額（上の journalPayCounts を見てください）。
       0件なら0円、1件以上なら0円ではない。**どの欄に入ったか**を守る、ただ1つの検算です */
  const 件 = 件数 || {};
  JOURNAL_PAY.forEach((k) => {
    const c = 件[k];
    if (c === null || c === undefined || !has(k)) return;
    const 名 = (JOURNAL_FIELDS.find((f) => f.key === k) || {}).name || k;
    checks.push({
      name: `${名}　${c}件と金額が合っているか`,
      left: v[k], right: c === 0 ? 0 : '0でない金額',
      ok: (c === 0) === (v[k] === 0), covers: [k],
    });
  });

  if (has('gross') && has('net') && !has('tax')) {
    const r = v.gross ? v.net / v.gross : 0;
    checks.push({
      name: '純売上が売上の88〜95%に入っているか',
      left: Math.round(r * 1000) / 10, right: '88〜95',
      ok: r >= 0.88 && r <= 0.95, covers: ['gross', 'net'],
    });
  }
  return checks;
}

/** 候補の組み合わせを試して、検算が一番通るものを選びます */
function journalPick(cands, 件数) {
  const keys = Object.keys(cands);
  const pick = {};
  keys.forEach((k) => { pick[k] = cands[k].length ? cands[k][0] : null; });

  const multi = keys.filter((k) => cands[k].length > 1);
  let total = 1;
  multi.forEach((k) => { total *= cands[k].length; });
  if (total > 100000) return pick;          // 多すぎるときは、最初の候補のまま

  let best = null;
  const score = (v) => {
    if (!journalSane(v)) return { ok: 0, ng: 99, got: 0, point: -9999 };
    const filled = journalFill(v).v;
    if (!journalSane(filled)) return { ok: 0, ng: 99, got: 0, point: -9999 };
    const cs = journalCheck(filled, 件数);
    const ok = cs.filter((c) => c.ok).length;
    const ng = cs.length - ok;
    const got = keys.filter((k) => v[k] !== null && v[k] !== undefined).length;
    // 候補は「下から取れたもの」が先に入っています。
    // 同じだけ検算が通るなら、先の候補を選びます
    let far = 0;
    keys.forEach((k) => {
      const at = cands[k].indexOf(v[k]);
      if (at > 0) far += at;
    });
    return { ok, ng, got, point: ok * 10 - ng * 25 + got - far * 2 };
  };
  const cur = { ...pick };
  const rec = (i) => {
    if (i === multi.length) {
      const sc = score(cur);
      if (!best || sc.point > best.point) best = { v: { ...cur }, point: sc.point };
      return;
    }
    const k = multi[i];
    for (let n = 0; n < cands[k].length; n++) { cur[k] = cands[k][n]; rec(i + 1); }
  };
  rec(0);
  return best ? best.v : pick;
}

/**
 * ジャーナルの文字から、日報に入れる数を読み取ります。
 *
 *   返すもの
 *     v      … 読めた数（読めなかったものは null）
 *     checks … 検算の結果
 *     sure   … その数を使ってよいか（守ってくれる式が通ったか）
 *     ok     … 5つとも使えるか
 */
/**
 * 客数のあたりが「名前が先にまとまって並ぶ」形か見て、順に結びます
 *
 * ★2026年9月13日のバグるの紙（ko-dai さん）。
 *
 *     客数 / 男性 / 女性 / 選択なし / 客単価(税込) / 客単価(税抜)   ← 名前が先に6つ
 *     ◯◯◯客 / ◯◯ / ◯◯ / 0 / ¥◯,◯◯◯ / ¥◯,◯◯◯              ← 値が6つ
 *
 *   ふつうは「名前の下に値」なので、この並びだと**2つずれて**入っていました。
 *   客数が読めず、女性と選択なしにちがう数が入ります。
 *
 * ★2026年9月14日の紙は、**組数がその上に乗って**名前7つ・値7つでした。
 *
 *     組数 / 客数 / 男性 / 女性 / 選択なし / 客単価(税込) / 客単価(税抜)
 *     ◯◯組 / ◯◯ / ◯◯ / ◯◯ / 0 / ¥◯,◯◯◯ / ¥◯,◯◯◯
 *
 *   組数を並びに数えないと、値が1つずれて客数が読めません。
 *
 * ★2026年8月3日の紙は、同じ並びが**3つずつに分かれて**出ていました。
 *
 *     組数 / 客数 / 男性        ← 名前3つ
 *     ◯◯組 / ◯◯ / ◯◯        ← 値3つ
 *     女性 / 選択なし / 客単価(税込)
 *     ◯ / 0 / ¥◯,◯◯◯
 *
 *   まとまりごとに結んで、**つないでいきます**。つないだ先で確かめが通ったら、そこで止めます。
 *   ★同じ名前は2度使いません。つなぎ過ぎて、よその数まで巻き込まないためです。
 *
 * ★★**男性 ＋ 女性 ＋ 選択なし ＝ 客数** にならなければ使いません。
 *   順で結ぶのは危ういので、紙の中の足し算で確かめてから入れます。
 * ★名前の数と値の数がそろわないときも使いません。
 *
 * ★2026年8月2日の紙（9月16日に届きました）は、**女性の数だけが読み違えられて**いました
 *   （十の位が落ちて、2けたが1けたになっていました）。足し算は合いませんが、
 *   **客数そのものは正しく読めています。**そこで、足し算が合わないときは
 *   **わり算2つ**で確かめます。
 *
 *       売上   ÷ 客数 ＝ 客単価（税込）
 *       純売上 ÷ 客数 ＝ 客単価（税抜）
 *
 *   ★2つとも合うことを求めます。片方だけでは、ずれた並びが通ることがあります。
 *   ★割る相手（売上・純売上）は、**別の検算で守られている数**です。
 *     読めた数どうしを見くらべているのではありません。
 *   ★このときは**客数と客単価だけ**を返します。男性・女性・選択なしは、
 *     どれかが読み違えられていると分かっているので、**入れません。**
 */
function journal客数の積み上がり(lines, もと) {
  const 名 = [
    /* ★組数は日報に要りませんが、客数の上に並ぶ紙があります（2026-09-14 バグる）。
         並びに数えないと、値が1つずれて客数が読めません */
    { key: '', み: (p) => /組数/.test(p) },
    { key: 'guests', み: (p) => /客数/.test(p) && !/組数|客単価/.test(p) },
    { key: 'men', み: (p) => /男性/.test(p) },
    { key: 'women', み: (p) => /女性/.test(p) },
    { key: 'nosel', み: (p) => /選択なし/.test(p) },
    { key: 'per', み: (p) => /客単価/.test(p) && !/税抜/.test(p) },
    { key: 'per2', み: (p) => /客単価/.test(p) && /税抜/.test(p) },
  ];
  // 「取引別」は組数の小見出しで、値を持ちません。並びに数えず、飛ばします
  const 飛ばす = (p) => /^取引別$/.test(p);
  const 素 = lines.map((l) => cashPlain(l || '').trim());
  const 近い = (a, b) => a !== null && a !== undefined
    && b !== null && b !== undefined && Math.abs(Math.round(a) - b) <= 2;

  /** 集まったものが、使えるところまで来たか */
  const 見きわめ = (out, 数) => {
    if (数 < 4) return null;                       // 4つ以上そろって初めて見ます
    if (out.guests === undefined || out.guests === null) return null;
    const 実 = {};
    Object.keys(out).forEach((k) => { if (k !== 'per2') 実[k] = out[k]; });
    // ① 紙の中の足し算。★男性と女性がそろっているときだけ見ます
    //    （0どうしで「合った」ことにしないためです）
    if (out.men !== undefined && out.women !== undefined
      && out.men + out.women + (out.nosel || 0) === out.guests) return 実;

    /* ② 足し算が合いません。どれかが読み違えられています。
         客数そのものが正しいかは、**わり算2つ**で確かめます。
         2つとも合ったときだけ、**客数と客単価だけ**を返します。 */
    const v = もと || {};
    if (!out.guests || out.guests < 0) return null;
    if (!v.gross || !v.net) return null;
    if (!近い(v.gross / out.guests, out.per)) return null;
    if (!近い(v.net / out.guests, out.per2)) return null;
    return { guests: out.guests, per: out.per };
  };

  // 名前が続いているところを探します
  for (let i = 0; i < 素.length; i++) {
    const out = {};
    const 使った = [];
    let 数 = 0;
    let j = i;
    // ★まとまりが分かれていても、続くかぎりつないでいきます
    for (;;) {
      const 並び = [];
      let k = j;
      while (k < 素.length) {
        if (飛ばす(素[k])) { k += 1; continue; }
        const 当 = 名.find((x) => x.み(素[k]) && !/\d/.test(素[k]));
        if (!当 || 使った.indexOf(当) >= 0 || 並び.some((y) => y.当 === 当)) break;
        並び.push({ 当, i: k });
        k += 1;
      }
      if (!並び.length) break;
      const 値 = [];
      let m = k;
      for (; m < 素.length && 値.length < 並び.length; m++) {
        const c = /^[¥￥]?\s*(\d[\d,]*)\s*[客人組]?$/.exec(素[m]);
        if (c) { 値.push(Number(c[1].replace(/,/g, ''))); continue; }
        if (素[m]) break;                        // 数でない行が挟まったら、そこまで
      }
      if (値.length !== 並び.length) break;
      並び.forEach((x, n) => { if (x.当.key) out[x.当.key] = 値[n]; 使った.push(x.当); });
      数 += 並び.length;
      j = m;
      const 決 = 見きわめ(out, 数);
      if (決) return 決;
    }
  }
  return null;
}

/** 紙の中から「客単価（税抜）」を拾います（客数の逆算にだけ使います） */
function journal客単価税抜(lines) {
  for (let i = 0; i < lines.length; i++) {
    const p = cashPlain(lines[i] || '');
    if (!/客単価/.test(p) || !/税抜/.test(p)) continue;
    const 自 = cashMarkedOf(lines[i]);
    if (自 !== null && 自 > 0) return 自;
    for (let j = i + 1; j < Math.min(i + 3, lines.length); j++) {
      if (journalIsLabel(lines[j])) break;
      const v = cashMarkedOf(lines[j]);
      if (v !== null && v > 0) return v;
    }
  }
  return null;
}

/**
 * 客数が読めなかったとき、**客単価から逆に計算**します
 *
 * ★2026年8月5日・8月10日の紙（ko-dai さん）。客数の数字そのものが読み取られず、
 *   名前も「数」だけに崩れていました。**読める手がかりが1つもありません。**
 *   けれど紙には客単価が2つ載っていて、そこから戻せます。
 *
 *       売上   ÷ 客単価（税込） ＝ 客数
 *       純売上 ÷ 客単価（税抜） ＝ 客数
 *
 * ★★**2つが同じ整数になったときだけ**使います。4つの別々に読んだ数
 *   （売上・純売上・客単価2つ）が1つの客数で揃うのは、偶然では起きません。
 *   どれかを読み違えていれば、2つは食いちがいます。
 * ★さらに、戻した客数から客単価を計算し直して、紙の客単価と合うことも見ます。
 * ★★これは**読み取りではなく計算**です。`fixed` に入れて、画面にもそう出します。
 *   男性・女性・選択なしは**消します**。客数が読めなかった紙では、
 *   そのあたりが崩れていることが多く（実際に「2・2・20」と出ました）、
 *   残すと足し算の検算が落ちて、せっかく戻した客数まで捨ててしまいます。
 */
function journal客数を客単価から(lines, v) {
  if (!v.gross || !v.net || !v.per || v.per <= 0) return null;
  const per2 = journal客単価税抜(lines);
  if (!per2 || per2 <= 0) return null;
  const a = Math.round(v.gross / v.per);
  const b = Math.round(v.net / per2);
  if (a !== b || a <= 0 || a > 100000) return null;
  // ★戻した客数から計算し直して、紙の客単価に戻るかも見ます
  if (Math.abs(Math.round(v.gross / a) - v.per) > 1) return null;
  if (Math.abs(Math.round(v.net / a) - per2) > 1) return null;
  return a;
}

function parseJournal(text) {
  const lines = String(text || '').split(/\r?\n/);
  const pairs = journalPairs(lines);
  const seq = journalPaySeq(lines);
  const 件数 = journalPayCounts(lines);
  const cands = {};
  JOURNAL_FIELDS.forEach((f) => { cands[f.key] = journalCandidates(lines, f, pairs, seq); });

  const picked = journalFill(journalPick(cands, 件数));
  const v = picked.v;
  /* ★客数が読めなかったときだけ、「名前が先に並ぶ形」を試します。
       ふつうに読めている紙には触りません（127枚の試験を動かさないため）。 */
  if (v.guests === null || v.guests === undefined) {
    const 積 = journal客数の積み上がり(lines, v);
    if (積) Object.keys(積).forEach((k) => { v[k] = 積[k]; });
  }
  const fixed = picked.fixed;
  const has = (k) => v[k] !== null && v[k] !== undefined;
  const sumPay = () => JOURNAL_PAY.reduce((a, k) => a + (v[k] || 0), 0);

  /* ---- 検算。★1つ1つの数に「守ってくれる式」を結びつけ、
     その式が通った数だけを使います ---- */
  let 逆算の客数 = null;
  const 数える = () => {
    const cs = journalCheck(v, 件数);
    /* ★逆算で戻したときは、その根拠（2つのわり算が揃ったこと）を検算として残します。
         ★これがないと、客数を守っているのが「売上÷客数＝客単価」だけになります。
           それは逆算で作った数なので、**必ず通ってしまいます。**
           2つのわり算が揃ったことの方が、本当の根拠です。 */
    if (逆算の客数) {
      const per2 = journal客単価税抜(lines);
      cs.push({
        name: '売上÷客単価（税込）と 純売上÷客単価（税抜）が同じ客数になるか',
        left: Math.round(v.gross / v.per), right: per2 ? Math.round(v.net / per2) : -1,
        ok: !!per2 && Math.round(v.gross / v.per) === Math.round(v.net / per2),
        covers: ['guests'],
      });
    }
    const su = {};
    Object.keys(v).forEach((k) => {
      if (!has(k)) return;
      const mine = cs.filter((c) => c.covers.indexOf(k) >= 0);
      su[k] = mine.length > 0 && mine.every((c) => c.ok);
    });
    return { cs, su };
  };

  let { cs: checks, su: sure } = 数える();

  /* ★★客数が**使えないとき**は、客単価から逆に計算します。
       ★はじめ「客数が読めなかったとき」だけにしていましたが、それでは足りませんでした。
         2026年8月11日は 63客 を「3」、8月13日は 107客 を「07」と読んでいて、
         **読めてはいる（けれど間違っている）**ので、逆算が動きませんでした。
       ★検算を通った客数は、**絶対に上書きしません。**
         上書きするのは「読めなかった」か「読めたが検算に落ちた」ときだけです。 */
  if (!sure.guests) {
    逆算の客数 = journal客数を客単価から(lines, v);
    if (逆算の客数) {
      v.guests = 逆算の客数;
      v.men = null; v.women = null; v.nosel = null;   // ★崩れているので消します
      if (fixed.indexOf('当日客数') < 0) fixed.push('当日客数');
      const 二 = 数える();
      checks = 二.cs;
      sure = 二.su;
    }
  }

  const bad = checks.filter((c) => !c.ok);
  const 判 = journalまとめ('nikkei', v, sure, checks);

  // 写真の下が切れていると、支払の行がそろわず、合計が売上に届きません
  const cut = has('gross') && sumPay() < v.gross && !has('received');

  return {
    v, checks, fixed, sure, cut,
    ok: 判.ok,
    missing: 判.missing,
    why: cut
      ? '紙の下の方が写っていないようです。おつりの行まで入るように撮り直してください'
      : bad.length ? bad.map((c) => c.name).join('、') + ' が合いません' : '',
  };
}

/**
 * 読み取った数が「日報に書けるだけそろっているか」を見ます
 *
 * ★★**様式ごとに決まりがちがいます。**だからここ1か所にまとめます。
 *
 *     nikkei … 現金・クレジット・電子マネー・純売上・客数 が検算に守られていること
 *     seisan … それに 売掛金・Uberクレジット を足したもの
 *     oiden  … **検算が1つ以上あって全部通り**、総売上・純売上・消費税・客数が読めていること
 *
 * ★2026-09-16、この決まりを `js/app.js` の合わせのところに**書き写して**しまい、
 *   バグるの欄の名前（`credit`）のまま置いていました。こじゃれの欄は `cardId` なので
 *   `sure['credit']` が永久に undefined になり、**こじゃれとおいでんテラスでは
 *   「日報に書く」のボタンが一度も出ません**でした。読めた数は正しいのに、です。
 *   同じ決まりを2か所に書くと、片方だけ直し忘れます。**ここだけを直してください。**
 */
/**
 * 様式ごとに「そろっていないと日報に書けない」欄
 *
 * ★`journalまとめ`（読み取りの判定）と、**手で直したあとの判定**（js/app.js の
 *   `journal書ける`）の両方がここを見ます。書き写さないでください。
 * ★おいでんテラスの読み取りの決まりは「検算が全部通り、総売上・純売上・消費税・客数が
 *   読めている」で、欄の並びではありません（journalまとめ の中）。
 *   ここの `oiden` は**手で直したとき**だけに使います。日報の行にあるのは純売上と客数です。
 */
const JOURNAL_要る = {
  nikkei: ['cash', 'credit', 'emoney', 'net', 'guests'],
  seisan: ['cash', 'cardId', 'emoney', 'net', 'guests', 'kake', 'uberCard'],
  oiden: ['net', 'guests'],
};

function journalまとめ(様, v, sure, checks) {
  const has = (k) => v[k] !== null && v[k] !== undefined;
  if (様 === 'oiden') {
    const 足りない = ['gross', 'net', 'tax', 'guests'].filter((k) => !has(k));
    const ct = checks || [];
    return { ok: ct.length > 0 && ct.every((c) => c.ok) && !足りない.length, missing: 足りない };
  }
  const 要る = 様 === 'seisan' ? JOURNAL_要る.seisan : JOURNAL_要る.nikkei;
  const 名 = (k) => (様 === 'seisan'
    ? (SEISAN_NAMES[k] || k)
    : ((JOURNAL_FIELDS.find((f) => f.key === k) || {}).name || k));
  return {
    ok: 要る.every((k) => sure[k]),
    missing: 要る.filter((k) => !sure[k]).map(名),
  };
}

/* ------------------------------------------------------------
 *  こじゃれの「精算レポート」を読む
 *
 *  ★他の4店舗（日計レポート）とは、紙の作りがちがいます。
 *
 *    ① 客数が「組数・客数  5組  21人」と、組と人が同じ行に出ます
 *    ② 支払内訳は【現金／クレジット／その他支払／売掛金】の4つだけ
 *    ③ そのうち **クレジットの内わけが、別の節に出ます**
 *         [クレジット明細]
 *           Uberクレジット           1点   3,260円
 *           クレジット・iD・QUICPay  1点  12,480円
 *           出前館クレジット         1点   6,310円
 *    ④ 電子マネーも、別の節（その他支払明細）に出ます
 *
 *  ★だから、日報への入れ方も4店舗とちがいます。
 *    4店舗は「クレジットから出前館・ウーバーを**引く**」のに対し、
 *    こじゃれは**紙が最初から分けてくれている**ので、そのまま入れます。
 *    引くと二重に引いてしまいます。
 *
 *  ★名前と金額が別の行に分かれます（名前だけの行 → 次の行に「1点 3,260円」）。
 *    さらに、こじゃれのOCRは**名前が先にまとまって並び、
 *    金額が後からまとめて出る**ことがあります（cashStackedOf の記録）。
 *    そこで、どちらの並びでも読めるようにし、
 *    **紙自身の計算で検算**して、通ったものだけを使います。
 * ---------------------------------------------------------- */

/**
 * 精算レポートの行から、金額を取り出します
 *
 * ★実物のOCRでは「3,260円」が **「3.260m」** になっていました
 *   （カンマが点に、円が m に）。¥ や 円 が付いている前提では読めません。
 * ★「1点」「0点」は件数なので、金額として拾いません。
 */
function seisanMoneyOf(line) {
  const s = cashNormalize(line).replace(/[（）]/g, '').trim();
  if (!s) return null;
  if (/^[(]?\s*\d+\s*点[)]?$/.test(s)) return null;
  const 見つけ = [];
  const re = /(\d[\d,.\s]*)\s*([点組人円¥m]?)/g;
  let m;
  while ((m = re.exec(s)) !== null) {
    const n = Number(String(m[1]).replace(/[,.\s]/g, ''));
    if (Number.isFinite(n)) 見つけ.push({ n, 単位: m[2] });
  }
  if (見つけ.length) {
    const 金 = 見つけ.filter((x) => x.単位 === '円' || x.単位 === '¥' || x.単位 === 'm');
    if (金.length) return 金[金.length - 1].n;
  }
  /* ★「円」が落ちた紙があります（2026年8月4日の2枚目の読み取り。
       281,940 / 90,240 / 17,320 … と、ほとんどの円が消えていました）。
     ★そのときは「**行がまるごと数字**」のものだけを金額とみなします。
       途中に字が混じる行は読みません。日付の行（2026年8月4日 22:44）や
       「14 8」のような崩れた行を、金額と取りちがえないためです。
     ★うしろに1文字だけ付いた残骸は許します（「338,470A」「1,432)」）。 */
  /* ★うしろに付く残骸は**2文字まで**許します。
       「◯◯◯,◯◯◯F)」… 円が F に化けたうえ、かっこも付いていました
       （2026年8月27日の紙）。1文字までにしていたので読めませんでした。 */
  const 素 = /^\d[\d,.]*[A-Za-z)]{0,2}$/.exec(s);
  if (素) return cashNumOf(素[0].replace(/[A-Za-z)]+$/, ''));
  return null;
}

/** その行に「円・¥・m の付いた数」があるか */
function seisanMarked(line) {
  const t = cashNormalize(line || '');
  return /\d[\d,.\s]*\s*[円¥m]/.test(t) || /¥\s*\d/.test(t);
}

/** 精算レポートの節の目印 */
const SEISAN_MARKS = [
  { key: 'uriage', hit: ['売上'] },
  { key: 'nebiki', hit: ['値割引明細'] },
  { key: 'shiharai', hit: ['支払内訳'] },
  { key: 'credit', hit: ['クレジット明細'] },
  { key: 'other', hit: ['その他支払明細'] },
  { key: 'drawer', hit: ['ドロア', 'ドロワ'] },
];

/** その行が節の見出しか（「[支払内訳]」の形。かっこは崩れることがあります） */
function seisanMarkOf(line) {
  const p = cashPlain(line);
  if (!p) return null;
  // 見出しは短く、数字を持ちません
  if (/[\d¥]/.test(cashNormalize(line))) return null;
  for (const m of SEISAN_MARKS) {
    if (m.hit.some((h) => p.includes(h))) return m.key;
  }
  return null;
}

/**
 * その行が「明細の見出し」か
 *
 * ★★見出しから「明細」の2文字ごと落ちた紙があります（2026年8月8日・こじゃれ）。
 *
 *       [クレジット]      ← 本当は [クレジット明細]
 *
 *   「明細」の字だけで探すと、**2か所が同時に壊れます。**
 *     ・支払内訳がどこで終わるか（`seisanPayRows`）… 明細の行まで読みこんでしまう
 *     ・明細がどこから始まるか（`parseSeisan`）  … その他支払明細まで飛び越す
 *   実物の8月8日では2つ目だけが表に出ましたが、**支払内訳が積み上がる形の紙**では
 *   1つ目も壊れます（本物の紙42枚の見出しを崩して確かめました・2026-09-16）。
 *
 * ★かぎかっこで始まる見出しも見ます。支払内訳の中の行はかぎかっこが付かない
 *   （ただの「クレジット」）ので、取りちがえません。
 */
function seisan明細の見出し(line) {
  const p = cashPlain(line);
  if (/明細/.test(p)) return true;
  return /^[[［]/.test(p) && /クレジット|その他支払/.test(p);
}

/**
 * 支払内訳の4つを読みます（現金・クレジット・その他支払・売掛金）
 *
 * ★名前・件数・金額が別々の行に出ます（現金 / 2点 / 41,205円）。
 * ★「売掛金 / 0点 / 円」のように **0が落ちる**ことがありました。
 *   件数が 0点 なら金額も 0円 です。紙がそう言っているので、
 *   当てずっぽうではありません。
 */
function seisanPayRows(lines, から) {
  /* ★支払内訳は「明細」の見出しの**手前まで**です。
       ここで止めないと、クレジット明細の中の「出前館クレジット」を
       支払内訳の「クレジット」と取りちがえます。
       2026年8月4日の紙で実際に起きました（クレジット 90,240円 のはずが、
       出前館クレジットの 6,310円 を読んでいました）。 */
  let 終わり = lines.length;
  for (let i = から; i < lines.length; i++) {
    if (seisan明細の見出し(lines[i])) { 終わり = i; break; }
  }

  /* その行に出ている名前を、**出てきた順に全部**返します。
     ★1行に2つ出ることがあります。実際に「その他支払 0点 売掛金」という
       1行になっていました（表の横並びが1行につぶれた形）。 */
  const 名たち = (line) => {
    const p = cashPlain(line);
    const 見つけ = [];
    for (const f of SEISAN_PAY) {
      if (f.skip.some((ng) => p.includes(cashPlain(ng)))) continue;
      let at = -1;
      for (const h of f.hit) {
        const k = p.indexOf(cashPlain(h));
        if (k >= 0 && (at < 0 || k < at)) at = k;
      }
      if (at >= 0) 見つけ.push({ key: f.key, at: at });
    }
    見つけ.sort((a, b) => a.at - b.at);
    return 見つけ.map((x) => x.key);
  };
  const 当たる = (line) => {
    const k = 名たち(line);
    return k.length ? SEISAN_PAY.filter((f) => f.key === k[0])[0] : null;
  };

  /* ---- ふつうの形：名前のすぐ下に、件数と金額が続きます ----
       現金 / 2点 / 41,205円
     ★「売掛金 / 0点 / 円」のように **0が落ちる**ことがあります。
       件数が 0点 なら金額も 0円 です。紙がそう言っているので、
       当てずっぽうではありません。 */
  const out = {};
  const 点の数 = (line) => {
    const c = /^[(]?\s*(\d+)\s*点[)]?$/.exec(cashNormalize(line).trim());
    return c ? Number(c[1]) : null;
  };
  for (let i = から; i < 終わり; i++) {
    /* ★1行に名前が2つ並ぶことがあります（`その他支払 売掛金`。2026年8月24日の紙）。
         件数が名前の行に入りこむこともあります（`その他支払 1点 売掛金`。8月30日の紙）。

             その他支払 1点 売掛金     ← その他支払の件数は、この行の中
             0点                      ← 売掛金の件数
             点点
             ◯◯,◯◯◯円                 ← その他支払の金額
             0円                      ← 売掛金の金額

       ★そこで「件数」と「金額」を**それぞれ集めてから**、名前の並び順に結びます。
         件数の数が名前の数とそろっていれば、**0点のものは0円**、
         残りが金額を順に受け取ります。
       ★どれか1つでも読みずみなら、この行は見送ります。
         対応づけがずれて、ちがう欄に入れてしまうためです。 */
    const きたち = 名たち(lines[i]);
    if (!きたち.length) continue;
    if (きたち.some((k) => out[k] !== undefined)) continue;

    const ここ = seisanMoneyOf(lines[i]);
    if (きたち.length === 1 && ここ !== null) { out[きたち[0]] = ここ; continue; }

    // 名前の行に入りこんでいる件数も数えます
    const 件数たち = [];
    const 金額たち = [];
    (cashNormalize(lines[i]).match(/(\d+)\s*点/g) || []).forEach((t) => {
      件数たち.push(Number(t.replace(/[^\d]/g, '')));
    });
    const 端 = Math.min(i + 1 + きたち.length * 3, 終わり);
    for (let j = i + 1; j < 端; j++) {
      if (当たる(lines[j])) break;
      const c = 点の数(lines[j]);
      if (c !== null) { 件数たち.push(c); continue; }
      const val = seisanMoneyOf(lines[j]);
      if (val === null) continue;
      /* ★件数の「点」が落ちて、裸の数になることがあります。

             現金 / 13 / ◯◯◯,◯◯◯円      ← 「13点」の点が落ちた
                    ↑これを金額にすると、現金が13円になります
                      （2026年8月21日の紙）

         ★単位のない裸の数のすぐ下に、単位つきの金額が来ているなら、その裸の数は件数です。
         ★下が名前の行なら飛ばしません。円の落ちた紙では、裸の数がそのまま金額です。 */
      if (!seisanMarked(lines[j])) {
        const 次 = lines[j + 1];
        if (次 !== undefined && j + 1 < 終わり && !当たる(次)
            && seisanMarked(次) && seisanMoneyOf(次) !== null) continue;
      }
      金額たち.push(val);
    }

    if (件数たち.length === きたち.length) {
      /* ★0点なら0円です。**下に金額らしきものが落ちていても見ません。**
           2026年8月11日の紙で「売掛金 / 0点 / 20円」となっていました。
           その20円は値割引の欄から落ちてきたもので、売掛金ではありません。 */
      const 要る = [];
      きたち.forEach((k, n) => { if (件数たち[n] === 0) out[k] = 0; else 要る.push(k); });
      要る.forEach((k, n) => { if (金額たち[n] !== undefined) out[k] = 金額たち[n]; });
    } else if (金額たち.length === きたち.length) {
      きたち.forEach((k, n) => { out[k] = 金額たち[n]; });
    }
  }

  /* ---- 積み上がった形：名前が先に全部並び、そのあとに件数と金額 ----

       現金 / 6点 / クレジット / 8点 / その他支払 0点 売掛金 / 0点
       点点点点                         ← 崩れた残骸。飛ばします
       281,940円 / 90,240円 / 吧 / 吧   ← 0円は「吧」などに化けて落ちます

     ★見分け方は「**名前が全部、最初の金額より先に出ている**」かどうかです。
       ふつうの形なら、1つ目の名前のすぐ下に1つ目の金額が来ます。
     ★ここでは「円・¥・m の付いた金額」だけを数えます。「2210」のような
       裸の数字は、件数がくっついた残骸だからです。
     ★件数の数と名前の数がそろっていれば、**0点のものは0円**と決められます。
       紙がそう言っているので、当てずっぽうではありません。
     ★数が合わなければ**何も返しません**。順番で結ぶのは危ういので、
       合わないときは読まないのが決まりです。 */
  const 名の順 = [];
  let 最初の名 = -1;
  let 最後の名 = -1;
  for (let i = から; i < 終わり; i++) {
    名たち(lines[i]).forEach((k) => {
      if (名の順.indexOf(k) < 0) 名の順.push(k);
      if (最初の名 < 0) 最初の名 = i;
      最後の名 = i;
    });
  }
  /* ★数えはじめは「1つ目の名前」からです。支払内訳の見出しのすぐ下に、
       **前の欄（値割引明細）の残骸**が落ちていた紙がありました
       （0点 / 0円 / 0点 / 円 …）。見出しから数えると、その0円を
       現金の金額と取りちがえます。 */
  let 最初の金 = -1;
  const 件数の順 = [];
  const 金額の順 = [];
  for (let i = Math.max(最初の名, から); i < 終わり && 最初の名 >= 0; i++) {
    const raw = cashNormalize(lines[i]).trim();
    const 点 = raw.match(/(\d+)\s*点/g);
    if (点) 点.forEach((t) => { 件数の順.push(Number(t.replace(/[^\d]/g, ''))); });
    if (/[円¥m]/.test(raw)) {
      const v = seisanMoneyOf(lines[i]);
      if (v !== null) { 金額の順.push(v); if (最初の金 < 0) 最初の金 = i; }
    }
  }
  /* ★「円の付いた金額が1つもない」ときは、積み上がった形とは**みなしません。**
       円が丸ごと落ちた紙があります（2026年8月4日の2枚目の読み取り。
       281,940 / 90,240 … と、ほとんどの円が消えていました）。
       それを「金額がない＝積み上がった形」と取って、**ふつうに読めるものまで
       捨てていました。**円がないときは、ふつうの形として読みます。 */
  const 積み上がり = 名の順.length >= 2 && 最後の名 >= 0
    && 最初の金 >= 0 && 最後の名 < 最初の金;
  if (積み上がり) {
    const 積 = {};
    let よし = false;
    if (金額の順.length === 名の順.length) {
      // 4つとも金額が出ている
      名の順.forEach((k, n) => { 積[k] = 金額の順[n]; });
      よし = true;
    } else if (件数の順.length === 名の順.length) {
      // 0点のものは金額が落ちています
      const 要る = [];
      名の順.forEach((k, n) => { if (件数の順[n] === 0) 積[k] = 0; else 要る.push(k); });
      if (金額の順.length === 要る.length) {
        要る.forEach((k, n) => { 積[k] = 金額の順[n]; });
        よし = true;
      }
    } else {
      /* ---- どちらもそろわないとき：**行の並びのまま**配ります ----

           現金 / クレジット / その他支払 / 売掛金
           点点点点                    ← 件数が4つとも1行に潰れています
           2点 / ◯◯,◯◯◯円
           6点 / ◯◯,◯◯◯円
           ◯◯,◯◯◯円                  ← 件数の行が落ちています
           0点 / 円                   ← 金額の「円」だけ残っています

         （2026年8月30日の紙の、3通り目の読み取り）

         ★件数3つ・金額3つ・名前4つで、上のどちらの数え方でもそろいません。
           それまでは、ここで**何も読まずに捨てて**いました。
         ★紙は筋が通っています（現金＋クレジット＋その他支払＋売掛金 ＝ 総売上）。
           落ちているのは「件数の行」と「金額の数字」だけで、**並び順は保たれています。**
         ★そこで、件数と金額を出てきた順に見て、名前へ順に配ります。
             件数が来たら    … その名前の件数として持っておきます
             金額が来たら    … その名前に入れて、次の名前へ進みます
             件数だけで次の件数が来たら … 0点なら0円。0点でなければ**読みません**
         ★取りちがえても、検算で止まります。
             現金＋クレジット＋その他支払＋売掛金 ＝ 総売上
             クレジット明細の合計 ＝ クレジット
             その他支払明細の合計 ＝ その他支払
           合わない読み方は、日報に入りません。 */
      const 並び = [];
      for (let i = Math.max(最初の名, から); i < 終わり && 最初の名 >= 0; i++) {
        const raw = cashNormalize(lines[i]).trim();
        (raw.match(/(\d+)\s*点/g) || []).forEach((t) => {
          並び.push({ 種: '点', v: Number(t.replace(/[^\d]/g, '')) });
        });
        if (/[円¥m]/.test(raw)) {
          const v = seisanMoneyOf(lines[i]);
          if (v !== null) 並び.push({ 種: '金', v });
        }
      }
      let n = 0;
      let 待ちの件数 = null;
      let だめ = false;
      for (let t = 0; t < 並び.length && n < 名の順.length && !だめ; t++) {
        const 札 = 並び[t];
        if (札.種 === '点') {
          if (待ちの件数 !== null) {
            // 前の名前に金額が来ないまま、次の件数が来ました
            if (待ちの件数 !== 0) { だめ = true; break; }
            積[名の順[n]] = 0; n += 1;
          }
          待ちの件数 = 札.v;
          continue;
        }
        /* ★「0点」と言っているのに金額が出てきたときは読みません。
             よその欄から落ちてきた数だからです（8月11日の紙の 20円）。 */
        if (待ちの件数 === 0) { だめ = true; break; }
        積[名の順[n]] = 札.v;
        待ちの件数 = null;
        n += 1;
      }
      // 最後が「件数だけ」で終わったとき（0点なら0円）
      if (!だめ && 待ちの件数 !== null && n < 名の順.length) {
        if (待ちの件数 === 0) { 積[名の順[n]] = 0; n += 1; }
      }
      if (!だめ && n === 名の順.length) よし = true;
    }
    // ★積み上がった形と分かったら、**ふつうの形で読んだ分は捨てます。**
    //   ふつうの形の読み方は、この並びだと必ず取りちがえます
    if (よし) return 積;
    return {};
  }
  return out;
}

/**
 * 明細（クレジット・その他支払）を読みます
 *
 * ★実物のOCRはこうでした。**見出しが名前と金額のあいだに入りこみます。**
 *
 *     [ク  下明細]          ← 見出しが大破
 *     Uberク沙下            ← 名前
 *     死下,10·QUICPay       ← 名前
 *     [老の他支払明細]      ← ここに割りこむ
 *     1点 / 3.260m / 12,480円 / 電子▽一 / 1点 / 13,920円
 *
 *   節で切ると、名前と金額が別の節に分かれてしまいます。
 *   そこで**節を見ず、支払内訳の下を丸ごと見て**、出てきた順に結びます。
 *
 * ★順番で結ぶのは危ういので、**必ず紙の合計で検算します**。
 *   合わなければ使いません。
 */
/**
 * 明細の終わり（ドロアの欄の手前。なければ紙の終わり）
 *
 * ★★2026-11-30 の紙から、明細の下に「[ドロア]」の欄（釣銭準備金・現金売上・入金・出金・現金有高・
 *   金種ごとの枚数・理論有高・過不足金）が出るようになりました（ko-dai さん「今日全然読み取れない」）。
 *   明細は紙の一番下まで読んでいたので、ドロアの金額（釣銭準備金など）まで明細の金額に数え、
 *   名前と金額の数が合わずに**明細が丸ごと読めません**でした（クレジット・iD・QUICPay が空 → 日報に書けない）。
 * ★見出しの「[ドロア]」では切りません。OCR が見出しを明細の名前と金額のあいだに挟むことがあるためです：
 *       クレジット・iD・QUICPay / [ドロア] / 1点 ◯,◯◯◯円 / 釣銭準備金 / ◯◯,◯◯◯円 …
 *   切る目印は2つです：
 *     ・ドロアの中身の名前（釣銭準備金・現金売上 …）の行
 *     ・ドロアの見出しのあとに来た、**「◯点」の付かない金額**の行（明細の金額は「◯点 ◯◯円」、ドロアの金額は点が付かない）
 *   2つ目があるので、ドロアの名前を読みちがえても（釣銭準備金 → 釣銭準備全）、その下の金額で切れます（試験の k1130d_t1）。
 * ★切りそこねても、まちがった数は入りません（名前と金額の数が合わず、明細を読まないだけ）。
 */
const SEISAN_ドロアの名 = ['釣銭準備金', '現金売上', '入金', '出金', '万券', '現金有高', '理論有高', '過不足'];
function seisan明細の終わり(lines, から) {
  let ドロアの後 = false;
  for (let i = から; i < lines.length; i++) {
    const p = cashPlain(lines[i]);
    if (SEISAN_ドロアの名.some((w) => p.includes(w))) return i;
    if (seisanMarkOf(lines[i]) === 'drawer') { ドロアの後 = true; continue; }
    if (ドロアの後 && seisanMoneyOf(lines[i]) !== null && !/点/.test(p)) return i;
  }
  return lines.length;
}

function seisanDetailRows(lines, から, まで = lines.length) {
  const 名前 = [];
  const 金額 = [];
  const 当たる = (line) => {
    const p = cashPlain(line);
    for (const f of SEISAN_CREDIT.concat(SEISAN_OTHER)) {
      if (f.skip && f.skip.some((ng) => p.includes(cashPlain(ng)))) continue;
      if (f.hit.some((h) => p.includes(cashPlain(h)))) return f;
    }
    return null;
  };
  let 最後の金 = -1;
  const 名の場所 = [];
  for (let i = から; i < まで; i++) {
    const f = 当たる(lines[i]);
    const 金 = seisanMoneyOf(lines[i]);
    if (f) {
      名前.push(f.key); 名の場所.push(i);
      if (金 !== null) { 金額.push(金); 最後の金 = i; }
      continue;
    }
    if (金 === null) continue;
    /* ★件数の「点」が落ちて、裸の数になることがあります。

           Uberク / y下 / 47 / 8,250円     ← 「4点」が「47」に化けた
                          ↑これを金額に数えると、名前3つに金額4つで
                            対応づけを見送り、**明細が丸ごと読めません**
                            （2026年8月7日の紙の、2通り目の読み取り）

       ★単位のない裸の数のすぐ下に、**単位つきの金額**が来ているときは、
         その裸の数は件数です。金額が2つ続けて並ぶことはありません
         （あいだに必ず名前が入ります）。
       ★下が名前の行なら飛ばしません。円の落ちた紙では、裸の数が
         そのまま金額です（Uber クレジット / 5点 / 17,320 / 次の名前…）。 */
    if (!seisanMarked(lines[i])) {
      const 次 = lines[i + 1];
      if (次 !== undefined && !当たる(次) && seisanMarked(次) && seisanMoneyOf(次) !== null) continue;
    }
    金額.push(金); 最後の金 = i;
  }
  /* ★最後の金額より**下**にある名前は、ちぎれた残骸です。
       2026年8月29日の紙は、一番下に `Uber` の1行だけが残っていました。
       これを名前に数えると、名前4つに金額3つで**明細が丸ごと読めません**。
     ★金額を持たない名前が下に付いているだけなので、落とします。 */
  while (名前.length > 金額.length && 名の場所.length
         && 名の場所[名の場所.length - 1] > 最後の金) {
    名前.pop(); 名の場所.pop();
  }
  const out = {};
  if (名前.length && 名前.length === 金額.length) {
    名前.forEach((k, n) => { out[k] = 金額[n]; });
  }
  return out;
}

const SEISAN_URIAGE = [
  { key: 'gross', hit: ['総売上'], skip: [] },
  { key: 'net', hit: ['純売上'], skip: [] },
];
const SEISAN_PAY = [
  { key: 'cash', hit: ['現金'], skip: ['現金以外', '預かり', '釣'] },
  { key: 'creditAll', hit: ['クレジット', 'クレシ'], skip: ['明細'] },
  { key: 'other', hit: ['その他支払', 'その他'], skip: ['明細'] },
  { key: 'kake', hit: ['売掛金', '売掛', '掛売'], skip: [] },
];
const SEISAN_CREDIT = [
  { key: 'uberCard', hit: ['Uber', 'ウーバー', 'uber'], skip: [] },
  { key: 'demaeCard', hit: ['出前館', '出前舘'], skip: [] },
  { key: 'rocket', hit: ['ロケット', 'ロケ', 'Rocket'], skip: [] },
  // ★iD・QUICPay は最後に見ます。「クレジット」の字を含むので、
  //   先に見ると Uber や出前館の行にも当たってしまいます
  { key: 'cardId', hit: ['QUICPay', 'QUIC', 'iD', 'ID'], skip: ['Uber', 'ウーバー', '出前'] },
];
/**
 * その他支払明細に出るもの
 *
 * ★1種類ではありません。実際に「ホットペッパー」だけの日がありました
 *   （2026年8月3日）。食べログ・ぐるなびも出ます。
 * ★電子マネーは**最後**に見ます。「電子」という短い手がかりを持つので、
 *   先に見ると他の行にも当たるおそれがあります。
 */
const SEISAN_OTHER = [
  { key: 'recruit', hit: ['ホットペッパー', 'ホットペッパ', 'ホットペ', 'ペッパー'], skip: [] },
  { key: 'gurunavi', hit: ['ぐるなび', 'グルナビ', 'ぐるな'], skip: [] },
  { key: 'tabelog', hit: ['食べログ', '食ベログ', '食べロ', 'タベログ'], skip: [] },
  // ★商品券は紙では「商品券A」「商品券B」「商品券C」と出ます（日報では
  //   西町商品券・プレミアム商品券・プレミアム商品券デジタル）。
  //   **A・B・Cの一文字までそろって初めて当たり**にします。
  //   「商品券」だけで当てると、AをBの行に入れてしまうおそれがあります。
  //   読めなければ、明細は丸ごと空のままです（まちがった数は入れません）。
  { key: 'ticketA', hit: ['商品券A', '商品券Ａ'], skip: [] },
  { key: 'ticketB', hit: ['商品券B', '商品券Ｂ'], skip: [] },
  { key: 'ticketC', hit: ['商品券C', '商品券Ｃ'], skip: [] },
  { key: 'emoney', hit: ['電子マネー', '電子マネ', '電子又', '電子'], skip: [] },
];

/**
 * 精算レポート（こじゃれ）を読みます
 *
 *   返すもの … parseJournal と同じ形（v / checks / sure / ok / missing / why）
 *
 * ★紙自身の計算で検算し、**通った式に守られている数だけ**を使います。
 *     支払の合計（現金＋クレジット＋その他支払＋売掛金）＝ 総売上
 *     クレジット明細の合計 ＝ クレジット
 *     その他支払明細の合計 ＝ その他支払
 *     総売上 − 内税 ＝ 純売上
 *     客単価 × 客数 ≒ 総売上
 */
function parseSeisan(text) {
  const lines = String(text || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const v = {};

  // 支払内訳がどこから始まるか。ここから下が「支払の話」です
  let 支払から = -1;
  for (let i = 0; i < lines.length && 支払から < 0; i++) {
    if (cashPlain(lines[i]).includes('支払内訳')) 支払から = i;
  }
  if (支払から < 0) {
    return { v, checks: [], fixed: [], sure: {}, cut: false, ok: false,
      missing: ['支払内訳'], why: '支払内訳の欄が見つかりません' };
  }

  // ① 支払内訳の4つ
  Object.assign(v, seisanPayRows(lines, 支払から));

  // ② 明細。★節を見ず、支払内訳の下を丸ごと見て、順に結びます
  /* ★「明細」の見出しから探します。
       はじめ「売掛金の次の行から」としていましたが、
       **売掛金の名前が支払内訳の上の方にまとまって出る紙**があり、
       支払内訳の金額（41,205 など）を明細の金額として拾っていました（2026-09-10）。
       見出しは「[ク以下明細]」のように大破しますが、**「明細」の2文字は残ります。**
       それもなければ、支払内訳の最後の金額より下を見ます。 */
  let 明細から = -1;
  /* ★★見出しから「明細」の2文字ごと落ちた紙があります（2026年8月8日・こじゃれ）。

         [クレジット]          ← 本当は [クレジット明細]
         Uberクレジット
         1点 / ◯,◯◯◯円
         クレジット・iD・QUICPay
         9点 / ◯◯◯,◯◯◯円
         [その他支払明細]      ← 「明細」はここで初めて出てきます

       「明細」の字だけで探すと**その他支払明細まで飛び越し**、
       クレジット明細の行を丸ごと読み落とします。実際、日報のクレジットと
       ウーバークレジットが空欄になりました。
     ★そこで、**かぎかっこで始まる見出しの行**も見ます。
       支払内訳の中の行はかぎかっこが付かない（ただの「クレジット」）ので、
       取りちがえません。 */
  for (let i = 支払から + 1; i < lines.length; i++) {
    if (seisan明細の見出し(lines[i])) { 明細から = i + 1; break; }
  }
  if (明細から < 0) {
    // 見出しがないときは、支払内訳の金額を読み終えたところから
    明細から = 支払から;
    for (let i = 支払から; i < lines.length; i++) {
      if (seisanMoneyOf(lines[i]) !== null) 明細から = i + 1;
    }
  }
  // ★明細はドロアの欄の手前までです（2026-11-30。seisan明細の終わり）
  Object.assign(v, seisanDetailRows(lines, 明細から, seisan明細の終わり(lines, 明細から)));

  /* ③ 総売上・純売上
     ★OCRで「総売上」の総が落ち、「純売上」が「純亮上」になっていました。
       字が当てにならないので、**売上の欄に出る最初の2つの金額**を使います
       （紙は必ずこの順に出ます）。取りちがえても、下の検算で捕まります。 */
  /* ★オーダの見出しが、金額より**先**に出る紙があります（2026年8月6日）。

         [売上]
         粉亮上 純売上
         才一夕            ← 見出しが3つ積み上がっている
         208,310円         ← ここから金額
         190.540円
         388点 208,310円

       見出しで打ち切っていたので、**1つも読めませんでした。**
       まだ1つも金額を読んでいないうちのオーダは、**ただの見出し**です。
       ★内税・組数・単価などは、はっきり「そのあとの欄」なので、
         金額を読む前でも打ち切ります。オーダだけを分けます。 */
  /* ★総売上と純売上が**同じ行**に並ぶ紙があります（2026年8月12日）。

         売上 純売上
         286,140円 260,720円      ← 1行に2つ

     seisanMoneyOf は**その行の最後の1つ**しか返さないので、
     純売上だけを拾って「総売上＝純売上」にしていました。
     ここでは、その行にある金額を**全部、出てきた順に**数えます。 */
  const その行の金 = (line) => {
    const t = cashNormalize(line).replace(/[（）]/g, '').trim();
    const 出 = [];
    const re = /(\d[\d,.\s]*)\s*([点組人円¥m]?)/g;
    let m;
    while ((m = re.exec(t)) !== null) {
      if (m[2] !== '円' && m[2] !== '¥' && m[2] !== 'm') continue;
      const n = cashNumOf(m[1]);
      if (n !== null) 出.push(n);
    }
    if (出.length) return 出;
    // 円が落ちた紙のために、1行まるごと数のときだけ拾います
    const 一つ = seisanMoneyOf(line);
    return 一つ === null ? [] : [一つ];
  };
  const 売上まで = [];
  for (let i = 0; i < 支払から; i++) {
    const p = cashPlain(lines[i]);
    if (/内税|組数|客数|単価|明細/.test(p)) break;
    /* ★見出しが3つ以上積み上がる紙があります（2026年8月28日・こじゃれ）。

           総売上
           ◯,◯◯◯,◯◯◯円      ← 総売上はここ
           純売上
           オーダ              ← 見出しが3つ続く
           値割引
           ◯,◯◯◯,◯◯◯円      ← **純売上はここ**

       「オーダ」で打ち切っていたので、**純売上を1つも読めませんでした。**
       金額が2つそろうまでの「オーダ」「値割引」は、**ただの見出し**です。
     ★その行に金額が付いていれば、**本物のオーダ・値割引の行**なので打ち切ります。
       （`オーダ ◯,◯◯◯点 ◯,◯◯◯,◯◯◯円` の売上を純売上にしないため） */
    if (/オーダ|才一夕|値引|割引/.test(p)) {
      if (売上まで.length >= 2 || その行の金(lines[i]).length) break;
      continue;
    }
    その行の金(lines[i]).forEach((m) => 売上まで.push(m));
  }
  if (売上まで.length >= 2) { v.gross = 売上まで[0]; v.net = 売上まで[1]; }
  else if (売上まで.length === 1) { v.gross = 売上まで[0]; }

  /* ④ 客数。「組数・客数  5組  21人」の**人**の方 */
  for (let i = 0; i < 支払から; i++) {
    const p4 = cashPlain(lines[i]);
    /* ★見出しの「客数」の字が崩れることがあります（`組数・数`。2026年8月29日の紙）。
         組数の方は残っていることが多いので、どちらかがあれば見ます。
         取りちがえても「総売上 ÷ 客数 ＝ 客単価」で止まります。 */
    if (!/客数|組数/.test(p4)) continue;
    for (let j = i; j < Math.min(i + 4, 支払から); j++) {
      const 人 = journalUnitOf(lines[j], '人');
      if (人 !== null) { v.guests = 人; break; }
    }
    /* ★「人」が字に化けることがあります（`137A`。2026年8月11日の紙）。
         そのときは、見出しの数と数の数で結びます。

             組数客数        ← 見出しはこの1行だけ
             27             ← 組数
             137A           ← 客数（人がAに化けた）
             組単価          ← ここで止めます

       ★**客数は最後**です（見出しが「組数・客数」の順なので）。
       ★数が合わなければ読みません。合わなくても、下の
         「総売上 ÷ 客数 ＝ 客単価」で止まるので、まちがった客数は入りません。 */
    if (v.guests === undefined || v.guests === null) {
      const 見出し数 = (/組数/.test(p4) ? 1 : 0) + 1;      // 客数は必ずあります
      const 数 = [];
      for (let j = i + 1; j < 支払から; j++) {
        if (/単価|内税|明細|支払|割引|値引|客数|組数/.test(cashPlain(lines[j]))) break;
        const m = seisanMoneyOf(lines[j]);
        if (m !== null) 数.push(m);
      }
      if (数.length === 見出し数) v.guests = 数[数.length - 1];
      /* ★組数が見出しの行に入りこむことがあります（`組数客数 30組`）。
           そのときは下に残る数が1つだけです。組数は「◯組」なので数に入りません。

               組数客数 30組      ← 組数はここ
               131A              ← 客数（人がAに化けた）

         （2026年8月29日の紙。3通りの読み取りのうち2通りがこの形でした） */
      else if (数.length === 1) v.guests = 数[0];
    }
    break;
  }
  /* ★見出しの「客数」の字ごと崩れることがあります（`組数・数`。8月11日の紙の
       2通り目）。そのときは、支払内訳より上に**ただ1つだけある「◯人」**を使います。
     ★2つ以上あったら読みません（どれが客数か決められないため）。
     ★まちがえても「総売上 ÷ 客数 ＝ 客単価」で止まります。 */
  if (v.guests === undefined || v.guests === null) {
    const 人たち = [];
    for (let i = 0; i < 支払から; i++) {
      const 人 = journalUnitOf(lines[i], '人');
      if (人 !== null) 人たち.push(人);
    }
    if (人たち.length === 1) v.guests = 人たち[0];
  }

  /* ⑤ 客単価（組単価・点単価とまちがえないように） */
  for (let i = 0; i < 支払から; i++) {
    const p5 = cashPlain(lines[i]);
    if (!p5.includes('客単価')) continue;
    // (a) ふつうの形：同じ行か、すぐ下に金額があります
    let 取れた = false;
    for (let j = i; j < Math.min(i + 3, 支払から); j++) {
      // ★他の「◯単価」に当たったら、そこで止めます。
      //   見出しが縦に並ぶ紙で、組単価の金額を客単価として拾っていました
      if (j > i && /単価/.test(cashPlain(lines[j]))) break;
      const m = seisanMoneyOf(lines[j]);
      if (m !== null) { v.per = m; 取れた = true; break; }
    }

    /* (c) 見出しが**縦に並ぶ**形（2026年8月30日の紙）

             組単価
             客単価
             点単価
             ◯◯,◯◯◯円      ← 組単価
             ◯,◯◯◯円       ← 客単価
             325円         ← 点単価

       ★見出しが続くあいだ数えて、そのあとの金額と**並び順で結びます。**
       ★数が合わなければ読みません。 */
    if (!取れた) {
      let 頭 = i;
      while (頭 - 1 >= 0 && /単価/.test(cashPlain(lines[頭 - 1]))
             && seisanMoneyOf(lines[頭 - 1]) === null) 頭 -= 1;
      const 並び = [];
      let j = 頭;
      while (j < 支払から && /単価/.test(cashPlain(lines[j]))
             && seisanMoneyOf(lines[j]) === null) { 並び.push(j); j += 1; }
      if (並び.length >= 2 && 並び.indexOf(i) >= 0) {
        const 金 = [];
        for (let k = j; k < 支払から; k++) {
          if (/単価|内税|明細|支払|割引|値引|客数|組数/.test(cashPlain(lines[k]))) break;
          const m = seisanMoneyOf(lines[k]);
          if (m !== null) 金.push(m);
        }
        if (金.length === 並び.length) { v.per = 金[並び.indexOf(i)]; 取れた = true; }
      }
    }
    /* (b) 見出しだけが1行に並ぶ形。2026年8月4日の紙で出ました。

             組数・客数 組単価 客単価         ← 見出しが横並び
             11組 / 62人 / 26,584円 / 4,378円

             組数客数 組単価 客単価 点単価     ← 同じ紙の、別の読み取り
             11 6 / 62人 / 26,584 / 4,378 / 540円

       ★**客数（◯人）の行のあと**から数えます。見出しの行のすぐ下から
         数えると、「14組」「14 8」まで数に入ってしまい、数が合いません。
       ★残りの数を、見出しの「◯単価」の並び順で結びます。
       ★数が合わなければ読みません（順番で結ぶのは危ういため）。
         読めなくても、客単価は日報に入れないので困りません。
         ただし「総売上 ÷ 客数 ＝ 客単価」の検算が減るので、
         **客数が確かだと言えなくなります。** */
    if (!取れた) {
      const 見出し = [];
      ['組単価', '客単価', '点単価'].forEach((h) => {
        const at = p5.indexOf(h);
        if (at >= 0) 見出し.push({ h: h, at: at });
      });
      見出し.sort((a, b) => a.at - b.at);
      // 客数（◯人）の行を探します。見つからなければ見出しの行から
      let から5 = i;
      for (let j = i; j < Math.min(i + 6, 支払から); j++) {
        if (journalUnitOf(lines[j], '人') !== null) { から5 = j; break; }
      }
      const 金 = [];
      for (let j = から5 + 1; j < 支払から; j++) {
        if (/単価|内税|明細|支払|割引|値引/.test(cashPlain(lines[j]))) break;
        const m = seisanMoneyOf(lines[j]);
        if (m !== null) 金.push(m);
      }
      const n5 = 見出し.map((x) => x.h).indexOf('客単価');
      if (見出し.length === 金.length && n5 >= 0) v.per = 金[n5];
    }
    break;
  }

  /* ⑤' 客数の見出しごと崩れた紙

       数・数 組単価 客単価        ← 「組数・客数」が「数・数」に崩れています
       11 / 62A / 26,584円 / 4,378円 / 単価
            ↑「85人」の人が A に化けています

     2026年8月4日の紙の、3通り目の読み取りです。
     ★見出しで探せず（客数の字がない）、人でも探せません（Aに化けた）。
     ★そこで**列の数**で数えます。「◯単価」の見出しがN個あるなら、
       それより前にある数が 組数・客数 です。**客数はその最後**です。

         値 = [11, 62, 26,584, 4,378]   見出し = [組単価, 客単価]
         余り = 4 − 2 = 2  → 組数=14、客数=85
         客単価 = 値[2 + 1] = 4,378

     ★**客数がどうしても読めなかったときだけ**通ります。ふつうに読めた紙の
       読み方は変わりません。
     ★余りは2つ（組数・客数）までです。それ以上は読みません。
     ★まちがえても「総売上 ÷ 客数 ＝ 客単価」で止まります。
       実際、組数を客数と取りちがえたら、この検算が合いません。 */
  if (v.guests === undefined || v.guests === null) {
    for (let i = 0; i < 支払から; i++) {
      const p6 = cashPlain(lines[i]);
      if (!p6.includes('客単価')) continue;
      const ラベル = [];
      ['組単価', '客単価', '点単価'].forEach((h) => {
        const at = p6.indexOf(h);
        if (at >= 0) ラベル.push({ h: h, at: at });
      });
      ラベル.sort((a, b) => a.at - b.at);
      const 値 = [];
      for (let j = i + 1; j < 支払から; j++) {
        if (/単価|内税|明細|支払|割引|値引/.test(cashPlain(lines[j]))) break;
        const m = seisanMoneyOf(lines[j]);
        if (m !== null) 値.push(m);
      }
      const 余り = 値.length - ラベル.length;
      const n6 = ラベル.map((x) => x.h).indexOf('客単価');
      if (余り >= 1 && 余り <= 2 && n6 >= 0) {
        v.guests = 値[余り - 1];       // 組数・客数のうち、あとの方が客数
        v.per = 値[余り + n6];
      }
      break;
    }
  }

  /* ⑥ 内税（純売上の検算に使います）
     ★紙は「対象額 → 件数 → 税額」の順に出ます。
       対象額を飛ばすため、**件数の行を通り過ぎてから**拾います。 */
  /* ★税額は、その欄に出てくる**最後の金額**です。
       (内税8%対象 / 3,260円) ( / 1点 / 241円)   → 3,260 は対象額、241 が税額
     はじめ「件数の行を通り過ぎてから拾う」としていましたが、
     **値割引の行（0点／吧）が内税の欄に割りこんだ紙**があり、
     対象額の 3,260 を税額として拾ってしまいました（2026-09-10）。
     どちらの紙でも「最後の金額が税額」は変わらないので、そちらで取ります。
     ★対象額しかないときは読みません（対象額を税額と取りちがえないため）。 */
  const 税を読む = (しるし) => {
    const 税 = [];
    for (let i = 0; i < 支払から; i++) {
      if (!cashPlain(lines[i]).includes(しるし)) continue;
      /* ★対象額が**見出しの行に載る**紙があります（2026年8月7日・こじゃれ）。

             (内税10%対象 ◯◯◯,◯◯◯円)   ← 対象額が見出しと同じ行
             )
             32点
             ◯◯,◯◯◯円)                 ← 税額

         下の行だけを数えると金額が1つしかなく、「対象額しか出ていない紙」と
         見なして読み飛ばしていました。内税が8%分だけになり、
         「総売上 − 内税 − 外税 ＝ 純売上」が合わずに止まりました。
       ★★場所から組み直した文字は、**いつもこの形になります**（1行にまとめるため）。
         そのため組み直した文字では、内税が**一度も読めていませんでした**。
         こじゃれ9日分を見たところ、9日とも内税が空でした（2026-09-16）。
       ★見出しの行の金額を数に入れるだけです。「最後の金額が税額」は変えません。
         対象額しかない紙では、やはり1つのままなので読みません。 */
      const この欄 = その行の金(lines[i]).slice();
      for (let j = i + 1; j < Math.min(i + 8, 支払から); j++) {
        const p = cashPlain(lines[j]);
        if (/内税|外税|組数|客数|単価|明細|支払/.test(p)) break;
        const m = seisanMoneyOf(lines[j]);
        if (m !== null) この欄.push(m);
      }
      // 対象額と税額の2つ以上あるときだけ。最後が税額です
      if (この欄.length >= 2) 税.push(この欄[この欄.length - 1]);
    }
    return 税.length ? 税.reduce((a, b) => a + b, 0) : null;
  };
  const 内 = 税を読む('内税');
  if (内 !== null) v.tax = 内;
  /* ★外税（上に乗せる税）が出る紙があります（2026年8月7日）。

         外税(10%対象 / 3,150円) / 2点 / 380円

     ★内税とちがって、**オーダの合計には入っていません。**
         総売上 715,790 ＝ オーダ 715,410 ＋ 外税 380
       そのため、次の2つが**外税の分だけずれます**。
         純売上   総売上 − 内税 − **外税** ＝ 純売上
         客単価   (総売上 − **外税**) ÷ 客数 ＝ 客単価
       外税を見ていなかったので、この紙は2つとも合わずに止まっていました。 */
  const 外 = 税を読む('外税');
  if (外 !== null) v.taxOut = 外;

  const has = (k) => v[k] !== null && v[k] !== undefined;

  /* ---- 足りないものを、計算で埋めます（当てずっぽうではありません）----
     ★何を元に埋めたかを覚えておきます。あとで「その元が確かか」を見るためです。 */
  const fixed = [];
  const 埋めた元 = {};
  /* ★クレジットが読めないときは、明細の合計で埋めます。
       ★ロケットナウを足し忘れていました（2026-09-11に気づきました）。
         忘れると、ロケットナウのある日に**その分だけ足りない**クレジットを作り、
         「現金＋クレジット＋その他支払＋売掛金 ＝ 総売上」が合わなくなります。
         止まるので害はありませんが、読める紙が読めなくなります。
       ★元にした項目は全部覚えます。あとで「その元が確かか」を見るためです。 */
  if (!has('creditAll') && has('uberCard') && has('cardId')) {
    const もと = ['uberCard', 'cardId', 'demaeCard', 'rocket'].filter(has);
    v.creditAll = もと.reduce((a, k) => a + v[k], 0); fixed.push('クレジット');
    埋めた元.creditAll = もと;
  }
  /* ★「電子マネー ← その他支払」という埋め方は**やめました**。
       その他支払明細は1種類ではありません。ホットペッパーだけの日に、
       その370円を電子マネーに入れてしまうところでした（2026-09-10）。
       クレジット明細と同じく、**残りがちょうど 0 のときだけ 0円**にします。 */
  if (!has('net') && has('gross') && has('tax')) {
    v.net = v.gross - v.tax - (v.taxOut || 0); fixed.push('純売上');
    埋めた元.net = has('taxOut') ? ['gross', 'tax', 'taxOut'] : ['gross', 'tax'];
  }
  if (!has('kake') && has('gross') && has('cash') && has('creditAll') && has('other')) {
    const d = v.gross - v.cash - v.creditAll - v.other;
    if (d >= 0) {
      v.kake = d; fixed.push('売掛金');
      埋めた元.kake = ['gross', 'cash', 'creditAll', 'other'];
    }
  }
  /* クレジット明細に出なかったものは、0円の日です。
     ★こじゃれの紙は **0円の行を出しません**（Uberクレジット・出前館クレジット・
       電子マネーとも。ko-dai さんに教わりました・2026-09-10）。
       Uberがない日に「読めなかった」で止まっていました。

     ★入れてよいのは「**残りがちょうど 0 のとき**」だけです。
       残りをそのまま入れると、**他の金額の読みまちがいを吸い込んで**
       合計が合ってしまいます（試験で Uber を 3,260→3,234 に崩したら、
       差の26円が出前館クレジットになり、検算が通ってしまいました）。
       残りが 0 ということ自体が、読めた金額が正しい証しになります。 */
  const 埋める = (合計キー, キーたち) => {
    if (!has(合計キー)) return;
    const 読めた = キーたち.filter(has);
    const 読めない = キーたち.filter((k) => !has(k));
    if (!読めない.length) return;
    const 残り = v[合計キー] - 読めた.reduce((a, k) => a + v[k], 0);
    // 読めたものが1つもなくても、合計が0なら全部0円です
    if (残り === 0) 読めない.forEach((k) => { v[k] = 0; });
  };
  埋める('creditAll', ['uberCard', 'cardId', 'demaeCard', 'rocket']);
  埋める('other', ['recruit', 'gurunavi', 'tabelog',
    'ticketA', 'ticketB', 'ticketC', 'emoney']);

  /* ---- 検算 ---- */
  const checks = [];
  const add = (name, left, right, covers) => {
    checks.push({ name, left, right, ok: left === right, covers });
  };
  /* ★その式で埋めた数があるときは、**その式を検算に入れません**。
     埋めた答えを同じ式で確かめても、必ず合うだけで何も分かりません
     （堂々めぐり）。試験で「純売上が読めない紙」が通ってしまいました。 */
  if (has('gross') && has('cash') && has('creditAll') && has('other') && has('kake')
      && !埋めた元.kake) {
    add('現金＋クレジット＋その他支払＋売掛金 ＝ 総売上',
      v.cash + v.creditAll + v.other + v.kake, v.gross,
      ['gross', 'cash', 'creditAll', 'other', 'kake']);
  }
  const クレキー = ['uberCard', 'cardId', 'demaeCard', 'rocket'];
  if (has('creditAll') && クレキー.some(has) && !埋めた元.creditAll) {
    add('クレジット明細の合計 ＝ クレジット',
      クレキー.reduce((a, k) => a + (v[k] || 0), 0), v.creditAll,
      ['creditAll'].concat(クレキー));
  }
  const その他キー = ['recruit', 'gurunavi', 'tabelog',
    'ticketA', 'ticketB', 'ticketC', 'emoney'];
  if (has('other') && その他キー.some(has)) {
    add('その他支払明細の合計 ＝ その他支払',
      その他キー.reduce((a, k) => a + (v[k] || 0), 0), v.other,
      ['other'].concat(その他キー));
  }
  if (has('gross') && has('tax') && has('net') && !埋めた元.net) {
    // ★外税は、出ている紙だけ引きます（出ない日がふつうです）
    add(has('taxOut') ? '総売上 − 内税 − 外税 ＝ 純売上' : '総売上 − 内税 ＝ 純売上',
      v.gross - v.tax - (v.taxOut || 0), v.net,
      has('taxOut') ? ['gross', 'tax', 'net', 'taxOut'] : ['gross', 'tax', 'net']);
  }
  if (has('per') && v.per > 0 && has('guests') && has('gross') && v.guests) {
    // ★客単価は**外税を乗せる前**の金額でついています（オーダの合計）
    const もと = v.gross - (v.taxOut || 0);
    const calc = Math.round(もと / v.guests);
    checks.push({
      name: has('taxOut') ? '(総売上 − 外税) ÷ 客数 ＝ 客単価' : '総売上 ÷ 客数 ＝ 客単価',
      left: calc, right: v.per,
      // ★1円未満の丸めがあるので、少しの差は通します
      ok: Math.abs(calc - v.per) <= 2,
      covers: has('taxOut') ? ['guests', 'per', 'gross', 'taxOut'] : ['guests', 'per', 'gross'],
    });
  }

  const sure = {};
  Object.keys(v).forEach((k) => {
    if (!has(k)) return;
    const mine = checks.filter((c) => c.covers.indexOf(k) >= 0);
    sure[k] = mine.length > 0 && mine.every((c) => c.ok);
  });

  /* ★計算で埋めた数は、**その式で検算してはいけません**（堂々めぐりになります）。
     「総売上 − 内税 ＝ 純売上」で純売上を埋めたのに、同じ式で検算していたため、
     純売上が読めない紙でも通ってしまいました（試験で見つけました）。
     埋めた数は、**元にした数がどれも確かなときだけ**使ってよいことにします。 */
  Object.keys(埋めた元).forEach((k) => {
    if (!has(k)) return;
    sure[k] = 埋めた元[k].every((もと) => sure[もと] === true);
  });

  const 判 = journalまとめ('seisan', v, sure, checks);
  const bad = checks.filter((c) => !c.ok);
  return {
    v, checks, fixed, sure, cut: false,
    ok: 判.ok,
    missing: 判.missing,
    why: bad.length ? bad.map((c) => c.name).join('、') + ' が合いません' : '',
  };
}

/** 画面に出す名前 */
const SEISAN_NAMES = {
  recruit: 'ホットペッパー', gurunavi: 'ぐるなび', tabelog: '食べログ',
  ticketA: '商品券A', ticketB: '商品券B', ticketC: '商品券C',
  rocket: 'ロケットナウ',
  cash: '現金', creditAll: 'クレジット', cardId: 'クレジット・iD・QUICPay',
  uberCard: 'Uberクレジット', demaeCard: '出前館クレジット',
  other: 'その他支払', emoney: '電子マネー', kake: '売掛金',
  gross: '総売上', net: '純売上', guests: '客数', per: '客単価', tax: '内税',
  taxOut: '外税',
};

/* ------------------------------------------------------------
 *  テスト用の日報を、どの店舗で使うか（この端末の中だけ）
 *
 *  ★URL そのものは NippouTest（js/storage.js）が持っています。
 *    ここは「その URL を、どの店舗のときに使うか」だけを持ちます。
 *    土台のファイルは本部のものなので、触らずに足せる形にしました。
 *
 *  ★★1店舗も選んでいないときは、**どこにも書きません。**
 *
 *    はじめは「1つも選んでいなければ全店舗」にしていました（URLを入れたら
 *    全部テストへ、という前からの動きに合わせたためです）。
 *    **これが落とし穴でした。**2026年9月11日、バグるでジャーナルを日報に書いたのに
 *    本物の日報に入っていませんでした。**こじゃれ用に入れたURLが効いていて、
 *    バグるの数字がテスト用の日報に入っていました。**
 *    アプリは「書けました」と出します（本当に書けているので）。
 *
 *    ★どちらに倒しても危ない、というのがこの設定の性質です。
 *        全店舗テストに倒す → 本物の日報に入らない（今回のかたち）
 *        全店舗本番に倒す   → 試した数が本物の日報に入る
 *      **だから倒しません。**選ぶまで書かせず、画面で選んでもらいます。
 * ---------------------------------------------------------- */
const NippouTestStores = {
  _key: 't3works.nippouTestStores',
  all() {
    try { return JSON.parse(localStorage.getItem(this._key) || '[]') || []; }
    catch (e) { return []; }
  },
  save(list) {
    try {
      const clean = (list || []).filter(Boolean);
      if (clean.length) localStorage.setItem(this._key, JSON.stringify(clean));
      else localStorage.removeItem(this._key);
    } catch (e) { /* 入らなくても困りません */ }
  },
  /** その店舗は、テスト用の日報に書くか（選んでいなければ false） */
  has(storeId) {
    return this.all().indexOf(storeId) >= 0;
  },
};

/**
 * テスト用の設定が「中途半端」か
 *
 * ★URLだけ入れて、店舗を1つも選んでいない状態です。
 *   このまま書かせると、**どちらに倒しても事故になります**（上の説明）。
 *   書く手前で止めて、画面で選んでもらいます。
 */
function nippouTestHanpa() {
  return !!NippouTest.get() && !NippouTestStores.all().length;
}

/**
 * いま見ている店舗の「テスト用の書き先」
 *
 * ★URLが空なら、もちろん本番です。
 * ★URLが入っていても、店舗が選ばれていなければ本番です。
 */
function nippouTestFor(storeId) {
  const url = NippouTest.get();
  if (!url) return '';
  return NippouTestStores.has(storeId) ? url : '';
}

/** 日報に5つを自動で入れられる店舗（ジャーナルの様式が同じもの）
 *  ★こじゃれは精算レポートという別の様式で、まだ読めません。
 *    読み取り全文をもらえれば足せます。おいでんテラスも未確認です。 */
/* ★おいでんテラスも日報に書きます（2026-09-13 に足しました）。
     紙の様式は3つ目（`oiden`）ですが、**日報への入れ方はバグる・popo と同じ**です。
     Uber・出前館・ロケットナウは、いまは使っていませんが、
     使うようになったらそのまま引き算されます（`NIPPOU_MINUS`）。 */
const JOURNAL_STORES = ['sumimaro', 'chacoru', 'baguru', 'popo', 'kojare', 'oiden'];

/**
 * ポイント（ホットペッパーグルメ）を日報に書く店舗
 *
 * ★おいでんテラスだけです（ko-dai さん・2026-09-13）。
 *   炭まろ・ちゃこる・バグる・popo は、紙にポイントの行が出ても**日報に書きません。**
 *   画面の表にも出しません。
 *   （はじめバグるも書く形にしましたが、そのあと「4店舗は同じ扱いで」と
 *     直していただきました。日計レポートの4店舗は、そろって書かない側です。）
 * ★★読むのはやめません。「支払方法の合計 ＝ 売上」の検算に要るためです。
 *   読まないと、ポイントのあった日に合計が合わなくなって、
 *   **その日が丸ごと読めなくなります。**
 * ★こじゃれは紙が「ホットペッパー」と名前で出すので、こちらは通りません
 *   （`SEISAN_TO_NIPPOU` の `recruit` で別に書いています）。
 */
/* ★2026-09-21 から**どの店舗もここには入りません**（ko-dai さん「おいでんテラスはポイントの読み取りをやめ、
     手入力に変えてください」）。おいでんテラスだけが紙の「ポイント」を日報のリクルートポイントに
     書いていましたが、日報はリクルート・ぐるなび・食べログに分かれていて、
     **紙はその内わけを出しません。**まとめた数を1つの行に入れると、内わけが崩れます。
   ★読むのは今までどおりです（検算に要ります）。画面の表と日報から外れるだけです。 */
const JOURNAL_POINT_STORES = [];
function journalPointOk(storeId) {
  return JOURNAL_POINT_STORES.indexOf(storeId) >= 0;
}

/* ------------------------------------------------------------
 *  紙に出ないので、人が入れて日報に書く行（2026-09-21・ko-dai さん）
 *
 *  ★レジの紙は「ポイント」「商品券（釣無し）」「商品券（釣有り）」とまとめて出します。
 *    日報は種類ごとの行に分かれています（リクルート／ぐるなび／食べログ、
 *    西町／プレミアム／プレミアムデジタル）。**紙からは分けられません。**
 *    そこで、その日にあった分だけ人が入れて、そのまま日報のその行に書きます。
 *  ★**空のままなら、日報には何も書きません**（ko-dai さんの決め）。
 *    0 を書くと、日報に先に入っていた数を消してしまいます。
 *  ★こじゃれ（精算レポート）はここに入りません。紙が最初から内わけを出すので、
 *    読んだ数をそのまま書いています（cashNippouRowsFor）。
 *  ★入れる欄は、表の「手で直す」欄と同じものです。打った数がそのまま日報に入ります。
 * ---------------------------------------------------------- */
const JOURNAL_手で入れる行 = {
  sumimaro: ['recruit', 'gurunavi', 'tabelog', 'ticketA', 'ticketB', 'ticketC'],
  chacoru:  ['recruit', 'gurunavi', 'tabelog', 'ticketA', 'ticketB', 'ticketC'],
  popo:     ['recruit', 'gurunavi', 'tabelog', 'ticketA', 'ticketB', 'ticketC'],
  oiden:    ['recruit', 'gurunavi', 'tabelog', 'ticketA', 'ticketB', 'ticketC'],
  baguru:   ['ticketO'],
};

/** その店舗で、人が入れて日報に書く行（なければ空） */
function journal手で入れる行(storeId) {
  return JOURNAL_手で入れる行[storeId] || [];
}

/* ------------------------------------------------------------
 *  おいでんテラス（精算）の読み取り
 *
 *  ★3つ目の様式です。炭まろ4店舗（日計レポート）ともこじゃれ（精算レポート）とも
 *    違うレジです。2026年9月13日に1枚目をもらって作りました。
 *
 *  紙はこう出ます（Cloud Vision の読み取り）。
 *
 *      売上
 *      売上
 *      ◯◯,◯◯◯円        ← 総売上（税込）
 *      ◯◯個
 *      ◯◯,◯◯◯円        ← 純売上（税抜）
 *      ◯◯人             ← 客数
 *      消費税総額
 *      ◯,◯◯◯円
 *      売上内訳
 *      10% 標準
 *      ◯◯,◯◯◯円
 *      消費税内訳
 *      10% 標準
 *      ◯,◯◯◯円
 *      支払方法
 *      クレジットカード支払
 *      10% 標準
 *      2件
 *      ◯◯,◯◯◯円        ← 税率ごとの金額
 *      ◯◯,◯◯◯円        ← その支払方法の合計
 *      現金以外おつり      ← ここから下は支払方法ではありません
 *
 *  ★**位置で読みません。**見出しを手がかりにして、そのすぐ下を読みます。
 *    1枚しか見ていないので、並びが変わっても効くようにしています。
 *
 *  ★検算が3つ取れます。**通らなければ使いません。**
 *      純売上 ＋ 消費税 ＝ 総売上
 *      支払方法の合計   ＝ 総売上
 *      消費税内訳の合計 ＝ 消費税総額
 * ---------------------------------------------------------- */

/** 支払方法の欄は、この見出しが出たら終わりです */
const OIDEN_PAY_END = ['現金以外おつり', '不支払額', '支払額', '割引割増', '個別割増',
  'サービス料', '会計修正', '会計回数', '入出金', '伝票削除', 'レジ点検', '金種', '担当者'];

/** その行は支払方法の名前か（金額でも件数でも税率でもない行） */
function oidenPayName(line) {
  return !!oidenPayNameOf(line);
}

/**
 * その行の支払方法の名前（名前でなければ空）
 *
 * ★**名前と件数が同じ行に出ることがあります。**
 *     ポイント(ホットペッパーグルメ) 1件
 *   「件が入っている行は名前ではない」としていたため、この行を名前と認めず、
 *   **1つ前（QR支払）の金額として、ポイントの金額を拾って**いました。
 *   支払方法の合計が総売上に足りなくなり、その日が読めませんでした
 *   （2026年8月14日の紙。ko-dai さん・2026-09-13）。
 * ★そこで、うしろの「◯件…」を落としてから見ます。
 */
function oidenPayNameOf(line) {
  const p = cashPlain(line);
  if (!p) return '';
  /* ★★「数字＋件」で切っていましたが、**数字と件のあいだに別の字が入る**紙があります
       （2026年8月12日の紙・組み直した文字。OCRのまちがいです）。

           現金 1 芋 件 ◯◯,◯◯◯ 円      ← 「1」と「件」のあいだに「芋」
           QR 支 払 茎 件 ◯◯,◯◯◯ 円    ← 数字そのものが「茎」に化けた

       切れずに行がまるごと残り、「円」を含むので**名前ではない**と判断され、
       現金とQRの行を見落としました。クレジットの行だけが名前になり、
       **QRの金額までクレジットに入って**「支払方法の合計 ＝ 総売上」で止まりました。
     ★支払方法の名前に**数字は入りません**（現金・クレジットカード支払・QR支払・
       ポイント(ホットペッパーグルメ)）。そこで**最初の数字か「件」のところで**切ります。
       残った化けた字（「QR支払茎」の茎）は、下の見分けに影響しません。 */
  const 名 = p.replace(/[\d件].*$/, '').trim();
  if (!名) return '';
  if (/[円個人枚]/.test(名)) return '';
  if (/%|標準|軽減/.test(名)) return '';
  if (!/支払|現金|カード|マネー|商品券|掛|ポイント|ホットペッパー/.test(名)) return '';
  return 名;
}

/**
 * おいでんテラスの客単価（総売上 ÷ 客数）が、この幅に入っていれば客数を使います
 *
 * ★紙に客数を確かめる式がないので、数字が落ちた読みちがいだけでも止めるためのものです。
 * ★ko-dai さんに「この幅を外れる日はよっぽどない」と確かめました（2026-09-16）。
 *   メニューの値段が大きく変わったら、ここを見直してください。
 */
const OIDEN_客単価の幅 = [1500, 15000];

/**
 * おいでんテラスの紙を読みます
 *
 * ★返す形は parseSeisan・parseJournal と同じです（呼ぶ側が同じに扱えるように）。
 */
function parseOiden(text) {
  const lines = String(text || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const v = {};
  const 見出し = (語, から) => {
    for (let i = (から || 0); i < lines.length; i++) {
      if (cashPlain(lines[i]).includes(語)) return i;
    }
    return -1;
  };
  /**
   * その見出しの行と、すぐ下から次の見出しまでの金額を全部
   *
   * ★★**見出しの行に値が載る紙があります。**場所から組み立て直した文字では
   *   **毎回こうなります**（1行にまとめるのが組み直しの仕事だからです）。
   *
   *       売上内訳 ◯◯,◯◯◯円      ← 値が見出しと同じ行
   *       10% 標準                ← こちらが空
   *
   *   見出しの**下だけ**を数えていたので、純売上も消費税内訳も**1つも読めません**でした。
   *   2026年8月20日の紙（組み直した文字）で、売上内訳・消費税内訳・消費税総額・総売上の
   *   **4つが同時に落ちました**（2026-09-16）。
   * ★見出しの行を数に入れるだけです。ふつうの紙の見出しには数字がないので、
   *   これまでと変わりません。
   */
  const 下の金 = (i, 止め) => {
    const out = [];
    const 見出しの金 = seisanMoneyOf(lines[i]);
    if (見出しの金 !== null) out.push(見出しの金);
    for (let j = i + 1; j < lines.length; j++) {
      const p = cashPlain(lines[j]);
      if (止め.some((x) => p.includes(x))) break;
      const m = seisanMoneyOf(lines[j]);
      if (m !== null) out.push(m);
    }
    return out;
  };

  // ① 消費税総額
  const 税i = 見出し('消費税総額');
  if (税i >= 0) {
    const 金 = 下の金(税i, ['売上内訳', '消費税内訳', '支払方法']);
    if (金.length) v.tax = 金[0];
  }

  // ② 売上内訳の合計 ＝ 純売上（税抜）
  const 内i = 見出し('売上内訳');
  if (内i >= 0) {
    const 金 = 下の金(内i, ['消費税内訳', '支払方法']);
    if (金.length) v.net = 金.reduce((a, x) => a + x, 0);
  }

  // ③ 消費税内訳の合計（②と同じ節の名前なので、消費税内訳を先に探してから）
  let 税内 = null;
  const 税内i = 見出し('消費税内訳');
  if (税内i >= 0) {
    const 金 = 下の金(税内i, ['支払方法', '現金以外']);
    if (金.length) 税内 = 金.reduce((a, x) => a + x, 0);
  }

  // ④ 総売上。売上の欄の、最初の金額です
  const 売i = 見出し('売上');
  if (売i >= 0) {
    const 金 = 下の金(売i, ['消費税総額', '売上内訳']);
    if (金.length) v.gross = 金[0];
  }
  // ★①で拾った消費税が、内訳と食いちがうことがあります（見出しが崩れた紙）。
  //   下の「内訳から決める」で直します

  /* ★★見出しが崩れて、欄の切れ目が分からなくなる紙があります。

       2026年8月28日の紙では「売上内訳」が **「内」だけ**になり、
       消費税の金額が**見出しより前**に出ていました。
       そのせいで「消費税総額のすぐ下の金額」として**純売上を
       消費税として拾って**いました。検算（消費税内訳の合計 ＝ 消費税総額）が
       食いちがいを捕まえて止まりましたが、読めない日になります。

     ★そこで**足し算で決め直します。**総売上 ＝ 純売上 ＋ 消費税 になる組み合わせを、
       売上の欄に出ている金額の中から探します。
     ★★**両方とも紙に出ている数**でなければ使いません。引き算で作った数は使いません。
       作った数を入れると、**検算が自分で自分を通して**しまいます。
     ★組み合わせが2通り以上あるときも使いません。決め手がないためです。 */
  /* ★★「売上の欄」の金額を、**見出しの位置ではなく、内訳より前**で取ります。

       2026年8月23日の紙では、見出しが3つとも一番上に固まっていました。

           総売上 / 売上 / 消費税総額     ← 見出しだけ先に3つ
           おいでんテラス / 精算 / …
           ◯◯,◯◯◯円                  ← 総売上
           ◯◯個
           ◯◯,◯◯◯円                  ← 純売上
           ◯◯人
           ◯,◯◯◯円                   ← 消費税
           売上内訳 …

       「売上」の見出しのすぐ下は次の見出しなので、**金額が1つも取れません**でした。
     ★見出しから数えるのをやめ、**内訳の欄が始まる前にある金額を全部**集めます。 */
  let 内訳のはじめ = lines.length;
  ['売上内訳', '消費税内訳', '支払方法'].forEach((語) => {
    const n = 見出し(語);
    if (n >= 0 && n < 内訳のはじめ) 内訳のはじめ = n;
  });
  const 頭の金 = [];
  for (let n = 0; n < 内訳のはじめ; n++) {
    const x = seisanMoneyOf(lines[n]);
    if (x !== null) 頭の金.push(x);
  }

  /* ★内訳から総売上を決めます。
       純売上（売上内訳の合計）と 消費税（消費税内訳の合計）が両方あるなら、
       総売上はその足し算です。**その数が紙に出ていれば**使います。
     ★出ていなければ使いません。作った数を入れると、検算が自分で自分を通します。 */
  if (v.net !== undefined && 税内 !== null) {
    const たし = v.net + 税内;
    if (頭の金.indexOf(たし) >= 0) { v.gross = たし; v.tax = 税内; }
  }

  if (v.gross !== undefined) {
    const あってる = v.net !== undefined && v.tax !== undefined
      && v.net + v.tax === v.gross;
    if (!あってる) {
      const 組 = [];
      for (let a = 0; a < 頭の金.length; a++) {
        for (let b = 0; b < 頭の金.length; b++) {
          if (a === b) continue;
          const 大 = 頭の金[a];
          const 小 = 頭の金[b];
          if (大 <= 小 || 小 <= 0 || 大 >= v.gross) continue;
          if (大 + 小 === v.gross) 組.push([大, 小]);
        }
      }
      // 同じ組み合わせが2回出ることがあるので、中身で数えます
      const ちがう = 組.filter((x, n) =>
        組.findIndex((y) => y[0] === x[0] && y[1] === x[1]) === n);
      if (ちがう.length === 1) { v.net = ちがう[0][0]; v.tax = ちがう[0][1]; }
    }
  }

  // ⑤ 客数（◯人）
  for (let i = 0; i < lines.length; i++) {
    const c = /(\d[\d,]*)\s*人/.exec(cashPlain(lines[i]));
    if (c) { v.guests = Number(c[1].replace(/,/g, '')); break; }
  }

  /* ⑥ 支払方法。名前が出たら、**次の名前までの最後の金額**をその方法の合計にします。
       税率ごとの内わけと合計が並ぶので、最後が合計です。
       内わけが1つだけの日は、同じ数が2つ並びます（どちらでも同じ）。 */
  const 支i = 見出し('支払方法');
  const 支払 = [];
  if (支i >= 0) {
    // 支払方法の欄の行を、いったん全部ならべます
    const 行 = [];
    for (let j = 支i + 1; j < lines.length; j++) {
      const p = cashPlain(lines[j]);
      if (OIDEN_PAY_END.some((x) => p.includes(x))) break;
      const 名 = oidenPayNameOf(lines[j]);
      行.push({ p: 名 || p, 名: !!名, 金: 名 ? null : seisanMoneyOf(lines[j]), 件: /件/.test(p) });
    }
    let 最後の名 = -1;
    行.forEach((x, n) => { if (x.名) 最後の名 = n; });
    const 最初の金 = 行.findIndex((x) => x.金 !== null);

    /* ★★名前が先に全部ならぶ形があります（2026年8月29日の紙の、2通り目の読み取り）。

           支払方法
           現金 / 10% 標準 / クレジットカード支払 / 10% 標準 / QR支払   ← 名前が先
           4件 / ◯◯◯,◯◯◯円 / ◯◯◯,◯◯◯円
           3件 / ◯◯,◯◯◯円 / ◯◯,◯◯◯円
           件  / ◯◯,◯◯◯円 / 10% 標準 / ◯◯,◯◯◯円               ← 件数の数が落ちています

       ★見分け方は「**名前が全部、最初の金額より先に出ている**」かどうかです。
         ふつうの形なら、1つ目の名前のすぐ下に1つ目の金額が来ます。
       ★「◯件」の行で区切って、金額のかたまりを作り、名前と順に結びます。
         件数の**数**は見ません（落ちている行があります）。「件」の字だけを区切りに使います。
       ★かたまりの数と名前の数が合わなければ**何も読みません。**
         合わないときに順で結ぶのは危ういので、読まないのが決まりです。
       ★取りちがえても「支払方法の合計 ＝ 総売上」で止まります。 */
    /* ★★支払方法が**1つだけ**の日は、ふつうの形でも「名前が金額より先」になります。
         （名前が1つなら、最後の名前＝最初の名前なので必ず金額より前です）
         積み上がりだと取りちがえると、「◯件」の行で区切れず**1つも読めません。**
         2026年8月20日の紙（全額クレジット・組み直した文字）で起きました。
       ★積み上がりは「名前が**2つ以上**、金額より先にならぶ」形です。
         名前が1つなら、ふつうの読み方で正しく読めます。 */
    const 名の数 = 行.filter((x) => x.名).length;
    const 積み上がり = 名の数 >= 2 && 最後の名 >= 0 && 最初の金 >= 0 && 最後の名 < 最初の金;
    if (積み上がり) {
      const 名たち = 行.filter((x) => x.名).map((x) => x.p);
      const 組 = [];
      let いま = null;
      行.slice(最後の名 + 1).forEach((x) => {
        if (x.件 && x.金 === null) { いま = []; 組.push(いま); return; }
        if (x.金 !== null && いま) いま.push(x.金);
      });
      if (組.length === 名たち.length) {
        名たち.forEach((n, k) => {
          const g = 組[k];
          // ★かたまりの**最後**がその支払方法の合計です（税率ごとの内わけが先に並びます）
          if (g && g.length) 支払.push({ 名: n, 金: g[g.length - 1] });
        });
      }
    } else {
      let 名 = '';
      let 最後 = null;
      const 閉じる = () => { if (名 && 最後 !== null) 支払.push({ 名, 金: 最後 }); 名 = ''; 最後 = null; };
      行.forEach((x) => {
        if (x.名) { 閉じる(); 名 = x.p; return; }
        if (x.金 !== null && 名) 最後 = x.金;
      });
      閉じる();
    }
  }
  /* ★`credit` に入れます（`creditAll` ではありません）。
       おいでんテラスは**バグる・popo と同じ道**を通ります（`nippouValues`）。
       そちらが見るのは `cash` / `credit` / `emoney` / `net` / `guests` の5つです。
       こじゃれ（`creditAll`）とは別なので、混ぜないでください。 */
  /* ★**QR支払は「電子マネー」の行に入ります**（日報のA10。2026-09-13に確かめました）。
       専用の行はありません。
     ★電子マネーとQRが**両方出る日**に備えて、上書きではなく**足します。**
       上書きにすると、片方のお金が黙って消えます。
       当日総合計は合わなくなるので気づけますが、気づく前に書いてしまいます。 */
  支払.forEach((x) => {
    if (/現金/.test(x.名)) v.cash = x.金;
    else if (/カード|クレジット/.test(x.名)) v.credit = x.金;
    else if (/QR|ＱＲ/i.test(x.名) || /マネー|電子/.test(x.名)) {
      v.emoney = (v.emoney || 0) + x.金;
    } else if (/ポイント|ホットペッパー/.test(x.名)) v.point = x.金;
    else if (/商品券/.test(x.名)) v.voucher1 = x.金;
    else if (/掛/.test(x.名)) v.kake = x.金;
  });
  /* ★出ていない支払方法は、その日は使われていません。**0円です。**

       おいでんテラスの紙は、**使わなかった支払方法の行が出ません。**
       全額クレジットの日は、現金の行もQR支払の行もありません。

     ★ただし**支払方法の合計が総売上と合ったときだけ**0にします。
       合わないなら、読めていない支払方法があるということなので、
       0にすると**現金やQRのあった日を0円で記録**してしまいます。
     ★合計は**出ていた分だけ**で計算しています。ここで足す0は合計に入りません。
       埋めた数が自分で自分を通す形（堂々めぐり）にはなっていません。

     ★2026-09-13、はじめは現金だけ0にしていました。そのせいで
       **電子マネーの欄だけ「—」（読めない）と出て**、ko-dai さんに
       「QR支払が読み込めない」と言われました。**同じ理屈なのに、
       片方にしか当てていませんでした。** */
  const 支払合計 = 支払.reduce((a, x) => a + x.金, 0);
  if (支払.length > 0 && v.gross !== undefined && 支払合計 === v.gross) {
    // ★おいでんテラスの紙にポイントの欄はありません。0で埋めておくと、
    //   画面が「—（読めない）」ではなく「0（書きません）」になります
    ['cash', 'credit', 'emoney', 'point', 'voucher1', 'kake'].forEach((k) => {
      if (v[k] === undefined) v[k] = 0;
    });
  }

  /* ---- ★売上のない日（0円の日） ----

       おいでんテラスは、**売上が1円もない日**の紙も出ます。そのとき紙には
       **支払方法の欄そのものが出ません。**売上内訳も消費税内訳も、見出しだけで
       中身がありません。

     ★数字を見て決めません。**欄が出ているかどうか**で決めます。
       実際の紙で、OCRが 0円 を「20円」と読んだ箇所がいくつもありました
       （不支払額・支払額・サービス料・入金…）。**その紙の「0人」も
       「20人」かもしれません。**数字は当てになりません。

     ★★写真が途中で切れた日と、見分けが要ります。
       支払方法の欄がないのは「その日はなかった」だけでなく
       「そこまで写っていない」でも起きます。**後者で0円と記録したら、
       売上のあった日が0円で残ります。**
       そこで、**支払方法より下にある見出し**（レジ点検・金種・担当者・会計回数）が
       写っていることを見ます。下まで写っているのに支払方法がないなら、
       **レジが刷らなかった**＝その日はなかった、と言えます。 */
  const 文字 = lines.map((l) => cashPlain(l)).join('\n');
  const 下まで写っている = /レジ点検|金種|担当者|会計回数/.test(文字);
  /* ★★ここまでの3つ（支払方法がない・純売上がない・消費税内訳がない）は、
       どれも**「読めなかった」**です。**「なかった」ではありません。**

     ★2026年8月20日の紙（組み直した文字）で、**売上のある日を「売上のない日」と決めつけ、
       全部0円を返し、しかも検算が3つとも通りました**（0＝0 なので当たり前に通ります）。
       紙には 総売上 ◯◯,◯◯◯円 とはっきり出ています。
       **まちがった数が、確かめられた顔をして日報に入る**形です。一番危ない壊れ方です。
       （このときは、いまの文字と食いちがったので合わせが空欄にして助かりました）

     ★そこで「なかった」の**証し**を紙から取ります。**客数が0人と読めている**ことです。
       0人は紙に印刷されている数で、読めなかったこととは別ものです。
     ★OCRが「0人」を「20人」と読むかもしれません。そのときは**この日は止まります**
       （空欄になるだけで、まちがった数は入りません）。安全な方に外れます。 */
  const 売上のない日 = 支払.length === 0 && v.net === undefined
    && 税内 === null && 下まで写っている && v.guests === 0;
  if (売上のない日) {
    ['gross', 'net', 'tax', 'cash', 'credit', 'emoney', 'point', 'voucher1', 'kake', 'guests']
      .forEach((k) => { v[k] = 0; });
  }

  /* ---- 検算 ---- */
  const checks = [];
  const has = (k) => v[k] !== undefined && v[k] !== null;
  const add = (name, left, right, covers) => {
    checks.push({ name, left, right, ok: left === right, covers });
  };
  if (has('net') && has('tax') && has('gross')) {
    add('純売上 ＋ 消費税 ＝ 総売上', v.net + v.tax, v.gross, ['net', 'tax', 'gross']);
  }
  if (支払.length && has('gross')) {
    /* ★この一覧に入れ忘れると、**読めているのに書かれません。**
         検算が守っている数だけを使う作りなので、ここにないものは
         「確かめられていない」扱いになります。
       ★2026-09-13、ポイントを足したときに**ここだけ直し忘れて**、
         画面には 2,000 と出るのに日報には入らない、という形になりました。
         支払方法を1つ足すときは、**必ずここも足してください。** */
    add('支払方法の合計 ＝ 総売上', 支払合計, v.gross,
      ['gross', 'cash', 'credit', 'point', 'emoney', 'voucher1', 'kake']);
  }
  if (税内 !== null && has('tax')) {
    add('消費税内訳の合計 ＝ 消費税総額', 税内, v.tax, ['tax']);
  }
  /* ★売上のない日は、足し算で確かめるものがありません。
       代わりに**そう判断した理由**を検算の欄に出します。
       画面に出るので、人が見て「本当にそうか」を確かめられます。 */
  if (売上のない日) {
    checks.push({
      name: '売上のない日（支払方法の欄が出ていません。紙は下まで写っています）',
      left: 0, right: 0, ok: true,
      covers: ['gross', 'net', 'tax', 'cash', 'credit', 'point', 'emoney',
        'voucher1', 'kake', 'guests'],
    });
  }

  /* ★通った検算に守られている数だけを「確か」にします。
       こじゃれ・4店舗と同じ考え方です。 */
  const sure = {};
  checks.filter((c) => c.ok).forEach((c) => {
    (c.covers || []).forEach((k) => { if (has(k)) sure[k] = true; });
  });
  /* ★★客数を確かめる式が、おいでんテラスの紙にはありません（客単価が出ていません）。
       前は「読めたらそのまま使う」にしていましたが、**読みまちがえても止まりません。**
       実際、すぐ上の「個」の欄は、8月の27枚のうち2枚で崩れていました
       （8月12日は 136個 を 16個 と、**まん中の数字が落ちて**読みました）。
       客数で同じことが起きると、36人が6人のまま日報に入ります。

     ★そこで**客単価（総売上 ÷ 客数）が、ありえる幅に入っているか**を見ます。
       8月の22日分は ◯,◯◯◯円〜◯,◯◯◯円 に収まっていました。
       幅はゆとりを持たせて OIDEN_客単価の幅 にしてあります
       （ko-dai さんに「この幅を外れる日は、よっぽどない」と確かめました・2026-09-16）。
     ★外れたら**客数だけ**使いません（空欄）。別の数を入れることはしません。
     ★止められるのは「数字が落ちた」読みちがい（10倍ずれる）だけです。
       36人を38人と読むような1文字のちがいは、この幅では止まりません。
     ★売上のない日（総売上0円・0人）は、そのまま使います。 */
  if (has('guests')) {
    if (v.guests === 0) {
      sure.guests = v.gross === 0;
    } else {
      const 客単価 = has('gross') && v.guests > 0 ? v.gross / v.guests : null;
      sure.guests = 客単価 !== null
        && 客単価 >= OIDEN_客単価の幅[0] && 客単価 <= OIDEN_客単価の幅[1];
    }
  }

  const 判 = journalまとめ('oiden', v, sure, checks);
  const missing = 判.missing;
  const ok = 判.ok;
  return {
    v, checks, fixed: [], sure, cut: false, ok, missing,
    why: ok ? '' : (checks.some((c) => !c.ok) ? '' : '読み取れませんでした'),
  };
}

/**
 * 店舗ごとの紙の様式
 *
 *   nikkei … 日計レポート（炭まろ・ちゃこる・バグる・popo）
 *   seisan … 精算レポート（こじゃれ）
 *   oiden  … 精算（おいでんテラス）
 *
 * ★★**6店舗全部書きます。既定値は置きません**（2026-09-13）。
 *
 *   それまでは `{ kojare: 'seisan' }` の1行で、**書いていない店舗は日計レポート**
 *   という作りでした。**最初に作った店舗の様式が、そのまま全店舗の決まりに
 *   なっていた**わけです。
 *
 *   ★これが本当に事故になりました。おいでんテラスは3つ目のレジなのに、
 *     日計レポートとして読もうとして、**落ちずに「現金 0円」を返して**いました。
 *     紙が全額クレジットの日だったので、**正しく見えました。**
 *     現金のある日なら、0円のまま記録されていたはずです。
 *
 *   ★**落ちない間違いは、報告が来ません。**だから既定値をやめます。
 *     知らない店舗は「読めません」と言わせます。手で入れてもらう方が、
 *     まちがった数が静かに残るよりましです。
 *     7店舗目を足す人は、ここに1行書いてください。
 */
const JOURNAL_FORMAT = {
  sumimaro: 'nikkei',
  chacoru:  'nikkei',
  baguru:   'nikkei',
  popo:     'nikkei',
  kojare:   'seisan',
  oiden:    'oiden',
};
/** その店舗の様式。**書いていない店舗は空文字**（既定値は置きません） */
function journalFormatOf(storeId) { return JOURNAL_FORMAT[storeId] || ''; }

/**
 * 紙の様式に合わせて読み取ります
 *
 * ★呼ぶ側（js/app.js）は、どちらの紙かを知らなくて済みます。
 */
function parseJournalFor(storeId, text) {
  const 様 = journalFormatOf(storeId);
  if (様 === 'seisan') return parseSeisan(text);
  if (様 === 'oiden') return parseOiden(text);
  if (様 === 'nikkei') return parseJournal(text);
  // ★知らない店舗。**当てずっぽうで読みません**（上の説明のとおり）
  return { v: {}, checks: [], fixed: [], sure: {}, cut: false, ok: false,
    missing: [], why: 'この店舗の紙の様式が登録されていません（JOURNAL_FORMAT）' };
}

/**
 * 現金売上の金額を、紙の様式に合わせて読みます
 *
 * ★おいでんテラスの紙には「現金以外おつり」という行があります。
 *   ふつうの読み方（`parseJournalCash`）は「現金」の2文字を手がかりにするので、
 *   **そこを現金の行と取りちがえます。**様式ごとに分けます。
 * ★おいでんテラスは、**検算に守られているときだけ**数を返します。
 *   守られていなければ「読めず」にして、手で入れてもらいます。
 *   0円として記録すると、**現金のあった日が0円で残ります。**
 */
function parseCashFor(storeId, text) {
  const 様 = journalFormatOf(storeId);
  if (!様) return { yen: null, how: 'ng' };     // ★知らない店舗は読みません
  if (様 !== 'oiden') return parseJournalCash(text);
  const r = parseOiden(text);
  if (!r.sure.cash || r.v.cash === undefined || r.v.cash === null) {
    return { yen: null, how: 'ng' };
  }
  /* ★0円でも `read`（読めた）です。`none`（現金の行が見当たらない）にはしません。

       おいでんテラスの紙は、**現金の会計がなかった日は現金の行が出ません。**
       他の店舗なら「行が見当たらない＝読めていないかもしれない」ので
       黄色で「紙に現金の行があるのに0円のときは手で直してください」と出しますが、
       おいでんテラスでは**0円だと確かめられています**
       （支払方法の合計 ＝ 総売上 が通っているので、現金が入る余地がありません）。

     ★確かめられているのに「読み取れなかったかも」と出すと、
       **合っているものを疑わせます。**実際に「読み取れないになっている」と
       言われました（2026-09-13）。読めているなら、読めたと言います。 */
  return { yen: r.v.cash, how: 'read' };
}

/**
 * こじゃれ（精算レポート）の、日報への入れ方
 *
 * ★4店舗とちがい、**引き算をしません。**
 *   4店舗の紙は「クレジット」に出前館やウーバーが混ざっているので引きますが、
 *   こじゃれの紙は**最初から分けて出ている**ので、そのまま入れます。
 *   引くと二重に引いてしまいます。
 *
 *     B3  現金売上        ← 現金
 *     B4  クレジット      ← クレジット・iD・QUICPay（Uber と出前館を除いた分）
 *     B6  出前館クレジット ← 出前館クレジット（ない日は 0）
 *     B10 電子マネー      ← 電子マネー
 *     B12 ウーバークレジット ← Uberクレジット
 *     B13 西町商品券      ← 商品券A
 *     B14 プレミアム商品券 ← 商品券B
 *     B15 プレミアム商品券デジタル ← 商品券C
 *     B16 売掛金          ← 売掛金
 *     B26 純売上          ← 純売上
 *     B30 当日客数        ← 客数（人）
 */
const SEISAN_TO_NIPPOU = {
  cash: 'cash',            // 現金        → 現金売上
  cardId: 'credit',        // iD・QUICPay → クレジット
  demaeCard: 'demaeCard',  // 出前館クレジット
  emoney: 'emoney',        // 電子マネー
  uberCard: 'uberCard',    // Uberクレジット
  kake: 'kake',            // 売掛金
  recruit: 'recruit',      // ホットペッパー → リクルートポイント（B7）
  gurunavi: 'gurunavi',    // ぐるなび       → ぐるなびポイント（B8）
  tabelog: 'tabelog',      // 食べログ       → 食べログポイント（B9）
  rocket: 'rocket',        // ロケットナウ   → ロケットナウ（B18）
  ticketA: 'ticketA',      // 商品券A        → 西町商品券（B13）
  ticketB: 'ticketB',      // 商品券B        → プレミアム商品券（B14）
  ticketC: 'ticketC',      // 商品券C        → プレミアム商品券デジタル（B15）
  net: 'net',              // 純売上
  guests: 'guests',        // 当日客数
};

/** 日報のA列にある項目名。★行番号ではなく、この名前で行を探します
 *  （店舗によって行がずれています。popoは商品券の行が1つ多く、
 *    ロケットナウが18行目、バグるは17行目でした） */
const NIPPOU_LABELS = {
  cash:      '現金売上',
  credit:    'クレジット',
  emoney:    '電子マネー',
  net:       '純売上',
  guests:    '当日客数',
  total:     '当日総合計',        // 書いたあとの検算に使います
  demaeCash: '出前館現金',
  demaeCard: '出前館クレジット',
  uberCash:  'ウーバー現金',
  uberCard:  'ウーバークレジット',
  rocket:    'ロケットナウ',
  kake:      '売掛金',            // ★こじゃれの精算レポートで使います（B16）
  /* ★4店舗（日計レポート）の紙に出る「ポイント」は**ホットペッパーグルメ**です。
       日報では「リクルートポイント」の行に書きます（ko-dai さん・2026-09-13）。
     ★こじゃれの `recruit` と**同じ行**に書きますが、鍵は分けてあります。
       こじゃれの紙は「ホットペッパー」と名前で出るのに対し、
       4店舗の紙は「ポイント」としか出ないためです。読む側が別なので、
       1つにまとめると、どちらの紙から来たのか分からなくなります。 */
  point:     'リクルートポイント',

  // ★その他支払明細に出るもの（こじゃれ）。popo の日報では 7・8・9 行目でした
  recruit:   'リクルートポイント',   // ホットペッパー（B7）
  gurunavi:  'ぐるなびポイント',     // ぐるなび（B8）
  tabelog:   '食べログポイント',     // 食べログ（B9）
  // ★商品券。紙は「商品券A/B/C」ですが、日報の行の名前はこちらです
  //   （popo の日報と同じ並びだと ko-dai さんに教わりました・2026-09-10）
  ticketA:   '西町商品券',                  // 商品券A（B13）
  ticketB:   'プレミアム商品券',            // 商品券B（B14）。★炭まろだけ名前がちがいます（下の NIPPOU_店ごとの名）
  ticketC:   'プレミアム商品券デジタル',    // 商品券C（B15）
  // ★バグるだけの商品券（紙には出ません。人が入れます・ko-dai さん 2026-09-21）
  ticketO:   'おむすび商品券',
};

/**
 * 日報の行の名前が、店舗によってちがうもの（ko-dai さん・2026-12-22）
 *
 * ★「プレミアム商品券」は 2026-12-07 に5店舗とも「キタマチチケット」に変え、12-22 に炭まろ以外の4店舗を戻しました。
 * ★日報の行はこの名前で探すので、日報の A列と1文字でもちがうと、その欄に数がある日は書き込みが止まります。
 * ★行の名前は nippou行の名 で引きます（NIPPOU_LABELS を直に見ると、店舗のちがいが抜けます）。
 */
const NIPPOU_店ごとの名 = {
  sumimaro: { ticketB: 'キタマチチケット' },
};
function nippou行の名(storeId, key) {
  return (NIPPOU_店ごとの名[storeId] || {})[key] || NIPPOU_LABELS[key];
}

/**
 * 「日報に書いた数の覚え」を、今の行の名前で読めるようにします
 *
 * ★覚えは行の名前で残っています。名前を変えると、前の名前で書いた日が「まだ書いていない」と赤く出て、
 *   空にしたときも日報から消えません。前の名前の覚えは、今の名前に読み替えます（今の名前の覚えがあれば、そちらが正）。
 */
const NIPPOU_変わった名 = { ticketB: ['プレミアム商品券', 'キタマチチケット'] };
function nippou覚えの名をそろえる(storeId, 覚え) {
  const 次 = { ...覚え };
  Object.keys(NIPPOU_変わった名).forEach((key) => {
    const 今 = nippou行の名(storeId, key);
    NIPPOU_変わった名[key].forEach((前) => {
      if (前 === 今 || 次[前] === undefined) return;
      if (次[今] === undefined) 次[今] = 次[前];
      delete 次[前];
    });
  });
  return 次;
}

/* ------------------------------------------------------------
 *  手で入れる分は「＝で始まる計算式」でも入れられます
 *
 *  出前館・ウーバー・ロケットナウは、1日に何件も出るので
 *  「=1000+2000+3000」と足し算のまま入れたいことがあります。
 *  そのまま日報のマスにも計算式として入るので、
 *  あとから日報を開いたときに「何件でいくらだったか」が残ります。
 *
 *  ★eval は使いません。入れた文字がそのまま動いてしまうためです。
 *    数と ＋−×÷ と かっこ だけを、自分で読んで計算します。
 *    読めない形（文字が混ざっている、かっこが合わない）は null を返し、
 *    画面で「計算できません」と出します。**まちがった数は使いません。**
 * ---------------------------------------------------------- */

/**
 * 計算式に使う文字を半角にします
 *
 * ★iPhone や iPad の日本語キーボードだと「＝１０００＋２０００」と全角になります。
 *   cashNormalize は数字しか直さない（記号を直すとOCRの読み取りに響く）ので、
 *   計算式のところだけ、ここで記号もそろえます。
 */
function cashFormulaPlain(text) {
  return cashNormalize(text)
    .replace(/[＝]/g, '=')
    .replace(/[＋]/g, '+')
    .replace(/[－ー−–—]/g, '-')
    .replace(/[＊×✕]/g, '*')
    .replace(/[／÷]/g, '/')
    .replace(/[（]/g, '(')
    .replace(/[）]/g, ')')
    .replace(/[．]/g, '.')
    .replace(/[　]/g, ' ');
}

/** 「=1000+2000」の形か */
function cashIsFormula(text) {
  return /^\s*=/.test(cashFormulaPlain(text));
}

/**
 * 計算式を計算します。読めなければ null
 *
 * 使えるのは 数字 ＋ − × ÷ ( ) と、見やすさのためのカンマだけです。
 */
function cashFormulaEval(text) {
  let s = cashFormulaPlain(text).replace(/^\s*=/, '');
  s = s.replace(/[,\s]/g, '');
  if (!s) return null;
  // ★ここにない文字が1つでもあれば、計算しません
  if (!/^[\d+\-*/().]+$/.test(s)) return null;

  let at = 0;
  const peek = () => s[at];
  const eat = (c) => { if (s[at] === c) { at++; return true; } return false; };

  //  式 … 項（＋か− 項）*
  function expr() {
    let v = term();
    if (v === null) return null;
    for (;;) {
      if (eat('+')) { const r = term(); if (r === null) return null; v += r; }
      else if (eat('-')) { const r = term(); if (r === null) return null; v -= r; }
      else return v;
    }
  }
  //  項 … 数（×か÷ 数）*
  function term() {
    let v = unary();
    if (v === null) return null;
    for (;;) {
      if (eat('*')) { const r = unary(); if (r === null) return null; v *= r; }
      else if (eat('/')) {
        const r = unary();
        if (r === null || r === 0) return null;   // 0で割るのは読めない扱いにします
        v /= r;
      } else return v;
    }
  }
  //  頭についた ＋ −
  function unary() {
    if (eat('+')) return unary();
    if (eat('-')) { const v = unary(); return v === null ? null : -v; }
    return atom();
  }
  //  数、または かっこ
  function atom() {
    if (eat('(')) {
      const v = expr();
      if (v === null || !eat(')')) return null;
      return v;
    }
    const from = at;
    while (at < s.length && /[\d.]/.test(peek())) at++;
    if (at === from) return null;
    const n = Number(s.slice(from, at));
    return Number.isFinite(n) ? n : null;
  }

  const v = expr();
  if (v === null || at !== s.length || !Number.isFinite(v)) return null;
  return Math.round(v);
}

/**
 * 手で入れた分を数にします
 *
 * ★数でも「=1000+2000」でも受け取ります。
 *   前に記録した日は数で残っているので、どちらも読めないといけません。
 *   計算できないものは 0 ではなく null を返します。
 *   0 にすると、入れまちがえた日を「0円だった日」として記録してしまいます。
 */
function cashMinusNum(v) {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  const s = String(v);
  if (cashIsFormula(s)) return cashFormulaEval(s);
  const n = Number(cashFormulaPlain(s).replace(/[,\s]/g, ''));
  return Number.isFinite(n) ? n : null;
}

/** 引き算に使う数。入れていない欄は 0 として扱います */
function cashMinusOr0(v) {
  const n = cashMinusNum(v);
  return n === null ? 0 : n;
}

/* ------------------------------------------------------------
 *  仕入明細と人件費（日報のE列）
 *
 *  日報の日別ページは、右半分がこうなっています。
 *
 *      E列（名前）      F列        G列
 *      ④仕入明細
 *      仕入先          当日現金    掛仕入     ← 見出し
 *      仕入先A         …          …
 *      （…仕入先が並ぶ…）
 *      買い出し
 *      当日総合計       0          60,000     ← ここから下は日報の計算
 *      ⑤人件費
 *      区分            人数        金額       ← 見出し
 *      社員                        20,000
 *      アルバイト                  30,000
 *      交通費           5          1,500
 *
 *  ★仕入先はアプリに持ちません。日報のE列にあるものが正です。
 *    店舗ごとに違い、業者が増えることもあるので、
 *    持たせるとすぐ古くなります（行番号で覚えないのと同じ考えです）。
 * ---------------------------------------------------------- */

/** 見出しの名前（空きや全角を落として見くらべます） */
const NIPPOU_E_MARKS = {
  shiireHead: '仕入先',
  jinkenHead: '区分',
};

/**
 * ⑤人件費で、人数を入れたら金額が自動で入る行
 *
 *   交通費 … 1人 300円（人数 × 300）
 *
 * ★人数を打った**そのとき**に金額へ入れます。あとから金額を手で直せます
 *   （直したものは、次に人数を打ち直すまで残ります）。
 * ★人数を空にしたときは、金額に触りません。打ったものを勝手に消さないためです。
 * ★日報側が計算しているマス（式が入っている所）には入れません。
 * ★単価が店舗で変わるようになったら、ここを店舗ごとに分けてください。
 *   いまは6店舗とも同じ300円です。
 */
const JINKEN_AUTO = [
  { hit: '交通費', yen: 300 },
];

/** その区分の1人あたりの金額（自動で入れない行は null） */
function jinkenAutoYen(name) {
  const p = String(name || '').replace(/[\s　]/g, '');
  const 当 = JINKEN_AUTO.find((x) => p.indexOf(x.hit) >= 0);
  return 当 ? 当.yen : null;
}

/** そこで打ち切る行（ここから下は日報が計算する所です） */
function nippouEStop(name) {
  const p = String(name || '').replace(/[\s　]/g, '');
  if (/合計|累計|税抜/.test(p)) return true;
  // 「⑤人件費」「⑥来店経路」のような、次の節の見出し
  if (/^[①-⑳]/.test(p)) return true;
  return false;
}

/**
 * 日報から返ってきたE列の並びを、仕入と人件費に切り分けます
 *
 *   grid … [{ row, name, f, g, fx, gx }, …]
 *   返り … { shiire: [...], jinken: [...] }
 *
 * ★見出し（「仕入先」「区分」）の次の行から、合計・累計・次の節の手前までを取ります。
 *   行番号は使いません。様式が変わってもついていけます。
 */
function nippouGridSplit(grid) {
  const rows = Array.isArray(grid) ? grid : [];
  const out = { shiire: [], jinken: [] };
  const 拾う = (見出し) => {
    const at = rows.findIndex((r) =>
      String(r.name || '').replace(/[\s　]/g, '') === 見出し);
    if (at < 0) return [];
    const got = [];
    for (let i = at + 1; i < rows.length; i++) {
      if (nippouEStop(rows[i].name)) break;
      got.push(rows[i]);
    }
    return got;
  };
  out.shiire = 拾う(NIPPOU_E_MARKS.shiireHead);
  out.jinken = 拾う(NIPPOU_E_MARKS.jinkenHead);
  return out;
}

/** 日報に書く前の引き算。手で入れてもらう分を差し引きます */
const NIPPOU_MINUS = {
  cash:   ['demaeCash', 'uberCash'],
  credit: ['demaeCard', 'uberCard', 'rocket'],
  emoney: [],          // ★おいでんテラスのQR支払も、この行に入ります
  point:  [],          // ★4店舗のポイント（ホットペッパーグルメ）。引くものはありません
  net:    [],
  guests: [],
};


/**
 * ジャーナルの読み取りと、手で入れた分から、日報に入れる5つを作ります。
 *   j … parseJournal の v（ジャーナルから読めた数）
 *   m … 手入力（出前館・ウーバー・ロケットナウ）
 */
function nippouValues(j, m) {
  const out = {};
  // ★並べ直さず NIPPOU_MINUS の鍵をそのまま回します。
  //   行を1つ足すたびに2か所直すと、片方を忘れます（実際に何度かやりました）
  Object.keys(NIPPOU_MINUS).forEach((k) => {
    if (j[k] === null || j[k] === undefined) { out[k] = null; return; }
    out[k] = NIPPOU_MINUS[k].reduce((a, x) => a - cashMinusOr0(m && m[x]), j[k]);
  });
  return out;
}


/**
 * 写真は長い辺をこの大きさまで小さくしてから送ります（文字が読める大きさ）
 *
 * ★大きさ（ピクセル）は減らしません。文字の読み取りに一番効くのがここだからです。
 */
const CASH_PHOTO_MAX = 2000;

/**
 * 机を大きく落とせたときの、長い辺の大きさ
 *
 * ★紙が写真の半分より小さかったときだけ、こちらを使います。
 *   落とした分の余裕を字に回して、読み取りを確かにするためです。
 *   それでも、机まで写していたころよりファイルは小さくなります。
 * ★少ししか落とせなかったとき（もともと紙が大きく写っている写真）は、
 *   いつもどおり CASH_PHOTO_MAX です。大きくすると、かえって重くなるためです。
 */
const CASH_PHOTO_MAX_CROP = 2400;
/** 紙がこれより小さく写っていたら、上の大きさを使います */
const CASH_CROP_SHARE = 0.75;

/**
 * 送るときの画質
 *
 * ★ここが待ち時間の大半です。読み取りも記録も5〜6秒かかっていて、
 *   記録の方は文字を読んでいないので、**送る時間**が犯人だと分かりました。
 *   レシートは白地に黒の字なので、画質を落としても字の形はほとんど崩れません。
 *   0.82 → 0.62 で、送る大きさがおよそ半分になります。
 * ★読み取れなかったときは、いちど元の画質で送り直します（下の RETRY）。
 */
const CASH_PHOTO_Q = 0.62;
/** 読み取れなかったときに、もう一度だけ試す画質 */
const CASH_PHOTO_Q_RETRY = 0.9;

/* ------------------------------------------------------------
 *  ★★Cloud Vision の返事から、文字と「場所から組み直した行」を作ります（端末で。2026-09-19）
 *
 *  それまでは gas/現金売上.gs の journalVisionText_・journal行に組む_ が、Google の中でやっていました。
 *  読み取りを Cloudflare から Vision に直に頼む形（J1。決裁.md「ジャーナルを Google の入口から外す」）では、
 *  Worker は返事を読まずに端末へ流すので（1回10ミリ秒の決まり）、組むのは端末です。
 *
 *  ★★journal行に組む は、gas/現金売上.gs の journal行に組む_ の**写し**です（1文字も変えていません）。
 *    古い端末と、Vision が落ちたときの道は、まだ GAS で組みます。**片方だけ直すと、同じ写真で行がちがいます。**
 *    試験/J1/試す.py が、作り物の紙（まっすぐ・傾き・丸まり・ゆれ）で両方の答えが同じかを見ています。
 *    直すときは両方を直して、その試験を通すこと。
 * ---------------------------------------------------------- */

/**
 * Vision の返事 → { text, 行, 語数, 空, error }
 *
 * ★GAS の journalVisionText_ と同じ取り方です（全文は fullTextAnnotation.text、語は textAnnotations の1番から）。
 * ★空 … 返事に error がある、または文字が1つもない。GAS はこのときドライブの読み取りへ落ちます。
 *   端末も同じく落としますが、**Vision はもう数えられている**ので、GAS には Vision を飛ばしてもらいます（noVision）。
 */
function journalVisionを読む(vision) {
  const r = vision && vision.responses && vision.responses[0];
  if (!r || r.error || !r.fullTextAnnotation) {
    return { text: '', 行: '', 語数: 0, 空: true, error: r && r.error ? String(r.error.message || r.error.code || 'error') : '' };
  }
  let 行 = '';
  const ta = r.textAnnotations || [];
  try {
    const 語たち = [];
    for (let i = 1; i < ta.length; i++) {          // 0番は全文なので飛ばします
      const poly = ta[i].boundingPoly;
      if (!poly || !poly.vertices || poly.vertices.length < 4) continue;
      語たち.push({ 字: String(ta[i].description || ''), 角: poly.vertices });
    }
    if (語たち.length) 行 = journal行に組む(語たち);
  } catch (e) { 行 = ''; }
  return { text: r.fullTextAnnotation.text || '', 行, 語数: ta.length ? ta.length - 1 : 0, 空: false, error: '' };
}

/** ★gas/現金売上.gs の journal行に組む_ の写しです（上の説明）。直すときは両方 */
function journal行に組む(語たち, 語の並び) {
  if (!語たち || !語たち.length) return '';

  // ① 1語ずつ、真ん中・高さ・向きを出します
  var 語 = [];
  for (var i = 0; i < 語たち.length; i++) {
    var w = 語たち[i];
    var v = w.角;
    if (!v || v.length < 4) continue;
    var cx = 0, cy = 0;
    for (var k = 0; k < 4; k++) { cx += (v[k].x || 0); cy += (v[k].y || 0); }
    cx /= 4; cy /= 4;
    var 幅 = Math.sqrt(Math.pow((v[1].x || 0) - (v[0].x || 0), 2) + Math.pow((v[1].y || 0) - (v[0].y || 0), 2));
    var 高 = Math.sqrt(Math.pow((v[3].x || 0) - (v[0].x || 0), 2) + Math.pow((v[3].y || 0) - (v[0].y || 0), 2));
    var 向き = Math.atan2((v[1].y || 0) - (v[0].y || 0), (v[1].x || 0) - (v[0].x || 0));
    語.push({ 字: String(w.字 || ''), cx: cx, cy: cy, 幅: 幅, 高: 高 || 1, 向き: 向き, もとの行: w.もとの行 });
  }
  if (!語.length) return '';

  // ② ざっくりした傾き。★幅のある語だけで決めます（1文字の語は向きが当てになりません）
  var 向きたち = [];
  for (var i2 = 0; i2 < 語.length; i2++) {
    if (語[i2].幅 > 語[i2].高) 向きたち.push(語[i2].向き);
  }
  向きたち.sort(function (a, b) { return a - b; });
  var θ = 向きたち.length ? 向きたち[Math.floor(向きたち.length / 2)] : 0;
  // ★横書きから大きく外れた値は使いません（読み違えた語に引っぱられないため）
  if (!(θ > -0.6 && θ < 0.6)) θ = 0;

  // ★ざっくりの傾きは、**上下の順を決めるのにだけ**使います。行を結ぶのには使いません
  var cos = Math.cos(-θ), sin = Math.sin(-θ);
  for (var i3 = 0; i3 < 語.length; i3++) {
    var g = 語[i3];
    g.x = g.cx * cos - g.cy * sin;
    g.y = g.cx * sin + g.cy * cos;
    g.長い = (g.幅 >= g.高 * 3);
    g.使った = false;
  }

  /* ★1語ずつの向きを決めます。

     ★**短い語の向きは当てになりません。**作り物の紙で、10度の紙の「客数」（2文字）が
       11.69度と出ました。1.7度ちがうと、500ピクセル先で15ピクセルずれ、行が切れます。
     ★かといって全体の傾きを当てると、**紙が丸まった紙で壊れます**（下ほど傾きが増すため）。
       実際、全体の傾きにしたら丸まりの試しが4つとも落ちました。
     ★そこで**一番近い「長い語」の向き**を借ります。近くなら、丸まっていても向きは近いからです。 */
  /* ★★短い語の向きは、**近くの長い語から借りる**のではなく、
       「高さに対する傾きの直線」に当てはめて決めます。

     ★近くの長い語から借りる形では、**紙の上の方で壊れました**。
       上の数行（組数・客数・男性…）は短い語ばかりで、一番近い長い語が
       何行も下にあり、丸まっている分だけ向きがずれて、
       **ラベルが1つ下の行の数字と組みました**（「組数 83客」）。
       これは一番たちの悪い壊れ方です。数は入るのに、中身が隣の行のものになります。
     ★丸まりは上から下へなだらかに変わるので、
       長い語の（高さ・向き）から直線を当てはめて、短い語はそこから読みます。
       長い語が3つに満たないときは、全体の傾きを使います。 */
  var 長いの = [];
  for (var i4 = 0; i4 < 語.length; i4++) if (語[i4].長い) 長いの.push(語[i4]);

  var 傾きを読む = null;
  if (長いの.length >= 3) {
    var n = 長いの.length, sy = 0, sa = 0, syy = 0, sya = 0;
    var 小 = 長いの[0].向き, 大 = 長いの[0].向き;
    for (var m = 0; m < n; m++) {
      var Y = 長いの[m].y, A = 長いの[m].向き;
      sy += Y; sa += A; syy += Y * Y; sya += Y * A;
      if (A < 小) 小 = A;
      if (A > 大) 大 = A;
    }
    var 分母 = n * syy - sy * sy;
    if (Math.abs(分母) > 1e-6) {
      var b = (n * sya - sy * sa) / 分母;
      var a = (sa - b * sy) / n;
      var ゆるみ = 5 * Math.PI / 180;      // 見た範囲から、これ以上は外へ出しません
      傾きを読む = function (Y2) {
        var v = a + b * Y2;
        if (v < 小 - ゆるみ) v = 小 - ゆるみ;
        if (v > 大 + ゆるみ) v = 大 + ゆるみ;
        return v;
      };
    }
  }

  for (var i5 = 0; i5 < 語.length; i5++) {
    var w2 = 語[i5];
    w2.角度 = w2.長い ? w2.向き : (傾きを読む ? 傾きを読む(w2.y) : θ);
  }

  /* ③ 上から順に種を決めて、右と左へ歩きます
     ★★**1つ前の語の向きで、次の語がいるはずの高さを見ます。**
       全体をまとめて真っすぐにする作りだと、紙が丸まった紙で
       「組数」と隣の行の数字が組みました（作り物の紙で出ました）。
       1歩ごとに前の語とだけ比べれば、少しずつ曲がっていてもついていけます。 */
  var 並び = 語.slice().sort(function (a, b) { return a.y - b.y; });
  var 行たち = [];
  var ゆとり = 0.6;                       // 高さの何倍まで、同じ行と見るか

  var 次を探す = function (もと, 右へ) {
    var c0 = Math.cos(もと.角度), s0 = Math.sin(もと.角度);
    var best = null, best先 = 0;
    for (var n = 0; n < 語.length; n++) {
      var c = 語[n];
      if (c.使った || c === もと) continue;
      var dx = c.cx - もと.cx, dy = c.cy - もと.cy;
      var 先 = dx * c0 + dy * s0;          // その語の向きに、どれだけ進んだか
      var 外れ = -dx * s0 + dy * c0;        // その向きから、どれだけ上下に外れたか
      if (右へ ? 先 <= 0 : 先 >= 0) continue;
      /* ★遠くを見るほど、向きのわずかな狂いが積もります。
           距離に応じて、ほんの少しだけゆとりを足します（0.015 ≒ 0.9度分）。
           行と行の間より狭く保つので、隣の行を巻き込みません */
      if (Math.abs(外れ) > もと.高 * ゆとり + Math.abs(先) * 0.015) continue;
      if (!best || Math.abs(先) < Math.abs(best先)) { best = c; best先 = 先; }
    }
    return best;
  };

  for (var s2 = 0; s2 < 並び.length; s2++) {
    var 種 = 並び[s2];
    if (種.使った) continue;
    種.使った = true;
    var 右 = [], 左 = [];
    var いま = 種;
    while (true) { var n1 = 次を探す(いま, true); if (!n1) break; n1.使った = true; 右.push(n1); いま = n1; }
    いま = 種;
    while (true) { var n2 = 次を探す(いま, false); if (!n2) break; n2.使った = true; 左.push(n2); いま = n2; }
    var 行 = 左.reverse().concat([種]).concat(右);
    var y = 0;
    for (var t = 0; t < 行.length; t++) y += 行[t].y;
    行たち.push({ y: y / 行.length, 字: 行 });
  }

  // ④ 上から順に並べて、行ごとに左から
  行たち.sort(function (a, b) { return a.y - b.y; });
  var 出 = [];
  for (var r = 0; r < 行たち.length; r++) {
    var 語列 = 行たち[r].字.slice().sort(function (a, b) { return a.x - b.x; });
    var 文 = [];
    for (var q = 0; q < 語列.length; q++) 文.push(語列[q].字);
    出.push(文.join(' '));
    if (typeof 語の並び !== 'undefined') 語の並び.push(語列);
  }
  return 出.join('\n');
}
/**
 * Cloudflare（Worker）の読み取りの約束の番号
 *
 * ★Worker の返事の `w` と見くらべます（本部の worker.js が持つ番号）。
 *   ちがっても止めません。Vision の返事が読める形ならそれを使い、読めなければ GAS の道に落とします
 *   （止めると、Worker を直した日に読み取りが全部止まるため）。
 */
const JOURNAL_WORKER_W = 1;

/**
 * 貼ってほしい 現金売上.gs の版の印
 *
 * ★この行は gas/build_paste.py が書きかえます。手で直さないでください。
 *   サーバーが返してくる印とちがっていたら、貼り直しがまだ、ということです。
 *   写真を撮ったときに、その場で画面に出します。
 */
const CASH_GAS_VERSION = '6d958ba3';

/**
 * 貼ってほしい 日報に書く.gs の版の印
 *
 * ★この行は gas/build_paste.py が書きかえます。手で直さないでください。
 * ★なぜ要るか。日報へ書く側は「見る → 確かめる → 書く → 当日総合計で検算」と
 *   守りが厚いのですが、**新しく足した書き方を古いGASが知らないとき**だけは
 *   すり抜けます。古いGASは知らない指示を黙って素通りさせ、
 *   当日総合計は合ったままなので、検算でも捕まりません。
 *   実際、計算式（=1000+2000）で書けるようにしたとき、
 *   古いGASのままだと「入れた式を次の日に書き直せない」状態になりました。
 *   そこで書く前に版を見くらべ、食いちがっていれば**書かせません**。
 */
const NIPPOU_GAS_VERSION = 'e2976d8b';

/* ------------------------------------------------------------
 *  月別の売上目標（ジャーナルの「◯月目標」の円グラフ。ko-dai さん・2026-09-26）
 *
 *  ★入れるのは**マネージだけ**です（ko-dai さんの指示・2026-09-26）。ワークスは見るだけです。
 *    ワークス（js/app.js）とマネージ（manage/js/admin.js）の両方が使うので、ここに置きます（書き写さない）。
 *  ★置き場は記録 _salesgoal/<店舗>-<年>-<月>。設定ではなく記録なのは、月ごとに増えていくものだからです。
 *  ★目標は**3段**です（ko-dai さんの指示・2026-10-01「月別の最低、予想、目標の三段階で」）。
 *    項目は low（最低）・forecast（予想）・goal（目標）。goal は 9/26 からある項目で、名前も中身もそのままです。
 *  ★記録に入れるのは**円**です。マネージで打つのは**万円**です（ko-dai さんの指示・2026-10-01「100万円なら100と入力するだけ」）。
 *    円のまま置くので、前に入れた目標もワークスの読み方もそのまま使えます。
 *  ★比べるのは**税抜**です（ko-dai さんの決め・2026-09-26）。
 *  ★**金額をこのファイルに書かないこと**（GitHub Pages で誰でも読めます）。
 * ---------------------------------------------------------- */
const SALES_GOAL_STORE = '_salesgoal';

/** 目標の3段（並びは画面に出す順。左から 最低 → 予想 → 目標） */
const JOURNAL_目標の段 = [
  { id: 'low', 名: '最低' },
  { id: 'forecast', 名: '予想' },
  { id: 'goal', 名: '目標' },
];

/** その店舗・その月の目標の入れ先（'kojare-2026-09' の形。★店舗ごとに分けます） */
function journal目標の入れ先(storeId, y, m) {
  return `${storeId}-${y}-${String(m).padStart(2, '0')}`;
}

/** その月の目標（税抜・円）。段は 'low' | 'forecast' | 'goal'（省くと goal）。入っていなければ null */
function journal目標(storeId, y, m, 段 = 'goal') {
  const rec = Store.getDay(SALES_GOAL_STORE, journal目標の入れ先(storeId, y, m));
  const v = rec && rec.items && rec.items[段] ? rec.items[段].value : null;
  const n = Number(v);
  return v !== null && v !== '' && Number.isFinite(n) && n > 0 ? Math.round(n) : null;
}

/** 円 → マネージの欄に出す万円の文字（300万円 → '300'。割り切れない古い目標は小数で出します） */
function journal目標の万円(円) {
  if (円 === null || 円 === undefined) return '';
  return (円 / 10000).toFixed(4).replace(/\.?0+$/, '');
}

/**
 * 打った目標（★万円）を円にします。読めなければ { なぜ }
 *   100 → 100万円。小数も読みます（412.5 → 412万5千円）
 *   全角・コンマ・うしろの「万」「万円」も読みます（貼ったときのため）
 *   ★空は「目標を消す」です（{ 円: null }）
 *   ★1万円より小さい数と、1億円以上の数は入れません。
 *     万円にしたので、前のくせで円のまま打つと1万倍になります（300万円のつもりで7桁を打つと300億円）。
 *     1店舗の1か月で1億円はないので、そこで止めて「万円で」と知らせます
 */
function journal目標を読む(文) {
  const 打った = toHalfWidthNumber(文);
  // ★「万」のない「円」は読みません（「300円」が300万円になるのを避けます）
  if (/\d円$/.test(打った)) return { なぜ: '万円で入れてください（100万円なら 100）' };
  const t = 打った.replace(/万円?$/, '');
  if (t === '') return { 円: null };
  if (!/^\d+(?:\.\d+)?$/.test(t)) return { なぜ: '数字で入れてください（万円）' };
  const 円 = Math.round(Number(t) * 10000);
  if (!(円 >= 10000)) return { なぜ: '1万円より小さい目標は入れられません' };
  if (円 >= 10000 * 10000) return { なぜ: '1億円以上になります。万円で入れてください（100万円なら 100）' };
  return { 円 };
}

/**
 * マネージで打った目標から、書き直す所を決めます（書くのはマネージ。ここは決めるだけ）
 *   打った … { 店舗id: { low: 欄の文字, forecast: 欄の文字, goal: 欄の文字 } }（★万円）
 *   返り   … { 直す: [[店舗id, 段, 円 | null]], まちがい: [{ id, 段, なぜ }] }
 * ★変わった所だけを返します（変わっていない所まで書くと、同期とシートの版履歴が無駄に増えます）
 * ★1つでも読めない欄があれば、マネージは**どれも保存しません**（半分だけ入るのを避けるため）
 */
function journal目標の直し(y, m, 打った) {
  const 直す = [];
  const まちがい = [];
  Object.keys(打った || {}).forEach((id) => {
    JOURNAL_目標の段.forEach(({ id: 段 }) => {
      const 文 = (打った[id] || {})[段];
      if (文 === undefined) return;              // 欄がない段は見ません
      const 読み = journal目標を読む(文);
      if (読み.なぜ) { まちがい.push({ id, 段, なぜ: 読み.なぜ }); return; }
      if (読み.円 !== journal目標(id, y, m, 段)) 直す.push([id, 段, 読み.円]);
    });
  });
  return { 直す, まちがい };
}


/* ------------------------------------------------------------
 *  日報の仕入先・人件費の並びの読み直し（マネージから頼む。ko-dai さんの指示・2026-09-27）
 *
 *  「日報から読み直すのボタンをマネージからのみ触れるようにして、現場で押されないようにしてください」
 *  ★並び（GridCache）は**端末ごと**に覚えるので、マネージで読んでも店の端末には届きません。
 *    そこでマネージは「読み直してほしい」という**印**を記録に置くだけにし（同期で店の端末に届く）、
 *    店の端末がジャーナルを開いたときに、まだ応えていない印があれば、日報から静かに読み直します（js/app.js の cashGridAuto）。
 *  ★印は時刻で比べません。端末は「どの印に応えたか」を覚え、印が変われば読み直します（端末の時計がずれていても狂わない）。
 *  ★入れ先は記録 _nippougrid/<店舗> の reload（値は頼んだ時刻の文字。中身は比べるだけで、時刻としては使いません）。
 * ---------------------------------------------------------- */
const NIPPOU_GRID_RELOAD_STORE = '_nippougrid';

/** その店舗への「読み直してほしい」の印（なければ ''） */
function journal読み直しの頼み(storeId) {
  const rec = Store.getDay(NIPPOU_GRID_RELOAD_STORE, storeId);
  const v = rec && rec.items && rec.items.reload ? rec.items.reload.value : '';
  return typeof v === 'string' ? v : '';
}

/* ------------------------------------------------------------
 *  仕入明細に出さない仕入先（マネージで店ごとに決める。ko-dai さんの指示・2026-10-12）
 *
 *  「バグるの仕入れ明細で（4つの仕入先）をアプリ上では非表示に。スプレッドシートには何もせず、バグる以外は変えない」
 *  ★**仕入先の名前を、このファイルにも js/app.js にも書きません。**実在の取引先の名前で、ここは GitHub Pages で
 *    誰でも読めます。名前はマネージの欄で入れ、記録（合言葉の内側）に置きます。
 *  ★置き場は記録 _nippougrid/<店舗> の hide（値は名前の並び）。「読み直してほしい」の印（reload）と同じ行です。
 *  ★アプリは、日報から読んだ仕入先の並びから、この名前の行を**出さないだけ**です。
 *      ・欄を出さない  ・その行は日報に書かない（打ちかけが残っていても送らない）
 *      ・日報（スプレッドシート）には何もしません。行も数もそのままです
 *      ・人件費の行は絞りません（仕入明細だけ）
 *  ★名前は、空白を取り、全角と半角をそろえてから比べます（日報の名前と1字でも違えば、消えません）。
 * ---------------------------------------------------------- */
/** 仕入先の名前を、比べる形にします（空白を取り、全角の英数字を半角に） */
function journal仕入先の名(name) {
  return toHalfWidth(String(name === null || name === undefined ? '' : name)).replace(/[\s　]/g, '');
}

/** 欄の文字（「、」「,」改行で区切る）→ 名前の並び（前後の空白を取り、重なりを除く） */
function journal出さない仕入先を読む(文) {
  const 見た = {};
  return String(文 === null || 文 === undefined ? '' : 文).split(/[、，,\n\r]+/)
    .map((x) => x.trim())
    .filter((x) => {
      const k = journal仕入先の名(x);
      if (!k || 見た[k]) return false;
      見た[k] = true;
      return true;
    });
}

/** その店舗の、仕入明細に出さない仕入先（名前の並び。なければ空） */
function journal出さない仕入先(storeId) {
  const rec = Store.getDay(NIPPOU_GRID_RELOAD_STORE, storeId);
  const v = rec && rec.items && rec.items.hide ? rec.items.hide.value : null;
  return Array.isArray(v) ? v.filter((x) => typeof x === 'string' && journal仕入先の名(x)) : [];
}

/** その仕入先を、その店舗の仕入明細に出さないか */
function journal出さない仕入先か(storeId, name) {
  const k = journal仕入先の名(name);
  return !!k && journal出さない仕入先(storeId).some((x) => journal仕入先の名(x) === k);
}

/* ------------------------------------------------------------
 *  大将へのLINEをコピー（ジャーナル。ko-dai さんの指示・2026-10-01）
 *
 *  「記録する」と「この月の現金売上」の間に、その日の税抜売上を書いた文をコピーするボタンを出す店舗。
 *  ★いまはバグるだけです（ko-dai さんの指示「バグるのみ」）。足すときは、ここに店舗idを足します。
 * ---------------------------------------------------------- */
const JOURNAL_大将LINEの店 = ['baguru'];

/* ------------------------------------------------------------
 *  レジ金の過不足（ジャーナル。ko-dai さんの指示・2026-10-01）
 *
 *  「レジ金の過不足が出たときに入力する欄」。「ジャーナルの5つを日報に書く」の上に「◯◯円 多い／不足」。
 *  ★**アプリに残すだけ**で、日報には書きません（ko-dai さんの決め・2026-10-01）。
 *  ★その月の一覧と1週間の一覧にも出します（同じく ko-dai さんの決め）。
 *  ★置き場はその日の記録（<店舗>/<日付>）の項目 __cashKabusoku。値は { 円, 向き: '多い' | '不足' }、過不足がなければ null。
 *    現金売上の記録（__cash）・書きかけ（__cashHand）とは分けます。「記録する」で固まらず、いつでも直せます。
 * ---------------------------------------------------------- */
const CASH_KABUSOKU = '__cashKabusoku';
const JOURNAL_過不足の向き = ['多い', '不足'];

/** その日の過不足（{ 円, 向き }）。なければ null */
function journal過不足(storeId, dateStr) {
  const rec = Store.getDay(storeId, dateStr);
  const v = rec && rec.items && rec.items[CASH_KABUSOKU] ? rec.items[CASH_KABUSOKU].value : null;
  if (!v || typeof v !== 'object') return null;
  const 円 = Number(v.円);
  if (!Number.isFinite(円) || 円 <= 0 || JOURNAL_過不足の向き.indexOf(v.向き) < 0) return null;
  return { 円: Math.round(円), 向き: v.向き };
}

/**
 * 打った欄と、選んだ向きから、残す値を決めます
 *   返り … { 値: { 円, 向き } | null } か、残せなければ { なぜ }
 *   ★空・0円は「過不足なし」（null）。★向きを選んでいなければ残しません（まちがった向きで残すくらいなら残さない）
 *   ★計算式（=1000+200）も読みます（他の欄と同じテンキーで打つため）。マイナスは入れず「不足」を選んでもらいます
 */
function journal過不足を読む(打った, 向き) {
  const 文 = String(打った === null || 打った === undefined ? '' : 打った).trim();
  if (文 === '') return { 値: null };
  const n = cashMinusNum(toHalfWidthNumber(文));
  if (n === null) return { なぜ: '数字で入れてください' };
  if (n < 0) return { なぜ: 'マイナスではなく、「不足」を選んでください' };
  const 円 = Math.round(n);
  if (円 === 0) return { 値: null };
  if (JOURNAL_過不足の向き.indexOf(向き) < 0) return { なぜ: '「多い」か「不足」かを選んでください' };
  return { 値: { 円, 向き } };
}

/** 一覧などに出す文（'◯,◯◯◯円多い'）。なければ '' */
function journal過不足の文(v) {
  return v ? `${v.円.toLocaleString('ja-JP')}円${v.向き}` : '';
}

/* ------------------------------------------------------------
 *  4-5) アルバイトの教育（教育マニュアル）
 *
 *  店舗ごとに、教える項目を大きなくくり（大カテゴリー）に分けて並べます。
 *  中身の形はクローズのチェック項目と同じです。
 *
 *  進み具合は「人ごと」に持ちます。記録の入れ先は  storeId/TRAIN  ひとつで、
 *  その中の項目名を  人のid::項目id  にして分けています。
 *  （こうすると Apps Script 側を直さずに、いつもの同期でそのまま配られます）
 *
 *  ★全部にチェックが入った人は、一覧から消えます（下の「終わった人」に移ります）。
 *    記録は消えないので、あとから見返せます。
 * ---------------------------------------------------------- */

/** 教育の記録の入れ先（storeId/TRAIN）。日付ではないので提出記録には出ません */
const TRAIN_KEY = 'TRAIN';

/** その人のその項目を入れておく名前 */
/**
 * ★昔の作り（1店舗を1行にまとめていたころ）のキーです。
 *   いまは使いません。前に入れたものを持ってくるときだけ使います。
 */
function trainItemKey(personId, itemId) {
  return `${personId}::${itemId}`;
}

/**
 * 教育の記録は「人ごとに1行」です（例 `chacoru/TRAIN-tp-abc1234`）。
 *
 * ★なぜ分けたか
 *   1店舗を1行にまとめていると、34項目のお店で19人目に
 *   Googleスプレッドシートの「1マス5万文字」に届きます。
 *   そこを超えるとシートへの書き込みが例外になり、
 *   教育だけでなく【全部の同期】が止まってしまいます。
 *   人ごとに分ければ1行は2,800文字ほどで頭打ちになり、二度と当たりません。
 */
function trainDayKey(personId) {
  return `${TRAIN_KEY}-${personId}`;
}

/**
 * 教える項目（★あとから足す場所★）
 *
 * section = 大カテゴリー
 *   id     : 英数字で固定（★変えると、それまでの進み具合が消えて見えます★）
 *   title  : 画面に出る見出し
 *   items  : 中の項目
 *
 * item
 *   id     : 英数字で固定（同上）
 *   label  : 画面に出る項目名
 *   hint   : 補足（省略可）
 */
const TRAIN_DEFAULT = [];

/**
 * 店舗ごとの中身。書いていない店舗は上の TRAIN_DEFAULT（＝まだ空）を使います
 *
 * ★かっこの中は、2つの項目を見分けるためのものは label に残し、
 *   ただの補足は hint（項目の下に小さく出ます）にしてあります。
 */
const TRAIN_OVERRIDES = {

  /* ===== こじゃれ ===== */
  kojare: [
    {
      id: 'kj-tr-basic',
      title: '基本ルール',
      items: [
        { id: 'kj-tr-b01', label: 'あいさつ', hint: 'おはようございます・お疲れ様です' },
        { id: 'kj-tr-b02', label: '更衣室と履物の説明' },
        { id: 'kj-tr-b03', label: 'タイムカード', hint: '出勤は15分刻み、退勤は1分刻み' },
        { id: 'kj-tr-b04', label: '手洗い' },
        { id: 'kj-tr-b05', label: 'スタッフ用の飲み物の説明', hint: '水か烏龍茶ならOK、男はストロー✗' },
        { id: 'kj-tr-b06', label: 'タバコルール' },
        { id: 'kj-tr-b07', label: '制服の再説明' },
        { id: 'kj-tr-b08', label: 'キッチン内ルール', hint: '誰かの後ろを通るときと刃物類を持っているときの声掛け' },
      ],
    },
    {
      id: 'kj-tr-hall',
      title: 'ホールの基本',
      items: [
        { id: 'kj-tr-h01', label: 'おしぼりルール' },
        { id: 'kj-tr-h02', label: '卓番説明', hint: '各席の収容人数の説明も' },
        { id: 'kj-tr-h03', label: 'トイレチェック' },
      ],
    },
    {
      id: 'kj-tr-guide',
      title: '来店退店対応',
      items: [
        { id: 'kj-tr-g01', label: '予約済みの場合' },
        { id: 'kj-tr-g02', label: '予約なしの場合' },
        { id: 'kj-tr-g03', label: '1階のご案内' },
        { id: 'kj-tr-g04', label: '2階のご案内' },
        { id: 'kj-tr-g05', label: 'ご案内後の説明（席のみ予約の場合）' },
        { id: 'kj-tr-g06', label: 'ご案内後の説明（コース予約の場合）' },
        { id: 'kj-tr-g07', label: 'お会計' },
        { id: 'kj-tr-g08', label: 'お見送り' },
      ],
    },
    {
      id: 'kj-tr-serve',
      title: '配膳',
      items: [
        { id: 'kj-tr-s01', label: 'トレンチの持ち方' },
        { id: 'kj-tr-s02', label: 'お伺い時のルール', hint: 'ノック回数、注文を受けるときの姿勢、扉開閉時の声掛け' },
        { id: 'kj-tr-s03', label: '料理、ドリンクに付けるシルバーの説明' },
        { id: 'kj-tr-s04', label: 'お済みのお皿やグラスがあったら下げる' },
        { id: 'kj-tr-s05', label: '鍋説明（単品の場合）' },
        { id: 'kj-tr-s06', label: '鍋説明（コースの場合）' },
        { id: 'kj-tr-s07', label: 'インターホンのルール' },
      ],
    },
    {
      id: 'kj-tr-bus',
      title: 'バッシング・セットの説明＆ルール',
      items: [
        { id: 'kj-tr-c01', label: 'バッシングのルール説明' },
        { id: 'kj-tr-c02', label: 'セットの説明（基本セットVer）' },
        { id: 'kj-tr-c03', label: 'セットの説明（コースVer）' },
      ],
    },
    {
      id: 'kj-tr-drink',
      title: 'ドリンク',
      items: [
        { id: 'kj-tr-d01', label: 'ドリンクの作り方' },
      ],
    },
    {
      id: 'kj-tr-wash',
      title: '洗い物',
      items: [
        { id: 'kj-tr-w01', label: '洗い物ルール' },
      ],
    },
  ],

  /* ===== ちゃこる ===== */
  chacoru: [
    {
      id: 'ch-tr-basic',
      title: '基本ルール',
      items: [
        { id: 'ch-tr-b01', label: 'あいさつ', hint: 'おはようございます・お疲れ様です' },
        { id: 'ch-tr-b02', label: '更衣室と履物の説明' },
        { id: 'ch-tr-b03', label: 'タイムカード', hint: '出勤は15分刻み、退勤は1分刻み' },
        { id: 'ch-tr-b04', label: '手洗い' },
        { id: 'ch-tr-b05', label: 'スタッフ用の飲み物の説明', hint: '水か烏龍茶ならOK、男はストロー✗' },
        { id: 'ch-tr-b06', label: 'タバコルール' },
        { id: 'ch-tr-b07', label: '制服の再説明' },
        { id: 'ch-tr-b08', label: 'キッチン内ルール', hint: '誰かの後ろを通るときと刃物類を持っているときの声掛け' },
      ],
    },
    {
      id: 'ch-tr-hall',
      title: 'ホールの基本',
      items: [
        { id: 'ch-tr-h01', label: 'おしぼりルール' },
        { id: 'ch-tr-h02', label: '卓番説明', hint: '各席の収容人数の説明も' },
        { id: 'ch-tr-h03', label: 'トイレチェック' },
      ],
    },
    {
      id: 'ch-tr-guide',
      title: '来店退店対応',
      items: [
        { id: 'ch-tr-g01', label: '予約済みの場合' },
        { id: 'ch-tr-g02', label: '予約なしの場合' },
        { id: 'ch-tr-g03', label: '1階のご案内' },
        { id: 'ch-tr-g04', label: '2階のご案内' },
        { id: 'ch-tr-g05', label: 'ご案内後の説明（席のみ予約の場合）' },
        { id: 'ch-tr-g06', label: 'ご案内後の説明（コース予約の場合）' },
        { id: 'ch-tr-g07', label: 'お会計' },
        { id: 'ch-tr-g08', label: 'お見送り' },
      ],
    },
    {
      id: 'ch-tr-serve',
      title: '配膳',
      items: [
        { id: 'ch-tr-s01', label: 'トレンチの持ち方' },
        { id: 'ch-tr-s02', label: 'お伺い時のルール', hint: 'ノック回数、注文を受けるときの姿勢、扉開閉時の声掛け' },
        { id: 'ch-tr-s03', label: '料理、ドリンクに付けるシルバーの説明' },
        { id: 'ch-tr-s04', label: 'お済みのお皿やグラスがあったら下げる' },
        { id: 'ch-tr-s05', label: '鍋説明（単品の場合）' },
        { id: 'ch-tr-s06', label: '鍋説明（コースの場合）' },
        { id: 'ch-tr-s07', label: '飲み放題注文の注意点', hint: 'ちび紙の書き方' },
        { id: 'ch-tr-s08', label: 'オーダーの取り方' },
        { id: 'ch-tr-s09', label: 'インターホンのルール' },
      ],
    },
    {
      id: 'ch-tr-bus',
      title: 'バッシング・セットの説明＆ルール',
      items: [
        { id: 'ch-tr-c01', label: 'バッシングのルール説明' },
        { id: 'ch-tr-c02', label: 'セットの説明（基本セットVer）' },
        { id: 'ch-tr-c03', label: 'セットの説明（コースVer）' },
      ],
    },
    {
      id: 'ch-tr-handy',
      title: 'ハンディー',
      items: [
        { id: 'ch-tr-y01', label: 'ハンディーの使い方' },
      ],
    },
    {
      id: 'ch-tr-drink',
      title: 'ドリンク',
      items: [
        { id: 'ch-tr-d01', label: 'ドリンクの作り方' },
      ],
    },
    {
      id: 'ch-tr-wash',
      title: '洗い物',
      items: [
        { id: 'ch-tr-w01', label: '洗い物ルール' },
      ],
    },
  ],

  /* ===== 炭まろ =====
     ちゃこると同じ中身です。「飲み放題注文の注意点」の
     （ちび紙の書き方）だけ、炭まろには付けていません */
  sumimaro: [
    {
      id: 'sm-tr-basic',
      title: '基本ルール',
      items: [
        { id: 'sm-tr-b01', label: 'あいさつ', hint: 'おはようございます・お疲れ様です' },
        { id: 'sm-tr-b02', label: '更衣室と履物の説明' },
        { id: 'sm-tr-b03', label: 'タイムカード', hint: '出勤は15分刻み、退勤は1分刻み' },
        { id: 'sm-tr-b04', label: '手洗い' },
        { id: 'sm-tr-b05', label: 'スタッフ用の飲み物の説明', hint: '水か烏龍茶ならOK、男はストロー✗' },
        { id: 'sm-tr-b06', label: 'タバコルール' },
        { id: 'sm-tr-b07', label: '制服の再説明' },
        { id: 'sm-tr-b08', label: 'キッチン内ルール', hint: '誰かの後ろを通るときと刃物類を持っているときの声掛け' },
      ],
    },
    {
      id: 'sm-tr-hall',
      title: 'ホールの基本',
      items: [
        { id: 'sm-tr-h01', label: 'おしぼりルール' },
        { id: 'sm-tr-h02', label: '卓番説明', hint: '各席の収容人数の説明も' },
        { id: 'sm-tr-h03', label: 'トイレチェック' },
      ],
    },
    {
      id: 'sm-tr-guide',
      title: '来店退店対応',
      items: [
        { id: 'sm-tr-g01', label: '予約済みの場合' },
        { id: 'sm-tr-g02', label: '予約なしの場合' },
        { id: 'sm-tr-g03', label: '1階のご案内' },
        { id: 'sm-tr-g04', label: '2階のご案内' },
        { id: 'sm-tr-g05', label: 'ご案内後の説明（席のみ予約の場合）' },
        { id: 'sm-tr-g06', label: 'ご案内後の説明（コース予約の場合）' },
        { id: 'sm-tr-g07', label: 'お会計' },
        { id: 'sm-tr-g08', label: 'お見送り' },
      ],
    },
    {
      id: 'sm-tr-serve',
      title: '配膳',
      items: [
        { id: 'sm-tr-s01', label: 'トレンチの持ち方' },
        { id: 'sm-tr-s02', label: 'お伺い時のルール', hint: 'ノック回数、注文を受けるときの姿勢、扉開閉時の声掛け' },
        { id: 'sm-tr-s03', label: '料理、ドリンクに付けるシルバーの説明' },
        { id: 'sm-tr-s04', label: 'お済みのお皿やグラスがあったら下げる' },
        { id: 'sm-tr-s05', label: '鍋説明（単品の場合）' },
        { id: 'sm-tr-s06', label: '鍋説明（コースの場合）' },
        // ★ちゃこるにある「ちび紙の書き方」は、炭まろには付けません
        { id: 'sm-tr-s07', label: '飲み放題注文の注意点' },
        { id: 'sm-tr-s08', label: 'オーダーの取り方' },
        { id: 'sm-tr-s09', label: 'インターホンのルール' },
      ],
    },
    {
      id: 'sm-tr-bus',
      title: 'バッシング・セットの説明＆ルール',
      items: [
        { id: 'sm-tr-c01', label: 'バッシングのルール説明' },
        { id: 'sm-tr-c02', label: 'セットの説明（基本セットVer）' },
        { id: 'sm-tr-c03', label: 'セットの説明（コースVer）' },
      ],
    },
    {
      id: 'sm-tr-handy',
      title: 'ハンディー',
      items: [
        { id: 'sm-tr-y01', label: 'ハンディーの使い方' },
      ],
    },
    {
      id: 'sm-tr-drink',
      title: 'ドリンク',
      items: [
        { id: 'sm-tr-d01', label: 'ドリンクの作り方' },
      ],
    },
    {
      id: 'sm-tr-wash',
      title: '洗い物',
      items: [
        { id: 'sm-tr-w01', label: '洗い物ルール' },
      ],
    },
  ],

};

/** このファイルに書いてある初期値 */
function defaultTraining(storeId) {
  return TRAIN_OVERRIDES[storeId] || TRAIN_DEFAULT;
}

/**
 * その店舗の教える項目
 *
 * ★マネージで直した内容があれば、そちらが優先されます。
 *   クローズの項目と同じ考え方です（config.js は初期値としてだけ使われます）。
 * ★やめた項目（retiredAt）は数えません。
 */
function getTraining(storeId) {
  const list = typeof Trainings !== 'undefined'
    ? Trainings.sections(storeId)
    : defaultTraining(storeId);
  return list
    .filter((sec) => !sec.retiredAt)
    .map((sec) => ({ ...sec, items: sec.items.filter((it) => !it.retiredAt) }))
    .filter((sec) => sec.items.length);
}

/** その店舗の項目の数（全部で何個か） */
function trainTotal(storeId) {
  return getTraining(storeId).reduce((n, sec) => n + sec.items.length, 0);
}

/* ------------------------------------------------------------
 *  4-6) 店舗のマニュアル（教育ページで、そのまま読めるようにしたもの）
 *
 *  紙（PDF）で配っていたマニュアルを、そのままアプリで読めるようにしたものです。
 *  教育ページの一番上にボタンが出て、押すと開きます。
 *  ★マニュアルのある店舗にだけボタンが出ます（ない店舗には何も出ません）。
 *
 *  ★なぜPDFを置かずに、画面として作り直したか
 *    PDFはタブレットやスマホだと字が小さく、アプリの外（別のタブ）で開いてしまいます。
 *    画面として持つと、スマホの幅に合わせて折り返し、暗い画面にも合い、
 *    電波がなくても読めます（アプリと一緒に端末に入るため）。
 *
 *  ★行の種類（k）。描くのは js/app.js の renderTrainManual です。
 *    どちらかにしかない種類があると、検算（test_train_manual.js）が止めます。
 *
 *      step   番号つきの手順      { k:'step', n:1, t:'…' }
 *      say    黄色。お客様に、そのまま言う言葉   { k:'say', t:['…','…'] }
 *      staff  青。スタッフ同士の声かけ           { k:'staff', t:['…'] }
 *      warn   赤。とくに重要なこと（！が付きます） { k:'warn', t:'…' }
 *      point  □。気をつけるポイント             { k:'point', t:'…' }
 *      plain  ふつうの文
 *      note   小さい字の補足
 *      h2     ● の小見出し
 *      h3     ▼ の小見出し
 *      table  2列の表            { k:'table', rows:[['左','右'], …] }
 *      group  灰色の見出しつきの囲み { k:'group', head:'…', rows:[…] }
 *      box    赤わくの囲み        { k:'box', t:'…', lines:['…'] }
 *
 *  ★文は紙のままにしてあります。画面の言葉づかいの決まり（「時」→「とき」など）とは
 *    食いちがう所がありますが、**紙と見くらべる人がいるので、直していません。**
 *    直すときは紙（PDF）も一緒に直してください（2か所に分かれると、必ずずれます）。
 * ---------------------------------------------------------- */

const TRAIN_MANUALS = {

  /* ===== バグる（ホール） ===== */
  baguru: {
    id: 'baguru-hall',
    title: 'ホールマニュアル',
    sub: 'ホールスタッフ用',
    store: '炭焼ハンバーグ バグる',
    /* 表紙の「このマニュアルの見かた」 */
    legend: [
      { k: 'say', t: 'いらっしゃいませ！！', d: '黄色 ＝ お客様に、そのまま言う言葉' },
      { k: 'staff', t: '【スタッフへ】〇〇卓行きます', d: '青 ＝ スタッフ同士の声かけ' },
      { k: 'warn', t: '必ず確認する', d: '赤 ＝ とくに重要なこと' },
      { k: 'point', t: 'ポイント', d: '□ ＝ 気をつけるポイント' },
    ],
    chapters: [

      /* ---- 1 ご案内 ---- */
      { n: 1, title: 'ご案内', sections: [
        { title: 'ご案内①', sub: 'お出迎えからお席まで', key: '元気良く・明るく・ハキハキと！！', rows: [
          { k: 'step', n: 1, t: '入口までお出迎え' },
          { k: 'say', t: ['いらっしゃいませ'] },
          { k: 'step', n: 2, t: '人数確認' },
          { k: 'say', t: ['何名様ですか？'] },
          { k: 'step', n: 3, t: '卓番ボードで空き卓確認＆入力' },
          { k: 'table', rows: [
            ['1名様', '基本C卓'],
            ['空き卓が多い時間', '2名様でもB卓'],
            ['空き卓が少ない時間', '2名様はA卓、3名様以上はB卓'],
          ] },
          { k: 'warn', t: '5名様以上は詰めて 1席か2席に分かれるか確認する' },
          { k: 'h3', t: '新規のお客様' },
          { k: 'plain', t: '卓番をタップ → 人数入力 → 直接来店' },
          { k: 'warn', t: '5名様以上で2席以上使う時 →「人数を確定してテーブルを追加する」を押す → 追加するテーブルを選択 → 来店を押す' },
          { k: 'h3', t: 'ご予約のお客様' },
          { k: 'plain', t: '右側の「今日の予約」からご来店されたお客様の名前を探す → 来店を押す' },
          { k: 'warn', t: 'ご予約のお客様のご案内で直接来店は絶対押さない' },
          { k: 'step', n: 4, t: '基本自分が先導して席まで案内' },
          { k: 'say', t: ['こちらご案内いたします'] },
          { k: 'staff', t: ['【スタッフへ】〇名様ご来店です'] },
          { k: 'step', n: 5, t: '席に着いたら腕を伸ばして、どこの席かを指し示す' },
          { k: 'say', t: ['こちらのお席をお使いください', 'お水をお持ちいたします'] },
        ] },
        { title: 'ご案内②', sub: 'お水・おしぼりとごあいさつ', key: '元気良く・明るく・ハキハキと！！', rows: [
          { k: 'step', n: 6, t: 'ご案内した席に、お水、箸、おしぼりを持っていく' },
          { k: 'warn', t: '小学生くらいまでのお子さんがいたら、お子様セットメニュー、取り皿、お子様スプーン＆フォークを持って行く' },
          { k: 'plain', t: 'トレンチは手を広げてトレンチの中心に手を置いて持つ' },
          { k: 'warn', t: '端を手で掴む持ち方はしない' },
          { k: 'step', n: 7, t: 'ごあいさつ' },
          { k: 'say', t: [
            '失礼いたします',
            '本日はご来店ありがとうございます',
            'ご注文がお決まりになりましたらボタンを押してお呼びください',
            '失礼いたします',
          ] },
          { k: 'h2', t: 'お水を出すとき' },
          { k: 'warn', t: 'B卓で奥にお水などが置けない場合は、テーブルの中心に置いても良い' },
          { k: 'warn', t: 'コップはお客様が口を付けない、下の方を持つようにする' },
        ] },
      ] },

      /* ---- 2 バッシング ---- */
      { n: 2, title: 'バッシング', sections: [
        { title: 'バッシング', sub: 'お客様が帰られたら', key: '油汚れ、メニューの順番、卓上備品の確認', rows: [
          { k: 'step', n: 1, t: 'シルバー類をナイフ・フォークとその他で分けて入れる' },
          { k: 'step', n: 2, t: '重ねられるものは重ねる' },
          { k: 'warn', t: '熱い鉄板やペレットの上には置かない' },
          { k: 'step', n: 3, t: '持てる分は一気に洗い場まで持って行く' },
          { k: 'warn', t: 'お客様、他のスタッフにぶつからないように気を付ける' },
          { k: 'warn', t: '洗い場に出すときは「お願いします」と洗い場の人にお願いする' },
          { k: 'step', n: 4, t: 'ケミガードとダスターでテーブルと椅子を綺麗に拭く' },
          { k: 'warn', t: 'テーブル、卓上にあるものは黄色' },
          { k: 'warn', t: '椅子、座布団はおしぼりで拭く' },
          { k: 'step', n: 5, t: 'メニューの順番、卓上備品の確認' },
          { k: 'warn', t: 'メニューの順番：限定メニュー → LINE → ランチメニュー（平日ランチのみ） → アサイー → グランドメニュー' },
          { k: 'step', n: 6, t: 'テーブルや椅子の下に箸やゴミなどが落ちていないか確認する' },
          { k: 'plain', t: '椅子は横一列に揃える' },
          { k: 'warn', t: '忘れものがあったら、お客様が近くにいないかまず確認する → いなければ忘れもの BOXに入れて社員に報告' },
          { k: 'step', n: 7, t: '卓番ボードで退店を押す' },
        ] },
      ] },

      /* ---- 3 説明 ---- */
      { n: 3, title: '説明', sections: [
        { title: '説明', sub: '準備から食べ方の説明まで', key: '元気良く・明るく・ハキハキと！！', rows: [
          { k: 'step', n: 1, t: 'ご飯等置いていく' },
          { k: 'group', head: 'デシャップで', rows: [
            { k: 'plain', t: '① 伝票を確認して必要なご飯、スープ、紙エプロン、ナイフ・フォーク、ソースを準備' },
            { k: 'warn', t: '量が多い、複数卓出るなどあれば他のスタッフを呼んで手伝ってもらう' },
            { k: 'plain', t: '② キッチンの人に声をかけて説明に行く' },
            { k: 'staff', t: ['【キッチンへ】〇〇説明行きます'] },
            { k: 'warn', t: '必ずキッチンの人に聞こえる大きな声ではっきりと伝える' },
          ] },
          { k: 'group', head: 'お客様の席で', rows: [
            { k: 'say', t: ['失礼いたします', '〇〇でございます・・・'] },
            { k: 'warn', t: 'ナイフ・フォークを出す時' },
            { k: 'say', t: ['粗びきハンバーグのナイフとフォークでございます'] },
            { k: 'warn', t: 'チーズかけハンバーグのソースを出す時' },
            { k: 'say', t: ['チーズかけハンバーグの〇〇ソースでございます'] },
            { k: 'h3', t: '紙エプロンを出す時' },
            { k: 'say', t: ['油が跳ねますのでお使いください'] },
            { k: 'plain', t: 'ご飯を出す時、茶碗の中に指が入らないようにする' },
            { k: 'plain', t: 'スープは必ず持ち手を持つ' },
          ] },
          { k: 'step', n: 2, t: '全部出し終わったら食べ方の説明' },
          { k: 'plain', t: '内容は説明POPに記載' },
          { k: 'step', n: 3, t: '説明が終わったら' },
          { k: 'say', t: ['失礼いたします'] },
        ] },
      ] },

      /* ---- 4 料理提供 ---- */
      { n: 4, title: '料理提供', sections: [
        { title: '料理提供', sub: '料理の出し方', key: '元気良く・明るく・ハキハキと！！', rows: [
          { k: 'step', n: 1, t: '料理を出していく' },
          { k: 'say', t: ['失礼いたします', '〇〇ハンバーグ〇個〇〇ソースのお客様'] },
          { k: 'warn', t: '伝票を見ながら合っているか確認して出す' },
          { k: 'step', n: 2, t: '料理の持ち方注意' },
          { k: 'warn', t: '商品に指が触れないように持つ' },
          { k: 'warn', t: '火傷に注意する' },
          { k: 'warn', t: '重い鉄板などは落とさないように両手で持つ' },
          { k: 'step', n: 3, t: '料理の出す向き注意' },
          { k: 'warn', t: 'ハンバーグがお客様の手前になるように' },
          { k: 'say', t: ['鉄板お熱いのでお気をつけください'] },
          { k: 'step', n: 4, t: '料理が全部出せたら' },
          { k: 'say', t: ['ご注文の品は以上でよろしいですか？'] },
          { k: 'step', n: 5, t: '伝票を伝票差しに入れて' },
          { k: 'say', t: ['失礼いたします'] },
        ] },
      ] },

      /* ---- 5 オーダー ---- */
      { n: 5, title: 'オーダー', sections: [
        { title: 'オーダー①', sub: '呼ばれたら', key: '元気良く・明るく・ハキハキと！！', rows: [
          { k: 'step', n: 1, t: '呼ばれた卓を確認' },
          { k: 'plain', t: '確認したらボタンを押して消す' },
          { k: 'say', t: ['お伺いいたします'] },
          { k: 'plain', t: '→必ず聞こえる声で' },
          { k: 'plain', t: '→他のスタッフとの被りや未対応を防ぐ' },
          { k: 'warn', t: '行けない時は声がけして必ず誰かに行ってもらう' },
          { k: 'step', n: 2, t: '呼ばれた卓に向かう' },
          { k: 'say', t: ['失礼いたします', 'ご注文をお伺いいたします'] },
        ] },
        { title: 'オーダー②', sub: '復唱と最終確認', key: '元気良く・明るく・ハキハキと！！', rows: [
          { k: 'step', n: 3, t: '注文された商品を復唱しながらハンディーで打つ' },
          { k: 'note', t: 'ハンディーの打ち方は「ハンディー操作」を見る' },
          { k: 'step', n: 4, t: '全てのオーダーが取れたら最終確認' },
          { k: 'say', t: [
            'ご注文をご確認させていただきます',
            '〇〇ハンバーグ〇個〇〇ソースがおひとつ',
            'ご飯セットの大がおひとつ・・・',
            '以上でよろしいですか？',
          ] },
          { k: 'step', n: 5, t: 'メニュー裏を見て待っていてもらう' },
          { k: 'say', t: ['メニュー裏面をご覧になってお待ちください'] },
          { k: 'warn', t: 'ランチメニュー、鉄板炭焼ハンバーグのみの注文の時は言わなくて良い' },
          { k: 'say', t: ['失礼いたします'] },
          { k: 'step', n: 6, t: 'キッチンの人に大きな声で伝える' },
          { k: 'staff', t: ['【キッチンへ】オーダー入ります'] },
        ] },
      ] },

      /* ---- 6 ハンディー操作 ---- */
      { n: 6, title: 'ハンディー操作', sections: [
        { title: 'ハンディー操作', sub: '注文の打ち方', key: '打ち間違い、個数間違い、卓番間違いがないように', rows: [
          { k: 'step', n: 1, t: '自分の名前でログイン' },
          { k: 'warn', t: '既にログインされている場合、左上 3本線からログアウトを選択し自分の名前でログインし直す' },
          { k: 'step', n: 2, t: '卓番を選択し、人数を入力' },
          { k: 'step', n: 3, t: '大カテゴリーを選択' },
          { k: 'step', n: 4, t: '注文された商品を選択' },
          { k: 'plain', t: '数字が出るまで2回タップする' },
          { k: 'plain', t: 'サブメニュー（ソース、ドレッシング、個数等）選択' },
          { k: 'step', n: 5, t: 'ソースの追加、サブメニューにないお客様からのご要望（〇〇なしなど）は' },
          { k: 'plain', t: '該当商品の3本線 → フリーテキストで入力' },
          { k: 'warn', t: 'フリーテキストで記入したことは必ずキッチンの人に口頭でも伝えホールスタッフ同士でも共有する' },
          { k: 'step', n: 6, t: '右下のカートマークを押す' },
          { k: 'step', n: 7, t: '矢印を右にスライド' },
        ] },
        { title: '注意点・確認事項', sub: '注文を受けるとき', rows: [
          { k: 'h2', t: '先出し・後出し' },
          { k: 'h3', t: 'ドリンク類' },
          { k: 'say', t: ['お先にお持ちしてもよろしいですか？'] },
          { k: 'h3', t: 'オールフリー' },
          { k: 'say', t: ['グラスはおひとつでよろしいですか？'] },
          { k: 'plain', t: 'シェアされるお客様もいる' },
          { k: 'h3', t: 'デザート類' },
          { k: 'say', t: ['食後でよろしいですか？'] },
          { k: 'h2', t: 'よく焼き粗びき' },
          { k: 'say', t: ['完全に火を通すことはできず、', 'お肉が固くなってしまいますが', 'よろしいですか？'] },
          { k: 'plain', t: '→必ず確認すること' },
          { k: 'h2', t: 'テイクアウトを注文されたら' },
          { k: 'say', t: ['テイクアウトの品はいつ頃お持ちいたしますか'] },
          { k: 'plain', t: '→いつ出すかで調理の開始タイミングが変わる' },
        ] },
      ] },

      /* ---- 7 焼石交換・リゾットチーズ・調味料 ---- */
      { n: 7, title: '焼石交換・リゾットチーズ・調味料', sections: [
        { title: '焼石交換', sub: 'キッチンにお願いする', rows: [
          { k: 'step', n: 1, t: 'キッチンの人に伝える' },
          { k: 'staff', t: ['【キッチンへ】ホッペ（必要な個数）お願いします'] },
          { k: 'warn', t: 'なるべくワン、ツーなど数字は英語で伝える' },
          { k: 'plain', t: '→1個、2個よりワン、ツーの方がキッチンで聞き取りやすい' },
          { k: 'step', n: 2, t: '伝えたらデシャップにある紙に卓番と必要な個数を記入する' },
        ] },
        { title: 'リゾットチーズ', sub: 'キッチンにお願いする', rows: [
          { k: 'step', n: 1, t: 'キッチンの人に伝える' },
          { k: 'staff', t: ['【キッチンへ】チーズ（必要な個数）お願いします'] },
          { k: 'warn', t: 'なるべくワン、ツーなど数字は英語で伝える' },
          { k: 'plain', t: '→1個、2個よりワン、ツーの方がキッチンで聞き取りやすい' },
          { k: 'step', n: 2, t: '伝えたらデシャップにある紙に卓番と必要な個数を記入する' },
          { k: 'note', t: 'ご飯のおかわりなどもあれば一緒に記入する' },
        ] },
        { title: '調味料', sub: '岩塩・ブラックペッパーなど', rows: [
          { k: 'point', t: '岩塩・ブラックペッパー・ガーリックチップは、デシャップ右下に基本的に置いてあるので、言われたものを持っていく' },
          { k: 'point', t: 'ガーリックチップはラップがしてあるので、ラップを取って持っていく' },
          { k: 'warn', t: 'バッシングして戻す時は、しっかり拭いてベタついていない状態で戻す' },
        ] },
      ] },

      /* ---- 8 営業中注意すること ---- */
      { n: 8, title: '営業中注意すること', sections: [
        { title: '営業中の基本', sub: 'いつも意識すること', key: 'ホールは接客態度が命！良くも悪くもホールでお店の印象が決まる', rows: [
          { k: 'warn', t: '料理提供最優先' },
          { k: 'point', t: 'ご案内、お伺いにすぐに行く' },
          { k: 'point', t: '明るい声・表情、笑顔で接客する' },
          { k: 'point', t: 'オーダー時、説明時は、しゃがんでお客様の目線に合わせる' },
          { k: 'point', t: 'ミスがあれば丁寧に謝る' },
          { k: 'note', t: '対応できないものは、すぐに社員を呼ぶ' },
          { k: 'point', t: '返事をしっかりする' },
          { k: 'note', t: 'いるのかいないのか、聞こえているのかいないのか分からないときが多い' },
          { k: 'point', t: 'お冷のラウンドをする' },
          { k: 'point', t: '隅々まで綺麗にする' },
        ] },
        { title: 'お客様はしっかり見ている', sub: '喋り声・行動', key: '喋り声は10倍うるさく、行動は 10倍見られていると思う', rows: [
          { k: 'plain', t: 'お客様は、見ていないようでしっかり見ている' },
          { k: 'box', t: 'こうならないようにする', lines: [
            'ホールで、ただ立って喋っているだけ',
            'キッチンで、目に付かないから喋っているだけ',
            'ホールの子が洗い物をしているのに、キッチンの子は手伝わずに喋っているだけ',
          ] },
          { k: 'warn', t: '喋っている声は、自分たちが思っている 10倍うるさいと思う' },
          { k: 'warn', t: '自分たちの行動は、自分たちが思っている 10倍見られていると思う' },
        ] },
        { title: '声出し・声掛け', sub: '営業中に徹底する', key: '倍のボリューム、2トーン高く！', rows: [
          { k: 'say', t: ['いらっしゃいませ', 'ありがとうございます'] },
          { k: 'plain', t: 'できて当然の接客だが、明るく元気に言えている人はごく一部' },
          { k: 'point', t: '声を出せばいいのではなく、元気よく明るい声で、笑顔で言うことを意識する' },
          { k: 'warn', t: 'いつもの倍のボリューム、 2トーン高く言う' },
          { k: 'h2', t: 'スタッフ間の声掛け' },
          { k: 'staff', t: [
            '【スタッフへ】お車〇〇台です',
            '〇〇名様ご来店です',
            'お伺いします',
            '〇〇お願いします',
            'お米が少ないです',
          ] },
          { k: 'plain', t: 'これらは、さらにできている印象が少ない' },
          { k: 'warn', t: 'スタッフ間の声掛け・連携は絶対に必要。できないだけでお客様に迷惑がかかることもある' },
        ] },
        { title: 'コミュニケーション', sub: 'スタッフ同士', key: '無理なときは声を掛けて、誰かにお願いする', rows: [
          { k: 'point', t: '人によって合う合わないはあっても、仕事では最低限ちゃんとコミュニケーションを取る' },
          { k: 'point', t: 'お伺い、レジに行けるのか、ホール同士でコミュニケーションを取り、お客様にも他スタッフにも迷惑がかからないようにする' },
          { k: 'warn', t: '特にホールが混んでいるときは、ホールに出た方がいいのか分からないことが多い。しっかり声掛けして、無理なら誰かにお願いする' },
          { k: 'point', t: 'キッチンとの連携をしっかりする' },
          { k: 'note', t: 'ペレットやチーズが聞こえていないことがある' },
        ] },
        { title: 'バッシングのとき', sub: 'ゴミ・小物・テーブル下', rows: [
          { k: 'point', t: '紙エプロンやおしぼりなど、ホールで捨てられるゴミはホールで捨てる' },
          { k: 'note', t: '洗い物と一緒に出さない' },
          { k: 'warn', t: '捨てる際は、スプーンなど小物も一緒に捨てていないか必ず確認する' },
          { k: 'point', t: '紙エプロンやおしぼりで使っていないものは、捨てずに元の場所に戻して再利用する' },
          { k: 'point', t: '細かな汚れや、テーブル下・荷物カゴまで確認する' },
          { k: 'note', t: '特にC卓のカゴが散らかっていることが多い' },
          { k: 'warn', t: 'ガーリックチップを下げたら、必ず蓋を拭いてから戻す' },
        ] },
        { title: 'トイレチェック', sub: '最低1時間に1回', key: '最低1時間に1回はトイレチェックに行く', rows: [
          { k: 'h2', t: 'やること' },
          { k: 'point', t: 'トイレットペーパーの三角折り' },
          { k: 'point', t: 'ハンドソープなど備品系の残量チェック' },
          { k: 'point', t: '汚いところがあれば綺麗にする' },
          { k: 'point', t: '手洗い場周りを綺麗にする' },
          { k: 'note', t: '水でびちゃびちゃになっていないか' },
          { k: 'point', t: '水道が出しっぱなしになっていないかチェック' },
          { k: 'point', t: 'ゴミを捨てる' },
          { k: 'warn', t: '1時間経っていなくても、自分がトイレに行った時もやる' },
          { k: 'plain', t: 'やったときは社員に報告する' },
        ] },
        { title: 'スープの温め方', sub: 'ホールでは加熱しない', key: 'ホールでは加熱しない（デシャップでの 1時間に1回の加熱は廃止）', rows: [
          { k: 'step', n: 1, t: 'スープはホールに約3L、それ以外はキッチンに置いておく' },
          { k: 'step', n: 2, t: '30分に1回、残量をチェックする' },
          { k: 'note', t: 'スープタイマーは30分' },
          { k: 'step', n: 3, t: '少ない・ぬるいときは、キッチンの人に雪平で加熱してもらう' },
        ] },
        { title: '異常があったら', sub: '機械・備品・食器', key: '細かいことでも、すぐに社員に報告する', rows: [
          { k: 'plain', t: '機械が不調、物が壊れた、食器が割れたなど、細かいことでもいいので、すぐに社員に報告する' },
          { k: 'warn', t: '不注意で壊すことはしない' },
          { k: 'plain', t: '経年劣化で仕方がないことや、どうしようもなく壊れてしまうものもあるので、まずは報告をしっかりする' },
        ] },
        { title: '水道・ガス・電気', sub: '無駄を出さない', rows: [
          { k: 'point', t: '水を多く出しながら洗い物をしない' },
          { k: 'point', t: '必要ないときはガスや電気を切る' },
        ] },
      ] },

    ],
  },

};

/** その店舗のマニュアル（なければ null） */
function trainManual(storeId) {
  return TRAIN_MANUALS[storeId] || null;
}

/* ------------------------------------------------------------
 *  5) 業務の一覧（★ページを増やす場所★）
 *
 *  アプリは「店舗を選ぶ → 業務を選ぶ → その画面」の3段です。
 *  新しい業務のページを足すときは、ここに1つ足してください。
 *
 *    id    : 画面の名前。URL（#/店舗/ここ/…）にも使います
 *    name  : 業務選択画面と見出しに出る名前
 *    sub   : その下に出る短い説明
 *    icon  : カードに出す絵文字（店舗カードのロゴにあたる場所）
 *    when  : 省略可。false を返すと一覧に出しません
 *
 *  「その店舗のいまの状況」を業務選択画面に出すため、
 *  status(storeId) は app.js の taskStatus() が担当します。
 * ---------------------------------------------------------- */

/* ------------------------------------------------------------
 *  4-3) 立替金（買い出しなどを現金で立て替えたとき）
 *
 *  お店に紐づかない話なので、店舗ではなく「月」でまとめます。
 *  記録の入れ先は  _expense/2026-08  のような形です。
 *  （店舗idの場所に _expense を置いているだけで、仕組みは他と同じ。
 *    日付の形ではないので、提出記録シートには出ません）
 *
 *  1件分の中身
 *    d       : 支払った日（'YYYY-MM-DD'）
 *    by      : 立て替えた人
 *    label   : 支払い項目
 *    yen     : 金額
 *    receipt : 領収書があるか（true / false）
 *
 *  「精算済み（現金を渡した）」は  paid:名前  という項目で持ちます。
 * ---------------------------------------------------------- */
/* ------------------------------------------------------------
 *  スプレッドシートの1マスに入る文字数
 *
 *  ★`gas/コード.gs` の `CELL_MAX` / `CELL_SOFT` と**同じ数**です。
 *    片方だけ変えないでください。**`test_gas_fields.py` が見張っています。**
 *  ★超えると、その1件は**書けません**（他の記録は無事です）。
 *    4万文字で先に知らせて、あふれる前に手を打てるようにしています。
 * ---------------------------------------------------------- */
/* ------------------------------------------------------------
 *  管理用PINが要る設定
 *
 *  ★`gas/コード.gs` の `ADMIN_SETTINGS` と**同じ並び**です。
 *    片方だけ変えないでください。**`test_gas_fields.py` が見張っています。**
 *
 *  ★これがずれると、**同期がずっと赤いまま**になります。
 *    現場のアプリ（管理用PINを持たない）がこの設定を送ると、GASは
 *    `need_admin` で断ります。アプリは送信箱から取り除けず、**同じものを
 *    送り続けて、以降の記録が全部止まります。**
 *    2026-09-07、GAS側に3つ足したのにこちら側を足しておらず、
 *    実際にそうなりました（`shiftStaff` `salesTargets` `shiftMemoTags`）。
 * ---------------------------------------------------------- */
const ADMIN_SETTINGS = ['checklists', 'weeklies', 'anytimes', 'staffList', 'closedDows',
  'staffAccounts', 'staffCodeRequired',
  'salesTargets', 'shiftMemoTags'];

/* ------------------------------------------------------------
 *  管理用PINが要る「記録の直し方」（op の種類）
 *
 *  ★`ADMIN_SETTINGS` は**設定**の一覧ですが、こちらは**記録に当てる op** です。
 *    `cloudflare/worker.js` の `管理が要る()` と `gas/コード.gs` の `needsAdmin_` が
 *    **同じ種類**を断ります。3か所がずれると、下のどちらかが起きます。
 *      ・サーバーが断るのにアプリが捨て方を知らない → **送信箱が永久に詰まります**
 *      ・アプリが捨てるのにサーバーは通す → 直したのに元に戻ります
 *
 *  ★2026-09-23、`voiceReply` を管理だけにしたとき、**ここへ足し忘れました。**
 *    管理でない人がご意見に返事を書くと、その端末の送信箱が**黙って止まります**
 *    （クローズのチェックも一緒に止まります）。シフトの分野が見つけました。
 *    → `test_op_kinds.py` が3か所を見くらべます。
 * ---------------------------------------------------------- */
const ADMIN_OP_KINDS = ['voiceReply'];

/** op の種類の、画面に出す呼び名 */
const OP_KIND_NAMES = { voiceReply: 'ご意見の返事' };
// ★`shiftStaff`（シフトの名簿）は、2026-09-07 に**わざと外しました。**
//   ko-dai さんの判断で、**各店長の端末から名簿を直せるようにする**ためです。
//   緩むところ（ふつうのPINで名前も番号も書ける）を先に数えて伝えたうえでの決定です。
//   ★**戻すときは、使い方2冊（ワークス6章・マイン2章）の名簿の説明も戻します（マニュアルの分野へ知らせてください）。**
//     外れているあいだ `shiftRosterNeedsAdmin()` は偽で、**赤い警告は出ません**。
//     戻すと警告も戻ります。説明がないと、店長は赤い帯の意味が分かりません。
//     ★戻す人が**必ず目にするのは、ここのコメントだけ**です（2026-09-24、マニュアルの分野の願い）。
//   ★戻すときは `gas/コード.gs` と**同時に**。片方だけだと同期が止まります。

const CELL_MAX = 50000;
const CELL_SOFT = 40000;

const EXPENSE_STORE = '_expense';

/**
 * 支払い項目の選び方
 *   id    : 記録に残す種類
 *   name  : ボタンに出る文字
 *   store : true … どの店舗かを選ぶ
 *   people: true … 何人かを入れる（キャッチ用）
 *   who   : true … 誰に渡したかを選ぶ（キャッチ用）
 *   free  : true … 内容を自由に書く
 */
const EXPENSE_KINDS = [
  { id: 'parking', name: '駐車場代' },
  { id: 'buy',     name: '買い出し',   store: true },
  // who … 誰に渡したかを選ぶ（キャッチだけ）
  { id: 'catch',   name: 'キャッチ',   store: true, people: true, who: true },
  { id: 'change',  name: '両替手数料' },
  { id: 'other',   name: 'その他',     free: true },
];

function getExpenseKind(id) {
  return EXPENSE_KINDS.find((k) => k.id === id) || null;
}

/**
 * 一覧に出る名前を組み立てる
 *   買い出し＋こじゃれ        → 買い出し（こじゃれ）
 *   キャッチ＋こじゃれ＋46人  → こじゃれキャッチ 46名
 */
function expenseLabelOf(kindId, storeId, people, free) {
  const kind = getExpenseKind(kindId);
  if (!kind) return (free || '').trim();
  if (kind.free) return (free || '').trim();
  const store = storeId ? getStore(storeId).name : '';
  if (kind.people) return `${store}キャッチ ${people || 0}名`;
  if (kind.store) return `${kind.name}（${store}）`;
  return kind.name;
}

/** その月の記録の入れ先（'2026-08' → _expense/2026-08） */
function expenseMonthKey(y, m) {
  return `${y}-${String(m).padStart(2, '0')}`;
}

/** 精算済みの印を入れる項目名 */
function expensePaidKey(name) {
  return `paid:${name}`;
}

/* ------------------------------------------------------------
 *  精算履歴（スプレッドシートの1枚目にあたる表）
 *
 *  その月分をまとめて会社の口座から払った、という記録です。
 *  人ごとの「精算」とは別物で、こちらは経理担当だけが触ります。
 *
 *  入れ先は、その月の記録の中に1つだけ置く settle という項目です。
 *      _expense/2026-01 の items['settle'] = { d: 精算日, label: 出金口座 }
 *  金額は持ちません。その月の記録から毎回そのまま計算します
 *  （スプレッドシートで ='1月'!C17 と参照していたのと同じ考え方）。
 * ---------------------------------------------------------- */
const SETTLE_KEY = 'settle';

/**
 * 精算履歴のページを出すか
 *
 * ★いまは false（どのアプリにも出しません）。
 *   精算の記録はスプレッドシート側で付ける形にしたためです。
 *
 * **記録そのものは消していません。** `_expense/YYYY-MM` の
 * `items['settle']` はそのまま残っていて、同期でも運ばれ続けます。
 * この1行を true に戻せば、入っている分がそのまま画面に出ます。
 */
const SETTLE_PAGE_ON = false;

/** 出金口座のボタンに出る候補。ここにない口座は自由に書けます */
const SETTLE_ACCOUNTS = ['GMO支払い用'];

/**
 * キャッチをやっている店舗
 * ここに書いた順で、キャッチ集計の表に並びます（0人の月でも行は出ます）。
 * 書いていない店舗でも、記録があればその下に足して出します。
 */
const CATCH_STORES = ['kojare', 'sumimaro', 'chacoru', 'popo', 'oiden', 'maito'];

/**
 * キャッチだけで使う行き先
 *
 * ★ STORES には入れません。入れてしまうと、店舗タブ・クローズ・週間掃除・
 *   会議資料など、お店として動かしている画面全部に出てしまいます。
 *   ここはキャッチの店舗選びと、キャッチ集計にだけ出ます。
 *
 * お店としても使うようになったら、STORES へ移してください
 * （そのときは色・ロゴ・定休日・確認項目もいります）。
 */
const CATCH_ONLY_STORES = [
  // 白文字を載せるので、明るすぎない色にしています。
  // お店（赤〜茶の暖色）とは別のものだと分かるよう、青みにしてあります
  //
  // ★2026-10-16 に保留（off: true）を外しました（ko-dai さんの指示）。
  //   立て替えの記録で選べるのは、**キャッチのときで、マネージで登録した人が立て替えたときだけ**です（catchOnlyPayers）。
  //   選んだときは「渡した相手」を入れません。キャッチ集計とランキングには「まいと」の名前で出ます（catchWhoName）。
  //   また隠すときは、この行に  off: true,  を足すだけです。
  { id: 'maito', name: 'まいと', short: 'まいと', color: '#4a6580' },
];

/**
 * 全部の行き先（保留中のものも入っています）
 *
 * ★名前や色を引くためのものです。保留中のものも残してあるのは、
 *   もし記録が入っていたときに、名前が引けずに よその店舗の名前で
 *   出てしまうのを防ぐためです（getStore は見つからないと1つ目を返します）。
 */
function allStores() {
  return STORES.concat(CATCH_ONLY_STORES);
}

/** 画面で「選べるもの」として出す行き先（保留中のものは出しません） */
function pickableStores() {
  return allStores().filter((s) => !s.off);
}

/** キャッチ集計の表と、ランキングのしぼり込みに出す店舗（保留中のものは出しません） */
function catchStoreIds() {
  return CATCH_STORES.filter((id) => !getStore(id).off);
}

/** キャッチだけの行き先（まいと）か */
function isCatchOnlyStore(storeId) {
  return CATCH_ONLY_STORES.some((s) => s.id === storeId);
}

/**
 * キャッチだけの行き先（まいと）を選べる「立て替えた人」の入れ先（設定 catchStaff の中のキー）
 *
 * ★2026-10-16、ko-dai さんの指示：まいとは、決まった人が立て替えたキャッチのときだけ選べます。
 *   **人の名前はこのファイルに書きません**（公開されます）。マネージの「キャッチの渡した相手」で登録し、
 *   設定 catchStaff の中に `by:店舗id` のキーで入ります。渡した相手の一覧（`店舗id` のキー）とは別のキーです
 *   （CatchStaff.list は店舗idのキーしか読まないので、渡した相手に混ざりません）。
 */
function catchOnlyPayerKey(storeId) {
  return `by:${storeId}`;
}

/** その行き先（まいと）を選べる立て替えた人。登録がなければ空（＝誰のときも出ません） */
function catchOnlyPayers(storeId) {
  const map = (typeof CatchStaff !== 'undefined') ? CatchStaff.all() : {};
  return ((map && map[catchOnlyPayerKey(storeId)]) || []).slice();
}

/**
 * キャッチの「名前」（ランキングと明細に出す名前。分からなければ空）
 *
 * ★まいと（キャッチだけの行き先）には渡した相手がいないので、行き先の名前（まいと）を出します。
 *   記録には who を入れません（作り物の名前を記録に残さないため）。
 */
function catchWhoName(e) {
  const who = String((e && e.who) || '').trim();
  if (who) return who;
  if (e && isCatchOnlyStore(e.store)) return getStore(e.store).name;
  return '';
}

/**
 * 「渡した相手」を入れてもらう開始日
 *
 * これより前の分は、人数と金額だけで記録できます（欄そのものを出しません）。
 * 誰に渡したかを控えていなかった月に必須の欄を出しても、手が止まるだけだからです。
 *
 * ★ここを動かせば、画面の出し入れも、保存のときの確かめも、
 *   入力画面に出る「◯月までの分は…」の一文も、全部ついてきます。
 *   月の名前を他の場所に書かないこと（片方だけ古いまま残ります）。
 *
 * 2026-09-16：9月1日から10月1日へ動かしました。
 *   9月は表（支払い金額管理表）でも記録していて、そちらに相手の列がないため、
 *   アプリだけ必須にすると入れられない人が出ます。
 */
const CATCH_WHO_FROM = '2026-10-01';

/** その日の記録で「渡した相手」を入れるか */
function catchWhoNeeded(dateStr) {
  return (dateStr || '') >= CATCH_WHO_FROM;
}

/** 入力画面に出す一文。開始日から作るので、日を動かせば文も付いてきます */
function catchWhoNoteText() {
  const [y, m] = CATCH_WHO_FROM.split('-').map(Number);
  const last = m === 1 ? `${y - 1}年12` : `${m - 1}`;   // 開始月の1つ前
  return `${last}月までの分は、<b>渡した相手を入れずに</b>記録できます。`;
}

/**
 * キャッチをしてくれるアルバイトの名前（初期値）
 *
 * 現金支払い管理表で「キャッチ」を選んだときに、
 * 「誰に渡したか」のプルダウンに並びます。全店舗で共通です。
 * ★中身はマネージの「キャッチをする人」で登録します（ここは空のままでOK）。
 */
const CATCH_STAFF = {};   // { 店舗id: ['名前', …] }。マネージで登録します

/** プルダウンで、リストにない人を書くときの目印 */
const CATCH_OTHER = '__other__';

/* ------------------------------------------------------------
 *  会議資料の議事録
 *
 *  その月の議題を、1つずつ記録として入れます。
 *      _meeting/2026-06 の items['n001'] = { text: '見出し\n中身\n中身', seq: 0 }
 *  1行目が見出し、2行目からがその中身です（もとのスプレッドシートで
 *  1つのセルに改行を入れて書いていたのと同じ形にしてあります）。
 *
 *  ★入れ先が日付の形（YYYY-MM-DD）ではないので、クローズの提出記録シートには
 *    出ません。Apps Script（バックエンド）を直さなくても、そのまま同期に乗ります
 *    （現金支払い管理表・配達記録と同じ手です）。
 * ---------------------------------------------------------- */
const MEETING_STORE = '_meeting';

/**
 * 会議資料の1店舗分の数字の並び
 *
 * ★もとは `js/meeting-data.js` にありましたが、**ここへ移しました**（2026年9月5日）。
 *   あちらは会社の売上・原価・人件費が入っていて公開から外すファイルです。
 *   `js/app.js` は `MEETING_FIELDS` を `typeof` の守りなしに5か所で使っているので、
 *   置いたままだと、外した瞬間に会議資料の画面が例外で落ちます。
 */
const MEETING_FIELDS = ['inc', 'ex', 'guests', 'cost', 'labor', 'katch', 'katchPeople',
  'gas', 'water', 'power', 'gasUse', 'waterUse', 'powerUse',
  // ★電気使用量の「下」（2026-10-01）。スプレッドシートは電気使用量だけ1店舗に上下2つ入ります。
  //   **必ず一番うしろに足すこと。**`js/meeting-data.js` は並びの番号で数字を持っているので、
  //   途中に入れると、それより後ろの項目が全部1つずつずれます
  'powerUse2',
  // ★社員の人件費（当月累計）。日報の「まとめ」の G29（2026-10-01）。
  //   「アルバイトのみ」＝ 人件費（labor）− 社員（laborStaff）を出すために読みます
  'laborStaff'];

/** 取り込んだ議事メモを、その月分は記録として書き写しずみ、という印 */
const MEETING_SEED_KEY = 'seeded';

/**
 * 会議資料の数字を記録へ写した印（1か月に1つ）
 *
 * ★`js/meeting-data.js` は GitHub Pages で誰でも読めます。会社の売上・原価・
 *   人件費が店舗別・月別に出てしまうので、公開から外します。
 *   ただし外すと画面から消えるので、先に記録へ写します。
 */
const MEETING_MOVED_KEY = 'moved';

/** その月の議事録の入れ先（'2026-06' → _meeting/2026-06） */
function meetingMonthKey(y, m) {
  return `${y}-${String(m).padStart(2, '0')}`;
}

/* ------------------------------------------------------------
 *  シフト
 *
 *  半月分（1〜15日／16日〜末日）を1つのまとまりとして扱います。
 *  今のスプレッドシートの1シートと同じ区切りです。
 *
 *  入れ先は  _shift/baguru-2026-09-1  のような形です。
 *  （店舗idの場所に _shift を置き、そのうしろに「店舗-年-月-前半1/後半2」を
 *    つなげています。日付の形ではないので提出記録シートには出ず、
 *    バックエンドを直さずに同期へ乗ります。現金支払い管理表と同じ手です）
 *
 *  1つの入れ先に、3種類のものが入ります。
 *
 *    w:なまえ1     … 出してもらった希望
 *        { days: { '2026-09-03': [{ s: 'dinner', t: '18.5' }], … },
 *          note: '連絡ごと', sentAt: 出した日時 }
 *        s は 'open' 'full' 'lunch' 'dinner' のどれかです
 *
 *    d:2026-09-03  … 組んだ結果（1日分）
 *        { open:   [{ n: 'なまえ1', t: ''     }],
 *          lunch:  [{ n: 'なまえ2', t: '11.5' }, { n: 'なまえ3', t: '11', f: true }],
 *          dinner: [{ n: 'なまえ4', t: '18'   }],
 *          memo: '社員1休み' }
 *        f: true     … F（通し）。ランチの枠にだけ入り、灰色で出ます
 *        early: true … 早上がり（Fで入れているが、早めに帰す人）。橙のふちで出ます
 *                      ★こじゃれ・炭まろ・ちゃこる・おいでんテラスでは使いません（→ shiftUsesEarly）
 *        patty       … その日の「パティ」の枠（'lunch' か 'dinner'）。
 *                      その枠全部が桃色のふちで囲まれます
 *
 *    phase         … その半月がどこまで進んだか
 *        { v: 'open' | 'built', at: 日時, by: 名前 }
 *        なし   … まだ募集していない（アルバイトには出ません）
 *        open   … 募集中（アルバイトが出せます）
 *        built  … 確定ずみ（もう出せません）
 *
 * ---------------------------------------------------------- */
const SHIFT_STORE = '_shift';

/**
 * シフトを組む店舗。ここに書いた店舗にだけ「シフト」の業務が出ます
 *
 * ★6店舗そろいました（2026-09-07）。枠は店舗ごとに違います。
 *     バグる … 立ち上げ／ランチ／ディナー（F あり）
 *     popo   … 出勤〜退勤の時刻を入れる（枠を選ばない）
 *     他の4店舗 … 仕込み／営業（→ SHIFT_SLOTS_STORES）
 * ★名簿はマネージの「シフトに入る人」で店舗ごとに登録します。
 *   ここに足しただけでは、まだ誰も番号を持っていません。
 * ★足してもアルバイトには出ません。こちらが「募集をはじめる」を
 *   押したときだけ、その半月が提出ページに出ます。
 */
const SHIFT_STORES = ['kojare', 'sumimaro', 'chacoru', 'baguru', 'popo', 'oiden'];

/**
 * 時間帯（枠）
 *
 *   id    : 記録に残す名前（★変えると過去の分が読めなくなります）
 *   name  : 画面に出る名前。今のシフト表と同じ書き方です
 *   hint  : 提出ページに出す説明。何時から何時までかを書きます
 *   start : 既定の開始時刻。この時刻の人は、表に時刻を書きません。
 *           空にすると、その枠は必ず時刻を書きます（今のDinnerがこれです）
 *   times : 選べる開始時刻。空なら時刻を選ばせません（今のOpenがこれです）
 *
 *  時刻は '17' = 17時、'17.5' = 17時半 の書き方です。
 *
 *  ★ここに書いてあるのは**初めの形**だけです。
 *    実際に使う枠は、**マネージの「シフトの枠と時刻」で店舗ごとに直せます**
 *    （定休日や名簿と同じで、コードを直さなくても変えられます）。
 *    読むときは必ず shiftSlotsOf(店舗id) を通してください。
 *
 *  ★id だけは直せません。記録に残るのは id なので、変えると
 *    過去に組んだ分が読めなくなります。画面に出る名前（name）は自由です。
 *    例）夜だけのお店は open を「仕込み」、dinner を「営業」と呼び、
 *        lunch を使わない設定にします。記録の形は変わりません。
 */
const SHIFT_SLOTS_DEFAULT = [
  {
    // ★説明に時刻を書き写しません。時刻は下の pick から自動で出ます
    //   （書き写すと、マネージで時刻を直したときに説明だけ古く残ります）
    id: 'open', name: '立ち上げ', hint: '開店の準備から',
    // 9:00〜10:30 を15分ごと。普段は10:00です。
    // ★askTime: false … 提出ページでは時刻を選ばせません。
    //   立ち上げはいつも10:00で、前後にずらすのはこちらの都合だからです
    times: ['9', '9.25', '9.5', '9.75', '10', '10.25', '10.5'], pick: '10',
    askTime: false,
  },
  { id: 'lunch',  name: 'ランチ',   hint: 'お昼の営業',
    times: ['11', '11.5', '12'], pick: '11' },
  { id: 'dinner', name: 'ディナー', hint: '夜の営業（ラストまで）',
    times: ['17', '17.5', '18', '18.5', '19'], pick: '17' },
];

/**
 * 店舗ごとの「初めの形」（コードに書いておく分）
 *
 *  形は下の `_shiftset`（マネージで直す分）と**まったく同じ**です。
 *  重ねる順は  SHIFT_SLOTS_DEFAULT → ここ → マネージで直した分  です。
 *  ですから、ここに書いた店舗も**あとからマネージで自由に変えられます**。
 *
 *  ★こじゃれ・炭まろ・ちゃこる・おいでんは「仕込み／営業」の2つです
 *    （2026-09-07 に ko-dai の指示）。ランチの枠は使いません。
 *    id は open / dinner のままです。**id は記録に残るので変えません。**
 *    画面に出る名前だけ「仕込み」「営業」にしています。
 *  ★バグると popo はここに書きません。今までのままです。
 */
const SHIFT_SLOTS_2 = {
  // 仕込み … 時刻は聞きません（open は askTime: false）。
  //          そのまま営業まで続けて入る人が多いので、押すと営業も一緒に入ります
  //          （→ shiftAfterOpen）
  // ★時刻は `every`（はじめ〜おわり・きざみ）で持ちます（2026-09-18、ko-dai さんの指示）。
  //   仕込み 12:00〜16:00 を30分おき、営業 17:00〜22:00 を15分おき。
  //   `every` がある枠は、**時と分を別々に回して選ぶ**（→ shiftWheel）、
  //   **普段の時刻を持たない**（→ shiftDefaultTime は空）、の2つが変わります。
  //   バグると popo は今までどおり（ボタンで選ぶ・普段の時刻あり）。
  'slot:open':   { name: '仕込み', hint: '仕込みから入る', every: { from: '12', to: '16', step: 0.5 } },
  // ランチの枠は使いません。F（通し）も、ランチがないので出ません
  //  （→ shiftWishSlots）
  'slot:lunch':  { use: false },
  'slot:dinner': { name: '営業',   hint: '営業から入る', every: { from: '17', to: '22', step: 0.25 } },
};

/**
 * `every`（はじめ〜おわり・きざみ）から、選べる時刻の並びを作る
 *
 *   { from: '17', to: '22', step: 0.25 } → ['17', '17.25', …, '21.75', '22']
 *
 * ★読めない形なら null（呼ぶ側は今までの `times` を使います）。
 *   きざみは 5分〜1時間、はじめ＜おわり、0時〜29時の中だけ受け付けます。
 */
function shiftEveryTimes(every) {
  if (!every || typeof every !== 'object') return null;
  const a = Number(every.from);
  const b = Number(every.to);
  const st = Number(every.step);
  if (![a, b, st].every(isFinite) || st < 5 / 60 - 1e-9 || st > 1 + 1e-9 || a < 0 || b > 29 || a >= b) return null;
  const out = [];
  for (let i = 0; i <= 200; i += 1) {
    const t = a + st * i;
    if (t > b + 1e-9) break;
    out.push(shiftTimeKey(t));
  }
  return out.length ? out : null;
}

const SHIFT_SLOTS_STORES = {
  kojare:   SHIFT_SLOTS_2,
  sumimaro: SHIFT_SLOTS_2,
  chacoru:  SHIFT_SLOTS_2,
  oiden:    SHIFT_SLOTS_2,
};

/**
 * アルバイトの提出ページで、その枠の開始時刻を**ボタン**で並べるときの時刻（店舗・枠ごと）
 *
 * ★2026-10-29、ko-dai さん「こじゃれ、炭まろ、ちゃこる、おいでんテラスのシフト提出アプリでシフトの提出を仕込みと
 *   16時〜21時まで30分毎にバグるのようにボタンで選べるようにしてください」「社員用のシフトを組むページは今のまま変えないでください」。
 *   → 提出ページの営業は、16:00〜21:00 の30分おきをボタンで並べます（前は 17:00〜22:00 の15分おきを、時と分を回して選んでいた）。
 *     仕込みは今までどおり時刻を聞きません（押すと営業も一緒に入る → shiftAfterOpen）。
 * ★**提出ページ（shift/js/submit.js）だけが読みます。**組む画面の時刻（上の SHIFT_SLOTS_2 の `every`。営業 17:00〜22:00 の15分おきを
 *   時と分で回す）は、そのままです。マネージの「シフトの枠と時刻」で営業の時刻を直しても、このボタンは変わりません（組む画面だけに効きます）。
 * ★サーバー（Cloudflare・GAS の shiftCleanDays）は時刻の形（15分きざみまで）だけを見て、範囲は見ないので、16:00・16:30 もそのまま届きます。
 *   組む画面も、並びにない時刻（16:00 など）を消さずに出します（→ shiftWheel）
 */
const SHIFT_SUBMIT_TIMES = {
  kojare:   { dinner: { from: '16', to: '21', step: 0.5 } },
  sumimaro: { dinner: { from: '16', to: '21', step: 0.5 } },
  chacoru:  { dinner: { from: '16', to: '21', step: 0.5 } },
  oiden:    { dinner: { from: '16', to: '21', step: 0.5 } },
};

/** 提出ページで、その枠の開始時刻としてボタンで並べる時刻（決めていない店舗・枠は null ＝ 今までの出し方） */
function shiftSubmitTimes(storeId, slotId) {
  const e = (SHIFT_SUBMIT_TIMES[storeId] || {})[slotId];
  return e ? shiftEveryTimes(e) : null;
}

/**
 * 店舗ごとの「枠と時刻」の入れ先
 *
 *  1店舗が1行です（`_shiftset/popo`）。中身は枠ごとの直しだけを持ちます。
 *
 *    slot:open   { name: '仕込み', hint: '…',
 *                  times: ['16','16.5'], pick: '16' }
 *
 *  ★**どの枠を使うかは、ここでは変えられません**（コード＝`SHIFT_SLOTS_STORES`）。
 *    前は `use: false` を入れられましたが、切り替える場面がないので外しました。
 *
 *  ★上の SHIFT_SLOTS_DEFAULT に**重ねて**読みます。書いていないところは
 *    初めの形のままです。あとで項目を足しても、前の設定が壊れません。
 *  ★入れ先を分けてあるのは、Apps Script が `_shift/店舗id-` で半月を
 *    数えているためです（→ SHIFT_WISH_STORE と同じ理由）。
 */
const SHIFT_SET_STORE = '_shiftset';

/** 枠1つ分の設定の入れ先（'slot:open'） */
function shiftSlotSetKey(slotId) {
  return `slot:${slotId}`;
}

/**
 * 提出ページ用の受け皿
 *
 * ★提出ページ（shift/）は Store を持ちません（アプリのPINと切り離すため）。
 *   そこでは Apps Script が渡してくれた枠を、ここに入れてから使います。
 *   **店舗idも一緒に控えます。**別の店舗の枠を取りちがえないためです。
 */
let shiftSlotsGiven = null;

/**
 * 設定を**重ねて**1つの並びにします
 *
 *  重ねる順は3枚です。**下ほど強い**です。
 *
 *    1. SHIFT_SLOTS_DEFAULT … 全店舗の初めの形
 *    2. SHIFT_SLOTS_STORES  … その店舗の初めの形（コードに書いた分）
 *    3. items               … マネージで直した分（`_shiftset/店舗id`）
 *
 * ★重ねる所はここ1つだけです。組む画面（記録から読む）と
 *   提出ページ（Apps Script からもらう）で別々に組み立てると、
 *   片方だけ直したときに見た目が食い違います。
 * ★2枚目があるので、**マネージの「初めの形に戻す」を押すと**
 *   全店舗の形（立ち上げ）ではなく、**その店舗の形（仕込み）に戻ります。**
 *   戻すボタンは name に '' を書くので、空は「書いていない」と読みます。
 * ★空にはなりません。全部「使わない」にしても初めの形に戻します
 *   （枠が1つもないと、シフトの画面が真っ白になってしまうため）。
 */
function shiftMergeSlots(items, storeId) {
  const mine = SHIFT_SLOTS_STORES[storeId] || {};
  const src = items && typeof items === 'object' ? items : {};
  const 並び = (x) => (Array.isArray(x) && x.length ? x : null);
  const out = [];
  SHIFT_SLOTS_DEFAULT.forEach((slot) => {
    const key = shiftSlotSetKey(slot.id);
    const b = mine[key] || {};   // その店舗の初めの形
    const v = src[key] || {};    // マネージで直した分
    // ★使う／使わないは**コードで決めます。マネージからは変えられません**
    //   （2026-09-07 ko-dai の指示。「切り替える場面がない」ため画面から外しました）。
    //   前に保存された `use` は読みません。残っていても効きません
    if (b.use === false) return;
    // ★`every`（はじめ〜おわり・きざみ）がある枠は、時刻をそこから作ります。
    //   マネージで直した `every` → その店舗の初めの形 の順です。
    //   **前に保存された `times` と `pick` は読みません**（2026-09-18。4店舗の時刻を
    //   ko-dai さんの指定どおりにするため。残っていても効きません）
    const every = shiftEveryTimes(v.every) ? v.every : (shiftEveryTimes(b.every) ? b.every : null);
    if (every) {
      out.push({
        ...slot,
        name: v.name || b.name || slot.name,
        hint: v.hint !== undefined ? v.hint
          : (b.hint !== undefined ? b.hint : slot.hint),
        every,
        times: shiftEveryTimes(every),
        pick: '',
      });
      return;
    }
    out.push({
      ...slot,
      name: v.name || b.name || slot.name,
      hint: v.hint !== undefined ? v.hint
        : (b.hint !== undefined ? b.hint : slot.hint),
      times: 並び(v.times) || 並び(b.times) || slot.times,
      pick: v.pick || b.pick || slot.pick,
    });
  });
  if (!out.length) return SHIFT_SLOTS_DEFAULT.slice();
  // ★ラストの行（popo だけ）。一番下に足します（→「ラスト」の節）
  const ラスト = shiftLastSlot(storeId);
  if (ラスト) out.push(ラスト);
  return out;
}

/**
 * Apps Script から受け取った設定を控える（提出ページだけが呼びます）
 *
 * ★渡すのは**設定そのもの**（`{ 'slot:open': {…} }`）です。
 *   組み立てた並びではありません。重ねるのは上の1か所にまかせます。
 */
function setShiftSlots(storeId, items) {
  if (!storeId) { shiftSlotsGiven = null; return; }
  const src = items && typeof items === 'object' ? items : {};
  shiftSlotsGiven = {
    storeId,
    list: shiftMergeSlots(src, storeId),
    // ★「出し方」の文も、この行に入って渡ってきます（→ SHIFT_HELP_KEY）
    help: typeof src[SHIFT_HELP_KEY] === 'string' ? src[SHIFT_HELP_KEY] : '',
    // ★入れ方（時刻を入れるか、通しの境目はどこか）も一緒に控えます。
    //   ここを渡し忘れると、提出ページだけ古い決まりで動きます
    style: src[SHIFT_STYLE_KEY] || {},
    // ★「高校生」の印が付いている人の名前（今日のシフトの表で 22:00 までにする人。→ 高校生の節の shiftHsPublish）
    hs: shiftHsGivenNames(src),
  };
}

/** その店舗の枠（★枠を読むときは、必ずここを通してください） */
function shiftSlotsOf(storeId) {
  // 提出ページ。Apps Script からもらったものを使います
  if (shiftSlotsGiven && shiftSlotsGiven.storeId === storeId) {
    return shiftSlotsGiven.list;
  }
  // ★Store はこのファイルより後に読み込まれます。呼ばれるのは
  //   読み込みが全部おわってからなので、ここで見れば間に合います
  try {
    if (typeof Store !== 'undefined' && storeId) {
      return shiftMergeSlots(Store.getDay(SHIFT_SET_STORE, storeId).items, storeId);
    }
  } catch (e) {
    // 設定が読めなくても、初めの形で動かします
  }
  // ★ここでも重ねます。SHIFT_SLOTS_DEFAULT をそのまま返すと、
  //   設定が読めないときだけ、仕込み／営業の店舗にバグるの3つの枠が出ます
  return shiftMergeSlots(null, storeId);
}

/**
 * その店舗の「初めの形」（マネージで直す前の姿）
 *
 * ★マネージの編集画面が使います。**`SHIFT_SLOTS_DEFAULT` を直に読まないでください。**
 *   直に読むと、仕込み／営業の4店舗で「立ち上げ・ランチ・ディナーの3つ」が
 *   出てしまい、そのまま保存すると**店舗ごとの形が黙って消えます。**
 * ★使わない枠も落とさずに返します（`use: false` を付けて返します）。
 *   編集画面は「使う」のチェックを外した状態で出す必要があるためです。
 */
function shiftBaseSlots(storeId) {
  const mine = SHIFT_SLOTS_STORES[storeId] || {};
  return SHIFT_SLOTS_DEFAULT.map((slot) => {
    const b = mine[shiftSlotSetKey(slot.id)] || {};
    const every = shiftEveryTimes(b.every) ? b.every : null;
    return {
      ...slot,
      use: b.use !== false,
      name: b.name || slot.name,
      hint: b.hint !== undefined ? b.hint : slot.hint,
      every,
      times: every ? shiftEveryTimes(every)
        : (Array.isArray(b.times) && b.times.length ? b.times : slot.times),
      pick: every ? '' : (b.pick || slot.pick),
    };
  });
}

/** その店舗で、その枠を使っているか */
function shiftHasSlot(storeId, slotId) {
  return shiftSlotsOf(storeId).some((s) => s.id === slotId);
}

/* -------- 入れ方（枠で選ぶか、時間を入れるか） -------- */

/**
 * シフトの入れ方
 *
 *   range     … true なら「出勤〜退勤の時刻を入れる」やり方。
 *               false（ふつう）は「立ち上げ・ランチ…の枠を選ぶ」やり方です
 *   step      … 選べる時刻の刻み（0.5 = 30分ごと）
 *   from / to … 出退勤で選べる時刻の幅
 *   lunchTo   … **F（通し）の境目**。この時刻より前に出て、あとまで残る人がFです
 *   patty     … パティのボタンを出すか
 *
 * ★時刻は '17' = 17時、'17.5' = 17時半 の書き方です（他と同じ）。
 */
/** 入れ方の設定を入れておく名前 */
const SHIFT_STYLE_KEY = 'style';

const SHIFT_STYLE_DEFAULT = {
  range: false, step: 0.5, from: '8', to: '24', lunchTo: '17', patty: true,
  // 退勤で選べる幅。書かなければ出勤と同じ（from / to）を使います
  endFrom: '', endTo: '',
};

/**
 * 店舗ごとの入れ方（書いていない店舗は上のまま）
 *
 * ★popo は「出勤〜退勤の時刻を入れる」やり方です（2026-09-05に ko-dai の指示）。
 *   アルバイトは枠を選ばず、時刻だけ入れます。どの行に入るかは
 *   出勤時刻から決めます（shiftSlotByTime）。
 * ★lunchTo: '17' … 17時より前に出て、17時より**あと**まで残る人をFとします。
 *   Fは名前を灰色に塗るだけで、**バグるのような「F」の字は出しません**。
 */
/**
 * 退勤の「ラスト」（閉店まで）を、記録に入れるときの印
 *
 * ★時刻（'22.5' など）の代わりに、entry.e にこの字が入ります。画面には「ラスト」と出します（→ shiftEndText）。
 * ★popo の「ラスト」の**行**（22時以降に出勤する人の行。SHIFT_LAST_ID）とは別ものです。こちらは**退勤**の選び先です。
 */
const SHIFT_END_LAST = 'L';
const SHIFT_END_LAST_NAME = 'ラスト';

/**
 * 社員側だけで退勤を決める店舗の、退勤の選び方
 *
 * ★2026-10-08、ko-dai さん「こじゃれ、炭まろ、ちゃこる、おいでんテラスでアルバイトのシフト提出の仕方は今のまま、
 *   社員側だけpopoと同じように退勤時間を決めれるようにしてください」
 *   「２０時〜２３：４５までは１５分ごと、２４時以降の代わりにラストで選択できるようにしてください」。
 * ★アルバイトの提出ページは変えません（開始の時刻だけ出してもらう、今までどおり）。
 *   退勤は、組む画面の小窓で社員が決めます。**決めなくてもかまいません**（決めなければ、今までどおり開始時刻だけ出ます）。
 * ★from〜to を step おきに並べ、last が true なら最後に「ラスト」を足します（24時以降は並べません）。
 * ★マネージからは変えられません（コードで決めます）。
 */
const SHIFT_STAFF_END_YORU = { from: '20', to: '23.75', step: 0.25, last: true };

const SHIFT_STYLE_STORES = {
  // ★出勤と退勤で、選べる幅が違います（2026-09-07 ko-dai の指示）。
  //   出勤 10:00〜24:00 ／ 退勤 13:00〜27:00。
  //   27:00 は「翌朝3時」の書き方です。日付をまたぐ時刻を 25・26・27 と続けて
  //   書くのは、飲食のシフト表のふつうの書き方で、`shiftTimeText` もそのまま出します
  // ★last: '22' … **22時以降に出勤する人は「ラスト」の行**に入ります（2026-10-08、ko-dai さんの指示
  //   「popoのみ立ち上げ、ランチ、ディナー、ラストの４部構成に」「ラストは２２時以降出勤のシフトが自動的に入るように」）。
  //   → 下の「ラスト」の節。★マネージからは変えられません（コードで決めます）
  // ★staffStep … 組む画面（社員）だけのきざみ（2026-11-20、ko-dai さん「popoのシフトを組むときに、15分ごとに時間を決めれるようにしてください」
  //   「今は手入力でしか15分単位の出勤を決めれない状態です」）。出勤・退勤とも15分おきを、時と分を回して選べます。
  //   ★アルバイトの提出ページは今までどおり step（30分おき）です（→ shiftRangeTimes の3つ目）
  popo: {
    range: true, step: 0.5, from: '10', to: '24',
    endFrom: '13', endTo: '27', lunchTo: '17', patty: false,
    last: '22', staffStep: 0.25,
  },
  // ★仕込み／営業の4店舗。パティはバグるの言葉なので出しません
  //   （2026-09-07「メモ欄のボタンは全部消して、ただのメモ欄に」）
  // ★staffEnd … 社員側だけで退勤を決めます（2026-10-08 → 上の SHIFT_STAFF_END_YORU）
  kojare:   { patty: false, staffEnd: SHIFT_STAFF_END_YORU },
  sumimaro: { patty: false, staffEnd: SHIFT_STAFF_END_YORU },
  chacoru:  { patty: false, staffEnd: SHIFT_STAFF_END_YORU },
  oiden:    { patty: false, staffEnd: SHIFT_STAFF_END_YORU },
};

/** その店舗の入れ方（マネージで直した分も重ねます） */
function shiftStyleOf(storeId) {
  const base = { ...SHIFT_STYLE_DEFAULT, ...(SHIFT_STYLE_STORES[storeId] || {}) };
  if (shiftSlotsGiven && shiftSlotsGiven.storeId === storeId) {
    return { ...base, ...(shiftSlotsGiven.style || {}) };
  }
  try {
    if (typeof Store !== 'undefined' && storeId) {
      const v = (Store.getDay(SHIFT_SET_STORE, storeId).items || {})[SHIFT_STYLE_KEY];
      if (v) {
        const out = { ...base };
        ['step', 'from', 'to', 'endFrom', 'endTo', 'lunchTo'].forEach((k) => { if (v[k]) out[k] = v[k]; });
        ['range', 'patty'].forEach((k) => { if (typeof v[k] === 'boolean') out[k] = v[k]; });
        return out;
      }
    }
  } catch (e) {
    // 読めなくても、初めの形で動かします
  }
  return base;
}

/** その店舗は「出勤〜退勤の時刻を入れる」やり方か */
function shiftUsesRange(storeId) {
  return !!shiftStyleOf(storeId).range;
}

/**
 * 社員側だけで退勤を決める店舗なら、その選び方（そうでなければ null）
 *
 * ★時刻を入れる店舗（popo）は、アルバイトが退勤まで出すので、こちらは使いません（null を返します）。
 */
function shiftStaffEnd(storeId) {
  const st = shiftStyleOf(storeId);
  if (st.range || !st.staffEnd) return null;
  return st.staffEnd;
}

/** その店舗の記録が、退勤（entry.e）を持つか（popo と、社員側だけで退勤を決める4店舗） */
function shiftUsesEnd(storeId) {
  return shiftUsesRange(storeId) || !!shiftStaffEnd(storeId);
}

/** 組む画面の小窓で選べる退勤の時刻（「ラスト」は入りません → shiftEndHasLast） */
function shiftEndTimes(storeId) {
  // ★popo は組む画面のきざみ（15分おき。2026-11-20）。提出ページの退勤は submit.js が30分おきで並べます
  if (shiftUsesRange(storeId)) return shiftRangeTimes(storeId, 'out', true);
  const s = shiftStaffEnd(storeId);
  if (!s) return [];
  const from = Number(s.from), to = Number(s.to);
  const step = Number(s.step) > 0 ? Number(s.step) : 0.25;
  const out = [];
  if (!isFinite(from) || !isFinite(to) || to < from) return out;
  for (let t = from; t <= to + 1e-9; t += step) out.push(shiftTimeKey(t));
  return out;
}

/** 退勤に「ラスト」を選べる店舗か */
function shiftEndHasLast(storeId) {
  const s = shiftStaffEnd(storeId);
  return !!(s && s.last);
}

/** 退勤の字（'22.5' → '22:30'、ラストの印 → 'ラスト'。入っていなければ空） */
function shiftEndText(e) {
  if (e === SHIFT_END_LAST) return SHIFT_END_LAST_NAME;
  return shiftTimeText(e);
}

/** その店舗でパティを使うか */
function shiftHasPatty(storeId) {
  return !!shiftStyleOf(storeId).patty;
}

/**
 * 選べる時刻の一覧（'8', '8.5', '9' … ）
 *
 * ★出勤と退勤で、別の幅にできます（`shiftRangeTimes(店舗id, 'out')` が退勤）。
 *   popo は 出勤 10:00〜24:00 ／ 退勤 13:00〜27:00 です。
 * ★組む … true なら組む画面（社員）の並びです。staffStep があれば、そのきざみで並べます
 *   （popo は15分おき。2026-11-20、ko-dai さんの指示）。提出ページは渡さないので、今までどおり step（30分おき）です。
 */
function shiftRangeTimes(storeId, どちら, 組む) {
  const st = shiftStyleOf(storeId);
  const きざみ = 組む && Number(st.staffStep) > 0 ? st.staffStep : st.step;
  const step = Number(きざみ) > 0 ? Number(きざみ) : 0.5;
  // ★退勤（'out'）だけ別の幅にできます。書いていなければ出勤と同じです
  const 退勤 = どちら === 'out';
  const from = Number(退勤 && st.endFrom ? st.endFrom : st.from);
  const to = Number(退勤 && st.endTo ? st.endTo : st.to);
  const out = [];
  if (!isFinite(from) || !isFinite(to) || to <= from) return out;
  for (let t = from; t <= to + 1e-9; t += step) {
    out.push(shiftTimeKey(t));
  }
  return out;
}

/**
 * その人がF（通し）か
 *
 * ★枠で選ぶ店舗（バグる）は、出してもらったときの印（entry.f）をそのまま見ます。
 * ★時刻を入れる店舗（popo）は、**入っている時刻から毎回決めます**。
 *   時刻を直せばFかどうかも変わるので、印を持たせません。
 *   境目は lunchTo（popo は17時）。**その前に出て、そのあとまで残る人**がFです。
 * ★**ディナー・ラストの行にいる人は、F ではありません**（2026-10-22、ko-dai さんの指示
 *   「バグるとpopoでFでシフト提出している人をディナー、ラストの時間帯から入れたら自動的にFの表記と色付けが消えるように」）。
 *   F は「立ち上げかランチから入って、ディナーまで通す人」なので、ディナーから入れた人は F の字も色も出しません。
 *   slotId … その人がいる行（'open' 'lunch' 'dinner' 'last'）。**表に出す所は必ず渡します**。
 *   渡さない呼び方は、今までどおり印（バグる）か時刻（popo）だけで決めます。
 *   ★印（entry.f）は、組む画面でディナーへ動かしたときに外します（js/app.js の moveShiftChip）。
 *     ここでも見るのは、前に動かして印が残っている人と、マネージで popo の「F の境目」を遅くしたときのためです
 */
function shiftIsFull(storeId, entry, slotId) {
  if (!entry) return false;
  if (slotId === 'dinner' || slotId === SHIFT_LAST_ID) return false;
  if (!shiftUsesRange(storeId)) return !!entry.f;
  const at = Number(entry.t);
  const to = Number(entry.e);
  const sakai = Number(shiftStyleOf(storeId).lunchTo);
  if (!isFinite(at) || !isFinite(to) || !isFinite(sakai)) return false;
  return at < sakai && to > sakai;
}

/** 名前のうしろに「F」の字を出すか（popo は塗るだけで、字は出しません） */
function shiftShowsFullMark(storeId) {
  return !shiftUsesRange(storeId);
}

/**
 * その時刻なら、どの枠に入るか
 *
 *   11:00 より前  … 立ち上げ
 *   11:00〜16:59 … ランチ
 *   17:00 以降    … ディナー
 *
 * ★立ち上げに入れた人の時刻を手で書き換えたとき、これを見て
 *   自動で枠を移します。10:00の欄に「18:00」と書いてあるより、
 *   ディナーの欄に入っていた方が読みまちがえません。
 */
function shiftSlotByTime(t, storeId) {
  const n = Number(t);
  if (!isFinite(n)) return null;
  // ★境目は**その店舗の設定**から取ります（→ shiftTimeBounds）。
  //   11 と 17 を書き固めていたときは、マネージで「Fの境目」やランチの時刻を
  //   直しても**入る行だけが動かず**、設定と表が食いちがいました（2026-09-13）。
  const b = shiftTimeBounds(storeId);
  // ★ラストのある店舗（popo）は、22時以降の出勤をラストの行へ（→「ラスト」の節）
  const ラスト = shiftLastFrom(storeId);
  if (ラスト !== null && n >= ラスト) return SHIFT_LAST_ID;
  if (n >= b.夜) return 'dinner';
  if (n >= b.昼から) return 'lunch';
  return 'open';
}

/* -------- ラスト（popo だけの、4つ目の行） --------
 *
 *  2026-10-08、ko-dai さんの指示：「popoのみ立ち上げ、ランチ、ディナー、ラストの４部構成に」
 *  「ラストは２２時以降出勤のシフトが自動的に入るように」。
 *
 *  ★★**ラストは「表の行」です。記録の形は変えていません。**
 *    記録（`_shift/…` の `d:日付`）は今までどおり open／lunch／dinner の3つで、
 *    ラストの人は **dinner の中**に入っています。読むときに出勤時刻で分け（→ shiftSplitLast）、
 *    書くときに dinner へ戻します（js/app.js の shiftDayOf・saveShiftDay）。
 *    こうしてある理由は3つです。
 *      ・提出ページへ組んだ表を渡す所（cloudflare/worker.js・gas/シフト.gs の shiftBuiltOf）が
 *        open／lunch／dinner だけを写します。`last` という入れ物を足すと、**アルバイトの画面から黙って消えます**
 *      ・前の版のまま開いている端末は `last` を知らないので、その日を直した拍子に**ラストの人を消します**
 *      ・popo は入る行が出勤時刻だけで決まるので、行を別に覚えておく必要がありません
 *    ★出してもらった希望の枠（`s`）も、今までどおり dinner で残します（→ shiftStoredSlot）。
 *      前の版の端末でも、希望がディナーの行に見えます。
 *  ★足りない人数の印（`short` の 'last|k'）だけは、ラストの名前でそのまま残ります（決まった名前だけを通す所がないため）。
 *  ★境目は SHIFT_STYLE_STORES の `last`（popo は 22）。**22:00 ちょうどの出勤はラスト**です。
 */
const SHIFT_LAST_ID = 'last';

/** その店舗の、ラストの境目（22 など。ラストのない店舗は null） */
function shiftLastFrom(storeId) {
  const v = Number((SHIFT_STYLE_STORES[storeId] || {}).last);
  return isFinite(v) && v > 0 ? v : null;
}

/** ラストの行（枠の並びの一番下に足す分。ラストのない店舗は null） */
function shiftLastSlot(storeId) {
  const 境 = shiftLastFrom(storeId);
  if (境 === null) return null;
  const st = SHIFT_STYLE_STORES[storeId] || {};
  const step = Number(st.step) > 0 ? Number(st.step) : 0.5;
  const to = Number(st.to) > 境 ? Number(st.to) : 境;
  const times = [];
  for (let t = 境; t <= to + 1e-9; t += step) times.push(shiftTimeKey(t));
  return {
    id: SHIFT_LAST_ID, name: 'ラスト', hint: `${shiftTimeText(shiftTimeKey(境))}から`,
    times, pick: shiftTimeKey(境),
  };
}

/** 記録に残す枠の名前（ラストは dinner に入れます。他はそのまま） */
function shiftStoredSlot(slotId) {
  return slotId === SHIFT_LAST_ID ? 'dinner' : slotId;
}

/**
 * dinner の人を、ディナーとラストに分ける（ラストのない店舗は、全員ディナー）
 *
 * ★出勤時刻が境目以降の人がラストです。時刻の入っていない人はディナーに残します。
 */
function shiftSplitLast(storeId, list) {
  const 境 = shiftLastFrom(storeId);
  const all = Array.isArray(list) ? list : [];
  if (境 === null) return { dinner: all, last: [] };
  const ラストか = (e) => {
    if (!e || e.t === '' || e.t === undefined || e.t === null) return false;
    const n = Number(e.t);
    return isFinite(n) && n >= 境;
  };
  return { dinner: all.filter((e) => !ラストか(e)), last: all.filter(ラストか) };
}

/**
 * 記録のままの1日（open／lunch／dinner）から、その**行**に出す人
 *
 * ★提出ページ（shift/js/submit.js）のように、サーバーからもらった形をそのまま読む所が使います。
 *   js/app.js は shiftDayOf が先に分けるので、こちらは通りません。
 */
function shiftRowList(storeId, day, slotId) {
  const d = day || {};
  if (slotId === SHIFT_LAST_ID) return shiftSplitLast(storeId, d.dinner).last;
  if (slotId === 'dinner') return shiftSplitLast(storeId, d.dinner).dinner;
  return Array.isArray(d[slotId]) ? d[slotId] : [];
}

/**
 * 出してもらった希望が、どの**行**に入るか
 *
 * ★時刻を入れる店舗（popo）は、出勤時刻で決めます（希望の `s` は dinner のまま残っているため）。
 *   枠で選ぶ店舗は、今までどおり選んだ枠です（F はランチへ → shiftSlotFor）。
 */
function shiftWishRow(storeId, e) {
  if (!e) return '';
  if (shiftUsesRange(storeId) && e.t !== '' && e.t !== undefined && e.t !== null) {
    return shiftSlotByTime(e.t, storeId) || shiftSlotFor(e.s);
  }
  return shiftSlotFor(e.s);
}

/**
 * 時刻を入れる店舗（popo）で、出勤時刻からどの行に入るかの境目
 *
 *   昼から … これより前に出勤＝立ち上げ（ランチの枠の一番早い時刻）
 *   夜    … これ以降に出勤＝ディナー（マネージの「通し（灰色）の境目」）
 *
 * ★**決める所（shiftSlotByTime）と、マネージの説明文が、同じこの1つを読みます**
 *   （2026-09-18、本部の残り③の③）。説明文に 11:00・16:30・17:00 と
 *   書き込んであり、決め方を直しても説明だけ古いまま残る形でした。
 * ★`Number('')` は **0** です（NaN ではありません）。`isFinite` だけで
 *   見ると、設定が空のときに境目が0時になり、**何時でもディナー**に
 *   なりました（2026-09-13）。読めない・0以下は「決めていない」とみなして、
 *   今までの値（11／17）に戻します。storeId を渡さなくても同じです。
 */
function shiftTimeBounds(storeId) {
  const 数 = (v, もとの) => {
    const x = Number(v);
    return isFinite(x) && x > 0 ? x : もとの;
  };
  const 昼 = shiftSlotsOf(storeId).find((v) => v.id === 'lunch');
  return {
    昼から: 数(昼 && (昼.times || [])[0], 11),
    夜: 数(shiftStyleOf(storeId).lunchTo, 17),
  };
}

/**
 * パティを付けられる枠
 *
 * その日のランチかディナーの、どちらか一方だけです。
 * （両方に付けることはありません。付け替えると前のは外れます）
 */
const SHIFT_PATTY_SLOTS = ['lunch', 'dinner'];

/**
 * 立ち上げ（仕込み）のあと、そのまま続けて入る枠
 *
 *  立ち上げだけ出して帰る人はいないので、提出ページで立ち上げを押すと
 *  この枠も一緒に入ります。
 *
 *  ★枠の並び順で「次」を見ます。名前では見ません。
 *      バグる（立ち上げ→ランチ→ディナー）  … ランチ
 *      仕込み／営業の4店舗（仕込み→営業）    … 営業
 *  ★立ち上げがない店舗や、立ち上げが最後の店舗では null を返します。
 *    呼ぶ側は、null なら何も足しません。
 */
function shiftAfterOpen(storeId) {
  const slots = shiftSlotsOf(storeId);
  const i = slots.findIndex((s) => s.id === 'open');
  if (i < 0) return null;
  return slots[i + 1] || null;
}

/**
 * 立ち上げからあふれた人を回す先（ランチの、一番早い時刻）
 *
 * ★ランチを使っていない店舗（夜だけのお店）では null を返します。
 *   呼ぶ側は、null なら回し先を出しません。
 */
function shiftSpillTo(storeId) {
  const lunch = shiftSlotsOf(storeId).find((x) => x.id === 'lunch');
  if (!lunch) return null;
  return { slot: lunch.id, time: lunch.pick, label: `${shiftTimeText(lunch.pick)}から入れる` };
}

/**
 * F（通し）
 *
 *  ランチからディナーまで通しで入る、という出し方です。
 *  **組んだ表では「ランチ」の枠にだけ名前が出て、灰色の印が付きます。**
 *  ディナーの枠には出しません（今のスプレッドシートで、ランチのセルを
 *  グレーに塗りつぶしているのと同じ形にしてあります）。
 *
 *  開始時刻はランチと同じものから選べて、あとから組む画面で直せます。
 */
const SHIFT_FULL_ID = 'full';

/**
 * 提出ページで選べる枠。立ち上げ → F → ランチ → ディナー の並びです
 *
 * ★F（通し）は「ランチからディナーまで」という意味なので、
 *   **ランチとディナーの両方を使っている店舗にだけ**出します。
 *   夜だけのお店（仕込み／営業）には F がありません。
 */
function shiftWishSlots(storeId) {
  const slots = shiftSlotsOf(storeId);
  const lunch = slots.find((s) => s.id === 'lunch');
  const dinner = slots.find((s) => s.id === 'dinner');
  if (!lunch || !dinner) return slots.slice();

  const full = {
    id: SHIFT_FULL_ID,
    name: 'F',
    hint: `${lunch.name}から${dinner.name}まで通し（時間はお店が決めます）`,
    // 時刻はランチと同じものから。普段はランチの始まりに入ります。
    // ★askTime: false … 提出ページでは選ばせません。通しで入る人の
    //   開始時刻は、その日の人の入りぐあいを見てこちらで決めるためです
    times: lunch.times, pick: lunch.pick, askTime: false,
  };
  // F はランチのすぐ前に入れます（立ち上げ → F → ランチ → ディナー）
  const out = [];
  slots.forEach((s) => {
    if (s.id === 'lunch') out.push(full);
    out.push(s);
  });
  return out;
}

/** id から枠を引く（F も引けます） */
function getShiftSlot(storeId, id) {
  return shiftWishSlots(storeId).find((s) => s.id === id) || null;
}

/**
 * 1日を横に分ける枠（持ち場）
 *
 *  今のスプレッドシートで、1日が2列に分かれているところです。
 *  左がキッチン、右がホール。記録には id（'k' / 'h'）で入ります。
 *  ★増やしたいときはここに足せば、画面も印刷も列が増えます。
 */
const SHIFT_LANES = [
  { id: 'k', name: 'キッチン' },
  { id: 'h', name: 'ホール' },
];

/** 持ち場が入っていない古い記録は、キッチンとして扱います */
function shiftLaneOf(entry) {
  const v = entry && entry.p;
  return SHIFT_LANES.some((l) => l.id === v) ? v : SHIFT_LANES[0].id;
}

/**
 * 組む画面で、横に何日分並べるか
 *
 * ★端末の画面の幅で決めます。スマホは2日、iPadやパソコンの
 *   横長の画面ではもっと並べて、縦のスクロールを減らします。
 *   1日分（キッチン＋ホール）に必要な幅と、左の枠名の列から出しています。
 */
const SHIFT_DAY_W = 240;     // 1日分の、これくらいは欲しい幅（px）
const SHIFT_LABEL_W = 58;    // 左の枠名の列
const SHIFT_COLS_MAX = 8;    // 印刷の1段と同じ8日まで

function shiftCols(width) {
  const w = Number(width) || 0;
  if (!w) return 2;
  const n = Math.floor((w - SHIFT_LABEL_W) / SHIFT_DAY_W);
  return Math.max(2, Math.min(SHIFT_COLS_MAX, n));
}

/**
 * 印刷の表を、何段に分けるか
 *
 * ★元のスプレッドシートと同じ2段（1段8日）です。
 *   1列が17.8mmしかないので、名前は入る大きさまで自動で小さくします
 *   （shiftFitSize）。段を増やせば列は広がりますが、見た目が変わります。
 */
const SHIFT_PRINT_ROWS = 2;

/** 印刷したときの、左はし（立ち上げ・ランチ…）の列の幅（ミリ）。css と同じ数です。
    縦書きにしたので、1文字分の幅で足ります */
const SHIFT_SHEET_LABEL_MM = 5;

/**
 * 印刷を何枚に分けるか（店舗ごと）
 *
 * ★popo は2枚です（2026-09-05に ko-dai の指示）。
 *   popo は「10:00〜15:00」と時間帯まで書くので、1枚に16日を詰めると
 *   名前が7.7ptまで小さくなります。2枚に分ければ1段が4日になり、
 *   1マスの幅が倍（17.8mm → 35.6mm）になるので、**12ptまで戻せます**。
 * ★増やすと紙は増えますが、字は大きくなります。
 */
const SHIFT_PRINT_PAGES_STORES = { popo: 2 };

/** その店舗の枚数（書いていない店舗は1枚） */
function shiftPrintPages(storeId) {
  const n = SHIFT_PRINT_PAGES_STORES[storeId];
  return n >= 1 ? n : 1;
}

/**
 * その半月を何段かに分けたときの、1段分の日数
 *
 * ★店舗を渡すと、その店舗の枚数で割ります。渡さなければ1枚分です
 *   （提出ページはアルバイトの端末で1枚に描くので、渡しません）。
 */
function shiftPrintCols(dayCount, storeId) {
  const 段 = SHIFT_PRINT_ROWS * (storeId ? shiftPrintPages(storeId) : 1);
  return Math.ceil(dayCount / 段);
}

/**
 * 文字の幅を「全角いくつ分」で数えます
 *
 * ★「11:00 なまえ５もじ」なら、半角6文字（0.5分）＋かな5文字で 8分。
 *   フォントを読み込む前でも数えられるので、印刷でも絵でも同じ答えになります。
 */
function shiftTextEm(text) {
  let n = 0;
  for (const ch of String(text)) n += /[\u0020-\u007e\uff61-\uff9f]/.test(ch) ? 0.5 : 1;
  return n;
}

/**
 * マスの幅に名前が1行で収まる、文字の大きさを返します
 *
 * ★名前を折り返させないための計算です。単位は呼ぶ側にまかせます
 *   （印刷はポイント、絵はピクセル）。max より大きくはしません。
 */
function shiftFitSize(texts, width, max) {
  let em = 0;
  texts.forEach((t) => { em = Math.max(em, shiftTextEm(t)); });
  if (em <= 0) return max;
  return Math.min(max, (width / em) * 0.97);
}

/* -------- メモにすぐ足せる決まり文句 --------
 *
 * ★社員の動きの連絡です。毎回おなじ言葉を打つので、ボタンにしています。
 *   押すたびに足す・外すが入れかわります。
 *
 * ★ここは**空にしてあります**（2026-09-07）。
 *
 *   前は社員3人の名前が書いてありました。このファイルは GitHub Pages で
 *   **誰でも読めます**。会社名も6店舗の名前も同じ場所にあるので、
 *   「この会社で誰がどの店に動くか」まで読める状態でした。
 *   本人たちの同意を取って出したものではありません。
 *
 *   決まり文句は**マネージの「メモの決まり文句」で登録**します
 *   （スプレッドシート側＝非公開に入ります）。担当者（STAFF）や
 *   配達する人（DRIVERS）、年間の売上目標（SALES_TARGETS）と同じ形です。
 *   ★ここに名前を書き戻さないでください。書いた瞬間、また公開されます。
 */
const SHIFT_MEMO_TAGS = [];

/**
 * 店舗ごとの決まり文句（書いていない店舗は上のものを使います）
 *
 * ★ここに書けば、その店舗だけ入れかわります。
 */
const SHIFT_MEMO_TAGS_STORES = {
  // ★popo の分もマネージへ移しました（2026-09-07）。名前はここに書きません。
  // ★空にするとボタンが1つも出ず、ただのメモ欄になります
  //   （2026-09-07 に ko-dai の指示）。行ごと出しません（→ app.js）。
  //   **店舗idと空の並びだけなので、これは人の名前ではありません。**
  //   マネージで登録すれば、そちらが勝ちます
  kojare: [], sumimaro: [], chacoru: [], oiden: [],
};

/**
 * 1店舗に登録できる決まり文句の数
 *
 * ★`js/storage.js` の `ShiftMemoTags.save` が `slice(0, ここの数)` で切ります。
 *   **切られると黙って消えるので、マネージが先に止めます**（→ saveShiftMemoTags）。
 * ★2か所に同じ数があるので、`test.js` が storage.js を読んで見くらべます。
 *   片方だけ変えると検査が落ちます。
 */
const SHIFT_MEMO_TAGS_MAX = 12;

/**
 * その店舗の決まり文句
 *
 * ★読むところはここ1つだけです。**マネージの登録が先**で、
 *   登録がないときだけ、上に書いてある分を使います。
 * ★提出ページ（shift/）は storage.js を読み込みません。
 *   `typeof` で見てから触ります（`Store` と同じ形です）。
 */
function shiftMemoTagsOf(storeId) {
  try {
    if (typeof ShiftMemoTags !== 'undefined') {
      const v = ShiftMemoTags.get(storeId);
      if (v) return v;
    }
  } catch (e) {
    // 読めなくても、画面は出します
  }
  return SHIFT_MEMO_TAGS_STORES[storeId] || SHIFT_MEMO_TAGS;
}

/**
 * 名前の欄を保存したときに、名簿から消える人
 *
 * ★消えた人の番号は、そこで使えなくなります。**名前を戻しても新しい番号**になり、
 *   前の番号では提出ページに入れません。**画面には何も出ません。**
 * ★これは「作り直す」を押さなくても起きます。**名前を1文字打ちまちがえるだけ**で、
 *   別人が増えて、元の人が消えます（2026-09-07、本部が実物で数えました）。
 *   だから保存の前に聞きます。→ shiftRosterConfirm
 */
function shiftRosterVanishing(storeId, text) {
  if (typeof ShiftStaff === 'undefined') return [];
  const これから = new Set(String(text || '').split('\n')
    .map((x) => x.trim()).filter(Boolean));
  return ShiftStaff.people(storeId).map((p) => p.n).filter((n) => !これから.has(n));
}

/**
 * 消える人がいたら聞く（押してよければ true）
 *
 * ★止めるためのものではありません。**うっかりを拾う**ためのものです。
 *   店長が名簿を直せる、というのは ko-dai の決めごとです（2026-09-07）。
 *   権限は狭めず、事故だけ拾います。
 */
function shiftRosterConfirm(storeId, text) {
  const 消える = shiftRosterVanishing(storeId, text);
  if (!消える.length) return true;
  return window.confirm(
    `${消える.join('・')} が名簿から消えます。\n\n`
    + '★その人の番号は使えなくなります。\n'
    + '　あとで名前を戻しても、番号は新しくなります\n'
    + '　（前の番号では、提出ページに入れません）。\n\n'
    + '名前を打ちまちがえたときも、同じことが起きます。\n'
    + '組みおわったシフトは、そのまま残ります。\n\n'
    + '★名前だけを直したいときは、キャンセルして、下の一覧の「名前を直す」を使ってください（番号は変わりません）。\n\n'
    + '進めますか。');
}

/**
 * その店舗の決まり文句が「登録されている」か
 *
 * ★**空で登録した（＝ボタンを出さない）**と、**まだ登録していない**は
 *   別のものです。前者は何も出さず、後者は「マネージで登録します」と出します。
 *   黙って消えると、直したのか壊れたのかが分かりません。
 */
function shiftMemoTagsSet(storeId) {
  try {
    if (typeof ShiftMemoTags !== 'undefined' && ShiftMemoTags.get(storeId)) return true;
  } catch (e) {
    // 同上
  }
  return Array.isArray(SHIFT_MEMO_TAGS_STORES[storeId]);
}

/**
 * 「マネージで登録します」と出すか
 *
 * ★出すのは、**1つも出ていなくて、しかも登録もされていない**ときだけです。
 *   ボタンが出ている店舗に出すと、言っていることが画面と食いちがいます。
 */
function shiftMemoTagsAsk(storeId) {
  return !shiftMemoTagsOf(storeId).length && !shiftMemoTagsSet(storeId);
}
const SHIFT_MEMO_SEP = '・';

/** メモを「・」で分けたもの */
function shiftMemoParts(memo) {
  return String(memo || '').split(SHIFT_MEMO_SEP).map((x) => x.trim()).filter(Boolean);
}

/** その言葉がメモに入っているか */
function shiftMemoHas(memo, tag) {
  return shiftMemoParts(memo).indexOf(tag) >= 0;
}

/** 押したときの、あとのメモ（入っていれば外し、なければ足します） */
function shiftMemoToggle(memo, tag) {
  const parts = shiftMemoParts(memo);
  const i = parts.indexOf(tag);
  if (i >= 0) parts.splice(i, 1);
  else parts.push(tag);
  return parts.join(SHIFT_MEMO_SEP);
}

/* -------- 人が足りないマス --------
 *
 * ★元のスプレッドシートで、赤く塗って「ここにもう1人欲しい」と
 *   分かるようにしているのと同じものです。日ごとに
 *   ['dinner|k', …] の形で持ちます。
 */
function shiftShortKey(slotId, laneId) {
  return `${slotId}|${laneId}`;
}

/**
 * 「足りない日をLINEにコピー」の文で、**持ち場（キッチン／ホール）まで分けて書く**店舗
 *
 * ★2026-10-08、ko-dai さんの指示：popo は「◯/◯(◯)ランチキッチン◯人」のように、
 *   いつ・どの時間帯で・どの持ち場が・何人要るかを書く。**popo だけ**（他の店舗は今までどおり、枠ごとに足した人数）。
 * ★立ち上げの分をランチに足すのは、popo でも今までどおりです（同じ持ち場のランチへ。ko-dai さんの決め）。
 */
const SHIFT_SHORT_LANE_STORES = ['popo'];
function shiftShortByLane(storeId) {
  return SHIFT_SHORT_LANE_STORES.includes(storeId);
}

/** 1つのマスで足りないと書ける、一番多い人数 */
const SHIFT_SHORT_MAX = 9;

/* -------- シフトの出し方（提出ページの「? 出し方」） --------
 *
 * ★2026-09-13 まで、この中身は `shift/index.html` に**べた書き**でした。
 *   書いてあったのは**バグるの形**（立ち上げ・F・ランチ・ディナー）だけで、
 *   他の5店舗では**うその説明**が出ていました。
 *     popo          … 枠を押さず、出勤〜退勤の時刻を入れるお店
 *     仕込み／営業の4店舗 … 枠は2つ。F もランチもありません
 *   ko-dai さんの指示で、**店舗ごとにマネージで直せる**ようにしました。
 *
 * ★入れ先は `_shiftset/店舗id` の `help` です（枠・時刻・LINEの文と同じ行）。
 *   **この行はまるごと提出ページへ渡っています**（`res.slots`）。
 *   ですから**GASの貼り直しは要りません。**
 *
 * ★書き方は3つだけです。覚えることを増やすと、直せなくなります。
 *     ・ で始まる行   … その見出しの中の「手順」（番号が付きます）
 *     ※ で始まる行   … 囲みのない、ひとこと
 *     それ以外の行   … 見出し（ここから新しいまとまりが始まります）
 *   空の行は、まとまりの区切りです。
 */
const SHIFT_HELP_KEY = 'help';        // `_shiftset/店舗id` の中のキー

/**
 * その店舗の「出し方」（マネージで直していなければ、枠から組み立てたもの）
 */
function shiftHelpTextOf(storeId) {
  // 提出ページ。Apps Script からもらった `_shiftset` の中身を使います
  if (shiftSlotsGiven && shiftSlotsGiven.storeId === storeId) {
    const v = shiftSlotsGiven.help;
    if (typeof v === 'string' && v.trim()) return v;
    return shiftHelpDefault(storeId);
  }
  try {
    if (typeof Store !== 'undefined' && storeId) {
      const v = (Store.getDay(SHIFT_SET_STORE, storeId).items || {})[SHIFT_HELP_KEY];
      if (typeof v === 'string' && v.trim()) return v;
    }
  } catch (e) {
    // 設定が読めなくても、組み立てた方で動かします
  }
  return shiftHelpDefault(storeId);
}

/**
 * 枠の設定から「出し方」を組み立てます（マネージで直す前の姿）
 *
 * ★**その店舗で本当に起きることだけ**書きます。書けるのは枠の設定から
 *   分かることだけで、お店の中の決めごと（何時に来るか等）は書きません。
 *   足りないところは、マネージで足してもらいます。
 */
function shiftHelpDefault(storeId) {
  const 行 = [];
  if (shiftUsesRange(storeId)) {
    // popo … 枠を押さず、出勤と退勤を選ぶお店
    行.push('入れる日', '・「出勤」と「退勤」の時刻を選ぶ',
      '・入れない日は、出勤を「—」のままにしておく', '');
  } else {
    const 枠 = shiftWishSlots(storeId);
    const 次 = shiftAfterOpen(storeId);
    枠.forEach((slot) => {
      // 立ち上げ（仕込み）だけ「から」。そこ**から**続けて入る枠だからです
      行.push(slot.id === 'open' ? `${slot.name}から入る人` : `${slot.name}で入る人`);
      行.push(`・「${slot.name}」を押す`);
      if (slot.id === 'open' && 次) {
        // 立ち上げ（仕込み）を押すと、続けて入る枠も一緒に入ります
        const 通し = 枠.find((s) => s.id === SHIFT_FULL_ID);
        行.push(通し
          ? `・「${次.name}だけ」か「${通し.name}（通し）」を選ぶ`
          : `・「${次.name}」も一緒に入ります`);
      } else if (slot.askTime !== false && (slot.times || []).length > 1) {
        行.push('・出てきた時間を選ぶ');
      }
      行.push('');
    });
    // ★押すものがある店舗にだけ書きます。時刻を入れるお店では
    //   「何も押さなくて」が当てはまりません（上に書いてあります）
    行.push('※入れない日は、何も押さなくて大丈夫です。', '');
  }
  行.push('全部入れ終わったら', '・一番下の「提出する」を押す',
    '・上の方に「出しました」が出て、選んだ日が並んでいれば完了です', '');
  行.push('※締切までは、何度でも出し直せます。');
  return 行.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

/**
 * 「出し方」の文を、画面に出せるまとまりに分けます
 *
 * ★読めない書き方をされても**落としません。**見出しだけのまとまりも、
 *   手順だけのまとまりも、そのまま出します。アルバイトが見る画面なので、
 *   「書き方がちがいます」と出して**何も見せない**方が困ります。
 */
function shiftHelpBlocks(text) {
  const out = [];
  let いま = null;
  String(text || '').split('\n').forEach((raw) => {
    const line = raw.trim();
    if (!line) { いま = null; return; }
    if (line[0] === '※') {
      out.push({ kind: 'note', text: line.slice(1).trim() });
      いま = null;
      return;
    }
    if (line[0] === '・') {
      if (!いま) { いま = { kind: 'way', title: '', steps: [] }; out.push(いま); }
      いま.steps.push(line.slice(1).trim());
      return;
    }
    いま = { kind: 'way', title: line, steps: [] };
    out.push(いま);
  });
  return out.filter((b) => (b.kind === 'note' ? b.text : (b.title || b.steps.length)));
}

/* -------- 足りない日を、LINEに送る文にする --------
 *
 * ★ko-dai さんが LINE のグループへ送っている文です（2026-09-10）。
 *     9/19(土)ディナー２人
 *     9/22(火)ランチ３人、ディナー３人
 *
 *     少しでも入れる人いたらお願いします！
 *
 * ★数は**全角**です。半角だと、LINE のふきだしの中で読みにくいためです。
 * ★持ち場（キッチン／ホール）は書きません。**枠ごとに足して**出します。
 *   アルバイトに「ホールがあと1人」と言っても、行き先を選べません。
 * ★文そのものは**店舗ごとにマネージで直せます**。バグると popo で
 *   言い方が変わることがあるためです（2026-09-10）。
 */
const SHIFT_LINE_KEY = 'line';          // `_shiftset/店舗id` の中のキー
const SHIFT_LINE_MARK = '{足りない日}';  // ここに足りない日が入ります

/* -------- 募集を始めるときの文に使う印 --------
 *
 * ★`{足りない日}` は行そのものを入れかえますが、こちらは**言葉1つ**を
 *   入れかえます。`{期限}` は「9月25日（金）」のような形になります。
 * ★`{営業する日}` だけは、当てはまる日がなければ**その行ごと落とします。**
 *   定休日に営業する日がない店舗の方が多いためです（→ shiftLineFillMarks）。
 */
const SHIFT_LINE_MARK_HALF = '{期間}';        // 「9月前半」「9月後半」
const SHIFT_LINE_MARK_DUE  = '{期限}';        // 「9月25日（金）」
const SHIFT_LINE_MARK_OPEN = '{営業する日}';  // 「9/22（火）」。なければ行ごと消えます

/**
 * LINEに送る文の、初めの形
 *
 * ★店舗ごとにマネージで直せます（→ `manage/js/admin.js` の「LINEに送る文」）。
 *   直していない店舗は、ここに書いた文をそのまま使います。
 * ★`＠All` は入れていません。**貼り付けてもメンションになりません。**
 *   LINEのメンションは文字ではなく、打つときにアプリが付ける印だからです。
 *   文字の「＠All」を貼っても、ただの文字として送られます（2026-09-10）。
 */
const SHIFT_LINE_KINDS = [
  {
    id: 'open',
    name: 'シフト募集を始めるとき',
    // ★3行目は、定休日なのに営業する日があるときだけ出ます。
    //   バグる・おいでんテラスは火曜、ちゃこるは日曜が定休日なので、
    //   その曜日に「この日は営業する」と入れた日がここに出ます。
    //   定休日のない店舗（こじゃれ・炭まろ・popo）では**行ごと消えます**
    text: `${SHIFT_LINE_MARK_HALF}のシフト提出をお願いします！\n`
      + `期限は${SHIFT_LINE_MARK_DUE}までです！\n`
      + `${SHIFT_LINE_MARK_OPEN}は営業するので出れる人は提出お願いします！`,
    // その文に**必ず入っていてほしい**印。保存のときに聞き直します
    marks: [SHIFT_LINE_MARK_HALF, SHIFT_LINE_MARK_DUE],
  },
  {
    id: 'ask',
    name: '足りない人をさがすとき',
    text: `${SHIFT_LINE_MARK}\n\n少しでも入れる人いたらお願いします！`,
    marks: [SHIFT_LINE_MARK],
  },
  {
    id: 'done',
    name: 'シフトを確定したとき',
    text: `シフト確定しました！\n各自確認をお願いします！\n\n${SHIFT_LINE_MARK}\n出れる人がいたら連絡ください！`,
    marks: [SHIFT_LINE_MARK],
  },
];

/** その店舗の、その文（直していなければ初めの形） */
function shiftLineTextOf(storeId, kindId) {
  const 素 = SHIFT_LINE_KINDS.find((k) => k.id === kindId);
  if (!素) return '';
  try {
    if (typeof Store !== 'undefined' && storeId) {
      const v = (Store.getDay(SHIFT_SET_STORE, storeId).items || {})[SHIFT_LINE_KEY];
      if (v && typeof v[kindId] === 'string') return v[kindId];
    }
  } catch (e) {
    // 設定が読めなくても、初めの形で動かします
  }
  return 素.text;
}

/**
 * 文の中の `{足りない日}` を、足りない日の行に入れかえます
 *
 * ★足りない日が1日もないときは、**その行ごと落とします**。
 *   空行だけが残ると、送る文に意味のないすき間ができます。
 * ★`{足りない日}` を消してしまった文でも、足りない日があれば**最後に足します**。
 *   黙って落とすと、「送ったのに日にちが入っていなかった」ことになります。
 */
function shiftLineFill(text, 行) {
  const list = Array.isArray(行) ? 行 : [];
  const out = [];
  let 入れた = false;
  String(text || '').split('\n').forEach((line) => {
    if (line.indexOf(SHIFT_LINE_MARK) < 0) { out.push(line); return; }
    入れた = true;
    if (!list.length) return;
    list.forEach((l, i) => out.push(i === 0 ? line.replace(SHIFT_LINE_MARK, l) : l));
  });
  if (!入れた && list.length) {
    if (out.length) out.push('');
    list.forEach((l) => out.push(l));
  }
  while (out.length && !out[0].trim()) out.shift();
  while (out.length && !out[out.length - 1].trim()) out.pop();
  return out.join('\n');
}

/**
 * 文の中の `{期間}` `{期限}` `{営業する日}` を入れかえます
 *
 * ★`shiftLineFill`（足りない日）と分けてあります。あちらは**行を増やす**もの、
 *   こちらは**言葉1つを差しかえる**ものだからです。1つにまとめると、
 *   どちらの向きに動くのかが読めなくなります。
 * ★中身が空の印は、**その行ごと落とします**（`落とす` に並べたものだけ）。
 *   定休日に営業する日がない店舗の方が多く、「は営業するので…」だけが
 *   残ると、何の日か分からない文が送られてしまいます。
 */
function shiftLineFillMarks(text, 表, 落とす) {
  const 消す = Array.isArray(落とす) ? 落とす : [];
  const out = [];
  String(text || '').split('\n').forEach((line) => {
    const 空で消す = 消す.some((印) => line.indexOf(印) >= 0 && !String(表[印] || '').trim());
    if (空で消す) return;
    let 行 = line;
    Object.keys(表).forEach((印) => {
      行 = 行.split(印).join(String(表[印] == null ? '' : 表[印]));
    });
    out.push(行);
  });
  while (out.length && !out[0].trim()) out.shift();
  while (out.length && !out[out.length - 1].trim()) out.pop();
  return out.join('\n');
}

/** 「9月前半」「9月後半」 */
function shiftHalfLabel(m, half) {
  return `${m}月${half === 1 ? '前半' : '後半'}`;
}

/**
 * 提出の期限を、文の中に置ける形にします（「9月25日（金）」）
 *
 * ★`shiftDueLabel` は末尾に「まで」が付きます。文の側に「までです！」と
 *   書いてあるので、そのまま使うと「まででまでです」になります
 */
function shiftDueText(dateStr, dowNames) {
  if (!dateStr) return '';
  const [, m, d] = dateStr.split('-').map(Number);
  const dow = new Date(dateStr.replace(/-/g, '/')).getDay();
  return `${m}月${d}日（${dowNames[dow]}）`;
}

/** 半角の数字を全角にします（１２３…） */
function shiftZen(n) {
  return String(n).replace(/[0-9]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0xFEE0));
}

/**
 * 足りない人数の一覧を読みます
 *
 * ★はじめは「足りる・足りない」の2つだけで、['dinner|k'] のような
 *   一覧で持っていました。その形で保存されたものは「1人」として読みます。
 */
function shiftShortMap(v) {
  const out = {};
  if (Array.isArray(v)) {
    v.forEach((k) => { if (typeof k === 'string' && k) out[k] = 1; });
    return out;
  }
  if (v && typeof v === 'object') {
    Object.keys(v).forEach((k) => {
      const n = Math.floor(Number(v[k]));
      if (n > 0) out[k] = Math.min(n, SHIFT_SHORT_MAX);
    });
  }
  return out;
}

/**
 * 見本・テスト用の人か
 *
 * ★提出ページがちゃんと動いているかを確かめるための番号です。
 *   名前に「テスト」が入っている人は、Mine やワークスの
 *   シフト作成にはいっさい出しません（名簿の数にも入れません）。
 *   マネージの「シフトに入る人」には出るので、番号は配れます。
 */
function isShiftTester(name) {
  return String(name || '').indexOf('テスト') >= 0;
}

/** 見本（テスト用）の人の名前。店舗ごとに1人ずつ作ります */
const SHIFT_TESTER_NAME = 'テスト';

/**
 * その店舗で「シフトに入る人」（名簿と番号）を出すか
 *
 * ★名簿は**全店舗**に出します。まだシフトを組んでいない店舗でも、
 *   名前と番号を先に用意でき、見本（テスト用）も作れるようにするためです。
 * ★シフトを**組む**ところ（希望の取り込み・表・印刷）は
 *   SHIFT_STORES の店舗だけです（shiftBuilds）。
 */
function shiftRosterShows() {
  return true;
}

/* -------- 番号の申請（番号をまだ持っていない人。2026-09-24） --------
 *
 *  アルバイトが提出ページで「申請」→ 店長がワークス・マインの名簿で承認 → その人の端末に番号が自動で入ります。
 *  行は `_shiftreq/<店舗id>-<申請id>` = { n: 名前, at: 出した時刻, h: 合言葉の印, st: 'wait'|'ok', p: 持ち場, c: 番号, got: 受け取った時刻 }。
 *  ★お店は複数選べます（2026-09-24、ko-dai さんの指示）。提出ページは**同じ合言葉で店ごとに**申請するので、
 *    店ごとに1行ずつでき、**申請id はどの店でも同じ**です（申請id は合言葉の印だから）。
 *    店ごとに別々に承認し、承認された店だけで提出できます。**番号は1人に1つ**で、2つ目の店の承認は
 *    1つ目の店の番号をそのまま使います（→ js/app.js の shiftReqApprove・下の shiftCodeFrom）。
 *  ★行を書くのはサーバー（cloudflare/worker.js の「申請」の節）と、承認・断るの専用の書き込み（shiftApprove／shiftDeny）だけです。
 *  ★決まりは 決裁.md（2026-09-24 夕・夜）。本部の条件と、ko-dai さんの判断（ワークスで承認・数の上限なし）
 * ---------------------------------------------------------- */
const SHIFT_REQ_STORE = '_shiftreq';
/**
 * ★申請の画面を出すか（提出ページの「番号をまだ持っていない」と、名簿の承認の欄）
 *
 *   false … 出さない・送らない（何も起きません）
 *   true  … 出す
 *
 * ★**GAS（シフト.gs・コード.gs）と Cloudflare を本番に貼り終えるまで、true にしないでください。**
 *   本番の Cloudflare が申請を知らないうちに提出ページから申請が届くと、「番号のまちがい」と数えられ、
 *   **12回で全員の提出が約10分止まります。**（2026-09-24、ジャーナルの公開と一緒に出すため、止めた形で置きました）
 * ★2026-09-24 夜に true にしました。その前に、本番で次の版を測って確かめてあります：
 *   Cloudflare `e23ef921`（申請の受け口・承認と断る）／GAS コード.gs `d52b7818`・シフト.gs `b09eca64`。
 *   ★止めるときは、ここを false にして公開するだけです（サーバーは貼り直さなくてかまいません）
 */
const SHIFT_REQ_ON = true;
/** これより古い申請は出さず、名簿を開いたときに片づけます（サーバーも「見つかりません」を返します） */
const SHIFT_REQ_DAYS = 14;

/**
 * 申請id から番号を決める（同じ id なら、どの端末で作っても同じ番号）
 *
 * ★複数の店にまとめて申請した人を、2つの店がほぼ同時に承認したときのためです。
 *   承認の前に最新を取り直しますが（js/app.js の shiftReqFresh）、それでもすれ違うと
 *   店ごとに別の番号ができ、その人は片方の店でしか提出できなくなります。
 *   同じ id から同じ番号を作れば、すれ違っても番号は1つです。
 * ★申請id は会社の鍵で作った印なので（cloudflare/worker.js の「申請」）、番号の並びに癖は出ません。
 *   id は PIN のある端末にしか届かず、その端末では名簿の番号もそのまま見られるので、見える人は増えません。
 * ★もう誰かが使っている番号は飛ばします（`used`）。作れなければ ''。
 */
function shiftCodeFrom(seed, used) {
  const taken = new Set((used || []).map(String));
  const top = 10 ** SHIFT_CODE_LENGTH;
  const low = 10 ** (SHIFT_CODE_LENGTH - 1);
  for (let i = 0; i < 50; i += 1) {
    // FNV-1a（32ビット）。合言葉の印は元から散らばっているので、分ければ足ります
    let h = 2166136261;
    const text = `${seed}|${i}`;
    for (let j = 0; j < text.length; j += 1) {
      h ^= text.charCodeAt(j);
      h = Math.imul(h, 16777619) >>> 0;
    }
    const n = String(low + (h % (top - low)));
    if (!taken.has(n)) return n;
  }
  return '';
}

/* -------- 他店舗にも所属している人 -------- */

/**
 * 2つ以上の店舗に入っている人の表しかた
 *
 * ★**同じ番号を、両方の店舗の名簿に入れておく**だけです。新しい持ち物は増やしません。
 *   こうすると、どちらの店舗から見ても同じ状態に見えます。
 *   こじゃれで「炭まろにも所属」を押すと、炭まろの名簿にもその人が出て、
 *   炭まろ側でも押された状態になります。**同じ人を二重に登録する手間が消えます。**
 *
 * ★前は「同じ名前なら同じ人」と見ていましたが、やめました。
 *   同じ名前の別人がいると、勝手に結ばれてしまうためです。
 *   いまは**押して決めたときだけ**結ばれます。
 *
 * ★番号はその人のものなので、どの店舗から出しても同じ人として届きます。
 */

/** その番号の人が入っている店舗（名簿に同じ番号があるところ全部） */
function shiftLinkedStores(code) {
  const want = String(code || '');
  if (!want) return [];
  const map = ShiftStaff.all();
  return STORES.map((s) => s.id)
    .filter((id) => (map[id] || []).some((p) => String(p.c || '') === want));
}

/**
 * その人が入る店舗を決め直す
 *
 * ★入れる店舗には**同じ番号**で足し（名前は渡された名前。「他店舗にも所属」では、足す店ごとに聞いた名前）、外す店舗からは消します。
 * ★★**名前は店ごとです**（2026-09-24、ko-dai さんの指示「店舗間で変更が連動せず」）。
 *   もう入っている店の名前は**書き換えません**。前は「名前だけそろえます」で、よその店の名前を上書きしていました。
 * ★もとの店舗は必ず残します（そこから押しているので、外せてしまうと
 *   その人がどこにも居なくなります）。
 * ★★**人は番号で見ます。名前では見ません**（2026-09-18 に直しました。本部の残り③の①）。
 *   前は「足す先に同じ名前の人がいたら、その人の番号をこちらに合わせる」
 *   「外す店舗に同じ名前の人がいたら消す」になっていて、**同じ名前の別の人**の
 *   番号を書き換えたり、名簿から消したりしていました。画面では気づけません。
 * ★足す先に**同じ名前で別の番号の人**がいるときは、押した人に聞いてから
 *   （→ shiftLinkNameClash）、「同じ人」と決めた店舗（`mergeInto`）だけ1人にまとめます。
 *   まとめないなら、その店舗には足しません。名簿は1店舗の中で名前が重なれない
 *   （ShiftStaff.save が後ろの人を落とす）ので、別の人なら名前を変えてもらいます。
 */
function shiftSetLinked(fromStore, name, code, stores, mergeInto) {
  const map = ShiftStaff.all();
  const want = new Set([fromStore, ...(stores || [])]);
  const まとめる = new Set(mergeInto || []);
  const 同じ番号 = (p) => String(p.c || '') === String(code);

  STORES.forEach((s) => {
    const id = s.id;
    const list = (map[id] || []).slice();
    const at = list.findIndex(同じ番号);

    if (want.has(id)) {
      if (at >= 0) {
        // もう入っている。★名前は、その店のまま（店ごとに違ってよい）
      } else {
        const 同名 = id === fromStore ? -1 : list.findIndex((p) => p.n === name);
        if (同名 >= 0) {
          if (!まとめる.has(id)) return;   // 聞いていない・まとめないと決めた → 足さない
          // 番号が変わるので、送りずみの印は外します（送り直しが要るため）
          list[同名] = { ...list[同名], n: name, c: code, s: false };
        } else {
          list.push({ n: name, c: code, s: false, p: '' });
        }
      }
    } else if (at >= 0 && id !== fromStore) {
      list.splice(at, 1);   // ★外すのは、番号が同じ人だけです
    }
    if (list.length) map[id] = list;
    else delete map[id];
  });
  return ShiftStaff.save(map);
}

/**
 * 足す先に、同じ名前で**別の番号**の人がいるか
 *
 * ★いれば、その店舗のその人（なければ null）。同じ番号の人がもういれば null です
 *   （すでに同じ人として入っているため）。「他店舗にも所属」を押したときに、
 *   足す前にこれで聞きます。
 */
function shiftLinkNameClash(storeId, name, code) {
  const list = ShiftStaff.all()[storeId] || [];
  if (list.some((p) => String(p.c || '') === String(code))) return null;
  return list.find((p) => p.n === name) || null;
}

/**
 * 「他店舗にも所属」で1店舗を足す／外す（ワークス・マイン・マネージで同じもの）
 *
 * ★★足すときは、**その店の名簿に入れる名前を聞きます**（2026-09-28、ko-dai さんの指示
 *   「他店舗にも所属を押したときや、複数店舗で申請をしても、表示する名前は店舗ごとに決めれるように」）。
 *   はじめは、いま押している店の名前が入っています。そのまま「OK」なら今までどおりです。
 *   前は押した店の名前で入り、向こうの店で「名前を直す」を押さないと変えられませんでした。
 * ★足す先に同じ名前の別の番号の人がいたら、ここで聞きます（聞いた名前で見ます）。
 *   同じ人なら1人にまとめ、別の人なら足しません（名前を変えてからもう一度）。
 * ★名前の決まりは「名前を直す」（shiftRename）と同じです：空はだめ・20文字まで・「テスト」を足したり外したりしない。
 * ★外すときは聞きません。
 * ★返り値：変えたら true、やめたら false
 */
function shiftToggleLinked(fromStore, person, storeId) {
  const いま = new Set(shiftLinkedStores(person.c));
  const 外す = いま.has(storeId);
  const next = new Set(いま);
  let まとめる = [];
  let 名前 = person.n;
  if (外す) {
    next.delete(storeId);
  } else {
    const 店 = getStore(storeId) || {};
    const 答え = window.prompt(`${店.name || storeId}の名簿に入れる名前を決めてください（名前は店ごとです）。\n`
      + `そのままでよければ「OK」を押してください。`, person.n);
    if (答え === null || 答え === undefined) return false;   // やめた
    名前 = String(答え).replace(/\s+/g, ' ').trim();
    if (!名前) {
      window.alert('名前を入れてください');
      return false;
    }
    if (Array.from(名前).length > 20) {
      window.alert('名前は20文字までにしてください');
      return false;
    }
    if (isShiftTester(名前) !== isShiftTester(person.n)) {
      window.alert('名前に「テスト」を足したり外したりはできません（見本の人かどうかが変わるため）');
      return false;
    }
    const clash = shiftLinkNameClash(storeId, 名前, person.c);
    if (clash) {
      const ok = window.confirm(`${店.name || storeId}の名簿に、同じ名前の「${名前}」さんがもういます。\n\n`
        + `同じ人なら「OK」を押してください。1人にまとめます。\n`
        + `★${店.name || storeId}で配っていた番号は使えなくなり、この人の番号に変わります。\n\n`
        + `別の人なら「キャンセル」を押して、名前を変えてから`
        + `（例：${名前}（${店.short || ''}））選び直してください。`);
      if (!ok) return false;
      まとめる = [storeId];
    }
    next.add(storeId);
  }
  shiftSetLinked(fromStore, 名前, person.c, [...next], まとめる);
  return true;
}

/**
 * その人の番号を作り直す（前の番号では入れなくなります）
 *
 * ★★**他店舗にも所属している店の名簿も、同じ新しい番号に替えます**
 *   （2026-09-18 に直しました。本部の残り③の②）。
 *   前（`ShiftStaff.reissue`、js/storage.js）は**その店の名簿だけ**替えていて、
 *   向こうの名簿には古い番号が残りました。GAS は番号で店を見るので、
 *   **古い番号のままその店で入れて、新しい番号ではその店に入れない**形でした。
 * ★js/storage.js は本部のファイルなので、直した方をここに置いています。
 * ★返り値：替えた店舗の id（その人が入っている全部）
 */
function shiftReissue(storeId, name) {
  const map = ShiftStaff.all();
  const who = (map[storeId] || []).find((p) => p.n === name);
  if (!who) return [];
  const 前 = String(who.c || '');
  const 新 = makeShiftCode(ShiftStaff.codes());
  const 替えた = [];
  Object.keys(map).forEach((id) => (map[id] || []).forEach((p) => {
    if (p === who || (前 && String(p.c || '') === 前)) {
      p.c = 新;
      // 番号が変わったら、送りずみの印は外します（送り直しが要るため）
      p.s = false;
      if (!替えた.includes(id)) 替えた.push(id);
    }
  }));
  ShiftStaff.save(map);
  // ★「高校生」の印は番号で持っているので、新しい番号へ移します（→ 高校生の節）
  shiftMarkMove(前, 新);
  return 替えた;
}

/**
 * 名前だけを直す（★番号はそのまま。2026-09-24、ko-dai さんの指示）
 *
 * ★名簿の大きな欄で名前を書き換えると「前の人が消えて、新しい人が増えた」になり、**番号が変わります**
 *   （→ shiftRosterConfirm）。承認で番号を受け取った人は、それで入れなくなります。
 *   こちらは**番号を変えずに名前だけ**替えるので、その人はそのまま入れます。
 * ★★**直すのは、この店の名簿だけです**（2026-09-24、ko-dai さんの指示「名前の変更は店舗間で連動せず、
 *   店舗ごとに同じ番号の人の名前が登録できるように」）。他店舗にも所属している人でも、よその店の名前は変わりません。
 *   前は同じ番号の人を全部の店で替えていました。★番号は全部の店で1つのままです（番号を作り直すときは shiftReissue で全部の店）。
 * ★この店に**同じ名前の別の人**がいれば、直しません（名簿は1つの店に同じ名前を2人入れられません）。
 * ★提出ページには、開いた店の名前で出ます。出した希望にも、その店の名前で入ります（cloudflare/worker.js・gas/シフト.gs の shiftWhoAt）。
 * ★替えないもの：組みおわったシフト（前の名前のまま残ります）／直す前に出してもらっていた希望（取り込むと前の名前で入ります）。
 *   希望の行は番号で持っているので、次に出し直してもらえば新しい名前になります。
 * ★見本（名前に「テスト」）かどうかが変わる直しはさせません（見本かどうかが、シフトに出るかを決めるため）。
 * 返り値 { ok: true, stores: [直した店舗＝この店だけ] } ／ { ok: false, error }
 */
function shiftRename(storeId, oldName, newName) {
  const name = String(newName === null || newName === undefined ? '' : newName).replace(/\s+/g, ' ').trim();
  if (!name) return { ok: false, error: '新しい名前を入れてください' };
  if (Array.from(name).length > 20) return { ok: false, error: '名前は20文字までにしてください' };
  if (name === oldName) return { ok: false, error: '名前が変わっていません' };
  if (isShiftTester(name) !== isShiftTester(oldName)) {
    return { ok: false, error: '名前に「テスト」を足したり外したりはできません（見本の人かどうかが変わるため）' };
  }
  const map = ShiftStaff.all();
  const list = map[storeId] || [];
  const who = list.find((p) => p.n === oldName);
  if (!who) return { ok: false, error: `「${oldName}」さんが名簿に見つかりません（他の端末で直されたかもしれません。開き直してください）` };
  if (list.some((q) => q !== who && q.n === name)) {
    const 店 = getStore(storeId) || {};
    return { ok: false, error: `${店.name || storeId}の名簿に、同じ名前の「${name}」さんがもういます。別の名前にしてください` };
  }
  who.n = name;
  ShiftStaff.save(map);
  // ★「高校生」の印は番号で持っているので付いたままです。アルバイトの画面へ渡す名前だけの写しを、新しい名前に合わせます
  shiftHsPublish(storeId);
  return { ok: true, stores: [storeId] };
}

/** その店舗でシフトを組むか（名簿だけの店舗と見分けます） */
function shiftBuilds(storeId) {
  return SHIFT_STORES.includes(storeId);
}

/**
 * ワークスとマインの業務一覧に「シフト」を出すか
 *
 * ★`js/config.js` の「5) 業務の一覧」は本部のものなので、
 *   あちらからはこの関数を呼んでもらいます。出す条件を変えたくなったら、
 *   **ここだけ**直せば済むようにしてあります。
 */
function shiftTaskShows(storeId) {
  return shiftBuilds(storeId) || shiftRosterShows(storeId);
}

/** シフトを組むときに出す人だけ（見本は外します） */
function shiftBuildNames(storeId) {
  return ShiftStaff.list(storeId).filter((n) => !isShiftTester(n));
}

/** そのマスで、あと何人欲しいか */
function shiftShortOf(day, slotId, laneId) {
  return (day.short || {})[shiftShortKey(slotId, laneId)] || 0;
}

/** その希望が、組んだ表のどの枠に入るか（F はランチへ） */
function shiftSlotFor(wishSlotId) {
  return wishSlotId === SHIFT_FULL_ID ? 'lunch' : wishSlotId;
}

/**
 * 同じ日に一緒に選べない組み合わせ
 *
 * F はランチとディナーの両方に入るという意味なので、
 * F を押したらランチとディナーは消え、ランチかディナーを押したら F が消えます。
 */
function shiftClashes(slotId) {
  if (slotId === SHIFT_FULL_ID) return ['lunch', 'dinner'];
  if (slotId === 'lunch' || slotId === 'dinner') return [SHIFT_FULL_ID];
  return [];
}

/**
 * その枠で最初に選ばれている時刻
 *
 * ★どの枠にも必ず時刻があります。時刻なしでシフトに入れられると、
 *   表を見たときに「何時から来るのか分からない人」ができてしまうためです。
 */
function shiftDefaultTime(storeId, slotId) {
  const slot = getShiftSlot(storeId, slotId);
  if (!slot || !slot.times.length) return '';
  // ★`every` の枠（こじゃれ・炭まろ・ちゃこる・おいでんテラス）は、普段の時刻を
  //   持ちません（2026-09-18、ko-dai さんの指示）。**空のまま**にして、選んでもらいます。
  //   時刻の入っていない人は、表では名前だけで出ます（時刻順の一番下）
  if (slot.every) return '';
  return slot.pick && slot.times.includes(slot.pick) ? slot.pick : slot.times[0];
}

/**
 * 時と分を**別々に回して**選ぶ（`every` の枠。2026-09-18、ko-dai さんの指示）
 *
 * ★iPhone では select が回して選ぶ形（ホイール）で出ます。15分おきの営業は
 *   17:00〜22:00 で21個あり、ボタンで並べると選びにくいためです。
 * ★時を選ぶと、分はいまの分がその時にあればそのまま、なければ一番早い分にします
 *   （22時は 00分 しかない、など）。時を「—」にすると空（選んでいない）です。
 * ★いまの値が並びにないとき（前の時刻のまま残っている人など）も、消さずに出します。
 *
 *   times  … 選べる時刻（'17' '17.25' …）
 *   value  … いまの時刻（空なら「—」）
 *   onPick … 選び直したら、新しい時刻（または空）で呼びます
 *   selClass … select に付ける見た目（画面ごとに違うため）
 *   おまけ … 時刻でない選び先（[{ value: 'L', label: 'ラスト' }] の形。なくてもよい）。
 *            時の並びの一番下に出ます。選ぶと分は選べなくなり、onPick にその value が渡ります
 *            （4店舗の退勤の「ラスト」。2026-10-08）。★value に数字を入れないこと（時と見分けられなくなります）
 */
function shiftWheel(times, value, onPick, selClass, おまけ) {
  const 並び = (times || []).slice();
  const おまけ一覧 = (おまけ || []).filter((x) => x && x.value && !isFinite(Number(x.value)));
  const おまけか = (v) => おまけ一覧.some((x) => x.value === v);
  const いま = value === undefined || value === null ? '' : String(value);
  if (いま !== '' && !おまけか(いま) && !並び.includes(いま)) 並び.push(いま);
  const 時の = {};
  並び.forEach((t) => {
    const h = Math.floor(Number(t));
    if (!isFinite(h)) return;
    (時の[h] = 時の[h] || []).push(t);
  });
  Object.keys(時の).forEach((h) => 時の[h].sort((a, b) => Number(a) - Number(b)));
  const 時一覧 = Object.keys(時の).map(Number).sort((a, b) => a - b);
  const 分の字 = (t) => String(Math.round((Number(t) - Math.floor(Number(t))) * 60)).padStart(2, '0');

  const wrap = document.createElement('div');
  wrap.className = 'shift-wheel';
  wrap.style.cssText = 'display:flex;align-items:center;gap:6px;';
  const 時sel = document.createElement('select');
  const 分sel = document.createElement('select');
  [時sel, 分sel].forEach((x) => {
    x.className = selClass || '';
    x.style.flex = '1 1 0';
    x.style.minWidth = '0';
  });
  時sel.setAttribute('aria-label', '時');
  分sel.setAttribute('aria-label', '分');

  const いまの時 = いま === '' || おまけか(いま) ? '' : String(Math.floor(Number(いま)));
  const 空 = document.createElement('option');
  空.value = '';
  空.textContent = '—';
  時sel.appendChild(空);
  時一覧.forEach((h) => {
    const o = document.createElement('option');
    o.value = String(h);
    o.textContent = `${h}時`;
    if (String(h) === いまの時) o.selected = true;
    時sel.appendChild(o);
  });
  おまけ一覧.forEach((x) => {
    const o = document.createElement('option');
    o.value = x.value;
    o.textContent = x.label;
    if (x.value === いま) o.selected = true;
    時sel.appendChild(o);
  });
  const 分を並べる = (h, 選ぶ) => {
    分sel.innerHTML = '';
    if (h === '') {
      const o = document.createElement('option');
      o.value = '';
      o.textContent = '—';
      分sel.appendChild(o);
      分sel.disabled = true;
      return;
    }
    分sel.disabled = false;
    (時の[h] || []).forEach((t) => {
      const o = document.createElement('option');
      o.value = t;
      o.textContent = `${分の字(t)}分`;
      if (t === 選ぶ) o.selected = true;
      分sel.appendChild(o);
    });
  };
  分を並べる(いまの時, いま);

  時sel.addEventListener('change', () => {
    const h = 時sel.value;
    if (h === '') { 分を並べる('', ''); onPick(''); return; }
    // おまけ（ラスト）は時刻ではないので、分は選べなくします
    if (おまけか(h)) { 分を並べる('', ''); onPick(h); return; }
    const 前の分 = 分sel.value ? 分の字(分sel.value) : '';
    const その時 = 時の[h] || [];
    const t = その時.find((x) => 分の字(x) === 前の分) || その時[0] || '';
    分を並べる(h, t);
    onPick(t);
  });
  分sel.addEventListener('change', () => onPick(分sel.value));

  const コロン = document.createElement('span');
  コロン.textContent = '：';
  wrap.append(時sel, コロン, 分sel);
  return wrap;
}

/**
 * '17.5' → '17:30'（読みやすい書き方）
 *
 * 中では「時」を小数で持っています。11.5 なら11時半、11.25 なら11時15分。
 */
function shiftTimeText(t) {
  const v = String(t === null || t === undefined ? '' : t);
  if (v === '') return '';
  const n = Number(v);
  if (!isFinite(n)) return '';
  const h = Math.floor(n);
  const mi = Math.round((n - h) * 60);
  return `${h}:${String(mi).padStart(2, '0')}`;
}

/**
 * 書いてもらった時刻を、中で持つ形に直す
 *
 *   18:30 → '18.5' ／ 1830 → '18.5' ／ 18 → '18' ／ 18時30分 → '18.5'
 *   １８：３０ のような全角も読みます。
 *   読めなければ null を返します（そのときは直しません）。
 *
 * ★どの端末でも使えます。ボタンで足りない時刻は、ここから入れてください。
 */
function shiftTimeFrom(text) {
  const raw = toHalfWidth(String(text || '')).replace(/\s/g, '');
  if (!raw) return null;
  // 「18時30分」「18時」も読めるようにします
  const s2 = raw.replace(/時/g, ':').replace(/分/g, '');

  let h = null;
  let mi = 0;
  let m = /^(\d{1,2}):(\d{1,2})$/.exec(s2);          // 18:30
  if (m) { h = Number(m[1]); mi = Number(m[2]); }
  if (h === null) {
    m = /^(\d{1,2}):?$/.exec(s2);                    // 18 ／ 18:
    if (m) { h = Number(m[1]); mi = 0; }
  }
  if (h === null) {
    // 11.5 は「11時半」。今のシフト表で (11.5) と書いているのと同じ読み方です
    m = /^(\d{1,2})\.(\d{1,2})$/.exec(raw);
    if (m) { h = Number(m[1]); mi = Math.round(Number('0.' + m[2]) * 60); }
  }
  if (h === null) {
    m = /^(\d{1,2})(\d{2})$/.exec(raw);              // 1830 の書き方
    if (m) { h = Number(m[1]); mi = Number(m[2]); }
  }
  if (h === null || h < 0 || h > 29 || mi < 0 || mi > 59) return null;
  return shiftTimeKey(h + mi / 60);
}

/**
 * 中で持つ形にそろえる
 *
 * ★ちょうどの時刻は '18'、半なら '18.5' と、余計な 0 を付けません。
 *   ボタン（'11' '11.5' …）と同じ書き方にそろえないと、
 *   選んだボタンに色が付かなくなります。
 */
function shiftTimeKey(hours) {
  const mi = Math.round(hours * 60);
  const v = mi / 60;
  return Number.isInteger(v) ? String(v) : String(Math.round(v * 10000) / 10000);
}

/**
 * 表に書くときの時刻
 *
 *   17    → 17:00      17.5  → 17:30      11.25 → 11:15
 *   既定の時刻の人には、何も付けません（ランチの11時など）。
 *
 * ★以前は ⑰ や (17.5) と書いていましたが、読みちがえるので
 *   全部「時:分」にそろえました。
 */
function shiftTimeMark(storeId, slotId, t) {
  const v = String(t === null || t === undefined ? '' : t);
  // ★入っている時刻は、必ず全部書きます。
  //   前は「普段の時刻の人は書かない」ことにしていましたが、
  //   11時の人だけ時刻が出ないのは、かえって分かりにくいためです
  if (!getShiftSlot(storeId, slotId) || v === '') return '';
  return shiftTimeText(v);
}

/** 表に出す1人分（'18:00 そう' のような形） */
function shiftNameText(storeId, slotId, entry) {
  const mark = shiftTimeSpan(storeId, slotId, entry);
  const name = String((entry && entry.n) || '') + helpFromLabel(entry);
  return mark ? `${mark} ${name}` : name;
}

/**
 * ヘルプで来た人なら「（ちゃこる）」、そうでなければ空
 *
 * ★名前を出すところ（組む画面の表・印刷・提出ページ・絵）は、全部
 *   shiftNameText を通るので、**ここ1か所**で付きます（2026-09-18）。
 * ★店舗は短い名前（`short`）です。印刷は1列が狭く、長い名前に合わせて
 *   字が小さくなるためです。
 */
function helpFromLabel(entry) {
  const from = entry && entry[HELP_FROM_KEY];
  if (!from) return '';
  const st = typeof getStore === 'function' ? getStore(from) : null;
  return `（${(st && (st.short || st.name)) || from}）`;
}

/**
 * 表に出す時刻。**退勤まで入っていれば「10:00〜15:00」と出します**
 *
 * ★うしろが付くのは、退勤を持つ店舗だけです（shiftUsesEnd）。
 *   時刻を入れる店舗（popo）と、社員側だけで退勤を決める4店舗（こじゃれ・炭まろ・ちゃこる・おいでんテラス。
 *   2026-10-08）。4店舗は「17:00〜22:00」の他、「17:00〜ラスト」とも出ます（→ shiftEndText）。
 *   枠で選ぶだけの店舗（バグる）は退勤を持たないので、今までどおり「10:00」です。
 * ★組む画面の表・印刷・絵・アルバイトの「決まったシフト」は、全部ここを通ります。
 */
function shiftTimeSpan(storeId, slotId, entry) {
  const at = entry && entry.t;
  if (at === undefined || at === null || at === '') {
    // ★社員側だけで退勤を決める店舗は、開始が入っていなくても、決めた退勤を「〜22:30」「〜ラスト」と出します。
    //   4店舗は、希望を出していない人を時刻を選ばずに足すと、開始が空のまま入ります（名前だけの札）。
    //   そこで退勤だけ決めたときに何も出ないと、決めたはずの退勤が見えなくなります
    const 退勤だけ = entry && shiftStaffEnd(storeId) && getShiftSlot(storeId, slotId) ? shiftEndText(entry.e) : '';
    return 退勤だけ ? `〜${退勤だけ}` : '';
  }

  // ★時刻を入れる店舗（popo）では、枠が引けるかを見ません。
  //   時刻はその人自身のものなので、枠の設定に左右されてはいけません。
  //   前は枠が引けないと時刻ごと消えていました（使わない設定にした枠に
  //   人が残っていると、名前だけになって何時の人か分からなくなります）
  if (!shiftUsesRange(storeId)) {
    const mark = shiftTimeMark(storeId, slotId, at);
    // ★社員側だけで退勤を決める店舗は、退勤が入っている人だけ、うしろを付けます
    const 退勤 = mark && shiftStaffEnd(storeId) ? shiftEndText(entry.e) : '';
    return 退勤 ? `${mark}〜${退勤}` : mark;
  }

  const from = shiftTimeText(at);
  const 退勤 = shiftEndText(entry && entry.e);
  return 退勤 ? `${from}〜${退勤}` : from;
}

/**
 * 組む画面の名前の札で、**上の段に出す時刻**の見た目
 *
 * ★2026-10-07、ko-dai さん「時間が変な部分で改行されてしまうので、上段に時間、下段に名前になるように」（popo）。
 *   同じ日に「他の店舗も二段に揃えてください」で、**全部の店舗**が上の段に時刻・下の段に名前になりました。
 *   使うのは js/app.js の shiftChipFill（本物の表）と、シフトの使い方の見本の表です。**ここ1か所**で決めます。
 * ★時刻は折り返しません（`white-space:nowrap`）。札は `word-break: break-all` なので、何もしないと
 *   「10:30〜17:0／0」と時刻の途中で切れます。
 * ★`縮める`＝出勤〜退勤の時刻を入れる店舗（popo）。字を**札の幅に合わせて小さくします**。
 *   `100cqw` は札（`container-type:inline-size`）の中の幅で、「10:30〜17:00」は数字の幅をそろえると
 *   約7.1文字分なので、7.2 で割ると1行に収まります（幅 320・375・390・430・820 の画面で描いて測りました。
 *   430 で 10.6px、390 で 9.2px）。`cqw` の使えない古い端末では、その行ごと読み飛ばされて 11px になります。
 *   ★同じ表の中で大きさがばらつかないよう、popo では退勤のない「11:00」も同じ大きさです。
 * ★枠で選ぶ店舗（こじゃれ・バグるなど）の「17:00」は短いので、縮めません（名前と同じ大きさ）。
 */
function shiftChipTimeStyle(縮める) {
  return 'display:block;white-space:nowrap;word-break:normal;line-height:1.3;font-variant-numeric:tabular-nums;'
    + (縮める ? 'font-size:11px;font-size:min(12.5px, calc(100cqw / 7.2));' : '');
}

/**
 * 印刷の1マスで、時刻と名前を分けたもの
 *
 * ★1段8日だと1マスが17.8mmしかありません。時刻と名前を1行に並べると
 *   名前が6ptほどまで小さくなって読めなかったので、**2段に分けます**。
 *   時刻を名前の上の段に置くと、名前は1マスの幅をまるごと使えるので
 *   9pt以上にできます。どの時刻が誰のものかは、上下の並びで分かります。
 *
 * ★時刻は名前と同じ大きさです。「11:00」は5文字分（2.5）で、
 *   名前（4〜5文字分）より狭いので、同じ大きさにしても
 *   名前は小さくなりません。色だけ少しうすくして見分けます。
 */
const SHIFT_TIME_SCALE = 1;


/** F（通し）の人の名前のうしろに付く「 F」の分の幅 */
const SHIFT_FULL_MARK_EM = 0.9;

function shiftNameParts(storeId, slotId, entry) {
  return {
    time: shiftTimeSpan(storeId, slotId, entry),
    name: String((entry && entry.n) || ''),
    // ★F の人は名前のうしろに「 F」が付きます。この幅も数に入れないと、
    //   その人だけマスからはみ出ます。
    //   popo は塗るだけで字を出さないので、幅も要りません
    full: shiftShowsFullMark(storeId) && shiftIsFull(storeId, entry, slotId),
  };
}

/**
 * その1人分が、名前の大きさの何倍の幅になるか
 *
 * ★時刻は名前の上の段に出すので、幅は「名前の方が広ければ名前」で決まります。
 */
function shiftNameEm(parts) {
  const name = shiftTextEm(parts.name) + (parts.full ? SHIFT_FULL_MARK_EM : 0);
  const time = parts.time ? shiftTextEm(parts.time) * SHIFT_TIME_SCALE : 0;
  return Math.max(name, time);
}

/* -------- 祝日と、肉の日 -------- */

/** '9/21(月)祝' のような書き方（祝はかっこの外に出します） */
function shiftDayLabel(dateStr, dowNames) {
  const [y, m, d] = String(dateStr).split('-').map(Number);
  const dow = new Date(String(dateStr).replace(/-/g, '/')).getDay();
  return `${m}/${d}（${dowNames[dow]}）` + (isHoliday(y, m, d) ? '祝' : '');
}


/**
 * 日本の祝日かどうか
 *
 *  表に「祝」と出すためだけのものなので、名前は持ちません。
 *  ・日付が決まっているもの（元日・建国記念の日 …）
 *  ・第◯月曜のもの（成人の日・海の日・敬老の日・スポーツの日）
 *  ・春分・秋分（年で動くので、計算で出します）
 *  ・振替休日（日曜と重なった祝日の次の平日）
 *  ・国民の休日（祝日にはさまれた平日。9月に出ることがあります）
 *
 *  ★2099年までの決まりで作っています。法律が変わったら直してください。
 */
function isHoliday(y, m, d) {
  const set = holidaysOf(y);
  return set.has(`${m}-${d}`);
}

const holidayMemo = {};

function holidaysOf(y) {
  if (holidayMemo[y]) return holidayMemo[y];

  const fixed = [
    [1, 1], [2, 11], [2, 23], [4, 29], [5, 3], [5, 4], [5, 5],
    [8, 11], [11, 3], [11, 23],
  ];
  // 第◯月曜のもの  [月, 何番目]
  const mondays = [[1, 2], [7, 3], [9, 3], [10, 2]];

  const days = new Set();
  fixed.forEach(([mm, dd]) => days.add(`${mm}-${dd}`));
  mondays.forEach(([mm, nth]) => days.add(`${mm}-${nthMonday(y, mm, nth)}`));
  days.add(`3-${equinox(y, 20.8431)}`);   // 春分の日
  days.add(`9-${equinox(y, 23.2488)}`);   // 秋分の日

  const has = (dt) => days.has(`${dt.getMonth() + 1}-${dt.getDate()}`);

  // 国民の休日（前後を祝日にはさまれた平日）
  [...days].forEach((k) => {
    const [mm, dd] = k.split('-').map(Number);
    const next = new Date(y, mm - 1, dd + 2);
    const between = new Date(y, mm - 1, dd + 1);
    if (has(next) && !has(between) && between.getDay() !== 0) {
      days.add(`${between.getMonth() + 1}-${between.getDate()}`);
    }
  });

  // 振替休日（日曜と重なったら、次の祝日でない日）
  [...days].forEach((k) => {
    const [mm, dd] = k.split('-').map(Number);
    const dt = new Date(y, mm - 1, dd);
    if (dt.getDay() !== 0) return;
    const nx = new Date(y, mm - 1, dd);
    do { nx.setDate(nx.getDate() + 1); } while (has(nx));
    days.add(`${nx.getMonth() + 1}-${nx.getDate()}`);
  });

  holidayMemo[y] = days;
  return days;
}

/** その月の第 nth 月曜の日にち */
function nthMonday(y, m, nth) {
  const first = new Date(y, m - 1, 1).getDay();      // 0=日
  return 1 + ((8 - first) % 7) + (nth - 1) * 7;
}

/** 春分・秋分の日（1980〜2099年） */
function equinox(y, base) {
  return Math.floor(base + 0.242194 * (y - 1980) - Math.floor((y - 1980) / 4));
}

/**
 * 「肉の日」をはじめから入れておく店舗
 *
 * ★バグるだけです（2026-10-08、ko-dai さんの指示）。他の店舗には出しません。
 *   店舗を足すときは、ここに店舗の id を足してください。
 */
const SHIFT_MEAT_DAY_STORES = ['baguru'];

/**
 * その日にはじめから入れておくメモ
 *
 *  毎月29日と、2月9日は「肉の日」。シフト表に前もって出しておきます。
 *  ★出すのは SHIFT_MEAT_DAY_STORES の店舗だけです。
 *    店舗を渡し忘れると、どの店舗にも出ません（よその店舗に出るよりは、出ない方に倒します）。
 *  ★他にも決まった日があれば、ここに足してください。
 *  ★アルバイトの提出ページには出しません（組む側の覚え書きなので）。
 *  ★出すだけで、記録には書きません。メモを書きかえたり、メモの札を押したりした日は、
 *    そのときの字（「肉の日」ごと）が記録に入ります。その分は、店舗を外しても消えません。
 */
function shiftDefaultMemo(dateStr, storeId) {
  if (!SHIFT_MEAT_DAY_STORES.includes(storeId)) return '';
  const [, m, d] = String(dateStr || '').split('-').map(Number);
  if (d === 29 || (m === 2 && d === 9)) return '肉の日';
  return '';
}

/* -------- 半月のあつかい -------- */

/** その日が前半(1)か後半(2)か */
function shiftHalfOf(day) {
  return day <= 15 ? 1 : 2;
}

/** その半月の入れ先（'baguru', 2026, 9, 1 → baguru-2026-09-1） */
function shiftKey(storeId, y, m, half) {
  return `${storeId}-${y}-${String(m).padStart(2, '0')}-${half}`;
}

/** その半月に入る日（'YYYY-MM-DD' の配列） */
function shiftDays(y, m, half) {
  const last = new Date(y, m, 0).getDate();
  const from = half === 1 ? 1 : 16;
  const to = half === 1 ? Math.min(15, last) : last;
  const out = [];
  for (let d = from; d <= to; d += 1) out.push(dateToStr(new Date(y, m - 1, d)));
  return out;
}

/** 「9/1〜9/15」のような見出し */
function shiftRangeLabel(y, m, half) {
  const days = shiftDays(y, m, half);
  const first = days[0].split('-').map(Number);
  const last = days[days.length - 1].split('-').map(Number);
  return `${first[1]}/${first[2]}〜${last[1]}/${last[2]}`;
}

/** 半月を前後に動かす（step は +1 / -1）。{ y, m, half } を返します */
function shiftStep(y, m, half, step) {
  let n = y * 24 + (m - 1) * 2 + (half - 1) + step;
  const yy = Math.floor(n / 24);
  n -= yy * 24;
  return { y: yy, m: Math.floor(n / 2) + 1, half: (n % 2) + 1 };
}

/* -------- 希望の入れ先（★人ごとに別の行です） -------- */

/**
 * 出してもらった希望は、**人ごとに別の行**にします。
 *
 * ★なぜ分けたか
 *   前は半月分をまるごと1行にまとめていました。1行に入るのは5万文字までです。
 *   実際の形のまま数え直すと、30人で35,178文字、40人で **54,930文字**
 *   ＝もう書けません。1行の中で一番大きいのが希望（40人で28,635文字）、
 *   次が取り込みずみの控え（16,537文字）で、組んだ結果は9,550文字しか
 *   ありません。**大きいのは希望の方**でした。
 *   人ごとに出すと、1人分は多くても846文字（上限の59分の1）で頭打ちになり、
 *   何人増えても当たりません。教育の記録を人ごとに分けたのと同じ手です
 *   （→ trainDayKey）。
 *
 * ★分けると、同時に出しても消し合わなくなります。
 *   1行にまとめていたころは、締切ぎわに2人が同時に出すと
 *   「読む→足す→書く」のあいだに割り込まれて片方が消えるので、
 *   Apps Script の側で鍵をかけて1人ずつ通していました。
 *   人ごとの行なら、書く先がそもそも重なりません。
 *
 * 入れ先は  _shiftw/baguru-2026-09-1-xxxxxx  の形です（xxxxxx が配る番号）。
 * ★例に**本物になりうる6桁の数を書かないでください。**番号は 100000〜999999 の
 *   ただの乱数なので、例に書いた数が、誰かの番号と同じことがありえます。
 *   このファイルは公開されるので、読んだ人がその番号で入れてしまいます。
 * うしろはマネージで振られた、その人の番号です。
 * **名前ではなく番号にしてあります。**名前を書き直しても、
 * 出したものが行方不明にならないようにするためです
 * （名前は行の中に一緒に書いておきます）。
 *
 * ★入れ先を `_shift` と分けてあるのは、Apps Script の側で
 *   「その店舗の半月」を数えるときに `_shift/店舗id-` で拾っているためです。
 *   同じ入れ先に置くと、1人分の行まで半月として数えてしまいます。
 */
const SHIFT_WISH_STORE = '_shiftw';

/** 希望の行の中で、中身を入れておく名前（1行に1つだけです） */
const SHIFT_WISH_ITEM = 'wish';

/** その人の、その半月の希望の入れ先（'baguru-2026-09-1-xxxxxx'） */
function shiftWishRowKey(storeId, y, m, half, code) {
  return `${shiftKey(storeId, y, m, half)}-${code}`;
}

/** その半月の、希望の行だけを拾うための頭（'baguru-2026-09-1-'） */
function shiftWishRowHead(storeId, y, m, half) {
  return `${shiftKey(storeId, y, m, half)}-`;
}

/* -------- 記録の中の名前 -------- */

/**
 * 古い、希望の入れ先（組んだ行の中に `w:名前` で入っていたころのもの）
 *
 * ★もう書きません。前に出してもらった分を**読むためだけ**に残しています。
 */
function shiftWishKey(name) {
  return `w:${name}`;
}

/** 組んだ結果（1日分）の入れ先 */
function shiftDayKey(dateStr) {
  return `d:${dateStr}`;
}

/**
 * 募集の状態を入れるところ
 *
 *  シフトは「募集をはじめる → 出してもらう → 組む → 確定する」の順で進みます。
 *  アルバイトの提出ページに出るのは、**募集中の半月ひとつだけ**です。
 *  こちらが募集をはじめるまで、先の月は出ませんし、
 *  確定したあとは、次の募集をはじめるまで新しい期間が出ません。
 */
const SHIFT_PHASE_KEY = 'phase';

/** 募集中 */
const SHIFT_OPEN = 'open';
/** 確定ずみ */
const SHIFT_BUILT = 'built';

/**
 * その募集の提出期限（'YYYY-MM-DD'。決めていなければ空）
 */
function shiftDueOf(rec) {
  const v = (rec.items || {})[SHIFT_PHASE_KEY];
  const d = v && v.due;
  return /^\d{4}-\d{2}-\d{2}$/.test(d || '') ? d : '';
}

/**
 * 提出の期限（2026-11-02、ko-dai さんの指示）
 *
 *  「24日締め切りなら、25日 0:00 に出せなくなる。その日のうちは出せる」
 *  「出し忘れた人がいたときに、一時的に再開できる」
 *
 *  ★期限は**暦の日**で数えます。朝の区切り（businessDate）は使いません。
 *    サーバー（cloudflare/worker.js・gas/シフト.gs の shiftLate）も同じ数え方です。
 *  ★再開した日は items.phase.reopen に入ります。**期限より後の日のときだけ**効きます。
 *    その日の 24時で、また締め切られます。
 */
function shiftCalToday(now) {
  return dateToStr(now ? new Date(now) : new Date());
}

/** 一時的に再開した日（'YYYY-MM-DD'。期限より後の日だけ。なければ空） */
function shiftReopenOf(rec) {
  const v = (rec.items || {})[SHIFT_PHASE_KEY];
  const d = v && v.reopen;
  const due = shiftDueOf(rec);
  return due && /^\d{4}-\d{2}-\d{2}$/.test(d || '') && d > due ? d : '';
}

/** 期限を過ぎて、いまは受け付けていないか（募集中の半月だけ。期限がなければ止めません） */
function shiftLateOf(rec, today) {
  const due = shiftDueOf(rec);
  if (shiftPhaseOf(rec) !== SHIFT_OPEN || !due) return false;
  return (today || shiftCalToday()) > (shiftReopenOf(rec) || due);
}

/**
 * 提出期限の初期値
 *
 * その半月が始まる5日前にします。組む時間を数日残すためです。
 * それがもう過ぎているときは、あしたにします。
 */
function shiftDueDefault(y, m, half) {
  const first = shiftDays(y, m, half)[0];
  const [fy, fm, fd] = first.split('-').map(Number);
  const due = new Date(fy, fm - 1, fd - 5);
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return dateToStr(due > tomorrow ? due : tomorrow);
}

/** 「8月27日（木）まで」のような書き方 */
function shiftDueLabel(dateStr, dowNames) {
  if (!dateStr) return '';
  const [, m, d] = dateStr.split('-').map(Number);
  const dow = new Date(dateStr.replace(/-/g, '/')).getDay();
  return `${m}月${d}日（${dowNames[dow]}）まで`;
}

/** その半月がどこまで進んだか（'' = まだ募集していない） */
function shiftPhaseOf(rec) {
  const v = (rec.items || {})[SHIFT_PHASE_KEY];
  const now = v && v.v;
  return now === SHIFT_OPEN || now === SHIFT_BUILT ? now : '';
}

/** 画面に出す言い方 */
function shiftPhaseText(phase) {
  if (phase === SHIFT_OPEN) return '募集中';
  if (phase === SHIFT_BUILT) return '確定ずみ';
  return 'まだ募集していません';
}

/* -------- 何か月分をまとめて募集する（2026-11-19、ko-dai さんの指示） --------
 *
 *  ko-dai さん「こじゃれ、炭まろ、ちゃこる、おいでんテラスのみシフト募集の期間を指定できるようにしてください」
 *  「アルバイトの提出を12/1〜12/31と期間を指定できるようにする」「31日分をまとめて出す」
 *  「1日か16日に始まる期間」（★どの日からでも、ではありません。半月の途中で切りかわると、
 *   半月ごとに1つしか持てない「募集中／確定ずみ」が表せないため）。
 *
 *  ★記録の持ち方は変えません。半月の行はそのまま、希望の行も**半月ごと・人ごと**のままです。
 *    まとめた半月の全部の items.phase に、**同じ** from（始め）・to（終わり）を入れるだけです。
 *      { v: 'open', at, due, reopen, from: '2026-12-01', to: '2026-12-31' }
 *    募集中・確定ずみ・期限・再開も、半月ごとに今までどおり持ちます（全部の半月に同じものを入れます）。
 *  ★始めは1日か16日、終わりは15日か月末、長さは SHIFT_SPAN_MAX 個の半月まで（読む側の決まり）。
 *    半月1つだけのときは from・to を入れません（今までと同じ形）。
 *  ★選べるのは「この半月だけ」か「1か月」（＝半月2つ）の2つです（2026-11-19、ko-dai さん「半月または1ヶ月の選択になるようにしてください」。
 *    はじめは3か月まで選べました）。1日から開いていれば月末まで、16日から開いていれば次の月の15日までです（→ shiftSpanChoices）。
 *    ★SHIFT_SPAN_MAX は減らしていません。サーバーが読める長さで、前に3か月で始めた募集も読めるように残します
 *  ★サーバー（cloudflare/worker.js の shiftSpanOf・gas/シフト.gs の shiftSpanOf_）も同じ決まりで読みます。
 *    from・to のそろった半月だけを1つの期間として出し、「出す」も半月ごとの希望の行に分けて書きます。
 *  ★検算は .claude/skills/t3works-shift/span.js（画面）と gas-shift.js の「まとめて募集」（サーバー）。
 */

/** 何か月分かをまとめて募集できる店舗（名指し。2026-11-19） */
const SHIFT_SPAN_STORES = ['kojare', 'sumimaro', 'chacoru', 'oiden'];
/** まとめた期間として読める半月の数（6 = 3か月）。★サーバーの SHIFT_SPAN_MAX と同じ数（ずれたら test_worker_shift.js が鳴ります） */
const SHIFT_SPAN_MAX = 6;
/** 募集を始める画面で選べる半月の数（1 = この半月だけ、2 = 1か月。2026-11-19、ko-dai さんの指示） */
const SHIFT_SPAN_PICK = 2;

/** その店舗で、期間をまとめて募集できるか */
function shiftUsesSpan(storeId) {
  return SHIFT_SPAN_STORES.includes(storeId);
}

/** 'YYYY-MM-DD' の日が入っている半月（{ y, m, half }） */
function shiftHalfAt(dateStr) {
  const [y, m, d] = String(dateStr).split('-').map(Number);
  return { y, m, half: shiftHalfOf(d) };
}

/**
 * 始め〜終わりに入る半月（{ y, m, half } の配列。古い順）
 *
 * ★形が決まりに合わなければ null（始めが1日か16日でない・終わりが15日か月末でない・
 *   始めが終わりより後・半月が SHIFT_SPAN_MAX を超える）
 */
function shiftSpanHalves(from, to) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from || '') || !/^\d{4}-\d{2}-\d{2}$/.test(to || '') || from > to) return null;
  const a = shiftHalfAt(from);
  const b = shiftHalfAt(to);
  if (shiftDays(a.y, a.m, a.half)[0] !== from) return null;
  const bd = shiftDays(b.y, b.m, b.half);
  if (bd[bd.length - 1] !== to) return null;
  const out = [];
  for (let p = a, i = 0; i < SHIFT_SPAN_MAX; i += 1, p = shiftStep(p.y, p.m, p.half, 1)) {
    out.push(p);
    if (p.y === b.y && p.m === b.m && p.half === b.half) return out;
  }
  return null;
}

/**
 * その半月の行が入っている、まとめた期間（{ from, to }。半月1つだけ・形が合わないときは null）
 *
 *   y, m, half … その行の半月（★期間の中にこの半月が入っていなければ、まとめていないものとして読みます）
 */
function shiftSpanOf(rec, y, m, half) {
  const v = ((rec && rec.items) || {})[SHIFT_PHASE_KEY];
  const from = v && v.from;
  const to = v && v.to;
  const halves = shiftSpanHalves(from, to);
  if (!halves || halves.length < 2) return null;
  return halves.some((p) => p.y === y && p.m === m && p.half === half) ? { from, to } : null;
}

/** 始め〜終わりの日（'YYYY-MM-DD' の配列） */
function shiftSpanDays(from, to) {
  const halves = shiftSpanHalves(from, to) || [];
  return halves.reduce((out, p) => out.concat(shiftDays(p.y, p.m, p.half)), []);
}

/** 「12/1〜12/31」のような見出し */
function shiftSpanLabel(from, to) {
  const [, fm, fd] = String(from).split('-').map(Number);
  const [, tm, td] = String(to).split('-').map(Number);
  return `${fm}/${fd}〜${tm}/${td}`;
}

/**
 * LINE の文に入れる期間の名前（{期間}。半月なら「12月前半」と言っていた所）
 *
 * ★1か月まるごとなら「12月」、それ以外は「12/16〜1/15」（「12月後半〜1月前半」と書くより短く、取りちがえないため）
 */
function shiftSpanLineLabel(from, to) {
  const [fy, fm, fd] = String(from).split('-').map(Number);
  const [ty, tm, td] = String(to).split('-').map(Number);
  if (fy === ty && fm === tm && fd === 1 && td === new Date(ty, tm, 0).getDate()) return `${fm}月`;
  return shiftSpanLabel(from, to);
}

/**
 * 募集を始める画面で選べる「期間の終わり」（2026-11-19）
 *
 *   返すもの … [{ to: 'YYYY-MM-DD', label: '12/1〜12/15（この半月だけ）', halves: [{ y, m, half }, …] }, …]（短い順。SHIFT_SPAN_PICK 個）
 *
 * ★「この半月だけ」と「1か月」の2つです（ko-dai さん「半月または1ヶ月の選択になるようにしてください」）。
 *   1か月は、開いている半月から半月2つ分（12/1〜12/31・11/16〜12/15）
 */
function shiftSpanChoices(y, m, half) {
  const from = shiftDays(y, m, half)[0];
  const out = [];
  for (let i = 0; i < SHIFT_SPAN_PICK; i += 1) {
    const p = shiftStep(y, m, half, i);
    const days = shiftDays(p.y, p.m, p.half);
    const to = days[days.length - 1];
    const halves = shiftSpanHalves(from, to);
    out.push({ to, halves, label: `${shiftSpanLabel(from, to)}（${i === 0 ? 'この半月だけ' : '1か月'}）` });
  }
  return out;
}

/**
 * 一度取り込んだ組み合わせを控えておく入れ先
 *
 *   { by: { 'なまえ1': ['3|d', '4|l'], … } }
 *
 * ★これがあるので「希望を取り込む」を何度押しても、
 *   いちど外した人が戻ってきません。
 *
 * ★昔は  { list: ['2026-09-03|dinner|なまえ', …] }  でした。
 *   ★例に本物の名前を書かないこと。ここは GitHub Pages で誰でも読めます。
 *   1つで20文字あり、40人の半月で16,537文字＝**1行の3分の1**を
 *   これだけで使っていました。いまは
 *     ・年と月は書きません（行のキーで決まっています）
 *     ・枠は1文字（o/l/d/f）にします
 *     ・名前は人ごとに1回だけにします
 *   ので、1つ6文字ほどになります。
 *   **古い形もそのまま読めます**（下の shiftTakenRead）。
 */
const SHIFT_TAKEN_KEY = 'taken';

/** 枠の名前と1文字の行き来（記録を短くするため。読み書きの両方でここを通します） */
const SHIFT_SLOT_LETTER = { open: 'o', lunch: 'l', dinner: 'd', full: 'f' };

/** 控えの1つ分（'2026-09-03' と 'dinner' → '3|d'） */
function shiftTakenMark(dateStr, slotId) {
  const day = Number(String(dateStr).slice(8, 10));
  return `${day}|${SHIFT_SLOT_LETTER[slotId] || slotId}`;
}

/**
 * 控えの見分け（名前と、日と枠）
 *
 * ★1つの Set で見られるように、改行でつないだ1本の文字列にします。
 *   改行は名前にも枠にも入らないので、区切りとして安全です。
 */
function shiftTakenId(name, dateStr, slotId) {
  return `${name}\n${shiftTakenMark(dateStr, slotId)}`;
}

/**
 * 控えを読む（新しい形も、古い形も読めます）
 *
 * ★古い形が残っている半月は、次に取り込んだときに新しい形で書き直されます。
 *   読むときに両方を足しているので、書き直す前でも取りこぼしません。
 */
function shiftTakenRead(v) {
  const out = new Set();
  if (!v || typeof v !== 'object') return out;

  // 新しい形 { by: { 名前: ['3|d', …] } }
  if (v.by && typeof v.by === 'object') {
    Object.keys(v.by).forEach((name) => {
      const marks = Array.isArray(v.by[name]) ? v.by[name] : [];
      marks.forEach((mk) => out.add(`${name}\n${mk}`));
    });
  }

  // 古い形 { list: ['2026-09-03|dinner|なまえ', …] }
  // ★名前に | が入っていても切れないよう、3つ目から後ろを全部名前とします
  if (Array.isArray(v.list)) {
    v.list.forEach((one) => {
      const p = String(one).split('|');
      if (p.length < 3) return;
      out.add(shiftTakenId(p.slice(2).join('|'), p[0], p[1]));
    });
  }
  return out;
}

/**
 * 控えを書く形にする
 *
 * ★`list: []` を付けているのは、古い形を**消すため**です。
 *   Store.setItem は項目を混ぜて書くので、`{ by }` だけを渡すと
 *   古い `list` がそのまま残り、いつまでも縮みません。
 *   読むときに古い形も足してから書き直しているので、取りこぼしはありません。
 */
function shiftTakenWrite(set) {
  const by = {};
  set.forEach((one) => {
    const i = String(one).indexOf('\n');
    if (i < 0) return;
    const name = one.slice(0, i);
    if (!by[name]) by[name] = [];
    by[name].push(one.slice(i + 1));
  });
  return { by, list: [] };
}

/**
 * 提出ページ
 *
 * アルバイトに配るURLは  …/shift/  です。全員に同じURLを配って構いません。
 *
 * ★入るときは「自分の番号」を入れます。番号は1人に1つで、
 *   マネージの「シフトに入る人」で作ります。
 *   番号で誰なのかが決まるので、**他の人の名前では出せません**。
 *   名前の一覧も出しません（誰が働いているかを見せないため）。
 *
 * 番号でできるのは、その人自身の希望を出すことと、出したものを読み返すことだけです。
 * 他の人の希望も、クローズや立替金の記録も、いっさい読めません。
 */
const SHIFT_SUBMIT_PATH = 'shift/';

/**
 * 提出ページのURL（アプリがどの階層にあっても、同じ場所を指します）
 *
 * ★`SHIFT_SUBMIT_PATH` をそのまま `location.href` に重ねてはいけません。
 *   アプリは階層がちがいます。
 *
 *     /T3Works/            ワークス   → /T3Works/shift/        ○
 *     /T3Works/mine/       マイン     → /T3Works/mine/shift/   ★404
 *     /T3Works/manage/     マネージ   → /T3Works/manage/shift/ ★404
 *
 *   2026-09-07、マインの「アルバイトの画面を見る」が404になりました。
 *   マネージだけ `'../' +` と手で書いてあり、**同じ判断が2か所にありました。**
 *   ここ1か所にして、どの画面からも同じものを使います。
 *
 * ★`code` を渡すと、見本で入るURLになります。
 */
const SHIFT_APP_DIRS = ['mine', 'manage', 'drive', 'owner', 'story'];

function shiftSubmitUrl(code) {
  const 上へ = new RegExp('/(' + SHIFT_APP_DIRS.join('|') + ')/[^/]*$')
    .test(location.pathname) ? '../' : '';
  const u = new URL(上へ + SHIFT_SUBMIT_PATH, location.href);
  if (code) u.search = '見本=' + encodeURIComponent(code);
  return u.href;
}

/* -------- 高校生（名簿の人に付ける印。2026-10-11、ko-dai さんの指示） --------
 *
 *  ko-dai さん「バグるのアルバイト番号の部分に高校生というボタンを名前を直すの右側に作成してください」
 *  「このボタンを押した人はディナーでシフトを入れたときに、今日のシフトのタイムテーブルで22時までになるように」
 *  「他の店舗では一旦なしで大丈夫です」。
 *
 *  ★押す所は、ワークス・マインの名簿（名前と番号を出す）の「名前を直す」の右（js/app.js の shiftCodeList）。
 *    **バグるだけ**です（SHIFT_HS_STORES。店舗は名指し）。
 *  ★効く所は、いまは「今日のシフト」の表だけです（→ 下の shiftTableBar）。ラストまで入る枠（ディナー・F）の帯が、
 *    22:00 で止まります。組む画面の札・印刷・アルバイトの画面は変わりません。
 *
 *  ★★**印は、名簿（shiftStaff）の中ではなく、別の行に持ちます。** `_rostermark/店舗id` の1行で、
 *    1項目＝1人（キーは**番号**）、中身は `{ hs: true | false, at: 日時 }`。
 *    ・名簿の1人分（`{ n, c, s, p }`）は js/storage.js（本部のファイル）が形を決めていて、
 *      知らない項目は読むときにも書くときにも落ちます。名簿に足すと、名簿を書き直す全部の所
 *      （名前を直す・他店舗にも所属・番号を作り直す・承認・マネージの欄）で運び忘れると、**黙って消えます**。
 *      別の行なら、名簿をどう書き直しても消えません
 *    ・キーが番号なので、「名前を直す」をしても付いたままです。番号を作り直したときは、shiftReissue が新しい番号へ移します
 *    ・店舗ごとの行です。他店舗にも所属している人でも、向こうの店舗には付きません
 *    ・外すときは `hs: false` を書きます（消えたことも同期で届くように。項目は消しません）
 *    ・名簿にいない番号の印は、ないものとして読みます（辞めた人の印が、後から同じ番号になった人に付かないように。
 *      書くついでに、その店舗の名簿にいない番号の印は外します → shiftSetHs）
 *  ★同期はふつうの記録と同じ道です（サーバーは触っていません。`_helpreq` と同じ手）。
 *    `_shift` で始まる名前にしていないのも `_helpreq` と同じ理由です（`_shift/` を前から数える所にまぎれないように）。
 *  ★この行（番号ごとの印）は、アルバイトの提出ページには渡りません。**番号は、どんな形でも渡しません。**
 *
 *  ★★アルバイトの画面へ渡すのは、**名前だけの写し**です（2026-10-11、ko-dai さん「アルバイト側も自分が登録した店舗の
 *    今日のシフトが見れるように」）。提出ページの「今日のシフト」でも 22:00 で止めるには、誰が 22:00 までかを
 *    提出ページが知る必要があります。提出ページへ渡る行は `_shiftset/店舗id`（枠の設定。サーバーが丸ごと渡します）だけなので、
 *    そこへ `hsNames: { names: [名前…], at }` を**写し**として書きます（→ shiftHsPublish）。
 *    ・**正は番号ごとの印**（`_rostermark`）です。写しは、印を付ける・外す・名前を直す・名簿を開く、のたびに作り直します。
 *      ずれていても、名簿を開けば直ります。写しが消えても、正からまた作れます
 *    ・社員の画面（ワークス・マイン）は、いつも正から読みます。写しを読むのは提出ページだけです（→ shiftHsNames）
 *    ・渡るのは「その店舗で 22:00 までの人の名前」だけです。表を見れば分かることと同じ中身です
 *  ★検算は .claude/skills/t3works-shift/high-school.js。
 */
const SHIFT_MARK_STORE = '_rostermark';
/** 「高校生」のボタンを出す店舗（名指し。載っていない店舗には出さず、印があっても効きません） */
const SHIFT_HS_STORES = ['baguru'];
/** 高校生が上がる時刻（22時。'22' = 22:00） */
const SHIFT_HS_END = '22';
/** アルバイトの画面へ渡す、名前だけの写しの入れ先（`_shiftset/店舗id` の中のキー） */
const SHIFT_HS_PUBLIC_KEY = 'hsNames';

/** その店舗で「高校生」の印を使うか */
function shiftUsesHs(storeId) {
  return SHIFT_HS_STORES.includes(storeId);
}

/** 高校生が上がる時刻の字（'22:00'。画面の文に出す分） */
function shiftHsEndText() {
  return shiftTimeText(SHIFT_HS_END);
}

/** その店舗の印の行の中身（{ 番号: { hs, at } }。読めなければ空） */
function shiftMarkItems(storeId) {
  try {
    if (typeof Store === 'undefined' || !storeId) return {};
    const v = Store.getDay(SHIFT_MARK_STORE, storeId).items;
    return v && typeof v === 'object' ? v : {};
  } catch (e) {
    return {};
  }
}

/** その番号の人に「高校生」の印が付いているか（使わない店舗では、いつも false） */
function shiftHsByCode(storeId, code) {
  const c = String(code || '');
  if (!c || !shiftUsesHs(storeId)) return false;
  const v = shiftMarkItems(storeId)[c];
  return !!(v && v.hs === true);
}

/**
 * 正（番号ごとの印）から読んだ、「高校生」の印が付いている人の名前（いま名簿にいる人だけ。名簿の順）
 */
function shiftHsFromMarks(storeId) {
  if (!shiftUsesHs(storeId) || typeof ShiftStaff === 'undefined') return [];
  const 印 = shiftMarkItems(storeId);
  return ShiftStaff.people(storeId)
    .filter((p) => p.c && 印[p.c] && 印[p.c].hs === true)
    .map((p) => p.n);
}

/** サーバーから渡ってきた設定の中の、名前だけの写し（提出ページ用。読めなければ空） */
function shiftHsGivenNames(items) {
  const v = items && typeof items === 'object' ? items[SHIFT_HS_PUBLIC_KEY] : null;
  const names = v && Array.isArray(v.names) ? v.names : [];
  return names.map((n) => String(n || '')).filter(Boolean);
}

/**
 * その店舗で「高校生」の印が付いている人の名前
 *
 * ★社員の画面（ワークス・マイン）は、**正（番号ごとの印）**から読みます。
 *   提出ページは名簿も印も持たないので、サーバーから渡ってきた**名前だけの写し**を読みます。
 * ★表を描くときは、1回だけ呼んで使い回します（人ごとに名簿を読むと、古い端末で重くなります）。
 */
function shiftHsNames(storeId) {
  if (!shiftUsesHs(storeId)) return [];
  if (shiftSlotsGiven && shiftSlotsGiven.storeId === storeId) return (shiftSlotsGiven.hs || []).slice();
  return shiftHsFromMarks(storeId);
}

/**
 * アルバイトの画面へ渡す名前だけの写しを、正（番号ごとの印）に合わせる
 *
 * ★ずれているときだけ書きます（同じなら何もしません）。
 * ★名簿が空の端末では書きません（まだ名簿が届いていない端末で、写しを空にしないため）。
 * ★まだ写しがなく、付いている人もいないときは、書きません（使っていない間は、行を汚しません）。
 * 返り値：書いたら true
 */
function shiftHsPublish(storeId) {
  if (!shiftUsesHs(storeId) || typeof Store === 'undefined' || typeof ShiftStaff === 'undefined') return false;
  if (!ShiftStaff.people(storeId).length) return false;
  const 正 = shiftHsFromMarks(storeId);
  let いま = null;
  try {
    const v = (Store.getDay(SHIFT_SET_STORE, storeId).items || {})[SHIFT_HS_PUBLIC_KEY];
    いま = v && Array.isArray(v.names) ? v.names : null;
  } catch (e) {
    いま = null;
  }
  if (いま === null && !正.length) return false;
  if (いま !== null && JSON.stringify(いま) === JSON.stringify(正)) return false;
  Store.setItem(SHIFT_SET_STORE, storeId, SHIFT_HS_PUBLIC_KEY, { names: 正, at: new Date().toISOString() });
  return true;
}

/**
 * 「高校生」の印を付ける／外す
 *
 * ★書くついでに、その店舗の名簿にいない番号の印を外します（辞めた人の分が残らないように）。
 *   名簿が読めない・空のときは、片づけません（まだ名簿が届いていない端末で、みんなの印を外さないため）。
 * 返り値：書いたら true（使わない店舗・番号なしは false）
 */
function shiftSetHs(storeId, code, on) {
  const c = String(code || '');
  if (!c || !shiftUsesHs(storeId) || typeof Store === 'undefined') return false;
  const at = new Date().toISOString();
  Store.setItem(SHIFT_MARK_STORE, storeId, c, { hs: !!on, at });
  const いる = typeof ShiftStaff !== 'undefined' ? ShiftStaff.people(storeId).map((p) => String(p.c || '')).filter(Boolean) : [];
  if (いる.length) {
    const 印 = shiftMarkItems(storeId);
    Object.keys(印).forEach((k) => {
      if (k !== c && 印[k] && 印[k].hs === true && !いる.includes(k)) {
        Store.setItem(SHIFT_MARK_STORE, storeId, k, { hs: false, at });
      }
    });
  }
  // アルバイトの画面へ渡す名前だけの写しも、合わせます
  shiftHsPublish(storeId);
  return true;
}

/**
 * 番号が変わったとき、印を新しい番号へ移す（shiftReissue が呼びます）
 *
 * ★印の行は店舗ごとなので、印を使う店舗を全部見ます（他店舗にも所属している人は、同じ番号が何店舗かにあります）。
 */
function shiftMarkMove(前の番号, 新しい番号) {
  const 前 = String(前の番号 || '');
  const 新 = String(新しい番号 || '');
  if (!前 || !新 || 前 === 新 || typeof Store === 'undefined') return;
  const at = new Date().toISOString();
  SHIFT_HS_STORES.forEach((id) => {
    if (!shiftHsByCode(id, 前)) return;
    Store.setItem(SHIFT_MARK_STORE, id, 新, { hs: true, at });
    Store.setItem(SHIFT_MARK_STORE, id, 前, { hs: false, at });
    shiftHsPublish(id);
  });
}

/* -------- 今日のシフト（タイムテーブル。2026-10-11、ko-dai さんの指示） --------
 *
 *  「シフトの使い方」の下の「今日のシフト」を押すと、その日のシフトを、**縦に名前・横に時刻**の表で出します
 *  （描くのは js/app.js の shiftTodayDraw）。ここには、**時刻の軸**と、**1人分の帯をどこからどこまで引くか**を置きます。
 *
 *  ★★時刻の表で出すのは、**バグると popo だけ**です（2026-10-12、ko-dai さんの指示 → 下の SHIFT_TODAY_TABLE_STORES）。
 *    こじゃれ・炭まろ・ちゃこる・おいでんテラスは、名前と出勤時刻だけの一覧で出します。下の4店舗の軸・色は、いまは画面に出ません。
 *
 *  ★軸は1時間ごと。**最後の時の次の1列は「ラスト」**と書きます（バグるなら、22時の次は23時の代わりにラスト）。
 *      バグる                    …  9時〜22時・ラスト
 *      popo                      … 10時〜23時・ラスト（金・土は 10時〜26時・ラスト）
 *      おいでんテラス             … 12時〜22時・ラスト
 *      こじゃれ・炭まろ・ちゃこる … 12時〜23時・ラスト
 *  ★初めの時刻より前から入っている人がいる日は、**軸がその時刻から始まります**
 *    （ko-dai さん「12時より前から組まれていた場合は、その時間から表示されるように自動で」）。
 *    指示は4店舗ですが、バグる・popo も同じにしてあります（軸の外の人が、黙って切れないように）。
 *  ★「ラスト」の列より後の退勤（popo の 25時 など）は、ラストの列の右端で止めます。
 *
 *  ★帯の引き方（記録に入っている時刻だけを濃く出します。**入っていない側は、薄くします**）
 *      出勤 … entry.t。空なら、その枠の一番早い時刻から、左を薄くして出します（4店舗の、時刻を選ばずに入れた人）
 *      退勤 … 退勤を持つ店舗（popo と4店舗）は entry.e。空なら、ラストまで、右を薄くして出します
 *             バグる（退勤を持たない）は、枠の意味で決めます
 *               ディナー・F（通し） … ラストまで
 *               立ち上げ・ランチだけ … **14:00 から 16:00 にかけて薄く**して、16:00 で終わります
 *                 （2026-10-11、ko-dai さん「バグるのランチだけの人は14時〜16時にかけて薄くなっていくように」→ SHIFT_TABLE_LUNCH_OUT）
 *               早上がり            … 何時に上がるかは記録にないので、右を薄くして、橙のふちを付けます
 *               ★高校生（名簿で印を付けた人。バグるだけ）… ラストまで入る枠（ディナー・F）でも **22:00 まで**（濃いまま）。
 *                 名前の下の字も「17:00〜22:00」になります（→ 高校生の節。2026-10-11、ko-dai さんの指示）
 *  ★同じ人が同じ日に2つの枠に入っていたら、**1行に帯を2本**出します（前の帯は、次の帯の始まりで止めます）。
 *  ★見本（テスト用）の人は出しません。ヘルプで来た人は、名前のうしろに「（店舗）」が付きます。
 *
 *  ★帯の色の分け方（2026-10-11、ko-dai さんの指示。→ shiftTableKind）
 *      バグる                     … ランチ／ディナー／F の3色。**立ち上げでは色を分けません**（立ち上げの人は、F なら F・そうでなければランチの色）
 *      popo                       … ランチ／ディナー／ラスト の3色（立ち上げの人はランチの色。F では分けません）
 *      こじゃれ・炭まろ・ちゃこる・おいでんテラス
 *                                 … **仕込みの行にだけ入っている人**だけ、仕込みの色。他の人は全員、営業の色
 *                                   （仕込みと営業の両方に入っている人も、営業の色。仕込みだけの人がいない日は、全員同じ色）
 *  ★検算は .claude/skills/t3works-shift/today-table.js。
 */
const SHIFT_TABLE_AXIS = {
  baguru:   { from: 9,  to: 22 },
  // toByDow … 曜日ごとの「最後の時」（0＝日 … 5＝金・6＝土）。書いていない曜日は to
  popo:     { from: 10, to: 23, toByDow: { 5: 26, 6: 26 } },
  oiden:    { from: 12, to: 22 },
  kojare:   { from: 12, to: 23 },
  sumimaro: { from: 12, to: 23 },
  chacoru:  { from: 12, to: 23 },
};
/** 上に書いていない店舗の軸（★店舗を足したら、上に1行足してください。検算が、書いていない店舗を数えます） */
const SHIFT_TABLE_AXIS_OTHER = { from: 12, to: 23 };

/**
 * 退勤を持たない店舗（バグる）で、ランチだけの人（立ち上げ・ランチの枠で、F でない人）が上がる時刻の幅
 *
 *   from … ここから薄くしはじめます（14時）　／　to … ここで帯が終わります（16時）
 * ★書いていない店舗は、前の決まり（ディナーの一番早い時刻まで、帯の全体を薄く）のままです。
 */
const SHIFT_TABLE_LUNCH_OUT = {
  baguru: { from: 14, to: 16 },
};

/**
 * 今日のシフトを「時刻の表」で出す店舗（2026-10-12、ko-dai さんの指示）
 *
 * ko-dai さん「バグるとpopo以外の店舗の今日のシフトの表記を変更してください」
 * 「タイムテーブルはなしでアルバイトの名前と出勤時間のみのリスト表示にしてください」。
 * ★ここに載っていない店舗（こじゃれ・炭まろ・ちゃこる・おいでんテラス）は、**名前と出勤時刻の一覧**で出します（→ shiftTodayList。
 *   退勤が決まっている人は、退勤も出します）。
 *   ワークス・マイン・店舗選択の画面・アルバイトの提出ページの全部で同じです（描く部品が同じため → js/shift-sheet.js の shiftTodayRender）。
 * ★一覧の店舗では、上の軸（SHIFT_TABLE_AXIS）と下の色の分け方（仕込みだけの人の色）は、いまは画面に出ません。
 *   並び（持ち場ごと・出勤の早い順）は、表と同じ shiftTableModel から取っています。表に戻すときは、ここに店舗を足すだけです。
 *   ★ただし、仕込みだけの人を別の色にしないこと。ko-dai さん（2026-11-02）「仕込みのみの人も仕込みから入っている人と同じ色でいいです」。
 *     表に戻すときは、shiftTableKind の「仕込みだけ」の色分けを外してから足すこと（一覧のいまは、もともと色で分けていません）。
 */
const SHIFT_TODAY_TABLE_STORES = ['baguru', 'popo'];

/** その店舗の今日のシフトを、時刻の表で出すか（出さない店舗は、名前と出勤時刻の一覧） */
function shiftTodayUsesTable(storeId) {
  return SHIFT_TODAY_TABLE_STORES.includes(storeId);
}

/**
 * 名前と出勤時刻だけの一覧（時刻の表を出さない店舗）
 *
 *   model    … shiftTableModel の返したもの（並びは表と同じ：持ち場ごと・出勤の早い順）
 *   返すもの … [{ n, label, lane, time, end, noTime }]
 *              time は「14:00」。出勤の時刻が記録に入っていない人は、入っている枠の名前（「仕込み」「営業」）で、noTime が true
 *              end  は「22:00」か「ラスト」。**退勤が決まっている人だけ**入ります（決まっていなければ空）
 *
 * ★退勤は、**決まっている人だけ**出します（2026-10-12、ko-dai さん「退勤時間が決まっている人は退勤時間も入れてください」。
 *   はじめは「出勤時間のみ」でした）。画面には「17:00〜21:00」「18:00〜ラスト」「仕込み〜22:00」と出ます（→ js/shift-sheet.js の shiftTodayListBox）。
 *   ★決まっていない人に「〜ラスト」を出さないこと（時刻の表では、決まっていない人をラストまで薄く引いていますが、一覧では出勤だけです）。
 * ★同じ日に2つの枠に入っている人は、出勤は早い方・退勤は遅い方の枠のものを出します（1人1行）。
 * ★時刻の入っていない人に、枠の一番早い時刻（12:00 など）を出さないこと。入っていない時刻を、決まっているように見せてしまいます
 */
function shiftTodayList(storeId, model) {
  const 枠の名前 = (id) => (shiftSlotsOf(storeId).find((s) => s.id === id) || {}).name || '';
  return ((model && model.rows) || []).map((r) => {
    const b = r.bars[0];
    const 時刻あり = !!b && !b.noFrom && b.from !== null;
    // 退勤：一番あとの帯で、記録に退勤が入っているときだけ（noTo＝決めていない）
    const 最後 = r.bars[r.bars.length - 1];
    const 退勤あり = !!最後 && !最後.noTo && (最後.to === SHIFT_END_LAST || shiftTableNum(最後.to) !== null);
    return {
      n: r.n,
      label: r.label,
      lane: r.lane,
      time: 時刻あり ? shiftTimeText(shiftTimeKey(b.from)) : (b ? 枠の名前(b.slot) : ''),
      end: 退勤あり ? (最後.to === SHIFT_END_LAST ? SHIFT_END_LAST_NAME : shiftTimeText(shiftTimeKey(最後.to))) : '',
      noTime: !時刻あり,
    };
  });
}

/** 帯の色の種類（この順に、表の下の説明に並べます） */
const SHIFT_TABLE_KINDS = ['open', 'lunch', 'dinner', 'full', 'last'];

/**
 * その帯の色の種類（'open' 仕込み／'lunch' ランチ／'dinner' ディナー・営業／'full' F／'last' ラスト）
 *
 *   仕込みだけ … その人が、その日、立ち上げ（仕込み）の行にだけ入っているか（ランチのない店舗でだけ使います）
 * ★店舗の形で決めます（→ 上の「帯の色の分け方」）。
 */
function shiftTableKind(storeId, slotId, entry, 仕込みだけ) {
  if (shiftUsesRange(storeId)) {
    if (slotId === SHIFT_LAST_ID) return 'last';
    return slotId === 'dinner' ? 'dinner' : 'lunch';
  }
  if (shiftHasSlot(storeId, 'lunch')) {
    if (slotId === 'dinner') return 'dinner';
    return shiftIsFull(storeId, entry) ? 'full' : 'lunch';
  }
  return 仕込みだけ ? 'open' : 'dinner';
}

/** 色の種類の、画面に出す名前（枠の名前。F は「F」） */
function shiftTableKindName(storeId, kind) {
  if (kind === 'full') return 'F';
  const slot = shiftSlotsOf(storeId).find((s) => s.id === kind);
  return slot ? slot.name : '';
}

/** 時刻として読めるか（'' や null は「入っていない」。★Number('') は 0 なので、先に空を見ます） */
function shiftTableNum(v) {
  if (v === '' || v === undefined || v === null) return null;
  const n = Number(v);
  return isFinite(n) ? n : null;
}

/**
 * その店舗・その日の軸
 *
 *   一番早い出勤 … その日に入っている人の、一番早い出勤（いなければ null）。軸の初めより早ければ、そこから始めます
 *   返すもの     … { from, to, hours: [9, 10, …, 22], cols }。cols は「ラスト」の1列を足した列の数です
 */
function shiftTableAxis(storeId, dateStr, 一番早い出勤) {
  const a = SHIFT_TABLE_AXIS[storeId] || SHIFT_TABLE_AXIS_OTHER;
  const dow = new Date(String(dateStr).replace(/-/g, '/')).getDay();
  const to = (a.toByDow && a.toByDow[dow]) || a.to;
  let from = a.from;
  const 早 = shiftTableNum(一番早い出勤);
  if (早 !== null && 早 < from) from = Math.max(0, Math.floor(早));
  const hours = [];
  for (let h = from; h <= to; h += 1) hours.push(h);
  return { from, to, hours, cols: hours.length + 1 };
}

/**
 * その時刻が、軸の左から何割の所か（0〜1）
 *
 * ★「ラスト」の印（SHIFT_END_LAST）は右端です。ラストの列より後の時刻も、右端で止めます。
 */
function shiftTablePos(axis, t) {
  if (t === SHIFT_END_LAST) return 1;
  const n = shiftTableNum(t);
  if (n === null) return 0;
  const v = Math.min(Math.max(n, axis.from), axis.from + axis.cols);
  return (v - axis.from) / axis.cols;
}

/** バグるのような「退勤を持たない店舗」で、立ち上げ・ランチだけの人の帯を止める時刻（ディナーの一番早い時刻） */
function shiftTableNoon(storeId) {
  const 夜 = shiftSlotsOf(storeId).find((s) => s.id === 'dinner');
  const 時刻 = ((夜 && 夜.times) || []).map(shiftTableNum).filter((n) => n !== null && n > 0);
  return 時刻.length ? Math.min.apply(null, 時刻) : shiftTimeBounds(storeId).夜;
}

/**
 * 1人・1つの枠分の帯
 *
 *   from … 帯の始まり（時刻）。出勤が空で、枠にも時刻がなければ null（軸の左端から出します）
 *   to   … 帯の終わり（時刻か、ラストの印）
 *   noFrom／noTo … 記録にその時刻が入っていない（薄くする側）
 *   fadeFrom … 右を薄くするとき、ここから薄くしはじめる時刻（決まっていなければ null＝帯のはじめの方から）
 *   full … F（通し）か　／　text … 名前の下に出す字（「17:00〜22:00」「11:00 F」「仕込み」など）
 *   高校生 … その人に「高校生」の印が付いているか（呼ぶ側が名簿から引いて渡します。渡さなければ付いていない）
 */
function shiftTableBar(storeId, slotId, entry, 高校生) {
  const slot = shiftSlotsOf(storeId).find((s) => s.id === slotId) || null;
  let from = shiftTableNum(entry.t);
  const noFrom = from === null;
  if (noFrom) from = slot && slot.times && slot.times.length ? shiftTableNum(slot.times[0]) : null;

  let to = SHIFT_END_LAST;
  let noTo = false;
  let fadeFrom = null;
  const 通し = shiftIsFull(storeId, entry, slotId);
  if (shiftUsesEnd(storeId)) {
    const 退勤 = shiftTableNum(entry.e);
    if (entry.e === SHIFT_END_LAST) to = SHIFT_END_LAST;
    else if (退勤 !== null && (from === null || 退勤 > from)) to = 退勤;
    else noTo = true;   // 決めていない（または出勤より前）。ラストまで、薄く
  } else if (slotId !== 'dinner' && !通し) {
    // 立ち上げ・ランチだけ。何時に上がるかは記録にありません
    const 幅 = SHIFT_TABLE_LUNCH_OUT[storeId];
    if (幅 && (from === null || from < 幅.to)) {
      // ★バグる：14:00 から 16:00 にかけて薄く（14:00 より後に入った人は、入った時刻から薄く）
      to = 幅.to;
      fadeFrom = from === null ? 幅.from : Math.max(幅.from, from);
    } else {
      // 幅を決めていない店舗（と、16:00 より後に入った人）は、ディナーの始まりまでを、薄く
      const 昼まで = shiftTableNoon(storeId);
      if (from === null || 昼まで > from) to = 昼まで;
    }
    noTo = true;
  }
  // ★高校生は、ラストまで入る枠（ディナー・F）でも 22:00 まで。決まった時刻なので、薄くしません。
  //   退勤を記録に持つ店舗（popo・4店舗）では使いません（入っている退勤が正しいため）。出勤が22時以降なら、そのまま
  let 高校生の上がり = '';
  if (高校生 && !shiftUsesEnd(storeId) && to === SHIFT_END_LAST) {
    const 上がり = shiftTableNum(SHIFT_HS_END);
    if (上がり !== null && (from === null || 上がり > from)) {
      to = 上がり;
      高校生の上がり = shiftHsEndText();
    }
  }
  const early = !!entry.early && shiftUsesEarly(storeId);
  if (early) noTo = true;

  let text = shiftTimeSpan(storeId, slotId, entry) || (slot ? slot.name : '');
  if (高校生の上がり) text += `〜${高校生の上がり}`;
  if (通し && shiftShowsFullMark(storeId)) text += ' F';
  if (early) text += ' 早上がり';
  return { slot: slotId, from, to, noFrom, noTo, fadeFrom, early, full: 通し, text };
}

/**
 * その日の表の中身（軸と、1人1行）
 *
 *   day      … 記録のままの1日（{ open, lunch, dinner }。なければ空として読みます）
 *   名簿の順 … 名前の並び（同じ時刻の人を、名簿の順に並べるため。渡さなくても動きます）
 *   返すもの … { axis, rows: [{ n, label, lane, bars: [{ slot, kind, from, to, noFrom, noTo, early, text, x0, x1, fade }] }] }
 *              x0・x1 は、帯の左端・右端が軸の左から何割か（0〜1）。kind は色の種類（→ shiftTableKind）。
 *              fade は、右を薄くする帯で、薄くしはじめる所が帯の左から何割か（0〜1。決まっていなければ null）
 *
 * ★行は持ち場（キッチン → ホール）ごと、その中は出勤の早い順です。
 * ★店舗の id を渡せば、どの画面からでも呼べます（いま開いている店舗を見ません）。
 */
function shiftTableModel(storeId, dateStr, day, 名簿の順) {
  const order = Array.isArray(名簿の順) ? 名簿の順 : [];
  const rows = [];
  const 行の = {};
  // 「高校生」の印が付いている人（名簿から1回だけ引きます。使わない店舗では空）
  const 高校生 = shiftHsNames(storeId);
  shiftSlotsOf(storeId).forEach((slot) => {
    shiftRowList(storeId, day, slot.id).forEach((raw) => {
      if (!raw || !raw.n || isShiftTester(raw.n)) return;
      // ★時刻の入っていない人は、その枠の普段の時刻として読みます（組む画面の shiftDayOf と同じ）
      const e = shiftTableNum(raw.t) === null ? { ...raw, t: shiftDefaultTime(storeId, slot.id) } : raw;
      const key = `${e.n}|${e[HELP_FROM_KEY] || ''}`;
      if (!行の[key]) {
        行の[key] = { n: String(e.n), label: String(e.n) + helpFromLabel(e), lane: shiftLaneOf(e), bars: [] };
        rows.push(行の[key]);
      }
      // ★ヘルプで来た人（よその店舗の人）には、この店舗の印を当てません（同じ名前の別の人のことがあるため）
      行の[key].bars.push(shiftTableBar(storeId, slot.id, e, !e[HELP_FROM_KEY] && 高校生.includes(String(e.n))));
    });
  });

  // 並べるときの「始まり」。帯は、始まりの分からないものを前に／行は、分からない人を一番下に置きます
  const 始まり = (b, 空なら) => (b.from === null ? 空なら : b.from);
  let 早 = null;
  rows.forEach((r) => {
    r.bars.sort((a, b) => 始まり(a, -1) - 始まり(b, -1));
    r.bars.forEach((b, i) => {
      if (!b.noFrom && b.from !== null && (早 === null || b.from < 早)) 早 = b.from;
      // ★次の帯に重なるなら、そこで止めます（続けて入っているので、つなぎ目は薄くしません）
      const 次 = r.bars[i + 1];
      if (!次 || 次.from === null) return;
      if (b.to === SHIFT_END_LAST || b.to > 次.from) {
        b.to = 次.from;
        if (!b.early) b.noTo = false;
        次.noFrom = false;
      }
    });
  });

  const axis = shiftTableAxis(storeId, dateStr, 早);
  const 最小 = 0.25 / axis.cols;   // 15分の幅。これより細い帯は見えないので、ここまでは出します
  rows.forEach((r) => r.bars.forEach((b) => {
    let x0 = shiftTablePos(axis, b.from === null ? axis.from : b.from);
    let x1 = shiftTablePos(axis, b.to);
    if (x0 > 1 - 最小) x0 = 1 - 最小;
    if (x1 < x0 + 最小) x1 = x0 + 最小;
    b.x0 = x0;
    b.x1 = x1;
    // 薄くしはじめる所（バグるのランチだけの人：14:00）。次の帯で止めた帯（薄くしない）には付けません
    b.fade = b.noTo && b.fadeFrom !== null && b.fadeFrom !== undefined
      ? Math.min(1, Math.max(0, (shiftTablePos(axis, b.fadeFrom) - x0) / (x1 - x0))) : null;
  }));
  // 色の種類（4店舗は、仕込みの行にだけ入っている人だけ別の色）
  rows.forEach((r) => {
    const 仕込みだけ = r.bars.every((b) => b.slot === 'open');
    r.bars.forEach((b) => { b.kind = shiftTableKind(storeId, b.slot, { f: b.full, t: b.from, e: b.to }, 仕込みだけ); });
  });

  const 持ち場の順 = SHIFT_LANES.map((l) => l.id);
  const 名簿で = (n) => { const i = order.indexOf(n); return i < 0 ? 9999 : i; };
  rows.sort((a, b) => (持ち場の順.indexOf(a.lane) - 持ち場の順.indexOf(b.lane))
    || (始まり(a.bars[0], 99) - 始まり(b.bars[0], 99))
    || (名簿で(a.n) - 名簿で(b.n)));
  return { axis, rows };
}

/* -------- ヘルプ要請・人員過多（店舗どうしで人を貸し借りする） --------
 *
 * ★2026-09-18、ko-dai さんの指示。**こじゃれ・炭まろ・ちゃこる・おいでんテラスの4店舗だけ**。
 *   組む画面の日付ごとに「ヘルプ要請」（人が欲しい）と「人員過多」（人が余る）を出せて、
 *   キッチンかホールかと人数を選びます。**4店舗どうしで見られます**（「ヘルプ要請・人員過多を見る」。自分の店舗の分も出ます）。
 *
 * ★店舗は**名指し**です。枠の形（仕込み／営業）で決めていません。枠はマネージで
 *   変えられますが、「どの店舗で人を貸し借りするか」は別の話だからです。
 *
 * ★入れ先は `_helpreq/店舗id-YYYY-MM`（月ごとに1行）。同期はふつうの記録と同じ道で、
 *   **GAS は触っていません**（GAS は item を丸ごと保存し、どの端末にも全店舗の行を配ります）。
 *   ★`_shift` で始まる名前にはしていません。`_shift/` を前方一致で数えるところがあるので、
 *     まぎれないようにしました。
 * ★1項目＝1日×種類×持ち場。キーは `YYYY-MM-DD|help|k`、中身は `{ n: 人数, at, b }`。
 *   `b` はヘルプ要請だけ：出したときに、その日・その持ち場に入っていた人数（2026-09-24 から）。
 *   ここから増えた人数だけ「あと何人」が減り、0 になると消えます（js/app.js の helpReqLeft）。
 *   **細かく分けてあるので、キッチンとホールを別の人が同時に直しても消し合いません。**
 *   取り消しは `n: 0` にします（消えたことも同期で届くように。削除はしません）。
 */
const SHIFT_HELP_STORES = ['kojare', 'sumimaro', 'chacoru', 'oiden'];

/**
 * 「早上がり」を使わない店舗（2026-09-25、ko-dai さんの指示：こじゃれ・炭まろ・ちゃこる・おいでんテラスではボタンも出さない）
 * ★popo も使いません（2026-10-09、ko-dai さんの指示「popoのシフト作成で早上がりと最後までを選ぶボタンをなくしてください」）。
 *   popo は退勤の時刻を入れるので、早く上がる人は、退勤を早い時刻にすれば足ります。**使うのは、いまはバグるだけ**です
 * ★店舗は名指しです（ヘルプ要請と同じ決め方。枠の形では決めません）。載っていない店舗は、今までどおり使います
 * ★記録の `early` は消しません。この店舗では、あっても印（橙のふち）を出さず、押す所も出しません
 */
const SHIFT_NO_EARLY_STORES = ['kojare', 'sumimaro', 'chacoru', 'oiden', 'popo'];
function shiftUsesEarly(storeId) {
  return !SHIFT_NO_EARLY_STORES.includes(storeId);
}
const HELP_REQ_STORE = '_helpreq';
const HELP_REQ_KINDS = [
  { id: 'help', name: 'ヘルプ要請' },
  { id: 'over', name: '人員過多' },
];
/** 1回に出せる、一番多い人数 */
const HELP_REQ_MAX = 9;

/* -------- ヘルプに出す（2026-09-18、ko-dai さんの指示） --------
 *
 * ★人を送るときは、**受け入れる店舗のシフトに直接入れます。**
 *   その人の行（`_shift/受け入れる店舗-半月` の `d:日付` の枠の中）に
 *   `{ n: 名前, t: 時刻, p: 持ち場, h: 送り元の店舗 }` を1つ足すだけです。
 *   ★これで、受け入れる店舗の表・印刷・提出ページ・絵に**そのまま出ます**
 *     （名簿に名前がなくても出ます。表は名簿で名前をしぼらないため）。
 * ★送り元の店舗の「いつ・誰を・どこへ」は、**持たずに、毎回他の店舗の行から
 *   数え直します**（→ helpSentFrom／GAS の shiftHelpOut_）。送り元にも別に書くと、
 *   受け入れる店舗で外したときに「送った」だけが残って食いちがうためです。
 *   **1か所にだけ持つ**ので、どちらで外しても両方の表から消えます。
 * ★送り元の日の中身（`d:日付`）には何も足しません。saveShiftDay は決まった
 *   項目しか書き戻さないので、足しても次の保存で黙って消えます。
 */
const HELP_FROM_KEY = 'h';

/** 送った先を1行に（「アアア→炭まろ 営業17:00」） */
function helpSentText(sent) {
  const st = typeof getStore === 'function' ? getStore(sent.to) : null;
  const 店 = (st && (st.short || st.name)) || sent.to;
  const 枠 = typeof getShiftSlot === 'function' ? (getShiftSlot(sent.to, sent.slot) || {}).name : '';
  const 時 = sent.t !== undefined && sent.t !== '' ? shiftTimeText(sent.t) : '';
  return `${sent.n}→${店}${枠 ? ` ${枠}` : ''}${時 ? ` ${時}〜` : ''}`;
}

/** その店舗でヘルプ要請・人員過多を使うか */
function shiftHelpOn(storeId) {
  return SHIFT_HELP_STORES.includes(storeId);
}
/** 入れ先の行（店舗・月ごと） */
function helpReqKey(storeId, dateStr) {
  return `${storeId}-${String(dateStr).slice(0, 7)}`;
}
/** 行の中の1項目 */
function helpReqItem(dateStr, kindId, laneId) {
  return `${dateStr}|${kindId}|${laneId}`;
}

/**
 * 提出ページを**配るとき**の URL と、その QR コード（2026-09-18、ko-dai さんの指示）
 *
 * ★組む画面（マインの各店舗 → シフト）の店舗名の横に「QR・URL」のボタンがあり、
 *   押すとこの2つが出ます。全店舗で同じです（どの店舗かは番号で決まるため）。
 * ★`shiftSubmitUrl()` は**いま開いている場所から組み立てる**ので、確かめ用の
 *   localhost では localhost を指します。**配る URL はここに1つだけ**書きます。
 * ★うしろの `?openExternalBrowser=1` は **LINE の決まりごと**です。LINE の中の
 *   ブラウザでは番号を覚えられず、ホーム画面にも足せないので、LINE で読んでも
 *   標準のブラウザ（Safari など）で開くようにします。提出ページは `?見本=` しか
 *   読まないので、この印で動きは変わりません。
 * ★**QR の絵（`img/shift-qr.png`）はこの URL から作ってあります。**
 *   URL を変えたら、`swift 素材/シフト提出のQRを作る.swift` で作り直してください。
 *   道具はここを読んで作り、読み直して1文字も同じか確かめます。
 */
const SHIFT_SHARE_URL = 'https://t3dining.github.io/T3Works/shift/?openExternalBrowser=1';
const SHIFT_QR_IMG = 'img/shift-qr.png';

/** 番号の桁数。増やすと当てにくくなりますが、打つのが手間になります */
const SHIFT_CODE_LENGTH = 6;

/**
 * 誰とも重ならない番号を作る
 *
 * ★店舗をまたいで重ならないようにします。番号だけで「どの店舗の誰か」が
 *   決まる作りなので、重なると別の人として入ってしまいます。
 */
function makeShiftCode(used) {
  const taken = new Set(used || []);
  const top = 10 ** SHIFT_CODE_LENGTH;
  const low = 10 ** (SHIFT_CODE_LENGTH - 1);
  for (let i = 0; i < 5000; i += 1) {
    const n = String(low + Math.floor(Math.random() * (top - low)));
    if (!taken.has(n)) return n;
  }
  return '';   // ここまで来ることはありませんが、念のため
}

/* ------------------------------------------------------------
 *  日報からの取り込み
 *
 *  各店舗の日報は「年月_店舗名_日報」という名前で、店舗ごとの日報フォルダに
 *  入っています。今年の分はフォルダの直下、去年より前は中の年フォルダの中です。
 *  フォルダのURLはマネージで登録します（NippouFolders）。
 *
 *  読むのは日報の「まとめ」ページの5か所だけ。残り（客単価・原価率・F/L・
 *  累計）は、この5つからアプリが計算します。光熱費は日報にないので手入力です。
 *
 *  ★原価は F列と G列の足し算です。まとめの3行目に
 *    「仕入先 ｜ 現金 ｜ 掛仕入」と出ています。F が現金仕入、G が掛仕入で、
 *    日報自身も 原材料費率 = (F24+G24)/B24 と計算しています。
 *    2026年9月5日まで G だけを読んでいて、現金仕入が丸ごと抜けていました。
 *
 *  ★日報の様式は途中で変わります。バグるは2026年8月まで6行上にずれていて
 *    （店舗で項目が違うため）、9月から他の店舗と同じ行になりました。
 *
 *  ★取り込みでは、去年の同じ月も一緒に読みます。様式が変わった年は
 *    「今年は新しい配置・去年は古い配置」になるので、配置は店舗ごとに
 *    「この年月から」を並べて持ち、読む年月で選び分けます。
 *    様式が変わったら NIPPOU_LAYOUTS に1つ足して、アプリを入れ直せば直ります
 *    （Apps Script は「言われたマスを読むだけ」なので、貼り直しは要りません）。
 * ---------------------------------------------------------- */

/**
 * 原価のマス（現金仕入 F ＋ 掛仕入 G）
 *
 * まとめの仕入明細は「3行が見出し、4行目から下が仕入先、その下が累計」です。
 * ところが**累計の式が、仕入先の行を全部おおっていません。**
 *
 *     仕入先   4〜23行（19〜23行はいま空。23行は買い出し）
 *     累計     24行  =SUM(F4:F18) ← 19〜23行が入っていない
 *
 * 日別ページの当日総合計は `SUM(F4:F23)` で、そちらは足しています。
 *
 * ★**アプリは、まとめの「税込累計」のマスと同じ数を出します（2026-10-08、ko-dai さんの決め）。**
 *   累計の式に入っていない行（買い出しなど）は**足しません**。
 *   2026年9月5日から10月8日までは、こぼれた19〜23行をアプリが足していました。
 *   9月分で実際に買い出しが入り、2店舗で「日報の税込累計と合わない」となったので、やめました。
 *   ★そのかわり、日報の「原材料費率」（日別ページの累計から出していて、買い出し入り）とは、
 *     買い出しの分だけ違ってきます。日報の中で2つのマスが別の数を指しているためで、アプリでは直せません。
 *
 *   sumRow … 累計の行
 *   covers … 累計の式がおおっている行 [はじめ, おわり]（`SUM(F4:F18)` なら [4, 18]）
 *   block  … **足して読む**仕入先の行 [はじめ, おわり]。★いまは covers と同じにして、何も足しません
 *
 * ★また足すことになったら、block のおわりを仕入先の行のおわり（23）にするだけです
 *   （covers より下の行だけを足すので、二重に数えることはありません）。
 *
 * ★まとめの行に SUM の式そのものがないと、業者を登録しても0のままです
 *   （バグるの古い様式の14〜16行がそうでした）。それはシート側の話なので、
 *   仕入先を増やしたら、まとめの F列・G列に式が入っているか見てください。
 */
function nippouCostCells(sumRow, covers, block) {
  const cells = [`F${sumRow}`, `G${sumRow}`];
  for (let r = covers[1] + 1; r <= block[1]; r += 1) cells.push(`F${r}`, `G${r}`);
  return cells;
}

/**
 * 日報の「まとめ」の、どこを読むか
 *
 *   from  … この年月（YYYYMM）から、この配置になります。0 は「ずっと前から」
 *   cells … 読むところ。1つのマスなら文字列、足すなら配列で書きます
 *
 * 下の配置は、2026年8月と9月の「まとめ」を実際に読み出して確かめたものです
 * （こじゃれ8月・こじゃれ9月・バグる8月）。
 */
const NIPPOU_まとめの基本 = {
  inc: 'B24',      // 売上の税込累計
  ex: 'B25',       // 売上の税抜累計
  guests: 'B28',   // 客数累計
  // 原価＝24行の「税込累計」（現金＋掛）。★累計の式に入っていない19〜23行（買い出しなど）は足しません
  cost: nippouCostCells(24, [4, 18], [4, 18]),
  labor: 'G32',    // 人件費の当月累計（＝ SUM(G29:G31)。社員＋アルバイト＋交通費）
};

/**
 * 検算だけに使うマス（★記録には入れません。NIPPOU_CHECK_FIELDS）
 *
 * ★2026-10-08、ko-dai さん：「毎月日報から読み込む部分は、必ず日報のまとめのページと誤差ないように」。
 *   読むマスが1行でもずれると、0 ではなく**それらしい別の数**が入ります。
 *   そこで、まとめのページ自身が持っている「数どうしの関係」を一緒に読んで確かめます（nippouCheck）。
 *
 *     人件費 … 社員（G29）＋アルバイト（G30）＋交通費（G31）＝ 当月累計（G32）
 *     仕入   … 税込累計（24行）のすぐ下が税抜累計（25行）
 *
 *   2026年9月の6店舗のまとめで、見出しの文字とこの関係を1つずつ確かめました。
 * ★2026年の配置にだけ付けています。2025年より前のまとめは、9月分しか見ていません
 *   （付けた配置で関係が成り立たないと、その年の数は取り込めなくなります）。
 */
const NIPPOU_検算のマス = {
  laborPart: 'G30',          // アルバイト
  laborFare: 'G31',          // 交通費
  costEx: ['F25', 'G25'],    // 仕入の税抜累計（現金＋掛）
};

const NIPPOU_LAYOUTS_DEFAULT = [
  { from: 0, cells: NIPPOU_まとめの基本 },
  /* ★2026年から、社員の当月累計（G29）も読みます（2026-10-01、ko-dai さんの指示）。
       会議資料の人件費と F/L を「総合計」と「アルバイトのみ」に分けるためです。
         まとめの⑥人件費 … G29 社員／G30 アルバイト／G31 交通費／G32 当月累計 =SUM(G29:G31)
         アルバイトのみ   … G32 − G29（＝アルバイト＋交通費）。日報のまとめ自身の
                            「アルバイトのみ」の表、ジャーナルの決め方と同じです
     ★2026年9月のこじゃれのまとめで、日報の「アルバイトのみ」の人件費率と合うのを確かめました。
     ★**2025年より前のまとめは、誰も見ていません。**並びが違うと、0 ではなく
       もっともらしい別の数が入ります。だから 2026年からにしています。
       2025年も同じ並びだと確かめたら、from を前へ動かすだけで去年の欄にも出ます */
  { from: 202601, cells: { ...NIPPOU_まとめの基本, laborStaff: 'G29', ...NIPPOU_検算のマス } },
];

const NIPPOU_LAYOUTS = {
  baguru: [
    // 2026年8月まで。他の店舗より6行上にずれていました。
    // このころの仕入先は4〜17行で、累計 SUM(F4:F17) が全部おおっています
    {
      from: 0,
      cells: {
        inc: 'B18', ex: 'B19', guests: 'B22',
        // 累計 SUM(F4:F17) が仕入先の行を全部おおっているので、足す行はありません
        cost: nippouCostCells(18, [4, 17], [4, 17]),
        labor: 'G26',
      },
    },
    // 2026年9月から。行が他の店舗と同じになりました
    {
      from: 202609,
      cells: {
        inc: 'B24', ex: 'B25', guests: 'B28',
        cost: nippouCostCells(24, [4, 18], [4, 18]),
        labor: 'G32',
        laborStaff: 'G29',   // 社員の当月累計（他の店舗と同じ並び）
        ...NIPPOU_検算のマス,
      },
    },
    // ★8月までの古い配置では、社員のマスを確かめていないので読みません（「アルバイトのみ」は —）
  ],
};
/**
 * 人件費に社員が入っていない、最後の年（ko-dai さん・2026-10-01）
 *
 * ★この年までの日報は、人件費（まとめの当月累計）に**社員が入っていません**。
 *   その年の人件費は、もともと「アルバイトのみ」です。
 *   会議資料では、その年の人件費を**「アルバイトのみ」の欄に入れ、「総合計」の欄は —** にします。
 *   総合計の欄に入れたままだと、今年（社員入り）と去年（社員なし）を並べて差を出すことになり、
 *   **差が毎月まちがいます**（落ちないので、気づけない形です）。
 * ★画面に出すときだけの決まりです。日報から読む所（nippouAsk・nippouPick・nippouCheck。
 *   ジャーナルの昨対も使っています）には触っていません。記録には日報の数がそのまま入っています
 */
const NIPPOU_社員なしの最後の年 = 2025;

/** 日報から取り込む項目（光熱費とキャッチは入りません）
 *  ★laborStaff は、配置に書いてある年月だけ読みます（書いていない年月は読まずに飛ばします） */
const NIPPOU_FIELDS = ['inc', 'ex', 'guests', 'cost', 'labor', 'laborStaff'];
/** 検算だけに使う項目。日報からは読みますが、**記録には入れません**（nippouKeep が落とします） */
const NIPPOU_CHECK_FIELDS = ['laborPart', 'laborFare', 'costEx'];
/** 日報から読む項目の全部（記録に入れるもの＋検算だけのもの） */
const NIPPOU_READ_FIELDS = NIPPOU_FIELDS.concat(NIPPOU_CHECK_FIELDS);
/** 検算で「同じ」とみなす幅（円）。サーバーがマスごとに四捨五入するので、足し算は数円ずれることがあります */
const NIPPOU_丸めの幅 = 3;
/**
 * 手で入れる光熱費
 *
 *   key  … 金額の入れ先
 *   use  … 使用量の入れ先
 *   use2 … 使用量の2つめ（上下に2つ入れる項目だけ）。入れる画面では同じ枠の下に、
 *          会議の表では2行に分かれ、シートへは店舗の**下の行**に書きます
 *   useName・use2Name … 上下2つのときの、それぞれの呼び名。入れる画面の欄（「電灯 kWh」）と、
 *          会議の表の行の名前（「電気 使用量（電灯）」）に出ます。
 *          ★電気は、上＝電灯・下＝動力（2026-10-29、ko-dai さんの指示。前は「上」「下」と出していました）
 *   unit … 使用量の単位。★検針票と違っていたら、ここだけ直してください
 *          （入れる画面にも、会議の表にも同じものが出ます）
 *
 * ★電気だけ use2 があります（2026-10-01、ko-dai さんの指示）。
 *   スプレッドシート「2026_売上比率_会議」は、電気使用量だけ1店舗に**上下2つ**の数が入ります
 *   （他の項目は、下の行が「率」です）。他の項目にも要るようになったら、
 *   ここに use2 を足せば、入れる画面・会議の表・シートへ書く所が付いてきます
 *   （シートへ書く所は `gas/会議資料に書く.gs` の COLS にも1行ずつ足してください）
 *
 *   kind … 店舗ごとの種類（店舗id → 名前）。会議の表と入れる画面で、使用量の下に添えます
 *
 * ★ガスだけ kind があります（2026-10-29、ko-dai さんの指示）。スプレッドシートと同じく、
 *   ガス使用量の下に「都市ガス」「プロパン」と出します。都市ガスとプロパンは使用量の桁がまるで違うので、
 *   店どうしを見くらべるときの読みちがいを防ぎます。
 *   ★店舗を足したら、ここにも1行足してください（足さないと何も出ません。test_util_last.py が止めます）
 */
const MEETING_UTIL_ROWS = [
  { key: 'gas',   name: 'ガス', use: 'gasUse',   unit: '㎥',
    kind: { kojare: '都市ガス', sumimaro: '都市ガス', oiden: '都市ガス',
            chacoru: 'プロパン', baguru: 'プロパン', popo: 'プロパン' } },
  { key: 'water', name: '水道', use: 'waterUse', unit: '㎥' },
  { key: 'power', name: '電気', use: 'powerUse', useName: '電灯', use2: 'powerUse2', use2Name: '動力', unit: 'kWh' },
];

/** 手で入れる項目（金額と使用量の両方。use2 がある項目は、その2つめも） */
const MEETING_UTIL_FIELDS = MEETING_UTIL_ROWS
  .reduce((a, r) => a.concat([r.key, r.use], r.use2 ? [r.use2] : []), []);

/** 年と月を YYYYMM の数にします */
function nippouYm(y, m) {
  return (Number(y) || 0) * 100 + (Number(m) || 0);
}

/** その年月（YYYYMM）の日報を読むときの配置 */
function nippouCells(storeId, ym) {
  const list = NIPPOU_LAYOUTS[storeId] || NIPPOU_LAYOUTS_DEFAULT;
  const n = Number(ym) || 0;
  let hit = list[0];
  list.forEach((l) => { if (n >= l.from && l.from >= hit.from) hit = l; });
  return hit.cells;
}

/**
 * GAS に「読んでほしいマス」を渡す形にします
 *
 * ★キーをマスの名前そのものにしています。こうしておくと、今年と去年で
 *   様式が違っても、GAS は言われたマスを読んで同じ名前で返すだけで済みます
 *   （どちらの年の配置なのかは、返ってきてからアプリが組み立てます）。
 */
function nippouAsk(storeId, y, m) {
  const want = {};
  [y, y - 1].forEach((year) => {
    const cells = nippouCells(storeId, nippouYm(year, m));
    NIPPOU_READ_FIELDS.forEach((f) => {
      [].concat(cells[f] || []).forEach((a) => { want[a] = a; });
    });
  });
  return want;
}

/** 読んだ数（マスの名前で入っています）から、その年月の5項目を組み立てます */
function nippouPick(storeId, ym, got) {
  const cells = nippouCells(storeId, ym);
  const out = {};
  NIPPOU_READ_FIELDS.forEach((f) => {
    let sum = 0;
    let ok = false;
    [].concat(cells[f] || []).forEach((a) => {
      if (typeof got[a] === 'number') { sum += got[a]; ok = true; }
    });
    if (ok) out[f] = sum;
  });
  return out;
}

/**
 * 読んだ数が、日報としてありえる形かを見ます
 *
 * ★様式が変わったのに配置が古いままだと、まるで別のマスを読みます。
 *   0 になるとは限らず、それらしい数が入ってしまうことがあります。
 *   まちがった数を会議資料に入れるくらいなら、入れずに知らせます。
 *
 * 返すのは、おかしいときだけ理由の文です。問題なければ空です。
 */
function nippouCheck(o) {
  const yen = (n) => '¥' + Math.round(Number(n) || 0).toLocaleString('ja-JP');
  const inc = o.inc || 0;
  const ex = o.ex || 0;
  if (inc <= 0 || ex <= 0) return '売上が読めません';
  if (ex > inc) return `税抜 ${yen(ex)} が税込 ${yen(inc)} より大きいです`;
  /* ★税抜は、税込を 1.08〜1.10 で割った数です（＝税込の 90.9〜92.6%）。少しだけ幅を持たせて 90〜93% で見ます。
       2026-10-08 まで 80〜100% でした。隣の行を読んでも通ることがある幅だったので、狭めました
       （2025年1月〜2026年9月の6店舗は、全部 90.9〜91.2% に入っています） */
  if (ex < inc * 0.90) return `税抜 ${yen(ex)} が税込 ${yen(inc)} に対して小さすぎます`;
  if (ex > inc * 0.93) return `税抜 ${yen(ex)} が税込 ${yen(inc)} に対して大きすぎます（税込と税抜の行がずれたかもしれません）`;
  const guests = o.guests || 0;
  if (guests <= 0) return '客数が読めません';
  const per = ex / guests;
  if (per < 500 || per > 20000) return `客単価が ${yen(per)} になります`;
  // ★上限は見ません。開店した月は、仕入が売上より多いことが実際にあります
  //   （開店した月に、原価が売上を上回った店舗が実際にありました。
  //    ★どの店舗の、いつの、いくらかは書きません。このファイルは公開されます。
  //     もとの数は、非公開の会議資料のシートにあります）
  if ((o.cost || 0) <= 0) return '原価が読めません';
  if ((o.labor || 0) <= 0) return '人件費が読めません';
  /* ★社員の人件費は、人件費（社員＋アルバイト＋交通費）の一部です。
       人件費より大きい・マイナスなら、読んだマスが社員ではありません（まとめの並びが変わった合図）。
       0 は通します（社員を日報に入れていない月があるため。そのときアルバイトのみ＝人件費になります） */
  if (typeof o.laborStaff === 'number' && (o.laborStaff < 0 || o.laborStaff > o.labor)) {
    return `社員の人件費 ${yen(o.laborStaff)} が、人件費 ${yen(o.labor)} の中に収まりません（まとめの並びが変わったかもしれません）`;
  }
  /* ★まとめのページ自身が持っている「数どうしの関係」で確かめます（2026-10-08、NIPPOU_検算のマス）。
       読んだマスが1行でもずれていれば、下の2つは成り立ちません。
       検算のマスを読んでいない年月（2025年より前）は、この2つを見ません */
  if (typeof o.laborStaff === 'number' && typeof o.laborPart === 'number' && typeof o.laborFare === 'number') {
    const 内わけ = o.laborStaff + o.laborPart + o.laborFare;
    if (Math.abs(内わけ - o.labor) > NIPPOU_丸めの幅) {
      return `人件費の内わけ（社員＋アルバイト＋交通費 ＝ ${yen(内わけ)}）が、当月累計 ${yen(o.labor)} と合いません（まとめの並びが変わったかもしれません）`;
    }
  }
  if (typeof o.costEx === 'number' && (o.costEx > o.cost || o.costEx < o.cost * 0.90)) {
    return `仕入の税抜累計 ${yen(o.costEx)} が、税込累計 ${yen(o.cost)} と合いません（まとめの並びが変わったかもしれません）`;
  }
  return '';
}

/**
 * 記録に入れる項目だけを残します（検算だけに使った項目を落とします）
 *
 * ★検算の項目まで記録に入れると、会議資料の表に関係のない数が同期に乗り、1か月の記録が太ります。
 */
function nippouKeep(o) {
  const out = {};
  NIPPOU_FIELDS.forEach((f) => { if (typeof o[f] === 'number') out[f] = o[f]; });
  return out;
}

/** 店舗ごとの日報フォルダ（マネージで登録するまでは空） */
const NIPPOU_FOLDERS = {};

/* ------------------------------------------------------------
 *  日報の「日ごとのページ」の入れ先
 *
 *  ページの名前は日にちそのもの（"1" 〜 "31"）です。
 *  ★2026年9月から様式が変わりました。ここは9月からの形です。
 *    様式が変わったときは、ここを直してアプリを入れ直せば直ります
 *    （Apps Script は「言われたセルに書くだけ」なので、貼り直しは要りません）。
 * ---------------------------------------------------------- */
const NIPPOU_DAY_CELLS_DEFAULT = {
  cash:   'B3',    // 現金売上
  card:   'B4',    // クレジット
  emoney: 'B10',   // 電子マネー
  net:    'B26',   // 純売上（税抜）
  guests: 'B30',   // 当日客数
};
/** 様式が違う店舗だけ、ここに書きます */
const NIPPOU_DAY_CELLS = {};

/**
 *  出前館とウーバーも書くかどうか
 *
 *  ★書きます（2026年9月4日にそう決めました）。
 *  アプリでもう入れてもらっているので、日報に手で打つ欄がなくなります。
 *  そして【当日総合計が、いつもジャーナルの売上とぴったり合う】ようになり、
 *  書いたあとに機械で確かめられます。手入力分が抜けていると、これができません。
 *  手で入れる形に戻したくなったら false にしてください。
 */
const NIPPOU_WRITE_DELIVERY = true;
const NIPPOU_DELIVERY_CELLS = {
  demaeCash: 'B5',   // 出前館現金
  demaeCard: 'B6',   // 出前館クレジット
  uberCash:  'B11',  // ウーバー現金
  uberCard:  'B12',  // ウーバークレジット
};

function nippouDayCells(storeId) {
  return NIPPOU_DAY_CELLS[storeId] || NIPPOU_DAY_CELLS_DEFAULT;
}

/* ------------------------------------------------------------
 *  ミスの記録（クローズの提出記録から入れます）
 *
 *  「提出はしたけれど、じつは できていなかった」を残しておくためのものです。
 *      _miss/2026-08 の items['m…'] = {
 *        d: '2026-08-03', store: 'kojare', text: 'ミスの内容', by: '入れた人'
 *      }
 *
 *  ★入れ先が日付の形（YYYY-MM-DD）ではないので、クローズの提出記録シートには
 *    出ません。Apps Script（バックエンド）を直さなくても、そのまま同期に乗ります
 *    （現金支払い管理表・会議資料と同じ手です）。
 * ---------------------------------------------------------- */
const MISS_STORE = '_miss';

/** 「ミスした人」のプルダウンで、リストにない人を書くときの目印 */
const MISS_OTHER = '__other__';

/** その月のミスの入れ先（'2026-08' → _miss/2026-08） */
function missMonthKey(y, m) {
  return `${y}-${String(m).padStart(2, '0')}`;
}

/* ------------------------------------------------------------
 *  年間の売上目標（税抜）
 *
 *  会議資料の円グラフは、1月からの税抜累計売上をこの金額で割って出します。
 * ---------------------------------------------------------- */
const SALES_TARGETS = {
  // ★ここは**空にしてあります**（2026-09-05）。
  //
  //   前は**6店舗の年間売上目標が金額で**書いてありました。このファイルは
  //   GitHub Pages で**誰でも読めます**。会社名も店舗名も同じ場所にあるので、
  //   **どの店舗がいくらを目指しているか**、さらに足し合わせれば
  //   **年商の目標**まで、誰にでも読める状態でした。
  //
  //   金額は**マネージの「年間の売上目標」で登録**します。
  //   登録したものは設定として同期され、**スプレッドシート側（非公開）**に入ります。
  //
  //   ★ここに書き戻さないでください。書いた瞬間に、また公開されます。
  //
  //   1つも登録がないときは、円グラフを黙って消さずに
  //   「年間の売上目標がまだ登録されていません（マネージで登録します）」と出します
  //   （`renderMeetingGoals()`）。消えたのか、まだ入れていないのかが
  //   分からないのが一番こまるためです。
};

/**
 * おいでんテラスを除いた5店舗の合計目標
 *
 * ★数字では持ちません。5店舗の目標を足して出します。
 *   5店舗の目標を足した額と、もとの合計はぴったり一致しました（2026年9月5日に確認）。
 *   持たせると二重管理になるので、数字では持ちません。
 *   足し算にしておけば、店舗の目標を直したときに合計だけ古い、が起きません。
 */
function salesTargetFive() {
  const map = SalesTargets.all();
  return SALES_TARGET_FIVE_STORES.reduce((t, id) => t + (Number(map[id]) || 0), 0);
}

/** 5店舗の合計目標に数える店舗（おいでんテラスは2026年4月からなので入れません） */
const SALES_TARGET_FIVE_STORES = ['kojare', 'sumimaro', 'chacoru', 'baguru', 'popo'];

/* ------------------------------------------------------------
 *  交通費（配達記録）… バグる専用。別アプリ（drive/）で使います
 *
 *  デリバリーに行ったアルバイトが「お店から配達先までの距離（片道）」を
 *  入れると、往復分に直して足していきます。
 *  支払う金額は、日ごとの金額を足すのではなく
 *  「その月の合計距離」から一度だけ計算します。
 *
 *  記録の入れ先は  _drive/2026-08  のような形です。
 *  （店舗idではないので、提出記録シートには出ません）
 *
 *  1日に何回行っても大丈夫です。1回＝1件として並べて残します。
 *
 *  1件分の中身
 *    d    : 走った日（'YYYY-MM-DD'）
 *    by   : 走った人
 *    one  : 片道の距離（km）… 入力した数字そのもの
 *    km   : 往復の距離（km）… one の2倍。合計はこちらで足します
 * ---------------------------------------------------------- */
const DRIVE_STORE = '_drive';

/** この機能を使う店舗（マネージの設定ページもこの店舗にだけ出ます） */
const DRIVE_SHOP = 'baguru';

/** 交通費の単価。5km ごとに 100円 */
const DRIVE_RATE = { km: 5, yen: 100 };

/** 配達する人の初期値（マネージの「交通費」で追加・削除できます） */
const DRIVERS = [
  // ★ここは**空にしてあります**（2026-09-05）。
  //   前は15人の**フルネーム**が書いてありました。このファイルは
  //   GitHub Pages で**誰でも読めます**。
  //   名前は**マネージの「交通費 ― 配達する人」で登録**します
  //   （スプレッドシート側＝非公開に入ります）。
  //   ★ここに名前を書き戻さないでください。書いた瞬間、また公開されます。
];

/** その月の記録の入れ先（'2026-08' → _drive/2026-08） */
function driveMonthKey(y, m) {
  return `${y}-${String(m).padStart(2, '0')}`;
}

/**
 * 距離の足し算
 *
 * 0.1km 単位で入れるので、そのまま足すと
 * 12.6 + 45.8 が 58.400000000000006 のようになります。
 * 表示にも計算にも響くので、必ず小数第1位に丸めてから返します。
 */
function driveKm(...values) {
  const sum = values.reduce((t, v) => t + (Number(v) || 0), 0);
  return Math.round(sum * 10) / 10;
}

/** 片道 → 往復 */
function driveRound(oneway) {
  return driveKm((Number(oneway) || 0) * 2);
}

/**
 * 合計距離から支払う金額を出す
 *
 * 5km ごとに 100円。100円に満たない端数は切り上げます
 * （例：116.8km → 23.36 → 24 → ¥2,400）。
 * ★四捨五入に変えたい場合は Math.ceil を Math.round にしてください。
 */
function driveYen(totalKm) {
  const units = (Number(totalKm) || 0) / DRIVE_RATE.km;
  // 60 ÷ 5 が 12.000000000000002 になることがあるので、先に誤差を落とします
  const n = Math.ceil(Number(units.toFixed(6)));
  return Math.max(n, 0) * DRIVE_RATE.yen;
}

const TASKS = [
  { id: 'day',   name: 'クローズ', sub: '閉店時の確認作業',         icon: '🌙' },
  { id: 'cash',  name: 'ジャーナル', sub: '撮って読み取り、日報へ入れる', icon: '💴' },
  { id: 'train', name: '教育',     sub: 'アルバイトの教育マニュアル', icon: '🎓' },
  // 随時掃除（決まった間隔がない掃除）は、週間掃除ページの下に出します
  // ★説明は中立に（2026-11-25、本部。店舗によって毎週・2週間・毎月の項目があり、区切りも2週間と1か月があるため）
  { id: 'week',  name: '週間掃除', sub: '決まった間隔で行う掃除リスト', icon: '🧹' },
  // シフトは現場アプリにも Mine にも、同じように出します。
  // 組むのは現場スタッフなので、どちらからでも同じことができます。
  // アルバイトが希望を出すのは、別に配る提出ページ（…/shift/）です
  { id: 'shift', name: 'シフト',   sub: '希望を集めて組む',           icon: '🗓',
      // ★出す条件はシフトの見出しの中（shiftTaskShows）で決めています。
      //   名簿は全店舗、組むのは SHIFT_STORES だけ、という分け方です
      when: (storeId) => shiftTaskShows(storeId) },
  { id: 'month', name: '月間表',   sub: '1か月の一覧',               icon: '📅', when: () => APP.showMonthView !== false },
];

/**
 * 管理者用（T3 Works Mine）で開いているか
 *
 * 現場アプリと Mine は同じ index.html から作られていて、
 * Mine の方だけ body に data-mode="mine" が付きます
 * （公開用を作る.py の make_mine が付けています）。
 */
function isMine() {
  return !!(document.body && document.body.dataset.mode === 'mine');
}

/** いま使える業務だけ（店舗によって出る・出ないが変わるものがあります） */
function taskList(storeId) {
  return TASKS.filter((t) => typeof t.when !== 'function' || t.when(storeId));
}

/** id から業務を引く */
function getTask(id) {
  return TASKS.find((t) => t.id === id) || null;
}

/* ------------------------------------------------------------
 *  6) 未提出の通知時刻（★共有版で使います。現時点では未接続★）
 *
 *  「その営業日の分を、いつ判定して通知するか」を店舗ごと・曜日ごとに指定します。
 *
 *    default … 全曜日の既定値
 *    0〜6    … 曜日ごとの上書き（0=日 1=月 2=火 3=水 4=木 5=金 6=土）
 *    null    … その曜日は通知しない
 *
 *  時刻は営業日基準。24時を超える書き方ができます。
 *    '26:00' → 翌日の 2:00 に、前日の営業分を判定
 *    '29:00' → 翌日の 5:00 に、前日の営業分を判定
 *
 *  定休日は自動で対象外になるため、ここに書く必要はありません。
 * ---------------------------------------------------------- */
const NOTIFY_TIMES = {
  kojare:   { default: '26:00' },
  sumimaro: { default: '26:00' },
  chacoru:  { default: '26:00' },
  baguru:   { default: '23:30' },
  popo:     { default: '26:00', 5: '29:00', 6: '29:00' }, // 金・土は27時閉店のため翌5時
  oiden:    { default: '25:00' },
};

/** 通知の判定を何分おきに走らせるか（設定時刻から最大この分数だけ遅れます） */
const NOTIFY_INTERVAL_MINUTES = 15;

/** その店舗・その曜日の通知時刻を取得（通知しない場合は null） */
function notifyTimeFor(storeId, dow) {
  const conf = NOTIFY_TIMES[storeId];
  if (!conf) return null;
  const v = conf[dow] !== undefined ? conf[dow] : conf.default;
  return v || null;
}

/** このファイルに書いてある初期値。管理アプリで一度も編集していない店舗で使われます */
function defaultChecklist(storeId) {
  return CHECKLIST_OVERRIDES[storeId] || CHECKLIST;
}

/** 店舗の確認項目を取得（管理アプリで変更された内容が優先されます） */
function getChecklist(storeId) {
  return typeof Checklists !== 'undefined' ? Checklists.sections(storeId) : defaultChecklist(storeId);
}

/* ------------------------------------------------------------
 *  週間掃除
 *
 *  週は「日曜はじまり・土曜おわり」です。
 *  1つの週は 'YYYY-MM-DD'（その週の日曜の日付）で表します。
 *  月をまたぐ週は、両方の月の表に同じものとして出ます
 *  （記録は1つなので、どちらでチェックしても同じです）。
 * ---------------------------------------------------------- */

/** Date を 'YYYY-MM-DD' にする */
function dateToStr(dt) {
  const p2 = (n) => String(n).padStart(2, '0');
  return `${dt.getFullYear()}-${p2(dt.getMonth() + 1)}-${p2(dt.getDate())}`;
}

/** その日が属する週の日曜（'YYYY-MM-DD'） */
function weekStartOf(y, m, d) {
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() - dt.getDay());
  return dateToStr(dt);
}

/** 週の日曜から、その週の土曜（'YYYY-MM-DD'） */
function weekEndOf(startStr) {
  const [y, m, d] = startStr.split('-').map(Number);
  return dateToStr(new Date(y, m - 1, d + 6));
}

/** 表の見出し用。'8/2' のような短い表記 */
function weekShortLabel(startStr) {
  const [, m, d] = startStr.split('-').map(Number);
  return `${m}/${d}`;
}

/** 「8/2（日）〜8/8（土）」のような表記 */
function weekRangeLabel(startStr) {
  const e = weekEndOf(startStr);
  const [, sm, sd] = startStr.split('-').map(Number);
  const [, em, ed] = e.split('-').map(Number);
  return `${sm}/${sd}（日）〜${em}/${ed}（土）`;
}

/** このファイルに書いてある初期値。管理アプリで一度も編集していない店舗で使われます */
function defaultWeekly(storeId) {
  return WEEKLY_OVERRIDES[storeId] || WEEKLY_DEFAULT;
}

/** 店舗の週間掃除の項目を取得（管理アプリで変更された内容が優先されます） */
function getWeekly(storeId) {
  return typeof Weeklies !== 'undefined' ? Weeklies.items(storeId) : defaultWeekly(storeId);
}

/**
 * その項目が、その週の対象かどうか
 *
 * 追加した日を含む週から出て、削除した日を含む週まで残ります
 * （日別のチェックと同じで、過去の記録は当時のまま残します）。
 *
 * ★現場（ワークス・マイン）に出さないものが2つあります（2026-09-07）。
 *
 *   ・マネージで足しただけで、まだ名前を付けていない項目（`draft`）
 *   ・**消した項目のうち、その週に記録が1つも残っていないもの**
 *
 *   消した項目を残すのは「やった記録を守るため」です。だれも触っていない週には
 *   守るものがありません。押せるマスを残すと、もうない掃除をやらせてしまいます。
 *
 *   バグるで「新しい項目」2つと「まな板漂白」が、マネージにはないのに
 *   現場の表にだけ残っていました。マネージは今までどおり全部見えます。
 */
function weeklyAppliesTo(item, startStr, storeId) {
  const endStr = weekEndOf(startStr);
  if (item.draft) return false;
  if (item.addedAt && endStr < item.addedAt) return false;
  if (item.retiredAt) {
    if (startStr >= item.retiredAt) return false;
    if (!weeklyHasRecord(storeId, item, startStr)) return false;
  }
  return true;
}

/**
 * その週に、その項目の記録が残っているか
 *
 * 「やった」だけでなく、いちど付けて消した記録（done: false）も残っていると数えます。
 * だれかが触った週は、そのまま見せたいためです。
 *
 * ★確かめられないときは true（＝今までどおり出す）を返します。
 *   見えなくする方へは倒しません。
 */
function weeklyHasRecord(storeId, item, startStr) {
  if (!storeId || typeof Store === 'undefined') return true;
  const rec = Store.getDay(storeId, weekRecKey(startStr));
  return !!(rec && rec.items && rec.items[item.id]);
}

/** 週間掃除の記録キー。日別の記録（storeId/YYYY-MM-DD）とぶつからないよう W を付けます */
function weekRecKey(startStr) {
  return `W${startStr}`;
}

/* ------------------------------------------------------------
 *  2週間の区切り（期）
 *
 *  PERIOD_ANCHOR の日曜から2週間ずつ。提出と達成率はこの単位です。
 *  期は「その期の1週目の日曜」で表します。
 * ---------------------------------------------------------- */

/** 2つの日付（'YYYY-MM-DD'）が何日離れているか */
function daysBetween(aStr, bStr) {
  const [ay, am, ad] = aStr.split('-').map(Number);
  const [by, bm, bd] = bStr.split('-').map(Number);
  return Math.round((new Date(by, bm - 1, bd) - new Date(ay, am - 1, ad)) / 86400000);
}

/** その週が属する期の1週目（'YYYY-MM-DD'） */
function periodStartOf(weekStartStr) {
  const weeks = daysBetween(PERIOD_ANCHOR, weekStartStr) / 7;
  // 起点より前（マイナス）でも正しく区切れるよう floor を使います
  const back = ((Math.floor(weeks) % 2) + 2) % 2;
  return addDaysStr(weekStartStr, -back * 7);
}

/** その日が属する期の1週目 */
function periodOfDate(y, m, d) {
  return periodStartOf(weekStartOf(y, m, d));
}

/** 期に含まれる2つの週（日曜の日付） */
function periodWeeks(periodStart) {
  return [periodStart, addDaysStr(periodStart, 7)];
}

/** 期の最終日（2週目の土曜） */
function periodEndOf(periodStart) {
  return addDaysStr(periodStart, 13);
}

/** 'YYYY-MM-DD' に日数を足す */
function addDaysStr(str, n) {
  const [y, m, d] = str.split('-').map(Number);
  return dateToStr(new Date(y, m - 1, d + n));
}

/** 「8/9（日）〜8/22（土）」のような表記 */
function periodRangeLabel(periodStart) {
  const e = periodEndOf(periodStart);
  const [, sm, sd] = periodStart.split('-').map(Number);
  const [, em, ed] = e.split('-').map(Number);
  return `${sm}/${sd}（日）〜${em}/${ed}（土）`;
}

/* ------------------------------------------------------------
 *  頻度（毎週・2週に1回・毎月）
 *
 *  ★2択（2週か、そうでないか）で分けていたのを、表引きにしました（2026-11-25）。
 *    2択の分岐は、3つめを足すと「どちらでもないもの」を黙って片方に入れてしまいます。
 *    頻度を足すときは、この表と、表を使う所
 *    （periodSlots・monthSlots・現場の表・マネージのボタン）を見てください。
 * ---------------------------------------------------------- */
const WEEKLY_EVERY = {
  week:   { name: '毎週',     tag: '毎週' },
  biweek: { name: '2週に1回', tag: '2週' },
  month:  { name: '月に1回',   tag: '毎月', monthOnly: true }, // 1か月で区切る店舗だけ選べます
};
/** マネージのボタンを押したときに回る順 */
const WEEKLY_EVERY_ORDER = ['week', 'biweek', 'month'];

/** 項目の頻度（'week' / 'biweek' / 'month'）。印がないものは毎週 */
function weeklyEvery(item) {
  return item && WEEKLY_EVERY[item.every] ? item.every : 'week';
}

/** その項目は「2週間に1回」か */
function isBiweekly(item) {
  return weeklyEvery(item) === 'biweek';
}

/** その項目は「月に1回」か */
function isMonthly(item) {
  return weeklyEvery(item) === 'month';
}

/** その項目の見出し（決まっていなければ「その他」） */
function weeklyGroupOf(item) {
  const g = (item.group || '').trim();
  return g || WEEKLY_GROUP_OTHER;
}

/**
 * 週間掃除の項目を見出しごとにまとめる
 *
 * 並びは WEEKLY_GROUPS の順。そこにない見出しは後ろへ、
 * 見出しの決まっていないもの（その他）は一番最後に置きます。
 * 中身が0件の見出しは返しません。
 *
 *   戻り値 … [{ name: 'ホール', items: [...] }, ...]
 */
function groupWeekly(items) {
  const bag = new Map();
  WEEKLY_GROUPS.forEach((g) => bag.set(g, []));
  items.forEach((it) => {
    const g = weeklyGroupOf(it);
    if (!bag.has(g)) bag.set(g, []);
    bag.get(g).push(it);
  });
  // 「その他」は最後にまわす
  const other = bag.get(WEEKLY_GROUP_OTHER);
  if (other) { bag.delete(WEEKLY_GROUP_OTHER); bag.set(WEEKLY_GROUP_OTHER, other); }

  const out = [];
  bag.forEach((list, name) => { if (list.length) out.push({ name, items: list }); });
  return out;
}

/**
 * その期にやるべきことを1つずつ並べる（達成率の分母になります）
 *
 *   毎週の項目     … 1週目と2週目で1つずつ（2つ）
 *   2週に1回の項目 … 期に1つだけ。記録は1週目のところに入れます
 *   毎月の項目     … ★期で見る間（1か月で区切る店舗が切り替わる前）は、2週に1回と同じく期に1つ
 */
function periodSlots(storeId, periodStart) {
  const weeks = periodWeeks(periodStart);
  const out = [];
  getWeekly(storeId).forEach((item) => {
    if (weeklyEvery(item) !== 'week') {
      if (weeks.some((w) => weeklyAppliesTo(item, w, storeId))) {
        out.push({ item, week: periodStart, span: 2 });
      }
      return;
    }
    weeks.forEach((w) => {
      if (weeklyAppliesTo(item, w, storeId)) out.push({ item, week: w, span: 1 });
    });
  });
  return out;
}

/** その1マスが済んでいるか（月のマスは key に自分の記録キーを持っています） */
function slotDone(storeId, slot) {
  const rec = Store.getDay(storeId, slot.key || weekRecKey(slot.week));
  return !!(rec.items && rec.items[slot.item.id] && rec.items[slot.item.id].done);
}

/** 期の達成状況 { total, done, rate, submittedAt, submittedBy } */
function periodStatus(storeId, periodStart) {
  const slots = periodSlots(storeId, periodStart);
  const done = slots.filter((s) => slotDone(storeId, s)).length;
  const rec = Store.getDay(storeId, weekRecKey(periodStart));
  return {
    total: slots.length,
    done,
    rate: slots.length ? Math.round((done / slots.length) * 100) : 0,
    submittedAt: rec.submittedAt || null,
    submittedBy: rec.submittedBy || '',
    staff: rec.staff || '',
  };
}

/* ------------------------------------------------------------
 *  1か月の区切り（WEEKLY_MONTH_FROM に書いた店舗）
 *
 *  ★1つの週は、1つの月にだけ数えます。**週の水曜が入っている月**です。
 *    月をまたぐ週を2つの月で二重に数えないためです。隣の月の表に入るのは、多くて3日です。
 *  ★記録の入れ先
 *    毎週・2週に1回 … 今までと同じ W<週の日曜> の行
 *    毎月           … M<YYYY-MM> の行（月の提出・備考・担当もここ）
 *    W の行に月の提出を置かないのは、月の1週目が「期の1週目」と重なる月があり
 *    （2026-12〜2027-12 の13か月のうち7か月）、過去の期の提出の印と取りちがえるためです。
 * ---------------------------------------------------------- */

/** その週を数える月（'YYYY-MM'）。週の水曜が入っている月 */
function weekMonthOf(weekStartStr) {
  return addDaysStr(weekStartStr, 3).slice(0, 7);
}

/** その月に数える週（日曜の日付）。4つか5つ */
function monthWeeksOf(ym) {
  const [y, m] = ym.split('-').map(Number);
  let w = weekStartOf(y, m, 1);
  if (weekMonthOf(w) < ym) w = addDaysStr(w, 7);
  const out = [];
  while (weekMonthOf(w) === ym) { out.push(w); w = addDaysStr(w, 7); }
  return out;
}

/** 'YYYY-MM' を n か月ずらす */
function shiftMonthStr(ym, n) {
  const [y, m] = ym.split('-').map(Number);
  const dt = new Date(y, m - 1 + n, 1);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
}

/** 1か月で区切る店舗が、月の区切りに切り替わる週（日曜）。月で区切らない店舗は '' */
function monthModeStart(storeId) {
  const from = WEEKLY_MONTH_FROM[storeId] || '';
  if (!from) return '';
  // その月の最初の週から数えて、最初の期の区切り（期の途中では切りません）
  const first = monthWeeksOf(from)[0];
  const p = periodStartOf(first);
  return p === first ? first : addDaysStr(p, 14);
}

/** その店舗の、その週は1か月で区切るか */
function isMonthMode(storeId, weekStartStr) {
  const s = monthModeStart(storeId);
  return !!s && weekStartStr >= s;
}

/** その店舗は「毎月」を選べるか（1か月で区切る店舗。切り替わる前から選べます） */
function weeklyUsesMonth(storeId) {
  return !!WEEKLY_MONTH_FROM[storeId];
}

/** その店舗の、その月の週。切り替わる月は、切り替わった週から。月で区切らない店舗は [] */
function storeMonthWeeks(storeId, ym) {
  const s = monthModeStart(storeId);
  if (!s) return [];
  return monthWeeksOf(ym).filter((w) => w >= s);
}

/** 月の記録キー。日付の形ではないので Store.firstDate() には拾われません（W と同じ） */
function monthRecKey(ym) {
  return `M${ym}`;
}

/** 2週に1回の項目のマス。前半は1〜2週目、後半は3週目から */
function monthHalves(weeks) {
  if (weeks.length <= 2) return [weeks.slice()];
  return [weeks.slice(0, 2), weeks.slice(2)];
}

/** その月の表の最終日（最後の週の土曜）。月の提出日です */
function monthEndOf(storeId, ym) {
  const weeks = storeMonthWeeks(storeId, ym);
  return weeks.length ? weekEndOf(weeks[weeks.length - 1]) : '';
}

/** 「12/6（日）〜1/2（土）」のような表記 */
function monthRangeLabel(storeId, ym) {
  const weeks = storeMonthWeeks(storeId, ym);
  if (!weeks.length) return '';
  const [, sm, sd] = weeks[0].split('-').map(Number);
  const [, em, ed] = weekEndOf(weeks[weeks.length - 1]).split('-').map(Number);
  return `${sm}/${sd}（日）〜${em}/${ed}（土）`;
}

/** 「2026年12月」 */
function monthTitle(ym) {
  const [y, m] = ym.split('-').map(Number);
  return `${y}年${m}月`;
}

/** 毎月の項目が、その月の対象か（weeklyAppliesTo の月版。決まりは同じです） */
function monthlyAppliesTo(item, ym, weeks, storeId) {
  if (item.draft || !weeks.length) return false;
  const start = weeks[0];
  const end = weekEndOf(weeks[weeks.length - 1]);
  if (item.addedAt && end < item.addedAt) return false;
  if (item.retiredAt) {
    if (start >= item.retiredAt) return false;
    if (!monthlyHasRecord(storeId, item, ym)) return false;
  }
  return true;
}

/** その月に、その毎月の項目の記録が残っているか（確かめられないときは残す側） */
function monthlyHasRecord(storeId, item, ym) {
  if (!storeId || typeof Store === 'undefined') return true;
  const rec = Store.getDay(storeId, monthRecKey(ym));
  return !!(rec && rec.items && rec.items[item.id]);
}

/**
 * その月にやるべきことを1つずつ並べる（1か月で区切る店舗の達成率の分母）
 *
 *   毎週     … 週ごとに1マス
 *   2週に1回 … 前半・後半に1マスずつ（記録はその半分の最初の週）
 *   毎月     … 月に1マス（記録は M<その月>）
 *
 *   1マス … { item, week: 最初の週, weeks: そのマスが占める週, key: 記録キー }
 */
function monthSlots(storeId, ym) {
  const weeks = storeMonthWeeks(storeId, ym);
  const out = [];
  getWeekly(storeId).forEach((item) => {
    const every = weeklyEvery(item);
    if (every === 'month') {
      if (monthlyAppliesTo(item, ym, weeks, storeId)) {
        out.push({ item, week: weeks[0], weeks, key: monthRecKey(ym) });
      }
      return;
    }
    if (every === 'biweek') {
      monthHalves(weeks).forEach((half) => {
        if (half.some((w) => weeklyAppliesTo(item, w, storeId))) {
          out.push({ item, week: half[0], weeks: half, key: weekRecKey(half[0]) });
        }
      });
      return;
    }
    weeks.forEach((w) => {
      if (weeklyAppliesTo(item, w, storeId)) out.push({ item, week: w, weeks: [w], key: weekRecKey(w) });
    });
  });
  return out;
}

/** 何週かつながったマスの表記「12/6（日）〜12/19（土）」 */
function weeksRangeLabel(weeks) {
  const [, sm, sd] = weeks[0].split('-').map(Number);
  const [, em, ed] = weekEndOf(weeks[weeks.length - 1]).split('-').map(Number);
  return `${sm}/${sd}（日）〜${em}/${ed}（土）`;
}

/**
 * その店舗の、その週が入っている区切りの行の名前（W<期の1週目> か M<YYYY-MM>）
 * weekUnitOf の key と同じものを、達成状況を数えずに返します（ミスの一覧を絞るとき、記録1件ごとに呼ぶため）
 */
function weekUnitKey(storeId, weekStartStr) {
  return isMonthMode(storeId, weekStartStr)
    ? monthRecKey(weekMonthOf(weekStartStr))
    : weekRecKey(periodStartOf(weekStartStr));
}

/**
 * その店舗の、その週が入っている区切り（期か月か）
 *
 *   { month: 月か, ym, period, key: 提出と備考の行, status, last: 提出日,
 *     range: 「12/6（日）〜1/2（土）」, name: '2週間' か '1か月' }
 *
 * ★画面（表・提出・業務選択のカード）は、期か月かをここで1回だけ決めます。
 *   画面ごとに分けて書くと、片方だけ直って食いちがうためです。
 */
function weekUnitOf(storeId, weekStartStr) {
  if (isMonthMode(storeId, weekStartStr)) {
    const ym = weekMonthOf(weekStartStr);
    return {
      month: true, ym, period: '', key: weekUnitKey(storeId, weekStartStr), status: monthStatus(storeId, ym),
      last: monthEndOf(storeId, ym), range: monthRangeLabel(storeId, ym), name: '1か月',
    };
  }
  const period = periodStartOf(weekStartStr);
  return {
    month: false, ym: '', period, key: weekUnitKey(storeId, weekStartStr), status: periodStatus(storeId, period),
    last: periodEndOf(period), range: periodRangeLabel(period), name: '2週間',
  };
}

/* ------------------------------------------------------------
 *  6店舗の達成状況（2026-11-25、ko-dai さん「B」＝店舗ごとに目盛りを変える）
 *
 *  2週間の店舗は今までどおり期のマスに、1か月で区切る店舗は（切り替わったあと）月のマスに出ます。
 *  ★2週間の店舗の見え方は変えません（test_weekly.js が、今までの決め方と同じことを見張っています）
 *
 *    'skip' … このマスには出さない（その店は、ここを別の目盛りで数えている）
 *    'none' … 項目なし ／ 'done' … 提出済み ／ 'yet' … まだ
 * ---------------------------------------------------------- */

/** 期のマス1つでの、その店舗の扱い */
function weekAllPeriodMark(storeId, periodStart) {
  // 切り替わる週は必ず期の区切りなので、期の途中で目盛りが変わることはありません
  if (isMonthMode(storeId, periodStart)) return 'skip';
  const st = periodStatus(storeId, periodStart);
  if (st.total === 0) return 'none';
  return st.submittedAt ? 'done' : 'yet';
}

/** 月のマス1つでの、その店舗の扱い（月で区切らない店舗・切り替わる前の月は 'skip'） */
function weekAllMonthMark(storeId, ym) {
  if (!storeMonthWeeks(storeId, ym).length) return 'skip';
  const st = monthStatus(storeId, ym);
  if (st.total === 0) return 'none';
  return st.submittedAt ? 'done' : 'yet';
}

/**
 * 週間掃除のミスを、店舗ごとの目盛りで数える { period: {期の1週目: 件数}, month: {'YYYY-MM': 件数} }
 *   list … missAll('week') の中身（{ d: 'YYYY-MM-DD', store }）
 * ★2週間の店舗のミスは、今までどおりその日の期に数えます
 */
function weekAllMissCounts(list) {
  const out = { period: {}, month: {} };
  list.forEach((e) => {
    const [y, m, d] = (e.d || '').split('-').map(Number);
    if (!y) return;
    const w = weekStartOf(y, m, d);
    if (e.store && isMonthMode(e.store, w)) {
      const ym = weekMonthOf(w);
      out.month[ym] = (out.month[ym] || 0) + 1;
    } else {
      const p = periodStartOf(w);
      out.period[p] = (out.period[p] || 0) + 1;
    }
  });
  return out;
}

/** 月の達成状況 { total, done, rate, submittedAt, submittedBy, staff }。提出の印は M<その月> の行 */
function monthStatus(storeId, ym) {
  const slots = monthSlots(storeId, ym);
  const done = slots.filter((s) => slotDone(storeId, s)).length;
  const rec = Store.getDay(storeId, monthRecKey(ym));
  return {
    total: slots.length,
    done,
    rate: slots.length ? Math.round((done / slots.length) * 100) : 0,
    submittedAt: rec.submittedAt || null,
    submittedBy: rec.submittedBy || '',
    staff: rec.staff || '',
  };
}


/* 定休日の判定は storage.js の Closed（管理アプリの内容を反映）が持っています */

/**
 * 休止期間の判定
 *
 *   pauses: [{ from: '2026-12-29', to: '2027-01-03' }, ...]
 *
 * 年末年始などで一時的に外したいときに使います。
 * 「やめる（retiredAt）」と違い、期間が過ぎれば自動で戻ります。
 */
function isPaused(target, dateStr) {
  const list = target && target.pauses;
  if (!Array.isArray(list) || !list.length) return false;
  return list.some((p) => p && p.from && p.to && dateStr >= p.from && dateStr <= p.to);
}

/**
 * その項目がその日の対象かどうか
 *
 *   onlyDays   … その日付だけ出す（肉の日POPの [28] など）
 *   onlyDows   … その曜日だけ出す（0=日 … 6=土）
 *   hideOnDows … その曜日は出さない
 *   addedAt / retiredAt … 管理アプリで追加・削除した日（過去の記録を守るため）
 *
 * section を渡すと、区分に付いた曜日の指定も一緒に効きます
 * （「二階（金土のみ）」のように、区分ごと曜日で出し分けるため）。
 */
function appliesTo(item, store, y, m, d, section) {
  const p2 = (n) => String(n).padStart(2, '0');
  const dateStr = `${y}-${p2(m)}-${p2(d)}`;
  const dow = new Date(y, m - 1, d).getDay();

  if (section) {
    if (section.onlyDows && !section.onlyDows.includes(dow)) return false;
    if (section.addedAt && dateStr < section.addedAt) return false;
    if (section.retiredAt && dateStr >= section.retiredAt) return false;
    if (isPaused(section, dateStr)) return false;
  }
  // 長期休みなど、期間を決めて一時的に外している項目
  if (isPaused(item, dateStr)) return false;
  // 追加した日より前にはさかのぼらせない／やめた日以降は出さない
  if (item.addedAt && dateStr < item.addedAt) return false;
  if (item.retiredAt && dateStr >= item.retiredAt) return false;
  if (item.onlyDays && !item.onlyDays.includes(d)) return false;
  if (item.onlyDows && !item.onlyDows.includes(dow)) return false;
  // その月だけ出す（暖房など季節もののため）。例）onlyMonths: [11,12,1,2,3]
  if (item.onlyMonths && !item.onlyMonths.includes(m)) return false;
  if (item.hideOnDows && item.hideOnDows.includes(dow)) return false;
  return true;
}

/** 店舗を取得（キャッチだけの行き先＝まいと なども引けます） */
function getStore(storeId) {
  return allStores().find((s) => s.id === storeId) || STORES[0];
}
