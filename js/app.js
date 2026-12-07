/* ============================================================
 *  画面の組み立てと操作
 *  URL の形： #/店舗id/YYYY-MM-DD/表示(day|month)
 *  例：      #/kojare/2026-08-08/day
 *  → 店舗ごとにURLが分かれるので、店舗別のリンク共有もできます。
 * ============================================================ */

const DOW = ['日', '月', '火', '水', '木', '金', '土'];
const pad2 = (n) => String(n).padStart(2, '0');
const ymd = (y, m, d) => `${y}-${pad2(m)}-${pad2(d)}`;
const daysInMonth = (y, m) => new Date(y, m, 0).getDate();

/* 「今日」は業務上の今日です。朝6時（APP.dayStartHour）より前は前の日あつかい。
   締めが0時をまたいでも、開くページは前の日のままになります */
const today = businessDate();
const TODAY = { y: today.getFullYear(), m: today.getMonth() + 1, d: today.getDate() };
const TODAY_STR = ymd(TODAY.y, TODAY.m, TODAY.d);

/* ---------- 画面の状態 ---------- */
const state = {
  storeId: '', // 空 = まだ店舗を選んでいない（店舗選択画面を出す）
  y: TODAY.y,
  m: TODAY.m,
  d: TODAY.d,
  view: 'stores',
  /**
   * いま送っている提出の記録キー（送り終わるまで「送信中…」と出します）
   *
   * ★提出だけは、届いたのを見届けてから「提出済み」にします。
   *   押した直後に閉じてしまい、他の店舗の画面に出ていない、
   *   ということが起きていたためです。
   */
  sending: '',
  /** 送れなかったときの理由（提出のところに赤で出します） */
  sendError: '',
  /** その理由がどの提出のものか。別の日を開いたときに出しっぱなしにしないため */
  sendErrorKey: '',
};

/* ---------- 要素 ---------- */
const $ = (id) => document.getElementById(id);
const el = {
  appTitle: $('appTitle'), appCompany: $('appCompany'), appLogo: $('appLogo'),
  storeTabs: $('storeTabs'), storeName: $('storeNameLabel'), storeLogo: $('storeLogo'),
  storeClosedBadge: $('storeClosedBadge'),
  yearLabel: $('yearLabel'), monthTabs: $('monthTabs'), dayTabs: $('dayTabs'),
  viewDay: $('viewDay'), viewMonth: $('viewMonth'),
  viewTasks: $('viewTasks'), taskGrid: $('taskGrid'),
  tasksTitle: $('tasksTitle'), tasksDate: $('tasksDate'),
  taskBarName: $('taskBarName'),
  viewStores: $('viewStores'), storeGrid: $('storeGrid'), storesDate: $('storesDate'),
  viewReport: $('viewReport'), storeHead: $('storeHead'),
  viewToday: $('viewToday'), todayDate: $('todayDate'), todayPick: $('todayPick'),
  todayStores: $('todayStores'), todayTable: $('todayTable'), todayBody: $('todayBody'),
  todayTitle: $('todayTitle'), todayNav: $('todayNav'),
  reportMonth: $('reportMonth'), reportMonthSummary: $('reportMonthSummary'),
  calHead: $('calHead'), calGrid: $('calGrid'),
  missModal: $('missModal'), missFormTitle: $('missFormTitle'),
  missDate: $('missDate'), missStores: $('missStores'), missBy: $('missBy'),
  missWho: $('missWho'), missWhoFree: $('missWhoFree'),
  missText: $('missText'), missError: $('missError'), missSave: $('missSave'),
  missDeleteRow: $('missDeleteRow'),
  submitCard: $('submitCard'), submitStatus: $('submitStatus'),
  submitBtn: $('submitBtn'), unsubmitBtn: $('unsubmitBtn'), syncWarn: $('syncWarn'),
  reportDate: $('reportDate'), reportSummary: $('reportSummary'), reportList: $('reportList'),
  syncChip: $('syncChip'), syncInfo: $('syncInfo'), syncField: $('syncField'),
  syncLegend: $('syncLegend'),
  syncLog: $('syncLog'),
  syncLogClear: $('syncLogClear'),
  helpLink: $('helpLink'),
  pinModal: $('pinModal'), pinInput: $('pinInput'), pinError: $('pinError'),
  codeInput: $('codeInput'), codeField: $('codeField'), codeHint: $('codeHint'),
  codeInfo: $('codeInfo'), codeChange: $('codeChange'),
  pinMessage: $('pinMessage'),
  codeLater: $('codeLater'), pinCancel: $('pinCancel'), appWho: $('appWho'),
  dayNum: $('dayNum'), dayDow: $('dayDow'), dayRollover: $('dayRollover'),
  progressBar: $('dayProgressBar'), progressText: $('dayProgressText'),
  checklist: $('checklistArea'), note: $('dayNote'), updated: $('dayUpdated'),
  closedNotice: $('closedNotice'), noteCard: $('noteCard'), staffRow: $('staffRow'),
  overrideTag: $('overrideTag'), closedToggle: $('closedToggle'), overrideReset: $('overrideReset'),
  staffSelect: $('dayStaff'),
  monthSummary: $('monthSummary'), monthTable: $('monthTable'),
  viewWeek: $('viewWeek'), weekTable: $('weekTable'), weekTableWrap: $('weekTableWrap'),
  weekEmpty: $('weekEmpty'), weekNote: $('weekNote'), weekNoteCard: $('weekNoteCard'),
  weekNavMain: $('weekNavMain'), weekNavSub: $('weekNavSub'),
  periodCard: $('periodCard'), periodTitle: $('periodTitle'), periodRate: $('periodRate'),
  periodBar: $('periodBar'), periodCount: $('periodCount'), periodWhen: $('periodWhen'),
  viewTrain: $('viewTrain'), trainList: $('trainList'), trainPeople: $('trainPeople'),
  trainCount: $('trainCount'), trainNewName: $('trainNewName'), trainAdd: $('trainAdd'),
  trainAddMsg: $('trainAddMsg'), trainDoneHead: $('trainDoneHead'),
  trainDoneLabel: $('trainDoneLabel'), trainDoneMark: $('trainDoneMark'),
  trainDonePeople: $('trainDonePeople'), trainOne: $('trainOne'), trainBack: $('trainBack'),
  trainOneName: $('trainOneName'), trainOneBar: $('trainOneBar'), trainRemove: $('trainRemove'),
  trainOneCount: $('trainOneCount'), trainSections: $('trainSections'),
  viewCash: $('viewCash'), cashDate: $('cashDate'), cashShot: $('cashShot'),
  cashShotImg: $('cashShotImg'), cashShotEmpty: $('cashShotEmpty'),
  cashTake: $('cashTake'), cashTakeText: $('cashTakeText'), cashFile: $('cashFile'),
  cashMsg: $('cashMsg'), cashSales: $('cashSales'), cashStaff: $('cashStaff'),
  cashSave: $('cashSave'), cashWho: $('cashWho'),
  cashDone: $('cashDone'), cashRedo: $('cashRedo'),
  cashMonthTitle: $('cashMonthTitle'), cashMonthSum: $('cashMonthSum'), cashList: $('cashList'),
  cashOcrLink: $('cashOcrLink'), ocrModal: $('ocrModal'), ocrText: $('ocrText'), ocrCopy: $('ocrCopy'),
  cashTabDay: $('cashTabDay'), cashTabWeek: $('cashTabWeek'),
  cashPaneDay: $('cashPaneDay'), cashPaneWeek: $('cashPaneWeek'),
  cashWeekPrev: $('cashWeekPrev'), cashWeekNext: $('cashWeekNext'), cashWeekThis: $('cashWeekThis'),
  cashWeekLabel: $('cashWeekLabel'), cashWeekList: $('cashWeekList'),
  cashWeekMiss: $('cashWeekMiss'),
  shotModal: $('shotModal'), shotBig: $('shotBig'),
  weekSubmitCard: $('weekSubmitCard'), weekSubmitRange: $('weekSubmitRange'),
  weekSubmitRate: $('weekSubmitRate'), weekSubmitHint: $('weekSubmitHint'),
  periodSubmit: $('periodSubmit'), periodStaff: $('periodStaff'),
  periodSubmitBtn: $('periodSubmitBtn'), periodDone: $('periodDone'),
  periodDoneMeta: $('periodDoneMeta'),
  anytimeBlock: $('anytimeBlock'), anytimeList: $('anytimeList'),
  viewExpense: $('viewExpense'), expenseMonth: $('expenseMonth'),
  expenseSummary: $('expenseSummary'), expenseList: $('expenseList'),
  expenseSize: $('expenseSize'),
  expenseModal: $('expenseModal'), expDate: $('expDate'), expBy: $('expBy'),
  expLabel: $('expLabel'), expYen: $('expYen'), expChips: $('expChips'),
  expWhoNote: $('expWhoNote'),
  expenseTotals: $('expenseTotals'), expenseTotalWrap: $('expenseTotalWrap'),
  expenseFoot: $('expenseFoot'), expenseTotalYen: $('expenseTotalYen'),
  expenseUnpaidYen: $('expenseUnpaidYen'), expenseUnpaidBox: $('expenseUnpaidBox'),
  expensePeople: $('expensePeople'),
  viewCatch: $('viewCatch'), catchMonth: $('catchMonth'),
  catchSummary: $('catchSummary'), catchTotals: $('catchTotals'), catchList: $('catchList'),
  catchFoot: $('catchFoot'), catchPeopleTotal: $('catchPeopleTotal'),
  catchYenTotal: $('catchYenTotal'),
  rankCount: $('rankCount'), rankFilter: $('rankFilter'),
  rankRows: $('rankRows'), rankFoot: $('rankFoot'), rankNote: $('rankNote'),
  rankPie: $('rankPie'), rankPieBox: $('rankPieBox'),
  catchDetailModal: $('catchDetailModal'), catchDetailHead: $('catchDetailHead'),
  catchDetailList: $('catchDetailList'), catchDetailFoot: $('catchDetailFoot'),
  catchDetailNote: $('catchDetailNote'),
  viewSettle: $('viewSettle'), settleYear: $('settleYear'), settleSummary: $('settleSummary'),
  settleLockBtn: $('settleLockBtn'),
  settleRows: $('settleRows'), settleFoot: $('settleFoot'),
  settleModal: $('settleModal'), settleFormTitle: $('settleFormTitle'),
  settleFormYen: $('settleFormYen'), settleDate: $('settleDate'),
  settleAccounts: $('settleAccounts'), settleAccount: $('settleAccount'),
  settleError: $('settleError'), settleSave: $('settleSave'), settleClear: $('settleClear'),
  viewMeeting: $('viewMeeting'), meetingMonth: $('meetingMonth'),
  meetingSummary: $('meetingSummary'), meetingMonths: $('meetingMonths'),
  meetingLast: $('meetingLast'), meetingLastTitle: $('meetingLastTitle'),
  meetingNotesOf: $('meetingNotesOf'),
  meetingLastList: $('meetingLastList'),
  meetingBar: $('meetingBar'), meetingModeSeg: $('meetingMode'),
  nippouBox: $('nippouBox'), nippouPull: $('nippouPull'),
  nippouNote: $('nippouNote'), nippouResult: $('nippouResult'),
  utilEdit: $('utilEdit'), utilModal: $('utilModal'), utilYear: $('utilYear'),
  utilRows: $('utilRows'), utilSave: $('utilSave'),
  meetingTableWrap: $('meetingTableWrap'), meetingScrollHint: $('meetingScrollHint'),
  meetingCatchWarn: $('meetingCatchWarn'),
  meetingHead: $('meetingHead'), meetingBody: $('meetingBody'),
  meetingCumWrap: $('meetingCumWrap'), meetingCumBody: $('meetingCumBody'),
  meetingCumFoot: $('meetingCumFoot'), meetingCumTitle: $('meetingCumTitle'),
  meetingCumYearHead: $('meetingCumYearHead'),
  meetingGoals: $('meetingGoals'), meetingGoalPace: $('meetingGoalPace'),
  meetingGoalNote: $('meetingGoalNote'),
  meetingNotes: $('meetingNotes'), meetingNoteCount: $('meetingNoteCount'),
  expStoreField: $('expStoreField'), expStores: $('expStores'),
  expWhoField: $('expWhoField'), expWho: $('expWho'), expWhoFree: $('expWhoFree'),
  expPeopleField: $('expPeopleField'), expPeople: $('expPeople'),
  expFreeField: $('expFreeField'),
  expReceiptSeg: $('expReceipt'), expenseError: $('expenseError'),
  expenseFormTitle: $('expenseFormTitle'), expenseSave: $('expenseSave'),
  viewWeekAll: $('viewWeekAll'), weekAllRange: $('weekAllRange'),
  weekAllYear: $('weekAllYear'), weekAllGrid: $('weekAllGrid'),
  weekAllYearSummary: $('weekAllYearSummary'),
  weekAllSummary: $('weekAllSummary'), weekAllList: $('weekAllList'),
  viewShift: $('viewShift'), shiftPrev: $('shiftPrev'), shiftNext: $('shiftNext'),
  shiftToday: $('shiftToday'), shiftNavMain: $('shiftNavMain'), shiftNavSub: $('shiftNavSub'),
  shiftWishCount: $('shiftWishCount'), shiftWishNote: $('shiftWishNote'),
  shiftWishBtn: $('shiftWishBtn'), shiftTakeBtn: $('shiftTakeBtn'),
  shiftPhase: $('shiftPhase'), shiftOpenBtn: $('shiftOpenBtn'),
  shiftOpenModal: $('shiftOpenModal'), shiftOpenWhen: $('shiftOpenWhen'),
  shiftOpenDue: $('shiftOpenDue'), shiftOpenNote: $('shiftOpenNote'),
  shiftOpenGo: $('shiftOpenGo'),
  shiftBuildBtn: $('shiftBuildBtn2'),
  shiftDays: $('shiftDays'), shiftSheetBtn: $('shiftSheetBtn'),
  shiftPickModal: $('shiftPickModal'), shiftPickTitle: $('shiftPickTitle'),
  shiftPickWhen: $('shiftPickWhen'), shiftPickTimeField: $('shiftPickTimeField'),
  shiftPickTimes: $('shiftPickTimes'), shiftPickTimeLabel: $('shiftPickTimeLabel'),
  shiftPickLanes: $('shiftPickLanes'),
  shiftPickFreeField: $('shiftPickFreeField'), shiftPickFree: $('shiftPickFree'),
  shiftPickFreeGo: $('shiftPickFreeGo'),
  shiftPickFullField: $('shiftPickFullField'), shiftPickFullLabel: $('shiftPickFullLabel'),
  shiftPickEarlyField: $('shiftPickEarlyField'),
  shiftPickEarlyOn: $('shiftPickEarlyOn'), shiftPickEarlyOff: $('shiftPickEarlyOff'),
  shiftPickFullOn: $('shiftPickFullOn'), shiftPickFullOff: $('shiftPickFullOff'),
  shiftPickShortField: $('shiftPickShortField'),
  shiftPickShort: $('shiftPickShort'), shiftPickShortGo: $('shiftPickShortGo'),
  shiftPickNameField: $('shiftPickNameField'),
  shiftPickNames: $('shiftPickNames'), shiftPickRemove: $('shiftPickRemove'),
  shiftWishModal: $('shiftWishModal'), shiftWishWhen: $('shiftWishWhen'),
  shiftWishList: $('shiftWishList'),
  shiftSheetModal: $('shiftSheetModal'), shiftSheetTitle: $('shiftSheetTitle'),
  shiftPastBtn: $('shiftPastBtn'),
  shiftPastModal: $('shiftPastModal'),
  shiftPastList: $('shiftPastList'),
  shiftSheet: $('shiftSheet'), shiftPrintBtn: $('shiftPrintBtn'),
  shiftPrintNote: $('shiftPrintNote'),
  shiftPdfBtn: $('shiftPdfBtn'), shiftJpegBtn: $('shiftJpegBtn'),
  doerModal: $('doerModal'), doerItem: $('doerItem'), doerWeek: $('doerWeek'),
  doerGrid: $('doerGrid'), doerClear: $('doerClear'),
  settingsBtn: $('settingsBtn'), modal: $('modal'),
  appVersionText: $('appVersionText'), forceUpdate: $('forceUpdate'),
  cashNippouBox: $('cashNippouBox'), cashCheckMark: $('cashCheckMark'),
  cashToNippou: $('cashToNippou'), cashNippouMsg: $('cashNippouMsg'),
  cashMinus: $('cashMinus'), cashNippou: $('cashNippou'), cashChecks: $('cashChecks'),
  confirmDialog: $('confirmDialog'), confirmItem: $('confirmItem'),
  confirmMessage: $('confirmMessage'), confirmOk: $('confirmOk'),
};

/* ============================================================
 *  URL（ハッシュ）の読み書き
 * ============================================================ */
/* URLの形
 *   #/                          店舗を選ぶ
 *   #/{店舗}                    業務を選ぶ
 *   #/{店舗}/{業務}             その業務の画面（日付は今日）
 *   #/{店舗}/{業務}/{YYYY-MM-DD} 日付つき
 *   #/report/{YYYY-MM-DD}       全店舗の提出記録（店舗に属さない）
 *   #/weekall/{YYYY-MM-DD}      全店舗の週間掃除 達成状況
 *   #/today                     今日のシフト：店舗を選ぶ（店舗に属さない）
 *   #/today/{店舗}              今日のシフト：その店舗の表（★2つ目は日付ではなく店舗です。前の日・次の日へ動いても、日付は URL に書きません。読み込み直すと今日）
 */
const ALL_STORE_VIEWS = ['report', 'weekall', 'expense', 'catch', 'settle', 'meeting'];

/** 「今日のシフト」（下の renderToday）で選んだ店舗。'' ＝ まだ選んでいない（店舗を選ぶ画面） */
let todayShiftStore = '';
/** 「今日のシフト」で見ている日（'YYYY-MM-DD'）。'' ＝ 今日（朝6時に日付が変わったら、新しい今日になります） */
let todayShiftDay = '';

/**
 * いま出さない画面。URLを直に叩かれても入れないようにします
 * （ブックマークや履歴から古いURLで来ることがあるため）
 */
function viewIsOff(view) {
  return view === 'settle' && !SETTLE_PAGE_ON;
}

function readHash() {
  const parts = (location.hash || '').replace(/^#\/?/, '').split('/').filter((s) => s !== '');
  const [first, second, third] = parts;

  const setDate = (str) => {
    const md = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str || '');
    if (!md) return;
    const y = +md[1], m = +md[2], d = +md[3];
    if (m < 1 || m > 12) return;
    state.y = y;
    state.m = m;
    state.d = Math.min(Math.max(d, 1), daysInMonth(y, m));
  };

  /* 今日のシフト（店舗に属さない。2つ目は、選んだ店舗） */
  if (first === 'today') {
    state.storeId = '';
    state.view = 'today';
    todayShiftStore = todayShiftStores().some((s) => s.id === second) ? second : '';
    return;
  }

  /* 全店舗の画面（店舗に属さない） */
  if (ALL_STORE_VIEWS.includes(first)) {
    state.storeId = '';
    // 出さないことにした画面は、現金支払い管理表へ回します
    state.view = viewIsOff(first) ? 'expense' : first;
    setDate(second);
    return;
  }

  state.storeId = STORES.some((s) => s.id === first) ? first : '';
  if (!state.storeId) {
    state.view = 'stores';
    return;
  }

  setDate(third);
  const task = getTask(second);
  if (!task || (typeof task.when === 'function' && !task.when(state.storeId))) {
    // 業務が指定されていない／使えない業務なら、業務を選ぶ画面
    state.view = 'tasks';
    return;
  }
  state.view = task.id;
  // シフトは半月ずつの画面。URLに日付が書いてあればそこを、
  // 書いていなければ「募集中の半月」を開きます
  if (task.id === 'shift') {
    if (third) {
      shiftHalf = shiftHalfOf(state.d);
    } else {
      const p = shiftFirstPeriod(state.storeId);
      state.y = p.y;
      state.m = p.m;
      state.d = p.half === 1 ? 1 : 16;
      shiftHalf = p.half;
    }
  }
}


function writeHash(replace = false) {
  let hash = '#/';
  if (state.view === 'today') {
    hash = todayShiftStore ? `#/today/${todayShiftStore}` : '#/today';
  } else if (ALL_STORE_VIEWS.includes(state.view)) {
    hash = `#/${state.view}/${ymd(state.y, state.m, state.d)}`;
  } else if (state.storeId && state.view === 'tasks') {
    hash = `#/${state.storeId}`;
  } else if (state.storeId) {
    hash = `#/${state.storeId}/${state.view}/${ymd(state.y, state.m, state.d)}`;
  }
  if (location.hash === hash) return;
  if (replace) history.replaceState(null, '', hash);
  else location.hash = hash;
}

/* ============================================================
 *  集計ヘルパー
 * ============================================================ */
function allItems(storeId) {
  return getChecklist(storeId).flatMap((sec) => sec.items);
}

/** その日が定休日か（表示中の年月の d 日）。設定画面の内容と個別の例外を反映 */
function closedOn(storeId, d) {
  return Closed.isClosed(storeId, state.y, state.m, d);
}

/** その日に確認すべき項目だけ。定休日は 0 件（ignoreClosed=true なら定休日でも中身を返す） */
function itemsForDay(storeId, d, ignoreClosed = false) {
  const store = getStore(storeId);
  if (!ignoreClosed && closedOn(storeId, d)) return [];
  // 区分に付いた曜日の指定も効かせるため、区分ごとに絞り込む
  return getChecklist(storeId).flatMap((sec) =>
    sec.items.filter((it) => appliesTo(it, store, state.y, state.m, d, sec)));
}

/** セクション内で、その日に確認すべき項目だけ */
function sectionItemsForDay(sec, storeId, d, ignoreClosed = false) {
  const store = getStore(storeId);
  if (!ignoreClosed && closedOn(storeId, d)) return [];
  return sec.items.filter((it) => appliesTo(it, store, state.y, state.m, d, sec));
}

/**
 * 下の日タブや「今日へ」で日を選んだときの行き先
 *
 * ★普段はクローズを開きます。ただし**現金売上を見ているあいだは、
 *   その日の現金売上**を開きます。日を選ぶたびにクローズへ飛ばされると、
 *   何日分かをまとめて見るときに戻る手間がかかるためです。
 */
function goToDay() {
  if (state.view === 'cash') {
    cashTab = 'day';    // 週を見ていても、選んだ日の中身を出します
    return;
  }
  state.view = 'day';
}

/** その日に何か入力されているか（定休日でもデータがあれば隠さない） */
function hasAnyData(rec) {
  return !!rec && (Object.keys(rec.items || {}).length > 0 || !!rec.note || !!rec.staff);
}

/** いま表示している日の対象項目（定休日でも入力済みなら中身を出す） */
function selectedDayItems() {
  const rec = Store.getDay(state.storeId, ymd(state.y, state.m, state.d));
  const ignoreClosed = closedOn(state.storeId, state.d) && hasAnyData(rec);
  return itemsForDay(state.storeId, state.d, ignoreClosed);
}

/** レコードの完了数 */
function countDone(record, items) {
  if (!record) return 0;
  return items.reduce((n, it) => n + (record.items?.[it.id]?.done ? 1 : 0), 0);
}

/* ============================================================
 *  描画：店舗タブ
 * ============================================================ */
function renderStoreTabs() {
  el.storeTabs.innerHTML = '';
  STORES.forEach((s) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'store-tab' + (s.id === state.storeId ? ' is-active' : '');
    b.style.setProperty('--tab-color', s.color);

    const chip = document.createElement('span');
    chip.className = 'logo-chip logo-chip--tab';
    fillLogo(chip, s);

    const name = document.createElement('span');
    name.textContent = s.name;

    b.appendChild(chip);
    b.appendChild(name);
    b.addEventListener('click', () => {
      state.storeId = s.id;
      writeHash();
      render();
    });
    el.storeTabs.appendChild(b);
  });
}

/* ------------------------------------------------------------
 *  ロゴ表示
 *  画像が用意できていない店舗は、店舗カラーの丸印にそのまま戻します
 * ---------------------------------------------------------- */
/* 画像の置き場所。
   mine/ のように1つ下の階層に置いた版では、公開用を作る.py が
   body に data-assets="../" を付けるので、その分だけ前に足します */
const ASSET_BASE = document.body.dataset.assets || '';

/* ★設定の中の「使い方を見る」の行き先を、階層に合わせて直します。
     index.html には `help/` と書いてありますが、**マイン（mine/）から開くと
     `/mine/help/` を見に行って404**になります。ロゴ画像と同じ直し方です。
     `../` + `help/` で `/help/` に戻ります。
     ★マイン（mine/）は **マインの使い方**（help/mine/）へ行きます。
       ワークスの使い方には、シフトの名簿・会議資料・現金支払い管理表の手順がありません
       （マニュアルが 2026-09-19 に別の本として作りました。本部、2026-09-22）。 */
const マインの画面 = document.body.dataset.mode === 'mine';
if (el.helpLink) {
  el.helpLink.href = ASSET_BASE + (マインの画面 ? 'help/mine/' : 'help/');
  if (マインの画面) {
    const 説明 = el.helpLink.querySelector('.help-link__sub');
    if (説明) 説明.textContent = 'シフトの名簿と番号・会議資料・現金支払い管理表の手順';
  }
}

/* 画面に出すアプリ名。
   管理者用（mine/）は「T3 Works Mine」、スタッフ用は「T3 Works」 */
const APP_NAME = APP.title + (document.body.dataset.mode === 'mine' ? ' Mine' : '');

function fillLogo(chip, store) {
  chip.innerHTML = '';
  chip.style.setProperty('--chip-color', store.color);

  if (!store.logo) {
    chip.classList.add('is-fallback');
    return;
  }
  const img = document.createElement('img');
  img.alt = store.name;
  img.addEventListener('error', () => {
    // img フォルダに画像がない／読めない場合
    chip.classList.add('is-fallback');
    img.remove();
  });
  img.src = ASSET_BASE + store.logo;
  chip.appendChild(img);
}

/* ============================================================
 *  描画：月タブ・年
 * ============================================================ */
function renderMonthTabs() {
  el.yearLabel.textContent = `${state.y}年`;
  el.monthTabs.innerHTML = '';
  for (let m = 1; m <= 12; m++) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'month-tab' + (m === state.m ? ' is-active' : '');
    b.textContent = `${m}月`;
    b.addEventListener('click', () => {
      state.m = m;
      state.d = Math.min(state.d, daysInMonth(state.y, m));
      writeHash();
      render();
    });
    el.monthTabs.appendChild(b);
  }
}

/* ============================================================
 *  描画：日タブ（画面下・スプレッドシートのシートタブ相当）
 * ============================================================ */
function renderDayTabs(scrollToActive = true) {
  const month = Store.getMonth(state.storeId, `${state.y}-${pad2(state.m)}`);
  const last = daysInMonth(state.y, state.m);

  el.dayTabs.innerHTML = '';
  let activeBtn = null;

  for (let d = 1; d <= last; d++) {
    const dow = new Date(state.y, state.m - 1, d).getDay();
    const rec = month[pad2(d)];
    const items = itemsForDay(state.storeId, d);
    const done = countDone(rec, items);

    const closed = closedOn(state.storeId, d);

    const b = document.createElement('button');
    b.type = 'button';
    let cls = 'day-tab';
    if (dow === 0) cls += ' is-sun';
    if (dow === 6) cls += ' is-sat';
    if (closed) cls += ' day-tab--closed';
    else if (done > 0) cls += done >= items.length ? ' day-tab--full' : ' day-tab--partial';
    if (d === state.d) { cls += ' is-active'; }
    if (ymd(state.y, state.m, d) === TODAY_STR) cls += ' is-today';
    b.className = cls;
    b.innerHTML = `<span class="day-tab__state"></span>${d}<span class="day-tab__dow">${closed ? '休' : DOW[dow]}</span>`;
    b.title = closed
      ? `${state.m}月${d}日（${DOW[dow]}）　定休日`
      : `${state.m}月${d}日（${DOW[dow]}）　${done}/${items.length}`;
    b.addEventListener('click', () => {
      state.d = d;
      goToDay();
      writeHash();
      render();
    });
    if (d === state.d) activeBtn = b;
    el.dayTabs.appendChild(b);
  }

  // チェック操作のたびに日タブが勝手に動くのを防ぐため、日付が変わったときだけ寄せる
  if (activeBtn && scrollToActive) activeBtn.scrollIntoView({ block: 'nearest', inline: 'center' });
}

/* ============================================================
 *  描画：クローズ（閉店時の確認作業）
 * ============================================================ */
function renderDayView() {
  const storeId = state.storeId;
  const dateStr = ymd(state.y, state.m, state.d);
  const rec = Store.getDay(storeId, dateStr);
  const dow = new Date(state.y, state.m - 1, state.d).getDay();

  el.dayNum.textContent = state.d;
  el.dayDow.textContent = `（${DOW[dow]}）`;
  el.dayDow.className = 'day-head__dow' + (dow === 0 ? ' is-sun' : dow === 6 ? ' is-sat' : '');

  /* --- 0時を過ぎたときの案内 ---
     カレンダーの日付と、業務上の今日がズレているあいだだけ出します */
  const real = new Date();
  const realStr = ymd(real.getFullYear(), real.getMonth() + 1, real.getDate());
  const rollover = dateStr === TODAY_STR && realStr !== TODAY_STR;
  el.dayRollover.classList.toggle('is-hidden', !rollover);
  if (rollover) {
    el.dayRollover.textContent =
      `日付は変わりましたが、朝${APP.dayStartHour}時までは ${state.m}/${state.d} の分として開いています。`;
  }

  /* --- 定休日 --- */
  // 定休日は確認不要。ただし過去に入力があった日は隠さずそのまま出す
  const closed = closedOn(storeId, state.d);
  const showList = !closed || hasAnyData(rec);
  el.viewDay.classList.toggle('is-closed', closed);
  el.closedNotice.classList.toggle('is-hidden', !closed);
  const closedLabel = Closed.exceptionOn(storeId, dateStr) === 'closed'
    ? '臨時休業'
    : `定休日（毎週${DOW[dow]}曜）`;
  el.closedNotice.textContent = showList && closed
    ? `${closedLabel}です。確認は不要ですが、この日は入力があるので表示しています。`
    : `${closedLabel}です。確認作業はありません。`;
  el.checklist.classList.toggle('is-hidden', !showList);
  el.noteCard.classList.toggle('is-hidden', !showList);
  el.staffRow.classList.toggle('is-hidden', !showList); // 確認不要な日は担当者も選ばせない
  renderDayFlags(closed, dateStr);

  /* --- その日の担当者 --- */
  renderStaffSelect(rec.staff || '');

  /* --- 項目一覧 --- */
  el.checklist.innerHTML = '';
  getChecklist(storeId).forEach((sec) => {
    const secItems = sectionItemsForDay(sec, storeId, state.d, closed && showList);
    if (!secItems.length) return; // その日は対象項目なし
    const doneInSec = countDone(rec, secItems);

    const card = document.createElement('section');
    card.className = 'section' + (isFolded(sec.id) ? ' is-folded' : '');

    // 見出しをタップで折りたたみ（項目が多い店舗でも見やすくするため）
    const head = document.createElement('div');
    head.className = 'section__head';
    head.tabIndex = 0;
    head.setAttribute('role', 'button');
    head.innerHTML =
      `<span class="section__chevron" aria-hidden="true"></span>` +
      `<h2 class="section__title">${sec.title}</h2>` +
      `<span class="section__count${doneInSec === secItems.length ? ' is-done' : ''}" data-section-id="${sec.id}">${doneInSec} / ${secItems.length}</span>`;
    const toggle = () => setFolded(sec.id, card.classList.toggle('is-folded'));
    head.addEventListener('click', toggle);
    head.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
    });
    card.appendChild(head);

    secItems.forEach((it) => {
      card.appendChild(buildItemRow(storeId, dateStr, it, rec.items[it.id]));
    });
    el.checklist.appendChild(card);
  });

  /* --- 進捗 --- */
  const items = selectedDayItems();
  const done = countDone(rec, items);
  const pct = items.length ? Math.round((done / items.length) * 100) : 0;
  el.progressBar.style.width = pct + '%';
  el.progressBar.classList.toggle('is-done', done === items.length && items.length > 0);
  el.progressText.textContent = closed && !items.length ? '定休日' : `${done} / ${items.length}`;

  /* --- 申し送り --- */
  el.note.value = rec.note || '';

  /* --- 提出（クローズと、2週間に1回の週間掃除） --- */
  renderSubmit(closed, showList, dateStr, rec, items, done);
  renderWeekSubmit(dateStr);

  /* --- 更新情報 --- */
  el.updated.textContent = rec.updatedAt
    ? `最終更新：${new Date(rec.updatedAt).toLocaleString('ja-JP')}${rec.updatedBy ? '（' + rec.updatedBy + '）' : ''}`
    : '';
}


/* ============================================================
 *  現金売上（ジャーナルの写真から）
 *
 *  流れ
 *    1. レジの「精算」の紙を撮る
 *    2. 写真をドライブに残して、Google のOCRで文字を読み取る
 *    3. 読み取った文字から現金売上を拾って、欄に入れておく
 *    4. 人が見て、違っていれば直す。封筒に入れた金額も入れる
 *    5. 記録する（他の端末にも配られます）
 *
 *  ★読み取りはいつも当たるとは限りません（感熱紙のOCRは完璧ではありません）。
 *    だから「読み取った金額をそのまま記録する」のではなく、
 *    必ず人が見て確定する作りにしてあります。
 *  ★記録はその日のクローズと同じ場所（項目 __cash）に入れているので、
 *    Apps Script 側を直さなくても、いつもの同期でそのまま配られます。
 * ============================================================ */

/** いま画面で編集している内容（記録するまでは、ここだけにあります） */
const cashEdit = {
  key: '',        // いま開いている 店舗/日
  photo: '',      // ドライブに残っている写真のID
  pending: '',    // 撮ったばかりで、まだドライブに残していない写真
  ocr: null, how: '', busy: false, text: '',
  ms: 0, saveMs: 0, size: 0,   // 何秒かかったか・何KB送ったか（速さを確かめるためのもの）
  gas: '',                     // サーバー（現金売上.gs）の版の印
  手: {},                      // ★日報の行ごとに、紙を見て手で直した数（日報の行の名前で持ちます）
};

/**
 * 記録したあと「記録し直す」を押したか
 *
 * ★記録が済んだ日は、ボタンを「✓ 記録済み」に変えて、金額の欄も
 *   さわれないようにします。押しまちがえて上書きしてしまわないためです。
 *   直したいときだけ「記録し直す」を押してもらいます。
 */
let cashUnlocked = false;

/** 「日ごと」と「1週間」のどちらを見ているか */
let cashTab = 'day';
/** 1週間の画面で見ている週（その週の月曜）。空なら、いま選んでいる日の週 */
let cashWeek = '';

/* ------------------------------------------------------------
 *  作業中のものを控えておく（アプリを閉じても続きから）
 *
 *  ★写真の読み取りも、日報への転送も、何秒かかかります。
 *    そのあいだにアプリを閉じたり、他のページへ移ったりすると、
 *    通信が切られて途中で終わってしまいます。
 *    なので、始める前に「いま何をしているか」を端末に控えておき、
 *    戻ってきたときに続きからやり直します。
 *
 *  ★控えは【端末の中だけ】に置きます（Store.setMeta）。
 *    写真は300KBほどあるので、共有のシートへ送ってはいけません。
 * ---------------------------------------------------------- */
const CASH_JOB = 'cashJob';

/**
 * 待つ間（3秒 → 6秒 → 12秒）。★本部が `js/sync.js` の `flush()` に入れたものと同じにそろえてあります
 *
 * ★本部の送り直しは `flush()`（送信箱）だけで、`ask()` には入っていません。
 *   ジャーナルと日報は `ask()` を使うので、ここが唯一の送り直しです。**二重にはなりません。**
 */
const ASK_静かな間 = [3000, 6000, 12000];

/**
 * 返事を待つ上限（ms）。`Sync.ask` の3つ目に渡します（本部が 2026-09-19 に足す口。ない版では 60秒のまま）
 *
 * ★本部の測り（2026-09-18 23:09〜23:14、17回）：通った返事でも合計 12〜23秒が 5回ありました。
 *   20秒にすると、通る返事を 3〜5回に1回捨てます。端末があきらめても Apps Script は走り続けるので、
 *   30秒にしてあります。24時間の測りが出たら、本部と一緒に見直します。
 * ★写真の読み取り（Vision 2〜4秒＋送る分）も 30秒で足ります。足りなくても、印で聞き直せます（journal送る）。
 */
const ASK_上限 = { 日報: 30000, 読む: 30000, 残す: 30000, 聞く: 15000, 日ごと: 90000 };

/** 「届いたか」を聞き直す間（ms）。合わせて30秒ほど。サーバーが「まだ動いている」と言うあいだ、これで待ちます */
const ASK_聞き直す間 = [2000, 4000, 6000, 8000, 10000];

/**
 * サーバーに頼み、**つながらなかったときだけ**、静かに送り直します（3回まで）
 *
 * ★2026-09-15、入口が閉店の時間帯に Google の「404のページ」を 5〜50秒待たせてから
 *   返すことが分かりました。★本部が 9月16日に原因を突き止めています
 *   （決裁.md「★訂正（本部 2026-09-15 23:05）」）。
 *
 *     1段目 script.google.com        … 302で転送
 *     2段目 script.googleusercontent.com … その12秒後に404
 *
 *   **スクリプトは落ちていません。**同じ時刻の実行はどれも1〜3秒で「完了」です。
 *   落ちているのは**結果を渡す2段目**で、Google の側です。
 *   デプロイを作り直しても、別スクリプトに分けても効きません（本部が実測ずみ）。
 *   ★だから、こちらで打てる手は**静かに送り直す**ことだけです。
 *
 * ★ここを通すのは、**やり直しても同じ答えになる頼みごと**だけです
 *   （見るだけ・同じ値を同じマスに書く・同じ日の写真を残す・写真を読む）。
 *   ★404のときスクリプトは1回目でもう終わっているので、送り直しても二重にはなりません。
 * ★電波がないとき、PINや権限で断られたときは送り直しません。同じ答えになるだけです。
 *
 * ★★**時間切れ（返事なし）は、404とは別ものです**（2026-09-16、入れた日の夕方に気づきました）。
 *
 *     404      … Google が結果を渡せなかった。**スクリプトはもう終わっています**
 *     時間切れ … 端末が60秒であきらめただけ。**スクリプトはまだ動いています**
 *
 *   こちらの fetch をやめても、Apps Script は止まりません。時間切れで送り直すと、
 *   **同じ仕事がもう1つ走ります。**写真の読み取りでは、それが
 *   **Cloud Vision の1枚**として数えられます（1か月1000枚の枠）。
 *   3回送り直せば、1枚の写真で4枚使うことになります。
 *   ★9月14日に、6分で打ち切られた実行が1つありました（本部の調べ）。
 *     60秒を超えることは、実際に起きています。
 *   ★だから**写真は時間切れでは送り直しません**（`時間切れは送らない`）。
 *     日報の読み書きは安く、同じ値を同じマスに書くだけなので、これまでどおり送り直します。
 */
async function askAgain(action, extra, 決め) {
  const 時間切れか = (r) => r.kind === '返事なし' || /返事をしません/.test(String(r.error || ''));
  const 送らない = !!(決め && 決め.時間切れは送らない);
  /* ★待つ上限（ms）と、重ねて送るか（hedge）。渡さなければ Sync.ask の決まり（60秒・重ねない）です。
       hedge は本部が 2026-09-19 に足した口：8秒たっても返事がなければ同じ体をもう1本送り、先に返った方を取ります。
       ★付けるのは日報の**見るだけ**です。書き込みには付けません（遅れた片割れが、直したあとの値を古い値で上書きしうるため）。
         写真にも付けません（Vision が2枚になります） */
  const 上限 = 決め && (決め.ms || 決め.hedge) ? { ms: 決め.ms, hedge: !!決め.hedge } : undefined;
  let 出 = await Sync.ask(action, extra, 上限);
  let 回 = 0;
  while (!出.ok && cashTodokazu(出.error) && 出.kind !== '電波なし'
    && !(送らない && 時間切れか(出)) && 回 < ASK_静かな間.length) {
    await new Promise((r) => setTimeout(r, ASK_静かな間[回]));
    回 += 1;
    出 = await Sync.ask(action, extra, 上限);
    出.送り直した = 回;
  }
  return 出;
}

/* ------------------------------------------------------------
 *  ★★写真の頼みごと（journal）は、印を付けて送り、返事が来なければ「届いたか」を聞き直します
 *
 *  上の askAgain は「404 なら送り直す・時間切れなら送り直さない（人が押し直す）」でした。
 *  写真は送り直すと Cloud Vision がもう1枚数え、ドライブの写真も作り直しになるからです。
 *  ★2026-09-18 の夜、Google の渡す口が止まって、押し直しと待ちで「かなり遅い」と ko-dai さんから。
 *
 *  ★端末が写真ごとに印（id）を付けます。サーバー（gas/現金売上.gs）は印ごとに返事を6時間置きます。
 *    返事が来なかったら、写真は送らずに { mode:'result', id } で「届いたか」だけ聞きます。
 *      返事がある（again）        → それを使います。Vision もドライブも動きません
 *      まだ動いている（running）  → 少し待ってもう一度聞きます
 *      知らない印（none）         → 届いていなかったので、**同じ印で**1回だけ送り直します
 *  ★サーバーが印を知らない版（貼り直し前）のときは、今までどおりです（聞き直しも送り直しもしません）。
 *    前にもらった返事の版（cashGasSeen）で見分けます。
 * ---------------------------------------------------------- */

/** 写真1枚ごとの印（英数字だけ。サーバーはこれで返事を置きます） */
function journalId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** サーバー（現金売上.gs）が印を知っている版か。前に返事をもらった版で見ます（cashGasOk が覚えます） */
function journal印が使える() {
  try { return Store.meta('cashGasSeen') === CASH_GAS_VERSION; } catch (e) { return false; }
}

async function journal送る(req, ms) {
  const 上限 = { ms };
  let 出 = await Sync.ask('journal', req, 上限);
  if (出.ok || !cashTodokazu(出.error) || 出.kind === '電波なし') return 出;
  if (!journal印が使える()) return 出;            // 古いサーバー：今までどおり（送り直しません）
  const of = req.mode === 'read' ? 'read' : 'save';
  let 送り直した = 0;
  for (let 回 = 0; 回 < ASK_聞き直す間.length; 回++) {
    await new Promise((r) => setTimeout(r, ASK_聞き直す間[回]));
    const r = await Sync.ask('journal', { mode: 'result', of, id: req.id }, { ms: ASK_上限.聞く });
    // ★again … 置いてあった返事（うまくいったものも、途中で落ちたものも）。これで決まりです
    if (r.again) { r.聞き直した = 回 + 1; r.送り直した = 送り直した; return r; }
    // ★印を知らないサーバー（貼り直し前）は、code も kind もない断りを返します。聞いても無駄なのでやめます
    if (!r.code && !r.kind) return 出;
    if (r.code === 'none' && !送り直した) {
      送り直した = 1;
      出 = await Sync.ask('journal', req, 上限);
      if (出.ok || !cashTodokazu(出.error) || 出.kind === '電波なし') {
        出.聞き直した = 回 + 1; 出.送り直した = 1; return 出;
      }
    }
    // 'running' と、聞き直しそのものが通らなかったとき … 次の間を待ちます
  }
  出.聞き直した = ASK_聞き直す間.length;
  出.送り直した = 送り直した;
  return 出;
}

/* ------------------------------------------------------------
 *  ★★写真の読み取りは、Cloudflare（Worker）から Vision に直に頼みます（2026-09-19・J1）
 *
 *  Google の入口（gasUrl）は、夜に 10〜30秒待たせたり 404 を返したりします（2026-09-18）。
 *  同期は 9/19 に Cloudflare へ移りましたが、写真の読み取りは入口を通ったままでした。
 *  決裁.md「ジャーナルを Google の入口から外す」で、本部と決めた形です。
 *
 *    端末 ──写真──▶ Worker ──▶ Cloud Vision（入口を通らない）
 *                     └─ keep なら写真を「頼み」の表に預け、裏で GAS にドライブへ残させる
 *
 *  ★頼みの形（本部の worker.js と決めた約束）
 *      journalRead … 本文は「1行目に小さな JSON ＋ 改行 ＋ 写真の base64」（text/plain）。
 *                    Worker は写真を JSON として読みません（1回10ミリ秒の決まり）。
 *                    返事 { ok, w, ocrHow, 枚, job, keepError, vision: <Vision の返事そのまま> }
 *                    聞き直しは 1行目だけ（result: true）。答えは GAS と同じ again／code:'running'／code:'none'
 *      journalJob  … ふつうの JSON。{ state, fileId, error, at, tries }。retry: true で「受け付け」に戻す
 *  ★GAS の道に落とすとき：Worker が use_gas と言った・この頼みを知らない・Worker に届かない。
 *    ★Vision をもう数えたあと（中身が空だった）は、GAS に Vision を飛ばしてもらいます（noVision）。
 *  ★行に組むのは端末です（journalVisionを読む・journal行に組む。js/config.js）。
 * ---------------------------------------------------------- */

/** 写真を Worker に預けてよい大きさ（base64 の字数）。D1 は1行2MBまでなので、少し手前で止めます */
const JOURNAL_預ける上限 = 1800000;

/** Worker に読み取りを頼めるか（syncUrl が Cloudflare の口で、GAS の口とちがうとき） */
function journalWorkerが使える() {
  return !!(typeof APP === 'object' && APP.syncUrl && APP.gasUrl && APP.syncUrl !== APP.gasUrl);
}

/**
 * Worker（APP.syncUrl）へ1回頼みます
 *
 * ★Sync.ask は GAS の口（gasUrl）へ送り、本文も JSON に組み直すので、ここだけは自前で送ります。
 *   失敗の見分け（この失敗のたぐい・この失敗はなにか・返事を読む）は js/sync.js のものをそのまま使います。
 */
async function worker頼む(本文, ms) {
  if (!Sync.enabled()) return { ok: false, error: '共有の設定がされていません' };
  if (!Sync.pin()) return { ok: false, error: 'PINが入っていません' };
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), ms);
  try {
    const res = await fetch(APP.syncUrl, {
      method: 'POST',
      signal: stop.signal,
      // text/plain にしないと CORS の事前確認が入ります（Sync と同じ）
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: 本文,
    });
    return await 返事を読む(res);
  } catch (e) {
    return { ok: false, error: この失敗はなにか(e, ms), kind: この失敗のたぐい(e), status: e && e.status };
  } finally {
    clearTimeout(timer);
  }
}

/** journalRead の本文（写真がなければ1行目だけ＝聞き直し） */
function journalRead本文(頭, image) {
  const 印 = JSON.stringify({ pin: Sync.pin(), code: Sync.code(), action: 'journalRead', ...頭 });
  return image === undefined ? 印 : `${印}\n${image}`;
}

/** 預けた写真の様子を聞きます（retry なら「受け付け」に戻してもらう） */
async function journalJobを聞く(job, retry) {
  if (!job || !journalWorkerが使える()) return { ok: false, state: '', 届かず: true };
  const r = await worker頼む(JSON.stringify({
    pin: Sync.pin(), code: Sync.code(), action: 'journalJob', id: job, ...(retry ? { retry: true } : {}),
  }), ASK_上限.聞く);
  // ★busy … Cloudflare が今は答えられない（切り替えの最中など）。「様子が分からない」として扱い、失敗とは見ません
  if (!r.ok && !r.state && (cashTodokazu(r.error) || r.code === 'busy')) return { ...r, 届かず: true };
  return r;
}

/** PIN・番号の断り。GAS に落としても同じ答えなので、そのまま返します */
const JOURNAL_断り = ['bad_pin', 'no_pin', 'locked', 'need_staff_code', 'need_admin'];

/**
 * 写真を読みます（Worker が使えれば Worker、だめなら今の GAS の道）
 *
 *   req  = { id, store, storeName, date, image }
 *   返り = { ok, text, 行, 語数, 枚, ocrHow, ocrMs, via: 'worker'|'worker+gas'|'gas',
 *           job（Worker に預けた写真の印）, fileId（GAS の道で残せたとき）, keepError, 聞き直した, 送り直した, v, w }
 */
async function journal読む(req) {
  const gasで = async (足す) => {
    const g = await journal送る({
      mode: 'read', id: req.id, keep: true,
      store: req.store, storeName: req.storeName, date: req.date, image: req.image, ...足す,
    }, ASK_上限.読む);
    g.via = 'gas';
    return g;
  };
  if (!journalWorkerが使える()) return gasで({});

  const 写真 = String(req.image || '');
  // ★大きすぎる写真は預けません（D1 の1行2MB）。読み取りだけ頼み、記録のときに今の道で残します
  const keep = 写真.length <= JOURNAL_預ける上限;
  const 頭 = { id: req.id, store: req.store, storeName: req.storeName, date: req.date, keep };
  let 聞き直した = 0;
  let 送り直した = 0;
  let r = await worker頼む(journalRead本文(頭, 写真), ASK_上限.読む);

  /* ★返事が届かなかったとき：写真は送り直さず、「届いたか」を聞きます（Vision を2回数えないため）。
       ★Worker にそもそも届いていない（つながらない・JSON でない返事）うえに、聞き直しも届かないなら、
         Cloudflare が止まっています。そのときだけ GAS の道に落とします。
         時間切れ（返事なし）は、Worker が Vision を呼んでいる最中かもしれないので落としません。 */
  if (!r.ok && cashTodokazu(r.error) && r.kind !== '電波なし') {
    const 入口で落ちた = r.kind !== '返事なし';
    let 決まった = false;
    for (let 回 = 0; 回 < ASK_聞き直す間.length && !決まった; 回++) {
      await new Promise((ok) => setTimeout(ok, ASK_聞き直す間[回]));
      const q = await worker頼む(journalRead本文({ ...頭, result: true }), ASK_上限.聞く);
      if (q.again) { r = q; 聞き直した = 回 + 1; 決まった = true; break; }
      if (q.code === 'none' && !送り直した) {
        送り直した = 1;
        r = await worker頼む(journalRead本文(頭, 写真), ASK_上限.読む);
        if (r.ok || !cashTodokazu(r.error) || r.kind === '電波なし') { 聞き直した = 回 + 1; 決まった = true; }
        continue;
      }
      if (q.code === 'running' || q.code === 'none') continue;
      if (回 === 0 && 入口で落ちた && !q.ok && cashTodokazu(q.error) && q.kind !== '電波なし') {
        const g = await gasで({});
        g.聞き直した = 1;
        return g;
      }
    }
    if (!決まった) { r.聞き直した = ASK_聞き直す間.length; r.送り直した = 送り直した; return r; }
  }

  if (r.ok && r.vision) {
    const 読 = journalVisionを読む(r.vision);
    // ★Worker は、預けなかったときは job を空にして keepError に理由を入れます（約束）。job がない古い形のときだけ id を使います
    const job = keep && !r.keepError ? (r.job === undefined ? req.id : String(r.job || '')) : '';
    const 共通 = {
      w: r.w, 枚: r.枚 || 0, job,
      keepError: keep ? (r.keepError || '') : '写真が大きいので、記録するときに残します',
      聞き直した, 送り直した,
    };
    if (読.空) {
      // ★Vision はもう数えられています。GAS にはドライブの読み取りだけを頼みます（noVision）。
      //   写真を Worker に預けてあれば、GAS には残させません（2か所で残すと、あとの方が勝つため）
      const g = await gasで({ noVision: true, keep: !job });
      if (!g.ok) return { ...g, ...共通 };
      return { ...g, ...共通, via: 'worker+gas', fileId: job ? '' : (g.fileId || ''), keepError: job ? '' : (g.keepError || 共通.keepError) };
    }
    return { ok: true, text: 読.text, 行: 読.行, 語数: 読.語数, ocrHow: r.ocrHow || 'vision', ocrMs: r.ocrMs || 0, via: 'worker', ...共通 };
  }
  if (!r.ok && JOURNAL_断り.includes(r.code)) return r;
  if (!r.ok && cashTodokazu(r.error)) return { ...r, 聞き直した, 送り直した };
  // ★use_gas・この頼みを知らない Worker・その他の断り → 今の GAS の道（Vision はまだ呼ばれていません）
  const g = await gasで({});
  if (聞き直した) g.聞き直した = 聞き直した;
  return g;
}

/**
 * 預けた写真が済んだら、記録の写真の欄を埋めます（記録の持ち主はアプリです。Worker は記録に触りません）
 *
 * ★記録の photoJob が同じ印のときだけ埋めます。別の写真に撮り直していたら触りません。
 * ★まだ記録していない日は何もしません（記録するときに入ります）。
 */
function journal記録の写真を埋める(店, 日, job, fileId) {
  const cur = (Store.getDay(店, 日).items || {})[CASH_ITEM];
  if (!cur || !cur.value || typeof cur.value !== 'object') return false;
  if (cur.value.photoJob !== job) return false;
  Store.setItem(店, 日, CASH_ITEM, { value: { ...cur.value, photo: fileId, photoJob: '' } });
  return true;
}

/**
 * 「記録する」の前に、預けた写真の様子を見て、写真の欄を決めます
 *
 *   済み                 → photo に fileId を入れる（送るものはない）
 *   受け付け・つかんだ・聞けない → photoJob のまま記録する（見るときに埋めます）
 *   失敗・捨てた・ない      → 手元に写真があれば今の道（GAS）で送る。なければ photoJob のまま（「もう一度残す」を出します）
 */
async function journal記録の写真を決める() {
  if (!cashEdit.photoJob) return;
  const st = await journalJobを聞く(cashEdit.photoJob);
  if (st.state === '済み' && st.fileId) {
    cashEdit.photo = st.fileId;
    cashEdit.photoJob = '';
    cashEdit.pending = '';
    return;
  }
  if (st.届かず || st.state === '受け付け' || st.state === 'つかんだ') {
    cashEdit.photo = '';
    cashEdit.pending = '';
    return;
  }
  if (cashEdit.pending) cashEdit.photoJob = '';
}

/* ------------------------------------------------------------
 *  かかった時間を、この端末に残します（直近12回）
 *
 *  ★「遅い」と言われたとき、そのときの画面の文はもう消えています（2026-09-18）。
 *    端末に残しておけば、あとから「読み取った文字を見る」で読めます。共有のシートには送りません。
 * ---------------------------------------------------------- */
const JOURNAL_秒 = 'journal秒';

function journal秒を残す(何, 中身) {
  try {
    const 前 = JSON.parse(Store.meta(JOURNAL_秒) || '[]');
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    前.push({ at: `${p(d.getMonth() + 1)}/${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`, 何, ...中身 });
    Store.setMeta(JOURNAL_秒, JSON.stringify(前.slice(-12)));
  } catch (e) { /* 残せなくても、打つのに困りません */ }
}

function journal秒の文() {
  try {
    const 並び = JSON.parse(Store.meta(JOURNAL_秒) || '[]');
    if (!並び.length) return '';
    const 秒 = (ms) => (typeof ms === 'number' ? `${(ms / 1000).toFixed(1)}秒` : '?');
    return 並び.slice().reverse().map((x) => `${x.at}　${x.何}　${秒(x.ms)}（サーバーの中 ${秒(x.中)}`
      + `${x.送り直した ? `・${x.送り直した}回 送り直し` : ''}${x.聞き直した ? `・${x.聞き直した}回 聞き直し` : ''}）`).join('\n');
  } catch (e) { return ''; }
}

/**
 * 「見る 5.2秒／写真 3.1秒／書く 6.8秒（サーバーの中 1.9／2.4）」
 *
 * ★何秒かかったかを、毎回出します。「遅い」と言われたとき、
 *   入口の順番待ち（端末の秒 − サーバーの中の秒）と、仕事の秒を分けて見るためです。
 *   サーバーの中の秒は 日報に書く.gs が返す ms.全部 です。
 */
function nippou秒(部) {
  const 秒 = (ms) => `${(ms / 1000).toFixed(1)}秒`;
  const 中 = (r) => (r && r.ms && typeof r.ms.全部 === 'number') ? 秒(r.ms.全部) : '?';
  const 外 = [];
  const 内 = [];
  let 送り直し = 0;
  // ★「見る」は 2026-09-19 になくなりました（往復1回）。古い控えのために残してあります
  if (部.見) {
    外.push(`見る ${秒(部.見.ms)}`); 内.push(中(部.見.res));
    送り直し += ((部.見.res || {}).送り直した || 0);
  }
  if (部.写真ms) 外.push(`写真 ${秒(部.写真ms)}`);
  if (部.書) {
    外.push(`書く ${秒(部.書.ms)}`); 内.push(中(部.書.res));
    送り直し += ((部.書.res || {}).送り直した || 0);
  }
  if (!外.length) return '';
  const 聞き返し = 部.書 && 部.書.res && 部.書.res.聞き返した ? '・日報の数を確かめてから' : '';
  if (!内.length) return `　${外.join('／')}`;       // ★預けたとき（J2）は、サーバーの中の秒はまだ分かりません
  return `　${外.join('／')}（サーバーの中 ${内.join('／')}`
    + `${送り直し ? `・${送り直し}回 静かに送り直しました` : ''}${聞き返し}）`;
}

/**
 * サーバーまで届かなかったか（届いていれば、やり直しても同じ答えです）
 *
 * ★届いていない（電波・混雑）… 控えを残して、次に開いたときにやり直します
 * ★届いた（行が見つからない、など）… やり直しても同じなので、控えを消します。
 *   残すと、**開くたびに同じ知らせが出つづけます。**
 */
function cashTodokazu(error) {
  const e = String(error || '');
  return /つながりません|電波|返事をしません|通信/.test(e);
}

function cashJobSave(job) {
  try { Store.setMeta(CASH_JOB, JSON.stringify(job)); } catch (e) { /* 入らなくても先へ進みます */ }
}
function cashJobLoad() {
  try { return JSON.parse(Store.meta(CASH_JOB) || 'null'); } catch (e) { return null; }
}
function cashJobClear() {
  try { Store.setMeta(CASH_JOB, null); } catch (e) { /* 同上 */ }
}

/* ------------------------------------------------------------
 *  読み書きのあいだ、画面を消させません
 *
 *  ★スマホは画面が消えるとページを止めます。止まると読み書きも止まります。
 *    そのあいだだけ、画面を起こしたままにします（iOS 16.4 から使えます）。
 *  ★使えない端末では、何もしません。**それでも困りません。**
 *    途中で止まっても、開き直したときに続きからやり直します。
 *  ★画面をいったん隠すと、この錠は外れます。戻ってきたら掛け直します。
 * ---------------------------------------------------------- */
let cashWake = null;
let cashWakeWant = 0;          // いくつの作業が動いているか

async function cashWakeTake() {
  try {
    if (!navigator.wakeLock || cashWake) return;
    cashWake = await navigator.wakeLock.request('screen');
    cashWake.addEventListener('release', () => { cashWake = null; });
  } catch (e) { /* 使えない端末では、そのまま進みます */ }
}

async function cashWakeOn() {
  cashWakeWant += 1;
  await cashWakeTake();
}

/** 画面に戻ってきたときに掛け直します（数は増やしません） */
function cashWakeAgain() {
  if (cashWakeWant > 0 && !cashWake) cashWakeTake();
}

function cashWakeOff() {
  cashWakeWant = Math.max(0, cashWakeWant - 1);
  if (cashWakeWant > 0) return;
  try { if (cashWake) cashWake.release(); } catch (e) { /* 気にしません */ }
  cashWake = null;
}

/** 続きからやり直す。起動したときと、画面に戻ってきたときに呼びます */
let cashResuming = false;
async function cashResume() {
  if (cashResuming || cashEdit.busy) return;
  日報の様子を見る();        // ★預けた日報の書き込み（J2）。控えがなくても見ます
  const job = cashJobLoad();
  if (!job || !job.kind) return;
  // ★続きをするのは控えの店舗・日です。知らせもその画面の分として出します（よその画面の欄に出さない。2026-09-26）
  const 先 = job.store && job.date ? `${job.store}/${job.date}` : nippouいまの先();
  const 先の知らせ = (t, k) => setNippouMsg(t, k, 先);
  const 先の手 = (字, f) => { if (先 === nippouいまの先()) 日報の手(字, f); };
  // ★古い控えの掃除が先です。合言葉の確認を先にすると、
  //   合言葉が入っていない端末で、古い控えが残り続けます
  if (job.at && Date.now() - Date.parse(job.at) > 3 * 24 * 60 * 60 * 1000) { cashJobClear(); return; }
  // 合言葉が入っていないと送れません。入れたあとにまた呼ばれます
  if (!Sync.enabled() || !Sync.pin()) return;

  cashResuming = true;
  try {
    // その日の画面に合わせます（別の日を見ていることがあります）
    const [y, m, d] = String(job.date || '').split('-').map(Number);
    if (y && m && d) { state.storeId = job.store || state.storeId; state.y = y; state.m = m; state.d = d; }
    state.view = 'cash';
    cashTab = 'day';
    render();

    /* ★★控えのあとで数を直していたら、続きをやめます（2026-11-02）。
         控えの数は「押したときの数」です。そのまま続けると、あとで直した数を**古い数で日報に書き戻します。** */
    if ((job.kind === 'send' || job.kind === 'part') && cash控えは古いか(job)) {
      cashJobClear();
      先の知らせ('前の書き込みは途中で切れていましたが、そのあと数を直しているので、続きはやめました。'
        + 'もう一度「日報に書く」を押してください', 'warn');
      return;
    }

    if (job.kind === 'read' && job.image) {
      cashEdit.pending = job.image;
      el.cashShotImg.src = job.image;
      el.cashShotImg.classList.remove('is-hidden');
      el.cashShotEmpty.classList.add('is-hidden');
      el.cashShot.classList.remove('is-empty');
      setCashMsg('前の読み取りが途中でした。続きからやり直します…');
      // ★印（job.id）も渡します。前の読み取りがサーバーで終わっていれば、その返事をもらえます
      await cashReadPhoto(job.image, job.date, null, job.id);
    } else if (job.kind === 'send') {
      if (job.sales !== undefined && job.sales !== null) el.cashSales.value = cashText(job.sales);
      if (job.by) fillStaffOptions(el.cashStaff, job.by);
      // ★手で入れた数（m・手）は戻しません。打ったときに書きかけへ残っていて、控えの方が古いことがあるためです（上の見張り）
      cashEdit.j = job.j || cashEdit.j;
      cashEdit.sure = job.sure || cashEdit.sure;
      cashEdit.jok = true;
      render();
      先の知らせ('前の書き込みが途中でした。続きからやり直します…');
      await nippouSendNow(job.values, job.date, job.test, job.folder, job.extra, job.calc, job.消す || []);
    } else if (job.kind === 'part') {
      /* ★仕入・人件費・デリバリーの書き込みが途中で切れたとき。
           見に行って確かめるところは済んでいるので、書くところからやり直します。 */
      // ★job.part は1つのこともあれば、まとめて書いたときの並びのこともあります
      const 名 = (Array.isArray(job.part)
        ? job.part.map((x) => (NIPPOU_PARTS[x] || {}).name).filter(Boolean).join('・')
        : (NIPPOU_PARTS[job.part] || {}).name) || '日報';
      先の知らせ(`前の書き込みが途中でした。続きからやり直します…（${名}）`);
      await cashWakeOn();
      try {
        /* ★やり直しでも「確かめて書く」です。人が確かめたのは**アプリの数**で、
             そのあと日報が手で直されていれば、ここで聞き直します（黙って上書きしません） */
        const res = await 日報を頼む({
          file: job.test, folder: job.folder, day: job.date,
          values: nippouZeroDrop(job.values), extra: job.extra || [], calc: job.calc || {}, 消す: job.消す || [],
        }, 名, Array.isArray(job.part) ? job.part.slice().sort().join('・') : String(job.part || '日報'));
        if (res.預けた) {
          cashJobClear();
          先の手(null);
          先の知らせ(`${名}は、このあと日報に書きます…`, 'ok');
          日報の返事を待ち始める();
          return;
        }
        if (!res.ok) {
          if (res.やめた || res.版ちがい) { cashJobClear(); if (res.やめた) 先の知らせ(''); return; }
          if (!cashTodokazu(res.error)) cashJobClear();
          先の知らせ((res.error || '書けませんでした')
            + (cashTodokazu(res.error) ? '　アプリを開き直すと、続きからやり直します' : ''), 'warn');
          return;
        }
        cashJobClear();
        日報に書いた値を残す(job.store, job.date, job.values, job.extra, job.calc, res.消した);
        先の知らせ(`${名}を日報に書きました（${res.sheet}日・${(res.rows || []).length}か所）` + 消した文(res),
          (res.消さない || []).length ? 'warn' : 'ok');
      } finally { cashWakeOff(); }
    }
  } finally {
    cashResuming = false;
  }
}

/* ------------------------------------------------------------
 *  手で入れた分の「書きかけ」を、その場で残します
 *
 *  ★出前館・仕入・人件費は、写真より先に入れることがあります。
 *    入れたあと他のページを見に行っても消えないように、
 *    打つたびに残します（記録するを押していなくても残ります）。
 *  ★打つたびに同期へ流すと重いので、少し待ってからまとめて書きます。
 * ---------------------------------------------------------- */

/* ------------------------------------------------------------
 *  計算テンキー（スマホ用）
 *
 *  ★なぜ自前で作るか。
 *    ① iPhone の数字キーボードには「＝」も「＋」もありません。
 *    ② はじめは数字キーボードの上に記号バーを出しましたが、
 *       **iOS自身のバー（∧ ∨ ✓）が上に重なって隠れました。**
 *       あれはOSが出すもので、ウェブ側からは消せません。
 *    ③ 端末ごとにキーボードの設定がちがうと、出るものも変わります。
 *
 *    そこで **システムのキーボードを出さず**（inputmode="none"）、
 *    数字も記号も入ったテンキーを自分で出します。
 *    重なるものがなく、どの端末でも同じものが出ます。
 *
 *  ★指で使う端末だけです。パソコンは本物のキーボードで打てるので、
 *    そのままにします。
 *  ★もしテンキーで困ったときのために「キーボード」で元に戻せます。
 * ---------------------------------------------------------- */

/**
 * いま打っている欄か
 *
 * ★`document.activeElement` だけでは足りません。**自前のテンキーを使っているとき、
 *   欄から focus が外れていることがあります**（テンキーの押し下げで外れる端末があります）。
 *   そのとき calcPadFor は**その欄を指したまま**なので、打ち込みは続いています。
 *   activeElement だけを見ていたので「打っていない」と判断して欄ごと作り直し、
 *     ・打っている途中の数が消えて、確定したように見える
 *     ・作り直しで欄が入れかわり、**全然ちがう仕入先へ飛ぶ**
 *   という形になっていました（ko-dai さん・2026-09-11）。
 */
function cashTyping(i) {
  if (!i) return false;
  return document.activeElement === i || calcPadFor === i;
}

/** その欄が、まだ画面にあるか（作り直しで外れていないか） */
function calcPadAlive(i) {
  return !!(i && (i.isConnected === undefined ? document.contains(i) : i.isConnected));
}

/** 指で使う端末か（パソコンでは出しません） */
function calcTouch() {
  try {
    return window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
  } catch (e) { return false; }
}

let calcPad = null;
let calcPadFor = null;      // いま打っている入力欄（★変えるときは calcPad打つ先にする を通します）
let calcPadHold = 0;        // テンキーの中を触った時刻（閉じないようにするため）

/* ------------------------------------------------------------
 *  打つ先は、指で触った欄だけにします（ko-dai さん・2026-11-19）
 *
 *  「（ある仕入先）の仕入れ明細を入力しようと数字を入力しても、別業者の枠に飛んで入力ができません」（★仕入先の名前は書きません）
 *  「全ての枠でこのようなことが起こらないようにしてください」
 *
 *  ★打つ先（calcPadFor）は、欄に focus が来たときに移していました。iPhone では、**指で触っていない欄にも
 *    focus が来る**ことがあります。考えられる道は3つです（ここでは iPhone の本物を試せないので、どれが起きたかは確かめていません）：
 *      ① 欄を押してテンキーが出ると、画面が動きます。iPhone が指を離したあとに作る「押した」が、
 *         **動いたあと指の下に来た別の欄**に届くことがある
 *      ② キーボードの上に iPhone が出す「∧ ∨ 完了」の帯の矢印は、**となりの欄へ focus を移します**
 *      ③ 欄を押したつもりでテンキーの上の窓などに当たると、**前の欄が打つ先のまま**残る
 *  ★いまは「テンキーで打つ欄を、指で軽く触れて離した」ことを覚えます（なぞって画面を送ったのは入れません）。
 *      ・focus が来ても、触った欄でなければ移しません（触った欄、なければ打っている欄に戻します）
 *      ・キーを押したとき、打つ先を決めたあとに触った別の欄があれば、そちらへ移してから入れます
 *    アプリが自分で移すとき（確定で次の欄へ・取り返し）は、先に打つ先を決めてから focus するので、そのまま通ります。
 *  ★いま打っている欄には、はっきり枠を付けます（数がどこに入るか、ひと目で分かるように）。
 * ---------------------------------------------------------- */
const CALC_触れた間 = 1500;        // 触ってから、この間に来た focus は「その指の focus」と見ます
const CALC_なぞりの幅 = 10;        // これより動いたら、触ったのではなく、なぞった（画面を送った）と見ます
let calcPad触れはじめ = null;      // { 欄, x, y }
let calcPad触れた欄 = null;        // { 欄, 時 }（テンキーで打つ欄を、最後に指で触って離した）
let calcPad決めた時 = 0;           // 打つ先を決めた時刻

/** テンキーで打つ欄か（出前館などの欄・仕入と人件費・手で直す欄） */
function calcPad打つ欄か(t) {
  return !!(t && t.dataset && (t.dataset.k || t.dataset.grid || t.dataset.te));
}

/** いま打っている欄に、はっきり枠を付けます（外すときは 付ける=false） */
function calcPad目印(欄, 付ける) {
  if (!欄 || !欄.style) return;
  欄.style.outline = 付ける ? `3px solid ${CALC_答えの色.途中への枠}` : '';
  欄.style.outlineOffset = 付ける ? '1px' : '';
}

/** 打つ先を決めます（★ここ1か所で。決めた時刻と、目印の枠もここで付け替えます） */
function calcPad打つ先にする(欄) {
  const 前 = calcPadFor;
  calcPadFor = 欄 || null;
  calcPad決めた時 = Date.now();
  if (前 && 前 !== 欄) calcPad目印(前, false);
  if (欄) calcPad目印(欄, true);
}

/**
 * focus が来た欄を、打つ先にしてよいか
 *   返り … null（その欄を打つ先にしてよい）／欄（その欄ではなく、こちらを打つ先にする）
 */
function calcPad戻す先(欄) {
  if (calcPadFor === 欄) return null;                       // ★アプリが自分で移した（確定・取り返し）
  const 触 = calcPad触れた欄;
  const 最近 = !!(触 && Date.now() - 触.時 < CALC_触れた間 && calcPadAlive(触.欄));
  if (最近) return 触.欄 === 欄 ? null : 触.欄;            // ★触った欄なら移す。ちがう欄なら、触った欄へ（①）
  // ★触っていない欄に focus が来た（②など）。テンキーで別の欄を打っている最中なら、その欄のままにします
  if (calcPadFor && calcPadAlive(calcPadFor) && calcPad && calcPad.style.display !== 'none') return calcPadFor;
  return null;
}

/** その欄を打つ先にして、テンキーを出します */
function calcPad欄を選ぶ(欄) {
  calcPad打つ先にする(欄);
  const 式 = 欄.dataset ? 欄.dataset.raw : undefined;
  if (式 !== undefined && 式 !== 欄.value) 欄.value = 式;   // ★離れている間は「答え」を出しているので、式に戻します
  if (document.activeElement !== 欄) {
    try { 欄.focus({ preventScroll: true }); } catch (e) { /* 断られても打てます（打つ場所は一番うしろ） */ }
  }
  calcPadShow(欄);
}

/** キーを押したとき：打つ先を決めたあとに、指で触った別の欄があれば、そちらへ移します（③） */
function calcPad触った欄へ移す() {
  const 触 = calcPad触れた欄;
  // ★決めたのと同じ時刻に触ったものは「決める前」と見ます（触った欄に focus が来て決めた、がふつうの順なので）
  if (!触 || 触.欄 === calcPadFor || 触.時 <= calcPad決めた時 || !calcPadAlive(触.欄) || 触.欄.readOnly) return;
  calcPad欄を選ぶ(触.欄);
}

// ★指で軽く触れて離した欄を覚えます（見るだけで、何も止めません）。iPhone は focus より先に pointerup が来ます
// ★touch ではなく pointer で見ます。指・ペン・iPad につないだマウスのどれでも届きます
//   （touch だけで見ると、マウスで押したときに「触っていない」となり、他の欄へ移れません）。
//   画面を送ったときは pointercancel になり、pointerup が来ないので、覚えません
document.addEventListener('pointerdown', (e) => {
  calcPad触れはじめ = calcPad打つ欄か(e.target) ? { 欄: e.target, x: e.clientX, y: e.clientY } : null;
}, { passive: true, capture: true });
document.addEventListener('pointerup', (e) => {
  const p = calcPad触れはじめ;
  calcPad触れはじめ = null;
  if (!p) return;
  if (Math.abs(e.clientX - p.x) > CALC_なぞりの幅 || Math.abs(e.clientY - p.y) > CALC_なぞりの幅) return;
  calcPad触れた欄 = { 欄: p.欄, 時: Date.now() };
}, { passive: true, capture: true });

/**
 * テンキーの色（会社のロゴから測った色）
 *
 * ★★ko-dai さんの依頼で、会社のロゴでそろえました（2026-09-16）。
 *   img/t3dining-mark.png の画素を数えて測った色です。
 * ★★「赤・緑・白」の3案から **案1「白が主役」** に決まりました（ko-dai さん・2026-09-18）。
 *   白い地に墨の字。赤は「消す」側（⌫・全部消す）、緑は「進む」側（確定）です。信号と同じ向きです。
 *     墨   #231916 … ロゴの黒。数字・記号の字と、透かしの黒い線
 *     朱   #cf131c … ロゴの赤。上のふちの線と、透かしの赤
 *     地   #fbf8f4 … テンキーの地（少しだけ温かい白）
 *     消す #b3121b … ⌫・全部消す の字。朱を少し沈めて、白の上でも読める濃さにしました
 *     緑   #1d8049 … 確定の地。見本（#1f8a4f）だと白い字との差が 4.4 で、読みやすさの目安 4.5 に
 *                    届かなかったので、見た目が変わらない程度に濃くしました（差 5.0）
 * ★キーの字の読みやすさを先に決めてあります。ロゴは打つ邪魔をしない濃さです。
 */
const CALC_色 = { 墨: '#231916', 朱: '#cf131c', 地: '#fbf8f4', 消す: '#b3121b', 緑: '#1d8049' };

/**
 * 式の窓の、答えと知らせの色（calcPadMake と calcPadEcho の両方で使います）
 * ★白い窓の上で読める濃さです。暗い地のころの明るい色（淡い緑・淡い赤・明るい橙）は、白の上では読めません
 *     出た   … 「＝ ◯◯,◯◯◯」
 *     途中   … 「…」（「+」で終わっているなど、打っている途中）
 *     だめ   … 「計算できません」「数になりません」
 *     途中へ … 「★式の途中に入ります」の字と、窓のまわりの枠
 */
const CALC_答えの色 = { 出た: '#1f7a4c', 途中: '#8f8379', だめ: '#b3121b', 途中へ: '#b35900', 途中への枠: '#e8912d' };

/* ------------------------------------------------------------
 *  テンキーを押した指が、裏にあるものまで押さないように（ko-dai さんの指示・2026-11-01）
 *
 *  「全部消す、閉じる、確定を押すと、その裏に隠れている日付タブまで押されて日付のページが変わってしまう」
 *
 *  ★キーは押した瞬間に動きます（2026-10-29）。「閉じる」などはそこでテンキーを隠すので、
 *    指を離したときに作られる click が、**そのとき指の下にあるもの**に届いていました。
 *    テンキーの下の段のすぐ裏は日付タブで、場所によっては「日報に書く」などのボタンもあります。
 *  ★1枚目の守りは calcPadMake の touchstart（click を作らせない）です。
 *    こちらは2枚目で、それでも届いた click を、押した場所の近くなら捨てます。
 *    iPhone の動きは確認用のブラウザでは試せないので、別の作りのものを2枚重ねます。
 *  ★捨てるのは、押している間と離してから 0.6 秒だけ、押した場所から 40px 以内だけです。
 *    時間だけで見ると、すぐあとに別の場所を押したのまで捨ててしまいます。
 * ---------------------------------------------------------- */
const CALC_裏のclickの間 = 600;
const CALC_裏のclickの幅 = 40;
let calcPad押した = null;           // { x, y, 下, 時, 離した時 }

function calcPad押した場所を覚える(e) {
  calcPad押した = { x: e.clientX, y: e.clientY, 下: true, 時: Date.now(), 離した時: 0 };
}

/** 指が離れた時刻を覚えます（テンキーが消えたあとでも届くよう、一番外で聞きます） */
function calcPad指が離れた() {
  if (calcPad押した && calcPad押した.下) {
    calcPad押した.下 = false;
    calcPad押した.離した時 = Date.now();
  }
}

/** その出来事は、テンキーを押した指が裏へ届いたものか */
function calcPad裏のclickか(e) {
  const p = calcPad押した;
  if (!p) return false;
  const 今 = Date.now();
  // ★離れた合図が来ないまま長く残らないよう、押している間も 10 秒で忘れます
  if (p.下 ? 今 - p.時 > 10000 : 今 - p.離した時 > CALC_裏のclickの間) { calcPad押した = null; return false; }
  // テンキーが出ていて、その中に届いたものは、キーが自分で始末します
  if (calcPad && calcPad.style.display !== 'none' && calcPad.contains(e.target)) return false;
  return Math.abs(e.clientX - p.x) <= CALC_裏のclickの幅 && Math.abs(e.clientY - p.y) <= CALC_裏のclickの幅;
}

['pointerup', 'pointercancel', 'touchend', 'touchcancel'].forEach((名) =>
  window.addEventListener(名, calcPad指が離れた, { capture: true, passive: true }));
// ★click だけでなく mousedown も止めます（裏に入力欄があると、そこに focus が移ってテンキーが開き直すため）
['mousedown', 'mouseup', 'click'].forEach((名) => window.addEventListener(名, (e) => {
  if (!calcPad裏のclickか(e)) return;
  e.stopImmediatePropagation();
  e.preventDefault();
}, true));

/** 作った透かし（data URL）。1回だけ作って使い回します */
let calcPad透かし = null;

/**
 * 会社のロゴを、テンキーの地に敷く形に作りかえます
 *
 * ★ロゴの画像は**背景が白で塗られていて、透明ではありません**（512×512の全部が不透明）。
 *   そのまま敷くと白い四角が出るので、「白い紙に刷ったインク」とみなして抜きます。
 *     白 … 透明
 *     黒 … 墨のまま（白い地なので、明るくしません）
 *     赤 … 赤のまま
 *   インクの濃さは緑の値から戻します（黒 #231916 も赤 #cf131c も、緑が小さいため）。
 *   線のふちのぼかしも、そのまま残ります。
 * ★作れなくても（画像が読めない・古い端末）、打つのには困りません。透かしが出ないだけです。
 */
function calcPad透かしを作る(できたら) {
  if (calcPad透かし) { できたら(calcPad透かし); return; }
  const img = new Image();
  img.onload = () => {
    try {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height);
      const px = d.data;
      for (let k = 0; k < px.length; k += 4) {
        const r = px[k], gr = px[k + 1];
        const 赤 = r - gr > 60;                       // 赤いインクか（ふちのぼかしも含めて）
        const 濃さ = Math.max(0, Math.min(1, (255 - gr) / (赤 ? 236 : 230)));
        if (赤) { px[k] = 207; px[k + 1] = 19; px[k + 2] = 28; }      // 朱 #cf131c
        else { px[k] = 35; px[k + 1] = 25; px[k + 2] = 22; }          // 墨 #231916
        px[k + 3] = Math.round(px[k + 3] * 濃さ);
      }
      g.putImageData(d, 0, 0);
      calcPad透かし = c.toDataURL('image/png');
      できたら(calcPad透かし);
    } catch (e) { /* 出せなくても、打つのに困りません */ }
  };
  img.src = ASSET_BASE + 'img/t3dining-mark.png';
}

/** テンキーを作ります（1つだけ作って、使い回します） */
function calcPadMake() {
  // ★DOMに付いているかまで見ます。変数だけを見ていると、
  //   何かの拍子に外れたとき、二度と出てこなくなります
  if (calcPad && document.body && document.body.contains(calcPad)) return calcPad;
  calcPad = null;
  const { 墨, 朱, 地, 消す, 緑 } = CALC_色;

  const pad = document.createElement('div');
  pad.id = 'calcPad';
  pad.style.cssText = [
    'position:fixed', 'left:0', 'right:0', 'bottom:0', 'z-index:99999',
    'display:none', 'grid-template-columns:repeat(4,1fr)', 'gap:6px',
    'padding:8px 8px calc(8px + env(safe-area-inset-bottom))',
    /* ★案1「白が主役」（ko-dai さん・2026-09-18）。白い地に、上のふちだけロゴの赤です。
         白いページの上に出るので、影で「下から出てきた板」だと分かるようにします */
    `background:${地}`,
    `border-top:3px solid ${朱}`,
    'box-shadow:0 -4px 16px rgba(35,25,22,.18)', 'overflow:hidden',
    'font-variant-numeric:tabular-nums',
    // ★キーのあいだの空きを触っても、ページが動いたり拡大したりしないように（2026-10-29）
    'touch-action:none', '-webkit-tap-highlight-color:transparent',
  ].join(';');

  /* ★会社のロゴを、キーの奥にうっすら敷きます（上の calcPad透かしを作る）。
       触っても何も起きません（pointer-events:none）。キーの押し分けには関わりません。 */
  const 透かし = document.createElement('div');
  透かし.setAttribute('aria-hidden', 'true');
  透かし.style.cssText = [
    'position:absolute', 'left:0', 'right:0', 'top:0', 'bottom:0', 'z-index:0',
    'pointer-events:none', 'background-repeat:no-repeat',
    // ★白い地に墨の線は濃く見えるので、暗い地のとき（.20）より薄くします
    'background-position:center 66%', 'background-size:auto 80%', 'opacity:.09',
  ].join(';');
  pad.appendChild(透かし);
  calcPad透かしを作る((url) => { 透かし.style.backgroundImage = `url("${url}")`; });

  /* ★いま打っている式を見せる窓（テンキーの一番上）
       入力欄は細いので「=1000+2000+3000+…」と長くなると**後ろが見えません。**
       ウーバーや仕入は何件も足すので、入れたつもりの分が入っているか
       分からない、と ko-dai さんから（2026-09-11）。
       ここに**式そのもの**と**その答え**を出します。 */
  const 窓 = document.createElement('div');
  窓.style.cssText = [
    // ★透かしより手前に出すため、position と z-index を付けます
    'grid-column:1/-1', 'position:relative', 'z-index:1',
    'background:#ffffff', 'border:1px solid #e6ddd3',
    'border-radius:10px', 'padding:6px 10px', 'margin-bottom:2px',
  ].join(';');
  const 頭 = document.createElement('div');
  頭.style.cssText = [
    'display:flex', 'justify-content:space-between', 'align-items:baseline',
    'gap:8px', 'font-size:12px', 'color:#76675b', 'line-height:1.4',
  ].join(';');
  const 欄名 = document.createElement('span');
  欄名.style.cssText = 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
  const 答え = document.createElement('span');
  答え.style.cssText = `flex:0 0 auto;font-weight:700;font-size:13px;color:${CALC_答えの色.出た}`;
  頭.append(欄名, 答え);
  /* ★★窓の中で**式を直せます**（ko-dai さん・2026-09-13）。

       それまでは見るだけの窓でした。入力欄は細くて後ろが見えないので、
       **途中をまちがえたときに、カーソルをそこへ持っていけません**でした。
       窓は式が全部見えるので、**ここで触れるのが一番早い**です。

     ★`inputmode="none"` を付けます。触ってもシステムのキーボードは出ません。
       出てしまうと、自前のテンキーと二重になって画面が埋まります。
     ★入力欄そのものは今までどおりです。窓で打った分は、すぐ欄へ写します。 */
  const 式 = document.createElement('textarea');
  式.rows = 1;
  式.inputMode = 'none';
  式.spellcheck = false;
  式.autocapitalize = 'off';
  式.autocomplete = 'off';
  式.style.cssText = [
    'font-size:17px', 'font-weight:700', `color:${墨}`, 'line-height:1.35',
    'font-family:ui-monospace,SFMono-Regular,Menlo,monospace',
    'word-break:break-all', 'max-height:4.1em', 'overflow-y:auto',
    'min-height:1.35em', '-webkit-overflow-scrolling:touch',
    'width:100%', 'box-sizing:border-box', 'display:block',
    'background:transparent', 'border:0', 'outline:none', 'padding:0',
    'resize:none', `caret-color:${朱}`,
    // ★窓の中だけは、長い式を指でなぞって送れるようにします（テンキー全体は touch-action:none）
    'touch-action:pan-y',
  ].join(';');
  // 窓で打ったら、そのまま入力欄へ写します
  式.addEventListener('input', () => calcPad写す());
  // ★窓でカーソルを動かしたら、すぐ「途中に入ります」と出します（calcPadEcho）
  ['select', 'keyup', 'pointerup', 'focus', 'blur'].forEach((ev) =>
    式.addEventListener(ev, () => setTimeout(calcPadEcho, 0)));
  /* ★★見出し（欄の名前・答え）を、式の**下**に置きます（2026-09-16）。

       前は 見出し → 式 → キー の順で、**式の窓のすぐ下が「7 8 9 ⌫ ＝」の段**でした
       （窓の字の下端からキーの上端まで14px）。指が少し上にずれると**窓に触れて
       カーソルが式の途中へ動き**、そのあと押したキーは**全部、式の途中に入ります。**

           打っていた式   =1000+2500+3000+4567+8900
           「7」のつもりで少し上を押す → カーソルが「=1」のうしろへ
           「5」を2回       =155000+2500+3000+4567+8900     ← 1000 が 155000 に

       押したキーの字は正しく入っているのに、**画面では違う数字が入ったように見え、
       金額も大きく変わります**（ko-dai さん「触ったものと違う数字や記号が打たれる」・
       パソコンの browser をスマホの大きさにして、この形を再現しました）。

     ★見出しの行は触っても何も起きません（テンキーの中は focus を動かさない作りです）。
       これを式とキーのあいだに置けば、**テンキーの高さを変えずに**、あいだの帯が広がります。
     ★式の窓で途中を直す使い方（2026-09-13）は、そのまま使えます。 */
  窓.append(式, 頭);
  頭.style.marginTop = '4px';
  pad.appendChild(窓);
  pad.窓の中 = { 欄名: 欄名, 答え: 答え, 式: 式 };

  /* ★ボタンとボタンの**あいだの空き**を触ると、テンキーが閉じていました
       （ko-dai さん・2026-09-11）。

       ボタンには「押しても欄から離れない」を付けてありましたが、
       **空きの部分には付いていません**でした。そこを触ると欄から focus が外れ、
       blur の始末が走って閉じます。

     ★テンキーの中は、**どこを触っても**欄から離さないようにします。
       ★ただし式の窓だけは別です。長い式を指でなぞって送れなくなるためです。
         窓を触ったときは「テンキーの中を触った」印で閉じないようにします。 */
  pad.addEventListener('pointerdown', (e) => {
    calcPadHold = Date.now();
    if (e.target !== 式 && !式.contains(e.target)) e.preventDefault();
  }, true);
  /* ★★touchstart を止めると、この指からは click そのものが作られません（2026-11-01）。
       「閉じる」などで押した瞬間にテンキーが消えると、指を離したときの click が
       **裏にあるもの**（日付タブや、日報に書くボタン）に届いていたためです。下の calcPad裏のclickか が二重の守りです。
     ★式の窓だけは止めません（指でなぞって送り、カーソルを置くところです）。 */
  pad.addEventListener('touchstart', (e) => {
    if (e.target !== 式 && !式.contains(e.target)) e.preventDefault();
  }, { passive: false });

  /* ★キーの見た目の種類。地・ふち・字と、押している間の地です。
       ★押している間だけ色を変えます。**どのキーに指が当たったか**が見えるようにするためです
       （押したキーと違う数字が入る、と言われたので）。
       大きさ（transform）は変えません。変えると指の下のキーの形が動き、押し分けが変わります */
  /* ★案1「白が主役」（2026-09-18）。数字は白いキー、記号は少しだけ色の付いたキーで見分けます。
       赤い字は ⌫・全部消す（消す側）、緑は確定（進む側）だけです */
  const 形 = {
    数: { 地: '#ffffff', 線: '#e6ddd3', 字: 墨, 押: '#e9e1d8' },
    記号: { 地: '#f1ebe4', 線: '#e0d6cb', 字: 墨, 押: '#ddd2c6' },
    戻す: { 地: '#fdecec', 線: '#f3b9bc', 字: 消す, 押: '#f7cfd1' },
    消す: { 地: '#ffffff', 線: '#f0a8ac', 字: 消す, 押: '#fbdcde' },
    閉じる: { 地: '#ffffff', 線: '#e0d6cb', 字: '#5b4a43', 押: '#ece5dd' },
    確定: { 地: 緑, 線: 緑, 字: '#fff', 押: '#166b3c' },
  };
  const キー = (label, どうする, 種類) => {
    const f = 形[種類] || 形.数;
    const b = document.createElement('button');
    b.type = 'button';
    // ★「-」は見やすい「−」で見せます（入る字は「-」のまま。計算はどちらも読めます）
    b.textContent = label === '-' ? '−' : label;
    b.style.cssText = [
      'position:relative', 'z-index:1', 'box-sizing:border-box',
      'height:46px', 'font-size:20px', 'font-weight:700', `color:${f.字}`,
      `background:${f.地}`, `border:1px solid ${f.線}`, 'border-radius:10px',
      'transition:background .08s ease',
      /* ★touch-action は none にします（前は manipulation）。manipulation は**指のずれで
           ページが動く**のを許します。打つたびにページや iPhone の「ゆり戻し」でテンキーが
           動くと、次に押す指の下のキーが入れかわります。キーの上では動かさないようにします */
      'touch-action:none', '-webkit-user-select:none', 'user-select:none',
      '-webkit-touch-callout:none',
    ].join(';');
    /* ★★押した**瞬間**に入れます（ko-dai さんの指示・2026-10-29
         「押しても数字が入力されない、押した数字と違う数字が入力される、時差がある」）。

         前は click（指を**離したとき**）で入れていました。iPhone の click には癖があります：
           ・指が少しずれた／2本の指で速く打った ときは、click を出さないことがある → **何も入らない**
           ・押した場所の近くのボタンに寄せて click を出すことがある → **隣のキーが入る**
           ・離すまで出ない                                           → **遅れて入る**
         pointerdown は指が触れたその時に、**指の下のキー**に1回だけ届きます。
       ★押しても入力欄から離れないように、既定の動きは今までどおり止めます。
       ★右クリックなど、主のボタンでない押し方は無視します。
       ★キーボードや読み上げ機能で押したとき（pointerdown のない click）だけ、click で入れます。二重には入れません。
         「もう入れた」は時間でなく印で見ます（時間で見ると、長く押して離したときに二重に入ります）。 */
    let 入れた = false;
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (typeof e.button === 'number' && e.button !== 0) return;
      b.style.background = f.押;
      入れた = true;
      calcPad押した場所を覚える(e);    // ★先に覚えます（どうする の中でテンキーが消えることがあるため）
      どうする();
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) =>
      b.addEventListener(ev, () => {
        b.style.background = f.地;
        if (ev !== 'pointerleave') setTimeout(() => { 入れた = false; }, CALC_裏のclickの間);
      }));
    b.addEventListener('click', (e) => {
      e.preventDefault();
      if (入れた) { 入れた = false; return; }   // ★押した瞬間にもう入れてあります
      どうする();
    });
    return b;
  };

  const 数 = '数';
  const 記号 = '記号';
  /* ★★記号は「＝ ＋ −」の3つだけにしました（ko-dai さん・2026-09-16）。
       ジャーナルで使うのは「=1000+2000-500」の形だけで、（ ）× ÷ ．は使いません。
       使わないキーがあると、その分キーが細くなり、**隣のキーを押しやすく**なります。
       5列 → 4列にして、1つずつのキーを横に広くしました。
     ★⌫ は右上です（ko-dai さん・2026-09-16）。その下の右の1列に、
       式を打つ順（＝ → ＋ → −）で記号を並べます。0 は2つ分の幅です。
     ★計算そのもの（cashFormulaEval）は、今までどおり × ÷ （ ） も読めます。
       キーを減らしただけなので、前に入れた式が読めなくなることはありません。
     ★テンキーを使うのはジャーナルの画面の3か所だけです（出前館などの欄・仕入と人件費・手で直す欄）。 */
  [
    ['7', 数], ['8', 数], ['9', 数], ['⌫', '戻す'],
    ['4', 数], ['5', 数], ['6', 数], ['=', 記号],
    ['1', 数], ['2', 数], ['3', 数], ['+', 記号],
    ['0', 数, 2], ['00', 数], ['-', 記号],
  ].forEach(([c, 色, 幅]) => {
    const b = c === '⌫' ? キー(c, calcPadBack, 色) : キー(c, () => calcPadInsert(c), 色);
    if (幅) b.style.gridColumn = `span ${幅}`;
    if (色 === 記号) b.style.fontSize = '24px';
    pad.appendChild(b);
  });

  // 下の段：全部消す ／ 閉じる ／ 確定（右下）
  const 消 = キー('全部消す', calcPadClear, '消す');
  消.style.fontSize = '13px';
  消.style.gridColumn = 'span 1';
  pad.appendChild(消);

  const 閉 = キー('閉じる', calcPadClose, '閉じる');
  閉.style.fontSize = '13px';
  閉.style.gridColumn = 'span 1';     // 全部消す 1 ＋ 閉じる 1 ＋ 確定 2 ＝ 4列
  pad.appendChild(閉);

  // ★確定は右下です。押すと、その場で残して次の欄へ進みます。
  //   仕入先が20行あるので、1つ入れるたびに閉じずに進めるようにしました
  const 確 = キー('確定', calcPadDone, '確定');
  確.style.fontSize = '15px';
  確.style.gridColumn = 'span 2';
  pad.appendChild(確);

  document.body.appendChild(pad);
  calcPad = pad;
  return pad;
}

/** どの欄を打っているかの名前（窓の左上に出します） */
function calcPadLabel(i) {
  if (!i || !i.dataset) return '';
  if (i.dataset.k) return (typeof NIPPOU_LABELS === 'object' && NIPPOU_LABELS[i.dataset.k]) || '';
  if (i.dataset.te) return `${i.dataset.name || ''}（紙の数）`;
  if (i.dataset.grid) {
    const 列 = i.dataset.colname || '';
    return (i.dataset.name || '') + (列 ? '｜' + 列 : '');
  }
  return '';
}

/**
 * 窓に「いま打っている式」と「その答え」を出します
 *
 * ★打つたびに呼ばれます（テンキーも、パソコンのキーボードも、
 *   どちらも input の知らせを出すので、ここ1か所で足ります）。
 * ★答えが出せない式は、赤で「計算できません」と出します。
 *   **まちがった数を入れないため**、ここで気づけるようにします。
 */
function calcPadEcho() {
  if (!calcPad || !calcPad.窓の中) return;
  const { 欄名, 答え, 式 } = calcPad.窓の中;
  const i = calcPadFor;
  const 文字 = i ? String(i.value || '') : '';
  欄名.textContent = calcPadLabel(i);
  /* ★★打つ場所が**式の途中**のときは、はっきり出します（2026-09-16）。
       窓に触れてカーソルが途中へ動いても、見た目ではほとんど分かりません。
       気づかずに打つと、数字が式の途中に入って金額が変わります。 */
  const 途中へ = (() => {
    const t = calcPad打つ先();
    // ★入力欄に打つときは、いつも一番うしろに入ります（2026-11-19）。途中に入るのは窓に打つときだけです
    if (!t || t !== 式 || typeof t.selectionStart !== 'number') return false;
    const 長さ = String(t.value || '').length;
    return t.selectionStart < 長さ || t.selectionEnd < 長さ;
  })();
  // ★どの欄に入るかを、太い濃い字で出します（2026-11-19。別の欄に入っていないか、ひと目で分かるように）
  欄名.style.color = 途中へ ? CALC_答えの色.途中へ : CALC_色.墨;
  欄名.style.fontWeight = '700';
  if (途中へ) 欄名.textContent = '★式の途中に入ります　' + 欄名.textContent;
  式.style.boxShadow = 途中へ ? `inset 0 0 0 2px ${CALC_答えの色.途中への枠}` : '';
  式.style.borderRadius = 途中へ ? '4px' : '';
  /* ★窓を触っているあいだは、窓の中身を書きかえません。
       書きかえるとカーソルが末尾へ飛んで、**途中を直せなくなります。**
       （窓で打った分は、すでに入力欄へ写っています） */
  if (document.activeElement !== 式) 式.value = 文字;
  式.placeholder = 'まだ何も入っていません';
  式.style.color = CALC_色.墨;
  if (!文字.trim()) {
    答え.textContent = '';
  } else {
    const n = (typeof cashMinusNum === 'function') ? cashMinusNum(文字) : null;
    const 式か = (typeof cashIsFormula === 'function') && cashIsFormula(文字);
    // ★「=」だけ、「+」で終わっている……は**打っている途中**です。
    //   ここで赤く出すと、まだ間違っていないのに間違いに見えます
    const 途中 = /[=＝+＋\-ー−*×/÷(（.．]\s*$/.test(文字.trim());
    if (n === null && 途中) {
      答え.textContent = '…';
      答え.style.color = CALC_答えの色.途中;
    } else if (n === null) {
      答え.textContent = 式か ? '計算できません' : '数になりません';
      答え.style.color = CALC_答えの色.だめ;
    } else {
      答え.textContent = '＝ ' + n.toLocaleString('ja-JP');
      答え.style.color = CALC_答えの色.出た;
    }
  }
  /* ★中身に合わせて高さを変えます（textarea は放っておくと1行のままです）。
       いったん縮めてから測らないと、短くしたときに高いままになります */
  try {
    式.style.height = 'auto';
    式.style.height = `${Math.min(式.scrollHeight, Math.round(17 * 1.35 * 3))}px`;
  } catch (e) { /* 気にしません */ }
  // ★長い式は折り返して、**一番下（＝いま打っているところ）**を見せます
  if (document.activeElement !== 式) {
    try { 式.scrollTop = 式.scrollHeight; } catch (e) { /* 気にしません */ }
  }
  // ★窓が2行・3行と伸びると、テンキー全体も高くなります。
  //   足した余白を付け直さないと、打っている欄が隠れます
  calcPadFit();
}

/**
 * テンキーの高さに合わせて、ページの下の余白を付け直します
 *
 * ★窓が伸びるとテンキーが高くなるので、打っている欄が**下から隠れます。**
 *   隠れたときだけ、隠れない位置まで送ります（普段は何もしません）。
 *   毎回まん中へ送ると、打つたびに画面が跳ねて読めなくなります。
 */
function calcPadFit() {
  if (!calcPad || calcPad.style.display === 'none') return;
  try {
    const 枠 = calcPad.getBoundingClientRect();
    document.body.style.paddingBottom = `${Math.round(枠.height) + 24}px`;
    const i = calcPadFor;
    if (!i || !i.getBoundingClientRect) return;
    const 下 = i.getBoundingClientRect().bottom;
    if (下 > 枠.top - 8) {
      window.scrollBy(0, Math.ceil(下 - (枠.top - 12)));
      calcPad止めを置き直す();   // ★出した位置を、新しい「止める高さ」にします
    }
  } catch (e) { /* 取れなくても、打つのに困りません */ }
}

/** キーボードの上の窓（式を直せるところ） */
function calcPad窓() {
  return calcPad && calcPad.窓の中 ? calcPad.窓の中.式 : null;
}

/**
 * 窓に打った分を、入力欄へ写します
 *
 * ★窓と入力欄の**どちらを触っても同じになる**ようにするための1か所です。
 *   2か所で別々に写すと、必ず片方が古びます。
 */
function calcPad写す() {
  const i = calcPadFor;
  const 窓 = calcPad窓();
  if (!i || !窓 || i.readOnly) return;
  if (!calcPadAlive(i)) { calcPadClose(); return; }
  i.value = 窓.value;
  i.dispatchEvent(new Event('input', { bubbles: true }));
}

/**
 * いま打ち込む先
 *
 * ★窓を触っているなら**窓**、そうでなければ入力欄です。
 *   窓の途中にカーソルを置いてからキーを押すと、**そこに入ります。**
 *   これがないと、途中を直そうとしても末尾に付いてしまいます。
 */
function calcPad打つ先() {
  const 窓 = calcPad窓();
  if (窓 && document.activeElement === 窓) return 窓;
  return calcPadFor;
}

/** カーソルのところに字を入れます */
function calcPadInsert(c) {
  calcPad触った欄へ移す();     // ★打つ先を決めたあとに指で触った欄があれば、そちらへ（2026-11-19）
  const i = calcPadFor;
  if (!i || i.readOnly) return;
  if (!calcPadAlive(i)) { calcPadClose(); return; }   // ★欄が作り直されて外れています
  const t = calcPad打つ先();
  let at = t.selectionStart;
  let to = t.selectionEnd;
  // ★欄に本当の focus がないとき（下の calcPadDone の説明）は、打つ場所が当てになりません。一番うしろに入れます
  // ★★入力欄に打つときは、いつも一番うしろに入れます（2026-11-19。押したキーと違う数が入る、の守り）。
  //   iPhone は欄を押した場所や、あとから打つ場所を置くことがあり、気づかないうちに途中へ入っていました。
  //   途中を直すのは、テンキーの上の窓だけです（窓は字が全部見え、「★式の途中に入ります」と出ます）
  if (t !== calcPad窓() || at === null || at === undefined || document.activeElement !== t) { at = t.value.length; to = at; }
  t.value = t.value.slice(0, at) + c + t.value.slice(to);
  const 次 = at + c.length;
  /* ★一番うしろで打っているときは、打つ場所を置き直しません（中身を入れかえると、打つ場所はもう一番うしろです）。
       iPhone は打つ場所を動かすたびに画面を送るので、1文字ごとに画面が上下する元になります（2026-09-27） */
  if (次 !== t.value.length) {
    try { t.setSelectionRange(次, 次); } catch (e) { /* 効かない欄もあります */ }
  }
  if (t !== i) calcPad写す();
  else i.dispatchEvent(new Event('input', { bubbles: true }));
}

/** 1文字消します */
function calcPadBack() {
  calcPad触った欄へ移す();
  const i = calcPadFor;
  if (!i || i.readOnly) return;
  if (!calcPadAlive(i)) { calcPadClose(); return; }
  const t = calcPad打つ先();
  let at = t.selectionStart;
  let to = t.selectionEnd;
  // ★入力欄では、いつも一番うしろを消します（上の calcPadInsert と同じ。途中を消すのは窓だけ）
  if (t !== calcPad窓() || at === null || at === undefined || document.activeElement !== t) { at = t.value.length; to = at; }
  if (at === to) {
    if (at === 0) return;
    t.value = t.value.slice(0, at - 1) + t.value.slice(to);
    // ★一番うしろを消したときは置き直しません（上の calcPadInsert と同じ理由）
    if (at - 1 !== t.value.length) {
      try { t.setSelectionRange(at - 1, at - 1); } catch (e) { /* 同上 */ }
    }
  } else {
    t.value = t.value.slice(0, at) + t.value.slice(to);
    try { t.setSelectionRange(at, at); } catch (e) { /* 同上 */ }
  }
  if (t !== i) calcPad写す();
  else i.dispatchEvent(new Event('input', { bubbles: true }));
}

/** 全部消します */
function calcPadClear() {
  calcPad触った欄へ移す();
  const i = calcPadFor;
  if (!i || i.readOnly) return;
  if (!calcPadAlive(i)) { calcPadClose(); return; }
  const 窓 = calcPad窓();
  if (窓) 窓.value = '';
  i.value = '';
  i.dispatchEvent(new Event('input', { bubbles: true }));
}

/** 閉じる … その場で残して、テンキーを引っこめます */
function calcPadClose() {
  const i = calcPadFor;
  calcPad打つ先にする(null);
  calcPadHide();
  if (i) i.blur();          // blur で、待たずにその場で残ります
}

/**
 * 確定 … その場で残して、次の欄へ進みます
 *
 * ★仕入先は20行あります。1つ入れるたびに閉じて開いて、では手間なので、
 *   そのまま次の欄へ送ります。最後の欄まで来たら、閉じます。
 */
function calcPadDone() {
  calcPad触った欄へ移す();
  const i = calcPadFor;
  if (!i) { calcPadClose(); return; }
  const 次 = calcPadNext(i);
  if (!次) { calcPadClose(); return; }
  i.blur();                 // いまの欄を、その場で残します
  calcPad打つ先にする(次);
  /* ★★式を入れた欄は、離れている間「答え」（◯◯,◯◯◯）を出しています。押すと focus の見張りが式へ戻します。
       ところがキーは指が触れた瞬間に動くので（2026-10-29）、iPhone はこの focus を断ることがあります。
       断られると、**答えの字のうしろに打った数が続いて**、1けた多い別の金額になります。
       focus に頼らず、ここで式へ戻します（ko-dai さん「記入した数字が勝手に変わる」・2026-11-02） */
  const 式 = 次.dataset.raw;
  if (式 !== undefined && 式 !== 次.value) 次.value = 式;
  次.focus();
  calcPadShow(次);
}

/**
 * 「確定」で進む先
 *
 * ★仕入と人件費は**同じ列の下**へ進みます。
 *   当日現金を入れているなら次の仕入先の当日現金へ、
 *   掛仕入なら次の掛仕入へ。横に飛ぶと、
 *   当日現金だけを上から順に入れたいときに困ります。
 * ★出前館などの5つは、そのまま下の欄へ進みます（列が1つしかありません）。
 */
function calcPadNext(i) {
  /* ★その欄が画面から外れていたら、**どこへも進みません。**
       外れた欄は下の並びに入っていないので indexOf が −1 になり、
       「その列の一番下まで来た」と読まれて**もう片方の列の先頭**へ飛んでいました。
       仕入の途中で、全然ちがう仕入先に飛ぶのはこれです（2026-09-11）。 */
  if (!calcPadAlive(i)) return null;
  const 使える = (e) => e.offsetParent && !e.readOnly;
  if (i.dataset.grid) {
    // 同じ節・同じ列だけを、上から順に並べます
    const 同じ列 = [...document.querySelectorAll(
      `input[data-grid="${i.dataset.grid}"][data-col="${i.dataset.col}"]`)].filter(使える);
    const at = 同じ列.indexOf(i);
    if (at >= 0 && at + 1 < 同じ列.length) return 同じ列[at + 1];
    // その列の一番下まで来たら、もう片方の列の先頭へ移ります
    const 相手 = i.dataset.col === 'f' ? 'g' : 'f';
    const 次の列 = [...document.querySelectorAll(
      `input[data-grid="${i.dataset.grid}"][data-col="${相手}"]`)].filter(使える);
    return 次の列.length ? 次の列[0] : null;
  }
  // ★手で直す欄は、表の中で下へ進みます
  const 仲間 = i.dataset.te ? 'input[data-te]' : 'input[data-k]';
  const 並び = [...document.querySelectorAll(仲間)].filter(使える);
  const at = 並び.indexOf(i);
  return (at >= 0 && at + 1 < 並び.length) ? 並び[at + 1] : null;
}

/**
 * 打っている欄が、テンキーに隠れないようにします
 *
 * ★ページの下に、テンキーの分だけ余白を足します。
 *   これがないと、**一番下の欄はもう送れません**（送る先がないため）。
 *   実際、人件費の最後の欄が隠れたままになりました。
 */
function calcPadShow(input) {
  const pad = calcPadMake();
  pad.style.display = 'grid';
  calcPadEcho();            // ★どの欄に何が入っているかを、すぐ出します
  calcPad止めを始める();     // ★打っているあいだ、画面を動かしません（2026-09-27）
  setTimeout(() => {
    try {
      const 高さ = pad.getBoundingClientRect().height;
      document.body.style.paddingBottom = `${Math.round(高さ) + 24}px`;
      const 下 = input.getBoundingClientRect().bottom;
      const 上 = pad.getBoundingClientRect().top;
      if (下 > 上 - 8) {
        // ★滑らか送り（behavior:'smooth'）は使いません。効かない場面がありました。
        //   すぐ動く形なら、どこでも確実に寄ってくれます。
        //   余白を足した直後なので、送り先はできています
        input.scrollIntoView({ block: 'center' });
        calcPad止めを置き直す();   // ★出した位置を、新しい「止める高さ」にします
      }
    } catch (e) { /* 位置が取れなくても、打つのに困りません */ }
  }, 30);
}

/** テンキーを引っこめます（足した余白も戻します） */
function calcPadHide() {
  if (calcPad) calcPad.style.display = 'none';
  document.body.style.paddingBottom = '';
}

/* ------------------------------------------------------------
 *  打っているあいだ、画面を動かしません（ko-dai さんの指示・2026-09-27）
 *
 *  「仕入れなどの金額を打っていると小刻みに画面が上下に動くので、
 *    自分でスクロールしない限りその場で止まるようにしてください」
 *
 *  ★テンキーが開いているあいだ、**打っている欄の画面上の高さ**を覚え、ずれたら次の描画の前に戻します。
 *    ずれる元は2つあると見ています（実機の iPhone では確かめられていません。確認用のブラウザでは動きませんでした）：
 *      ① iPhone は打つ場所（カーソル）を動かすと、その欄が見える所まで**自分で**画面を送る
 *      ② 同期のあとの描き直しなどで、欄より**上**の中身の高さが変わる（Safari には、見ている所を保つ働きがありません）
 *    どちらでも「欄の高さ」を見ていれば戻せます（画面の送り位置だけを覚えても、②は戻せません）。
 *  ★**人が指で画面を動かしているあいだと、離したあとの慣性のあいだは戻しません。**止まった所を新しい位置として覚えます。
 *    テンキーの中を押すのは「動かす」に入れません（押すたびに位置を覚え直すと、①を戻せなくなります）。
 *  ★アプリ自身の送り（隠れた欄を出す calcPadShow・calcPadFit）のあとは、そこを新しい位置にします（calcPad止めを置き直す）。
 *    置き直さないと、欄を出したとたんに元の（隠れた）位置へ戻してしまいます。
 * ---------------------------------------------------------- */
let calcPad止め = null;             // { 欄, 上 }（打っている欄と、その画面上の高さ）
let calcPad指が触っている = false;   // テンキーの外に指を置いている
let calcPad人の続き = 0;             // 最後に人が画面を動かした時刻（慣性で流れているあいだも更新）
let calcPad見張り中 = false;

function calcPad止めを置き直す() { calcPad止め = null; }

/** 人が画面を動かしているか（指を置いている／離して 0.3 秒以内／慣性で流れている） */
function calcPad人が動かしているか() {
  return calcPad指が触っている || (Date.now() - calcPad人の続き < 300);
}

function calcPad止めの見張り() {
  const 欄 = calcPadFor;
  if (!calcPad || calcPad.style.display === 'none' || !欄 || !calcPadAlive(欄)) {
    calcPad止め = null;
    calcPad見張り中 = false;
    return;
  }
  const 上 = 欄.getBoundingClientRect().top;
  if (!calcPad止め || calcPad止め.欄 !== 欄 || calcPad人が動かしているか()) {
    calcPad止め = { 欄, 上 };               // ★新しい欄・人が動かしたあとは、今の高さを覚えます
  } else if (Math.abs(上 - calcPad止め.上) >= 1) {
    window.scrollBy(0, 上 - calcPad止め.上);  // ★ずれた分だけ戻します（欄が画面の同じ高さに来る）
  }
  requestAnimationFrame(calcPad止めの見張り);
}

function calcPad止めを始める() {
  if (calcPad見張り中) return;
  calcPad見張り中 = true;
  requestAnimationFrame(calcPad止めの見張り);
}

// ★人が画面を動かしたかを見ます（テンキーの中を押したのは入れません）。見るだけで、何も止めません（passive）
document.addEventListener('touchstart', (e) => {
  if (calcPad && calcPad.contains(e.target)) return;
  calcPad指が触っている = true;
  calcPad人の続き = Date.now();
}, { passive: true, capture: true });
['touchend', 'touchcancel'].forEach((名) => document.addEventListener(名, () => {
  if (!calcPad指が触っている) return;
  calcPad指が触っている = false;
  calcPad人の続き = Date.now();
}, { passive: true, capture: true }));
// ★指を離したあとも慣性で流れているあいだは「人が動かしている」の続きです（戻した分の scroll は入りません）
window.addEventListener('scroll', () => {
  if (calcPad人が動かしているか()) calcPad人の続き = Date.now();
}, { passive: true });

/**
 * テンキー以外のところを触ったら、閉じます
 *
 * ★入力欄は inputmode="none" なので、よそを触っても
 *   ブラウザが勝手に外してくれないことがあります。
 *   自分で見て、閉じます。
 * ★テンキーの中と、テンキーを使う他の欄は、閉じません
 *   （他の欄に移るときは、そのまま続けて打てるようにするためです）。
 */
function calcPadOutside(e) {
  if (!calcPad || calcPad.style.display === 'none') return;
  const t = e.target;
  if (calcPad.contains(t)) return;                 // テンキーの中
  // 他の入力欄（★手で直す欄 data-te も入れます。入れ忘れると、移るたびに閉じて開きます）
  if (t && t.dataset && (t.dataset.k || t.dataset.grid || t.dataset.te)) return;
  calcPadClose();
}
document.addEventListener('pointerdown', calcPadOutside, true);

/** その入力欄に、テンキーを付けます */
/* ------------------------------------------------------------
 *  式を入れた欄は、離れたら**答え**を出します（2026-09-24・ko-dai さん）
 *
 *  ★**覚えているのは式のままです。**画面に出す字だけを替えます。
 *    日報のマスには今までどおり式で入るので、あとから内わけが分かります。
 *  ★もう一度その欄を押すと**式が戻る**ので、途中から打ち直せます。
 *  ★打っている最中は替えません（テンキーで打っている欄も「打っている」に数えます）。
 *  ★計算できない式は、そのまま見せます。答えに替えると、まちがいが見えなくなります。
 * ---------------------------------------------------------- */

/**
 * その節で出す欄
 *
 * ★仕入は「掛仕入」だけ出します（**当日現金は出しません**。ko-dai さん・2026-09-24）。
 * ★人件費の F は「人数」なので、そのまま出します。
 * ★見出しも欄も、**ここ1か所**から作ります。2か所に書くと、片方だけ直ります。
 */
function cash出す列(入れ先, r, F名, G名) {
  if (入れ先 === 'shiire') return [['g', r.gx, G名]];
  return [['f', r.fx, F名], ['g', r.gx, G名]];
}

/** 欄に出す字。式なら答え、そうでなければそのまま */
function cash式の見た目(v) {
  const s = (v === undefined || v === null) ? '' : String(v);
  if (!cashIsFormula(s)) return s;
  const n = cashFormulaEval(s);
  return n === null ? s : cashText(n);
}

/** 欄に入れる字を決めます（打っている最中は、式のまま） */
function cash式を出す(i, 生) {
  if (!i) return;
  const raw = (生 === undefined || 生 === null) ? '' : String(生);
  i.dataset.raw = raw;
  if (cashTyping(i)) { i.value = raw; return; }
  i.value = cash式の見た目(raw);
}

/** その欄を「式を入れられる欄」にします（押したら式・離れたら答え） */
function cash式の欄にする(i) {
  i.addEventListener('focus', () => {
    // ★押したら式に戻します（途中から打ち直せるように）
    const raw = i.dataset.raw;
    if (raw !== undefined && raw !== i.value) i.value = raw;
  });
  i.addEventListener('input', () => { i.dataset.raw = i.value; });
  i.addEventListener('blur', () => {
    i.dataset.raw = i.value;
    /* ★すぐには替えません。テンキーの中を触ったための blur なら、
         まだ打っている最中です（calcPadFor がその欄を指したままです）。 */
    setTimeout(() => { if (!cashTyping(i)) i.value = cash式の見た目(i.dataset.raw); }, 0);
  });
}

function calcPadBind(input) {
  if (!calcTouch()) return;                 // パソコンは本物のキーボードで
  input.inputMode = 'none';                 // ★システムのキーボードを出しません
  /* ★★欄を触ったら、打つ場所は**いつも一番うしろ**にします（2026-09-16）。

       数の入っている欄を指で押すと、**押した場所にカーソルが置かれます。**
       欄は細く（幅88pxほど）、押した場所が字の途中なら、続けて打った字が全部途中に入ります。

           欄に「=12800+3450-500」が入っている
           「=12」のあたりを押す → カーソルが「=12」のうしろへ
           続けて打つ         → =12=12800+3450-500800+3450-500

       押したキーの字は正しいのに、**違う数字が入ったように見えます**
       （確認用の画面で、書きかけの残った欄を押したときに実際にこうなりました）。
     ★途中を直したいときは、テンキーの上の式の窓を使います（字が全部見え、そこで触れます）。
     ★iPhone は指を離したあとでカーソルを置くので、click のあとに少し待ってから動かします。 */
  const 一番うしろへ = () => setTimeout(() => {
    if (calcPadFor !== input || !calcPadAlive(input)) return;
    const 長さ = String(input.value || '').length;
    try { input.setSelectionRange(長さ, 長さ); } catch (e) { /* 効かない欄もあります */ }
    calcPadEcho();
  }, 0);
  input.addEventListener('focus', () => {
    /* ★★指で触っていない欄に来た focus では、打つ先を移しません（2026-11-19・上の「打つ先は、指で触った欄だけ」）。
         触った欄（なければ、いま打っている欄）に戻します */
    const 戻す = calcPad戻す先(input);
    if (戻す && 戻す !== input) { calcPad欄を選ぶ(戻す); return; }
    calcPad打つ先にする(input);
    calcPadShow(input);
    一番うしろへ();
  });
  input.addEventListener('click', 一番うしろへ);
  // ★テンキーで打っても、パソコンのキーボードで打っても input が出ます
  input.addEventListener('input', () => { if (calcPadFor === input) calcPadEcho(); });
  input.addEventListener('blur', () => {
    // 他の欄へ移っただけなら、出したままにします
    setTimeout(() => {
      /* ★テンキーの中を触ったための blur なら、閉じません。
           ①で押さえきれない端末のために、二重にしてあります。 */
      /* ★長めに取ってあります。短いと、端末が重いときに間に合いません。
           長くても困りません。**テンキーの外を触ったときは、別の見張り
           （calcPadOutside）がその場で閉じます。** */
      if (Date.now() - calcPadHold < 1500) {
        /* ★★キーボードの上の窓を触っているときは、**取り返しません。**

             窓は式を直すところなので、カーソルは窓にないと困ります。
             ここで入力欄へ取り返すと、**窓を触った瞬間にカーソルが戻り、
             窓では何も打てません。**

           ★2026-09-13、窓を直せるようにした日に、窓が触れないという声が
             ありました。**この取り返しが原因だと確かめられてはいません**
             （パソコンの browser では再現しませんでした）。ただ、窓へ移った
             カーソルを120ms後に取り返す道はここにあり、**端末が重いほど
             起きやすい**形です。原因であってもなくても、**窓を触っている
             ときに取り返すのは誤り**なので直します。
           ★覚えとして：新しく足したものが、**前からある見張りに消される**
             ことがあります。足すときは、その値を見張っている所を先に数えること。 */
        const 窓 = calcPad窓();
        if (窓 && document.activeElement === 窓) return;
        if (calcPadFor === input && calcPadAlive(input) && document.activeElement !== input) {
          /* ★preventScroll を付けます。iPhone は focus で**ページを送る**ので、
               打っている最中にテンキーの位置と指の位置がずれることがあります */
          try { input.focus({ preventScroll: true }); } catch (e) { /* 効かなくても打てます */ }
        }
        return;
      }
      if (calcPadFor === input) { calcPad打つ先にする(null); calcPadHide(); }
    }, 120);
  });
}

/** その日の書きかけ（なければ空） */
function cashHandOf(storeId, dateStr) {
  const v = (Store.getDay(storeId, dateStr).items || {})[CASH_HAND];
  return (v && v.value && typeof v.value === 'object') ? v.value : {};
}

let cashHandTimer = null;
let cashHandまだ = null;      // 待っている書き込み（{ key, put }）

/* ------------------------------------------------------------
 *  ★★書きかけは「自分が変えた欄だけ」を残します（ko-dai さん「記入した数字が勝手に変わる」・2026-11-02）
 *
 *  書きかけ（__cashHand）は1日分の出前館・仕入・人件費・手で直した数が1つにまとまった記録で、
 *  前は保存のたびに**この端末が持っている中身で丸ごと**入れかえていました。
 *  この端末の中身は、その日を開いた時点のものです。そのあと別の端末が入れた数も、
 *  同期が届く前に開いた分も、**ここには入っていません。**しかも欄を触って離すだけで保存していたので、
 *  打っていなくても、古い数で全体を戻していました。
 *
 *  ★いまは cashEdit.元（開いたときの中身）と見くらべ、**変えた欄だけ**を、記録の最新の中身に重ねます。
 *    何も変えていなければ、保存しません。
 *  ★別の端末が変えた欄は、同期が届いたら画面にも映します（cash他の端末の分を映す）。
 *  ★同じ欄を2つの端末で同時に直したら、あとから残した方が勝ちます（欄より細かくは分けられません）。
 *  ★ごく短い間に別の欄を同時に直して、同期が届く前に両方が残すと、片方が消えることはまだあります。
 *    1日分を1つの記録にしている限り、なくせません（なくすには記録の形を変えます。本部の許可が要ります）。
 * ---------------------------------------------------------- */

/** 空と未入力を同じに見ます（数と字も、見た目が同じなら同じ） */
function cash字(v) { return v === undefined || v === null ? '' : String(v); }

/** いまの画面の書きかけの写し */
function cash書きかけの写し() {
  return JSON.parse(JSON.stringify({
    m: cashEdit.m || {},
    shiire: cashEdit.shiire || {},
    jinken: cashEdit.jinken || {},
    j手: cashEdit.手 || {},
  }));
}

/** アプリが出す欄か（月額が分かっている店の社員の金額）。人が変えたものではないので、見くらべません */
function cash自動の欄か(storeId, 節, 名, 列) {
  return 節 === 'jinken' && 列 === 'g' && journal社員の行か(名) && journal社員の月額(storeId) !== null;
}

/** 2つの入れ物の鍵を合わせます */
function cash鍵たち(a, b) { return [...new Set([...Object.keys(a || {}), ...Object.keys(b || {})])]; }

/**
 * 記録の最新の中身に、「元」から「画面」で変わった欄だけを重ねます
 *
 *   返り: { 出: { m, j手, shiire, jinken }, 変わった: 変えた欄の数 }
 *
 * ★書きかけがない古い日は、開いたときに記録した中身（m・h）から出しているので、元をそのまま土台にします。
 *   空の記録を土台にすると、変えていない欄が消えます。
 */
function cash書きかけを重ねる(記録, 元, 画面, storeId) {
  const 写す = (x) => JSON.parse(JSON.stringify(x || {}));
  const 出 = {
    m: 写す(Object.keys(記録.m || {}).length ? 記録.m : 元.m),
    j手: 写す(記録.j手 !== undefined ? 記録.j手 : 元.j手),
    shiire: 写す(記録.shiire),
    jinken: 写す(記録.jinken),
  };
  let 変わった = 0;
  ['m', 'j手'].forEach((節) => cash鍵たち(元[節], 画面[節]).forEach((k) => {
    const 今 = (画面[節] || {})[k];
    if (cash字(今) === cash字((元[節] || {})[k])) return;
    変わった += 1;
    if (今 === undefined) delete 出[節][k];
    else 出[節][k] = 今;
  }));
  ['shiire', 'jinken'].forEach((節) => cash鍵たち(元[節], 画面[節]).forEach((名) => ['f', 'g'].forEach((列) => {
    const 今 = ((画面[節] || {})[名] || {})[列];
    if (cash字(今) === cash字(((元[節] || {})[名] || {})[列])) return;
    if (cash自動の欄か(storeId, 節, 名, 列)) return;
    変わった += 1;
    if (今 === undefined) { if (出[節][名]) delete 出[節][名][列]; return; }
    if (!出[節][名]) 出[節][名] = {};
    出[節][名][列] = 今;
  })));
  return { 出, 変わった };
}

/**
 * 書きかけを、記録へ残します
 *
 *   足す … 一緒に入れ直すもの（wrote など）。あれば、欄が変わっていなくても残します
 *   返り … 残したか
 */
function cash書きかけを残す(storeId, dateStr, 元, 中身, 足す) {
  const 記録 = cashHandOf(storeId, dateStr);
  const 重ね = cash書きかけを重ねる(記録, 元, 中身, storeId);
  if (!重ね.変わった && !足す) return false;     // ★何も変えていないなら、書きません
  Store.setItem(storeId, dateStr, CASH_HAND, { value: { ...記録, ...重ね.出, ...(足す || {}) } });
  // ★今も同じ日を開いていれば、残した欄を「元」に入れます（次は、そのあと変えた欄だけを見ます）
  if (cashEdit.key === `${storeId}/${dateStr}`) cashEdit.元 = cash書きかけを重ねる(元, 元, 中身, storeId).出;
  return true;
}

/**
 * 別の端末が変えた欄を、開いている画面に映します（同期のあとの描き直しで呼びます）
 *
 * ★自分が変えていない欄だけです。打ちかけの欄は触りません。
 */
function cash他の端末の分を映す(storeId, dateStr) {
  const 元 = cashEdit.元;
  if (!元) return;
  const 記録 = cashHandOf(storeId, dateStr);
  const 映す = (画面, 土台, 届いた) => {
    cash鍵たち(土台, 届いた).forEach((k) => {
      const 新 = (届いた || {})[k];
      if (cash字(新) === cash字((土台 || {})[k])) return;     // 別の端末は変えていません
      if (cash字(画面[k]) === cash字((土台 || {})[k])) {       // 自分も変えていません
        if (新 === undefined) delete 画面[k];
        else 画面[k] = 新;
      }
      if (新 === undefined) delete 土台[k];
      else 土台[k] = 新;
    });
  };
  if (Object.keys(記録.m || {}).length) 映す(cashEdit.m, 元.m, 記録.m);
  if (記録.j手 !== undefined) {
    if (!cashEdit.手) cashEdit.手 = {};
    映す(cashEdit.手, 元.j手, 記録.j手);
  }
  ['shiire', 'jinken'].forEach((節) => {
    cash鍵たち(元[節], 記録[節]).forEach((名) => ['f', 'g'].forEach((列) => {
      if (cash自動の欄か(storeId, 節, 名, 列)) return;
      const 新 = ((記録[節] || {})[名] || {})[列];
      const 前 = ((元[節] || {})[名] || {})[列];
      if (cash字(新) === cash字(前)) return;
      const 今 = ((cashEdit[節] || {})[名] || {})[列];
      if (cash字(今) === cash字(前)) {
        if (!cashEdit[節][名]) cashEdit[節][名] = {};
        cashEdit[節][名][列] = 新;
      }
      if (!元[節]) 元[節] = {};
      if (!元[節][名]) 元[節][名] = {};
      元[節][名][列] = 新;
    }));
  });
}

/** 待っている書き込みを、今すぐ残します（別の日へ移る前・日報に書く前） */
function cashHand待ちを書く() {
  const 待ち = cashHandまだ;
  if (!待ち) return;
  cashHandまだ = null;
  if (cashHandTimer) { clearTimeout(cashHandTimer); cashHandTimer = null; }
  待ち.put();
}

/** 書きかけを残します（少し待ってからまとめて書きます） */
function cashHandSave(now) {
  // ★どの店・どの日の中身かは、cashEdit の印で見ます（画面の state は、描き直す前に先へ進むことがあります）
  const 開いている = /^(.*)\/(\d{4}-\d{2}-\d{2})$/.exec(String(cashEdit.key || ''));
  if (!開いている) return;
  const key = cashEdit.key;
  const storeId = 開いている[1];
  const dateStr = 開いている[2];
  // ★別の日の分が待っていたら、捨てずに先に残します（前はここで取り消されて、別の日の打ちたての数が消えました）
  if (cashHandまだ && cashHandまだ.key !== key) cashHand待ちを書く();
  /* ★★打った**その時の中身**を控えてから、少し待って書きます。
       前は書く瞬間（700ミリ秒あと）の中身を見ていました。そのあいだに別の日を開くと、
       **開いた日の数を前の日の書きかけに入れる**ことが起こりえます
       （自前のテンキーは欄から focus が外れていても打てるので、blur で先に書かれません）。
       実際に起きたのは見ていません。手で直す数（手）を足したので、
       よその日の数が「手で直した数」として出てこないよう、先に閉じておきます。 */
  const 中身 = cash書きかけの写し();
  const 元 = cashEdit.元 || 中身;
  const put = () => {
    cashHandTimer = null;
    cashHandまだ = null;
    /* ★★前にあった中身を**残したまま**入れかえます（2026-09-16）。
         前は m・shiire・jinken だけで作り直していたので、1文字打つたびに
         **「アプリが最後に日報へ書いた数」（wrote）が消えて**いました。
         そのせいで「日報で直された数を取り込む」が、何も取り込めなくなっていました。 */
    cash書きかけを残す(storeId, dateStr, 元, 中身);
  };
  if (cashHandTimer) clearTimeout(cashHandTimer);
  if (now) { cashHandまだ = null; put(); return; }
  cashHandまだ = { key, put };
  cashHandTimer = setTimeout(put, 700);
}

/* ------------------------------------------------------------
 *  日報で直された数を、アプリに取り込みます
 *
 *  ★考え方。**「アプリが最後に書いた数」を覚えておきます。**
 *    日報がそれと違っていたら、人が日報側で直したということなので、
 *    そちらを正として取り込みます。同じなら、何もしません。
 *
 *    こうしないと「アプリで打ちかけていた数」まで日報の数で
 *    上書きしてしまいます。書いた覚えのある欄だけを見るのが肝心です。
 * ---------------------------------------------------------- */

/** 仕入・人件費の覚え書きのキー（'仕入先A|G'） */
function cashWroteKey(name, col) { return `${name}|${col}`; }

/** その日、アプリが最後に書いた数 */
function cashWroteOf(storeId, dateStr) {
  return cashHandOf(storeId, dateStr).wrote || {};
}

/** 前の覚え書きに、今書いた数を足します（数にならないものは入れません） */
function cashWrote足す(前, values, extra, calc, 消した) {
  const 次 = { ...(前 || {}) };
  // ★日報からも空にした欄は、覚えから外します（2026-11-04。外さないと「日報とちがう」と出つづけます）
  (消した || []).forEach((x) => {
    if (!x || !x.name) return;
    delete 次[x.col ? cashWroteKey(x.name, x.col) : x.name];
  });
  Object.keys(values || {}).forEach((name) => {
    const n = cashMinusNum(values[name]);
    if (n !== null) 次[name] = n;
  });
  /* ★引き算の式で書く行（現金売上・クレジット）は、式の**もとの数**（紙の数）を覚えます（2026-10-22）。
       「日報に書けているか」の一覧で、書いたあとに直したかを見くらべるためです。
       日報のマスに入るのは式なので、日報からの取り込み（cashPullFromNippou）はこの行を見ません */
  Object.keys(calc || {}).forEach((name) => {
    const b = calc[name] && calc[name].base;
    if (typeof b === 'number' && Number.isFinite(b)) 次[name] = Math.round(b);
  });
  (extra || []).forEach((x) => {
    const n = cashMinusNum(x.value);
    if (n !== null) 次[cashWroteKey(x.name, x.col)] = n;
  });
  return 次;
}

/** この画面を開いてから、日報を読みにいった日 */
const cashPulled = {};

/**
 * 日報を見に行って、直されていた数を取り込みます
 *
 * ★書いた覚えのある欄だけを見ます。打ちかけの欄は触りません。
 * ★静かに動きます。取り込むものがあったときだけ、画面に出します。
 */
async function cashPullFromNippou(しずかに) {
  // ★書き始めた画面（店舗・日）の知らせとして出します（途中で別の画面へ移っても、よその欄に出さない）
  const 先 = nippouいまの先();
  const 先の知らせ = (t, k) => setNippouMsg(t, k, 先);
  const 先の待ち = (t) => nippou待ち(t, 先);
  const dateStr = ymd(state.y, state.m, state.d);
  // ★待っている間に画面が移っても、始めた店・日の分だけを見ます（下で見くらべます）
  const 店 = state.storeId;
  const 開いた鍵 = cashEdit.key;
  if (!Object.keys(cashWroteOf(店, dateStr)).length) {
    if (!しずかに) 先の知らせ('この日は、まだアプリから書いていません', 'warn');
    return;
  }
  const test = nippouTestFor(state.storeId);
  const folder = test ? '' : NippouFolders.get(state.storeId);
  if (!test && !folder) {
    if (!しずかに) 先の知らせ('日報フォルダが登録されていません', 'warn');
    return;
  }
  // ★B列の数を返してもらうため、見たい行の名前を渡します（見るだけなので書きません）
  const values = {};
  CASH_MINUS_ROWS.forEach((k) => { values[NIPPOU_LABELS[k]] = 0; });

  try {
    const res = await Sync.ask('nippouWrite',
      { mode: '見る', file: test, folder, day: dateStr, values, extra: [], calc: {} }, { ms: ASK_上限.日報, hedge: true });
    if (!res.ok && !res.grid) { if (!しずかに) 先の知らせ(res.error || '日報を開けませんでした', 'warn'); return; }
    if (nippou版を覚える(res) !== NIPPOU_GAS_VERSION) { if (!しずかに) nippouGasOk(res); return; }

    /* ★★日報を読んでいる間（数秒）に別の店・別の日へ移っていたら、何もしません（2026-11-02）。
         前は確かめずに**今開いている画面の中身に入れ、それを前の日の記録として残して**いました。 */
    if (cashEdit.key !== 開いた鍵 || state.storeId !== 店) return;

    const wrote = cashWroteOf(店, dateStr);     // ★読んでいる間に書けた分があるので、読み直します
    const 取り込み = [];
    const 次wrote = { ...wrote };

    // ① デリバリー（B列）
    const 名から = {};
    CASH_MINUS_ROWS.forEach((k) => { 名から[NIPPOU_LABELS[k]] = k; });
    (res.rows || []).forEach((r) => {
      const k = 名から[r.name];
      if (!k || wrote[r.name] === undefined) return;      // 書いた覚えのない欄は触りません
      const 日報 = cashMinusNum(r.before);
      if (日報 === null || 日報 === wrote[r.name]) return; // 直されていません
      // ★アプリの欄を書いたあとに打ち直していたら、取り込みません（打った数を消さない・2026-11-02）
      if (cashMinusNum(cashEdit.m[k]) !== wrote[r.name]) return;
      cashEdit.m[k] = String(日報);
      次wrote[r.name] = 日報;
      取り込み.push(`${r.name} ${日報.toLocaleString('ja-JP')}`);
    });

    // ② 仕入・人件費（F列・G列）
    const w = res.grid ? nippouGridSplit(res.grid) : null;
    if (w) {
      [['shiire', w.shiire], ['jinken', w.jinken]].forEach(([入れ先, 行]) => {
        行.forEach((r) => {
          [['f', 'F', r.f], ['g', 'G', r.g]].forEach(([c, 大, 値]) => {
            /* ★社員の金額は持ってきません（アプリが出す欄。2026-09-25）。
                 2日から後の日は GAS が書かずに飛ばすので、日報の数（1日を写した数）と
                 「アプリが書いた覚え」がずれ、直されていないのに取り込んでしまいます */
            if (入れ先 === 'jinken' && c === 'g' && journal社員の行か(r.name)) return;
            const key = cashWroteKey(r.name, 大);
            if (wrote[key] === undefined) return;
            const 日報 = cashMinusNum(値);
            if (日報 === null || 日報 === wrote[key]) return;
            // ★アプリの欄を書いたあとに打ち直していたら、取り込みません（打った数を消さない・2026-11-02）
            if (cashMinusNum(((cashEdit[入れ先] || {})[r.name] || {})[c]) !== wrote[key]) return;
            if (!cashEdit[入れ先][r.name]) cashEdit[入れ先][r.name] = {};
            cashEdit[入れ先][r.name][c] = String(日報);
            次wrote[key] = 日報;
            取り込み.push(`${r.name} ${日報.toLocaleString('ja-JP')}`);
          });
        });
      });
      GridCache.save(state.storeId, state.y, state.m, res.grid);
    }

    if (!取り込み.length) {
      if (!しずかに) 先の知らせ('日報と同じでした（直されたものはありません）', 'ok');
      return;
    }
    // ★取り込んだ欄だけを残します（別の端末が入れた他の欄を、古い中身で戻さないように）
    cash書きかけを残す(店, dateStr, cashEdit.元 || {}, cash書きかけの写し(), { wrote: 次wrote });
    // ★先に描き直します。render の中で知らせが消えるためです
    render();
    先の知らせ(`日報で直されていた数を取り込みました：${取り込み.join('、')}`, 'ok');
  } catch (e) {
    if (!しずかに) 先の知らせ(String(e && e.message || e), 'warn');
  }
}

/* ------------------------------------------------------------
 *  日報の数に戻す（ko-dai さんの指示・2026-11-02）
 *
 *  「バグるの10/1の仕入明細や人件費が、全く違う数字になりました。2台とも日報に書いた数字と違う」
 *
 *  ★壊れ方。2026-11-02 より前の版は、日報に書けたあと・日報から取り込んだあとに、
 *    **そのとき開いている画面の中身**を、書いた日の記録として残していました。
 *    書き終わるのを待たずに別の日へ移ると、移った先の日の数が、書いた日の欄に入ります。
 *    道はふさぎました（日報に書いた値を残す・cash書きかけを残す）が、入ってしまった数は残ったままです。
 *    書いた覚え（wrote）は正しいまま残るので、「書いたあとに直した」と出ます。
 *  ★日報の方は正しい数を持っています。そこで日報を**読むだけ**で見くらべ、ちがう欄を並べて、
 *    人が確かめてからアプリの欄を戻します。**日報には書きません。**
 *  ★社員の金額（アプリが出す欄）と、出していない仕入先は見ません。5つ（写真の読み取り）は別の記録です。
 *  ★戻す前の中身は、書きかけの「戻す前」に1回分だけ残します（消さずに残す）。
 *  ★月の一覧の上に、同じ形の日を3か月分だけ並べます（journalちがう日を出す）。
 * ---------------------------------------------------------- */

/** その日の記録で、書いた数の覚えとちがっている欄の鍵（記録だけを見ます。画面は見ません） */
function journal覚えとちがう欄(storeId, dateStr) {
  const 手 = cashHandOf(storeId, dateStr);
  const 覚え = 手.wrote || {};
  const 出 = [];
  // ★空と0は同じに見ます（0円は日報に書かないので）
  const 見る = (鍵, 字) => {
    if (Math.round(cashMinusNum(字) || 0) !== Math.round(cashMinusNum(覚え[鍵]) || 0)) 出.push(鍵);
  };
  const m = Object.keys(手.m || {}).length ? 手.m : ((cashOf(storeId, dateStr) || {}).m || {});
  CASH_MINUS_ROWS.forEach((k) => {
    if (覚え[NIPPOU_LABELS[k]] !== undefined) 見る(NIPPOU_LABELS[k], m[k]);
  });
  Object.keys(覚え).forEach((鍵) => {
    const 切れ = 鍵.split('|');
    if (切れ.length !== 2) return;                     // ★5つの行は写真の読み取りの記録なので、ここでは見ません
    const [名, 大] = 切れ;
    if (大 === 'G' && journal社員の行か(名)) return;    // ★アプリが出す欄です
    if (journal出さない仕入先か(storeId, 名)) return;
    const 持ち = (手.shiire || {})[名] || (手.jinken || {})[名] || {};
    見る(鍵, 持ち[大 === 'F' ? 'f' : 'g']);
  });
  return 出;
}

/** 今の月と前の2か月で、書いた数の覚えとちがっている日（古い順） */
function journal覚えとちがう日たち(storeId) {
  const 出 = [];
  for (let ずれ = -2; ずれ <= 0; ずれ++) {
    const 月初 = new Date(TODAY.y, TODAY.m - 1 + ずれ, 1);
    const ym = `${月初.getFullYear()}-${pad2(月初.getMonth() + 1)}`;
    Object.keys(Store.getMonth(storeId, ym) || {}).sort().forEach((dd) => {
      const dateStr = `${ym}-${pad2(Number(dd))}`;
      if (journal覚えとちがう欄(storeId, dateStr).length) 出.push(dateStr);
    });
  }
  return 出;
}

/**
 * 日報の数と見くらべて、戻す欄を並べます（読むだけ。何も書きません）
 *   res … 日報の「見る」の返事 / 画面 … cash書きかけの写し() / 覚え … 書いた数の覚え
 *   返り … { 欄: [...], 次の覚え }
 */
function journal戻す欄(storeId, res, 画面, 覚え) {
  const 欄 = [];
  const 次の覚え = { ...(覚え || {}) };
  const 空か = (x) => x === null || x === undefined || String(x).trim() === '';
  const 見る = (一つ, 今の字, 日報の字) => {
    const 日報 = cashMinusNum(日報の字);
    if (日報 === null && !空か(日報の字)) return;       // ★読めない字のマスは、空と見なして消してしまわないように
    if (日報) 次の覚え[一つ.鍵] = 日報;
    else delete 次の覚え[一つ.鍵];
    if (Math.round(cashMinusNum(今の字) || 0) === Math.round(日報 || 0)) return;
    欄.push({ ...一つ, 今: 今の字, 日報 });
  };
  const 名から = {};
  CASH_MINUS_ROWS.forEach((k) => { 名から[NIPPOU_LABELS[k]] = k; });
  (res.rows || []).forEach((r) => {
    const k = 名から[r.name];
    if (k) 見る({ 節: 'm', 名: r.name, k, 鍵: r.name }, (画面.m || {})[k], r.before);
  });
  const w = nippouGridSplit(res.grid);
  ['shiire', 'jinken'].forEach((節) => {
    const 見ない = (名) => 節 === 'shiire' && journal出さない仕入先か(storeId, 名);
    const 一つ = (名, c) => ({ 節, 名, 列: c, 大: c.toUpperCase(), 鍵: cashWroteKey(名, c.toUpperCase()) });
    const 見た = {};
    w[節].forEach((r) => {
      if (!String(r.name || '').trim()) return;
      見た[r.name] = true;
      if (見ない(r.name)) return;
      ['f', 'g'].forEach((c) => {
        if (節 === 'jinken' && c === 'g' && journal社員の行か(r.name)) return;   // ★アプリが出す欄です
        見る(一つ(r.name, c), ((画面[節] || {})[r.name] || {})[c], r[c]);
      });
    });
    if (!w[節].length) return;                          // ★日報の行が読めなければ、何も消しません
    // ★日報の行にない名前は、別の日から入ったものです。日報では空として並べます
    Object.keys(画面[節] || {}).forEach((名) => {
      if (見た[名] || 見ない(名)) return;
      ['f', 'g'].forEach((c) => 見る(一つ(名, c), (画面[節][名] || {})[c], null));
    });
  });
  return { 欄, 次の覚え };
}

/**
 * その日の仕入・人件費が、丸ごと別の日の数と同じなら、その日を返します（前後の月まで）
 * ★どの日の数が入ったのかの手がかりです。1つや2つなら、たまたま同じことがあるので8割で見ます
 */
function journal同じ数の日(storeId, dateStr) {
  const 数たち = (手) => {
    const 出 = {};
    ['shiire', 'jinken'].forEach((節) => Object.keys(手[節] || {}).forEach((名) => ['f', 'g'].forEach((c) => {
      if (節 === 'jinken' && c === 'g' && journal社員の行か(名)) return;
      const n = cashMinusNum((手[節][名] || {})[c]);
      if (n) 出[`${節}|${名}|${c}`] = n;
    })));
    return 出;
  };
  const 今 = 数たち(cashHandOf(storeId, dateStr));
  const 鍵 = Object.keys(今);
  const 要る = Math.max(2, Math.ceil(鍵.length * 0.8));
  const [y, m] = dateStr.split('-').map(Number);
  let 一番 = { 日: '', 同じ: 0 };
  [-1, 0, 1].forEach((ずれ) => {
    const 月初 = new Date(y, m - 1 + ずれ, 1);
    const ym = `${月初.getFullYear()}-${pad2(月初.getMonth() + 1)}`;
    Object.keys(Store.getMonth(storeId, ym) || {}).forEach((dd) => {
      const 相手の日 = `${ym}-${pad2(Number(dd))}`;
      if (相手の日 === dateStr) return;
      const 相手 = 数たち(cashHandOf(storeId, 相手の日));
      const 同じ = 鍵.filter((k) => 相手[k] === 今[k]).length;
      if (同じ > 一番.同じ) 一番 = { 日: 相手の日, 同じ };
    });
  });
  return 一番.同じ >= 要る ? 一番.日 : '';
}

/** 戻す欄を、確かめの文にします */
function journal戻す文(欄, 同じ日) {
  const 額 = (x) => {
    const n = cashMinusNum(x);
    return n === null ? '空' : n.toLocaleString('ja-JP');
  };
  const 出せる数 = 12;
  const 行 = 欄.slice(0, 出せる数).map((x) => `${x.節 === 'm' ? x.名 : `${x.名}（${x.大}）`}：${額(x.今)} → ${額(x.日報)}`);
  if (欄.length > 出せる数) 行.push(`他 ${欄.length - 出せる数}か所`);
  const 手がかり = 同じ日 ? `★いまの数は ${Number(同じ日.slice(5, 7))}/${Number(同じ日.slice(8))} の数と同じです\n` : '';
  /* ★「空 → 数」は、アプリで空にした欄のこともあります（2026-11-04）。わざと空にしたのなら、戻すと
       まちがった数がアプリに戻ります。そのときは書き直せば日報からも消えます（journal消す欄） */
  const 空から = 欄.some((x) => cashMinusNum(x.今) === null && cashMinusNum(x.日報) !== null);
  const 注意 = 空から ? '\n\n★「空 → 数」の欄は、アプリで空にした欄です。わざと空にしたのなら、戻さずに'
    + '「ジャーナルの5つを日報に書く」を押してください（日報からも消えます）' : '';
  return `${手がかり}いま → 日報\n${行.join('\n')}\n\n日報は書きかえません。アプリの欄だけを戻します${注意}`;
}

let journal戻し中 = false;

/** 「日報の数に戻す」を押したとき */
async function journal日報の数に戻す() {
  if (journal戻し中) return;
  const 店 = state.storeId;
  const dateStr = ymd(state.y, state.m, state.d);
  const 開いた鍵 = cashEdit.key;
  const 先 = nippouいまの先();
  const 先の知らせ = (t, k) => setNippouMsg(t, k, 先);
  const 移った = () => cashEdit.key !== 開いた鍵 || state.storeId !== 店;
  const test = nippouTestFor(店);
  const folder = test ? '' : NippouFolders.get(店);
  if (!test && !folder) { 先の知らせ('日報フォルダが登録されていません', 'warn'); return; }
  const values = {};
  CASH_MINUS_ROWS.forEach((k) => { values[NIPPOU_LABELS[k]] = 0; });

  journal戻し中 = true;
  nippou待ち('日報の数を読んでいます…', 先);
  try {
    const res = await Sync.ask('nippouWrite',
      { mode: '見る', file: test, folder, day: dateStr, values, extra: [], calc: {} }, { ms: ASK_上限.日報, hedge: true });
    if (移った()) return;                 // ★別の日の欄に、この日の数を入れないように
    if (!res.grid) { 先の知らせ(res.error || '日報を開けませんでした', 'warn'); return; }
    if (nippou版を覚える(res) !== NIPPOU_GAS_VERSION) { nippouGasOk(res); return; }

    const { 欄, 次の覚え } = journal戻す欄(店, res, cash書きかけの写し(), cashWroteOf(店, dateStr));
    if (!欄.length) {
      cash書きかけを残す(店, dateStr, cashEdit.元 || {}, cash書きかけの写し(), { wrote: 次の覚え });
      render();
      先の知らせ('アプリの数は、日報と同じでした', 'ok');
      return;
    }
    先の知らせ('');                       // ★読み終えたので、秒数を止めます
    const ok = await askConfirm({
      item: `${state.m}/${state.d} の数を、日報の数に戻します`,
      message: journal戻す文(欄, journal同じ数の日(店, dateStr)),
      okLabel: '日報の数に戻す',
    });
    if (移った()) return;
    if (!ok) { 先の知らせ('戻しませんでした', ''); return; }

    const 前 = cash書きかけの写し();
    欄.forEach((x) => {
      if (x.節 === 'm') {
        if (x.日報 === null) delete cashEdit.m[x.k];
        else cashEdit.m[x.k] = String(x.日報);
        return;
      }
      if (x.日報 === null) {
        if (cashEdit[x.節][x.名]) delete cashEdit[x.節][x.名][x.列];
        return;
      }
      if (!cashEdit[x.節][x.名]) cashEdit[x.節][x.名] = {};
      cashEdit[x.節][x.名][x.列] = String(x.日報);
    });
    cash書きかけを残す(店, dateStr, cashEdit.元 || {}, cash書きかけの写し(), {
      wrote: 次の覚え,
      戻す前: { at: new Date().toISOString(), m: 前.m, shiire: 前.shiire, jinken: 前.jinken },
    });
    render();
    先の知らせ(`日報の数に戻しました（${欄.length}か所）`, 'ok');
  } catch (e) {
    先の知らせ(String(e && e.message || e), 'warn');
  } finally {
    journal戻し中 = false;
  }
}

/** 月の一覧の上に、書いた数とちがっている日を並べます（押すとその日を開きます） */
function journalちがう日を出す() {
  let 箱 = document.getElementById('cashDiffDays');
  const 日たち = JOURNAL_STORES.includes(state.storeId) ? journal覚えとちがう日たち(state.storeId) : [];
  if (!日たち.length) { if (箱) 箱.remove(); return; }
  if (!箱) {
    箱 = document.createElement('div');
    箱.id = 'cashDiffDays';
    el.cashList.parentNode.insertBefore(箱, el.cashList);
  }
  箱.style.cssText = 'margin:0 0 10px;padding:10px 12px;border:2px solid var(--ng);border-radius:12px;'
    + 'background:var(--surface);background:color-mix(in srgb,var(--ng) 10%,var(--surface));line-height:1.5';
  箱.innerHTML = '<div style="font-weight:800;color:var(--ng)">★日報に書いた数とちがう日があります</div>'
    + '<div style="font-size:13px;color:var(--text-sub);margin-bottom:6px">押すとその日を開きます</div>';
  日たち.forEach((dateStr) => {
    const [y, m, d] = dateStr.split('-').map(Number);
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn btn--small';
    b.style.margin = '0 6px 6px 0';
    b.textContent = `${m}/${d}`;
    b.addEventListener('click', () => {
      state.y = y; state.m = m; state.d = d;
      cashTab = 'day';
      writeHash();
      render();
      const 枠 = document.getElementById('cashWroteStatus');
      if (枠) 枠.scrollIntoView({ block: 'center' });
    });
    箱.appendChild(b);
  });
}

/** その日を開いたとき、1回だけ静かに読みにいきます */
function cashPullAuto() {
  const key = `${state.storeId}/${ymd(state.y, state.m, state.d)}`;
  if (cashPulled[key]) return;
  if (!Object.keys(cashWroteOf(state.storeId, ymd(state.y, state.m, state.d))).length) return;
  if (!Sync.enabled || !Sync.enabled() || !Sync.pin()) return;
  const test = nippouTestFor(state.storeId);
  if (!test && !NippouFolders.get(state.storeId)) return;
  cashPulled[key] = true;
  cashPullFromNippou(true);
}

/** その日の現金売上の記録（なければ null） */
function cashOf(storeId, dateStr) {
  const v = (Store.getDay(storeId, dateStr).items || {})[CASH_ITEM];
  return v && v.value && typeof v.value === 'object' ? v.value : null;
}

/** いま見ている週（月曜）。まだ決めていなければ、選んでいる日の週にします */
function cashWeekNow() {
  if (!cashWeek) cashWeek = cashWeekStart(state.y, state.m, state.d);
  return cashWeek;
}

/** 数字だけ取り出す（全角で入れても通ります。空なら null） */
function cashYen(text) {
  const t = toHalfWidthNumber(String(text || '')).replace(/[^\d-]/g, '');
  if (t === '') return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

function cashText(n) {
  return n === null || n === undefined ? '' : Number(n).toLocaleString('ja-JP');
}

/**
 * 数でも計算式でも、そのまま人に見せます
 *
 * ★確かめの画面で使います。計算式のときは「=1000+2000（6,000）」と、
 *   式と答えの両方を出します。答えだけだと内わけが見えず、
 *   式だけだと合っているか確かめられないためです。
 */
function cashShow(v) {
  if (v === null || v === undefined || v === '') return '';
  if (typeof v === 'number') return cashText(v);
  const s = String(v);
  if (!cashIsFormula(s)) return s;
  const n = cashMinusNum(s);
  return n === null ? s : `${cashFormulaPlain(s)}（${n.toLocaleString('ja-JP')}）`;
}

function renderCash() {
  const dateStr = ymd(state.y, state.m, state.d);
  const key = `${state.storeId}/${dateStr}`;
  const saved = cashOf(state.storeId, dateStr);

  // 日を移ったら、打ちかけの内容は持ち越しません
  if (cashEdit.key !== key) {
    cashHand待ちを書く();        // ★前の日の打ちたての数を、先に残します
    cashEdit.key = key;
    cashEdit.photo = saved ? (saved.photo || '') : '';
    // ★Cloudflare に預けて、まだ fileId が分かっていない写真の印（2026-09-19・J1）
    cashEdit.photoJob = saved && !saved.photo ? (saved.photoJob || '') : '';
    cashEdit.via = '';
    cashEdit.ocr = saved ? (saved.ocr === undefined ? null : saved.ocr) : null;
    cashEdit.how = '';
    cashEdit.busy = false;
    cashEdit.text = '';
    cashEdit.pending = '';
    cashEdit.ms = 0;
    cashEdit.saveMs = 0;
    cashEdit.size = 0;
    cashEdit.keepMs = 0;
    cashEdit.keepError = '';
    cashEdit.聞き直した = 0;
    // ジャーナルから読めた5つと、手で入れる引き算の分
    cashEdit.j = (saved && saved.j) ? { ...saved.j } : null;
    // ★記録ずみならその中身を、まだなら書きかけを出します。
    //   書きかけは「入れたけれど、まだ記録していない」分です
    const 書きかけ = cashHandOf(state.storeId, dateStr);
    // ★書きかけがあれば、そちらを出します。
    //   記録した中身を先に見ていたころは、**記録したあとに直しても
    //   次に開くと元に戻って**いました。書きかけの方が新しいので、こちらが正です。
    //   （書きかけがない古い日は、記録した中身から出します）
    cashEdit.m = (書きかけ.m && Object.keys(書きかけ.m).length)
      ? { ...書きかけ.m }
      : { ...((saved && saved.m) || {}) };
    cashEdit.shiire = { ...(書きかけ.shiire || {}) };
    cashEdit.jinken = { ...(書きかけ.jinken || {}) };
    // ★手で直した数。書きかけが新しいので、あればそちらを出します（記録した中身は h）
    cashEdit.手 = 書きかけ.j手 !== undefined
      ? { ...書きかけ.j手 }
      : { ...((saved && saved.h) || {}) };
    cashEdit.元 = cash書きかけの写し();   // ★開いたときの中身。あとで「自分が変えた欄」を見分けます
    cashEdit.checks = [];
    cashEdit.sure = saved && saved.j ? Object.keys(saved.j).reduce((o, k) => { o[k] = true; return o; }, {}) : {};
    cashEdit.jok = !!(saved && saved.j);
    cashEdit.jwhy = '';
    cashUnlocked = false;
    el.cashOcrLink.classList.add('is-hidden');
    el.cashSales.value = saved ? cashText(saved.sales) : '';
    // ★記録した人が残っていればその人。まだなら空のままにします。
    //   クローズの担当者を先に入れていましたが、クローズをやった人と
    //   ジャーナルを記録する人がちがう日があるので、入れないようにしました
    //   （先に入っていると、そのまま押してしまいます）
    fillStaffOptions(el.cashStaff, (saved && saved.by) || '');
    // ★16px 未満だと、iOS が触ったときに画面を勝手に拡大します。
    //   .staff-row__select はクローズの担当者欄でも使う共通の見た目（本部のもの）なので、
    //   そちらは触らず、ジャーナルのこの1つだけを大きくします
    el.cashStaff.style.fontSize = '16px';
    setCashMsg('');
    showCashPhoto();

    /* ★読んでいる間に別の日を開いていた分が預けてあれば、ここで出します。
         （2026-09-12、バグるで前の日の数字が日報に入った件の後始末。
           くわしくは `cashReadPhoto` の頭に書いてあります） */
    const 預かり = cashYomiMachi[key];
    if (預かり) {
      delete cashYomiMachi[key];
      const got = cashYomiApply(預かり);
      if (got.how === 'read') el.cashSales.value = cashText(got.yen);
      else if (got.how === 'none') el.cashSales.value = '0';
      setCashMsg('さきほど読み取った分です。紙と見くらべてください', 'ok');
      showCashPhoto();
    }
  } else {
    cash他の端末の分を映す(state.storeId, dateStr);   // ★同期で届いた分を、変えていない欄に映します
  }

  el.cashTabDay.classList.toggle('is-on', cashTab === 'day');
  el.cashTabWeek.classList.toggle('is-on', cashTab === 'week');
  el.cashPaneDay.classList.toggle('is-hidden', cashTab !== 'day');
  el.cashPaneWeek.classList.toggle('is-hidden', cashTab !== 'week');

  el.cashDate.textContent = `${state.m}/${state.d}（${DOW[new Date(state.y, state.m - 1, state.d).getDay()]}）`;
  el.cashTakeText.textContent = (cashEdit.photo || cashEdit.pending || cashEdit.photoJob) ? '📷 撮り直す' : '📷 ジャーナルを撮る';

  // 記録が済んでいる日は、ボタンを「✓ 記録済み」に入れかえます
  const done = !!saved && !cashUnlocked;
  el.cashDone.classList.toggle('is-hidden', !done);
  el.cashSave.classList.toggle('is-hidden', done);
  el.cashRedo.classList.toggle('is-hidden', !done);
  el.cashSales.readOnly = done;
  el.cashStaff.disabled = done;

  if (saved && saved.at) {
    const t = new Date(saved.at);
    el.cashWho.textContent = `${t.getMonth() + 1}/${t.getDate()} `
      + `${pad2(t.getHours())}:${pad2(t.getMinutes())}`
      + (saved.by ? `　${saved.by}` : '');
  } else {
    el.cashWho.textContent = '';
  }

  renderNippouBox(done);
  renderKabusoku();          // ★レジ金の過不足（「ジャーナルの5つを日報に書く」の上。アプリに残すだけ）
  journal担当者を置く();      // ★担当者の欄は、レジ金の過不足のすぐ下（2026-10-13）
  journal記録の箱を整える(done);   // ★「記録する」は出しません。記録は「ジャーナルの5つを日報に書く」から（2026-10-13）
  renderTaishoLine();        // ★大将へのLINEをコピー（バグるだけ。現金売上の箱と「この月の現金売上」の間）
  renderCashList();
  renderCashWeek();
  日報の待ちを出す();        // ★預けた日報の書き込みが途中なら、知らせます（J2）
}

/* ------------------------------------------------------------
 *  レジ金の過不足（ko-dai さんの指示・2026-10-01）
 *
 *  「レジ金の過不足が出たときに入力する欄を作成してください。5つを日報に書くボタンの上に
 *    〇〇円多い/不足（多いか不足かボタンで選択する）」
 *  ★**アプリに残すだけ**です。日報には書きません（ko-dai さんの決め）。その月と1週間の一覧にも出します。
 *  ★置き場・読み方は js/config.js（CASH_KABUSOKU・journal過不足・journal過不足を読む）。
 *  ★欄は日報の箱（cashNippouBox）の中、「ジャーナルの5つを日報に書く」の上に1回だけ作って差し込みます
 *    （index.html は本部のファイル）。合計が合わないときの赤い札（#cashNippouStop）よりも上です。
 *  ★「記録する」で固めません。過不足はあとから分かることもあるので、いつでも直せます。
 *  ★打っているあいだは、少し待ってから残します（打った**そのとき**の店舗・日・中身を控えます。cashHandSave と同じ考え）。
 *    向きを選んでいないなど、残せないときは残さずに赤い字でわけを出します（前に残した数はそのまま）。
 * ---------------------------------------------------------- */
const 過不足の編集 = { key: '', 文: '', 向き: '', 元: null };
let 過不足のタイマー = null;

/** 打っている中身を、その日の記録に残します（残せなければ何もしません） */
function journal過不足を残す(storeId, dateStr, 文, 向き) {
  const 読み = journal過不足を読む(文, 向き);
  if (読み.なぜ) return false;
  const 今 = journal過不足(storeId, dateStr);
  if (JSON.stringify(今) === JSON.stringify(読み.値)) return true;   // 同じなら書きません（同期を増やさない）
  Store.setItem(storeId, dateStr, CASH_KABUSOKU, { value: 読み.値 });
  return true;
}

function 過不足を残す(now) {
  // ★打ったそのときの店舗・日・中身を控えます（待つあいだに別の日を開いても、よその日に入れない）
  const storeId = state.storeId;
  const dateStr = ymd(state.y, state.m, state.d);
  const 文 = 過不足の編集.文;
  const 向き = 過不足の編集.向き;
  const put = () => {
    過不足のタイマー = null;
    if (journal過不足を残す(storeId, dateStr, 文, 向き) && `${storeId}/${dateStr}` === 過不足の編集.key) {
      過不足の編集.元 = journal過不足(storeId, dateStr);
    }
    if (state.storeId === storeId && ymd(state.y, state.m, state.d) === dateStr) {
      renderKabusoku();
      renderCashList();
      renderCashWeek();
    }
  };
  if (過不足のタイマー) clearTimeout(過不足のタイマー);
  if (now) put();
  else 過不足のタイマー = setTimeout(put, 700);
}

function renderKabusoku() {
  if (!el.cashToNippou || !el.cashToNippou.parentNode) return;
  if (!el.cashKabusoku) {
    const box = document.createElement('div');
    box.id = 'cashKabusoku';
    box.style.cssText = 'margin:14px 0 12px;padding-top:12px;border-top:1px solid var(--line-2)';
    box.innerHTML = `
      <label for="cashKabusokuYen" style="display:block;margin:0 0 8px;font-size:13.5px;font-weight:700">レジ金の過不足</label>
      <div style="display:flex;align-items:center;gap:6px">
        <input type="text" inputmode="numeric" autocomplete="off" id="cashKabusokuYen" class="cash-line__input"
               style="flex:1 1 auto;width:auto;min-width:0;font-size:18px" placeholder="0">
        <span class="cash-line__unit">円</span>
        ${JOURNAL_過不足の向き.map((向き) => `<button type="button" class="btn" data-kabusoku="${向き}" aria-pressed="false"
               style="flex:0 0 auto;white-space:nowrap;min-height:44px;padding:8px 14px;font-weight:800">${向き}</button>`).join('')}
      </div>
      <p data-kabusoku-note style="margin:7px 0 0;font-size:12px;line-height:1.5;color:var(--text-sub)"></p>`;
    const input = box.querySelector('input');
    input.addEventListener('input', () => {
      過不足の編集.文 = input.value;
      過不足を残す(false);
      renderKabusoku();
    });
    // 欄から離れたら、待たずにその場で残します
    input.addEventListener('blur', () => { 過不足の編集.文 = input.value; 過不足を残す(true); });
    calcPadBind(input);       // ★自前のテンキーを出します（すぐ上の出前館などの欄と同じ）
    box.addEventListener('click', (e) => {
      const b = e.target && e.target.closest ? e.target.closest('[data-kabusoku]') : null;
      if (!b) return;
      過不足の編集.文 = input.value;
      過不足の編集.向き = b.dataset.kabusoku;
      過不足を残す(true);
    });
    el.cashKabusoku = box;
  }
  // ★「ジャーナルの5つを日報に書く」の上。札（書けないわけ）があれば、その上に置きます。
  //   担当者の欄がこの箱に来ていれば、さらにその上です（並びは 過不足 → 担当者 → 札 → ボタン）
  const 次 = journal担当者は日報の箱か() || document.getElementById('cashNippouStop') || el.cashToNippou;
  if (el.cashKabusoku.nextElementSibling !== 次 && 次.parentNode) 次.parentNode.insertBefore(el.cashKabusoku, 次);

  const storeId = state.storeId;
  const dateStr = ymd(state.y, state.m, state.d);
  const key = `${storeId}/${dateStr}`;
  const 今 = journal過不足(storeId, dateStr);
  const input = el.cashKabusoku.querySelector('input');
  const 打っている = (typeof cashTyping === 'function' && cashTyping(input)) || document.activeElement === input;
  /* ★日を移ったとき・よその端末で直されたとき（打っていなければ）は、残っている中身を出し直します */
  if (過不足の編集.key !== key
      || (!打っている && JSON.stringify(今) !== JSON.stringify(過不足の編集.元))) {
    過不足の編集.key = key;
    過不足の編集.文 = 今 ? String(今.円) : '';
    過不足の編集.向き = 今 ? 今.向き : '';
    過不足の編集.元 = 今;
    input.value = 過不足の編集.文;
  }
  el.cashKabusoku.querySelectorAll('[data-kabusoku]').forEach((b) => {
    const on = b.dataset.kabusoku === 過不足の編集.向き;
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.style.background = on ? 'var(--store, var(--accent))' : '';
    b.style.borderColor = on ? 'var(--store, var(--accent))' : '';
    b.style.color = on ? '#fff' : '';
  });
  const 読み = journal過不足を読む(過不足の編集.文, 過不足の編集.向き);
  const 注 = el.cashKabusoku.querySelector('[data-kabusoku-note]');
  if (読み.なぜ) {
    注.style.color = 'var(--ng)';
    注.textContent = `★${読み.なぜ}（まだ残していません${今 ? `。いま残っているのは「${journal過不足の文(今)}」` : ''}）`;
  } else if (今) {
    注.style.color = 'var(--text-sub)';
    注.textContent = `「${journal過不足の文(今)}」として残しています（日報には書きません）`;
  } else {
    注.style.color = 'var(--text-sub)';
    注.textContent = '過不足が出た日だけ入れてください（アプリに残すだけで、日報には書きません）';
  }
}

/** 一覧の金額の下に出す「◯◯円多い／不足」（なければ ''） */
function journal過不足の印(v) {
  if (!v) return '';
  const 色 = v.向き === '不足' ? 'is-ng' : '';
  const 多い色 = v.向き === '多い' ? ';color:color-mix(in srgb, var(--accent) 85%, var(--text));font-weight:700' : '';
  return `<span class="cash-item__mark ${色}" style="display:block;font-size:11.5px;line-height:1.3${多い色}">${journal過不足の文(v)}</span>`;
}

/* ------------------------------------------------------------
 *  記録は「ジャーナルの5つを日報に書く」から（ko-dai さんの指示・2026-10-13）
 *
 *  「現金売上の記録するボタンを非表示。アプリ内の現金売上の数字の保存も日報への書き込みも
 *    全てジャーナルの5つを日報に書き込むボタンから行う」
 *  「担当者の選択ボタンをレジ金の過不足の下に移動」
 *  「写真が読み取れなかったり、数字が合わなかったら日報に書き込むボタンを押せない仕様にして、
 *    読み取りエラーにすぐ気付けるように」
 *
 *  ★前は、読み取りが通らない日でも「記録する」だけは押せました。押すと「記録済み」になり、
 *    日報に書いていないことに気づかないまま終われました。それで「記録する」をなくします。
 *  ★記録そのもの（saveCash）は前と同じ中身です。「ジャーナルの5つを日報に書く」が、
 *    前から「① 現金売上を記録 → ② 日報に書く」の順でやっています（nippouSendNow）。
 *  ★入れ物（index.html）は本部のものなので、動かす・隠すは、ここ（描くとき）でやります。
 *  ★日報に書かない店舗（JOURNAL_STORES にない店）は、前のままです（今は6店舗とも入っています）。
 * ---------------------------------------------------------- */

/** 担当者の欄の行（ラベルと選ぶ欄のひとまとまり） */
function journal担当者の行() {
  return el.cashStaff && el.cashStaff.closest ? el.cashStaff.closest('.cash-line') : null;
}

/** 担当者の行が「日報に入れる」の箱に来ていれば、その行（来ていなければ null） */
function journal担当者は日報の箱か() {
  const 行 = journal担当者の行();
  return 行 && el.cashToNippou && 行.parentNode === el.cashToNippou.parentNode ? 行 : null;
}

let journal担当者の元 = null;   // 入れ物（index.html）での元の場所。日報に書かない店舗では、ここへ戻します

/**
 * 担当者の欄を、レジ金の過不足のすぐ下に置きます
 *
 * ★並びは 過不足 → 担当者 → 札（書けないわけ）→「ジャーナルの5つを日報に書く」。
 *   もうその並びなら動かしません（動かすと、選んでいる途中の欄から指が外れます）。
 */
function journal担当者を置く() {
  const 行 = journal担当者の行();
  if (!行 || !el.cashToNippou || !el.cashToNippou.parentNode) return;
  if (!journal担当者の元) journal担当者の元 = { 親: 行.parentNode, 次: 行.nextElementSibling };
  if (!JOURNAL_STORES.includes(state.storeId)) {
    const 元 = journal担当者の元;
    if (行.parentNode !== 元.親) {
      元.親.insertBefore(行, 元.次 && 元.次.parentNode === 元.親 ? 元.次 : 元.親.firstChild);
    }
    return;
  }
  const 次 = document.getElementById('cashNippouStop') || el.cashToNippou;
  if (行.parentNode !== 次.parentNode || 行.nextElementSibling !== 次) 次.parentNode.insertBefore(行, 次);
}

/**
 * 現金売上の箱：「記録する」は出しません（日報に書く店舗では）
 *
 * ★is-hidden の付け外しは、あちこち（撮り直したとき・記録し直すとき）でやっています。
 *   そこを1つずつ直す代わりに、ここで見た目（display）を止めます。付け外しがあっても出ません。
 * ★ボタンがあった場所に、どこから記録するのかを一言出します（前の流れに慣れた人が探すため）。
 *   記録が済んだ日は「✓ 記録済み」が出るので、出しません。
 */
function journal記録の箱を整える(done) {
  if (!el.cashSave) return;
  const on = JOURNAL_STORES.includes(state.storeId);
  el.cashSave.style.display = on ? 'none' : '';
  // ★「記録し直す」は、記録が済んだ日だけ出します。is-hidden を付けても、見た目の決まり
  //   （.cash-box .linkbtn の display:block）の方が強く、記録していない日にも出ていました
  if (el.cashRedo) el.cashRedo.style.display = (on && !done) ? 'none' : '';
  let 注 = document.getElementById('cashSaveNote');
  if (!on || done) { if (注) 注.style.display = 'none'; return; }
  if (!注) {
    注 = document.createElement('p');
    注.id = 'cashSaveNote';
    注.style.cssText = 'margin:2px 0 0;font-size:12.5px;line-height:1.6;color:var(--text-sub)';
    注.textContent = '上の「ジャーナルの5つを日報に書く」を押すと、現金売上も一緒に記録されます';
    if (el.cashSave.parentNode) el.cashSave.parentNode.insertBefore(注, el.cashSave);
  }
  注.style.display = '';
}

/**
 * 「ジャーナルの5つを日報に書く」を押せないわけ（押せるなら null）
 *
 * 返り: { 色: '赤' | '灰', 種, 行: [頭, …下] }
 *   灰 … まだ撮っていない・読み取っている途中（まちがいではありません）
 *   赤 … 読み取れていない・支払いの合計が税込売上と合わない（★ここで気づいてもらいます）
 *
 * ★ボタンを出すか・押した瞬間に止めるか・札に何を書くかを、ここ1か所で決めます
 *   （ボタンだけ隠して、押した先で止め忘れる、を作らないため）。
 * ★読み取っている途中は、前の読み取りの数が残っていても書かせません（撮り直しの途中で、前の数を書かないように）。
 */
function journal書けないわけ(storeId) {
  if (cashEdit.busy) {
    return { 色: '灰', 種: '読み取り中', 行: ['写真を読み取っています。終わると、ここに書くボタンが出ます'] };
  }
  const 写真 = !!(cashEdit.pending || cashEdit.photo || cashEdit.photoJob);
  if (!cashEdit.j && !journal手あり() && !写真) {
    // ★写真がなくても、上の表に紙の数を全部打てば書けます（ko-dai さん・2026-11-30）
    return { 色: '灰', 種: '写真まだ', 行: ['ジャーナルの写真を撮るか、上の表に紙の数を打つと、ここに「ジャーナルの5つを日報に書く」が出ます'] };
  }
  if (!journal書ける(storeId)) {
    // ★まだ入っていない欄の名前を出します（全部手で打つ日に、どこが足りないか分かるように。2026-11-30）
    const 要る = JOURNAL_要る[journalFormatOf(storeId)] || [];
    const 足りない = journal行の数(storeId).filter((x) => 要る.indexOf(x.もと) >= 0 && x.紙 === null).map((x) => x.row.name);
    return {
      色: '赤', 種: '読めない',
      行: [写真 || cashEdit.j ? '★ジャーナルを読み取れていないので、日報に書けません' : '★まだ日報に書けません：上の表に、紙の数を打ってください',
        cashEdit.jwhy || '',
        足りない.length ? `入っていない欄：${足りない.join('・')}` : '',
        `写真を${写真 || cashEdit.j ? '撮り直す' : '撮る'}か、紙を見て、上の表の左の欄に数を打ってください`].filter(Boolean),
    };
  }
  const 合 = journal支払の合計(storeId);
  if (!合.ok) return { 色: '赤', 種: '合計', 行: journal合計の文(合), 合 };
  return null;
}

/* ------------------------------------------------------------
 *  日報に書けているか（ko-dai さんの指示・2026-10-22）
 *
 *  「仕入れ明細、人件費、ジャーナル写真の項目が全て日報に書けているか分かるような表示を
 *    ジャーナルの5つを日報に書くボタンの近くに」
 *
 *  ★見くらべるのは「いまアプリに入っている数（日報に送ることになる数）」と
 *    「アプリが日報に書けた数の覚え（書きかけの wrote）」です。
 *    送る数は、書くときと同じ部品（nippouPartData・cashGridSend）から取ります（2か所に決まりを持たない）。
 *  ★日報を手で直した数は、その日を開いたときに取り込むので（cashPullFromNippou）、覚えもそれにそろいます。
 *  ★預けた頼み（J2）がまだ答えを待っているときは「書いている途中」と出します。
 * ---------------------------------------------------------- */
const JOURNAL_書けた具合の区分 = [
  { 種: 'journal', 名: 'ジャーナル（写真の項目）' },
  { 種: 'delivery', 名: '出前館・ウーバー・ロケットナウ', なければ出さない: true },
  { 種: 'shiire', 名: '仕入明細' },
  { 種: 'jinken', 名: '人件費' },
];

/** その区分で、いま日報に送ることになる数（覚え書きと同じ鍵 → 数）。計算できない式は入れません */
function journal送る数(種) {
  const 出 = {};
  if (種 === 'shiire' || 種 === 'jinken') {
    cashGridSend(種).forEach((x) => {
      const n = cashMinusNum(x.value);
      if (n !== null) 出[cashWroteKey(x.name, x.col)] = n;
    });
    return 出;
  }
  const d = nippouPartData(種);
  Object.keys(d.values || {}).forEach((名) => {
    const n = cashMinusNum(d.values[名]);
    if (n !== null) 出[名] = n;
  });
  Object.keys(d.calc || {}).forEach((名) => {
    const b = d.calc[名] && d.calc[名].base;
    if (typeof b === 'number' && Number.isFinite(b)) 出[名] = Math.round(b);
  });
  return 出;
}

/** 仕入明細の行か、人件費の行か（日報のE列の並びで見ます。分からなければ null） */
function journal仕入か人件費か(名) {
  const w = cashGridNow();
  if (w && (w.jinken || []).some((r) => r.name === 名)) return 'jinken';
  if (w && (w.shiire || []).some((r) => r.name === 名)) return 'shiire';
  if (cashEdit.jinken && cashEdit.jinken[名]) return 'jinken';
  if (cashEdit.shiire && cashEdit.shiire[名]) return 'shiire';
  return null;
}

/**
 * アプリが前に日報へ書いた欄で、いまは空にしてある欄（ko-dai さん・2026-11-04）
 *
 *   返り … [{ name, col, 前, 鍵 }]（col は仕入・人件費だけ 'F'／'G'。A列の行は ''。前 ＝ アプリが前に書いた数）
 *
 * ★「ウーバークレジットに打って書いたあと、まちがいに気づいて出前館クレジットに打ち直し、ウーバーは空にして
 *   書き直したら、日報でも空になるか」→ なりませんでした。空の欄（と0）は日報に書きにいかないためです。
 *   クレジットの行は「−ウーバー」の式なので、残った数の分だけクレジットが少なくなり、
 *   当日総合計は合ったままなので、書いたあとの確かめも「日報に書けているか」の一覧も黙っていました。
 * ★ここで並べた欄は、書くときに req.消す で頼みます。GAS は日報のマスが「前」のままなら空にし、
 *   ちがえば（人が日報で直した）食いちがいとして聞きます（gas/日報に書く.gs）。**人が打った数は黙って消しません。**
 * ★「空」の見方
 *     デリバリー     … 空か 0（0 は日報に書かない決まり）
 *     仕入・人件費   … 空（0 と打てば 0 を書くので、ここには入りません）
 *     ジャーナルの行 … 紙の数が 0（書かない決まり）か、手で入れる行（ポイント・商品券）が空。
 *                      ★読み取りが確かでない（—）だけの行は入れません（数が分からないので、消しません）
 * ★社員の金額（アプリが出す欄）と、出していない仕入先は見ません
 * ★開いている日の画面（cashEdit）で見ます
 */
function journal消す欄(storeId, dateStr, 組) {
  const 覚え = cashWroteOf(storeId, dateStr);
  const 出 = [];
  // ★空の欄しか並べないので、今回書く欄とは重なりません（デリバリーの 0 を区分のボタンで書くときだけ重なり、そのときは GAS で書く方が勝ちます）
  const 足す = (鍵, name, col) => {
    const 前 = 覚え[鍵];
    if (typeof 前 !== 'number' || !Number.isFinite(前) || Math.round(前) === 0) return;
    出.push({ name, col: col || '', 前, 鍵 });
  };
  const 空 = (v) => v === undefined || v === null || String(v).trim() === '';
  if (組.indexOf('journal') >= 0) {
    journal行の数(storeId).forEach((x) => {
      const 名 = NIPPOU_LABELS[x.row.key];
      if (x.書かない || (x.row.手 && x.紙 === null)) 足す(名, 名);
    });
  }
  if (組.indexOf('delivery') >= 0) {
    CASH_MINUS_ROWS.forEach((k) => {
      const v = (cashEdit.m || {})[k];
      if (空(v) || cashMinusNum(v) === 0) 足す(NIPPOU_LABELS[k], NIPPOU_LABELS[k]);
    });
  }
  Object.keys(覚え).forEach((鍵) => {
    const 切れ = 鍵.split('|');
    if (切れ.length !== 2) return;
    const [名, 大] = 切れ;
    const 節 = journal仕入か人件費か(名);
    if (!節 || 組.indexOf(節) < 0) return;
    // ★社員の金額（アプリが出す欄）と、出していない仕入先は見ません
    if ((大 === 'G' && journal社員の行か(名)) || journal出さない仕入先か(storeId, 名)) return;
    const 持ち = ((cashEdit[節] || {})[名]) || {};
    if (空(持ち[大 === 'F' ? 'f' : 'g'])) 足す(鍵, 名, 大);
  });
  return 出;
}

/** 消す欄を、GAS に渡す形にします（鍵は落とします） */
function journal消す頼み(消す) {
  return (消す || []).map((x) => ({ name: x.name, col: x.col || '', 前: x.前 }));
}

/** 日報から消した欄・消せなかった欄の一言（なければ空） */
function 消した文(r) {
  const 消した = ((r && r.消した) || []).map((x) => (x.col ? `${x.name}（${x.col}）` : x.name));
  const 消さない = (r && r.消さない) || [];
  return (消した.length ? `　日報から消しました：${消した.join('・')}` : '')
    + (消さない.length ? `　★日報から消せませんでした：${消さない.join('・')}（日報を開いて確かめてください）` : '');
}

/** 控えの手で入れた数と、今の数がちがうか（控えのあとで直したか） */
function cash控えは古いか(job) {
  const 今 = { ...journal送る数('delivery'), ...journal送る数('shiire'), ...journal送る数('jinken') };
  const 控え = {};
  CASH_MINUS_ROWS.forEach((k) => {
    const n = cashMinusNum((job.values || {})[NIPPOU_LABELS[k]]);
    if (n !== null) 控え[NIPPOU_LABELS[k]] = n;
  });
  (job.extra || []).forEach((x) => {
    const n = cashMinusNum(x.value);
    if (n !== null) 控え[cashWroteKey(x.name, x.col)] = n;
  });
  return Object.keys(控え).some((k) => 今[k] !== 控え[k]);
}

/** 覚え書きの鍵を、人が読む名前にします（'あ食品|G' → 'あ食品'） */
function journal鍵の名(鍵) { return String(鍵).split('|')[0]; }

/**
 * 区分ごとの「書けているか」
 *
 *   返り: [{ 種, 名, 様: 'ok' | 'まだ' | 'ちがう' | '途中' | '失敗' | 'なし' | '休み', 数, 名たち: [...], 文 }]
 *   ★様が 'まだ'・'ちがう'・'失敗' のものが「日報に書けていない」です（赤で出します）
 */
function journal書けた具合(storeId, dateStr) {
  const 覚え = cashWroteOf(storeId, dateStr);
  const hit = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  const 休み = !!hit && Closed.isClosed(storeId, Number(hit[1]), Number(hit[2]), Number(hit[3]));
  const 五つ書いた = journal書いた記録(storeId, dateStr).五つ;
  const 引く行 = Object.keys(nippouCalc());
  const 頼み = 日報の頼みたち().filter((x) => x.store === storeId && x.date === dateStr);
  const 頼みの様 = (種) => {
    const x = 頼み.find((h) => h.group === 'journal' || String(h.group || '').split('・').indexOf(種) >= 0);
    if (!x) return null;
    if (x.state === '食いちがい') return { 様: '失敗', 文: '日報にちがう数が入っていて、まだ書いていません' };
    if (x.state === '失敗') return { 様: '失敗', 文: `書けませんでした${x.error ? `（${x.error}）` : ''}` };
    return { 様: '途中', 文: '日報に書いている途中です…' };
  };
  const 出 = [];
  JOURNAL_書けた具合の区分.forEach((区) => {
    const 送る = journal送る数(区.種);
    const 鍵 = Object.keys(送る);
    /* ★前に日報へ書いた欄を、アプリで空にしたもの（2026-11-04）。もう一度書くまで、日報には前の数が残っています。
         前はこの一覧に出ず、日報に数が残ったまま「書けています」と出ていました */
    const 消す = journal消す欄(storeId, dateStr, [区.種]);
    const 消す鍵 = 消す.map((x) => x.鍵);
    const 一つ = { 種: 区.種, 名: 区.名, 様: 'ok', 数: 鍵.length, 名たち: [], 文: '' };
    if (区.なければ出さない && !鍵.length && !消す.length) return;   // ★入れていないデリバリーは、書いている途中でも出しません
    const 途中 = 頼みの様(区.種);
    if (途中) { 出.push({ ...一つ, ...途中 }); return; }
    if (区.種 === 'journal') {
      if (!五つ書いた) {
        if (休み) { 出.push({ ...一つ, 様: '休み', 文: '定休日です' }); return; }
        const わけ = journal書けないわけ(storeId);
        出.push({ ...一つ, 様: 'まだ',
          文: 'まだ書いていません' + (わけ && わけ.種 === '写真まだ' ? '（写真を撮るか、表に紙の数を打つと書けます）'
            : わけ && わけ.色 === '赤' ? '（上の赤い札を見てください）' : '') });
        return;
      }
    } else if (!鍵.length && !消す.length) {
      if (区.なければ出さない) return;
      出.push({ ...一つ, 様: 'なし', 文: '入れたものはありません' });
      return;
    }
    const まだ = [];
    const ちがう = [];
    鍵.forEach((k) => {
      if (消す鍵.indexOf(k) >= 0) return;                 // ★空にした欄（下で出します）
      if (覚え[k] === undefined) {
        // ★前の版（2026-10-22 より前）は、引き算の式の行（現金売上・クレジット）を覚えていません。5つを書いていれば書けたと見ます
        if (区.種 === 'journal' && 引く行.indexOf(k) >= 0) return;
        // ★デリバリーの 0 は日報に書かない決まりです（nippouZeroDrop）。書く数がないので「まだ」にしません
        if (区.種 === 'delivery' && 送る[k] === 0) return;
        まだ.push(journal鍵の名(k));
      } else if (Math.round(覚え[k]) !== Math.round(送る[k])) {
        ちがう.push(journal鍵の名(k));
      }
    });
    const 空にした = 消す.map((x) => x.name);
    if (!まだ.length && !ちがう.length && !空にした.length) {
      出.push({ ...一つ, 様: 'ok', 文: 区.種 === 'journal' ? '書けています' : `書けています（${鍵.length}件）` });
      return;
    }
    const 文 = [];
    const 一度ずつ = (並び) => 並び.filter((x, i) => 並び.indexOf(x) === i);   // ★同じ仕入先の F と G は1回だけ出します
    if (まだ.length) 文.push(`まだ書いていない：${一度ずつ(まだ).join('・')}`);
    if (ちがう.length) 文.push(`書いたあとに直した：${一度ずつ(ちがう).join('・')}`);
    if (空にした.length) 文.push(`空にした（日報にはまだ前の数が残っています。もう一度書くと日報からも消えます）：${一度ずつ(空にした).join('・')}`);
    出.push({ ...一つ, 様: ちがう.length || 空にした.length ? 'ちがう' : 'まだ', 名たち: まだ.concat(ちがう, 空にした), 文: 文.join('／') });
  });
  return 出;
}

const JOURNAL_書けた具合の印 = {
  ok: { 印: '✓', 色: 'var(--ok)' },
  まだ: { 印: '★', 色: 'var(--ng)' },
  ちがう: { 印: '★', 色: 'var(--ng)' },
  失敗: { 印: '★', 色: 'var(--ng)' },
  途中: { 印: '…', 色: 'var(--text-sub)' },
  なし: { 印: '－', 色: 'var(--text-sub)' },
  休み: { 印: '－', 色: 'var(--text-sub)' },
};

/** 「ジャーナルの5つを日報に書く」のすぐ下に、区分ごとの「日報に書けているか」を出します */
function renderWroteStatus() {
  if (!el.cashToNippou || !el.cashToNippou.parentNode) return;
  let 箱 = document.getElementById('cashWroteStatus');
  if (!JOURNAL_STORES.includes(state.storeId)) { if (箱) 箱.style.display = 'none'; return; }
  if (!箱) {
    箱 = document.createElement('div');
    箱.id = 'cashWroteStatus';
    箱.setAttribute('aria-live', 'polite');
  }
  if (箱.previousElementSibling !== el.cashToNippou) el.cashToNippou.insertAdjacentElement('afterend', 箱);
  箱.style.display = '';
  let 具合;
  let 戻せる = false;
  try {
    具合 = journal書けた具合(state.storeId, ymd(state.y, state.m, state.d));
    // ★5つは写真の読み取りの記録なので、日報から戻しません
    戻せる = 具合.some((x) => x.様 === 'ちがう' && x.種 !== 'journal')
      || journal覚えとちがう欄(state.storeId, ymd(state.y, state.m, state.d)).length > 0;
  } catch (e) {
    // ★見るだけのものなので、転んでも書く作業は止めません（コンソールには残します）
    console.error('日報に書けているかを出せませんでした', e);
    箱.style.display = 'none';
    return;
  }
  const 書けていない = 具合.filter((x) => x.様 === 'まだ' || x.様 === 'ちがう' || x.様 === '失敗').length;
  const 途中 = 具合.some((x) => x.様 === '途中');
  const 書けた = 具合.some((x) => x.様 === 'ok');
  /* ★目立たせます（ko-dai さん「もっと目立つように」・2026-10-22）。
       枠ごと色を付けます：書けていないものがある＝赤／全部書けた＝緑／書いている途中だけ＝灰。字も大きく */
  const 色 = 書けていない ? 'var(--ng)' : 途中 ? 'var(--text-sub)' : 書けた ? 'var(--ok)' : 'var(--text-sub)';
  箱.setAttribute('role', 書けていない ? 'alert' : 'status');
  箱.dataset.kind = 書けていない ? 'まだ' : 途中 ? '途中' : 書けた ? '全部' : 'なし';
  箱.style.cssText = `margin:12px 0 0;padding:12px 14px;border:3px solid ${色};border-radius:14px;`
    + `background:var(--surface);background:color-mix(in srgb,${色} 12%,var(--surface));`
    + 'font-size:15px;line-height:1.55';
  const 頭の字 = 書けていない ? `★日報に書けていないものがあります（${書けていない}つ）`
    : 途中 ? '日報に書いている途中です…'
      : 書けた ? '✓ 全部、日報に書けています' : '日報に書けているか';
  const 頭 = `<div style="font-size:17px;font-weight:800;color:${色};margin:0 0 6px">${journalEsc(頭の字)}</div>`;
  箱.innerHTML = 頭 + 具合.map((x) => {
    const 印 = JOURNAL_書けた具合の印[x.様] || JOURNAL_書けた具合の印.なし;
    const 赤 = x.様 === 'まだ' || x.様 === 'ちがう' || x.様 === '失敗';
    return `<div data-wrote="${journalEsc(x.種)}" data-state="${journalEsc(x.様)}" style="display:flex;gap:8px;align-items:baseline;`
      + 'padding:5px 0;border-top:1px solid var(--line-2)">'
      + `<span style="flex:0 0 1.3em;font-size:18px;font-weight:900;color:${印.色}">${印.印}</span>`
      + `<span style="flex:1 1 auto;min-width:0"><span style="font-weight:800">${journalEsc(x.名)}</span><br>`
      + `<span style="font-weight:${赤 ? 800 : 600};color:${印.色}">${journalEsc(x.文)}</span></span></div>`;
  }).join('') + (戻せる
    ? '<button type="button" class="btn" id="cashBackToNippou" style="width:100%;margin-top:10px;font-weight:800">日報の数に戻す</button>'
      + '<div style="margin-top:6px;font-size:13px;color:var(--text-sub)">直していないのに数がちがうときに押します。'
      + '戻す数を見てから決められます。日報は書きかえません</div>'
    : '');
  const 戻す = document.getElementById('cashBackToNippou');
  if (戻す) 戻す.addEventListener('click', journal日報の数に戻す);
}

/* ------------------------------------------------------------
 *  大将へのLINEをコピー（ko-dai さんの指示・2026-10-01）
 *
 *  「バグるのみ、その日の現金売上を記録するボタンと、その月の現金売上の一覧の間に、
 *    大将へのLINEをコピーというボタンを作成してください」
 *    お疲れ様です！
 *    バグる終わりました！
 *    〇〇.◯万円でした！
 *  ★金額は**その日の税抜売上**を、千の位まで出します（ko-dai さんの例：6けたの ◯◯◯,◯◯◯円 → ◯◯.◯万円）。
 *    **四捨五入ではなく切り捨て**です（ko-dai さんの例は、百の位が5以上で、四捨五入すると小数1けためが1つ上がり、例と合いません）。
 *    小数は1けたです。★千の位が 0 の日（ちょうどの日）は、小数を付けずに整数で出します（13.0万円 → 13万円。ko-dai さんの指示・2026-10-12）。
 *  ★税抜売上は、率の下の売上の表の「当日」と同じ数です（journal率の1日。打ちかけ・手で直した数も入ります）。
 *    まだ分からない日は、ボタンを押せないようにして、わけを出します（0万円と写さない）。
 *  ★出す店舗は js/config.js の JOURNAL_大将LINEの店。index.html は本部のファイルなので、ここで作って差し込みます。
 *  ★写す文は**押したときに**作り直します（表示のあとで数が直っていても、写すのは押したときの数）。
 * ---------------------------------------------------------- */
/** 税抜売上 → 「◯◯.◯」（千の位まで・切り捨て。千の位が 0 なら「◯◯」）。分からなければ null */
function journal大将の万円(税抜) {
  // ★数でなければ（null・空の文字など）分からないとします。Number('') は 0 なので、0万円と写してしまいます
  if (typeof 税抜 !== 'number' || !Number.isFinite(税抜) || 税抜 < 0) return null;
  const 千 = Math.floor(税抜 / 1000);     // ★割り算の小数のずれを避けるため、千円の数で切ってから組み立てます
  // ★千の位が 0 なら整数で出します（13.0 → 13。ko-dai さんの指示・2026-10-12）
  return 千 % 10 === 0 ? `${Math.floor(千 / 10)}` : `${Math.floor(千 / 10)}.${千 % 10}`;
}

/** 写す文。分からなければ null */
function journal大将の文(storeId, 税抜) {
  const 万 = journal大将の万円(税抜);
  if (万 === null) return null;
  const 名 = (STORES.find((s) => s.id === storeId) || {}).name || storeId;
  return `お疲れ様です！\n${名}終わりました！\n${万}万円でした！`;
}

/** 開いている日の税抜売上（売上の表の「当日」と同じ数） */
function journal大将の税抜() {
  return journal率の1日(state.storeId, ymd(state.y, state.m, state.d), true).税抜;
}

/** 写します（新しいやり方 → 古いやり方 → 文を出して長押しで、の3段。js/share.js の 写す() と同じ順） */
async function journal大将を写す(文) {
  try {
    await navigator.clipboard.writeText(文);
    return true;
  } catch (e) { /* 下の古いやり方を試します */ }
  const ta = document.createElement('textarea');
  ta.value = 文;
  ta.setAttribute('readonly', '');
  ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px';
  document.body.appendChild(ta);
  ta.select();
  let 写せた = false;
  try { 写せた = document.execCommand('copy'); } catch (e) { 写せた = false; }
  ta.remove();
  return 写せた;
}

function renderTaishoLine() {
  const 記録の箱 = el.cashSave && el.cashSave.closest ? el.cashSave.closest('.cash-box') : null;
  if (!記録の箱) return;
  if (!el.cashTaisho) {
    const box = document.createElement('div');
    box.id = 'cashTaisho';
    box.className = 'cash-box';
    box.innerHTML = `
      <button type="button" class="btn" data-taisho="copy"
              style="width:100%;min-height:48px;font-size:16px;font-weight:800;background:#06c755;border-color:#06c755;color:#fff">大将へのLINEをコピー</button>
      <p data-taisho="note" style="margin:8px 0 0;font-size:12.5px;color:var(--text-sub);line-height:1.5"></p>
      <textarea data-taisho="text" readonly rows="4" class="field__input"
                style="display:none;margin-top:8px;font-size:16px;line-height:1.6"></textarea>`;
    box.addEventListener('click', journal大将の押した);
    el.cashTaisho = box;
  }
  // ★「記録する」の箱のすぐあと（＝「この月の現金売上」の前）に置きます
  if (el.cashTaisho.previousElementSibling !== 記録の箱) 記録の箱.insertAdjacentElement('afterend', el.cashTaisho);
  const 出す = JOURNAL_大将LINEの店.indexOf(state.storeId) >= 0;
  el.cashTaisho.style.display = 出す ? '' : 'none';
  if (!出す) return;
  const 税抜 = journal大将の税抜();
  const 万 = journal大将の万円(税抜);
  const b = el.cashTaisho.querySelector('[data-taisho="copy"]');
  const 注 = el.cashTaisho.querySelector('[data-taisho="note"]');
  const 文の欄 = el.cashTaisho.querySelector('[data-taisho="text"]');
  // ★日を移ったら、前の日の「ここから写してください」の文を下ろします
  if (文の欄.dataset.key !== (cashEdit.key || '')) {
    文の欄.style.display = 'none';
    文の欄.dataset.key = cashEdit.key || '';
    b.textContent = '大将へのLINEをコピー';
  }
  b.disabled = 万 === null;
  b.style.opacity = 万 === null ? '0.45' : '';
  注.textContent = 万 === null
    ? 'この日の税抜売上がまだ分かりません（ジャーナルを撮ると出ます）'
    : `この日の税抜売上 ${Number(税抜).toLocaleString('ja-JP')}円 → 「${万}万円でした！」`;
}

async function journal大将の押した(e) {
  const b = e.target && e.target.closest ? e.target.closest('[data-taisho="copy"]') : null;
  if (!b || b.disabled) return;
  const 文 = journal大将の文(state.storeId, journal大将の税抜());
  if (!文) { renderTaishoLine(); return; }
  const 写せた = await journal大将を写す(文);
  const 文の欄 = el.cashTaisho.querySelector('[data-taisho="text"]');
  if (写せた) {
    文の欄.style.display = 'none';
    b.textContent = 'コピーしました';
    setTimeout(() => { b.textContent = '大将へのLINEをコピー'; }, 1800);
    return;
  }
  // ★写せない端末では、文を出して選んだままにします（長押しで写せるように）。すぐには戻しません
  文の欄.value = 文;
  文の欄.style.display = 'block';
  文の欄.focus();
  文の欄.select();
  b.textContent = '下の文を長押しでコピーしてください';
}

/* ------------------------------------------------------------
 *  日報に入れる5つ
 *
 *  ★読んだ数をそのまま信じません。レシート自身が持っている計算式で
 *    検算し、通らなかった数は使いません（空欄の方が安全です）。
 *  ★出前館・ウーバー・ロケットナウはジャーナルに出ないので、
 *    手で入れてもらって引きます（日報でやっている式と同じです）。
 * ---------------------------------------------------------- */
/**
 * その店舗で、日報に書く行（日報の並びに合わせます）
 *
 * ★2種類あります。
 *     紙から読む行 … 現金売上・クレジット・電子マネー・売掛金・純売上・当日客数
 *     人が入れる行 … ポイント3つ・商品券（`JOURNAL_手で入れる行`。紙が内わけを出さないため）
 *   人が入れる行は、**空のままなら日報に書きません**。表の「手で直す」欄がそのまま入り口です。
 * ★ポイント（紙の「ポイント」をそのまま書く行）は、使う店舗だけ出します。
 *   使わない店舗に出すと、いつも「—」や「0」が並んで、
 *   **本当に読めなかったときと見分けがつきません。**
 *   ★2026-09-21 から、この行を使う店舗はありません（おいでんテラスも手で入れる形にしました）。
 * ★売掛金は、紙の「掛売」をそのまま書きます（2026-09-21・ko-dai さん「全店舗」）。
 *   掛売のない日は 0 なので、日報には何も書きません（nippouZeroSkip）。
 * ★表を作るところ・日報へ渡すところ・式を作るところ、**全部ここを通します。**
 *   1か所でも直に行を並べると、画面に出ないのに書かれる（またはその逆）が起きます。
 */
function cash日報の行(storeId) {
  const 手 = journal手で入れる行(storeId);
  const 行 = [];
  const 足す = (key, plain) => 行.push({ key, name: NIPPOU_LABELS[key], ...(plain ? { plain: true } : {}) });
  // ★人が入れる行には印を付けます。読めなかったときの赤い「—」と見分けるためです
  const 手で足す = (key) => { if (手.indexOf(key) >= 0) 行.push({ key, name: NIPPOU_LABELS[key], 手: true }); };
  足す('cash');
  足す('credit');
  if (journalPointOk(storeId)) 足す('point');
  手で足す('recruit');
  手で足す('gurunavi');
  手で足す('tabelog');
  足す('emoney');
  手で足す('ticketA');
  手で足す('ticketB');
  手で足す('ticketC');
  手で足す('ticketO');
  足す('kake');
  足す('net');
  足す('guests', true);
  return 行;
}
const CASH_MINUS_ROWS = ['demaeCash', 'demaeCard', 'uberCash', 'uberCard', 'rocket'];

function renderNippouBox(done) {
  // ★箱は、日報に書ける店舗なら**写真の前から**出します。
  //   出前館・ウーバー・ロケットナウは紙に出ない数なので、
  //   ジャーナルを撮る前・撮っている間に入れておけるようにするためです。
  const on = JOURNAL_STORES.includes(state.storeId);
  // 読み取りの5つの表と検算は、写真を読んでからです
  /* ★読み取りがまるごと失敗した日も、**手で直せるように表を出します**（2026-09-16）。
     ★★写真がなくても出します（ko-dai さんの指示・2026-11-30「ジャーナルの写真を撮って入力されるものが、
       全て手打ちでも提出できるように」）。前は写真があるときだけで、撮れない・読めない日は打つ場所がありませんでした。
       読んでいる最中だけは出しません（手で打った数があれば出します）。 */
  const yomi = !!cashEdit.j || journal手あり() || !cashEdit.busy;
  el.cashNippouBox.classList.toggle('is-hidden', !on);
  if (!on) {
    // ★隠すときは中身も消します。残しておくと、次に出たときに
    //   前の日の数字が一瞬でも見えてしまいます
    el.cashNippou.innerHTML = '';
    el.cashChecks.textContent = '';
    el.cashCheckMark.textContent = '';
    setNippouMsg('');
    journal書けない札(null);
    renderGrossBox(false);
    renderNippouWhere();     // ★書かない店舗では、行き先の札も消します
    return;
  }

  // 手で入れる分（ない日は空のまま）
  if (el.cashMinus.childElementCount !== CASH_MINUS_ROWS.length) {
    el.cashMinus.innerHTML = '';
    CASH_MINUS_ROWS.forEach((k) => {
      const wrap = document.createElement('label');
      wrap.className = 'cash-minus__row';
      const name = document.createElement('span');
      name.className = 'cash-minus__label';
      name.textContent = NIPPOU_LABELS[k];
      const input = document.createElement('input');
      input.type = 'text';
      input.inputMode = 'numeric';
      input.autocomplete = 'off';
      input.className = 'cash-minus__input';
      // ★16px 未満だと、iOS が触ったときに画面を勝手に拡大します。
      //   css は本部のファイル（14px）なので、ここで16pxにします
      input.style.fontSize = '16px';
      input.dataset.k = k;
      cash式の欄にする(input);   // ★押したら式・離れたら答え
      // ★入れた文字を、そのまま覚えます（数に直しません）。
      //   「=1000+2000+3000」と入れたら、日報のマスにも計算式のまま入れるためです。
      //   数に直してしまうと、あとから日報を開いても内わけが分かりません。
      input.addEventListener('input', () => {
        cashEdit.m[k] = input.value;
        cashHandSave();               // ★他のページへ行っても消えないように残します
        renderNippouMinusNote();
        renderNippouTable();          // 表だけ描き直します（入力の位置が飛ばないように）
        renderWroteStatus();          // ★日報に書けているか
      });
      // 欄から離れたら、待たずにその場で残します
      input.addEventListener('blur', () => cashHandSave(true));
      calcPadBind(input);       // ★自前のテンキーを出します（＝や＋も打てます）
      wrap.append(name, input);
      el.cashMinus.appendChild(wrap);
    });
  }
  [...el.cashMinus.querySelectorAll('input[data-k]')].forEach((i) => {
    const v = cashEdit.m[i.dataset.k];
    // ★入れた文字をそのまま戻します。計算式は計算式のまま見えます
    // ★テンキーで打っている欄は触りません（focus が外れていても打っています）
    if (!cashTyping(i)) {
      cash式を出す(i, (v === undefined || v === null || v === '' || v === 0) ? '' : v);
    }
    // ★記録しても固めません。仕入・人件費と同じで、これらは
    //   現金売上の記録とは別のもの（日報の別のマスへ書くもの）です。
    //   固めると、記録したあと直せなくなります（実際に9月6日でそうなりました）。
    i.readOnly = false;
  });

  renderNippouMinusNote();
  renderGridBox();
  /* ★月額（軽い）を先に聞き、終わってから日報の日ごとの数（重い。30ページ）を読みます（2026-09-25）。
       同時に走らせると、バグる・popo・おいでんテラスで月額の方が「受け取れませんでした」
       「30秒経っても返事をしません」で届きませんでした（ko-dai さんの画面） */
  journal社員Auto();     // ★社員の月額を、裏で聞きます（読むだけ・その店舗の分だけ）
  journal日ごとAuto();   // ★日報の日ごとの数を、裏で読み直します（読むだけ。月額を聞いているあいだは待ちます）
  journal昨年Auto();     // ★昨年の同じ月の売上を、裏で読みます（読むだけ。上の2つが終わるまで待ちます）
  /* ★率は**見るだけのもの**です。ここで落ちると、この下の「どこに書くか」の札や
       日報からの取り込みまで動かなくなり、**閉店の作業が止まります。**
       だから、落ちても画面は進めます（コンソールには残します）。
     ★止まらない代わりに、**黙って消えます。**「率が出ない」と言われたら、
       まずコンソールを見てください（js/config.js の赤い帯は、ここでは出ません）。 */
  try {
    renderRitsuBox();
  } catch (e) {
    if (el.cashRitsu) el.cashRitsu.innerHTML = '';
    console.error('原価率・人件費率を出せませんでした', e);
  }
  // ★◯月目標・昨対の円グラフ。率と同じく見るだけのものなので、落ちても画面は進めます
  try {
    renderGoalBox();
  } catch (e) {
    if (el.cashGoal) el.cashGoal.innerHTML = '';
    console.error('◯月目標・昨対を出せませんでした', e);
  }
  // ★写真を読んでいない日でも出します。「いまどこに書く設定か」を
  //   確かめたいだけの日に、何も出ていないと分かりません
  renderNippouWhere();
  cashPullAuto();          // ★日報で直されていたら、取り込みます

  // ★写真をまだ読んでいないときは、読み取りの表と検算は出しません。
  //   手で入れる欄だけが出ている状態です（先に入れておけます）。
  //   ★入れ物は index.html ではなく、ここで出し入れします
  const 表 = el.cashNippou.parentNode;          // <table class="cash-nippou">
  if (表) 表.classList.toggle('is-hidden', !yomi);
  renderGrossBox(yomi);    // ★税込売上を手で打つ欄（表のすぐ上。2026-11-30）
  if (!yomi) {
    el.cashNippou.innerHTML = '';
    el.cashChecks.textContent = '';
    el.cashCheckMark.textContent = '';
    el.cashToNippou.classList.add('is-hidden');
    // ★ボタンの場所に、なぜまだ出ていないかを出します（まだ撮っていない・読み取っている途中）
    journal書けない札(journal書けないわけ(state.storeId));
    renderWroteStatus();     // ★日報に書けているか（写真の前でも、仕入・人件費は書けていることがあります）
    setNippouMsg('');
    return;
  }

  renderNippouTable();
  renderNippouGate();
}

/**
 * 日報へ書くボタンと、検算の知らせ
 *
 * ★手で直す欄を打つたびに呼びます（表を作り直さずに、ここだけ直します）
 */
function renderNippouGate() {
  const 書ける = journal書ける(state.storeId);
  // ★押せないわけ（読み取っている途中・読み取れていない・支払いの合計が税込売上と合わない）。なければ null
  const わけ = journal書けないわけ(state.storeId);
  const 合わない = !!わけ && わけ.種 === '合計';
  // 5つとも使えて（または、手で直して埋まって）、合計も合うときだけ、日報へ書けます
  el.cashToNippou.classList.toggle('is-hidden', !!わけ);
  // ★押せないときは、ボタンの場所にわけを出します（読み取れていない・合わない は赤。2026-10-13）
  journal書けない札(わけ);
  // ★テスト用の書き先が入っているときは、ひと目で分かるようにします。
  //   本番に書いたつもりでテストに入っていた、が一番こわいためです
  const test = nippouTestFor(state.storeId);
  el.cashToNippou.textContent = test
    ? '★テスト用の日報に ジャーナルの5つを書く' : 'ジャーナルの5つを日報に書く';
  el.cashToNippou.classList.toggle('btn--danger', !!test);

  // 検算の結果。★通らなかったときこそ、何が起きたかを出します
  const checks = cashEdit.checks || [];
  const bad = checks.filter((c) => !c.ok);
  const ok = cashEdit.jok;
  const 手 = journal手あり();
  el.cashCheckMark.className = 'cash-box__date ' + ((ok || 書ける) && !合わない ? 'is-ok' : 'is-bad');
  el.cashCheckMark.textContent = 合わない ? '★合計が合わないので書けません'
    : ok ? `検算 ${checks.length}つOK`
      : 書ける ? '手で直した数で書けます' : '★日報には入れません';

  const say = [];
  // ★記録の現金売上と、表の現金売上（紙の数）が食いちがうとき（journal現金を記録へ写す の説明）
  const 表の現金 = journal行の数(state.storeId).find((x) => x.row.key === 'cash');
  const 記録の現金 = el.cashSales ? cashYen(el.cashSales.value) : null;
  if (表の現金 && 表の現金.紙 !== null && 記録の現金 !== null && 表の現金.紙 !== 記録の現金) {
    say.push(`★記録の現金売上（${cashText(記録の現金)}円）と、表の現金売上（${cashText(表の現金.紙)}円）がちがいます。`
      + (el.cashSales.readOnly
        ? '「記録し直す」を押して、紙の数にそろえてください'
        : '紙を見て、どちらかを直してください'));
  }
  if (手) {
    const 名 = journal行の数(state.storeId).filter((x) => x.手入力).map((x) => x.row.name);
    if ((cashEdit.手 || {}).gross !== undefined) 名.unshift('税込売上');
    say.push(`★手で直した数：${名.join('・')}`);
  }
  if (!ok && !書ける) {
    say.push(cashEdit.j
      ? '数がちがう欄や読めなかった欄は、紙を見て左の欄に打ってください（空にすると読み取りに戻ります）'
      : '写真を撮るか、紙を見て左の欄に打ってください（表の上の「税込売上」も打つと、合計を確かめて書けます）');
  }
  if (ok) {
    say.push(checks.map((c) => c.name).join('　'));
  } else {
    if (cashEdit.jwhy) say.push(cashEdit.jwhy);
    // 写真が切れているだけなら、撮り直せば済みます。式の中身までは出しません
    // ★読み取りがない（写真なし・全部手で打つ）日は、読み取った文字を送ってもらうことはありません（2026-11-30）
    if (cashEdit.j && !cashEdit.jcut) {
      bad.forEach((c) => say.push(`${c.name}（${c.left} / ${c.right}）`));
      say.push('下の「読み取った文字を見る」を送っていただければ、読み方を直します');
    }
  }
  el.cashChecks.textContent = say.join('　');
  renderWroteStatus();       // ★日報に書けているか（2026-10-22）
}

/* ------------------------------------------------------------
 *  仕入明細と人件費（日報のE列 → F列・G列）
 *
 *  ★仕入先はアプリに持ちません。日報から読んで、そのまま欄にします。
 *    読んだ並びは店舗・月ごとに覚えておくので、毎回読みに行きません。
 * ---------------------------------------------------------- */

/** 読んだ並びの覚え書き（店舗と年月ごと。端末の中だけ） */
/** この端末が、マネージの「読み直してほしい」のどの印に応えたか（店舗ごと。js/config.js の journal読み直しの頼み） */
const GridSeen = {
  _key(storeId) { return `t3works.gridSeen.${storeId}`; },
  get(storeId) { try { return localStorage.getItem(this._key(storeId)) || ''; } catch (e) { return ''; } },
  save(storeId, 印) { try { localStorage.setItem(this._key(storeId), 印); } catch (e) { /* 次に開いたとき、また読むだけです */ } },
};

const GridCache = {
  _key(storeId, y, m) { return `t3works.grid.${storeId}.${y}${String(m).padStart(2, '0')}`; },
  get(storeId, y, m) {
    try { return JSON.parse(localStorage.getItem(this._key(storeId, y, m)) || 'null'); }
    catch (e) { return null; }
  },
  save(storeId, y, m, grid) {
    try { localStorage.setItem(this._key(storeId, y, m), JSON.stringify(grid || [])); }
    catch (e) { /* 入らなくても、読み直せば済みます */ }
  },
};

/**
 * いま見ている日の、仕入先と人件費の並び
 *
 * ★その月のものがなければ、**前の月のものを使います。**
 *   仕入先は月をまたいでもほとんど変わらないので、
 *   月が替わるたびに6店舗分押してもらうのは手間だからです。
 *   ずれていても危なくありません。書くときはA列・E列の**名前で探す**ので、
 *   ない名前は「行が見つかりません」と出て**書かれません**。
 *   新しく増えた仕入先を出したいときは「読み直す」を押してもらいます。
 */
function cashGridNow() {
  /* ★マネージで「仕入明細に出さない」と決めた仕入先を、ここで外します（ko-dai さんの指示・2026-10-12）。
       画面に出す並びは必ずここを通るので、欄が出ません。日報（スプレッドシート）には何もしません。
       人件費の行は絞りません。外した件数は 隠した に入れます（画面に「出していない仕入先：◯件」と出すため） */
  const 絞る = (w) => {
    const 残す = w.shiire.filter((r) => !journal出さない仕入先か(state.storeId, r.name));
    return { ...w, shiire: 残す, 隠した: w.shiire.length - 残す.length };
  };
  const g = GridCache.get(state.storeId, state.y, state.m);
  if (g) return 絞る(nippouGridSplit(g));
  // 前の月をさかのぼって探します（12か月分まで）
  let y = state.y;
  let m = state.m;
  for (let i = 0; i < 12; i++) {
    m -= 1;
    if (m < 1) { m = 12; y -= 1; }
    const old = GridCache.get(state.storeId, y, m);
    if (old) return 絞る(nippouGridSplit(old));
  }
  return null;
}

/** 日報から、仕入先と人件費の並びを読んできます（書きません） */
async function cashGridLoad(しずかに, 頼みの印) {
  // ★書き始めた画面（店舗・日）の知らせとして出します（途中で別の画面へ移っても、よその欄に出さない）
  const 先 = nippouいまの先();
  const 先の知らせ = (t, k) => setNippouMsg(t, k, 先);
  const 先の待ち = (t) => nippou待ち(t, 先);
  const 言 = (t, k) => { if (!しずかに) 先の知らせ(t, k); };
  const store = state.storeId;
  const y = state.y;
  const m = state.m;
  const test = nippouTestFor(state.storeId);
  const folder = test ? '' : NippouFolders.get(store);
  if (!test && !folder) {
    言('日報フォルダが登録されていません。マネージの店舗一覧で登録してください', 'warn');
    return;
  }
  言('日報から仕入先を読んでいます…');
  try {
    const res = await Sync.ask('nippouWrite', {
      mode: '見る', file: test, folder, day: ymd(y, m, state.d), values: {},
    }, { ms: ASK_上限.日報, hedge: true });
    if (!res.ok && !res.grid) { 言(res.error || '日報を開けませんでした', 'warn'); return; }
    // ★静かに読んでいるときは、版が古くても画面に出しません。
    //   日報へ書こうとしたときに、あらためて出ます
    if (nippou版を覚える(res) !== NIPPOU_GAS_VERSION) { if (!しずかに) nippouGasOk(res); return; }
    if (!res.grid || !res.grid.length) {
      言('日報のE列に、仕入先が見つかりませんでした', 'warn'); return;
    }
    // ★読んでいるあいだに別の日・別の店舗へ移っているかもしれません。
    //   そのときは、読んだときの店舗と月に入れます（いまの画面には混ぜません）
    GridCache.save(store, y, m, res.grid);
    // ★マネージの「読み直してほしい」に応えたことを覚えます（同じ印では、もう読みません）
    if (頼みの印) GridSeen.save(store, 頼みの印);
    const w = nippouGridSplit(res.grid);
    言(`日報から読みました（仕入先 ${w.shiire.length}件・人件費 ${w.jinken.length}件）`, 'ok');
    render();
  } catch (e) {
    言(String(e && e.message || e), 'warn');
  }
}

/** この画面を開いてから、自動で読みにいった店舗と月 */
const gridAuto = {};

/**
 * 仕入先を、自動で読み直します
 *
 * ★押さなくてもよくするためのものです。
 *   その月分をまだ読んでいないときだけ、裏で1回だけ読みにいきます
 *   （前の月の並びを出したまま読むので、待たされません。
 *     読めたら、増えた仕入先がそのまま欄に出ます）。
 * ★合言葉が入っていない・日報フォルダが未登録・通信できない、
 *   のときは**黙って何もしません**。押すボタンは残してあります。
 */
/* ------------------------------------------------------------
 *  日報の「日ごとの数」を、裏で読み直します（★読むだけ。1マスも書きません）
 *
 *  ★仕入先の一覧（cashGridAuto）と同じ形です。人は何も押しません。
 *  ★**日報は毎日変わります。**その月を開いていて、覚えたものが古ければ読み直します。
 *    古い数を今の数だと思って見ないように、時間で切ります（6時間）。
 *  ★失敗しても黙って進みます（次に開いたときに、また読みます）。
 *    そのあいだの累計は、アプリに入れた数だけで出ます。
 * ---------------------------------------------------------- */
const 日ごとの読み直し = 6 * 60 * 60 * 1000;
const 日ごとAuto = {};
const 日ごと読んでいる = {};   // ★読んでいるあいだは、昨年の売上を読みにいきません（journal昨年Auto）
const 日ごとの失敗 = {};     // ★読めなかったわけ（'店舗/年-月'）。画面に出します（黙って失敗しない。2026-09-26）

function journal日ごとAuto() {
  const key = `${state.storeId}/${state.y}-${state.m}`;
  if (日ごとAuto[key]) return;                    // この画面では1回だけ
  // ★月額を聞いているあいだは始めません。聞き終わると描き直されるので、そのときに始まります
  if (社員聞いている[state.storeId]) return;
  if (!Sync.enabled || !Sync.enabled() || !Sync.pin()) return;
  const test = nippouTestFor(state.storeId);
  if (!test && !NippouFolders.get(state.storeId)) return;
  const 覚え = NippouDays.get(state.storeId, state.y, state.m);
  // ★社員の行のない古い形は、時間にかかわらず読み直します（開くたびに1回だけ）
  if (覚え && 覚え.at && !journal日報の古い形(覚え)
      && (Date.now() - new Date(覚え.at).getTime()) < 日ごとの読み直し) return;
  日ごとAuto[key] = true;
  journal日ごとLoad();
}

async function journal日ごとLoad() {
  const store = state.storeId;
  const y = state.y;
  const m = state.m;
  const test = nippouTestFor(store);
  const folder = test ? '' : NippouFolders.get(store);
  if (!test && !folder) return;
  const key = `${store}/${y}-${m}`;
  日ごと読んでいる[store] = true;
  let 読めた = false;
  try {
    await Promise.resolve();
    if (state.storeId === store) render();          // ★「日報の日ごとの数を読んでいます…」
    /* ★30ページを開く重い読みです（2026-09-26 に見直し。炭まろ・ちゃこるで23日より前の売上が累計から抜けていました）。
         前は8秒で同じ頼みをもう1本重ねて送り（hedge）、30秒で打ち切っていました。重い読みを2本同時に走らせると
         GAS が倍の仕事をして、どちらも遅れます。重ねずに90秒まで待ちます。
         届かなかった（渡す口の失敗）ときだけ静かに送り直し、時間切れは送り直しません（同じ重さでまた切れるため） */
    const res = await askAgain('nippouWrite', {
      mode: '日ごと', file: test, folder, day: ymd(y, m, 1), values: {},
    }, { ms: ASK_上限.日ごと, 時間切れは送らない: true });
    // ★古い GAS は「日ごと」を知らず、'見る' として返します（days が入っていません）
    if (!res || !res.ok || !res.days) {
      日ごとの失敗[key] = (res && !res.ok && res.error) || '日報に書く.gs が古く、日ごとの数を返しません';
      console.warn('日報の日ごとの数を読めませんでした', store, 日ごとの失敗[key]);
      return;
    }
    // ★読んでいるあいだに別の店舗・別の月へ移っていても、読んだときの店舗と月に入れます
    NippouDays.save(store, y, m, res.days);
    delete 日ごとの失敗[key];
    読めた = true;
    render();
  } catch (e) {
    /* ★止めません。累計はアプリに入れた数だけで出ます。わけは画面に出します（次に開いたときに、また読みます） */
    日ごとの失敗[key] = String((e && e.message) || e);
    console.warn('日報の日ごとの数を読めませんでした', store, e);
  } finally {
    delete 日ごと読んでいる[store];
    // ★読めなかったときも描き直します。待っていた昨年の読み（journal昨年Auto）が、ここから始まります
    if (!読めた && state.storeId === store) render();
  }
}

function cashGridAuto() {
  const store = state.storeId;
  /* ★マネージで「読み直してほしい」と頼まれていれば、その月分があっても読み直します（2026-09-27）。
       現場の画面には読み直すボタンがありません（ko-dai さんの指示。現場で押されないように） */
  const 印 = journal読み直しの頼み(store);
  const 頼まれた = !!印 && 印 !== GridSeen.get(store);
  const key = `${store}/${state.y}-${state.m}${頼まれた ? `/${印}` : ''}`;
  if (gridAuto[key]) return;                                  // この画面では1回だけ
  if (!頼まれた && GridCache.get(store, state.y, state.m)) return; // その月分は、もうある
  if (!Sync.enabled || !Sync.enabled() || !Sync.pin()) return;
  const test = nippouTestFor(store);
  if (!test && !NippouFolders.get(store)) return;
  // ★頼まれた読み直しは、他の読み（社員の月額・日ごとの数・昨年）が終わってからにします。重ねると届かないことがあります
  if (頼まれた && (社員聞いている[store] || 日ごと読んでいる[store] || 昨年聞いている[store])) return;
  gridAuto[key] = true;
  cashGridLoad(true, 頼まれた ? 印 : '');
}

/**
 * 仕入・人件費の入力欄を作ります
 *
 * ★ここは「現金売上を記録したか」では固めません。
 *   仕入と人件費は現金売上の記録とは別のもので、書き先も別のマスです。
 *   記録したとたんに直せなくなると、**同じ日に入れ直せません**
 *   （実際にそうなっていました）。
 *   固めるのは「日報がそのマスを計算しているとき」だけです。
 */
/* ------------------------------------------------------------
 *  社員の人件費（ko-dai さん・2026-09-25）
 *
 *  ⑤人件費の「社員」の欄（アルバイトの上）に、1日分を入れます。
 *      1日分 ＝ 月額 ÷ その月の日数（切り捨て。端数はその月の最後の日にまとめます）
 *      → 最後の日までの合計が、ちょうど月額になります
 *
 *  ★**月額も人数も、ここに書きません。**人件費の額は外に出してはいけないもので、
 *    このファイルは GitHub Pages で誰でも読めます。月額は GAS のスクリプト プロパティ
 *    （JOURNAL_STAFF。gas/日報に書く.gs）にあり、**その店舗の月額だけ**を聞いてきます。
 *  ★聞いた月額は**端末ごと**に覚えます（NippouDays と同じ置き方）。6時間で聞き直します。
 *  ★★**社員の金額の欄は「アプリが出す欄」です**（月額が分かっている店では、手で打てません）。
 *    毎日その日の1日分を出し、書くときも毎日その数を送ります（2026-09-25 の夕方に変えました）。
 *    はじめは「まだ入っていない日だけ入れる・手で直せる」形でしたが、日報の作りが
 *    **1日のページにだけ打ち、2日から後は「='1'!G31」で写す**形で、アプリは式のマスに入れない決まりなので、
 *    ko-dai さんの画面では「日報が計算」のまま空でした。
 *  ★日報にどう入るかは GAS が決めます（gas/日報に書く.gs。ko-dai さんの決め「1日と最後の日だけ書く」）。
 *      1日 … ふつうのマスなので書く ／ 最後の日 … 写す式を「1日分＋端数」の数に置きかえる
 *      その間の日 … 書かずに飛ばす（日報の式が1日の数を写す。定休日のページも埋まる）
 *  ★入れるのは画面の中身（cashEdit）だけで、**記録には書きません。**開いただけの日に
 *    記録ができるのを避けるためです。何か打つか、日報に書いたときに一緒に残ります。
 *  ★「日報の数を取り込む」では、社員の行を持ってきません（アプリが出す欄なので）。
 * ---------------------------------------------------------- */
const JournalStaff = {
  _key(storeId) { return `t3works.journalStaff.${storeId}`; },
  get(storeId) {
    try { return JSON.parse(localStorage.getItem(this._key(storeId)) || 'null'); }
    catch (e) { return null; }
  },
  /** 月額（分からなければ null）と、分からない理由 */
  save(storeId, 月額, なぜ) {
    try {
      localStorage.setItem(this._key(storeId), JSON.stringify({
        月額: (typeof 月額 === 'number' && Number.isFinite(月額) && 月額 > 0) ? Math.round(月額) : null,
        なぜ: String(なぜ || ''),
        at: new Date().toISOString(),
      }));
    } catch (e) { /* 入らなくても、聞き直せば済みます */ }
  },
  /** 聞けなかったとき。★覚えている月額は消さずに、理由だけ残します（欄に出すため。2026-09-25） */
  ng(storeId, なぜ) {
    try {
      const 前 = this.get(storeId) || {};
      localStorage.setItem(this._key(storeId), JSON.stringify({
        ...前, 聞けない: String(なぜ || '返事がありませんでした'), 聞けないat: new Date().toISOString(),
      }));
    } catch (e) { /* 入らなくても進みます */ }
  },
};

/** ⑤人件費の「社員」の行か（★GAS の nippou社員の行か_ と同じ決まり。試験/社員 が見くらべます） */
function journal社員の行か(name) {
  return String(name || '').replace(/[\s　]/g, '') === '社員';
}

/** その店舗の社員の月額（分からなければ null） */
function journal社員の月額(storeId) {
  const 覚え = JournalStaff.get(storeId);
  const n = 覚え ? 覚え.月額 : null;
  return (typeof n === 'number' && Number.isFinite(n) && n > 0) ? n : null;
}

/** その日の社員の1日分（月額が分からなければ null）。最後の日に端数を足します */
function journal社員の日額(月額, y, m, d) {
  if (typeof 月額 !== 'number' || !Number.isFinite(月額) || 月額 <= 0) return null;
  const 日数 = new Date(y, m, 0).getDate();
  if (!(d >= 1 && d <= 日数)) return null;
  const 円 = Math.round(月額);
  const 基 = Math.floor(円 / 日数);
  return d === 日数 ? 円 - 基 * (日数 - 1) : 基;
}

/**
 * その月の、1日と最後の日の社員の額（月額が分からなければ null）
 *
 * ★日報は2日から後が1日の数を写すので、月のまとめを月額ちょうどにするには
 *   「1日のページ＝1日分」「最後の日のページ＝1日分＋端数」がそろっていればよい（2026-10-18）。
 *   人件費を書くときにこの2つを送り、GAS が他のページの社員のマスをそろえます（gas/日報に書く.gs）。
 */
function journal社員の月の額(月額, y, m) {
  const 日数 = new Date(y, m, 0).getDate();
  const 一日 = journal社員の日額(月額, y, m, 1);
  const 末日 = journal社員の日額(月額, y, m, 日数);
  return 一日 === null || 末日 === null ? null : { 一日, 末日 };
}

/**
 * その日の「社員」の欄に、1日分を入れます（画面の中身だけ）
 *
 * ★月額が分かっていれば、**いつもその日の1日分**にします（アプリが出す欄。手では打てません）。
 * ★日報の式のマスでも入れます。書くかどうかは GAS が決めます（上の説明）。
 *   前は「日報が計算しているマスには入れない」で止まり、欄が空のままでした。
 * ★月額が分からないときは何もしません（前の中身のまま。手で打てます）。
 */
function journal社員を入れる(w) {
  if (!w || !cashEdit || !cashEdit.jinken) return;
  const 行 = (w.jinken || []).find((r) => journal社員の行か(r.name));
  if (!行) return;
  const 額 = journal社員の日額(journal社員の月額(state.storeId), state.y, state.m, state.d);
  if (額 === null) return;
  const 持ち = cashEdit.jinken[行.name] || {};
  const 字 = cashText(額);
  if (持ち.g === 字) return;
  cashEdit.jinken[行.name] = { ...持ち, g: 字 };
}

/* ★月額を聞きに行きます（★読むだけ。日報は開きません）。
   ★★**日報フォルダを添えないと、GAS の入口が断ります**（gas/コード.gs の handle_。
     「登録された日報フォルダか」を見てから nippouWrite_ に渡すため）。
     2026-09-25 の最初の公開ではこれを添えておらず、**どの端末でも月額が分からないまま**でした。
     しかも断られたのを黙って飲みこんでいたので、ko-dai さんの画面で「総合計」と「アルバイトのみ」が
     同じ数になっていて、はじめて分かりました。試験が入口（handle_）を通していなかったためです
     （いまは 試験/社員 の H で、本物の handle_ を通しています）。
   ★だから、日報フォルダが登録されていない店では聞けません（日報に書かない店なので、社員の欄もありません） */
const 社員Auto = {};
/* ★いま聞いている店舗（欄に「月額を聞いています…」と出すため）。
     ★2026-09-25、バグる・popo・おいでんテラスで欄が「日報が計算」のまま変わらず、
       **まだ返事を待っているのか、断られたのかが画面から分かりません**でした（理由はコンソールだけ）。
       聞いている・聞けなかった、を欄に出します */
const 社員聞いている = {};

function journal社員Auto() {
  const store = state.storeId;
  if (社員Auto[store]) return;                       // この画面では1回だけ
  if (!Sync.enabled || !Sync.enabled() || !Sync.pin()) return;
  if (!nippouTestFor(store) && !NippouFolders.get(store)) return;
  const 覚え = JournalStaff.get(store);
  // ★未登録と返ってきたときは、時間にかかわらず聞き直します（登録したらすぐ出るように）
  if (覚え && 覚え.月額 && 覚え.at
      && (Date.now() - new Date(覚え.at).getTime()) < 日ごとの読み直し) return;
  社員Auto[store] = true;
  journal社員Load(store);
}

async function journal社員Load(store) {
  const 店 = STORES.find((x) => x.id === store);
  // ★日ごとの読み（journal日ごとLoad）と同じ添え方です。入口はこれで書き先を確かめます
  const test = nippouTestFor(store);
  const folder = test ? '' : NippouFolders.get(store);
  if (!test && !folder) return;
  社員聞いている[store] = true;
  try {
    /* ★ここは描いている途中（renderNippouBox）から呼ばれます。その場で render すると
         描いている途中にもう一度描くので、**描き終わってから**描き直します */
    await Promise.resolve();
    if (state.storeId === store) render();          // 欄に「月額を聞いています…」
    /* ★届かなかったとき（Google の渡す口の失敗・時間切れ）は、静かに送り直します（askAgain。3回まで）。
         月額を聞くのは読むだけで、何度聞いても同じ答えです。時間は短く（15秒）して、早めに送り直します */
    const res = await askAgain('nippouWrite', {
      mode: '社員', file: test, folder, store, storeName: 店 ? 店.name : '',
    }, { ms: ASK_上限.聞く, hedge: true });
    /* ★断られた・古い GAS（返事に 社員 がない）ときは、覚えている月額を消しません。
         ★ただし**黙りません。**理由を覚えて、欄に「月額を聞けません」と出します（理由は欄の title）。
           最初の公開はここで黙っていて、ko-dai さんの画面からは何も分かりませんでした */
    if (!res || !res.ok || !('社員' in res)) {
      const なぜ = (res && (res.error || gasNakami(res))) || '返事がありませんでした';
      console.warn('社員の月額を聞けませんでした', なぜ);
      JournalStaff.ng(store, なぜ);
      return;
    }
    JournalStaff.save(store, res.社員 && res.社員.月額, res.なぜ);
  } catch (e) {
    console.warn('社員の月額を聞けませんでした', e);
    JournalStaff.ng(store, String((e && e.message) || e));
  } finally {
    delete 社員聞いている[store];
    if (state.storeId === store) render();
  }
}

/* ------------------------------------------------------------
 *  原価率・人件費率（その日と、今月の1日から今日まで）
 *
 *  ★率の決め方は「お金・会議」の分野のものです。**式はあちらの部品を呼びます**
 *    （`meetingCostRate`）。同じ式をここに書き写すと、**片方だけ直ります**。
 *
 *      原価率   ＝ 原価（仕入・税込）÷ 税込売上   ← 原価が税込なので、割る相手も税込
 *      人件費率 ＝ 人件費 ÷ 税抜売上             ← 人件費に税がないので税抜
 *      F/L      ＝ その2つの足し算
 *
 *  ★出どころは**アプリに入れた数**です（日報からは読み直しません。ko-dai さんの決め・2026-09-23）。
 *    **日報の側で手直しされた日は、その分ずれます。**画面にもそう書きます。
 *  ★**仕入の入らない日は、その日の原価率が 0% になります。**まとめて仕入れる店では
 *    仕入れた日だけ跳ね上がります。**見るのは累計の方**です。画面にもそう書きます。
 *  ★売上が分からない日（読めなかった・まだ入れていない）は、**累計に足しません。**
 *    分母だけ抜けると率が跳ね上がるためです。代わりに「入れたのに数えられなかった日」として数えます。
 * ---------------------------------------------------------- */

/* ------------------------------------------------------------
 *  日報から読んだ「日ごとの数」（★端末ごとに覚えます。共有の記録には入れません）
 *
 *  ★アプリの記録に混ぜません。混ぜると、月の一覧に「記録した日」が勝手に増え、
 *    写真のない記録ができます。**見るための数**なので、端末に置けば足ります。
 *  ★仕入先の一覧（GridCache）と同じ置き方です。
 * ---------------------------------------------------------- */
const NippouDays = {
  _key(storeId, y, m) { return `t3works.nippouDays.${storeId}.${y}${pad2(m)}`; },
  get(storeId, y, m) {
    try { return JSON.parse(localStorage.getItem(this._key(storeId, y, m)) || 'null'); }
    catch (e) { return null; }
  },
  save(storeId, y, m, days) {
    try {
      localStorage.setItem(this._key(storeId, y, m),
        JSON.stringify({ days: days || {}, at: new Date().toISOString() }));
    } catch (e) { /* 入らなくても、読み直せば済みます */ }
  },
};

/** その日の、日報の数（なければ null） */
function journal日報の日(storeId, dateStr) {
  const hit = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr || ''));
  if (!hit) return null;
  const 覚え = NippouDays.get(storeId, Number(hit[1]), Number(hit[2]));
  const 日 = 覚え && 覚え.days && 覚え.days[String(Number(hit[3]))];
  if (!日) return null;
  /* ★社員の行（staff）が入っていない形は、古い GAS が返したものです（2026-09-25 より前）。
       社員が人件費に入っているのか分からないので**使いません**（アプリの数に戻ります）。
       使うと、社員を2回数えることがあります。journal日ごとAuto が読み直します */
  if (!('staff' in 日)) return null;
  const 取る = (k) => (typeof 日[k] === 'number' ? 日[k] : null);
  return { 原価: 取る('cost'), 人件費: 取る('labor'), 社員: 取る('staff'), 税込: 取る('inc'), 税抜: 取る('ex') };
}

/** その月の覚えに、社員の行のない古い形が混ざっているか */
function journal日報の古い形(覚え) {
  const days = (覚え && 覚え.days) || {};
  return Object.keys(days).some((k) => !(days[k] && 'staff' in days[k]));
}

/** 打った数を足します（式「=1000+2000」も読みます。1つも入っていなければ null） */
function journal率の入力(手) {
  const 足す = (表, 列) => {
    let 計 = 0;
    let ある = false;
    Object.keys(表 || {}).forEach((名) => {
      列.forEach((c) => {
        const n = cashMinusNum((表[名] || {})[c]);
        if (n !== null) { 計 += n; ある = true; }
      });
    });
    return ある ? 計 : null;
  };
  const 社員だけ = {};
  Object.keys((手 && 手.jinken) || {}).forEach((名) => {
    if (journal社員の行か(名)) 社員だけ[名] = 手.jinken[名];
  });
  return {
    原価: 足す(手 && 手.shiire, ['f', 'g']),   // ④仕入明細の 当日現金 ＋ 掛仕入
    人件費: 足す(手 && 手.jinken, ['g']),      // ⑤人件費の 金額（人数は率に関係ありません）
    社員: 足す(社員だけ, ['g']),               // そのうち「社員」の行
  };
}

/**
 * その日の 税込売上・税抜売上
 *
 * ★検算に守られていない数は使いません（画面に「—」と出るのと同じ決まりです）。
 *   記録に残っている j は、はじめから守られた数だけです（cashSureValues）。
 * ★人が手で直した数があれば、そちらが勝ちます（日報に書くのも、その数です）。
 */
function journal率の売上(j, sure, 手) {
  const 取る = (key) => {
    const h = 手 ? 手[key] : null;
    if (h !== null && h !== undefined && h !== '') {
      const n = cashMinusNum(h);
      if (n !== null) return n;
    }
    if (!j || j[key] === null || j[key] === undefined) return null;
    if (sure && !sure[key]) return null;
    const n2 = Number(j[key]);
    return Number.isFinite(n2) ? n2 : null;
  };
  return { 税込: 取る('gross'), 税抜: 取る('net') };
}

/** 1日分。いま開いている日なら、**打ちかけ**も見ます（記録する前でも出します） */
function journal率の1日(storeId, dateStr, いまの日) {
  /* ★どちらを使うか
       開いている日 … **アプリの数**（打っている最中に変わらないように）。
                       まだ何も入れていなければ、日報の数を使います
       過ぎた日     … **日報の数**（そちらが正です）。なければアプリの数 */
  const 日報 = journal日報の日(storeId, dateStr);
  if (いまの日) {
    const 自分 = {
      ...journal率の入力({ shiire: cashEdit.shiire, jinken: cashEdit.jinken }),
      ...journal率の売上(cashEdit.j, cashEdit.sure, cashEdit.手),
    };
    /* ★社員の欄はアプリが自動で入れます（journal社員を入れる）。社員**だけ**なら
         「まだ何も入れていない」と同じに見ます。そうしないと、開いただけの日が
         いつもアプリの数になり、日報の数が使われなくなります */
    const 社員でない数 = 自分.人件費 !== null && 自分.人件費 !== (自分.社員 || 0);
    const 何か = [自分.原価, 自分.税込, 自分.税抜].some((x) => x !== null) || 社員でない数;
    if (!何か && 日報) return 日報;
    /* ★★売上だけは、アプリに数がなければ日報の数を使います（2026-10-01）。
         仕入や人件費だけ打って写真をまだ読んでいない日に、**日報にある売上が累計から丸ごと抜けて**いました
         （「日ごとの内わけ」を作っていて見つけました。開いている日は札の数にも入らないので、黙って抜けます） */
    if (日報 && 自分.税込 === null && 自分.税抜 === null && (日報.税込 !== null || 日報.税抜 !== null)) {
      return { ...自分, 税込: 日報.税込, 税抜: 日報.税抜 };
    }
    return 自分;
  }
  /* ★★日報の売上が 0 か空の日は「まだ日報に書いていない日」です（2026-10-01）。
       日報の日のページは、書く前でも「当日総合計」が 0（空のマスの足し算）になります。前は 0 を「売上0円の日」として
       そのまま足していたので、日報に書く前の日の売上が**累計から黙って抜け、札も出ませんでした**
       （ko-dai さんの「日ごとの内わけ」の画面で、日報が「0／—」でアプリの記録に売上のある日が見つかりました）。
       日報に売上がなければ、アプリの記録に売上があればそちらで埋めます（下）。アプリにもなければ日報のまま（0円の日・定休日） */
  if (journal日報に売上がある(日報)) return 日報;
  const items = (Store.getDay(storeId, dateStr) || {}).items || {};
  const 手 = (items[CASH_HAND] && items[CASH_HAND].value) || {};
  const 記 = (items[CASH_ITEM] && items[CASH_ITEM].value) || null;
  const アプリ = {
    ...journal率の入力(手),
    ...journal率の売上(記 && 記.j, null, 記 && 記.h),
  };
  if (!日報) return アプリ;
  if (アプリ.税込 === null && アプリ.税抜 === null) return 日報;
  /* ★日報のページはあるのに、売上（当日総合計・純売上）が読めない・まだ書いていない日（2026-09-26、炭まろ・ちゃこる）。
       GAS は原価や人件費だけ入っている日も返すので、前は日報をそのまま使い、**その日の売上が丸ごと抜けていました**
       （アプリの記録に売上があっても見ませんでした）。売上だけアプリの記録で埋めます。仕入・人件費は日報のまま */
  return { ...日報, 税込: アプリ.税込, 税抜: アプリ.税抜 };
}

/** 日報のその日に売上が書いてあるか（0 と空は「まだ書いていない」。日報は書く前でも当日総合計が 0 になるため） */
function journal日報に売上がある(日報) {
  if (!日報) return false;
  const ある = (n) => n !== null && n !== undefined && n !== 0;
  return ある(日報.税込) || ある(日報.税抜);
}

/** その日のアプリの記録の売上（過ぎた日。なければ null） */
function journal記録の売上(storeId, dateStr) {
  const items = (Store.getDay(storeId, dateStr) || {}).items || {};
  const 記 = (items[CASH_ITEM] && items[CASH_ITEM].value) || null;
  const 分 = journal率の売上(記 && 記.j, null, 記 && 記.h);
  return (分.税込 !== null || 分.税抜 !== null) ? 分 : null;
}

/**
 * 開いている日の**前の日**までで、日報にまだ売上が書かれていない日（アプリの記録で足している日）
 * ★日報に書き忘れた・書けなかった日です。日報のまとめ（スプレッドシート）にはその日の売上が入っていません
 */
function journal日報に書いていない日(storeId, y, m, d) {
  const 日々 = [];
  for (let i = 1; i < d; i++) {
    const dateStr = ymd(y, m, i);
    const 日報 = journal日報の日(storeId, dateStr);
    if (日報 && !journal日報に売上がある(日報) && journal記録の売上(storeId, dateStr)
        && !journal書いた記録(storeId, dateStr).読み直し前) 日々.push(i);
  }
  return 日々;
}

/**
 * その日にアプリが日報へ書いた記録（書きかけの wrote と wroteAt）
 *   五つ     … 「ジャーナルの5つ」の行を書いた記録がある
 *   他だけ   … 仕入・人件費など、5つ以外だけを書いた記録がある
 *   読み直し前 … ★5つを書いたのが、アプリが日報の日ごとの数を読んだ**あと**（2026-10-01、ko-dai さんのバグる 10/1）。
 *                アプリは日ごとの数を6時間覚えているので、書いた直後は「書く前の 0」のままです。
 *                日報にはちゃんと書いてあるので、「書かれていない」とは出しません
 * ★書いた時刻は wroteAt。2026-10-01 より前に書いた日にはないので、その日の記録の更新時刻で代わりにします
 *   （更新時刻は仕入の打ち直しなどでも動くので、少し「読み直し前」に寄ります。赤く出すより安全な向きです）
 */
function journal書いた記録(store, dateStr) {
  const 手 = cashHandOf(store, dateStr);
  const wrote = 手.wrote || {};
  const 五つの名 = cash日報の行(store).map((r) => r.name);
  const 名たち = Object.keys(wrote);
  const 五つ = 名たち.some((n) => 五つの名.indexOf(n) >= 0);
  const 他だけ = !五つ && 名たち.length > 0;
  const hit = /^(\d{4})-(\d{2})-/.exec(String(dateStr));
  const 覚え = hit ? NippouDays.get(store, Number(hit[1]), Number(hit[2])) : null;
  const 読んだ = 覚え && 覚え.at ? 覚え.at : '';
  let 読み直し前 = false;
  if (五つ && 読んだ) {
    const 書いた = Date.parse(手.wroteAt || (Store.getDay(store, dateStr) || {}).updatedAt || '');
    読み直し前 = Number.isFinite(書いた) && 書いた > Date.parse(読んだ);
  }
  return { 五つ, 他だけ, 読み直し前, 読んだ };
}

/**
 * その月の1日から、開いている日の**前の日**までで、売上の分からない日（定休日を除く）
 * ★累計から抜けている日を、画面に出すためのものです（黙って抜けないように。2026-09-26）
 * ★開いている日は数えません（夕方に開くと、まだ入れていないのでいつも出てしまうため）
 */
function journal売上の無い日(storeId, y, m, d) {
  const 無い = [];
  for (let i = 1; i < d; i++) {
    const 分 = journal率の1日(storeId, ymd(y, m, i), false);
    if (分.税込 === null && 分.税抜 === null && !Closed.isClosed(storeId, y, m, i)) 無い.push(i);
  }
  return 無い;
}

/**
 * 当日と、累計（その月の1日から、いま開いている日まで）
 *
 * ★**アプリに入れた数だけ**で計算します（日報からは読みません。ko-dai さんの決め・2026-09-23）。
 *   だから**開いている日を変えると、累計も変わります**。
 * ★アプリを使いはじめる前の日は入りません（その分だけ少なく出ます）。
 * ★**売上の分からない日は、足しません**（分母だけ抜けると率が跳ね上がるため）。
 *   その日の仕入も一緒に外します。片方だけ足すと、ありえない率が出ます。
 */
function journal率まとめ(storeId, y, m, d) {
  const 月額 = journal社員の月額(storeId);
  const 分ける = (分, i) => ({ ...分, ...journal率の人件費(分, journal社員の日額(月額, y, m, i)) });
  const 今日 = 分ける(journal率の1日(storeId, ymd(y, m, d), true), d);
  const 累計 = { 原価: 0, 総合計: 0, アルバイト: 0, 税込: 0, 税抜: 0, 日数: 0 };
  for (let i = 1; i <= d; i++) {
    const 分 = (i === d) ? 今日 : 分ける(journal率の1日(storeId, ymd(y, m, i), false), i);
    // ★売上の分からない日は、まるごと数えません
    if (分.税込 === null && 分.税抜 === null) {
      /* ★★ただし**定休日は、社員の1日分だけ足します**（ko-dai さんの指示・2026-09-25）。
           社員の人件費は休みの日にもかかります（月額をその月の**全部の日**で割っています）。
           定休日は売上が本当に0なので、「分母だけ抜ける」心配もありません。
         ★日報の定休日のページで売上が 0 と読めた日は、この塊を通らず、下のふつうの日の道で数えています。
           ここに来るのは、ページが空・日報を読めていない、で売上が分からない定休日だけです。
         ★定休日かどうかは、アプリの定休日の設定（Closed。曜日と臨時の休み）で見ます */
      const 社員の1日分 = journal社員の日額(月額, y, m, i);
      if (社員の1日分 !== null && Closed.isClosed(storeId, y, m, i)) {
        累計.日数 += 1;
        累計.総合計 += 社員の1日分;
      }
      continue;
    }
    累計.日数 += 1;
    累計.原価 += 分.原価 || 0;
    累計.総合計 += 分.総合計 || 0;
    累計.アルバイト += 分.アルバイト || 0;
    累計.税込 += 分.税込 || 0;
    累計.税抜 += 分.税抜 || 0;
  }
  /* ★1日もないときは 0 ではなく「分からない」にします。
       0 にすると「売上0円の月」と見分けがつきません */
  if (!累計.日数) {
    累計.原価 = null; 累計.総合計 = null; 累計.アルバイト = null; 累計.税込 = null; 累計.税抜 = null;
  }
  return { 今日, 月: 累計 };
}

/**
 * その日の人件費を「総合計」と「アルバイトのみ」に分けます
 *   分           … journal率の1日 の答え（人件費＝⑤人件費の金額の合計、社員＝そのうち「社員」の行）
 *   社員の1日分 … journal社員の日額（月額が分からなければ null）
 *
 *   アルバイトのみ ＝ 人件費 − 社員の行
 *   総合計         ＝ 社員の行が入っている日は、人件費そのもの（日報と同じ数になります）
 *                    入っていない日は、アルバイトのみ ＋ 社員の1日分
 * ★入っていない日を埋めるのは、アプリを使う前の日や、社員を書いていない日のためです。
 *   埋めないと、累計の総合計に社員が一部しか入りません。
 */
function journal率の人件費(分, 社員の1日分) {
  const 人 = (分.人件費 === undefined) ? null : 分.人件費;
  const 社 = (分.社員 === undefined) ? null : 分.社員;
  const アルバイト = 人 === null ? null : 人 - (社 || 0);
  let 総合計 = 人;
  /* ★日報の社員が 0 の日も「入っていない」と同じに見ます（2026-09-25）。
       日報は2日から後が「='1'!G31」で1日の数を写すので、**1日のページがまだ空の月は、
       どの日も 0** になります。0 のまま足すと、社員が入っていない率になります */
  const 入っていない = 社 === null || 社 === 0;
  if (入っていない && 社員の1日分 !== null && 社員の1日分 !== undefined) 総合計 = (アルバイト || 0) + 社員の1日分;
  return { 総合計, アルバイト };
}

/** 率（分からなければ null）。★式は会議資料の部品をそのまま使います */
function journal率(分) {
  const 割る = (上, 下) => ((上 === null || 上 === undefined || !下) ? null : 上 / 下);
  return {
    原価率: (分.原価 === null || !分.税込) ? null : meetingCostRate({ cost: 分.原価, inc: 分.税込 }),
    人件費率: 割る(分.総合計, 分.税抜),                // 総合計（社員を入れる）
    アルバイト人件費率: 割る(分.アルバイト, 分.税抜), // アルバイトのみ
  };
}

/** 率の文（「—」は、その数がまだ分からないという意味です） */
function journal率の文(v) {
  return v === null || v === undefined || !Number.isFinite(v) ? '—' : (v * 100).toFixed(1) + '%';
}

/**
 * 率を画面に出します（仕入・人件費の欄のすぐ下）
 *
 * ★入れ物は index.html ではなく、ここで作って差し込みます（css/style.css と index.html は本部のものです）。
 *   見た目は、いまある型（cash-grid__sec・cash-minus__head・cash-msg）を借ります。
 */
/**
 * 日報の日ごとの数が**困っているときだけ**出す札（売上の表の下）
 *   出すとき … 売上の分からない日がある／読めなかった／読んでいる
 *   普段     … 何も出しません（★ko-dai さんの指示・2026-09-23「説明の文は出しません」）
 *
 * ★2026-09-26、炭まろ・ちゃこるで「23日より前の売上が累計に入っていない」と ko-dai さんから。
 *   日ごとの読みは失敗しても黙って進む作りで、**読めていないことが画面から分かりませんでした**。
 *   累計から抜けている日・いつ読んだか・読めなかったわけを出し、その場で読み直せるようにします（黙って失敗しない）。
 */
function journal日ごとの札(store, y, m, d) {
  const key = `${store}/${y}-${m}`;
  const 無い = journal売上の無い日(store, y, m, d);
  const 書いていない = journal日報に書いていない日(store, y, m, d);
  const 読んでいる = !!日ごと読んでいる[store];
  const 失敗 = 日ごとの失敗[key];
  if (!無い.length && !書いていない.length && !読んでいる && !失敗) return '';
  const 覚え = NippouDays.get(store, y, m);
  const 読める = !!(Sync.enabled && Sync.enabled() && Sync.pin() && (nippouTestFor(store) || NippouFolders.get(store)));
  const 行 = [];
  if (無い.length) {
    // 続いている日はまとめます（1・2・3・5 → 1〜3・5）
    const 組 = [];
    無い.forEach((n) => {
      const 前 = 組[組.length - 1];
      if (前 && 前[1] === n - 1) 前[1] = n; else 組.push([n, n]);
    });
    const 文 = 組.map(([a, b]) => (a === b ? `${a}` : `${a}〜${b}`)).join('・');
    行.push(`<b style="color:var(--ng)">売上の分からない日：${文}日</b>（累計に入っていません。定休日は除きます）`);
  }
  if (書いていない.length) {
    // ★日報のまとめ（スプレッドシート）には入っていない日です。累計はアプリの記録で足しています（2026-10-01）
    行.push(`<b style="color:var(--ng)">日報に売上がまだ書かれていない日：${書いていない.join('・')}日</b>（累計はアプリの記録で足しています。日報のまとめには入っていません）`);
  }
  if (読んでいる) {
    行.push('日報の日ごとの数を読んでいます…（1分ほどかかることがあります）');
  } else if (失敗) {
    行.push(`<b style="color:var(--ng)">日報の日ごとの数を読めませんでした</b>（${journalEsc(失敗)}）`);
  } else if (覚え && 覚え.at) {
    const t = new Date(覚え.at);
    行.push(`日報の日ごとの数は ${t.getMonth() + 1}/${t.getDate()} ${t.getHours()}:${pad2(t.getMinutes())} に読んだものです`);
  } else {
    行.push(読める ? '日報の日ごとの数は、まだ読んでいません'
      : '日報の日ごとの数は読んでいません（合言葉と、マネージの日報フォルダが要ります）');
  }
  const ボタン = (読める && !読んでいる)
    ? '<br><button type="button" class="btn" data-ritsu="reload" '
      + 'style="margin-top:6px;padding:6px 10px;font-size:12.5px;min-height:0">日報から読み直す</button>'
    : '';
  return `<div style="margin-top:8px;font-size:12px;color:var(--text-sub);line-height:1.6">${行.join('<br>')}${ボタン}</div>`;
}

/* ------------------------------------------------------------
 *  日ごとの内わけ（2026-10-01・ko-dai さん「累計がずれています」のため）
 *
 *  2026-10-01、9月30日の累計が日報のまとめと4店舗で合いませんでした（2店舗は合っていました）。
 *  売上の分からない日の札は出ていなかった＝どの日も数はある。**どの日の、どの数が違うのか**を見つけるためのものです。
 *  ★累計に足した数を、日ごとに出します（日・税込・税抜・どこの数か）。
 *      日報         … 日報の日のページの数（日ごとの読み。過ぎた日はこちらが正）
 *      アプリの記録 … 日報の数がない日に、アプリの記録（ジャーナルの写真）の数で埋めた日
 *      アプリ       … 開いている日。打っている数を使います（打っている最中に変わらないように）
 *  ★日報の数とアプリの数が**両方あって違う日**は、両方を出して ★ を付けます（どちらかが直された日です）。
 *  ★開いている日に、アプリに売上がなく日報にはあるのに、足していない形も ★ で出します。
 *  ★普段は閉じておきます（押したときだけ。中身は描くたびに作り直すので、開いているかは journal内わけを開いている に覚えます）。
 *  ★金額はこのファイルに書きません。画面に出すだけです。
 * ---------------------------------------------------------- */
let journal内わけを開いている = false;
/* ★日報のまとめの累計（税込・税抜）。内わけを開いたときだけ読みます（会議資料・昨対と同じ GAS の nippou の now）。
     ★端末に覚えません（まとめは毎日変わるため）。この画面の中だけです。'店舗/年-月' → { 読んでいる, 税込, 税抜, 名, なぜ } */
const 内わけのまとめ = {};

async function journal内わけのまとめLoad(store, y, m) {
  const key = `${store}/${y}-${m}`;
  内わけのまとめ[key] = { 読んでいる: true };
  try {
    const res = await askAgain('nippou', {
      y, m, stores: [{ id: store, folder: NippouFolders.idOf(store), cells: nippouAsk(store, y, m) }],
    }, { ms: ASK_上限.読む });
    if (!res || !res.ok) { 内わけのまとめ[key] = { なぜ: (res && res.error) || '返事がありません' }; return; }
    const 今 = ((res.stores || {})[store] || {}).now;
    if (!今 || 今.error) { 内わけのまとめ[key] = { なぜ: (今 && 今.error) || '今月の日報が読めません' }; return; }
    const o = nippouPick(store, nippouYm(y, m), 今);
    内わけのまとめ[key] = {
      税込: typeof o.inc === 'number' ? o.inc : null,
      税抜: typeof o.ex === 'number' ? o.ex : null,
      名: 今.name || '',
    };
  } catch (e) {
    内わけのまとめ[key] = { なぜ: String((e && e.message) || e) };
  } finally {
    if (state.storeId === store) render();
  }
}

/** まとめの行（読む・読んでいる・読めない・差） */
function journal内わけのまとめの文(store, y, m, 税込, 税抜, 書いていない税込 = 0, 書いていない税抜 = 0) {
  const key = `${store}/${y}-${m}`;
  const ま = 内わけのまとめ[key];
  const 円 = (n) => (n === null || n === undefined ? '—' : Number(n).toLocaleString('ja-JP'));
  const 読める = !!(Sync.enabled && Sync.enabled() && Sync.pin() && NippouFolders.get(store));
  if (!ま) {
    if (!読める) return '日報のまとめは読めません（合言葉と、マネージの日報フォルダが要ります）';
    // ★重い読み（社員の月額・日ごとの数・昨年）と重ねません。終わると描き直されるので、そのときに始まります
    if (!社員聞いている[store] && !日ごと読んでいる[store] && !昨年聞いている[store]) journal内わけのまとめLoad(store, y, m);
    return '日報のまとめを読んでいます…';
  }
  if (ま.読んでいる) return '日報のまとめを読んでいます…';
  if (ま.なぜ) return `日報のまとめを読めませんでした（${journalEsc(ま.なぜ)}）`;
  const 差 = (a, b) => (a === null || b === null ? '' : (a === b ? '<span style="color:var(--ok)">同じ</span>'
    : `<b style="color:var(--ng)">差 ${(b - a > 0 ? '+' : '−') + Math.abs(b - a).toLocaleString('ja-JP')}</b>`));
  /* ★日報にまだ書いていない日の分は、まとめに入っていません。差のうち、その分を分けて出します（2026-10-01）。
       残りが 0 なら、日報に書けばまとめと合います。残りがあれば、日報とアプリのどちらかの数が違います（★の日） */
  let 書いていない文 = '';
  if (書いていない税込 || 書いていない税抜) {
    const 残り = (a, b, w) => (a === null ? null : b - a - w);
    const 残込 = 残り(ま.税込, 税込, 書いていない税込);
    const 残抜 = 残り(ま.税抜, 税抜, 書いていない税抜);
    const 合う = 残込 === 0 && 残抜 === 0;
    書いていない文 = `<br>このうち、日報にまだ書いていない日の分：税込 ${円(書いていない税込)}・税抜 ${円(書いていない税抜)}`
      + (合う ? '（<span style="color:var(--ok)">それを除けばまとめと同じ</span>）'
        : `（それを除いた差：税込 ${円(残込)}・税抜 ${円(残抜)}）`);
  }
  return `日報のまとめ（日報に書いてある日までの累計）：税込 ${円(ま.税込)} ${差(ま.税込, 税込)}・税抜 ${円(ま.税抜)} ${差(ま.税抜, 税抜)}`
    + 書いていない文
    + '<br><span style="color:var(--text-weak)">差は「この内わけの合計 − まとめ」です。月の終わりの日を開いて見くらべてください</span>';
}

/** その日の、アプリ側の売上（開いている日は打っている数、過ぎた日は記録の数）。なければ null */
function journal内わけのアプリ(store, dateStr, いまの日) {
  let 分;
  if (いまの日) {
    分 = journal率の売上(cashEdit.j, cashEdit.sure, cashEdit.手);
  } else {
    const items = (Store.getDay(store, dateStr) || {}).items || {};
    const 記 = (items[CASH_ITEM] && items[CASH_ITEM].value) || null;
    分 = journal率の売上(記 && 記.j, null, 記 && 記.h);
  }
  return (分.税込 !== null || 分.税抜 !== null) ? 分 : null;
}

/**
 * 過ぎた日の中身を、記録から開いている日と同じ形（cashEdit の j・sure・手・m）に組み立てます
 * ★renderCash がその日を開いたときと同じ決まりです（書きかけがあればそちら。読めた欄は確かとみなす）
 */
function journal記録の編(store, dateStr) {
  const saved = cashOf(store, dateStr);
  const 書きかけ = cashHandOf(store, dateStr);
  const j = saved && saved.j ? saved.j : null;
  return {
    j: j ? { ...j } : {},
    sure: j ? Object.keys(j).reduce((o, k) => { o[k] = true; return o; }, {}) : {},
    手: 書きかけ.j手 !== undefined ? { ...書きかけ.j手 } : { ...((saved && saved.h) || {}) },
    m: (書きかけ.m && Object.keys(書きかけ.m).length) ? { ...書きかけ.m } : { ...((saved && saved.m) || {}) },
  };
}

/**
 * 日報に売上がまだ書かれていない日の「わけ」（ko-dai さん・2026-10-01「書き忘れかどうか見分ける方法はありますか」）
 *   ① アプリが日報に書けたときは、その日の記録（書きかけ）に「書いた数」（wrote）を残しています（全部の端末に届きます）
 *   ② 支払いの合計が税込売上と合わない日は、赤い札が出て「ジャーナルの5つを日報に書く」が押せません
 * ★どの端末で開いても分かります（押した端末にしか残らない「書けませんでした」の知らせと違い、記録から出します）
 */
function journal書いていないわけ(store, dateStr, いまの日) {
  const 記 = journal書いた記録(store, dateStr);
  if (記.五つ) {
    // ★読み直す前の写しのせいなら、ここには来ません（journal内わけの1日 が先に分けます）。読んだあとに書いた記録があるのに日報が 0 の日です
    return 'アプリから日報に書いた記録があります（書いたあとに日報から消えたか、別のファイルに書いた見込み）';
  }
  const 他の記録 = 記.他だけ ? '（仕入・人件費などは書いた記録があります）' : '';
  const 合 = journal支払の合計(store, いまの日 ? cashEdit : journal記録の編(store, dateStr));
  if (合.売上 === null) {
    return `アプリから日報に書いた記録はありません${他の記録}。税込売上が読めていないので、この日は日報に書けません`;
  }
  if (!合.ok) {
    const 差 = `${合.差 < 0 ? '−' : '+'}${Math.abs(合.差).toLocaleString('ja-JP')}`;
    return `アプリから日報に書いた記録はありません${他の記録}。支払いの合計が税込売上と合わない（差 ${差}）ので、`
      + 'この日は赤い札が出て日報に書けません';
  }
  return `アプリから日報に書いた記録はありません${他の記録}。支払いの合計は合っていて、押せる状態です（書き忘れの見込み）`;
}

/** 1日分の行（使った数・どこの数か・★のわけ） */
function journal内わけの1日(store, y, m, i, d) {
  const dateStr = ymd(y, m, i);
  const いまの日 = i === d;
  const 使った = journal率の1日(store, dateStr, いまの日);
  const 日報 = journal日報の日(store, dateStr);
  const 日報の売上 = journal日報に売上がある(日報) ? 日報 : null;   // ★0 と空は「まだ書いていない」
  const アプリ = journal内わけのアプリ(store, dateStr, いまの日);
  const 足した = 使った.税込 !== null || 使った.税抜 !== null;
  let どこ;
  if (!足した) どこ = Closed.isClosed(store, y, m, i) ? '定休日' : '分からない';
  else if (いまの日) どこ = アプリ ? 'アプリ' : '日報';   // ★アプリに売上がなければ、日報の数を足しています（journal率の1日）
  else どこ = (日報の売上 || !アプリ) ? '日報' : 'アプリの記録';
  const 違う = !!(日報の売上 && アプリ && (日報の売上.税込 !== アプリ.税込 || 日報の売上.税抜 !== アプリ.税抜));
  const 足していない = !足した && !!日報の売上;   // ★日報にはあるのに足していない（開いている日にだけ起こりえます）
  // ★日報に売上がまだ書かれていないのに、アプリの数で足した日（日報のまとめには入っていない分）
  const 日報に売上なし = !!(日報 && !日報の売上 && アプリ && 足した);
  // ★ただし、日報の日ごとの数を読んだ**あと**に日報へ書いた日は、日報には書いてあります（読み直す前の写しが 0 なだけ）
  const 記 = 日報に売上なし ? journal書いた記録(store, dateStr) : null;
  const 読み直し前 = !!(記 && 記.読み直し前);
  const 書いていない = 日報に売上なし && !読み直し前;
  const わけ = 書いていない ? journal書いていないわけ(store, dateStr, いまの日) : '';
  return { i, 使った, 日報: 日報の売上, アプリ, 足した, どこ, 違う, 足していない, 書いていない, わけ, 読み直し前, 読んだ: 記 ? 記.読んだ : '' };
}

function journal日ごとの内わけ(store, y, m, d) {
  const ボタン = (文) => `<button type="button" class="linkbtn" data-ritsu="uchiwake" `
    + `style="display:inline-block;margin:6px 0 0;padding:4px 0;font-size:12.5px">${文}</button>`;
  // ★率の表の下には説明の文を出しません（ko-dai さんの指示・2026-09-23）。ボタンの名前だけにします
  if (!journal内わけを開いている) return `<div>${ボタン('日ごとの内わけを見る')}</div>`;
  const 円 = (n) => (n === null || n === undefined ? '—' : Number(n).toLocaleString('ja-JP'));
  const 枠 = 'padding:3px 6px;border-bottom:1px solid var(--line-2)';
  const 行 = [];
  const 数え = {};
  let 税込 = 0;
  let 税抜 = 0;
  let 書いていない税込 = 0;
  let 書いていない税抜 = 0;
  let 印の数 = 0;
  for (let i = 1; i <= d; i++) {
    const r = journal内わけの1日(store, y, m, i, d);
    数え[r.どこ] = (数え[r.どこ] || 0) + 1;
    if (r.足した) { 税込 += r.使った.税込 || 0; 税抜 += r.使った.税抜 || 0; }
    if (r.書いていない) { 書いていない税込 += r.使った.税込 || 0; 書いていない税抜 += r.使った.税抜 || 0; }
    const 印 = r.違う || r.足していない || r.書いていない;
    if (印) 印の数 += 1;
    const 曜 = DOW[new Date(y, m - 1, i).getDay()];
    行.push(`<tr${印 ? ' style="background:color-mix(in srgb,var(--ng) 9%,transparent)"' : ''}>`
      + `<td style="${枠};white-space:nowrap">${印 ? '★' : ''}${m}/${i}（${曜}）</td>`
      + `<td style="${枠};text-align:right">${r.足した ? 円(r.使った.税込) : '—'}</td>`
      + `<td style="${枠};text-align:right">${r.足した ? 円(r.使った.税抜) : '—'}</td>`
      + `<td style="${枠};white-space:nowrap;color:var(--text-sub)">${r.どこ}</td></tr>`);
    if (r.違う) {
      行.push(`<tr><td colspan="4" style="${枠};font-size:11.5px;color:var(--ng)">`
        + `日報 ${円(r.日報.税込)}／${円(r.日報.税抜)}　アプリ ${円(r.アプリ.税込)}／${円(r.アプリ.税抜)}（どちらかが直されています）</td></tr>`);
    }
    if (r.読み直し前) {
      const t = r.読んだ ? new Date(r.読んだ) : null;
      const いつ = t && !Number.isNaN(t.getTime()) ? `${t.getMonth() + 1}/${t.getDate()} ${t.getHours()}:${pad2(t.getMinutes())}` : '';
      行.push(`<tr><td colspan="4" style="${枠};font-size:11.5px;color:var(--text-sub)">`
        + `日報には書いてあります（アプリが覚えている日報の数は${いつ ? ` ${いつ} に読んだもので、` : ''}書く前のものです。「日報から読み直す」で日報の数になります）</td></tr>`);
    }
    if (r.書いていない) {
      行.push(`<tr><td colspan="4" style="${枠};font-size:11.5px;color:var(--ng)">`
        + '日報に売上がまだ書かれていません（アプリの記録で足しています。日報のまとめには入っていません）'
        + `${r.わけ ? `<br>${r.わけ}` : ''}</td></tr>`);
    }
    if (r.足していない) {
      行.push(`<tr><td colspan="4" style="${枠};font-size:11.5px;color:var(--ng)">`
        + `日報には ${円(r.日報.税込)}／${円(r.日報.税抜)} があるのに、累計に足していません（アプリに売上の数がないため）</td></tr>`);
    }
  }
  const 内わけ = ['日報', 'アプリの記録', 'アプリ', '定休日', '分からない']
    .filter((k) => 数え[k]).map((k) => `${k} ${数え[k]}日`).join('・');
  return `<div style="margin-top:8px;font-size:12px;line-height:1.5">`
    + `<p style="margin:0 0 4px;color:var(--text-sub)">${m}/1〜${m}/${d} に足した数（${内わけ}）`
    + `${印の数 ? `<br><b style="color:var(--ng)">★の日が ${印の数}日 あります</b>` : ''}`
    + `<br>${journal内わけのまとめの文(store, y, m, 税込, 税抜, 書いていない税込, 書いていない税抜)}</p>`
    + `<table style="width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums">`
    + `<tr style="color:var(--text-sub)"><th style="${枠};text-align:left;font-weight:600">日</th>`
    + `<th style="${枠};text-align:right;font-weight:600">税込</th><th style="${枠};text-align:right;font-weight:600">税抜</th>`
    + `<th style="${枠};text-align:left;font-weight:600">どこの数</th></tr>`
    + 行.join('')
    + `<tr style="font-weight:700"><td style="${枠}">合計</td><td style="${枠};text-align:right">${円(税込)}</td>`
    + `<td style="${枠};text-align:right">${円(税抜)}</td><td style="${枠}"></td></tr>`
    + `</table>${ボタン('内わけを閉じる')}</div>`;
}

function renderRitsuBox() {
  const 置き場 = el.cashGrid || el.cashMinusGo || el.cashMinusNote || el.cashMinus;
  if (!置き場) return;
  if (!el.cashRitsu) {
    const box = document.createElement('div');
    box.id = 'cashRitsu';
    box.className = 'cash-grid__sec';
    box.style.containerType = 'inline-size';   // ★売上の字の大きさを、この入れ物の幅から決めます（下の cqw）
    // ★「日報から読み直す」（日ごとの数）。中身は描くたびに作り直すので、押したのは入れ物で受けます
    box.addEventListener('click', (e) => {
      // ★「日ごとの内わけ」を開く・閉じる（押したときだけ出します）
      const 内 = e.target && e.target.closest ? e.target.closest('[data-ritsu="uchiwake"]') : null;
      if (内) {
        journal内わけを開いている = !journal内わけを開いている;
        // ★開くたびに、まとめを読み直します（まとめは毎日変わるため）
        if (journal内わけを開いている) delete 内わけのまとめ[`${state.storeId}/${state.y}-${state.m}`];
        render();
        return;
      }
      const b = e.target && e.target.closest ? e.target.closest('[data-ritsu="reload"]') : null;
      if (!b || 日ごと読んでいる[state.storeId]) return;
      delete 日ごとAuto[`${state.storeId}/${state.y}-${state.m}`];
      journal日ごとLoad();
    });
    el.cashRitsu = box;
  }
  // ★欄が作り直されると、こちらが前の入れ物の下に取り残されます。毎回つなぎ直します
  if (el.cashRitsu.previousElementSibling !== 置き場) {
    置き場.insertAdjacentElement('afterend', el.cashRitsu);
  }

  const { 今日, 月 } = journal率まとめ(state.storeId, state.y, state.m, state.d);
  const 日率 = journal率(今日);
  const 月率 = journal率(月);
  const 足す = (a, b) => (a === null || b === null ? null : a + b);

  const 円 = (n) => (n === null || n === undefined ? '—' : '¥' + cashText(n));
  /* ★表は2つです（ko-dai さんの指示・2026-09-25。紙の表と同じ並び）。
       総合計       … 人件費に社員を入れる
       アルバイトのみ … 社員を入れない（原材料費率は同じ数です） */
  const 表 = (名, 人日, 人月) => ({
    名,
    行: [
      ['原材料費率', 日率.原価率, 月率.原価率],
      ['人件費率', 人日, 人月],
      ['F/L比率', 足す(日率.原価率, 人日), 足す(月率.原価率, 人月)],
    ],
  });
  const 表たち = [
    表('総合計', 日率.人件費率, 月率.人件費率),
    表('アルバイトのみ', 日率.アルバイト人件費率, 月率.アルバイト人件費率),
  ];

  // ★css/style.css は本部のものなので、表の見た目はここで付けます
  /* ★縦の線は、3つの表でそろえます（ko-dai さんの指示・2026-09-26）。
       列の幅を中身の長さにまかせると、表ごとに幅が変わって線がずれます（売上の表が一番ずれていました）。
       ★二重線は、線を重ねる形（border-collapse:collapse）だと、縦の線が二重線のすき間で途切れます。
       線を重ねない形にして、どのマスも右と下の線だけを持ちます（上と左は表の線） */
  const 列 = '<colgroup><col style="width:31%"><col style="width:34.5%"><col style="width:34.5%"></colgroup>';
  const 表の形 = 'width:100%;table-layout:fixed;border-collapse:separate;border-spacing:0;'
    + 'border-top:1px solid var(--line);border-left:1px solid var(--line)';
  const 枠 = 'border-right:1px solid var(--line);border-bottom:1px solid var(--line);padding:6px 8px;white-space:nowrap';
  const 見出しの枠 = `${枠};text-align:center;font-weight:400;font-size:12.5px;color:var(--text-sub)`;
  const 見出しの行 = `<tr><th style="${見出しの枠}">項目</th><th style="${見出しの枠}">当日</th>`
    + `<th style="${見出しの枠}">累計</th></tr>`;
  const 中 = [];
  中.push('<p class="cash-minus__head" style="margin:14px 0 8px;font-weight:700">'
    + '原価率・人件費率</p>');
  表たち.forEach((t, n) => {
    中.push(`<p style="margin:${n ? 14 : 0}px 0 6px;font-size:13.5px;font-weight:700">${t.名}</p>`);
    中.push(`<table style="${表の形};font-size:15px">${列}`);
    中.push(見出しの行);
    t.行.forEach(([名, 日, 月分], i) => {
      // ★F/L比率の上は二重線（紙の表と同じ）。上の行の下の線を二重にします
      const 下 = i === t.行.length - 2 ? ';border-bottom:3px double var(--line)' : '';
      中.push(`<tr><td style="${枠}${下};text-align:center;font-size:13.5px">${名}</td>`
        + `<td style="${枠}${下};text-align:right">${journal率の文(日)}</td>`
        + `<td style="${枠}${下};text-align:right;font-weight:700">${journal率の文(月分)}</td></tr>`);
    });
    中.push('</table>');
  });
  /* ★売上（税抜は ko-dai さんの指示・2026-09-23。税込を上に足して目立たせたのは 2026-09-26）。
       率ではなく金額なので、表の外に置きます。見出しと「当日・累計」の行を付けて、どちらの数か分かるようにします。
       ★金額は長いので、字の大きさは「列の幅 ÷ 一番長い金額の字数」で決めます（列の幅は率の表とそろえたので、広げられません）。
         字1つの幅は、字の大きさの 0.62 倍と見ます（太字の数字とコンマ・¥ を測った値に少し余りを足しました）。
         列の中の幅は、表の幅の 34.5% から左右の余白 12px を引いたもの。cqw は入れ物（el.cashRitsu）の幅の1%です。
         cqw の分からない古い端末では、前に書いた 15px になります（7桁までは375幅で入ります） */
  const 長さ = Math.max(...[今日.税込, 月.税込, 今日.税抜, 月.税抜].map((n) => 円(n).length));
  const 売上の字 = `font-size:15px;font-size:min(17px,calc((34.5cqw - 12px) / ${(長さ * 0.62).toFixed(2)}));`
    + 'font-weight:700;font-variant-numeric:tabular-nums;padding-left:6px;padding-right:6px';
  中.push('<p class="cash-minus__head" style="margin:18px 0 6px;font-weight:700">売上</p>');
  // ★色は、お金まわりの緑（--money）をうすく敷きます。color-mix の分からない端末では色が付かないだけです
  中.push(`<table style="${表の形};background:var(--surface-2);background:color-mix(in srgb,var(--money) 8%,var(--surface))">${列}`);
  中.push(見出しの行);
  [['税込売上', 今日.税込, 月.税込], ['税抜売上', 今日.税抜, 月.税抜]].forEach(([名, 日, 月分]) => {
    中.push(`<tr><td style="${枠};text-align:center;font-size:13.5px;font-weight:700">${名}</td>`
      + `<td style="${枠};text-align:right;${売上の字}">${円(日)}</td>`
      + `<td style="${枠};text-align:right;${売上の字}">${円(月分)}</td></tr>`);
  });
  中.push('</table>');
  中.push(journal日ごとの札(state.storeId, state.y, state.m, state.d));
  中.push(journal日ごとの内わけ(state.storeId, state.y, state.m, state.d));

  /* ★説明の文は出しません（ko-dai さんの指示・2026-09-23）。
       ★代わりに、**数が出せないときは「—」**のままにします。0% と書くと、
         「入っていない」と「本当に0」が見分けられなくなります。 */

  el.cashRitsu.innerHTML = 中.join('');
}

/* ------------------------------------------------------------
 *  売上の進み具合 … ◯月目標・昨対（ko-dai さん・2026-09-26）
 *
 *  率の表の下に、枠を2つ並べます（会議資料の年間目標と同じ形。style.css の goal-card を借ります）。
 *    ◯月目標 … その月の目標売上に対して、累計がどこまで来たか。★最低・予想・目標の3段で、
 *               円グラフと金額を3つ横に並べます（ko-dai さんの指示・2026-10-01。枠は1つのまま）
 *    昨対     … 昨年の同じ月の売上（1か月分）に対して、累計がどこまで来たか
 *  ★目標の枠は3つ並べるので広く取ります。幅が足りない（スマホ）ときは、昨対の枠が下に回ります
 *    （flex の折り返し。style.css は本部のものなので、並べ方はここで書きます）。
 *  ★比べるのは**税抜**です（ko-dai さんの決め・2026-09-26。会議資料の年間目標と同じ）。
 *  ★累計は率の表と同じ数です（journal率まとめ の 月.税抜。その月の1日から、開いている日まで）。
 *  ★輪の外の短い線は「目安」＝ 開いている日 ÷ その月の日数（その日の売上がまだなら前の日まで）。遅れ・進みを言葉でも出します。
 *
 *  ★目標は**マネージだけで入れます**（ko-dai さんの指示・2026-09-26。はじめはこの画面で入れる形でしたが、
 *    同じ日に「マネージからのみ」に変えました）。ここは見るだけです。入っていなければ「目標金額が設定されていません」。
 *    置き場（記録 _salesgoal/<店舗>-<年>-<月>）と数にする決まりは js/config.js（ワークスとマネージの両方が使うため）。
 *    ★**金額をこのファイルに書かないこと**（GitHub Pages で誰でも読めます）。
 *  ★昨年の売上は自動です。会議資料の「日報から取り込む」と同じ口（GAS の nippou。gas/コード.gs）で、
 *    昨年の同じ月の日報の「まとめ」のページを読みます（★読むだけ・GAS は直していません）。
 *    読むマスも組み立ても会議資料と同じもの（nippouAsk・nippouPick・nippouCheck。js/config.js）を呼びます。
 *    ★読めた数は**記録に置いて、みんなの端末で分けます**（2026-10-01 から。下の「昨年の売上を分ける」）。
 *      昨年の数は変わらないので、どこかの1台が読めば、他の端末は読みに行きません。
 *    ★読めなかった（日報がない・形が合わない）ことは**端末ごと**に覚えて、6時間で読み直します。
 * ---------------------------------------------------------- */
/** 画面に出す文の < > & " を打ち消します（読めなかったわけ・日報の名前は、よそから来た文です） */
function journalEsc(s) {
  return String(s === null || s === undefined ? '' : s)
    .replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

/* ---- 昨年の同じ月の売上（端末ごとに覚えます。キーはこの年の年月です） ---- */
const JournalLastYear = {
  _key(storeId, y, m) { return `t3works.journalLastYear.${storeId}.${y}${pad2(m)}`; },
  get(storeId, y, m) {
    try { return JSON.parse(localStorage.getItem(this._key(storeId, y, m)) || 'null'); }
    catch (e) { return null; }
  },
  /** { 税抜: 数 | null, なぜ: 読めなかったわけ, 名: 読んだ日報の名前 } */
  save(storeId, y, m, o) {
    try {
      localStorage.setItem(this._key(storeId, y, m), JSON.stringify({ ...o, at: new Date().toISOString() }));
    } catch (e) { /* 入らなくても、読み直せば済みます */ }
  },
};

/* ---- 昨年の売上を分ける（ko-dai さん・2026-10-01「昨対をどの月も常に読み込んだ状態にできますか」） ----
 *  ★前は読んだ数を**端末ごと**にだけ覚えていたので、パソコンで出ていても、スマホは自分で読むまで出ませんでした。
 *    しかもスマホは、日ごとの数（重い読み。90秒まで待つ）が終わるまで昨年の読みを待つので、
 *    その前に画面を閉じると、開くたびに同じ所でやり直しになり、いつまでも出ませんでした（2026-10-01 のスマホの画面）。
 *  ★読めた数（税抜だけ）を記録 _lastyear/<店舗>-<年>-<月> の ex に置きます。同期で全部の端末に届きます。
 *    年と月は**開いている月**です（2026年10月の昨対＝2025年10月の数は _lastyear/<店舗>-2026-10）。
 *  ★置くのは数だけです。読んだ日報のファイルの名前は置きません（ファイルの名前に人の名前が入っていることがあります）。
 *  ★読めなかったこと（日報がないなど）は置きません。端末ごとに覚えて、6時間で読み直します。
 *  ★記録はスプレッドシートの写しに入ります（売上の数です。公開物には入りません）。
 */
const LAST_YEAR_STORE = '_lastyear';

/** みんなの記録にある、その月の昨年の税抜売上。なければ null */
function journal昨年の共有(storeId, y, m) {
  const rec = Store.getDay(LAST_YEAR_STORE, journal目標の入れ先(storeId, y, m));
  const v = rec && rec.items && rec.items.ex ? rec.items.ex.value : null;
  const n = Number(v);
  return v !== null && v !== '' && Number.isFinite(n) && n > 0 ? Math.round(n) : null;
}

/** 読めた数を記録に置きます（★同じ数がもう置いてあれば書きません。同期とシートの版履歴を増やさないため） */
function journal昨年を分ける(storeId, y, m, 税抜) {
  if (!(Number.isFinite(税抜) && 税抜 > 0) || journal昨年の共有(storeId, y, m) === 税抜) return;
  if (!Sync.enabled || !Sync.enabled() || !Sync.pin()) return;   // ★合言葉のない端末は書きません
  Store.setItem(LAST_YEAR_STORE, journal目標の入れ先(storeId, y, m), 'ex', { value: 税抜 });
}

/** その月の昨年の税抜売上（みんなの記録 → この端末の覚え の順に見ます）。なければ null */
function journal昨年の税抜(storeId, y, m) {
  const 共有 = journal昨年の共有(storeId, y, m);
  if (共有 !== null) return 共有;
  const 覚え = JournalLastYear.get(storeId, y, m);
  return 覚え && 覚え.税抜 > 0 ? 覚え.税抜 : null;
}

const 昨年の読み直し = 30 * 24 * 60 * 60 * 1000;
const 昨年Auto = {};
const 昨年聞いている = {};
const 昨年の失敗 = {};   // ★届かなかった（通信の失敗）とき。覚えには残さず、この画面の中だけで出します

/** 昨年を読みに行く月（開いている月と、それが今月なら来月も） */
function journal昨年の月たち(y, m) {
  const 月たち = [[y, m]];
  const 今 = new Date();
  /* ★来月の分を今月のうちに読んでおきます。月が変わった日の朝から、どの端末にも昨対が出ます
       （ko-dai さん・2026-10-01「どの月も常に読み込んだ状態に」。日報は月ごとに別のファイルなので、
       今年の来月のファイルがまだなくても、昨年の分は読めます） */
  if (y === 今.getFullYear() && m === 今.getMonth() + 1) {
    const 次 = new Date(y, m, 1);
    月たち.push([次.getFullYear(), 次.getMonth() + 1]);
  }
  return 月たち;
}

/** その月の昨年を、いま読みに行くか */
function journal昨年を読むか(store, y, m) {
  if (昨年Auto[`${store}/${y}-${m}`]) return false;          // この画面では1回だけ
  if (journal昨年の共有(store, y, m) !== null) return false;   // ★どこかの端末が読みました（昨年の数は変わりません）
  const 覚え = JournalLastYear.get(store, y, m);
  if (覚え && 覚え.at) {
    const 経った = Date.now() - new Date(覚え.at).getTime();
    if (経った < (覚え.税抜 ? 昨年の読み直し : 日ごとの読み直し)) return false;
  }
  return true;
}

function journal昨年Auto() {
  const store = state.storeId;
  const 月たち = journal昨年の月たち(state.y, state.m);
  // ★前の版で読んで、この端末だけが覚えている数は、みんなの記録へ移します（読み直さずに済みます）
  月たち.forEach(([y, m]) => {
    const 覚え = JournalLastYear.get(store, y, m);
    if (覚え && 覚え.税抜 > 0) journal昨年を分ける(store, y, m, 覚え.税抜);
  });
  const 読む = 月たち.find(([y, m]) => journal昨年を読むか(store, y, m));
  if (!読む) return;
  /* ★重い読みと重ねません。月額（社員）→ 日ごとの数 → 昨年、の順です。
       同時に走らせると、月額が「受け取れませんでした」で届かなかったことがあります（2026-09-25）。
       1つ読み終わると描き直されるので、来月の分はそこから続けて読みます */
  if (社員聞いている[store] || 日ごと読んでいる[store] || 昨年聞いている[store]) return;
  if (!Sync.enabled || !Sync.enabled() || !Sync.pin()) return;
  if (!NippouFolders.get(store)) return;
  昨年Auto[`${store}/${読む[0]}-${読む[1]}`] = true;
  journal昨年Load(store, 読む[0], 読む[1]);
}

async function journal昨年Load(store, y, m) {
  const key = `${store}/${y}-${m}`;
  // ★どの月を読んでいるかを置きます（来月の分を先に読んでいるとき、開いている月を「読んでいます」と出さないため）
  昨年聞いている[store] = `${y}-${m}`;
  delete 昨年の失敗[key];
  try {
    // ★描いている途中から呼ばれます。描き終わってから「読んでいます…」に描き直します
    await Promise.resolve();
    if (state.storeId === store) render();
    /* ★読むだけなので、届かなかったときは静かに送り直します（askAgain）。
         日報を2つ（今年と昨年）開くので少し重く、重ねて送る（hedge）はしません */
    const res = await askAgain('nippou', {
      y, m, stores: [{ id: store, folder: NippouFolders.idOf(store), cells: nippouAsk(store, y, m) }],
    }, { ms: ASK_上限.読む });
    if (!res || !res.ok) {
      昨年の失敗[key] = (res && res.error) || '返事がありません';
      console.warn('昨年の売上を読めませんでした', store, 昨年の失敗[key]);
      return;
    }
    const 昨 = ((res.stores || {})[store] || {}).last;
    if (!昨 || 昨.error) {
      JournalLastYear.save(store, y, m, { 税抜: null, なぜ: (昨 && 昨.error) || '昨年の日報が読めません' });
      return;
    }
    // ★会議資料と同じ組み立てと検算です。日報としてありえない数なら、入れずに知らせます
    const o = nippouPick(store, nippouYm(y - 1, m), 昨);
    const 変 = nippouCheck(o);
    if (変) {
      JournalLastYear.save(store, y, m, { 税抜: null, なぜ: 変, 名: 昨.name || '' });
      return;
    }
    JournalLastYear.save(store, y, m, { 税抜: o.ex, 名: 昨.name || '' });
    journal昨年を分ける(store, y, m, o.ex);   // ★みんなの端末にも届けます（数だけ。日報の名前は置きません）
  } catch (e) {
    昨年の失敗[key] = String((e && e.message) || e);
    console.warn('昨年の売上を読めませんでした', store, e);
  } finally {
    delete 昨年聞いている[store];
    if (state.storeId === store) render();
  }
}

/** 目安との差の文と、遅れているか（比 … 今 ÷ 相手） */
function journal目安との差(比, 目安) {
  const 差 = (比 - 目安) * 100;
  const 遅れ = 差 < 0;
  return { 遅れ, 文: Math.abs(差) < 0.05 ? '±0%' : `${遅れ ? '−' : '+'}${Math.abs(差).toFixed(1)}%` };
}

/**
 * 輪1つ（目標の3つと昨対で同じ絵を使います。会議資料の goalCard と同じ形。★あちらは会議の持ち物なので、呼ばずに同じ作りで書きます）
 *   比 … 今 ÷ 相手 ／ 目安 … 開いている日 ÷ 日数 ／ 数を出さない（今が分からない・相手がない）ときは「—」
 *   空 … 相手がない（目標が入っていない段）。輪の下地だけを出し、目安の線も引きません
 */
function journal輪({ 名, 比, 目安, 数を出す, 空 }) {
  const R = 42;
  const C = 2 * Math.PI * R;
  const 輪 = Math.min(比, 1);                        // 輪は100%で止め、数は本当の値を出します
  const a = (目安 * 2 * Math.PI) - Math.PI / 2;      // 目安の線の角度（12時から時計回り）
  return `
      <svg class="goal-ring" viewBox="0 0 100 100" role="img" aria-label="${名} ${空 || !数を出す ? '—' : (比 * 100).toFixed(1) + '%'}">
        <circle class="goal-ring__bg" cx="50" cy="50" r="${R}"></circle>
        ${空 ? '' : `<circle class="goal-ring__fill" cx="50" cy="50" r="${R}"
                stroke-dasharray="${(C * 輪).toFixed(1)} ${C.toFixed(1)}"
                transform="rotate(-90 50 50)"></circle>
        <line class="goal-ring__pace"
              x1="${(50 + (R - 9) * Math.cos(a)).toFixed(1)}" y1="${(50 + (R - 9) * Math.sin(a)).toFixed(1)}"
              x2="${(50 + (R + 9) * Math.cos(a)).toFixed(1)}" y2="${(50 + (R + 9) * Math.sin(a)).toFixed(1)}"></line>`}
        <text class="goal-ring__pct" x="50" y="54">${空 || !数を出す ? '—' : (比 * 100).toFixed(1) + '%'}</text>
      </svg>`;
}

/* ★枠の幅の取り方（flex の折り返し）。目標は3つ並べるので、昨対の2倍を取ります。
     2つ合わせて入らない幅（スマホ）では、昨対が目標の下に回り、どちらも横いっぱいになります */
const JOURNAL_目標の枠 = 'flex:2 1 320px;min-width:0';
const JOURNAL_昨対の枠 = 'flex:1 1 180px;min-width:0';

/**
 * 円グラフ1枚の枠（昨対）
 *   今 … 累計（税抜）／ 相手 … 昨年の売上 ／ 目安 … 開いている日 ÷ 日数
 */
function journal進みカード({ 名, 色, 今, 相手, 相手の名, こえた, 目安, 下, 形 }) {
  const 比 = 相手 && 今 !== null ? 今 / 相手 : 0;
  const 差 = journal目安との差(比, 目安);
  const 円 = (n) => (n === null || n === undefined ? '—' : yenMarkup(n));
  return `
    <section class="goal-card" style="--goal-color:${色};${形 || ''}">
      ${journal輪({ 名, 比, 目安, 数を出す: 今 !== null })}
      <p class="goal-card__name">${名}</p>
      <dl class="goal-card__rows">
        <div class="goal-row"><dt>累計</dt><dd>${円(今)}</dd></div>
        <div class="goal-row"><dt>${相手の名}</dt><dd>${円(相手)}</dd></div>
        <div class="goal-row goal-row--left"><dt>残り</dt><dd>${今 !== null && 今 >= 相手
          ? `<span class="goal-done">${こえた}</span>`
          : 円(今 === null ? 相手 : 相手 - 今)}</dd></div>
      </dl>
      <p class="goal-card__pace">
        <span class="goal-gap ${差.遅れ ? 'is-late' : 'is-ahead'}">${差.文}</span>
        <span class="goal-card__paceLabel">目安 ${Math.round(目安 * 100)}%</span>
      </p>
      ${下 || ''}
    </section>`;
}

/**
 * 目標の枠（★最低・予想・目標の3つを横に並べます。ko-dai さんの指示・2026-10-01）
 *   目標たち … { low, forecast, goal }（円。入っていない段は null）
 *   ★列ごとに、輪・段の名前・その段の金額・残り・目安との差。累計と目安は3つで同じなので、下に1回だけ出します
 *   ★金額は列の幅で字の大きさを決めます（cqw。スマホの1列は100px ほどしかありません）
 */
function journal目標の3つ({ 名, 色, 今, 目標たち, 目安 }) {
  const 円 = (n) => (n === null || n === undefined ? '—' : yenMarkup(n));
  const 列たち = JOURNAL_目標の段.map(({ id, 名: 段名 }) => {
    const 相手 = 目標たち[id];
    const 頭 = `<p class="goal-card__name">${段名}</p>`;
    if (相手 === null) {
      return `<div class="goal-col" style="min-width:0;container-type:inline-size">
        ${journal輪({ 名: 段名, 比: 0, 目安, 数を出す: false, 空: true })}${頭}
        <p style="margin:4px 0 0;font-size:11.5px;color:var(--text-weak);line-height:1.4">設定されて<wbr>いません</p>
      </div>`;
    }
    const 比 = 今 !== null ? 今 / 相手 : 0;
    const 差 = journal目安との差(比, 目安);
    const 残り = 今 !== null && 今 >= 相手
      ? '<span class="goal-done">こえました</span>'
      : `残り ${円(今 === null ? 相手 : 相手 - 今)}`;
    return `<div class="goal-col" style="min-width:0;container-type:inline-size">
        ${journal輪({ 名: 段名, 比, 目安, 数を出す: 今 !== null })}${頭}
        <p class="goal-col__yen" style="margin:3px 0 0;font-size:min(16px,13cqw);font-weight:800;font-variant-numeric:tabular-nums;white-space:nowrap">${円(相手)}</p>
        <p class="goal-col__left" style="margin:3px 0 0;font-size:min(13px,10.5cqw);font-weight:800;color:var(--goal-color);font-variant-numeric:tabular-nums;white-space:nowrap">${残り}</p>
        <p style="margin:7px 0 0"><span class="goal-gap ${差.遅れ ? 'is-late' : 'is-ahead'}">${差.文}</span></p>
      </div>`;
  });
  return `
    <section class="goal-card" style="--goal-color:${色};${JOURNAL_目標の枠}">
      <p class="goal-card__name" style="font-size:15px;margin-bottom:10px">${名}</p>
      <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;align-items:start">${列たち.join('')}</div>
      <dl class="goal-card__rows">
        <div class="goal-row"><dt>累計</dt><dd>${円(今)}</dd></div>
      </dl>
      <p class="goal-card__pace">
        <span class="goal-card__paceLabel">目安 ${Math.round(目安 * 100)}%（輪の外の線）</span>
      </p>
    </section>`;
}

/** 数がないときの枠（目標が未入力・昨年を読んでいる・読めない） */
function journal進みの空き({ 名, 色, 文, 下, 形 }) {
  return `
    <section class="goal-card" style="--goal-color:${色};${形 || ''}">
      <p class="goal-card__name">${名}</p>
      <p style="margin:10px 0 0;font-size:12.5px;color:var(--text-sub);line-height:1.5">${文}</p>
      ${下 || ''}
    </section>`;
}

/** 昨年をまだ読めていないわけ（★「合言葉と日報フォルダが要ります」と1つにまとめて出すと、
 *  順番を待っているだけのときも「設定が足りない」に見えます。2026-10-01 のスマホがそうでした） */
function journal昨年を待つわけ(store) {
  if (!Sync.enabled || !Sync.enabled() || !Sync.pin()) return '合言葉を入れると読めます';
  if (!NippouFolders.get(store)) return 'マネージで日報フォルダを登録すると読めます';
  if (社員聞いている[store] || 日ごと読んでいる[store]) return '日報の日ごとの数を読み終わったら、続けて読みます';
  return 'もうすぐ読みます';
}

function renderGoalBox() {
  if (!el.cashRitsu) return;
  if (!el.cashGoal) {
    const box = document.createElement('div');
    box.id = 'cashGoal';
    box.className = 'cash-grid__sec';
    box.addEventListener('click', journal目標の押した);
    el.cashGoal = box;
  }
  if (el.cashGoal.previousElementSibling !== el.cashRitsu) {
    el.cashRitsu.insertAdjacentElement('afterend', el.cashGoal);
  }
  const store = state.storeId;
  const { y, m, d } = state;
  const key = `${store}/${y}-${m}`;
  const 日数 = new Date(y, m, 0).getDate();
  const { 今日, 月 } = journal率まとめ(store, y, m, d);
  const 今 = 月.税抜;
  /* ★目安は「累計に入っている日まで」で数えます。その日の売上をまだ入れていない（夕方に開いた）ときは、
       累計は前の日までなので、目安も前の日までにします。今日までで数えると、いつも1日分遅れて見えます */
  const 目安の日 = (今日.税抜 === null && 今日.税込 === null) ? d - 1 : d;
  const 目安 = Math.min(Math.max(目安の日 / 日数, 0), 1);

  /* ★目標はマネージだけで入れます（ko-dai さんの指示・2026-09-26）。ここは見るだけで、入れる欄を出しません。
       3段とも入っていない月は「目標金額が設定されていません」（ko-dai さんの文）と出します。黙って消しません */
  const 目標たち = {};
  JOURNAL_目標の段.forEach(({ id }) => { 目標たち[id] = journal目標(store, y, m, id); });
  const 目標の名 = `${m}月目標`;
  const 小さいボタン = 'margin-top:10px;padding:6px 10px;font-size:12.5px;min-height:0';
  const 目標カード = JOURNAL_目標の段.every(({ id }) => 目標たち[id] === null)
    ? journal進みの空き({
      名: 目標の名, 色: 'var(--money)', 形: JOURNAL_目標の枠,
      文: '目標金額が設定されていません<br><span style="font-size:11.5px;color:var(--text-weak)">マネージの「月別の売上目標」で入れます</span>',
    })
    : journal目標の3つ({ 名: 目標の名, 色: 'var(--money)', 今, 目標たち, 目安 });

  const 昨 = JournalLastYear.get(store, y, m);
  const 昨の税抜 = journal昨年の税抜(store, y, m);
  const 昨の形 = { 名: '昨対', 色: 'var(--accent)', 形: JOURNAL_昨対の枠 };
  const 読み直す = `<button type="button" class="btn" data-goal="reload" style="${小さいボタン}">もう一度読む</button>`;
  let 昨対カード;
  if (昨の税抜 !== null) {
    昨対カード = journal進みカード({
      ...昨の形, 今, 相手: 昨の税抜, 相手の名: `${y - 1}年${m}月`, こえた: '昨年をこえました', 目安,
    });
  } else if (昨年聞いている[store] === `${y}-${m}`) {
    昨対カード = journal進みの空き({ ...昨の形, 文: `${y - 1}年${m}月の日報を読んでいます…` });
  } else if (昨年の失敗[key]) {
    昨対カード = journal進みの空き({
      ...昨の形, 文: `${y - 1}年${m}月の売上を読めませんでした（${journalEsc(昨年の失敗[key])}）`, 下: 読み直す,
    });
  } else if (昨 && 昨.なぜ) {
    昨対カード = journal進みの空き({
      ...昨の形, 文: `${y - 1}年${m}月の売上がありません（${journalEsc(昨.なぜ)}）`, 下: 読み直す,
    });
  } else {
    // ★黙って消さずに、読めていないことと、そのわけを出します
    昨対カード = journal進みの空き({
      ...昨の形, 文: `${y - 1}年${m}月の売上をまだ読めていません（${journal昨年を待つわけ(store)}）`,
    });
  }

  el.cashGoal.innerHTML = '<p class="cash-minus__head" style="margin:18px 0 8px;font-weight:700">売上の進み具合（税抜）</p>'
    + `<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:stretch">${目標カード}${昨対カード}</div>`;
}

/** 押したとき（★「もう一度読む」だけです。目標はここでは入れません） */
function journal目標の押した(e) {
  const b = e.target && e.target.closest ? e.target.closest('[data-goal]') : null;
  if (!b || b.dataset.goal !== 'reload') return;
  delete 昨年Auto[`${state.storeId}/${state.y}-${state.m}`];
  journal昨年Load(state.storeId, state.y, state.m);
}

function renderGridBox() {
  if (!el.cashGrid) {
    // ★入れ物は index.html ではなく、ここで作って差し込みます
    const box = document.createElement('div');
    box.id = 'cashGrid';
    // ★出前館の欄・一言・その書き込みボタン、の**あと**に置きます。
    //   el.cashMinus のすぐ後ろに入れると、あいだに割りこんで
    //   デリバリーのボタンが仕入より下へ回ってしまいます（実際にそうなりました）
    const 前 = el.cashMinusGo || el.cashMinusNote || el.cashMinus;
    前.insertAdjacentElement('afterend', box);
    el.cashGrid = box;
  }
  const w = cashGridNow();
  journal社員を入れる(w);        // ★社員の1日分（月額が分かっていれば、いつもその日の1日分・画面の中身だけ）
  /* ★社員の金額の欄の形（月額あり＝アプリが出す／未登録／まだ聞いていない）。変わったら欄を作り直します */
  const 社員の覚え = JournalStaff.get(state.storeId);
  const 社員の印 = journal社員の月額(state.storeId) !== null ? 'あり'
    : 社員聞いている[state.storeId] ? '聞いている'
    : (社員の覚え && 社員の覚え.月額 === null) ? '未登録'
    : (社員の覚え && 社員の覚え.聞けない) ? '聞けない' : '';

  /* ★作り直すのは、並びが変わったときだけです。
     打つたびに作り直すと、**打っている最中の欄が消えて作られ、
     スマホのキーボードが閉じます**（実際にそうなりました）。
     同期が終わるたびに render() が呼ばれる（js/sync.js）ので、
     打っているあいだにも何度も通ります。
     出前館の欄が平気なのは、そちらが作り直していないからです。 */
  const 印 = !w ? 'なし'
    : `${state.storeId}/${ymd(state.y, state.m, state.d)}/`
      + w.shiire.map((r) => r.name).join(',') + '|' + w.jinken.map((r) => r.name).join(',') + '|' + 社員の印
      + '|' + (w.隠した || 0);
  if (el.cashGrid.dataset.sign === 印) { renderGridFill(); cashGridAuto(); return; }
  /* ★打っている最中は作り直しません（キーボードが閉じます）。
       印を覚えないので、欄から離れたときに作り直されます。
     ★テンキーが指している欄も「打っている」に数えます。**focus が外れていても
       打ち込みは続いています。**ここを activeElement だけで見ていたせいで、
       打っている途中に欄ごと作り直され、ちがう仕入先へ飛んでいました。 */
  const 打っている = el.cashGrid.contains(document.activeElement)
    || (calcPadFor && el.cashGrid.contains(calcPadFor));
  if (打っている) { renderGridFill(); return; }
  el.cashGrid.dataset.sign = 印;
  el.cashGrid.innerHTML = '';

  if (!w) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn btn--sub';
    b.textContent = '日報から仕入先を読む';
    b.addEventListener('click', () => cashGridLoad());
    el.cashGrid.appendChild(b);
    cashGridAuto();          // ★はじめての店舗でも、裏で読みにいきます
    return;
  }

  const 節 = (見出し, 行, 入れ先, F名, G名) => {
    if (!行.length) return;
    // ★節ごとに入れ物を作ります。ボタンをその節の下に置くためです
    const sec = document.createElement('div');
    sec.className = 'cash-grid__sec';
    sec.dataset.part = 入れ先;
    const h = document.createElement('p');
    h.className = 'cash-minus__head';
    h.style.margin = '14px 0 8px';
    h.style.fontWeight = '700';
    /* ★仕入は「掛仕入」だけ出します（当日現金は隠します。ko-dai さん・2026-09-24）。
         ★人件費の F は「人数」なので、そのままです。 */
    h.textContent = `${見出し}（${cash出す列(入れ先, {}, F名, G名).map((x) => x[2]).join(' ／ ')}）`;
    sec.appendChild(h);

    const wrap = document.createElement('div');
    // ★1行に1件です。
    //   はじめ 'cash-minus'（2列のグリッド）を使い回したところ、
    //   1行に「名前＋入力2つ」が入るのに2列並べたため画面からはみ出し、
    //   仕入先の名前が縦書きになりました。ここは横に1件だけ並べます。
    //   ★css/style.css は本部のファイルなので、見た目はここで指定します。
    wrap.style.display = 'grid';
    wrap.style.gridTemplateColumns = '1fr';
    wrap.style.gap = '8px';
    wrap.style.marginBottom = '14px';
    行.forEach((r) => {
      const row = document.createElement('label');
      row.className = 'cash-minus__row';
      row.style.display = 'flex';
      row.style.alignItems = 'center';
      row.style.gap = '8px';
      const name = document.createElement('span');
      name.className = 'cash-minus__label';
      name.textContent = r.name;
      // 名前は幅を決めて折り返します。長い仕入先（〇〇食品（米）など）でも
      // 入力欄を押しつぶさないようにします
      name.style.flex = '0 0 6.5em';
      name.style.whiteSpace = 'normal';
      name.style.wordBreak = 'break-word';
      row.appendChild(name);
      // ★人数から金額を自動で入れる行（交通費）で、両方の欄を結ぶために持っておきます
      const 欄 = {};
      cash出す列(入れ先, r, F名, G名).forEach(([which, 式か, ラベル]) => {
        const i = document.createElement('input');
        i.type = 'text';
        i.inputMode = 'numeric';
        i.autocomplete = 'off';
        i.className = 'cash-minus__input';
        // ★16px 未満だと、iOS が触ったときに画面を勝手に拡大します
        i.style.fontSize = '16px';
        i.placeholder = ラベル;
        // ★min-width:0 が肝心です。これがないと、入力欄が縮まずに
        //   親からはみ出します（flex の初期値は min-width:auto のため）
        i.style.flex = '1 1 0';
        i.style.minWidth = '0';
        i.dataset.grid = 入れ先;
        i.dataset.name = r.name;
        i.dataset.col = which;
        i.dataset.colname = ラベル;      // ★テンキーの窓の見出しに使います
        const 持ち = (cashEdit[入れ先] || {})[r.name] || {};
        cash式の欄にする(i);       // ★押したら式・離れたら答え
        if (document.activeElement !== i) cash式を出す(i, 持ち[which] === undefined ? '' : 持ち[which]);
        // ★日報が計算しているマスには入れられません（式を壊さないため）
        i.readOnly = !!式か;
        if (式か) { i.placeholder = '日報が計算'; i.title = 'ここは日報の計算式です'; }
        // ★社員の金額の欄（2026-09-25）
        if (入れ先 === 'jinken' && which === 'g' && journal社員の行か(r.name)) {
          if (社員の印 === 'あり') {
            // アプリが出す欄。日報の式のマスでも、その日の1日分を出します（書くかは GAS が決めます）
            i.readOnly = true;
            i.placeholder = '金額';
            i.title = '社員の1日分（月額 ÷ その月の日数。端数は最後の日）';
          } else if (社員の印 === '未登録') {
            // 月額を聞いたら「未登録」だったとき（GAS のスクリプト プロパティ JOURNAL_STAFF）
            i.placeholder = '月額が未登録';
            i.title = (社員の覚え && 社員の覚え.なぜ) || '';
          } else if (社員の印 === '聞いている') {
            i.placeholder = '月額を聞いています…';
          } else if (社員の印 === '聞けない') {
            // 断られた・届かなかったとき（理由は欄の title。次に開いたとき、また聞きます）
            i.placeholder = '月額を聞けません';
            i.title = 社員の覚え.聞けない;
          }
        }
        i.addEventListener('input', () => {
          if (!cashEdit[入れ先][r.name]) cashEdit[入れ先][r.name] = {};
          cashEdit[入れ先][r.name][which] = i.value;
          /* ★人数を打ったら、金額を入れます（交通費 ＝ 人数 × 300円）。
               人数が空のときは金額に触りません。打ったものを勝手に消さないためです。
               金額のマスを日報が計算しているとき（readOnly）も触りません。 */
          const 単価 = 入れ先 === 'jinken' && which === 'f' ? jinkenAutoYen(r.name) : null;
          if (単価 !== null && 欄.g && !欄.g.readOnly && String(i.value).trim() !== '') {
            const 人 = cashMinusNum(i.value);
            if (人 !== null) {
              欄.g.value = cashText(人 * 単価);
              欄.g.dataset.raw = 欄.g.value;
              cashEdit[入れ先][r.name].g = 欄.g.value;
            }
          }
          cashHandSave();
          renderGridNote();
          renderGridButton();
          renderWroteStatus();        // ★日報に書けているか
        });
        i.addEventListener('blur', () => cashHandSave(true));
        calcPadBind(i);         // ★自前のテンキーを出します（＝や＋も打てます）
        欄[which] = i;
        row.appendChild(i);
      });
      wrap.appendChild(row);
    });
    sec.appendChild(wrap);
    // ★出していない仕入先があることを、ひとこと出します（黙って消さない。戻すのはマネージ）
    if (入れ先 === 'shiire' && w.隠した) {
      const 注 = document.createElement('p');
      注.dataset.gridHidden = String(w.隠した);
      注.style.cssText = 'margin:-6px 0 14px;font-size:12px;color:var(--text-weak)';
      注.textContent = `出していない仕入先：${w.隠した}件（マネージの「仕入明細に出さない仕入先」で決めています）`;
      sec.appendChild(注);
    }
    el.cashGrid.appendChild(sec);
  };

  節('④仕入明細', w.shiire, 'shiire', '当日現金', '掛仕入');
  節('⑤人件費', w.jinken, 'jinken', '人数', '金額');

  /* ★「日報から読み直す（仕入先が増えたとき）」は、現場の画面から外しました（ko-dai さんの指示・2026-09-27。
       現場で押されないように）。仕入先が増えたときは、マネージの「日報の仕入先の読み直し」で頼みます。
       頼まれた店の端末は、次にジャーナルを開いたとき、日報から静かに読み直します（cashGridAuto）。
       ★これがないと、増えた業者が**いつまでも出てきません**（月が替われば、その月分は自動で読みます） */

  // ★日報側で直された数を、手でも取り込めるようにします
  const 取 = document.createElement('button');
  取.type = 'button';
  取.className = 'btn btn--sub';
  取.style.fontSize = '12px';
  取.style.padding = '6px 12px';
  取.textContent = '日報の数を取り込む';
  取.addEventListener('click', () => cashPullFromNippou(false));
  el.cashGrid.appendChild(取);

  renderGridNote();

  renderGridButton();
  cashGridAuto();
}

/**
 * 作り直さずに、欄の中身と固まり具合だけを入れ直します
 *
 * ★打っている最中の欄には触りません。触ると入力の位置が飛びます。
 */
function renderGridFill() {
  if (!el.cashGrid) return;
  [...el.cashGrid.querySelectorAll('input[data-grid]')].forEach((i) => {
    if (cashTyping(i)) return;                    // ★打っている欄は、そのまま
    const 持ち = (cashEdit[i.dataset.grid] || {})[i.dataset.name] || {};
    const v = 持ち[i.dataset.col];
    cash式を出す(i, (v === undefined || v === null) ? '' : v);
  });
  renderGridNote();
  renderGridButton();
}

/**
 * 区分ごとの「日報に書く」ボタンを、その場に出し入れします
 *
 * ★入力のたびに呼びます。1つでも入っていれば出て、全部消せば引っ込みます。
 *   ここで欄ごと作り直すと、打っている途中で入力の位置が飛ぶので、
 *   ボタンだけを出し入れします。
 * ★区分ごとに分けているのは、書く先がそれぞれ別のマスだからです。
 *   仕入と人件費は写真と関係ないので、読み取りが通らなかった日でも書けます。
 */
function nippouPartButton(親, part, 文) {
  if (!親) return;
  let b = 親.querySelector(`.nippou-go[data-part="${part}"]`);
  /* ★★ボタンは**いつも出します。**入れたものがないときは、押せない見た目にします。

       それまでは、入れたものがないとボタンごと消していました。
       そのせいで「仕入れを書くボタンが消えている」と言われました
       （ko-dai さん・2026-09-13）。**消えたのか、まだ出ていないのかが
       見分けられません。**押せないボタンが見えている方が、
       「ここに入れれば書ける」と分かります。 */
  const 中身 = part === 'delivery'
    ? Object.keys(nippouPartData('delivery').values).length > 0
    : cashGridSend(part).length > 0;
  if (!b) {
    b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn btn--sub nippou-go';
    b.dataset.part = part;
    b.style.marginBottom = '14px';
    b.addEventListener('click', () => nippouWritePart(part, b));
    親.appendChild(b);
  }
  const test = nippouTestFor(state.storeId);
  const 字 = (test ? '★テスト用の日報に ' : '') + 文;
  // ★書いている最中は、ボタンの字を書きもどしません
  if (b.dataset.busy) b.dataset.label = 字;
  else b.textContent = 字;
  b.classList.toggle('btn--danger', !!test && 中身);
  // ★入れたものがないときは押せません（見えてはいます）
  if (!b.dataset.busy) {
    b.disabled = !中身;
    b.style.opacity = 中身 ? '' : '0.45';
    b.title = 中身 ? '' : '上に入れてから押してください';
  }
  return b;
}

/** 仕入・人件費のボタン（それぞれの節の下に置きます） */
function renderGridButton() {
  if (!el.cashGrid) return;
  const 節 = (part) => el.cashGrid.querySelector(`.cash-grid__sec[data-part="${part}"]`);
  nippouPartButton(節('shiire'), 'shiire', '仕入明細を日報に書く');
  nippouPartButton(節('jinken'), 'jinken', '人件費を日報に書く');
}

/** 仕入・人件費の下に出す一言（計算式の答えと、計算できない式） */
function renderGridNote() {
  if (!el.cashGrid) return;
  let note = el.cashGrid.querySelector('.cash-grid__note');
  if (!note) {
    note = document.createElement('p');
    note.className = 'cash-msg cash-grid__note';
    el.cashGrid.appendChild(note);
  }
  const だめ = cashGridBad();
  const よい = [];
  ['shiire', 'jinken'].forEach((入れ先) => {
    Object.keys(cashEdit[入れ先] || {}).forEach((name) => {
      ['f', 'g'].forEach((c) => {
        const v = (cashEdit[入れ先][name] || {})[c];
        if (!cashIsFormula(v)) return;
        const n = cashMinusNum(v);
        if (n !== null) よい.push(`${name} ${n.toLocaleString('ja-JP')}`);
      });
    });
  });
  const 言 = [];
  if (よい.length) 言.push('計算式：' + よい.join('　'));
  if (だめ.length) 言.push(`★${だめ.join('、')} の式が計算できません`);
  note.textContent = 言.join('　');
  note.className = 'cash-msg cash-grid__note'
    + (だめ.length ? ' is-warn' : ' is-ok') + (言.length ? '' : ' is-hidden');
}

/** 仕入・人件費に、計算できない式が残っていないか */
function cashGridBad(だけ) {
  const out = [];
  (だけ ? [だけ] : ['shiire', 'jinken']).forEach((入れ先) => {
    Object.keys(cashEdit[入れ先] || {}).forEach((name) => {
      if (入れ先 === 'shiire' && journal出さない仕入先か(state.storeId, name)) return;   // ★出していない仕入先は見ません
      ['f', 'g'].forEach((c) => {
        const v = (cashEdit[入れ先][name] || {})[c];
        if (v === undefined || v === null || String(v).trim() === '') return;
        if (cashMinusNum(v) === null) out.push(`${name}`);
      });
    });
  });
  return [...new Set(out)];
}

/** 仕入・人件費を、日報へ渡す形にします */
function cashGridSend(だけ) {
  const out = [];
  const 列 = { f: 'F', g: 'G' };
  (だけ ? [だけ] : ['shiire', 'jinken']).forEach((入れ先) => {
    Object.keys(cashEdit[入れ先] || {}).forEach((name) => {
      /* ★マネージで「出さない」と決めた仕入先は、日報に送りません（ko-dai さんの指示・2026-10-12
           「スプレッドシートには何もせず」）。欄が見えないのに、前に打った数だけが書かれるのを防ぎます */
      if (入れ先 === 'shiire' && journal出さない仕入先か(state.storeId, name)) return;
      ['f', 'g'].forEach((c) => {
        const v = (cashEdit[入れ先][name] || {})[c];
        if (v === undefined || v === null || String(v).trim() === '') return;
        const n = cashMinusNum(v);
        if (n === null) return;                       // 読めないものは送りません
        const 一つ = {
          name,
          col: 列[c],
          value: (cashIsFormula(v) ? cashFormulaPlain(v) : n),
        };
        /* ★社員の金額には、1日と最後の日の額を添えます（ko-dai さんの指示・2026-10-18
             「月の途中でも社員の人件費が各店舗合うように」）。GAS が、他のページの社員のマスを
             そろえます（最後の日＝写す式のままなら1日分＋端数・1日＝空なら1日分）。
           ★月額が分からない店では添えません（手で打った数なので、そろえる元がない） */
        if (入れ先 === 'jinken' && c === 'g' && journal社員の行か(name)) {
          const 月 = journal社員の月の額(journal社員の月額(state.storeId), state.y, state.m);
          if (月) 一つ.月 = 月;
        }
        out.push(一つ);
      });
    });
  });
  return out;
}

/**
 *  手で入れた分の下に出す一言
 *
 *  ★計算式を入れたときは、その場で答えを出します。
 *    「=1000+2000+3000」と入れて、6,000円になっていることを
 *    書く前に目で確かめられるようにするためです。
 *  ★計算できない式は、はっきり赤で知らせます。**黙って0円にしません。**
 */
function renderNippouMinusNote() {
  // ★入れ物は index.html ではなく、ここで作って差し込みます
  //   （index.html は本部のファイルなので、部署からは触りません）
  if (!el.cashMinusNote) {
    const p = document.createElement('p');
    p.className = 'cash-msg is-hidden';
    p.id = 'cashMinusNote';
    el.cashMinus.insertAdjacentElement('afterend', p);
    el.cashMinusNote = p;
  }
  const よい = [];
  const だめ = [];
  CASH_MINUS_ROWS.forEach((k) => {
    const v = cashEdit.m[k];
    if (v === undefined || v === null || String(v).trim() === '') return;
    if (!cashIsFormula(v)) return;              // ふつうの数は、そのまま見えています
    const n = cashMinusNum(v);
    if (n === null) だめ.push(NIPPOU_LABELS[k]);
    else よい.push(`${NIPPOU_LABELS[k]} ${n.toLocaleString('ja-JP')}円`);
  });
  // ★計算できない欄は、その欄自身も赤くします。
  //   一言だけだと、欄がいくつもあるときにどれのことか分かりません。
  //   ここは入力のたびに通るので、打ちながら赤くなります
  //   （css/style.css は本部のファイルなので、クラスを足さずに色を付けます）
  [...el.cashMinus.querySelectorAll('input[data-k]')].forEach((i) => {
    const s = String(i.value).trim();
    const ng = s !== '' && cashMinusNum(s) === null;
    i.style.borderColor = ng ? '#c0392b' : '';
    i.style.color = ng ? '#c0392b' : '';
  });

  const 言 = [];
  if (よい.length) 言.push('計算式：' + よい.join('　'));
  if (だめ.length) 言.push(`★${だめ.join('、')} の式が計算できません。数字と ＋−×÷ かっこ だけが使えます`);
  el.cashMinusNote.textContent = 言.join('　');
  el.cashMinusNote.className = 'cash-msg'
    + (だめ.length ? ' is-warn' : ' is-ok') + (言.length ? '' : ' is-hidden');

  // ★デリバリーの「日報に書く」は、その5つの欄のすぐ下に置きます。
  //   入れ物は index.html ではなく、ここで作って差し込みます
  if (!el.cashMinusGo) {
    const w = document.createElement('div');
    w.id = 'cashMinusGo';
    el.cashMinusNote.insertAdjacentElement('afterend', w);
    el.cashMinusGo = w;
  }
  nippouPartButton(el.cashMinusGo, 'delivery', '出前館・ウーバー・ロケットナウを日報に書く');
}

/* ------------------------------------------------------------
 *  日報へ書く
 *
 *  ★必ず「見る → 確かめる → 書く → 検算」の順に通します。
 *    書き込みは戻せないので、先に今の中身を見て、並べて確かめてもらいます。
 *  ★書いたあと、日報の「当日総合計」がジャーナルの売上（税込）と
 *    合うかを見ます。出前館・ウーバー・ロケットナウも書くので、
 *    ぴったり合うはずです。合わなければ、その場で知らせます。
 * ---------------------------------------------------------- */
function nippouSend() {
  const n = nippouValues(cashEdit.j || {}, cashEdit.m);
  const values = {};
  cash日報の行(state.storeId).forEach((r) => {
    // ★引くものがある行（現金売上・クレジット）は、答えではなく
    //   **引き算の式**を入れます。nippouCalc() の方で作ります
    if ((NIPPOU_MINUS[r.key] || []).length) return;
    if (n[r.key] !== null && n[r.key] !== undefined) values[NIPPOU_LABELS[r.key]] = n[r.key];
  });
  if (NIPPOU_WRITE_DELIVERY) {
    // ★計算式で入れたものは、計算式のまま日報へ渡します。
    //   日報のマスにも「=1000+2000+3000」と入るので、あとから開いたときに
    //   何件でいくらだったかが残ります。ふつうの数はそのまま数で渡します。
    CASH_MINUS_ROWS.forEach((k) => {
      const v = cashEdit.m[k];
      // ★空の欄は、書きません。
      //   0 を書くと、日報に先に入れてあった数字を消してしまいます
      //   （実際にそうなりました）。0 にしたいときは 0 と入れてもらいます。
      if (v === undefined || v === null || String(v).trim() === '') return;
      if (cashIsFormula(v) && cashMinusNum(v) !== null) {
        values[NIPPOU_LABELS[k]] = cashFormulaPlain(v);   // 「=1000+2000」の形
      } else {
        values[NIPPOU_LABELS[k]] = cashMinusOr0(v);
      }
    });
  }
  return values;
}

/**
 *  現金売上とクレジットは、答えではなく「引き算の式」で入れます
 *
 *      B3（現金売上）  =130000-B5-B11
 *      B4（クレジット）=45000-B6-B12-B18
 *
 *  ★なぜ式にするか。ko-dai さんが日報でやっている計算そのものだからです。
 *    あとから出前館の数字を直せば、現金売上も日報の中でひとりでに直ります。
 *    答えだけ入れると、直したときに food が合わなくなります。
 *  ★行番号（B5・B11）はここでは決めません。**Apps Script がA列の名前から引きます。**
 *    ロケットナウはバグるが17行、popo が18行と、店舗でずれているためです。
 */
function nippouCalc() {
  const calc = {};
  /* ★数は journal行の数 だけから取ります（表と同じ）。
       前はここで cashEdit.j をそのまま見ていて、**検算に守られていない数でも式にして**いました。
     ★0円の欄を落とすのも、そちらで決めています（2026-09-13 に「画面には書きませんと出るのに、
       式として 0 が書かれていた」ことがあったためです）。 */
  journal行の数(state.storeId).forEach((x) => {
    if (!x.引く.length) return;
    if (x.紙 === null || x.書かない) return;
    calc[NIPPOU_LABELS[x.row.key]] = {
      base: x.紙,                                        // 紙の数（手で直した数か、確かめの通った読み取り）
      minus: x.引く.map((k) => NIPPOU_LABELS[k]),         // 引く行の「名前」
    };
  });
  return calc;
}

/**
 * 日報にすでに入っている数と、アプリが入れようとしている数が食いちがう所
 *
 * ★「日報にはあるが、アプリでは入れていない」は、ここに出ません。
 *   そういう欄は、そもそも**書きません**（nippouSend で外しています）。
 *   ですからここに出るのは「**両方に入っていて、数がちがう**」だけです。
 */
function nippouClash(rows) {
  return (rows || []).filter((r) => {
    if (r.before === null || r.before === undefined || r.before === '') return false;
    // 見た目がちがっても、同じ数なら食いちがいではありません
    //（「3000」と 3000、式とその答え、など）
    const a = cashMinusNum(r.before);
    const b = cashMinusNum(r.after);
    if (a !== null && b !== null) return a !== b;
    return String(r.before) !== String(r.after);
  });
}

/** 食いちがいを、そのまま読める文にします */
function nippouClashText(食いちがい) {
  if (!食いちがい.length) return '';
  return '　★日報とアプリで数がちがいます：'
    + 食いちがい.map((r) => (r.消す
      // ★アプリで空にした欄（2026-11-04）。日報の数が、アプリが前に書いた数とちがう（人が日報で直した）ときに出ます
      ? `${r.name}（日報 ${cashShow(r.before)} → アプリでは空。日報からも消えます）`
      : `${r.name}（日報 ${cashShow(r.before)} → アプリ ${cashShow(r.after)}）`)).join('、')
    + '。このまま書くと、日報の数がアプリの数に上書きされます';
}

/* ------------------------------------------------------------
 *  日報の知らせは「どの店舗・どの日の知らせか」を持ちます（2026-09-26）
 *
 *  ★ko-dai さんの画面で、**ちゃこるのページに「→ 202609_炭まろ_日報 25日」と出ました**
 *    （実際にはちゃこるの日報にも正しく書けていて、実害はありませんでした）。
 *    炭まろで預けた書き込みの答えが、ちゃこるを開いているあいだに届き、そのまま欄に出たためです。
 *    欄は1つで、店舗や日を切り替えても前の知らせが残る作りでした。
 *  ★いまは：
 *    ・知らせは、書き始めた画面（先 ＝ '店舗/年-月-日'）の分として出します
 *    ・別の画面を開いていたら、出さずに取っておき、その画面を開いたときに出します（日報の待ちを出す）
 *    ・★書けなかった知らせ（warn）だけは黙らせません。いまの画面が空いていれば、店舗と日を付けて出します
 *    ・店舗や日を切り替えたら、よその画面の知らせは下ろします
 * ---------------------------------------------------------- */
let nippouMsg先 = '';              // いま欄に出ている知らせの画面（'kojare/2026-09-25'）
const 日報のあとの知らせ = {};       // 別の画面にいるあいだに届いた知らせ（画面ごとに1つ）

function nippouいまの先() {
  return `${state.storeId}/${ymd(state.y, state.m, state.d)}`;
}

/** 先（'店舗/年-月-日'）を「炭まろ 25日」に */
function nippou先の名(先) {
  const [店, 日] = String(先 || '').split('/');
  return `${(getStore(店) || {}).name || 店} ${Number(String(日 || '').slice(8)) || ''}日`;
}

function setNippouMsg(text, kind, 先) {
  const ここ = nippouいまの先();
  if (先 && 先 !== ここ) {
    // ★別の画面の知らせです。その画面を開いたときに出します
    if (text && kind !== 'busy') 日報のあとの知らせ[先] = { text, kind };
    else if (!text) delete 日報のあとの知らせ[先];
    // ★書けなかった知らせは黙らせません。いまの欄が空いていれば、どの店舗・どの日かを付けて出します
    if (text && kind === 'warn' && el.cashNippouMsg.classList.contains('is-hidden')) {
      const 名 = nippou先の名(先);
      setNippouMsg(`★${名}：${text.replace(/^★/, '')}　（${名}の画面を開くと、続きができます）`, 'warn');
    }
    return;
  }
  clearInterval(nippouTick);
  nippouMsg先 = text ? ここ : '';
  if (先) delete 日報のあとの知らせ[先];
  el.cashNippouMsg.textContent = text || '';
  el.cashNippouMsg.className = 'cash-msg' + (kind ? ` is-${kind}` : '') + (text ? '' : ' is-hidden');
}

/**
 * 待っているあいだ、秒を数えて出します（「日報に書いています…（12秒）」）
 *
 * ★それまでは「書いています…」のまま止まって見えました。Google の渡す口が止まる晩は
 *   30秒たつことがあります（2026-09-18）。動いていることと、電波のせいではないことを出します。
 */
let nippouTick = 0;
function nippou待ち(text, 先) {
  // ★別の画面で待っているあいだは、この画面の欄を使いません（上の setNippouMsg と同じ）
  if (先 && 先 !== nippouいまの先()) return;
  clearInterval(nippouTick);
  nippouMsg先 = nippouいまの先();
  const from = Date.now();
  const show = () => {
    // ★待っているあいだに別の画面へ移ったら、数えるのをやめます（欄はその画面のもの）
    if (nippouMsg先 !== nippouいまの先()) { clearInterval(nippouTick); return; }
    const sec = Math.round((Date.now() - from) / 1000);
    el.cashNippouMsg.textContent = sec
      ? `${text}（${sec}秒${sec >= 15 ? '・Google が混み合っています。このまま待ってください' : ''}）`
      : text;
    el.cashNippouMsg.className = 'cash-msg is-busy';
  };
  show();
  nippouTick = setInterval(show, 1000);
}

/* ------------------------------------------------------------
 *  GASとアプリの版が食いちがったときの知らせ
 *
 *  ★はじめは、どちらが古くても「デプロイしてください」と出していました。
 *    **まちがった方へ案内していました。**
 *    2026-09-11、端末のアプリが古いだけなのに、ko-dai さんが
 *    GASを貼りに行きかけました（本部が気づいて止めました）。
 *
 *  ★版の印だけでは、どちらが新しいかは分かりません。
 *    そこで **version.json**（公開したときの印）と、いま開いている
 *    `<meta name="app-version">` を見くらべます。
 *      ちがう → **このアプリが古い**。開き直せば直ります
 *      同じ   → アプリは最新。**GASのデプロイが古い**
 *    分からないときは、どちらの手も並べて出します（決めつけません）。
 * ---------------------------------------------------------- */

/** いま開いているアプリの版の印（手元で開いたときは空） */
function gasAppMark() {
  try {
    const meta = document.querySelector('meta[name="app-version"]');
    return meta ? String(meta.content || '').trim() : '';
  } catch (e) { return ''; }
}

/** 古いのはどちらか … 'アプリ' ／ 'GAS' ／ ''（分からない） */
async function gasWhichOld() {
  const いま = gasAppMark();
  if (!いま) return '';                       // 印がない（手元で開いている）
  try {
    const res = await fetch('version.json', { cache: 'no-store' });
    if (!res.ok) return '';
    const json = await res.json();
    if (!json || !json.v) return '';
    return String(json.v) === いま ? 'GAS' : 'アプリ';
  } catch (e) { return ''; }                  // 通信できないときは決めつけません
}

/**
 * GAS が、このアプリの待っている版を**追い越しているか**
 *
 * ★版の印はただの8文字なので、2つ見くらべても**どちらが新しいかは分かりません。**
 *   そこで GAS に「1つ前の版」を返してもらいます（`res.prev`、新しい順・多くて5つ）。
 *   自分の待っている版がそこにあれば、**GAS が先に進んだ＝こちらが古い**と言い切れます。
 *
 * ★2026-09-22、これがないために「デプロイしてください」と**逆の案内**を出し、
 *   ko-dai さんを貼り直しに行かせました。GAS はもう新しく、貼っても直りませんでした。
 * ★古い GAS は prev を返しません。そのときは今までどおりの案内に落ちます。
 */
function gas追い越された(前, アプリ) {
  if (!前 || !アプリ) return false;
  return String(前).split(',').indexOf(String(アプリ)) >= 0;
}

const GAS_HARIKATA = 'Apps Script の右上「デプロイ」→「デプロイを管理」→ '
  + '今使っているデプロイの鉛筆 → バージョンを「新バージョン」→「デプロイ」';

/** 食いちがいの知らせの文 */
function gasChigauText(なに, サーバー, アプリ, どっち) {
  /* ★サーバーが版を返してこなかったときは、**どちらが古いとも言いません。**
       版が入っていないのは「GASが古い」ではなく、たいてい
       **返事がそこまで届いていない**（通信・PIN・入口のつまずき）からです。
       ここで「デプロイしてください」と出していたので、貼っても何も変わらない、
       という遠回りをさせました（ko-dai さん・2026-09-11）。 */
  if (!サーバー) {
    /* ★何が返ってきたのかを、**名前だけ**見せます。金額などの中身は出しません。
         2026-09-11、ここで「デプロイしてください」と出していたため、
         ko-dai さんが貼り直しても何も変わらない、という遠回りをしました。
         版が入っていないのは、版のくいちがいではありません。 */
    return `${なに} の版が、返事に入っていませんでした${どっち || ''}。`
      + '★貼り直しでは直りません。まず、アプリをいったん閉じて開き直してください。'
      + 'それでも同じなら、この文をそのまま知らせてください。';
  }
  const 版 = `（今動いているGAS ${サーバー} ／ このアプリが待っている ${アプリ}）`;
  if (どっち === 'アプリ') {
    return `${なに} と、この端末のアプリの版が食いちがっています${版}。`
      + '★この端末のアプリが古いままです。アプリをいったん閉じて、開き直してください。'
      + 'GASを貼る必要はありません。';
  }
  if (どっち === 'GAS') {
    return `${なに} が古いままです${版}。`
      + `★コードを貼っただけでは切り替わりません。${GAS_HARIKATA}`;
  }
  /* ★ここから3つは「GAS が先に進んでいる」形です（`prev` で分かります）。
       貼り直しても直りません。直すのはアプリの側です。 */
  if (どっち === '追い越し') {
    return `${なに} より、アプリの方が古いです${版}。`
      + '★GASはもう新しいので、貼り直しても直りません。'
      + 'まず、アプリを閉じて開き直してください。';
  }
  if (どっち === '追い越し端末') {
    return `${なに} より、この端末のアプリが古いままです${版}。`
      + '★アプリを閉じて、開き直してください。GASを貼る必要はありません。';
  }
  if (どっち === '追い越し控え') {
    return `${なに} より、公開されているアプリが古いままです${版}。`
      + '★開き直しても直りません。GASを貼るのも違います（GASはもう新しいです）。'
      + '新しいアプリが出るのを待ってください。この文をそのまま知らせてください。';
  }
  return `${なに} と、この端末のアプリの版が食いちがっています${版}。`
    + '★まず、アプリをいったん閉じて開き直してください（端末のアプリが古いだけのことがあります）。'
    + `それでも同じなら、GASのデプロイです：${GAS_HARIKATA}`;
}

/**
 * 知らせを出して、あとから「どちらが古いか」で書きかえます
 *
 * ★調べるのに通信が要るので、待たせません。先に両方の手を出しておいて、
 *   分かったら**そのときの文のまま**なら差しかえます
 *   （待っているあいだに別の知らせが出ていたら、消しません）。
 */
/**
 * 出す文を決めます（★試験がここを直接見ます）
 *
 * ★追い越されているときは、GASを貼る案内を絶対に出しません。
 *   `gasWhichOld()` の 'GAS'（＝この端末は公開ずみのものと同じ）は、
 *   追い越されている場面では「**公開されているアプリの控えが古い**」という意味になります。
 *   2026-09-22 は、ここがなかったので「デプロイしてください」と出しました。
 */
function gas向きを決める(追い越し, どっち) {
  if (!追い越し) return どっち;
  return どっち === 'アプリ' ? '追い越し端末' : '追い越し控え';
}

function gasChigauShow(出す, なに, サーバー, アプリ, なかみ, 前) {
  /* ★「GAS が追い越している」は、その場で決まります（通信は要りません）。
       そのうえで、端末が古いのか、公開されているアプリの控えが古いのかを、あとから分けます。 */
  const 追い越し = gas追い越された(前, アプリ);
  const はじめ = 追い越し ? '追い越し' : (サーバー ? '' : (なかみ || ''));
  出す(gasChigauText(なに, サーバー, アプリ, はじめ), 'warn');
  // ★版が分からないときは、向きを調べません（調べても意味がありません）
  if (!サーバー) return;
  const 出した = gasChigauText(なに, サーバー, アプリ, 追い越し ? '追い越し' : '');
  gasWhichOld().then((どっち) => {
    if (!どっち) return;
    const いまの文 = (なに === '日報に書く.gs' ? el.cashNippouMsg : el.cashMsg);
    if (!いまの文 || いまの文.textContent !== 出した) return;   // 別の知らせに変わっています
    /* ★追い越されているときは、GASを貼る案内を絶対に出しません。
         gasWhichOld の 'GAS'（＝この端末は公開ずみのものと同じ）は、
         追い越されている場面では「**公開されているアプリの控えが古い**」という意味になります。 */
    出す(gasChigauText(なに, サーバー, アプリ, gas向きを決める(追い越し, どっち)), 'warn');
  });
}

/**
 * サーバー（日報に書く.gs）が新しい版かどうか
 *
 * ★現金売上.gs の cashGasOk と同じ考え方です。
 *   食いちがっていたら、その場で何をすればよいかを出して**書かせません**。
 */
/**
 * 返事に入っていた「日報に書く.gs」の版を覚えます（cashGasOk と同じ考え方）
 *
 * ★J2 で「日報の書き込みを預けてよいか」を、この覚え書きで決めます。
 *   journalWriteJob_ を知らない GAS に預けると、人が待っていないところで黙って失敗します。
 * ★見るだけ（日報から取り込む・仕入先の一覧）の返事でも覚えます。
 *   書いたときにしか覚えないと、GAS を貼り直したあとの**1回目の書き込みだけが遅い**ままになります。
 */
function nippou版を覚える(res) {
  const now = res && res.v ? String(res.v) : '';
  if (now) { try { Store.setMeta('nippouGasSeen', now); } catch (e) { /* 覚えられなくても進みます */ } }
  return now;
}

function nippouGasOk(res) {
  const now = nippou版を覚える(res);
  if (now === NIPPOU_GAS_VERSION) return true;
  gasChigauShow(setNippouMsg, '日報に書く.gs', now, NIPPOU_GAS_VERSION, gasNakami(res), res && res.prev);
  return false;
}

/** 返事の中身を、**名前だけ**書き出します（金額などの中身は出しません） */
function gasNakami(res) {
  try {
    if (!res || typeof res !== 'object') return '（返事が ' + String(res) + '）';
    return '（返事に入っていたもの: ' + Object.keys(res).join('、') + '）';
  } catch (e) { return ''; }
}

/** 手で入れた分に、計算できない式が残っていないか */
function cashMinusBad() {
  return CASH_MINUS_ROWS.filter((k) => {
    const v = cashEdit.m[k];
    return v !== undefined && v !== null && String(v).trim() !== '' && cashMinusNum(v) === null;
  }).map((k) => NIPPOU_LABELS[k]);
}

/* ------------------------------------------------------------
 *  日報へ書く（4つに分けています）
 *
 *      ジャーナル … 現金売上・クレジット（引き算の式）・電子マネー・純売上・当日客数
 *      デリバリー … 出前館・ウーバー・ロケットナウ
 *      仕入明細   … ④の仕入先ごとの 当日現金／掛仕入
 *      人件費     … ⑤の区分ごとの 人数／金額
 *
 *  ★分けても順番を気にしなくてよいのは、現金売上とクレジットが
 *    **式**（=130000-B5-B11）で入るからです。あとからデリバリーを書けば、
 *    日報の中で現金売上がひとりでに直ります。
 *  ★どれも「見る → 確かめる → 書く」を通ります。空の欄は書きません。
 * ---------------------------------------------------------- */

const NIPPOU_PARTS = {
  journal:  { name: 'ジャーナルの5つ', 記録も: true },
  delivery: { name: '出前館・ウーバー・ロケットナウ' },
  shiire:   { name: '仕入明細' },
  jinken:   { name: '人件費' },
};

/**
 * こじゃれ（精算レポート）の、日報へ渡すもの
 *
 * ★引き算をしません。紙が最初から分けて出しているので、そのまま入れます。
 *   4店舗のように引くと、二重に引いてしまいます。
 * ★検算に通った数だけを渡します（通らなかったものは入れません）。
 */
/* ------------------------------------------------------------
 *  0円だった欄は、日報に書きません
 *
 *  ★画面には 0 と出します（読めたことは分かるように）。
 *    でも日報のマスには**何も入れません**（ko-dai さんの決め・2026-09-11）。
 *  ★書かないので、**日報に前から入っている数は消えません。**
 *
 *  ★ただし次の3つは、0でも書きます（ko-dai さんの決め・2026-09-13）。
 *      現金売上 … その日の現金が0なら、0と入っていた方がはっきりします
 *      純売上   … 0なら売上のなかった日です。空欄だと「入れ忘れ」に見えます
 *      当日客数 … 0人なら何かおかしいので、空欄にして気づけなくするより 0 と入れます
 *    おいでんテラスには**売上が1円もない日**があり、その日は
 *    この3つが0で並びます。空欄だと、休んだ日か入れ忘れた日か分かりません。
 *  ★クレジット・電子マネーは、これまでどおり0なら書きません。
 * ---------------------------------------------------------- */
const NIPPOU_ZERO_OK = ['cash', 'net', 'guests'];      // 0でも書く欄

function nippouZeroSkip(キー, 値) {
  return 値 === 0 && NIPPOU_ZERO_OK.indexOf(キー) < 0;
}

/**
 * 日報の行の名前で 0 を落とします（最後の関所）
 *
 * ★「続きからやり直す」道（cashResume）は、**前に控えた values をそのまま送ります。**
 *   この決まりより前に控えたものには 0 が入っています。
 *   作るところだけで落としていると、その道から 0 が出ていきます。
 *   ★出口でもう一度落とせば、どの道から来ても同じになります。
 */
function nippouZeroDrop(values) {
  // ★0でも書く欄の「日報での名前」。NIPPOU_ZERO_OK から作ります。
  //   ここに名前を並べ直すと、片方だけ直したときに食いちがいます
  const 残す = NIPPOU_ZERO_OK.map((k) => NIPPOU_LABELS[k]);
  const out = {};
  Object.keys(values || {}).forEach((名) => {
    if (values[名] === 0 && 残す.indexOf(名) < 0) return;
    out[名] = values[名];
  });
  return out;
}

function seisanPartData() {
  const values = {};
  // ★数は journal行の数 だけから取ります（表と同じ。手で直した数もここに入っています）
  journal行の数(state.storeId).forEach((x) => {
    if (x.紙 === null) return;             // 検算に守られていない数は入れません
    if (x.書かない) return;                // ★0円は書きません
    values[NIPPOU_LABELS[x.row.key]] = x.紙;
  });
  return { values, calc: {}, extra: [] };
}

/** その区分で、日報へ渡すものを作ります */
function nippouPartData(part) {
  if (part === 'journal') {
    // ★こじゃれは紙の作りがちがうので、別の道を通ります
    if (journalFormatOf(state.storeId) === 'seisan') return seisanPartData();
    const values = {};
    /* ★★数は journal行の数 だけから取ります（表と同じ）。
         前は cashEdit.j をそのまま見ていて、**画面に「—」と出ている数（検算に守られていない数）も
         書いて**いました（2026-09-16 に気づきました）。 */
    journal行の数(state.storeId).forEach((x) => {
      if (x.引く.length) return;                 // 式で入れる分は calc へ
      if (x.紙 === null) return;
      if (x.書かない) return;                    // ★0円は書きません
      values[NIPPOU_LABELS[x.row.key]] = x.入れる;
    });
    return { values, calc: nippouCalc(), extra: [] };
  }
  if (part === 'delivery') {
    const values = {};
    CASH_MINUS_ROWS.forEach((k) => {
      const v = cashEdit.m[k];
      // ★空の欄は書きません。0を書くと、日報に先に入れてあった数字を消します
      if (v === undefined || v === null || String(v).trim() === '') return;
      values[NIPPOU_LABELS[k]] = (cashIsFormula(v) && cashMinusNum(v) !== null)
        ? cashFormulaPlain(v) : cashMinusOr0(v);
    });
    return { values, calc: {}, extra: [] };
  }
  // 仕入明細・人件費
  return { values: {}, calc: {}, extra: cashGridSend(part) };
}

/** その区分で、計算できない式が残っていないか */
function nippouPartBad(part) {
  if (part === 'delivery') return cashMinusBad();
  if (part === 'shiire' || part === 'jinken') return cashGridBad(part);
  return [];
}

/**
 * 日報へ書きます（区分ごと）
 *
 * ★ジャーナルの5つだけは、先に現金売上を記録します。
 *   書いてから記録に失敗すると、日報にだけ数字が入って手元に証拠が残りません。
 */
/* ------------------------------------------------------------
 *  押したことが分かるように、ボタンの字を変えます
 *
 *  ★知らせ（cash-msg）はジャーナルの表のそばに出ます。仕入・人件費の
 *    ボタンは画面のずっと下にあるので、**押しても何も起きていないように見えます**
 *    （ko-dai さん・2026-09-11）。押した本人の指の下で変えます。
 *  ★書いているあいだに render が走ってもどらないよう、busy の印を付けます。
 * ---------------------------------------------------------- */
function nippouBtnBusy(btn, 字) {
  if (!btn) return;
  if (!btn.dataset.busy) btn.dataset.label = btn.textContent;
  btn.dataset.busy = '1';
  btn.disabled = true;
  btn.textContent = 字;
}

function nippouBtnDone(btn) {
  if (!btn || !btn.dataset.busy) return;
  btn.textContent = btn.dataset.label || btn.textContent;
  delete btn.dataset.busy;
  delete btn.dataset.label;
  btn.disabled = false;
}

/**
 * 日報へ書きます
 *
 *   part … 'journal' などの区分1つ、または ['journal','delivery',…] の並び
 *
 * ★並びを渡すと、**1回の送信でまとめて書きます。**
 *   1つずつ送ると、日報を見に行くのも書くのも回数分かかります。
 *   ko-dai さんの「ジャーナルを書くと仕入れや人件費も一緒に」（2026-09-13）は
 *   これで叶えています。**各区分のボタンはそのまま残します。**
 */
async function nippouWritePart(part, btn) {
  cashHand待ちを書く();         // ★打ちたての数を、先に残します
  const 書く店 = state.storeId;  // ★書いている間に画面が移っても、書いた店の記録に覚えます
  // ★書き始めた画面（店舗・日）の知らせとして出します（途中で別の画面へ移っても、よその欄に出さない）
  const 先 = nippouいまの先();
  const 先の知らせ = (t, k) => setNippouMsg(t, k, 先);
  const 先の待ち = (t) => nippou待ち(t, 先);
  const 先の手 = (字, f) => { if (先 === nippouいまの先()) 日報の手(字, f); };
  const 組 = Array.isArray(part) ? part.filter((x) => NIPPOU_PARTS[x]) : [part];
  if (!組.length) return;
  const 決 = 組.length === 1 ? NIPPOU_PARTS[組[0]] : {
    name: 組.map((x) => NIPPOU_PARTS[x].name).join('・'),
    記録も: 組.some((x) => NIPPOU_PARTS[x].記録も),
  };
  if (!決) return;
  // ★読み取れていない・読み取っている途中・支払いの合計が税込売上と合わない、なら書きません
  //   （ko-dai さんの指示・2026-09-27、2026-10-13）。ボタンは隠していますが、ここでも止めます
  if (組.indexOf('journal') >= 0) {
    const わけ = journal書けないわけ(state.storeId);
    if (わけ) {
      先の知らせ(わけ.行.join('　'), わけ.色 === '赤' ? 'warn' : '');
      renderNippouGate();
      return;
    }
    // ★担当者は、確かめの画面を出す前に見ます（前は、確かめたあとの記録のところで止まっていました）
    if (el.cashStaff && !el.cashStaff.value) {
      // ★記録ずみで欄が固まっているのに空のとき（記録した人が、もう一覧にいない）は、選べるようにほどきます
      if (el.cashStaff.disabled) { cashUnlocked = true; render(); }
      先の知らせ('担当者を選んでください（このボタンのすぐ上です）', 'warn');
      el.cashStaff.focus();
      return;
    }
  }

  const だめ = [].concat(...組.map((x) => nippouPartBad(x)));
  if (だめ.length) {
    先の知らせ(`${だめ.join('、')} の計算式が計算できません。`
      + '直すか、空にしてから書いてください（数字と ＋−×÷ かっこ だけが使えます）', 'warn');
    return;
  }

  /* ★テスト用のURLだけ入れて、店舗を1つも選んでいないときは、書かせません。
       2026年9月11日、バグるの数字がこじゃれ用のテスト日報に入っていました
       （アプリは「書けました」と出していました）。どちらに倒しても事故になるので、
       **選ぶまで止めます。** */
  if (nippouTestHanpa()) {
    先の知らせ('★テスト用の日報のURLが入っていますが、どの店舗で使うかが選ばれていません。'
      + 'このままだと**どの店舗の数字もテスト用の日報に入ってしまいます**。'
      + 'マネージの「テスト用の日報へ書く」で店舗を選ぶか、URLを空にしてください', 'warn');
    return;
  }
  // ★テスト用の書き先が入っていれば、そちらへ書きます（この端末の中だけの設定です）
  const test = nippouTestFor(state.storeId);
  const folder = test ? '' : NippouFolders.get(state.storeId);
  if (!test && !folder) {
    先の知らせ('日報フォルダが登録されていません。マネージの店舗一覧で登録してください', 'warn');
    return;
  }

  /* ★組の分を**1つにまとめて**送ります。
       1つずつ送ると、日報を見に行くのも書くのも回数分かかります
       （4回で20秒以上）。まとめれば1回で済みます。 */
  const values = {};
  const calc = {};
  let extra = [];
  組.forEach((x) => {
    const d = nippouPartData(x);
    Object.assign(values, d.values);
    Object.assign(calc, d.calc);
    extra = extra.concat(d.extra);
  });
  const dateStr = ymd(state.y, state.m, state.d);
  // ★前に日報へ書いた欄を空にしていたら、日報からも空にします（ko-dai さん・2026-11-04。journal消す欄）
  const 消す = journal消す頼み(journal消す欄(state.storeId, dateStr, 組));
  if (!Object.keys(values).length && !Object.keys(calc).length && !extra.length && !消す.length) {
    先の知らせ(`${決.name}に、入れたものがありません`, 'warn');
    return;
  }


  /* ★★書く直前に、「その数字は、この日のものか」をもう一度見ます。

       2026年9月12日、バグるで**前の日の数字が日報に書き込まれました。**
       読み取りに何秒もかかるあいだに別の日のタブを開くと、読み終わった結果が
       **いま開いている日**に入っていたためです（`cashReadPhoto` で直しました）。

     ★元を直したので、ここは**二重の守り**です。それでも置きます。
       日報は**本物の記録**で、まちがって上書きすると元に戻せません。
       読み取りの直しが将来ほどけても、ここで止まります。 */
  const 書く先 = `${state.storeId}/${dateStr}`;
  if (組.indexOf('journal') >= 0 && cashEdit.key !== 書く先) {
    先の知らせ('★今出ている数字は、この日の読み取りではありません。'
      + 'この日をもう一度開いてから、書いてください', 'warn');
    return;
  }

  /* ★★往復は1回です（2026-09-19）。

       それまでは ① 日報を見に行く → ② 確かめてもらう → ③ 書く、と Google への往復が2回
       （ジャーナルは写真を残す分を足して3回）でした。1回が 3〜5秒でも 10〜15秒、
       Google の渡す口が止まる晩は 1回ごとに最大60秒×送り直しで**分単位**になりました
       （ko-dai さん「かなり遅い」・2026-09-18）。

     ★確かめの画面は、**端末が持っている数**ですぐ出します。
       日報にすでに**ちがう数**が入っていれば、サーバー（日報に書く.gs の '確かめて書く'）が
       何も書かずにその並びを返し、そこでもう一度聞きます（日報確かめて書く）。
       普段の日報はその日のマスが空なので、聞き直しは起きず、往復は1回で済みます。
     ★書き先は、ボタンの上の札（renderNippouWhere）と、確かめの画面の「テスト用」の印で出します。
       書いたあとの知らせには、これまでどおりファイルの名前を出します。 */
  const 店名 = getStore(state.storeId) ? getStore(state.storeId).name : state.storeId;
  // ★手で直した数は、押す前の確かめの画面でも分かるようにします
  const 手の名 = 組.indexOf('journal') >= 0
    ? journal行の数(state.storeId).filter((x) => x.手入力 && x.紙 !== null)
      .map((x) => NIPPOU_LABELS[x.row.key])
    : [];
  const ok = await askConfirm({
    // ★書き先を、押す前にも出します。テスト用なら、そう書きます
    item: `${test ? '★テスト用の日報★　' : ''}${店名}　${Number(dateStr.slice(8))}日のページ（${決.name}）`,
    message: nippou確かめの行(values, calc, extra, 消す).map((r) => r.text
      + (手の名.indexOf(r.name) >= 0 ? '（手で直した数）' : '')).join('／')
      + '　※日報にすでにちがう数が入っていれば、書く前にもう一度聞きます'
      // ★社員は、他のページ（1日・最後の日）もそろえます（2026-10-18）。黙って書かないよう、押す前に言います
      + (extra.some((x) => x && x.月) ? '　※社員は、月のまとめが月額ちょうどになるよう、1日と最後の日のページもそろえます（空のマス・写す式のときだけ）' : ''),
    okLabel: '書く',
  });
  if (!ok) { 先の知らせ(''); return; }

  nippouBtnBusy(btn, '日報に書いています…');
  await cashWakeOn();          // ★画面を消させません（消えると止まります）
  try {
    if (決.記録も) {
      // ★ここから先は何秒かかかります。控えておいて、
      //   途中でアプリを閉じられても続きからやり直せるようにします
      cashJobSave({
        kind: 'send', store: state.storeId, date: dateStr, values, test, folder,
        sales: cashYen(el.cashSales.value), by: el.cashStaff.value,
        j: cashEdit.j, m: cashEdit.m, sure: cashEdit.sure, 手: cashEdit.手, extra, calc, 消す,
        at: new Date().toISOString(),
      });
      await nippouSendNow(values, dateStr, test, folder, extra, calc, 消す);
      return;
    }

    /* 書きます（ジャーナル以外は、現金売上の記録は要りません）

       ★書く前に控えます。**ここから先は何秒かかかります。**
         途中でアプリを閉じても、スマホがロックされても、
         **次に開いたときに続きからやり直します**（ko-dai さん・2026-09-11）。
         これまで控えていたのはジャーナルだけで、
         仕入・人件費・デリバリーは途中で切れたら消えていました。 */
    cashJobSave({
      kind: 'part', part: 組.length === 1 ? 組[0] : 組, store: state.storeId, date: dateStr,
      values, extra, calc, 消す, test, folder, at: new Date().toISOString(),
    });
    const 書いた = Date.now();
    const res = await 日報を頼む({ file: test, folder, day: dateStr, values, extra, calc, 消す },
      決.name, 組.slice().sort().join('・'));
    if (res.預けた) {
      // ★預かってもらえました（J2）。人は待ちません。書けたかどうかは、あとから届きます
      cashJobClear();
      日報の頼みを直す(res.頼み.id, { 預けms: Date.now() - 書いた });
      先の手(null);
      先の知らせ(`${決.name}は、このあと日報に書きます…`, 'ok');
      日報の返事を待ち始める();
      return;
    }
    const 書 = { ms: Date.now() - 書いた, res };
    if (!res.ok) {
      if (res.やめた) { cashJobClear(); 先の知らせ(''); return; }
      if (res.版ちがい) { cashJobClear(); return; }      // 知らせは出ています。貼り直したら、もう一度押してもらいます
      // ★サーバーまで届いていないときだけ、控えを残します
      if (cashTodokazu(res.error)) {
        先の知らせ((res.error || '書けませんでした')
          + '　アプリを開き直すと、続きからやり直します', 'warn');
      } else {
        cashJobClear();
        先の知らせ(res.error || '書けませんでした', 'warn');
      }
      return;
    }
    cashJobClear();                          // ここまで来たら、やり直す必要はありません
    // ★日報で直されたかを見くらべるため。★今開いている画面ではなく、書いた店・日に入れます
    日報に書いた値を残す(書く店, dateStr, values, extra, calc, res.消した);
    renderWroteStatus();     // ★書けたことを、すぐ一覧に出します（前は次の描き直しまで「まだ」のままでした）
    journal秒を残す(`日報（${決.name}）`, { ms: 書.ms, 中: res.ms && res.ms.全部, 送り直した: res.送り直した || 0 });
    /* ★どのファイルに書いたかを出します。
         「アプリでは書けたことになっているのに、日報には入っていなかった」
         ということがありました（バグる・2026-09-11）。
         **テスト用の日報に入っていた**のが一番ありそうな形なので、
         書き先の名前を、あとから見て分かるように残します。 */
    先の知らせ(`${決.name}を書きました　→ ${res.file}　${res.sheet}日`
      + `（${(res.rows || []).length}か所）${test ? '　★テスト用の日報です' : ''}`
      + 社員をそろえた文(res) + 消した文(res) + nippou秒({ 書 }), ((res.消さない || []).length ? 'warn' : 'ok'));
  } catch (e) {
    先の知らせ(String(e && e.message || e), 'warn');
  } finally {
    cashWakeOff();
    nippouBtnDone(btn);
  }
}

/**
 * 確かめの画面に並べる行（端末が持っている数から作ります）
 *
 *   values … { '電子マネー': ◯◯◯◯◯, … }             → 「電子マネー ◯◯,◯◯◯」
 *   calc   … { '現金売上': { base, minus: [名…] } }  → 「現金売上 ◯◯◯,◯◯◯（◯◯◯,◯◯◯−出前館現金−ウーバー現金）」
 *   extra  … [{ name, col, value }]                  → 「仕入先A（F）3,000」
 *
 * ★見に行かずに出すので、行番号は分かりません。引き算は**行の名前**で見せます
 *   （前はサーバーの作った式 =◯◯◯◯◯◯-B5-B11 をそのまま見せていました。こちらの方が読めます）。
 */
function nippou確かめの行(values, calc, extra, 消す) {
  const 行 = [];
  // ★前に書いた欄を空にしたもの（2026-11-04）。日報からも消すことを、押す前に言います
  (消す || []).forEach((x) => {
    const 名 = x.col ? `${x.name}（${x.col}）` : x.name;
    行.push({ name: 名, text: `${名}：日報から消します（前に書いた ${cashShow(x.前)}）` });
  });
  Object.keys(values || {}).forEach((name) => {
    if (calc && calc[name]) return;                     // 式で入れる行は下で
    行.push({ name, text: `${name} ${cashShow(values[name])}` });
  });
  Object.keys(calc || {}).forEach((name) => {
    const c = calc[name] || {};
    const 引く = (c.minus || []).map((m) => `−${m}`).join('');
    行.push({ name, text: `${name} ${cashShow(c.base)}${引く ? `（${cashShow(c.base)}${引く}）` : ''}` });
  });
  (extra || []).forEach((x) => {
    行.push({ name: `${x.name}（${x.col}）`, text: `${x.name}（${x.col}）${cashShow(x.value)}` });
  });
  return 行;
}

/* ------------------------------------------------------------
 *  この店舗が、どこに書くか（いつも出しておきます）
 *
 *  ★ボタンにも出していますが、ボタンは**入れるものがある日しか出ません。**
 *    「いま こじゃれだけテスト用になっているか」を確かめたいだけの日に、
 *    何も出ていないと分かりません（ko-dai さん・2026-09-12）。
 *  ★ワークスとマネージは**同じ設定**を見ます（同じ鍵・同じ端末）。
 *    ただし**端末ごと**です。iPhone で入れた設定は、Mac には入っていません。
 * ---------------------------------------------------------- */
function renderNippouWhere() {
  /* ★日報に書かない店舗（おいでんテラスなど）では、札を消します。
       消さないと、**前に見ていた店舗の札が残ります。**
       試したとき、おいでんテラスに「popo は 本物の日報 に書きます」と
       出ていました（2026-09-12）。行き先の札で店舗を取りちがえるのが
       一番まずいので、出さないことにします。 */
  const 出す = JOURNAL_STORES.includes(state.storeId);
  let 札 = document.getElementById('cashNippouWhere');
  if (!出す) { if (札) 札.textContent = ''; return; }
  if (!札) {
    札 = document.createElement('div');
    札.id = 'cashNippouWhere';
    札.style.cssText = 'font-size:12px;margin:6px 0 10px;line-height:1.5';
    const 前 = el.cashToNippou;
    if (!前 || !前.parentNode) return;
    前.parentNode.insertBefore(札, 前);
  }
  if (nippouTestHanpa()) {
    札.textContent = '★テスト用の日報のURLが入っていますが、店舗が選ばれていません。'
      + 'このままでは書けません（マネージで選んでください）';
    札.style.color = '#b03030';
    札.style.fontWeight = '700';
    return;
  }
  const test = nippouTestFor(state.storeId);
  const 名 = getStore(state.storeId) ? getStore(state.storeId).name : state.storeId;
  札.textContent = test
    ? `★${名} は テスト用の日報 に書きます（本物の日報には入りません）`
    : `${名} は 本物の日報 に書きます`;
  札.style.color = test ? '#b03030' : '#777';
  札.style.fontWeight = test ? '700' : '400';
}

/** 「日報に書く」＝ジャーナルの5つ（前からのボタン） */
/**
 * ジャーナルのボタン ＝ **その日に入れたものを全部**書きます
 *
 * ★ジャーナルの5つだけでなく、出前館・ウーバー・ロケットナウ、仕入明細、人件費も
 *   一緒に書きます（ko-dai さん・2026-09-13）。**1回の送信でまとめて**送るので、
 *   4回押すより速く終わります。
 * ★入れていない区分は、中身が空なので自然と混ざりません。
 * ★各区分のボタンは残してあります。あとから1つだけ直したいときに使います。
 */
async function writeNippou() {
  return nippouWritePart(['journal', 'delivery', 'shiire', 'jinken'], el.cashToNippou);
}

/**
 *  記録して、日報へ書いて、検算します
 *
 *  ★writeNippou からも、続きからやり直すとき（cashResume）からも呼びます。
 *    最後まで行けたら控えを消します。
 */
/**
 * 日報へ、確かめながら書きます（往復1回。日報に書く.gs の '確かめて書く'）
 *
 *   返り … サーバーの返事そのもの（ok・rows・file・sheet・total・ms・wrote）。
 *          ok:false のとき、やめた:true（人が上書きをやめた）／版ちがい:true（知らせは出してあります）が付くことがあります
 *
 * ★日報にすでに**ちがう数**が入っているマスがあれば、サーバーは何も書かずに clash を返します。
 *   ここで人に見せて（赤いボタン）、「上書きして書く」なら force を付けて送り直します。
 *   ★これは前の「見る → 確かめる → 書く」と同じ守りです。ちがうのは、日報が空の普段の日に
 *     見に行く往復がないことだけです。
 * ★やり直しても同じ値を同じマスに書くだけなので、返事が来なかったときは askAgain が静かに送り直します。
 * ★★書き込みには hedge（8秒で同じ頼みを重ねる）を**付けません**（本部の注意・2026-09-19）。
 *   先に返った方を取ると、遅れた片割れは Google 側で走り続けます。悪い晩はスクリプトが動き出すまで
 *   10〜21秒かかるので、**数を直してすぐ書き直すと、古い片割れがあとから古い値で上書きする**ことがあります。
 *   見るだけ（cashPullFromNippou・cashGridLoad）には付けています。
 */
async function 日報確かめて書く(req, 名) {
  // ★書き始めた画面（店舗・日）の知らせとして出します（途中で別の画面へ移っても、よその欄に出さない）
  const 先 = `${state.storeId}/${req.day}`;
  const 先の知らせ = (t, k) => setNippouMsg(t, k, 先);
  const 先の待ち = (t) => nippou待ち(t, 先);
  const 送る = (force) => askAgain('nippouWrite', {
    mode: '確かめて書く', force: !!force, file: req.file, folder: req.folder, day: req.day,
    values: req.values, extra: req.extra || [], calc: req.calc || {}, 消す: req.消す || [],
  }, { ms: ASK_上限.日報 });   // ★hedge は付けません（下の説明）
  const 文 = `日報に書いています…${名 ? `（${名}）` : ''}`;
  先の待ち(文);
  let res = await 送る(false);
  if (!res.ok) return res;
  // ★Apps Script が新しい版かを見ます。古いと '確かめて書く' を「見る」と読んで**書いていません**
  if (!nippouGasOk(res)) return { ok: false, error: '', 版ちがい: true };
  /* ★★古い日報に書く.gs（'確かめて書く' を知らない版）への逃げ道（2026-09-19）。
       古い版は '確かめて書く' を「見る」と読んで**書かず**、rows を返し、返事に clash の欄がありません
       （新しい版は、書かなかったときも clash を入れます。なければ null）。
       版の印が合っていてこの形なら、前の「見る → 確かめる → 書く」で続けます。
       ★貼り直しの順番がずれても日報が止まらないための道です。普段は通りません。 */
  if (res.wrote === false && res.clash === undefined) {
    const 食いちがい = nippouClash(res.rows || []);
    if (食いちがい.length) {
      const ok = await askConfirm({
        item: `${req.file ? '★テスト用の日報★　' : ''}${res.file}　${res.sheet}日のページ`,
        message: nippouClashText(食いちがい).replace(/^　/, '') + '。このまま書きますか',
        okLabel: '上書きして書く',
        danger: true,
      });
      if (!ok) return { ok: false, error: '', やめた: true };
    }
    先の待ち(文);
    res = await askAgain('nippouWrite', {
      mode: '書く', file: req.file, folder: req.folder, day: req.day,
      values: req.values, extra: req.extra || [], calc: req.calc || {}, 消す: req.消す || [],
    }, { ms: ASK_上限.日報 });
    if (!res.ok) return res;
    if (!nippouGasOk(res)) return { ok: false, error: '', 版ちがい: true };
    res.古い道 = 1;
    if (食いちがい.length) res.聞き返した = 1;
    return res.wrote ? res : { ok: false, error: '書けたかどうか分かりません' + gasNakami(res) };
  }
  if (res.clash && res.clash.length && !res.wrote) {
    const 前の送り直し = res.送り直した || 0;
    const ok = await askConfirm({
      item: `${req.file ? '★テスト用の日報★　' : ''}${res.file}　${res.sheet}日のページ`,
      message: nippouClashText(res.clash).replace(/^　/, '') + '。このまま書きますか',
      okLabel: '上書きして書く',
      danger: true,
    });
    if (!ok) return { ok: false, error: '', やめた: true };
    先の待ち(文);
    res = await 送る(true);
    if (!res.ok) return res;
    if (!nippouGasOk(res)) return { ok: false, error: '', 版ちがい: true };
    res.送り直した = (res.送り直した || 0) + 前の送り直し;
    res.聞き返した = 1;
  }
  if (!res.wrote) {
    // ★新しいサーバーは、書いたときだけ wrote:true を返します。ここに来るのは、書くものがなかったときです
    return { ok: false, error: '日報に書くものがありませんでした' + gasNakami(res) };
  }
  return res;
}

/* ------------------------------------------------------------
 *  ★★J2：日報に書くのを Cloudflare に預けます（2026-09-20）
 *
 *  ★なぜ。日報への往復は1回になりましたが（2026-09-19・往復1回）、その1回は今も
 *    Google の入口（gasUrl）を通ります。9/20 の0時台を測ると、12回に1回つながらず、
 *    一番長いときで33秒待ちでした。人はそのあいだ画面の前で待っていました。
 *
 *      端末 ──頼み──▶ Worker（頼みの表）──▶ GAS（journalWriteJob_）──▶ 日報
 *
 *    端末は**預けた時点で戻ります**。書けたかどうかは、あとから2つの道で届きます。
 *      ① 同期の返事に相乗り（8秒ごと。journal待っている頼み を乗せ、journal頼みの返事 で受けます）
 *      ② 端末から聞く（journalJob）。ジャーナルの画面を開いているあいだだけ、間をあけて聞きます
 *
 *  ★守りは今までと同じです。
 *      ・書くのは「確かめて書く」。日報にちがう数が入っていたら、書かずに返します
 *      ・上書き（force）は、**人に見せた数（before）と一緒に**頼みます。GAS が書く直前にもう一度見くらべ、
 *        見せた時から変わっていたら書きません
 *      ・「日報に書いた数」の覚え書き（wrote）は、**書けたと分かってから**入れます
 *      ・預けられないとき（Worker が知らない・届かない・日報に書く.gs の版がまだ分からない）は、
 *        今までどおり端末が待って書きます（日報確かめて書く）
 *
 *  ★★同じ店・同じ日でも、組（ジャーナル／仕入・人件費…）がちがえば別の頼みです。
 *    預け先が古い頼みを捨てる相手も「店・日・組」で見ます。組を見ないと、
 *    あとから押した仕入が、先に預けたジャーナルの頼みを捨ててしまいます（日報に入らないまま消えます）。
 * ---------------------------------------------------------- */

/** この端末が答えを待っている頼み（この端末の中だけ。共有のシートには送りません） */
const NIPPOU_頼み = 'nippou頼み';
const NIPPOU_頼みの数 = 8;
const NIPPOU_頼みを捨てる = 3 * 24 * 60 * 60 * 1000;    // 3日たった頼みは忘れます
const NIPPOU_おそい = 10 * 60 * 1000;                   // 10分たっても始まらなければ、知らせます
/** 聞きに行く間（ミリ秒）。画面を開いているあいだだけ、だんだん間をあけます */
const NIPPOU_聞く間 = [2000, 3000, 5000, 8000, 12000, 20000, 30000, 45000, 60000];
const NIPPOU_聞く回数 = 25;

function 日報の頼みたち() {
  try {
    const a = JSON.parse(Store.meta(NIPPOU_頼み) || '[]');
    return Array.isArray(a) ? a : [];
  } catch (e) { return []; }
}

function 日報の頼みを残す(並び) {
  try { Store.setMeta(NIPPOU_頼み, JSON.stringify((並び || []).slice(-NIPPOU_頼みの数))); } catch (e) { /* 入らなくても先へ進みます */ }
}

function 日報の頼みを足す(頼み) {
  const 並び = 日報の頼みたち().filter((x) => !(x.store === 頼み.store && x.date === 頼み.date && x.group === 頼み.group));
  並び.push(頼み);
  日報の頼みを残す(並び);
}

function 日報の頼みを外す(id) {
  日報の頼みを残す(日報の頼みたち().filter((x) => x.id !== id));
}

function 日報の頼みを直す(id, 足す) {
  日報の頼みを残す(日報の頼みたち().map((x) => (x.id === id ? { ...x, ...足す } : x)));
}

/** 古くなった頼みを忘れます（答えが残っているのは預け先でも数日です） */
function 日報の古い頼みを落とす() {
  const 今 = Date.now();
  const 並び = 日報の頼みたち().filter((x) => !(x.at && 今 - Date.parse(x.at) > NIPPOU_頼みを捨てる));
  if (並び.length !== 日報の頼みたち().length) 日報の頼みを残す(並び);
}

/**
 * 日報の書き込みを預けられるか
 *
 * ★Worker の口があること（J1 と同じ）と、**日報に書く.gs が今の版だと分かっていること**の2つです。
 *   版が分かっていない端末（入れ替えたばかり・貼り直した直後）は、1回目だけ今までどおり待って書きます。
 *   その返事で版を覚えるので、2回目からは預けられます。
 *   ★これがないと、journalWriteJob_ を知らない GAS に頼みを渡して、
 *     人が待っていないところで黙って失敗します。
 */
function 日報を預けられる() {
  if (!journalWorkerが使える()) return false;
  try { return Store.meta('nippouGasSeen') === NIPPOU_GAS_VERSION; } catch (e) { return false; }
}

/** 頼みを1つ預けます（Worker の journalWrite） */
async function 日報を預ける(頼み) {
  return worker頼む(JSON.stringify({
    pin: Sync.pin(), code: Sync.code(), action: 'journalWrite',
    id: 頼み.id, store: 頼み.store, storeName: 頼み.storeName, date: 頼み.date,
    seq: 頼み.seq, test: !!頼み.test, group: 頼み.group,
    req: 頼み.req, before: 頼み.before || null, by: 頼み.by || '',
  }), ASK_上限.聞く);
}

/**
 * 日報に書きます。預けられるときは預けて、すぐ戻ります
 *
 *   返り {ok:true, 預けた:true, 頼み} … 預かってもらえました（書けたかどうかは、あとから届きます）
 *   それ以外                      … 今までどおりの返事（日報確かめて書く と同じ形）
 *
 * ★預けた返事が届かなかったときは、送り直しません。「預かったか」を聞きます。
 *   写真と同じ考えです。送り直すと、日報に2回書く形になりえます。
 */
async function 日報を頼む(req, 名, group, 足す) {
  if (!日報を預けられる()) return 日報確かめて書く(req, 名);
  const 店 = state.storeId;
  const 頼み = {
    id: journalId(), seq: Date.now(), at: new Date().toISOString(),
    store: 店, storeName: (getStore(店) || {}).name || 店, date: req.day,
    group: group || '日報', 名: 名 || '日報', test: !!req.file,
    req: {
      force: false, file: req.file || '', folder: req.folder || '', day: req.day,
      values: req.values || {}, extra: req.extra || [], calc: req.calc || {}, 消す: req.消す || [],
    },
    数: Object.keys(req.values || {}).length + (req.extra || []).length + (req.消す || []).length,
    state: '', ...(足す || {}),
  };
  const r = await 日報を預ける(頼み);
  if (r.ok) {
    /* ★「捨てた」＝もっと新しい頼みに追い越された、です（本部の約束）。
         書くのは新しい方なので、こちらは覚えません。覚えると、答えの来ない頼みが残りつづけます。 */
    if (r.state !== '捨てた') 日報の頼みを足す({ ...頼み, state: r.state || '受け付け' });
    return { ok: true, 預けた: true, 頼み, 捨てた: r.state === '捨てた' };
  }
  // PIN・番号の断りは、GAS に落としても同じ答えです
  if (JOURNAL_断り.includes(r.code)) return r;
  // ★届かなかったとき：預かっているかもしれません。聞いてから決めます
  if (cashTodokazu(r.error) && r.kind !== '電波なし') {
    for (let 回 = 0; 回 < 3; 回++) {
      await new Promise((ok) => setTimeout(ok, ASK_聞き直す間[回]));
      const st = await journalJobを聞く(頼み.id);
      if (st.届かず) continue;
      if (st.state && st.state !== '無い') {
        if (st.state !== '捨てた') 日報の頼みを足す({ ...頼み, state: st.state });
        return { ok: true, 預けた: true, 頼み, 捨てた: st.state === '捨てた' };
      }
      break;        // 預かっていません（'無い'）。今までの道で書きます
    }
  }
  // Worker が知らない頼み・その他の断り → 今までどおり、待って書きます
  return 日報確かめて書く(req, 名);
}

/* ------------------------------------------------------------
 *  預けた頼みの答えを受け取ります
 * ---------------------------------------------------------- */

/** 同期の頼みに乗せる番号（本部の sync.js が呼びます。なければ何も乗りません） */
function journal待っている頼み() {
  return 日報の頼みたち().filter((x) => x.state === '受け付け' || x.state === 'つかんだ').map((x) => x.id).slice(0, 5);
}

/** 同期の返事に乗ってきた答え（本部の sync.js が呼びます） */
function journal頼みの返事(並び) {
  if (!Array.isArray(並び) || !並び.length) return;
  const 頼みたち = 日報の頼みたち();
  並び.forEach((st) => {
    const 頼み = 頼みたち.find((x) => x.id === (st && st.id));
    if (頼み) 日報の返事を受ける(頼み, st);
  });
}

/** 預けた頼みの様子を聞きに行きます（画面を開いているあいだ） */
async function 日報の返事を見に行く() {
  日報の古い頼みを落とす();
  const 待ち = 日報の頼みたち().filter((x) => x.state === '受け付け' || x.state === 'つかんだ');
  for (const 頼み of 待ち) {
    const st = await journalJobを聞く(頼み.id);
    日報の返事を受ける(頼み, st);
  }
}

let 日報の聞くTimer = 0;
let 日報の聞いた回 = 0;

function 日報の返事を待ち始める() {
  日報の聞いた回 = 0;
  日報の返事を次に聞く();
}

function 日報の返事を次に聞く() {
  clearTimeout(日報の聞くTimer);
  if (!日報の頼みたち().some((x) => x.state === '受け付け' || x.state === 'つかんだ')) return;
  if (日報の聞いた回 >= NIPPOU_聞く回数) return;      // ここから先は、同期の相乗りと、開き直したときに任せます
  const 間 = NIPPOU_聞く間[Math.min(日報の聞いた回, NIPPOU_聞く間.length - 1)];
  日報の聞くTimer = setTimeout(async () => {
    日報の聞いた回++;
    if (!document.hidden) await 日報の返事を見に行く();
    日報の返事を次に聞く();
  }, 間);
}

/**
 * 1つの頼みの様子を受け取って、画面と記録に入れます
 *
 *   済み    → 書けた（wrote）／食いちがい（clash）／書くものがなかった
 *   失敗    → 「もう一度書く」を出します
 *   捨てた  → 新しい頼みで書いたので、黙って忘れます
 *   受け付け・つかんだ → まだ待ちます（10分すぎたら知らせます）
 */
function 日報の返事を受ける(頼み, st) {
  // ★書き始めた画面（店舗・日）の知らせとして出します（途中で別の画面へ移っても、よその欄に出さない）
  const 先 = `${頼み.store}/${頼み.date}`;
  const 先の知らせ = (t, k) => setNippouMsg(t, k, 先);
  const 先の待ち = (t) => nippou待ち(t, 先);
  const 先の手 = (字, f) => { if (先 === nippouいまの先()) 日報の手(字, f); };
  if (!st || st.届かず) return;
  const 日 = Number(String(頼み.date).slice(8));
  const 札 = `${頼み.storeName}　${日}日（${頼み.名}）`;

  /* ★「捨てた」＝もっと新しい頼みに追い越された、です。
       追い越したのが**同じ組**なら、同じ欄を新しい数で書くので、黙って忘れてよいものです。
       ★この端末に新しい頼みがないときは、**別の端末か、別の組に追い越された**かもしれません。
         別の組（ジャーナルと仕入）に追い越されていたら、こちらの数は日報に入りません。
         黙って消すと「書いたつもりで入っていない」になるので、声をかけます。
         もう一度押しても、同じ数を同じマスに書くだけです。 */
  if (st.state === '捨てた') {
    const 新しいのがある = 日報の頼みたち().some((x) => x.id !== 頼み.id && x.store === 頼み.store
      && x.date === 頼み.date && x.group === 頼み.group && (x.seq || 0) > (頼み.seq || 0));
    if (新しいのがある) { 日報の頼みを外す(頼み.id); return; }
    日報の頼みを直す(頼み.id, { state: '失敗', error: 'あとの書き込みに置きかわりました' });
    先の知らせ(`${札}　あとの書き込みに置きかわりました。日報に入っているか確かめてください`, 'warn');
    先の手('もう一度書く', () => 日報をもう一度頼む(頼み.id));
    return;
  }

  if (st.state === '済み') {
    const r = st.res || {};
    日報の頼みを直す(頼み.id, { state: '済み' });
    if (!nippouGasOk(r)) { 日報の頼みを外す(頼み.id); return; }   // 知らせは出ています
    if (r.wrote) {
      日報に書いた値を残す(頼み.store, 頼み.date, 頼み.req.values, 頼み.req.extra, 頼み.req.calc, r.消した);
      日報の頼みを外す(頼み.id);
      journal秒を残す(`日報（${頼み.名}）`, {
        ms: 頼み.at ? Date.now() - Date.parse(頼み.at) : 0, 中: r.ms && r.ms.全部, 預け: 頼み.預けms || 0,
      });
      先の手(null);
      先の知らせ(日報に書けた文(頼み, r), (r.消さない || []).length ? 'warn' : 'ok');
      return;
    }
    if (r.clash && r.clash.length) {
      日報の頼みを直す(頼み.id, { state: '食いちがい', clash: r.clash, file: r.file, sheet: r.sheet });
      先の知らせ(`★${札}　日報にちがう数が入っているので、まだ書いていません`
        + (r.見せたのとちがう ? '（確かめてからも、日報が直されています）' : ''), 'warn');
      先の手('日報の数を見て決める', () => 日報を上書きするか聞く(頼み.id));
      return;
    }
    日報の頼みを外す(頼み.id);
    先の知らせ(`★${札}　日報に書けませんでした${r.error ? `（${r.error}）` : ''}`, 'warn');
    return;
  }

  if (st.state === '失敗') {
    日報の頼みを直す(頼み.id, { state: '失敗', error: st.error || '' });
    先の知らせ(`★${札}　日報に書けませんでした${st.error ? `（${st.error}）` : ''}`, 'warn');
    先の手('もう一度書く', () => 日報をもう一度頼む(頼み.id));
    return;
  }

  /* ★預け先がこの頼みを知りません。
       ふつうは起きません（預かったものは数日残ります）。起きるとしたら、
       答えが残る日数を過ぎたときです。書けたかどうかが**分からない**ので、そう出します。
       「もう一度書く」は、同じ数をもう一度書くだけです（すでに書けていれば、日報は変わりません）。 */
  if (st.state === '無い') {
    日報の頼みを直す(頼み.id, { state: '失敗', error: '書けたかどうか分かりません' });
    先の知らせ(`★${札}　日報に書けたかどうか分かりません。日報を開いて確かめてください`, 'warn');
    先の手('もう一度書く', () => 日報をもう一度頼む(頼み.id));
    return;
  }

  // まだ途中（受け付け・つかんだ）
  日報の頼みを直す(頼み.id, { state: st.state || 頼み.state });
  const 分 = 頼み.at ? Math.round((Date.now() - Date.parse(頼み.at)) / 60000) : 0;
  if (頼み.at && Date.now() - Date.parse(頼み.at) > NIPPOU_おそい) {
    先の知らせ(`★${札}　日報にまだ書けていません（${分}分前に預けました）`, 'warn');
    先の手('もう一度書く', () => 日報をもう一度頼む(頼み.id));
  }
}

/**
 * 他のページの社員をそろえたときの一言（そろえていなければ空）
 *   r.そろえた = [{ sheet: '31', cell: 'G◯', 前, 後 }]（gas/日報に書く.gs・2026-10-18）
 */
function 社員をそろえた文(r) {
  const 日 = ((r && r.そろえた) || []).map((x) => `${Number(x.sheet) || x.sheet}日`);
  return 日.length ? `　社員：${日.join('・')}のページもそろえました（月のまとめが月額ちょうどになります）` : '';
}

/** 書けたときの知らせ（ジャーナルは検算も出します） */
function 日報に書けた文(頼み, r) {
  const 先 = `→ ${r.file}　${r.sheet}日${頼み.test ? '　★テスト用の日報です' : ''}${社員をそろえた文(r)}${消した文(r)}`;
  const 秒 = 頼み.at ? `　（${Math.round((Date.now() - Date.parse(頼み.at)) / 1000)}秒）` : '';
  if (頼み.want === undefined || 頼み.want === null || r.total === null || r.total === undefined) {
    return `${頼み.名}を日報に書きました　${先}（${頼み.数}か所）${秒}`;
  }
  if (r.total === 頼み.want) {
    return `${頼み.名}を日報に書きました　${先}　検算OK：当日総合計 ${cashText(r.total)} ＝ ジャーナルの売上${秒}`;
  }
  return `日報には書きましたが、★検算が合いません。${先}　当日総合計 ${cashText(r.total)}／`
    + `ジャーナルの売上 ${cashText(頼み.want)}　日報を開いて確かめてください`;
}

/** 日報の知らせの下のボタン（null なら消します） */
function 日報の手(字, 押したら) {
  let b = document.getElementById('cashNippouDo');
  if (!字 || !押したら) { if (b) b.remove(); return; }
  if (!b) {
    b = document.createElement('button');
    b.type = 'button';
    b.id = 'cashNippouDo';
    b.className = 'btn';
    b.style.cssText = 'margin:6px 0 0;font-size:14px';
    if (el.cashNippouMsg && el.cashNippouMsg.parentNode) {
      el.cashNippouMsg.parentNode.insertBefore(b, el.cashNippouMsg.nextSibling);
    }
  }
  b.textContent = 字;
  b.disabled = false;
  b.onclick = 押したら;
}

/**
 * 「日報の数を見て決める」
 *
 * ★上書きするときは、**人に見せた数（before）を一緒に**預けます。
 *   GAS は書く直前にもう一度見くらべ、見せた時から日報が変わっていたら書きません。
 */
async function 日報を上書きするか聞く(id) {
  const 頼み = 日報の頼みたち().find((x) => x.id === id);
  if (!頼み) return;
  const b = document.getElementById('cashNippouDo');
  if (b) b.disabled = true;
  const ok = await askConfirm({
    item: `${頼み.test ? '★テスト用の日報★　' : ''}${頼み.file || 頼み.storeName}　${頼み.sheet || Number(String(頼み.date).slice(8))}日のページ`,
    message: nippouClashText(頼み.clash || []).replace(/^　/, '') + '。このまま書きますか',
    okLabel: '上書きして書く',
    danger: true,
  });
  if (!ok) {
    日報の頼みを外す(id);
    日報の手(null);
    setNippouMsg('日報には書きませんでした', '');
    return;
  }
  const 次 = {
    ...頼み, id: journalId(), seq: Date.now(), at: new Date().toISOString(),
    req: { ...頼み.req, force: true }, before: 頼み.clash, state: '受け付け', clash: null, error: '',
  };
  日報の頼みを外す(id);
  日報の手(null);
  setNippouMsg(`日報に上書きしています…（${頼み.名}）`, 'busy');
  const r = await 日報を預ける(次);
  if (r.ok) { 日報の頼みを足す(次); 日報の返事を待ち始める(); return; }
  /* ★預けられなかったときは、今までどおり端末が待って書きます。
       force は付けずに送るので、食いちがいはもう一度出ます（同じことを2回聞きますが、
       黙って上書きするよりも安全です）。 */
  const res = await 日報確かめて書く(頼み.req, 頼み.名);
  if (res.ok && res.wrote) {
    日報に書いた値を残す(頼み.store, 頼み.date, 頼み.req.values, 頼み.req.extra, 頼み.req.calc, res.消した);
    setNippouMsg(日報に書けた文({ ...頼み, at: '' }, res), 'ok');
    return;
  }
  if (res.やめた) { setNippouMsg('日報には書きませんでした', ''); return; }
  if (res.版ちがい) return;
  setNippouMsg(res.error || '日報に書けませんでした', 'warn');
}

/** 「もう一度書く」（新しい頼みとして預け直します） */
async function 日報をもう一度頼む(id) {
  const 頼み = 日報の頼みたち().find((x) => x.id === id);
  if (!頼み) return;
  const b = document.getElementById('cashNippouDo');
  if (b) b.disabled = true;
  const 次 = { ...頼み, id: journalId(), seq: Date.now(), at: new Date().toISOString(), state: '受け付け', error: '' };
  setNippouMsg(`日報に書いています…（${頼み.名}）`, 'busy');
  const r = await 日報を預ける(次);
  if (r.ok) { 日報の頼みを外す(id); 日報の頼みを足す(次); 日報の手(null); 日報の返事を待ち始める(); return; }
  if (b) b.disabled = false;
  setNippouMsg(`日報に頼めませんでした（${r.error || '通信できません'}）`, 'warn');
}

/**
 * 預けた書き込みの様子を見に行きます（アプリを開いたとき・画面に戻ってきたとき）
 *
 * ★同期の返事に相乗りして届く道もありますが、それがまだない版でも困らないように、
 *   開いたときは端末からも1度見に行きます。
 */
function 日報の様子を見る() {
  if (!Sync.enabled() || !Sync.pin()) return;
  if (!日報の頼みたち().some((x) => x.state === '受け付け' || x.state === 'つかんだ')) return;
  日報の返事を見に行く().then(() => 日報の返事を待ち始める());
}

/**
 * 答えの決まっていない頼みを、画面に出します（renderCash の終わりから呼びます）
 *
 * ★今出ている知らせは消しません。**上書きすると、書けたばかりの知らせが消えます。**
 *   知らせが空いているときだけ出します。
 */
function 日報の待ちを出す() {
  if (!el.cashNippouMsg) return;
  const ここ = nippouいまの先();
  // ★別の店舗・別の日の知らせが残っていたら下ろします（切り替えても前の知らせが残っていました。2026-09-26）
  if (nippouMsg先 && nippouMsg先 !== ここ) { setNippouMsg(''); 日報の手(null); }
  if (!el.cashNippouMsg.classList.contains('is-hidden')) return;
  const dateStr = ymd(state.y, state.m, state.d);
  const 頼み = 日報の頼みたち().filter((x) => x.store === state.storeId && x.date === dateStr
    && x.state && x.state !== '済み').pop();
  /* ★別の画面にいるあいだに届いた、この画面の知らせ（書けました など）。
       ★答えの決まっていない頼み（書けなかった・食いちがい・待っている）があれば、そちらを先に出します。
         取っておいた文だけ出すと「もう一度書く」のボタンが出ません（試験 S3c で分かりました） */
  const あと = 日報のあとの知らせ[ここ];
  delete 日報のあとの知らせ[ここ];
  if (!頼み) {
    if (あと) setNippouMsg(あと.text, あと.kind);
    日報の手(null);
    return;
  }
  if (頼み.state === '食いちがい') {
    setNippouMsg(`★${頼み.名}：日報にちがう数が入っているので、まだ書いていません`, 'warn');
    日報の手('日報の数を見て決める', () => 日報を上書きするか聞く(頼み.id));
    return;
  }
  if (頼み.state === '失敗') {
    setNippouMsg(`★${頼み.名}：日報に書けませんでした${頼み.error ? `（${頼み.error}）` : ''}`, 'warn');
    日報の手('もう一度書く', () => 日報をもう一度頼む(頼み.id));
    return;
  }
  setNippouMsg(`${頼み.名}は、このあと日報に書きます…`, 'busy');
  日報の手(null);
}

/**
 * 日報に書いた数を覚えます（あとで日報が手で直されたかを見くらべるため）
 *
 * ★**店と日を名指しで**入れます。
 *   預けた答えは、別の店・別の日を開いているときに届くことがあります。
 *   そのとき今の画面の書きかけを入れてしまうと、別の日の記録を壊します。
 */
function 日報に書いた値を残す(店, dateStr, values, extra, calc, 消した) {
  const 手 = cashHandOf(店, dateStr);
  // ★wroteAt … 日報に書けた時刻（2026-10-01）。日報の日ごとの数を「書く前に読んだ」のかを見分けるため（journal書いた記録）
  // ★消した … 日報からも空にした欄（GAS の返事の 消した。2026-11-04）
  Store.setItem(店, dateStr, CASH_HAND, {
    value: { ...手, wrote: cashWrote足す(手.wrote, values, extra, calc, 消した), wroteAt: new Date().toISOString() },
  });
}

async function nippouSendNow(values, dateStr, test, folder, extra, calc, 消す) {
  const 書く店 = state.storeId;  // ★書いている間に画面が移っても、書いた店の記録に覚えます
  // ★書き始めた画面（店舗・日）の知らせとして出します（途中で別の画面へ移っても、よその欄に出さない）
  const 先 = nippouいまの先();
  const 先の知らせ = (t, k) => setNippouMsg(t, k, 先);
  const 先の待ち = (t) => nippou待ち(t, 先);
  const 先の手 = (字, f) => { if (先 === nippouいまの先()) 日報の手(字, f); };
  values = nippouZeroDrop(values);      // ★0円は書きません（出口でも落とします）
  // ① ★先に現金売上を確定させます（写真もドライブへ）。
  //    こちらが失敗したら日報には書きません。書いてから記録に失敗すると、
  //    日報にだけ数字が入って、手元に証拠が残らない形になってしまいます
  //    ★2026-09-19 から、写真は読み取りのついでに残るので、ここで送るものはふつうありません（saveCash）
  先の知らせ('現金売上を記録しています…');
  const kept = await saveCash();
  if (!kept) {
    先の知らせ('先に現金売上の記録ができませんでした。上の知らせを見てください', 'warn');
    return;
  }

  // ② 確かめながら書きます（往復1回）。預けられるときは預けて、すぐ戻ります（J2）
  const 書いた = Date.now();
  const want = (cashEdit.j || {}).gross;
  const res = await 日報を頼む({ file: test, folder, day: dateStr, values, extra: extra || [], calc: calc || {}, 消す: 消す || [] },
    'ジャーナル', 'journal', { want, by: el.cashStaff.value, 預けms: 0 });
  if (res.預けた) {
    /* ★預かってもらえました。ここから先は人が待ちません。
         書けたかどうかは、同期の返事か、この画面を開いているあいだの聞き直しで届きます。 */
    cashJobClear();
    日報の頼みを直す(res.頼み.id, { 預けms: Date.now() - 書いた });
    journal秒を残す('日報（ジャーナル・預け）', { ms: Date.now() - 書いた });
    先の手(null);
    先の知らせ('記録しました。日報にはこのあと書きます…'
      + nippou秒({ 写真ms: cashEdit.saveMs }), 'ok');
    日報の返事を待ち始める();
    render();
    return;
  }
  const 秒 = nippou秒({ 写真ms: cashEdit.saveMs, 書: { ms: Date.now() - 書いた, res } });
  if (!res.ok) {
    if (res.やめた) { cashJobClear(); 先の知らせ(''); return; }
    if (res.版ちがい) { cashJobClear(); return; }      // 知らせは出ています。貼り直したら、もう一度押してもらいます
    if (!cashTodokazu(res.error)) { cashJobClear(); 先の知らせ(res.error || '書けませんでした', 'warn'); return; }
    // ★控えは消しません。通信が切れただけなら、次に開いたときに続きからやり直します
    先の知らせ((res.error || '書けませんでした') + '　アプリを開き直すと、続きからやり直します', 'warn');
    return;
  }

  cashJobClear();            // ここまで来たら、やり直す必要はありません
  日報に書いた値を残す(書く店, dateStr, values, extra, calc, res.消した);   // ★日報で直されたかを見くらべるため
  journal秒を残す('日報（ジャーナル）', { ms: Date.now() - 書いた, 中: res.ms && res.ms.全部, 送り直した: res.送り直した || 0 });

  // ③ 書いたあとの検算（want は上で取ってあります）
  if (res.total === null || res.total === undefined || want === null || want === undefined) {
    先の知らせ(`記録して、書きました　→ ${res.file}　${res.sheet}日`
      + `${test ? '　★テスト用の日報です' : ''}` + 社員をそろえた文(res) + 消した文(res) + 秒, (res.消さない || []).length ? 'warn' : 'ok');
  } else if (res.total === want) {
    先の知らせ(`記録して、書きました　→ ${res.file}　${res.sheet}日`
      + `${test ? '　★テスト用の日報です' : ''}　`
      + `検算OK：当日総合計 ${cashText(res.total)} ＝ ジャーナルの売上` + 社員をそろえた文(res) + 消した文(res) + 秒,
      (res.消さない || []).length ? 'warn' : 'ok');
  } else {
    先の知らせ('日報には書きましたが、★検算が合いません。'
      + `当日総合計 ${cashText(res.total)} ／ ジャーナルの売上 ${cashText(want)}。`
      + '日報を開いて確かめてください' + 消した文(res) + 秒, 'warn');
  }
  render();
}

/** 検算の通った数だけを取り出します（通らなかった数は残しません） */
function cashSureValues() {
  if (!cashEdit.j) return null;
  const out = {};
  Object.keys(cashEdit.j).forEach((key) => {
    if ((cashEdit.sure || {})[key] && cashEdit.j[key] !== null) out[key] = cashEdit.j[key];
  });
  return Object.keys(out).length ? out : null;
}

/**
 * 表に出す行
 *
 * ★こじゃれ（精算レポート）は、紙が最初から内わけを持っているので
 *   **8つ**入ります。5つしか出さないと、Uberや売掛金が入ったのか
 *   画面で確かめられません（実際に「表に出ていない」と言われました）。
 * ★他の4店舗は、これまでどおり5つです。
 */
function cashNippouRowsFor(storeId) {
  if (journalFormatOf(storeId) !== 'seisan') return cash日報の行(storeId);
  return [
    { key: 'cash', name: '現金売上', もと: 'cash' },
    { key: 'credit', name: 'クレジット', もと: 'cardId' },
    { key: 'demaeCard', name: '出前館クレジット', もと: 'demaeCard' },
    { key: 'emoney', name: '電子マネー', もと: 'emoney' },
    { key: 'uberCard', name: 'ウーバークレジット', もと: 'uberCard' },
    { key: 'recruit', name: 'リクルートポイント', もと: 'recruit' },
    { key: 'gurunavi', name: 'ぐるなびポイント', もと: 'gurunavi' },
    { key: 'tabelog', name: '食べログポイント', もと: 'tabelog' },
    { key: 'ticketA', name: '西町商品券', もと: 'ticketA' },
    { key: 'ticketB', name: 'キタマチチケット', もと: 'ticketB' },     // ★2026-12-07 まで「プレミアム商品券」
    { key: 'ticketC', name: 'プレミアム商品券デジタル', もと: 'ticketC' },
    { key: 'rocket', name: 'ロケットナウ', もと: 'rocket' },
    { key: 'kake', name: '売掛金', もと: 'kake' },
    { key: 'net', name: '純売上', もと: 'net' },
    { key: 'guests', name: '当日客数', もと: 'guests', plain: true },
  ];
}

/**
 * ジャーナルの行ごとに「紙の数」と「日報に入れる数」を決めます
 *
 * ★★画面の表も、日報へ送る数も、**ここだけ**から取ります（2026-09-16）。
 *   それまで表は「検算に守られた数だけ」を見ていたのに、日報へ送る方は
 *   （こじゃれ以外の5店舗で）それを見ていませんでした。**画面には「—」と出ているのに、
 *   書くと入る**形です。たとえばリクルートポイントは「そろったか」の判定に入らないので、
 *   検算が通らなくても、5つがそろえば書かれていました。
 *   同じ決まりを2か所に書くと、片方だけ直し忘れます（→ journalまとめ）。
 *
 *   紙       … 手で直した数があればそれ。なければ、検算に守られた読み取り。どちらもなければ null
 *   入れる   … 紙 − 引き算（出前館など。こじゃれは引きません）
 *   引く     … 日報に計算式で入れる行なら、引く行の並び
 *   書かない … 0円なので日報に入れない行。
 *              ★式で入れる行は**紙の数**で見ます（nippouCalc と同じ）。
 *                前は表だけ「引いたあと」で見ていて、式が 0 になる日に
 *                表は「書きません」、実際は式を書く、と食いちがっていました。
 */
function journal行の数(storeId, 編 = cashEdit) {
  // ★編 … どの日の中身か（普段は開いている日の cashEdit。過ぎた日の「書けたか」を見るときは記録から作ります。journal記録の編）
  const seisan = journalFormatOf(storeId) === 'seisan';
  const j = 編.j || {};
  const sure = 編.sure || {};
  const 手 = 編.手 || {};
  const m = 編.m || {};
  return cashNippouRowsFor(storeId).map((row) => {
    // ★こじゃれは紙の欄の名前と日報の行の名前がちがいます（cardId → クレジット など）
    const もと = seisan ? row.もと : row.key;
    const 読んだ = j[もと];
    const 読めた = 読んだ !== null && 読んだ !== undefined;
    const 確か = 読めた && !!sure[もと];
    const 手入力 = 手[row.key] !== null && 手[row.key] !== undefined;
    const 紙 = 手入力 ? 手[row.key] : (確か ? 読んだ : null);
    const 引く = seisan ? [] : (NIPPOU_MINUS[row.key] || []);
    const 引く額 = 引く.reduce((a, k) => a + cashMinusOr0(m[k]), 0);
    const 入れる = 紙 === null ? null : 紙 - 引く額;
    const 書かない = 紙 !== null && nippouZeroSkip(row.key, 引く.length ? 紙 : 入れる);
    return { row, もと, 読んだ, 読めた, 確か, 手入力, 紙, 引く, 引く額, 入れる, 書かない };
  });
}

/** 手で直した数が1つでもあるか */
function journal手あり() {
  const 手 = cashEdit.手 || {};
  return Object.keys(手).some((k) => 手[k] !== null && 手[k] !== undefined);
}

/**
 * ジャーナルの数を日報に書いてよいか
 *
 * ★読み取りで5つがそろっていれば（jok）、これまでどおり書けます。
 * ★そろっていなくても、**手で直して**「そろっていないと書けない欄」が全部埋まれば書けます。
 *   欄の並びは JOURNAL_要る（js/config.js）1か所だけです。
 * ★★手で1つも直していないときは、これまでとまったく同じです（jok だけで決まります）。
 *   手で直す仕組みを足したことで、**人が何もしていないのに書ける日が増える**ことはありません。
 */
/* ------------------------------------------------------------
 *  日報に書く前の検算：支払い方法の行の合計 ＝ 税込売上（ko-dai さんの指示・2026-09-27）
 *
 *  「記録を日報に書き写すとき、読み取った数字と手入力の数字の合計が税込売上の数字と
 *    一致しなかった場合、日報へ書き込めないようにしてください。目立つように表示させてください」
 *
 *  ★足すのは、日報に書く表の「純売上」「当日客数」**以外の行全部**（現金・クレジット・電子マネー・
 *    売掛金・ポイント・商品券・出前館などのクレジット…）の**紙の数**（読み取った数、手で直したらその数）です。
 *    どの様式でも、紙ではこれらの合計が総売上（税込）になります（日計レポートは「支払方法の合計 ＝ 売上」、
 *    精算レポートは「現金＋クレジット＋その他支払＋売掛金 ＝ 総売上」。js/config.js の検算と同じ関係）。
 *  ★出前館などを差し引いて書く分（NIPPOU_MINUS）は、差し引く**前**の数で足します（差し引いた分は別の行に書くため）。
 *  ★比べる相手は読み取った総売上（cashEdit.j.gross）。書いたあとの検算（当日総合計 ＝ ジャーナルの売上）と同じ数です。
 *  ★前は、手で直した数で必要な欄が埋まれば、合計を見ずに書けました（見るのは書いたあとだけ）。
 * ---------------------------------------------------------- */
const JOURNAL_合計の外 = ['net', 'guests'];

/**
 * { ok, 合計, 売上, 差, 読めない }。売上が読めていなければ 売上: null（確かめられないので ok にしません）
 *   読めない … 読み取れず、手でも入れていない支払いの欄の名前（手で入れる欄＝ポイント・商品券は入れません。空が普通のため）
 */
function journal支払の合計(storeId, 編 = cashEdit) {
  const j = 編.j || {};
  /* ★手で打った税込売上（表の上の欄。cashEdit.手.gross）があれば、そちらを先に使います（2026-11-30）。
       写真が読めない・撮れない日は税込売上が分からず、ここで必ず止まっていました */
  const 手の売上 = (() => {
    const h = (編.手 || {}).gross;
    const n = (h === null || h === undefined || h === '') ? null : cashMinusNum(h);
    return (typeof n === 'number' && Number.isFinite(n)) ? n : null;
  })();
  const 売上 = 手の売上 !== null ? 手の売上
    : (typeof j.gross === 'number' && Number.isFinite(j.gross)) ? j.gross : null;
  const 行たち = journal行の数(storeId, 編).filter((x) => JOURNAL_合計の外.indexOf(x.row.key) < 0);
  const 合計 = 行たち.reduce((a, x) => {
    const n = typeof x.紙 === 'number' ? x.紙 : cashMinusNum(x.紙);
    return a + (Number.isFinite(n) ? n : 0);
  }, 0);
  const 読めない = 行たち.filter((x) => x.紙 === null && !x.row.手).map((x) => x.row.name);
  if (売上 === null) return { ok: false, 合計, 売上: null, 差: null, 読めない, 手: false };
  return { ok: 合計 === 売上, 合計, 売上, 差: 合計 - 売上, 読めない, 手: 手の売上 !== null };
}

/** 合わないときの文（札とボタンを押したときの知らせの両方で使います） */
function journal合計の文(合) {
  if (合.売上 === null) {
    return ['★日報に書けません：税込売上が分からないので、合計を確かめられません',
      '写真を撮り直すか、表の上の「税込売上」の欄に、紙の総売上を打ってください'];
  }
  const 円 = (n) => `¥${cashText(Math.abs(n))}`;
  const 行 = ['★日報に書けません：支払いの合計が税込売上と合いません',
    `表の合計 ${円(合.合計)} ／ 税込売上 ${円(合.売上)}${合.手 ? '（手で打った数）' : ''} ／ 差 ${円(合.差)}（${合.差 < 0 ? '足りません' : '多すぎます'}）`];
  // ★読めなかった支払いの欄（—）があれば、先にそれを出します（2026-09-27、おいでんテラスの紙で、支払いが1つも読めない読み取りがありました）
  if (合.差 < 0 && 合.読めない && 合.読めない.length) {
    行.push(`読めなかった欄（${合.読めない.join('・')}）を、紙を見て入れてください`);
  }
  // ★紙に出ている「ポイント」「商品券」は、表では種類ごとの手で入れる欄に分けて入れます（入れ忘れが一番多いため）
  const j = cashEdit.j || {};
  const 紙の分 = [];
  if (合.差 < 0 && j.point > 0) 紙の分.push(`ポイント ${円(j.point)}`);
  const 券 = (j.voucher1 || 0) + (j.voucher2 || 0);
  if (合.差 < 0 && 券 > 0) 紙の分.push(`商品券 ${円(券)}`);
  行.push(紙の分.length
    ? `紙に出ている ${紙の分.join('・')} が、表の手で入れる欄に入っているか見てください`
    : '紙と見くらべて、読み取った数と手で入れた数を直してください');
  return 行;
}

/**
 * 書くボタンの代わりに出す札（押せないわけ。null なら消します）
 *
 * ★赤 … 読み取れていない・合計が合わない（目立たせます）。灰 … まだ撮っていない・読み取っている途中。
 * ★入れ物は1つです（id は前のまま cashNippouStop。レジ金の過不足と担当者の欄が、この上に並びます）。
 */
const JOURNAL_札の見た目 = {
  赤: 'margin:10px 0 0;padding:12px 14px;border:2px solid var(--ng);border-radius:12px;'
    + 'background:var(--surface);background:color-mix(in srgb,var(--ng) 10%,var(--surface));'
    + 'color:var(--ng);font-size:14px;line-height:1.6',
  灰: 'margin:10px 0 0;padding:10px 12px;border:1px dashed var(--line-2);border-radius:12px;'
    + 'color:var(--text-sub);font-size:13px;line-height:1.6;text-align:center',
};
function journal書けない札(わけ) {
  let b = document.getElementById('cashNippouStop');
  if (!わけ) { if (b) b.remove(); return; }
  if (!b) {
    b = document.createElement('div');
    b.id = 'cashNippouStop';
    el.cashToNippou.parentNode.insertBefore(b, el.cashToNippou);
  }
  const 赤 = わけ.色 === '赤';
  b.setAttribute('role', 赤 ? 'alert' : 'status');
  b.dataset.kind = わけ.種 || '';
  b.style.cssText = JOURNAL_札の見た目[赤 ? '赤' : '灰'];
  const [頭, ...下] = わけ.行;
  b.innerHTML = 赤
    ? `<div style="font-size:16px;font-weight:800">${journalEsc(頭)}</div>`
      + 下.map((t) => `<div style="font-weight:700">${journalEsc(t)}</div>`).join('')
    : [頭, ...下].map((t) => `<div>${journalEsc(t)}</div>`).join('');
}

/** 合計が合わないときの赤い札（null なら消します） */
function journal合計の札(合) {
  journal書けない札(合 ? { 色: '赤', 種: '合計', 行: journal合計の文(合), 合 } : null);
}

function journal書ける(storeId) {
  if (cashEdit.jok) return true;
  if (!journal手あり()) return false;
  const 要る = JOURNAL_要る[journalFormatOf(storeId)] || [];
  if (!要る.length) return false;
  const 行たち = journal行の数(storeId);
  return 要る.every((k) => {
    const x = 行たち.find((y) => y.もと === k);
    return !!x && x.紙 !== null;
  });
}

/** 表の1行を作ります（中身は renderNippouTable が入れます） */
function journal行を作る(row) {
  const tr = document.createElement('tr');
  tr.dataset.key = row.key;
  const th = document.createElement('th');
  th.textContent = row.name;
  const from = document.createElement('td');
  const input = document.createElement('input');
  input.type = 'text';
  input.inputMode = 'numeric';
  input.autocomplete = 'off';
  input.dataset.te = row.key;
  cash式の欄にする(input);   // ★押したら式・離れたら答え
  input.dataset.name = row.name;          // テンキーの窓に出す名前
  input.setAttribute('aria-label', `${row.name}（紙の数を手で直す）`);
  // ★16px 未満だと、iOS が触ったときに画面を勝手に拡大します。
  //   css は本部のファイルなので、見た目はここで決めます
  Object.assign(input.style, {
    fontSize: '16px', width: '100%', maxWidth: '8.5em', textAlign: 'right',
    boxSizing: 'border-box', padding: '4px 6px', border: '1px solid #d8d8d8', borderRadius: '6px',
  });
  const note = document.createElement('div');
  note.className = 'te-note';
  Object.assign(note.style, { fontSize: '11px', color: '#9a6b00', textAlign: 'right' });
  input.addEventListener('input', () => journal手を入れた(row.key, input));
  input.addEventListener('blur', () => {
    cashHandSave(true);                       // 欄から離れたら、待たずにその場で残します
    // ★離れたら「◯◯◯◯◯」を「◯◯,◯◯◯」の形（カンマ付き）に直します（打っている間は触りません）
    setTimeout(() => { if (!cashTyping(input)) renderNippouTable(); }, 0);
  });
  calcPadBind(input);       // ★自前のテンキーを出します（引き算の欄と同じ）
  from.append(input, note);
  const minus = document.createElement('td');
  const to = document.createElement('td');
  to.className = 'is-to';
  tr.append(th, from, minus, to);
  return tr;
}

/**
 * 手で直す欄に打ったとき
 *
 * ★打つのは**紙の数**です（日報に入れる答えではありません）。
 *   読み取りがまちがえたのは紙の数なので、そこを直すのが素直です。
 *   出前館などの引き算は、これまでどおりアプリがします。
 * ★空にすると、読み取りに戻ります。
 */
function journal手を入れた(key, input) {
  if (!cashEdit.手) cashEdit.手 = {};
  const 前の手 = cashEdit.手[key];
  const 文字 = String(input.value || '').replace(/[円¥￥\s]/g, '');
  if (文字 === '') {
    delete cashEdit.手[key];
    input.style.borderColor = '#d8d8d8';
  } else {
    const n = cashMinusNum(文字);
    if (n === null || !Number.isInteger(n) || n < 0) {
      // ★計算できない数・小数・マイナスは入れません。
      //   打ちかけの前の数も消します（まちがった数を残して書かないため）
      delete cashEdit.手[key];
      input.style.borderColor = '#d33';
    } else {
      cashEdit.手[key] = n;
      input.style.borderColor = '#d8d8d8';
    }
  }
  if (key === 'cash') journal現金を記録へ写す(前の手);
  cashHandSave();
  renderNippouTable();
  renderNippouGate();
}

/**
 * 表の「現金売上」（紙の数）と、下の記録の「現金売上」の欄を、同じ数にそろえます
 *
 * ★★この2つは**同じ数（紙に出ている現金）**です。ところが別々の欄で、
 *   片方を直してももう片方には写りませんでした（マニュアル部署が気づきました・2026-09-16）。
 *
 *     ・表で現金を直した日 … 日報には直した数、記録（月の一覧・「本日 ◯◯円」）には読み取った数
 *     ・現金が読めなかった日 … 表で打っても記録の欄が空のままで、**日報に書けない**
 *                             （日報に書く前に記録するので「現金売上を入れてください」で止まる）
 *     ・記録の欄で直した日 … 日報には読み取った数のまま
 *
 * ★どちらで直しても、もう片方に写します。**あとから直した方が勝ちます。**
 * ★記録ずみ（欄が固まっている）の日は、記録の欄を勝手に変えません。
 *   食いちがったら表の下に知らせます（renderNippouGate）。「記録し直す」で直してもらいます。
 * ★読み取りだけで2つが食いちがう紙は、本物116枚で0枚でした。知らせが出るのは、
 *   人がどちらかを直したときだけです。
 */
function journal現金を記録へ写す(前の手) {
  if (!el.cashSales || el.cashSales.readOnly) return;
  const x = journal行の数(state.storeId).find((r) => r.row.key === 'cash');
  if (!x) return;
  if (x.手入力) {
    el.cashSales.value = cashText(x.紙);
    return;
  }
  // ★手で直した数を消したとき。記録の欄が、その消した数のままなら、読み取った数に戻します。
  //   人が記録の欄で別の数に直していたら、そちらは触りません
  if (前の手 === undefined || cashYen(el.cashSales.value) !== 前の手) return;
  const 元 = cashEdit.how === 'none' ? 0 : cashEdit.ocr;
  el.cashSales.value = (元 === null || 元 === undefined) ? '' : cashText(元);
}

/** 記録の「現金売上」の欄で直したら、表の現金売上（日報に書く数）にも写します（上の説明） */
function journal記録の現金を表へ写す() {
  if (!JOURNAL_STORES.includes(state.storeId)) return;
  if (!el.cashSales || el.cashSales.readOnly) return;
  // ★写真を撮る前は写しません。表がまだなく、あとで読んだ数を「手で直した数」で隠してしまうためです
  if (!(cashEdit.j || cashEdit.pending || cashEdit.photo || cashEdit.photoJob)) return;
  const x = journal行の数(state.storeId).find((r) => r.row.key === 'cash');
  if (!x) return;
  if (!cashEdit.手) cashEdit.手 = {};
  const n = cashYen(el.cashSales.value);
  if (n === null || n < 0) delete cashEdit.手.cash;
  else if (x.確か && x.読んだ === n) delete cashEdit.手.cash;   // 読み取りと同じなら「手で直した」にしません
  else cashEdit.手.cash = n;
  cashHandSave();
  renderNippouTable();
  renderNippouGate();
}

/**
 * 税込売上（紙の総売上）を手で打つ欄（ko-dai さんの指示・2026-11-30）
 *
 *  「ジャーナルの写真を撮って入力されるものが、全て手打ちでも提出できるようにしてください」
 *
 * ★日報には書きません。「支払いの合計 ＝ 税込売上」の確かめ（journal支払の合計）にだけ使います。
 *   写真が読めない・撮れない日は税込売上が分からず、表を全部打っても「合計を確かめられません」で止まっていました。
 * ★置き場は手で直した数と同じ cashEdit.手.gross です（率の表の税込売上 journal率の売上 も、ここを先に見ます）。
 * ★読み取れた税込売上は、欄のうすい字で見せます。打つと読み取りより打った数が勝ち、空にすると読み取りに戻ります。
 * ★入れ物は index.html でなく、ここで作って表のすぐ上に差し込みます（index.html は本部のファイル）。
 */
function renderGrossBox(出す) {
  const 表 = el.cashNippou && el.cashNippou.parentNode;
  if (!表 || !表.parentNode) return;
  let 箱 = document.getElementById('cashGrossBox');
  if (!箱) {
    if (!出す) return;
    箱 = document.createElement('div');
    箱.id = 'cashGrossBox';
    箱.style.cssText = 'display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:6px 0 8px';
    const 名 = document.createElement('span');
    名.textContent = '税込売上（紙の総売上）';
    名.style.cssText = 'font-weight:700;font-size:14px';
    const input = document.createElement('input');
    input.type = 'text';
    input.inputMode = 'numeric';
    input.autocomplete = 'off';
    input.dataset.te = 'gross';
    input.dataset.name = '税込売上';
    input.setAttribute('aria-label', '税込売上（紙の総売上）');
    // ★16px 未満だと、iOS が触ったときに画面を勝手に拡大します（表の欄と同じ）
    Object.assign(input.style, {
      fontSize: '16px', width: '8.5em', textAlign: 'right',
      boxSizing: 'border-box', padding: '4px 6px', border: '1px solid #d8d8d8', borderRadius: '6px',
    });
    cash式の欄にする(input);   // ★押したら式・離れたら答え
    input.addEventListener('input', () => journal手を入れた('gross', input));
    input.addEventListener('blur', () => {
      cashHandSave(true);
      setTimeout(() => { if (!cashTyping(input)) renderGrossBox(true); }, 0);
    });
    calcPadBind(input);       // ★自前のテンキー（確定で、下の表の欄へ進みます）
    const 注 = document.createElement('div');
    注.style.cssText = 'flex-basis:100%;font-size:12px;color:var(--text-sub)';
    注.textContent = '支払いの合計と見くらべる数です（日報には書きません）。読み取れていれば、打たなくて大丈夫です';
    箱.append(名, input, 注);
    表.parentNode.insertBefore(箱, 表);
  }
  箱.style.display = 出す ? '' : 'none';
  if (!出す) return;
  const input = 箱.querySelector('input');
  const h = (cashEdit.手 || {}).gross;
  const 読んだ = cashEdit.j && typeof cashEdit.j.gross === 'number' ? cashEdit.j.gross : null;
  input.placeholder = 読んだ !== null ? cashText(読んだ) : '紙の総売上';
  if (!cashTyping(input)) cash式を出す(input, (h === undefined || h === null) ? '' : cashText(h));
}

function renderNippouTable() {
  const 行たち = journal行の数(state.storeId);
  /* ★行の並びが同じなら、作り直さずに中身だけ入れかえます。
       手で直す欄を打っている最中に作り直すと、打っている欄が消えて
       テンキーの行き先がなくなります。 */
  const 今の並び = [...el.cashNippou.children].map((tr) => tr.dataset.key || '').join(',');
  const 並び = 行たち.map((x) => x.row.key).join(',');
  if (今の並び !== 並び) {
    el.cashNippou.innerHTML = '';
    行たち.forEach((x) => el.cashNippou.appendChild(journal行を作る(x.row)));
  }
  行たち.forEach((x, i) => {
    const tr = el.cashNippou.children[i];
    if (!tr) return;
    const fmt = (v) => (v === null || v === undefined ? '—'
      : x.row.plain ? String(v) : Number(v).toLocaleString('ja-JP'));
    const input = tr.querySelector('input');
    const note = tr.querySelector('.te-note');
    const minus = tr.children[2];
    const to = tr.children[3];
    // ★読み取った数は、欄のうすい字（placeholder）で見せます。
    //   確かめが通らなかった数も出します。何を読んだかが分からないと、直せないためです
    input.placeholder = x.row.手 ? '' : (x.読めた ? fmt(x.読んだ) : '—');
    if (!cashTyping(input)) cash式を出す(input, x.手入力 ? fmt(x.紙) : '');
    input.style.fontWeight = x.手入力 ? '700' : '';
    input.style.background = x.手入力 ? '#fff4d6' : '';
    note.textContent = x.手入力 ? '手で直した数' : '';
    minus.textContent = x.引く額 ? `− ${x.引く額.toLocaleString('ja-JP')}` : '';
    to.className = 'is-to';
    to.style.color = '';
    if (x.紙 === null) {
      /* ★人が入れる行（ポイント・商品券）は、空でも**赤くしません**。
           読み取りが落ちた欄と同じ赤を出すと、毎日おかしいように見えます。
           入れなければ書かない、が決まりです。 */
      to.textContent = x.row.手 ? '' : '—';
      if (!x.row.手) to.classList.add('is-ng');
    } else if (x.書かない) {
      to.textContent = '書きません';       // ★0円の欄は、日報に何も入れません
      to.style.color = '#888';
    } else {
      to.textContent = fmt(x.入れる);
    }
  });
}

/** 「日ごと」と「1週間」を切り替える */
function setCashTab(tab) {
  cashTab = tab;
  if (tab === 'week') cashWeek = cashWeekStart(state.y, state.m, state.d);
  render();
}

/** その週の、ジャーナルの合計と「まだ撮っていない日」 */
function cashWeekTotal(startStr) {
  let total = 0;
  const miss = [];
  cashWeekDays(startStr).forEach((dateStr) => {
    const [y, m, d] = dateStr.split('-').map(Number);
    const cash = cashOf(state.storeId, dateStr);
    if (cash) { total += Number(cash.sales) || 0; return; }
    // 定休日と、これから来る日は「まだ」に数えません
    if (Closed.isClosed(state.storeId, y, m, d)) return;
    if (dateStr > ymd(TODAY.y, TODAY.m, TODAY.d)) return;
    miss.push(`${m}/${d}`);
  });
  return { total, miss };
}

function setCashMsg(text, kind) {
  clearInterval(cashTick);
  el.cashMsg.textContent = text || '';
  el.cashMsg.className = 'cash-msg' + (text ? '' : ' is-hidden') + (kind ? ` is-${kind}` : '');
}

/**
 * 待っているあいだ、経過の秒数を出します
 *
 * ★何秒かかるか分からないまま待つのが一番長く感じます。
 *   数字が動いていれば「止まっていない」ことも分かります。
 *   あとから「読み取りに何秒かかったか」を教えてもらう手がかりにもなります。
 */
let cashTick = null;
function setCashWait(text) {
  clearInterval(cashTick);
  const from = Date.now();
  const show = () => {
    const sec = Math.round((Date.now() - from) / 1000);
    /* ★15秒を超えたら、電波のせいではないことを添えます。
         ★2026-09-20（J2）から「サーバー」と書きます。写真の読み取りは Cloudflare を通るようになり、
           「Google が」では、どこを直せばよいかの見当がずれます（マニュアルが気づきました）。 */
    el.cashMsg.textContent = sec
      ? `${text}（${sec}秒${sec >= 15 ? '・サーバーが混み合っています。このまま待ってください' : ''}）`
      : text;
    el.cashMsg.className = 'cash-msg is-busy';
  };
  show();
  cashTick = setInterval(show, 1000);
}

/* -------- 写真 -------- */

/**
 * 写真の中で「紙が写っている四角」をさがします
 *
 * レシートは白い紙で、まわりは机や床です。明るいところだけを拾って、
 * その外側（机）を落とすための四角を返します。
 *
 * ★見つからない・怪しいときは null を返して、切らずにそのまま送ります。
 *   紙の一部を切ってしまうと、金額の行ごと消えてしまうためです。
 * ★まわりに少し余白（3%）を残します。ふちで切れないようにするためです。
 */
function cashPaperBox(data, w, h) {
  // 明るさの目安を作ります（一番暗いところと明るいところの真ん中）
  let lo = 255;
  let hi = 0;
  for (let i = 0; i < data.length; i += 4 * 17) {   // 間引いて見ます（速さのため）
    const v = data[i];
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  if (hi - lo < 40) return null;          // 明暗の差がない＝紙と机が見分けられません
  const line = lo + (hi - lo) * 0.55;

  const rows = new Int32Array(h);
  const cols = new Int32Array(w);
  for (let y = 0; y < h; y++) {
    const base = y * w * 4;
    for (let x = 0; x < w; x++) {
      if (data[base + x * 4] > line) { rows[y] += 1; cols[x] += 1; }
    }
  }

  const edge = (arr, len, need) => {
    let a = -1;
    let b = -1;
    for (let i = 0; i < len; i++) if (arr[i] >= need) { a = i; break; }
    for (let i = len - 1; i >= 0; i--) if (arr[i] >= need) { b = i; break; }
    return [a, b];
  };
  // ★縦は切りません。上から下まで、そのまま残します。
  //   紙の下の方が影で暗くなると机と見分けがつかず、
  //   実際に「ポイントから下が切れて読めない」ことが起きました。
  //   長いレシートで無駄なのは左右の机だけなので、横だけ切れば足ります。
  //   数字を失うくらいなら、少し大きいまま送る方がましです。
  const [x0, x1] = edge(cols, w, h * 0.08);
  if (x0 < 0) return null;

  const pad = Math.round(w * 0.04);
  const x = Math.max(0, x0 - pad);
  const bw = Math.min(w, x1 + pad) - x;

  // 細すぎる（紙を切ってしまう）／ほとんど変わらない（切る意味がない）ときは、やめます
  if (bw < w * 0.3) return null;
  if (bw > w * 0.95) return null;
  return { x, y: 0, w: bw, h };
}

/**
 * 撮った写真を、送れる大きさまで小さくします
 *
 * ★大きさ（ピクセル）は減らしません。字の形が崩れると読み取れなくなるためです。
 * ★色は捨てて白黒にします。レシートは白地に黒の字なので、色は要りません。
 *   捨てるとファイルが小さくなり、送る時間が短くなります。
 */
function cashShrink(file, quality) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, CASH_PHOTO_MAX / Math.max(img.width, img.height));
      const w = Math.round(img.width * scale);
      const h = Math.round(img.height * scale);
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, w, h);

      // 白黒にする（色の分だけ小さくなります）
      let box = null;
      try {
        const px = ctx.getImageData(0, 0, w, h);
        const d = px.data;
        for (let i = 0; i < d.length; i += 4) {
          const g = (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) | 0;
          d[i] = g; d[i + 1] = g; d[i + 2] = g;
        }
        ctx.putImageData(px, 0, 0);
        box = cashPaperBox(d, w, h);
      } catch (e) {
        // 端末によっては読み出せないことがあります。そのときは色のまま送ります
      }

      // ★紙のまわりの机が写っている分を落とします。
      //   紙は切りません（上の日付から下まで、そのまま残ります）。
      //   同じ大きさの中に紙だけが入るので、字が大きくなり、
      //   読み取りが速く・確かになります。ファイルも小さくなります。
      if (box) {
        const cut = document.createElement('canvas');
        // 元の写真での、紙の大きさ
        const back = img.width / w;
        const ow = box.w * back;
        const oh = box.h * back;
        // ★元の写真を基準に縮めます。縮めた絵の四角をそのまま使うと、
        //   せっかく机を落としたのに、字まで小さいままになります
        // 大きく落とせたときだけ、字に余裕を回します
        // ★横だけ切るので、落とせた「幅の割合」で見ます。
        //   大きく落とせた日は、その分を字の大きさに回します
        const share = ow / img.width;
        const cap = share < CASH_CROP_SHARE ? CASH_PHOTO_MAX_CROP : CASH_PHOTO_MAX;
        const s2 = Math.min(1, cap / Math.max(ow, oh));
        cut.width = Math.round(ow * s2);
        cut.height = Math.round(oh * s2);
        const c2 = cut.getContext('2d');
        c2.drawImage(
          img,
          box.x * back, box.y * back, box.w * back, box.h * back,
          0, 0, cut.width, cut.height
        );
        // 切り出した方も白黒にします
        try {
          const px2 = c2.getImageData(0, 0, cut.width, cut.height);
          const d2 = px2.data;
          for (let i = 0; i < d2.length; i += 4) {
            const g = (d2[i] * 0.299 + d2[i + 1] * 0.587 + d2[i + 2] * 0.114) | 0;
            d2[i] = g; d2[i + 1] = g; d2[i + 2] = g;
          }
          c2.putImageData(px2, 0, 0);
        } catch (e) { /* そのままでも進めます */ }
        resolve(cut.toDataURL('image/jpeg', quality || CASH_PHOTO_Q));
        return;
      }

      resolve(canvas.toDataURL('image/jpeg', quality || CASH_PHOTO_Q));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('写真を開けませんでした')); };
    img.src = url;
  });
}

/**
 * サーバー（現金売上.gs）が新しい版かどうか
 *
 * 食いちがっていたら、その場で何をすればよいかを出します。
 * true なら、そのまま進めて大丈夫です。
 */
function cashGasOk(res, 読むだけ) {
  const now = res && res.v ? String(res.v) : '';
  // ★もらった版を覚えます。写真の「届いたか」の聞き直し（journal送る）は、この版で使えるかを決めます
  if (now) { try { Store.setMeta('cashGasSeen', now); } catch (e) { /* 覚えられなくても進みます */ } }
  if (now === CASH_GAS_VERSION) return true;
  gasChigauShow(setCashMsg, '現金売上.gs', now, CASH_GAS_VERSION, gasNakami(res), res && res.prev);
  /* ★版が**分からない**だけのときは、読み取りは続けます。
       読み取り（mode:'read'）はドライブに何も残しません。止める理由がありません。
       版が**ちがう**ときは、これまでどおり止めます。
     ★「記録する」（写真をドライブに残す）は、分からないときも止めます。
       残す方は、古いままだと見た目で分からない食いちがいが出るためです。 */
  if (!now && 読むだけ) return true;
  return false;
}

async function onCashFile(e) {
  const file = e.target.files && e.target.files[0];
  e.target.value = '';           // 同じ写真をもう一度選べるように
  if (!file) return;

  const dateStr = ymd(state.y, state.m, state.d);
  // 撮り直したら、金額も入れ直すことになるので、記録済みの錠をはずします
  cashUnlocked = true;
  el.cashSales.readOnly = false;
  el.cashStaff.disabled = false;
  el.cashDone.classList.add('is-hidden');
  el.cashRedo.classList.add('is-hidden');
  el.cashSave.classList.remove('is-hidden');
  cashEdit.busy = true;
  // ★読み取っているあいだは、前の読み取りの数で日報に書けないようにします（ボタンを下ろして、わけを出します）
  if (JOURNAL_STORES.includes(state.storeId)) {
    el.cashToNippou.classList.add('is-hidden');
    journal書けない札(journal書けないわけ(state.storeId));
  }
  setCashWait('写真を送っています…');
  el.cashTake.classList.add('is-busy');

  try {
    const dataUrl = await cashShrink(file);
    // 送る前に、撮ったものをその場で出します（待っているあいだ何も出ないと不安なので）
    el.cashShotImg.src = dataUrl;
    el.cashShotImg.classList.remove('is-hidden');
    el.cashShotEmpty.classList.add('is-hidden');
    el.cashShot.classList.remove('is-empty');

    // ★送る前に控えます。ここから先は何秒かかかるので、
    //   途中でアプリを閉じられても、戻ってきたら続きからやり直せるようにします
    // ★写真の印も控えます。途中で切れても、サーバーで終わっていればその返事をもらえます
    const id = journalId();
    cashJobSave({ kind: 'read', store: state.storeId, date: dateStr, image: dataUrl, id,
      at: new Date().toISOString() });
    await cashReadPhoto(dataUrl, dateStr, file, id);
  } catch (err) {
    setCashMsg(String(err && err.message || err), 'warn');
    showCashPhoto();
  } finally {
    cashEdit.busy = false;
    el.cashTake.classList.remove('is-busy');
    el.cashTakeText.textContent = (cashEdit.photo || cashEdit.pending || cashEdit.photoJob) ? '📷 撮り直す' : '📷 ジャーナルを撮る';
    render();
  }
}

/**
 *  写真を送って、文字を読み取り、数を取り出します
 *
 *  ★onCashFile からも、続きからやり直すとき（cashResume）からも呼びます。
 *    最後まで行けたら控えを消します。途中で切れたら控えが残るので、
 *    次にアプリを開いたときに、もう一度ここへ入ります。
 *
 *  ★file は「いま撮った写真そのもの」です。読めなかったときに、
 *    もっときれいな画質で送り直すのに使います。
 *    続きからやり直すとき（cashResume）は、控えに小さくした写真しか
 *    残っていません。そのときは file が空で呼ばれ、送り直しはしません。
 */
/**
 * 読み終わったけれど、別の日を開いていたので渡せなかった分の置き場
 *
 *   { '店舗/2026-09-12': { res, dataUrl, ms, 店 } }
 *
 * ★その日を開いたときに出します（`renderCash`）。読んだものは捨てません。
 * ★端末の中の変数なので、アプリを閉じると消えます。そのときは
 *   いままでどおり「続きからやり直す」（`cashResume`）が拾います。
 */
const cashYomiMachi = {};

/**
 * 読み取った結果を、いま開いている日に入れます
 *
 *   返り = parseJournalCash の結果（現金の金額と、その読めぐあい）
 *
 * ★**呼ぶ前に「同じ日・同じ店舗か」を確かめてください。**
 *   この関数は確かめません。入れるだけです。
 * ★様式は引数の `店` で決めます。`state.storeId` を見てはいけません。
 *   読んでいる間に店舗を移られると、紙の様式を取りちがえます。
 */
/**
 * どれくらい読めたかを数にします
 *
 *   cash … 現金の金額が読めたか　j … 日報の5つが検算を通ったか
 *   n    … 日報に書ける数がいくつ取れたか（同点のときの決め手）
 *
 * ★送り直したものと見くらべるのと、「いまの文字」と「場所から組み直した文字」を
 *   見くらべるのと、2か所で使います。**数え方を1つにしておきます。**
 */
function cash読めた具合(店, text) {
  const c = parseCashFor(店, text || '');
  const out = { cash: c.how === 'ng' ? 0 : 1, j: 0, n: 0 };
  if (JOURNAL_STORES.includes(店)) {
    const j = parseJournalFor(店, text || '');
    out.j = j.ok ? 1 : 0;
    /* ★★**日報に入る数だけ**を数えます（2026-09-16）。
         ここは「日報に書ける数がいくつ取れたか」のつもりで書いてありましたが、
         **中身は読めた数を全部**数えていました。男性・女性・選択なしのような
         日報に入らない数まで数に入るので、**肝心のちがいが見えません。**
       ★8月6日の紙で、こう出ました。
           いまの文字 … 電子マネーが読めず、その金額が商品券に入っている（まちがい）
           組み直し   … 電子マネーも商品券も正しい。ただし選択なしを読み違えている
         どちらも11で同点になり、**まちがっている方が選ばれました。**
         日報に入る数だけで数えれば、正しい方が多くなります。 */
    const 入る = Object.keys(SEISAN_TO_NIPPOU);
    out.n = 入る.filter((k) => j.sure[k] && j.v[k] !== null && j.v[k] !== undefined).length;
  }
  return out;
}

/**
 * 「いまの文字」と「場所から組み直した文字」を、**合わせます**
 *
 * ★★片方を選ぶ形にしていましたが、**それが間違いでした**（2026-09-16、実物6日分）。
 *   8月6日の紙で、こうなりました。
 *
 *       いまの文字 … 客数は読めた。**電子マネーの金額が商品券に入っている**
 *       組み直し   … 電子マネーも商品券も正しい。**選択なしを読み違えて客数が使えない**
 *
 *   **どちらも正しい欄と、まちがった欄を持っています。**どちらを選んでも、
 *   正しく読めていた数を1つ捨てることになります。
 *
 * ★だから、**欄ごとに合わせます。**
 *
 *       どちらかで検算を通っていれば   … その数を使います
 *       両方で通っていて、数がちがえば … ★どちらも使いません（空欄）
 *
 *   ★検算を通っているというのは、**その読み方の中で紙の足し算が合った**という意味です。
 *     片方だけで通っていても、その足し算は本物です。
 *   ★食いちがったときに空欄にするのは、決まりどおりです。
 *     どちらかが間違っているので、まちがった数を入れるより空欄の方が正しい。
 */
function cashジャーナル合わせ(店, いま, 組み) {
  const a = parseJournalFor(店, いま || '');
  if (!組み) return { jr: a, 合わせた: [] };
  const b = parseJournalFor(店, 組み);
  const v = Object.assign({}, a.v);
  const sure = Object.assign({}, a.sure);
  const 合わせた = [];
  const ある = (r, k) => r.sure[k] && r.v[k] !== null && r.v[k] !== undefined;
  Object.keys(b.v).forEach((k) => {
    if (!ある(b, k)) return;
    if (!ある(a, k)) { v[k] = b.v[k]; sure[k] = true; 合わせた.push(k); return; }
    if (a.v[k] !== b.v[k]) sure[k] = false;     // ★食いちがい。どちらも使いません
  });
  /* ★そろったかどうかの決まりは、**様式ごとにちがいます。**
       ここに書き写していたせいで、こじゃれとおいでんテラスが壊れていました
       （バグるの欄の名前 `credit` のままで、こじゃれの欄は `cardId`）。
       決まりは `journalまとめ`（js/config.js）1か所だけにあります。
     ★おいでんテラスの決まりは「検算が**全部**通ること」です。
       そこで**いまの文字の検算だけ**で見ます。組み直しで落ちた検算まで混ぜると、
       いまの文字だけなら通っていた紙が、合わせたせいで止まります。
       合わせは**足すだけ**にして、減らしません。 */
  const 判 = journalまとめ(journalFormatOf(店), v, sure, a.checks || []);
  /* ★「計算で埋めた」も合わせます。**片方でだけ埋めた数が、埋めた印を失うと
       画面では『読み取れた数』に見えます。**読んだのか計算したのかは、
       ko-dai さんが数を信じるかどうかの判断材料なので、落としません。
     ★実際に落としていました。8月5日と8月10日の客数は客単価から戻した数なのに、
       「計算で埋めた」が空のまま出ていました（2026-09-16）。 */
  const 埋めた = (a.fixed || []).slice();
  (b.fixed || []).forEach((x) => { if (埋めた.indexOf(x) < 0) 埋めた.push(x); });
  return {
    jr: Object.assign({}, a, {
      v, sure, fixed: 埋めた,
      checks: (a.checks || []).concat(b.checks || []),
      ok: 判.ok,
      missing: 判.missing,
    }),
    合わせた,
  };
}

/**
 * 現金の金額は、**よく読めた方**から取ります
 *
 * ★組み直した文字は、紙の1行を1行にそろえたものです（gas/現金売上.gs）。
 *   実物で見くらべたところ、支払の欄は組み直した方が確かでした
 *   （8月3日、電子マネーの金額が商品券に入る紙。組み直すと取りちがえません）。
 * ★★それでも**入れ替えません。両方読んで、よく読めた方を使います。**
 *   組み直しは本物の写真3枚でしか見ていません。
 *   「置きかえる」にすると、うまく組めなかった日に**読めていたものまで失います。**
 * ★同じだけ読めたときは、**いまの文字**を使います。紙169枚で確かめてある方です。
 */
function cash読む文を選ぶ(店, いま, 組み) {
  if (!組み) return { text: いま || '', どちら: '' };
  const a = cash読めた具合(店, いま);
  const b = cash読めた具合(店, 組み);
  const よい = (b.cash > a.cash) || (b.cash === a.cash && b.j > a.j)
    || (b.cash === a.cash && b.j === a.j && b.n > a.n);
  return よい ? { text: 組み, どちら: '組み直し' } : { text: いま || '', どちら: '' };
}

function cashYomiApply(積) {
  const res = 積.res;
  // ★様式ごとに読みます。おいでんテラスの紙には「現金以外おつり」があり、
  //   ふつうの読み方だと、そこを現金の行と取りちがえます
  /* ★現金の金額は、よく読めた方から。日報の5つは、欄ごとに合わせます（上の説明） */
  const 選 = cash読む文を選ぶ(積.店, res.text, res.行);
  const got = parseCashFor(積.店, 選.text);
  cashEdit.ms = 積.ms;
  cashEdit.size = Math.round(積.dataUrl.length * 3 / 4 / 1024);
  cashEdit.gas = res.v || (res.via === 'worker' ? `Cloudflare（約束 ${res.w || '?'}）` : '（分かりません）');
  cashEdit.via = res.via || 'gas';
  /* ★どの読み取りで読んだか（'vision' か 'drive'）。
       落ちた先が見えないと、「効かなかった」のか「試すこと自体が失敗した」のかを
       切り分けられません（2026-09-13、それで1日つぶしました）。
     ★`cashEdit.how` は**別のもの**です（現金が読めたかどうか）。
       同じ名前にしかけたので、ここは ocrHow にしています。 */
  cashEdit.ocrHow = res.ocrHow || '';
  /* ★場所（座標）から組み直した文字。**まだ読み取りには使っていません。**
       「読み取った文字を見る」に、いまの文字と並べて出すだけです。
       本物の紙でうまく組めているかを、目で見くらべるためのものです（2026-09-16）。
     ★枚 … 今月 Cloud Vision で読んだ数（1か月1000枚の枠）。推測しないで済むように数えます。
     ★ocrMs … サーバーの中で読み取りにかかった時間。座標を足す前に押さえておくためです
              （ウェブアプリは6分で打ち切られます） */
  cashEdit.行 = res.行 || '';
  cashEdit.どちら = 選.どちら;      // '組み直し' なら、組み直した方を使いました
  cashEdit.枚 = res.枚 || 0;
  cashEdit.語数 = res.語数 || 0;
  cashEdit.ocrMs = res.ocrMs || 0;
  cashEdit.keepMs = res.keepMs || 0;
  cashEdit.keepError = res.keepError || '';
  cashEdit.聞き直した = res.聞き直した || 0;

  /* ★読み取りのついでにドライブに残せていれば（fileId）、記録のときに送るものはありません（2026-09-19）。
       Worker に預けてあれば（job）、記録のときに様子を聞いて埋めます（journal記録の写真を決める）。
       どちらでもなければ、これまでどおり「記録する」で送ります（pending）。
     ★job のときも写真は手元に持っておきます。預けた方が失敗したら、今の道で送り直すためです */
  if (res.fileId) {
    cashEdit.photo = res.fileId;
    cashEdit.photoJob = '';
    cashEdit.pending = '';
  } else {
    cashEdit.photoJob = res.job || '';
    if (cashEdit.photoJob) cashEdit.photo = '';      // 前の写真は、預けた方が残るときに置きかわります
    cashEdit.pending = 積.dataUrl;
  }
  // ★読み取った文字はそのまま持っておきます。金額が違って入ったときに、
  //   何が読めていたのかを見られるようにするためです（紙の形が変わったときの手がかり）
  cashEdit.text = res.text || '';
  el.cashOcrLink.classList.toggle('is-hidden', !cashEdit.text);
  cashEdit.ocr = got.yen;
  cashEdit.how = got.how;

  // ★同じ文字から、日報に入れる5つも読みます。
  //   検算が通らなければ使いません（現金だけの読み取りは、これまでどおり動きます）
  if (JOURNAL_STORES.includes(積.店)) {
    const 合 = cashジャーナル合わせ(積.店, res.text, res.行);
    const jr = 合.jr;
    cashEdit.合わせた = 合.合わせた;
    // ★検算が通らなくても入れます。ここを null にすると箱ごと消えてしまい、
    //   うまくいかなかったことすら分からなくなります（実際にそうなりました）
    cashEdit.j = jr.v;
    cashEdit.checks = jr.checks;
    cashEdit.sure = jr.sure || {};
    cashEdit.jok = jr.ok;
    cashEdit.jcut = !!jr.cut;
    cashEdit.jwhy = jr.ok ? ''
      : (jr.why || (jr.missing.length ? jr.missing.join('、') + ' を読み取れませんでした' : '読み取れませんでした'));
  }
  return got;
}

async function cashReadPhoto(dataUrl, dateStr, file, id) {
  /* ★★どの店舗の、どの日のために読んでいるのかを、**始めに控えます。**

       2026年9月12日、バグるで**前の日の数字が日報に書き込まれました。**
       原因はここでした。読み取りは何秒もかかり、**その間に別の日のタブを
       開けます**（2026-09-11に「タブを移っても読み取りを続ける」ようにしたので、
       なおさらです）。読み終わったとき、この関数は結果を
       **「いま開いている日」に入れて**いました。撮った日ではなく。

       ★同じことが**店舗**でも起きます。読んでいる間に別の店舗へ移ると、
         紙の様式まで取りちがえます（日計レポートを精算レポートとして読む、など）。

       ★なので、入れる直前に「まだ同じ日・同じ店舗か」を見ます。
         移っていたら**いま開いている日には入れず**、下の置き場に預けて、
         その日を開いたときに出します。**読んだものは捨てません。** */
  const 元のキー = `${state.storeId}/${dateStr}`;
  const 元の店 = state.storeId;
  cashEdit.busy = true;
  el.cashTake.classList.add('is-busy');
  await cashWakeOn();          // ★画面を消させません（消えると止まります）
  try {
    setCashWait('文字を読み取っています…');
    // ★ここでは読み取るだけで、ドライブには残しません。
    //   残すのは「記録する」を押したときです（撮っただけの写真が溜まらないように）
    const from = Date.now();
    const 店名 = getStore(元の店) ? getStore(元の店).name : 元の店;
    /* ★読み取り1回＝Cloud Vision 1枚。印（id）を付けて送り、返事が来なければ**同じ写真を送り直さず**、
         「届いたか」を聞き直します。
       ★2026-09-19（J1）から、Cloudflare（Worker）が Vision に直に頼みます（journal読む）。
         Google の入口を通らないので、夜も待たされません。だめなときは今の GAS の道に落とします。
       ★写真は、読み取りのついでに残してもらいます（Worker なら「頼み」の表に預けて job、GAS なら fileId）。
         残せなければ、これまでどおり「記録する」で送ります */
    let res = await journal読む({ id: id || journalId(), store: 元の店, storeName: 店名, date: dateStr, image: dataUrl });
    if (!res.ok) throw new Error(res.error || '送れませんでした');

    // ★Apps Script の貼り直しが済んでいるか、ここで見ます（GAS の道を通ったときだけ。Worker の約束は w で見ます）。
    //   古いままだと、撮っただけでドライブに写真が残ってしまうなど、
    //   見た目では分からない食いちがいが出るためです
    if (res.via !== 'worker' && !cashGasOk(res, true)) return;      // 読むだけ（ドライブには残しません）

    // ★★`state.storeId` ではなく `元の店` です。読んでいる間に店舗を移られると、
    //   紙の様式を取りちがえます（日計レポートを精算レポートとして読む、など）
    const 読めた具合 = (text) => cash読めた具合(元の店, text);

    // ★小さくして送ったせいで読み取れなかったのかもしれません。
    //   そのときだけ、元の画質でもう一度送り直します（普段は1回で終わります）
    // ★file がないのは、続きからやり直しているときです。控えには小さくした
    //   写真しか残っていないので、送り直しても同じ結果にしかなりません。
    //   ここで file を見ずに送り直そうとして、画面に
    //   「file is not defined」と出していました（2026-09-05 に直しました）
    // ★2026-09-13、送り直す場面を増やしました。
    //   それまでは**現金の金額が読めなかったときだけ**でした。ところが
    //   こじゃれのように日報の5つも読む店では、現金は読めているのに
    //   **検算が合わない**（＝どこかを読みまちがえている）ことの方が多く、
    //   その場合は1回も送り直さずに、手入力に落ちていました。
    //   アプリは「合っていない」と分かっているのだから、もう一度撮り直さずに、
    //   きれいな画質で送り直してから聞くべきです。
    const 前 = 読めた具合(res.text);
    const 日報も読む = JOURNAL_STORES.includes(元の店);
    if (file && !res.ocrError && (!前.cash || (日報も読む && !前.j))) {
      setCashWait('もう一度、きれいな写真で読み取っています…');
      const big = await cashShrink(file, CASH_PHOTO_Q_RETRY);
      const res2 = await journal読む({ id: journalId(), store: 元の店, storeName: 店名, date: dateStr, image: big });
      // ★**よくなったときだけ**入れかえます。
      //   ここを「2回目を使う」にすると、1回目で読めていた日に
      //   2回目が外して、読めていたものを失います
      if (res2.ok) {
        const 後 = 読めた具合(res2.text);
        const よい = 後.cash > 前.cash || 後.j > 前.j
          || (後.cash === 前.cash && 後.j === 前.j && 後.n > 前.n);
        if (よい) { res = res2; dataUrl = big; }
        /* ★ドライブに残るのは**2回目の写真**です（同じ名前で置きかわるため。Worker の頼みも、
             同じ店・同じ日の古い頼みは捨てられます）。使う文字が1回目でも、写真は2回目のものにします。
           ★2回目を預けられなかった（大きすぎる など）ときは、1回目の頼み（job）が残るので、それを使います。
             GAS の道で2回目を残せなかったときは空にして、「記録する」でこれまでどおり送ります */
        const 写真の行き先 = res2.fileId ? { fileId: res2.fileId, job: '' }
          : res2.job ? { fileId: '', job: res2.job }
            : { fileId: '', job: res.job || '' };
        res = { ...res, ...写真の行き先, keepError: res2.keepError || '', keepMs: res2.keepMs || 0 };
      }
    }
    /* ★★入れる直前に、まだ同じ日・同じ店舗かを見ます（上の説明のとおり）。
         移っていたら、いま開いている日には**入れません。**
         置き場に預けて、その日を開いたときに出します。 */
    if (cashEdit.key !== 元のキー) {
      cashYomiMachi[元のキー] = { res, dataUrl, ms: Date.now() - from, 店: 元の店 };
      const 名 = getStore(元の店) ? getStore(元の店).name : 元の店;
      setCashMsg(`${名}　${dateStr} の読み取りが終わりました。`
        + 'その日を開くと出ます（今開いている日には入れていません）', 'ok');
      cashJobClear();
      return;
    }
    const got = cashYomiApply({ res, dataUrl, ms: Date.now() - from, 店: 元の店 });

    if (res.ocrError) {
      setCashMsg(`金額を読み取れませんでした。手で入れてください（${res.ocrError}）`, 'warn');
      return;
    }

    if (got.how === 'read') {
      el.cashSales.value = cashText(got.yen);
      // ★かかった時間と写真の大きさも出します。遅いと感じたときに、
      //   どこに時間がかかっているのかを、開かずにそのまま伝えられるようにするためです
      setCashMsg(`読み取りました：${cashText(got.yen)}円${cashHowLong()}`
        + '　紙と見くらべて、違っていれば直してください', 'ok');
    } else if (got.how === 'none') {
      el.cashSales.value = '0';
      setCashMsg('現金の行が見当たりませんでした。現金の会計がなかった日は 0円 です。'
        + '紙に現金の行があるのに 0円 になっているときは、手で直してください', 'warn');
    } else {
      setCashMsg('金額を読み取れませんでした。金額は手で入れてください。'
        + '下の「読み取った文字を見る」を送っていただければ、読み方を直します', 'warn');
    }
    cashJobClear();          // ここまで来たら、やり直す必要はありません
  } catch (err) {
    // ★控えは消しません。通信が切れただけなら、次に開いたときに続きからやり直します
    setCashMsg(String(err && err.message || err)
      + '　アプリを開き直すと、続きからやり直します', 'warn');
    showCashPhoto();
  } finally {
    cashWakeOff();
    cashEdit.busy = false;
    el.cashTake.classList.remove('is-busy');
    el.cashTakeText.textContent = (cashEdit.photo || cashEdit.pending || cashEdit.photoJob) ? '📷 撮り直す' : '📷 ジャーナルを撮る';
    // ★描き直します。ここが抜けていたため「日報に入れる」が古いままで、
    //   前の日に読んだ数字が次の日にも出ていました。
    //   金額欄と伝えごとは日が変わったときにしか触らないので、上書きされません
    render();
  }
}

/** 記録に残っている写真を出す（他の端末で撮ったものも見られます） */
async function showCashPhoto() {
  const id = cashEdit.photo;
  // ★中身が届くまで、写真の枠は出しません。
  //   src が空のまま出すと、割れた写真の絵が出てしまいます
  el.cashShotImg.classList.add('is-hidden');
  el.cashShotImg.removeAttribute('src');
  el.cashShotEmpty.classList.remove('is-hidden');
  el.cashShot.classList.add('is-empty');
  journal写真の手(null);
  if (!id) {
    // ★Cloudflare に預けて、まだドライブの ID が分からない写真（2026-09-19・J1）
    if (cashEdit.photoJob) { await journal写真を待つ(); return; }
    el.cashShotEmpty.textContent = 'まだ撮っていません';
    return;
  }

  el.cashShotEmpty.textContent = '写真を読み込んでいます…';
  const res = await Sync.ask('journalImage', { fileId: id });
  if (cashEdit.photo !== id) return;   // 待っているあいだに日を移った
  if (res.ok && res.image) {
    el.cashShotImg.src = `data:${res.type || 'image/jpeg'};base64,${res.image}`;
    el.cashShotImg.classList.remove('is-hidden');
    el.cashShotEmpty.classList.add('is-hidden');
    el.cashShot.classList.remove('is-empty');
  } else {
    el.cashShotEmpty.textContent = '写真を出せませんでした';
  }
}

/**
 * Cloudflare に預けた写真の様子を聞いて、済んでいれば記録を埋めて写真を出します（2026-09-19・J1）
 *
 * ★預けた写真は、Cloudflare が裏で GAS を起こしてドライブに残します。夜は数十秒かかることがあり、
 *   起こせなかった分は5分ごとの写しのついでに拾われます。
 * ★受け付けから10分たっても済んでいない・失敗・捨てた・ない → 「もう一度残す」を出します。
 */
async function journal写真を待つ() {
  const job = cashEdit.photoJob;
  const 店 = state.storeId;
  const 日 = ymd(state.y, state.m, state.d);
  el.cashShotEmpty.textContent = '写真を確かめています…';
  const st = await journalJobを聞く(job);
  if (cashEdit.photoJob !== job || cashEdit.key !== `${店}/${日}`) return;   // 待っているあいだに日を移った
  if (st.state === '済み' && st.fileId) {
    cashEdit.photo = st.fileId;
    cashEdit.photoJob = '';
    journal記録の写真を埋める(店, 日, job, st.fileId);
    showCashPhoto();
    return;
  }
  const 分 = st.at ? Math.max(0, Math.round((Date.now() - Date.parse(st.at)) / 60000)) : null;
  const 待つ = (st.state === '受け付け' || st.state === 'つかんだ') && !(分 !== null && 分 >= 10);
  if (st.届かず) {
    el.cashShotEmpty.textContent = '写真の様子を確かめられませんでした（開き直すと、もう一度確かめます）';
    return;
  }
  if (待つ) {
    el.cashShotEmpty.textContent = `写真をドライブに残しているところです${分 !== null ? `（${分}分前に受け付け）` : ''}`;
    return;
  }
  el.cashShotEmpty.textContent = `★写真をまだドライブに残せていません${st.error ? `（${st.error}）` : ''}`;
  journal写真の手(() => journal写真を残し直す(job));
}

/**
 * 写真の枠の下の「もう一度残す」ボタン（null なら消します）
 *
 * ★写真の枠（#cashShot）はボタンなので、中にボタンを入れられません。すぐ下に並べます。
 */
function journal写真の手(押したら) {
  let b = document.getElementById('cashPhotoRetry');
  if (!押したら) { if (b) b.remove(); return; }
  if (!b) {
    b = document.createElement('button');
    b.type = 'button';
    b.id = 'cashPhotoRetry';
    b.className = 'btn';
    b.style.cssText = 'margin:6px 0 0;font-size:14px';
    if (el.cashShot && el.cashShot.parentNode) el.cashShot.parentNode.insertBefore(b, el.cashShot.nextSibling);
  }
  b.textContent = 'もう一度残す';
  b.disabled = false;
  b.onclick = 押したら;
}

/**
 * 「もう一度残す」
 *
 * ★手元に写真があれば、今の GAS の道（save）で送ります。
 * ★なければ（開き直したあと）、Cloudflare に預けた写真を「受け付け」に戻してもらいます（retry）。
 *   預け先にも写真がなければ（済んで消えた・3日たった）、撮り直してもらいます。
 */
async function journal写真を残し直す(job) {
  const b = document.getElementById('cashPhotoRetry');
  if (b) b.disabled = true;
  const 店 = state.storeId;
  const 日 = ymd(state.y, state.m, state.d);
  if (cashEdit.pending) {
    el.cashShotEmpty.textContent = '写真を残しています…';
    const res = await journal送る({
      mode: 'save', id: journalId(), store: 店, storeName: getStore(店).name, date: 日, image: cashEdit.pending,
    }, ASK_上限.残す);
    if (cashEdit.key !== `${店}/${日}`) return;
    if (res.ok && res.fileId && cashGasOk(res)) {
      cashEdit.photo = res.fileId;
      cashEdit.photoJob = '';
      cashEdit.pending = '';
      journal記録の写真を埋める(店, 日, job, res.fileId);
      showCashPhoto();
      return;
    }
    el.cashShotEmpty.textContent = `★写真を残せませんでした（${res.error || '通信できません'}）`;
    if (b) b.disabled = false;
    return;
  }
  const r = await journalJobを聞く(job, true);
  if (cashEdit.key !== `${店}/${日}`) return;
  if (r.code === 'no_photo') {
    el.cashShotEmpty.textContent = '★写真がもう残っていません。お手数ですが、撮り直してください';
    journal写真の手(null);
    return;
  }
  if (r.届かず || !r.ok) {
    el.cashShotEmpty.textContent = `★頼めませんでした（${r.error || '通信できません'}）`;
    if (b) b.disabled = false;
    return;
  }
  el.cashShotEmpty.textContent = 'もう一度残すよう頼みました。少しあとで開き直すと出ます';
  journal写真の手(null);
}

/** かかった時間と写真の大きさ（「（4.2秒・310KB）」の形） */
function cashHowLong() {
  const bits = [];
  if (cashEdit.ms) bits.push(`${(cashEdit.ms / 1000).toFixed(1)}秒`);
  if (cashEdit.size) bits.push(`${cashEdit.size}KB`);
  return bits.length ? `（${bits.join('・')}）` : '';
}

/** 読み取った文字を出す */
function openOcrText() {
  const how = [
    cashEdit.ms ? `読み取り ${(cashEdit.ms / 1000).toFixed(1)}秒` : '',
    cashEdit.saveMs ? `記録 ${(cashEdit.saveMs / 1000).toFixed(1)}秒` : '',
    cashEdit.size ? `写真 ${cashEdit.size}KB` : '',
    cashEdit.gas ? `サーバー ${cashEdit.gas}` : '',
    // ★どの読み取りで読んだか。「直したのに効いていない」を見分けるためです
    cashEdit.ocrHow === 'vision' ? '読み取り Vision' : '',
    cashEdit.ocrHow === 'drive' ? '★読み取り ドライブ（Visionが使われていません）' : '',
    // ★どの道で読んだか（2026-09-19・J1）。Cloudflare なら Google の入口を通っていません
    cashEdit.via === 'worker' ? '読み取り Cloudflare から' : '',
    cashEdit.via === 'worker+gas' ? '★Cloudflare の読み取りが空だったので、ドライブで読み直しました' : '',
    cashEdit.photoJob ? '写真は Cloudflare に預けて、ドライブに残しているところです' : '',
    cashEdit.ocrMs ? `サーバーの中 ${(cashEdit.ocrMs / 1000).toFixed(1)}秒` : '',
    // ★読み取りのついでに写真を残した時間と、「届いたか」を聞き直した回数（2026-09-19）
    cashEdit.keepMs ? `写真を残す ${(cashEdit.keepMs / 1000).toFixed(1)}秒（読み取りのついで）` : '',
    cashEdit.keepError ? `★写真を残せませんでした（${cashEdit.keepError}）。記録するときに送ります` : '',
    cashEdit.聞き直した ? `★届いたかを ${cashEdit.聞き直した}回 聞き直しました` : '',
    cashEdit.枚 ? `今月 ${cashEdit.枚}枚目（1か月1000枚まで）` : '',
    cashEdit.どちら ? '★現金は組み直した方から' : '',
    (cashEdit.合わせた || []).length
      ? `★組み直した方から取った欄：${cashEdit.合わせた.map((k) => (JOURNAL_FIELDS.find((f) => f.key === k) || {}).name || k).join('・')}`
      : '',
  ].filter(Boolean).join('　');
  /* ★下に「場所から組み直した文字」を並べます。**まだ読み取りには使っていません。**
       本物の紙でうまく組めているかを見くらべるためです。
       うまく組めていれば、紙のとおり「名前　件数　金額」が1行に並んでいるはずです。 */
  const 組み = cashEdit.行
    ? `\n\n────────────────\n★場所から組み直した文字（${cashEdit.語数}語）`
      + `　${cashEdit.どちら ? '※こちらを使いました' : '※今回はこちらを使っていません'}`
      + '\n────────────────\n' + cashEdit.行
    : '';
  // ★この端末で日報に書いたときにかかった時間（直近）。「遅い」と言われたとき、ここを送ってもらいます
  const 秒 = journal秒の文();
  const 時間 = 秒 ? `\n\n────────────────\n★この端末で日報に書いた時間（直近）\n────────────────\n${秒}` : '';
  el.ocrText.textContent = (how ? `（${how}）\n\n` : '')
    + (cashEdit.text || '（何も読み取れませんでした）') + 組み + 時間;
  el.ocrCopy.textContent = 'コピーする';
  el.ocrModal.classList.remove('is-hidden');
}

async function copyOcrText() {
  try {
    // ★組み直した方も一緒にコピーします（送っていただくとき、片方だけだと見くらべられません）
    await navigator.clipboard.writeText(
      (cashEdit.text || '')
      + (cashEdit.行 ? '\n\n──── 場所から組み直した文字 ────\n' + cashEdit.行 : '')
    );
    el.ocrCopy.textContent = 'コピーしました';
  } catch (e) {
    el.ocrCopy.textContent = 'コピーできませんでした';
  }
}

function openShot() {
  const src = el.cashShotImg.getAttribute('src');
  if (!src) return;
  el.shotBig.src = src;
  el.shotModal.classList.remove('is-hidden');
}

/* -------- 記録する -------- */
async function saveCash() {
  const dateStr = ymd(state.y, state.m, state.d);
  const 記録する店 = state.storeId;
  const 開いた鍵 = cashEdit.key;
  // ★写真を待っている間に別の日・別の店を開いたら、その画面の中身を、この日の記録に入れません（2026-11-02）
  const 移った = () => {
    if (cashEdit.key === 開いた鍵 && state.storeId === 記録する店) return false;
    setCashMsg('記録の途中で別の画面を開いたので、記録をやめました。もう一度押してください', 'warn');
    return true;
  };
  const sales = cashYen(el.cashSales.value);

  if (sales === null) {
    setCashMsg('現金売上を入れてください', 'warn');
    return false;
  }
  // ★誰が記録したかを残します。あとで金額が合わないときに、
  //   その日の紙を出した人に聞けるようにするためです
  const by = el.cashStaff.value;
  if (!by) {
    setCashMsg('担当者を選んでください', 'warn');
    el.cashStaff.focus();
    return false;
  }

  // ★Cloudflare に預けた写真なら、様子を聞いて写真の欄を決めます（送り直しません。2026-09-19・J1）
  if (cashEdit.photoJob) await journal記録の写真を決める();
  if (移った()) return false;

  // ★写真をドライブに残すのは、ここ（記録するを押したとき）です。
  //   同じ日の古い写真はサーバー側でゴミ箱に入るので、残るのは最後の1枚だけです
  if (cashEdit.pending) {
    el.cashSave.disabled = true;
    const before = el.cashSave.textContent;
    el.cashSave.textContent = '写真を残しています…';
    const from = Date.now();
    /* ★ここを通るのは、読み取りのついでに残せなかったときだけです（2026-09-19 から）。
       ★写真を残すのも、同じ写真を送り直しません。印を付けて送り、返事が来なければ
         「届いたか」を聞き直します（journal送る）。重ねて送ると
         「古いのをゴミ箱へ入れて、新しく作る」が2つ同時に走るためです。
       ★残せなかったと出たら、ko-dai さんが「記録する」をもう一度押せば済みます。 */
    const res = await journal送る({
      mode: 'save',
      id: journalId(),
      store: state.storeId,
      // フォルダの名前に使うので、店舗の名前も送ります
      storeName: getStore(state.storeId).name,
      date: dateStr,
      image: cashEdit.pending,
    }, ASK_上限.残す);
    el.cashSave.disabled = false;
    el.cashSave.textContent = before;
    cashEdit.saveMs = Date.now() - from;

    if (移った()) return false;
    if (res.ok && !cashGasOk(res)) return false;

    if (!res.ok || !res.fileId) {
      // 写真を残せていないのに記録してしまうと、あとで見返せません
      setCashMsg(`写真を残せませんでした（${res.error || '通信できません'}）。`
        + `もう一度「${JOURNAL_STORES.includes(state.storeId) ? 'ジャーナルの5つを日報に書く' : '記録する'}」を押してください`, 'warn');
      return false;
    }
    cashEdit.photo = res.fileId;
    cashEdit.pending = '';
  }

  const now = new Date().toISOString();

  Store.setItem(記録する店, dateStr, CASH_ITEM, {
    done: true,
    value: {
      sales, photo: cashEdit.photo || '', ocr: cashEdit.ocr, at: now, by,
      // ★Cloudflare に預けて、まだドライブの ID が分かっていない写真の印。見るときに埋めます（journal写真を待つ）
      photoJob: cashEdit.photo ? '' : (cashEdit.photoJob || ''),
      // ジャーナルから読めた5つと、手で入れた引き算の分。日報へはここから書きます
      j: cashSureValues(),
      m: cashEdit.m && Object.keys(cashEdit.m).length ? cashEdit.m : null,
      // ★紙を見て手で直した数（日報の行の名前で）。読み取りの j とは分けて残します。
      //   あとで「読んだ数か、人が直した数か」を見分けられるようにするためです
      h: journal手あり() ? { ...cashEdit.手 } : null,
    },
  });
  cashUnlocked = false;
  setCashMsg(cashEdit.saveMs
    ? `記録しました（写真を残すのに ${(cashEdit.saveMs / 1000).toFixed(1)}秒）`
    : (!cashEdit.photo && cashEdit.photoJob ? '記録しました（写真はドライブに残しているところです）' : ''),
  (cashEdit.saveMs || cashEdit.photoJob) ? 'ok' : '');
  render();
  return true;
}

/* -------- 1週間分（月〜日） -------- */

function renderCashWeek() {
  const start = cashWeekNow();

  el.cashWeekLabel.textContent = cashWeekLabel(start);
  el.cashWeekList.innerHTML = '';

  const todayStr = ymd(TODAY.y, TODAY.m, TODAY.d);
  cashWeekDays(start).forEach((dateStr) => {
    const [y, m, d] = dateStr.split('-').map(Number);
    const dow = new Date(y, m - 1, d).getDay();
    const cash = cashOf(state.storeId, dateStr);
    const shut = Closed.isClosed(state.storeId, y, m, d);

    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'cash-day'
      + (dateStr === todayStr ? ' is-today' : '')
      + (shut ? ' is-closed' : '')
      + (!cash && !shut && dateStr <= todayStr ? ' is-yet' : '');
    row.innerHTML =
      `<span class="cash-day__date">${m}/${d}</span>`
      + `<span class="cash-day__dow">${DOW[dow]}</span>`
      + `<span class="cash-day__yen">${
        cash ? `${cashText(cash.sales)}円` : shut ? '定休日' : dateStr > todayStr ? '' : 'まだ'
      }${journal過不足の印(journal過不足(state.storeId, dateStr))}</span>`
      + (cash && cash.photo ? '<span class="cash-day__photo">📷</span>' : '<span class="cash-day__photo"></span>');
    row.addEventListener('click', () => {
      state.y = y; state.m = m; state.d = d;
      cashTab = 'day';
      writeHash();
      render();
    });
    el.cashWeekList.appendChild(row);
  });

  // まだ撮っていない日があれば知らせます（一覧の合計が足りないことに気づけるように）
  const { miss } = cashWeekTotal(start);
  el.cashWeekMiss.classList.toggle('is-hidden', !miss.length);
  el.cashWeekMiss.textContent = miss.length
    ? `まだ撮っていない日があります：${miss.join('・')}` : '';
}

/** 週を送る（n = -1 前の週 / +1 次の週 / 0 今週） */
function moveCashWeek(n) {
  cashWeek = n === 0
    ? cashWeekStart(TODAY.y, TODAY.m, TODAY.d)
    : cashWeekShift(cashWeekNow(), n);
  render();
}

/** 記録し直す（押しまちがえたとき） */
function redoCash() {
  cashUnlocked = true;
  render();
  el.cashSales.focus();
}



/* -------- その月の一覧（探すためのもの） -------- */
function renderCashList() {
  const ym = `${state.y}-${pad2(state.m)}`;
  const month = Store.getMonth(state.storeId, ym) || {};
  const last = new Date(state.y, state.m, 0).getDate();

  el.cashList.innerHTML = '';
  let total = 0;
  let days = 0;

  for (let d = last; d >= 1; d--) {
    const dateStr = ymd(state.y, state.m, d);
    const rec = month[pad2(d)] || month[String(d)] || null;
    const v = rec && rec.items && rec.items[CASH_ITEM] && rec.items[CASH_ITEM].value;
    const cash = v && typeof v === 'object' ? v : null;
    if (!cash) continue;

    days += 1;
    total += Number(cash.sales) || 0;

    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'cash-item';
    row.innerHTML =
      `<span class="cash-item__date">${state.m}/${d}（${DOW[new Date(state.y, state.m - 1, d).getDay()]}）</span>`
      + `<span class="cash-item__yen">${cashText(cash.sales)}円${journal過不足の印(journal過不足(state.storeId, dateStr))}</span>`
      + (cash.photo ? '<span class="cash-item__photo">📷</span>' : '<span class="cash-item__photo"></span>');
    row.addEventListener('click', () => {
      state.d = d;
      writeHash();
      render();
    });
    el.cashList.appendChild(row);
  }

  el.cashMonthTitle.textContent = `${state.m}月の現金売上`;
  el.cashMonthSum.textContent = days ? `${days}日分　合計 ${cashText(total)}円` : '';

  if (!days) {
    const p = document.createElement('p');
    p.className = 'cash-empty';
    p.textContent = 'この月は、まだ1日も記録がありません。';
    el.cashList.appendChild(p);
  }
  journalちがう日を出す();
}


/* ============================================================
 *  アルバイトの教育（教育マニュアル）
 *
 *  一覧 … 教育中の人が、進み具合つきで並びます
 *  中身 … 1人を押すと、大カテゴリーごとの項目が出ます（クローズと同じ形）
 *
 *  ★全部にチェックが入った人は、一覧から「終わった人」へ移ります。
 *    記録は消さないので、あとから見返せます。
 *  ★名前を足すのに管理用PINは要りません（各店舗で入れるものなので）。
 * ============================================================ */

/** いま中身を開いている人の id（空なら一覧） */
let trainPerson = '';
/** 「終わった人」を開いているか */
let trainDoneOpen = false;

/** 一度だけ持ってくれば済むので、やった人を覚えておきます */
const trainCarried = new Set();

/**
 * その人の教育の記録（★人ごとに1行です。config.js の trainDayKey を見てください）
 *
 * 昔は1店舗を1行にまとめていたので、そこに入っているものがあれば
 * 一度だけ人ごとの行へ持ってきます。元の行は消しません。
 */
function trainItems(storeId, personId) {
  const items = Store.getDay(storeId, trainDayKey(personId)).items || {};
  const mark = `${storeId}/${personId}`;
  if (Object.keys(items).length || trainCarried.has(mark)) return items;

  trainCarried.add(mark);
  const old = Store.getDay(storeId, TRAIN_KEY).items || {};
  const head = `${personId}::`;
  let moved = 0;
  Object.keys(old).forEach((k) => {
    if (!k.startsWith(head)) return;
    Store.setItem(storeId, trainDayKey(personId), k.slice(head.length), old[k]);
    moved++;
  });
  if (!moved) return items;
  return Store.getDay(storeId, trainDayKey(personId)).items || {};
}

/** その人が終えた項目の数 */
function trainDoneCount(personId) {
  const items = trainItems(state.storeId, personId);
  return getTraining(state.storeId)
    .flatMap((sec) => sec.items)
    .filter((it) => (items[it.id] || {}).done)
    .length;
}

function renderTrain() {
  const people = Trainees.list(state.storeId);
  const total = trainTotal(state.storeId);
  const manual = trainManual(state.storeId);

  // 開いていた人が一覧から消えていたら、一覧に戻します
  if (trainPerson && !people.some((p) => p.id === trainPerson)) trainPerson = '';
  // マニュアルのない店舗に移ったら、閉じます
  if (trainManualOpen && !manual) trainManualOpen = false;

  el.trainList.classList.toggle('is-hidden', !!trainPerson || trainManualOpen);
  el.trainOne.classList.toggle('is-hidden', !trainPerson || trainManualOpen);

  // ★マニュアルは中身が変わらないので、1回だけ作って、あとは出し入れだけします
  if (trainManualOpen && trainManualDrawn !== manual.id) {
    renderTrainManual(manual);
    trainManualDrawn = manual.id;
  }
  if (trainManualBox) trainManualBox.classList.toggle('is-hidden', !trainManualOpen);
  if (trainManualOpen) return;

  if (trainPerson) renderTrainOne(trainPerson, total);
  else renderTrainList(people, total);
  renderTrainManualButton(manual);
}

/* -------- 人の一覧 -------- */
function renderTrainList(people, total) {
  const going = [];
  const done = [];
  people.forEach((p) => {
    // ★人の名前は p.n です。数を n に入れると名前が消えるので、別の名前で持ちます
    const count = trainDoneCount(p.id);
    (total > 0 && count >= total ? done : going).push({ ...p, count });
  });

  el.trainCount.textContent = going.length ? `${going.length}人` : '';
  el.trainPeople.innerHTML = '';

  if (!going.length) {
    const none = document.createElement('p');
    none.className = 'cash-empty';
    none.textContent = people.length
      ? '教育中の人はいません。'
      : 'まだ誰も登録されていません。下から名前を足してください。';
    el.trainPeople.appendChild(none);
  }
  going.forEach((p) => el.trainPeople.appendChild(trainPersonRow(p, total, false)));

  el.trainDoneLabel.textContent = `終わった人（${done.length}人）`;
  el.trainDoneMark.textContent = trainDoneOpen ? '−' : '＋';
  el.trainDonePeople.classList.toggle('is-hidden', !trainDoneOpen);
  el.trainDonePeople.innerHTML = '';
  if (trainDoneOpen) {
    if (!done.length) {
      const none = document.createElement('p');
      none.className = 'cash-empty';
      none.textContent = 'まだいません。';
      el.trainDonePeople.appendChild(none);
    }
    done.forEach((p) => el.trainDonePeople.appendChild(trainPersonRow(p, total, true)));
  }
}

function trainPersonRow(p, total, isDone) {
  const row = document.createElement('button');
  row.type = 'button';
  row.className = 'train-person' + (isDone ? ' is-done' : '');
  const rate = total ? Math.round((p.count / total) * 100) : 0;

  // ★名前は textContent で入れます（記号が入っても画面が壊れないように）
  const name = document.createElement('span');
  name.className = 'train-person__name';
  name.textContent = p.n;
  row.appendChild(name);

  const bar = document.createElement('span');
  bar.className = 'train-person__bar';
  const fill = document.createElement('span');
  fill.className = 'train-person__fill';
  fill.style.width = `${rate}%`;
  bar.appendChild(fill);
  row.appendChild(bar);

  const num = document.createElement('span');
  num.className = 'train-person__num';
  num.textContent = isDone ? '✓ 終わり' : `${p.count} / ${total}`;
  row.appendChild(num);

  row.addEventListener('click', () => { trainPerson = p.id; render(); });
  return row;
}

/* -------- 1人分の中身 -------- */
function renderTrainOne(personId, total) {
  const person = Trainees.list(state.storeId).find((p) => p.id === personId);
  if (!person) { trainPerson = ''; return; }

  const items = trainItems(state.storeId, personId);
  const done = trainDoneCount(personId);

  el.trainOneName.textContent = person.n;
  el.trainOneBar.style.width = total ? `${Math.round((done / total) * 100)}%` : '0%';
  el.trainOneCount.textContent = total
    ? (done >= total ? `${done} / ${total}　✓ 教育が終わりました` : `${done} / ${total}`)
    : '項目がまだありません。';

  el.trainSections.innerHTML = '';
  getTraining(state.storeId).forEach((sec) => {
    const card = document.createElement('div');
    card.className = 'cash-box';

    const head = document.createElement('div');
    head.className = 'cash-box__head';
    const title = document.createElement('h2');
    title.className = 'cash-box__title';
    title.textContent = sec.title;
    head.appendChild(title);
    const n = document.createElement('span');
    n.className = 'cash-box__date';
    const secDone = sec.items.filter((it) => (items[it.id] || {}).done).length;
    n.textContent = `${secDone} / ${sec.items.length}`;
    head.appendChild(n);
    card.appendChild(head);

    sec.items.forEach((it) => card.appendChild(trainItemRow(personId, it, items)));
    el.trainSections.appendChild(card);
  });
}

function trainItemRow(personId, item, items) {
  const on = !!(items[item.id] && items[item.id].done);

  const row = document.createElement('button');
  row.type = 'button';
  row.className = 'train-item' + (on ? ' is-on' : '');
  row.setAttribute('aria-pressed', on ? 'true' : 'false');

  const box = document.createElement('span');
  box.className = 'train-item__box';
  box.textContent = on ? '✓' : '';
  row.appendChild(box);

  const body = document.createElement('span');
  body.className = 'train-item__body';
  const label = document.createElement('span');
  label.className = 'train-item__label';
  label.textContent = item.label;
  body.appendChild(label);
  if (item.hint) {
    const hint = document.createElement('span');
    hint.className = 'train-item__hint';
    hint.textContent = item.hint;
    body.appendChild(hint);
  }
  row.appendChild(body);

  row.addEventListener('click', () => {
    Store.setItem(state.storeId, trainDayKey(personId), item.id, { done: !on });
    render();
  });
  return row;
}

/**
 * その人を一覧から消す
 *
 * ★消すのは名前だけです。それまでのチェックはサーバーに残っていますが、
 *   同じ名前をもう一度足すと**別の人**として始まります（進み具合は最初から）。
 *   まちがえて消したときのために、そこも先に伝えておきます。
 */
async function removeTrainee() {
  const person = Trainees.list(state.storeId).find((p) => p.id === trainPerson);
  if (!person) return;

  const ok = await askConfirm({
    item: person.n,
    message: 'この人を教育の一覧から消します。'
      + 'もう一度足したときは、進み具合は最初からになります。',
    okLabel: '消す',
    danger: true,
  });
  if (!ok) return;

  Trainees.remove(state.storeId, person.id);
  trainPerson = '';
  render();
}

/* -------- 名前を足す・直す -------- */
function addTrainee() {
  const name = el.trainNewName.value.trim();
  if (!name) {
    el.trainAddMsg.textContent = '名前を入れてください。';
    return;
  }
  const made = Trainees.add(state.storeId, name);
  el.trainAddMsg.textContent = made ? '' : 'その名前は、もう入っています。';
  if (made) el.trainNewName.value = '';
  render();
}

/* ------------------------------------------------------------
 *  店舗のマニュアル（紙のマニュアルを、そのまま読めるようにした画面）
 *
 *  教育ページの一番上に「📕 ホールマニュアル」のボタンが出ます。
 *  中身は js/config.js の TRAIN_MANUALS です（行の種類の表もそちらにあります）。
 *
 *  ★index.html と css/style.css には1文字も触っていません（本部のファイルです）。
 *    置き場も見た目も、この下で作って差し込みます。面接マニュアル（js/interview.js）が
 *    画面を足さずにパネルで出しているのと同じ考え方です。
 *
 *  ★文字は全て textContent で入れます（innerHTML を使わない）。
 *    マニュアルの文に <b> のような字が入っても、そのまま字として出すためです。
 * ---------------------------------------------------------- */

/** マニュアルを開いているか（開いた人の端末の中だけ。記録しません） */
let trainManualOpen = false;
/** 1回だけ作るもの */
let trainManualBox = null;
let trainManualBtnBox = null;
/** いま中身を作ってあるマニュアル（作り直しを1回で済ませるための印） */
let trainManualDrawn = '';
/** 目次から飛ぶ先（節のタイトル → その節の箱） */
const trainManualAnchors = new Map();

/**
 * この画面の見た目。css/style.css は本部のファイルなので、ここから1回だけ差し込みます
 */
function trainManualStyle() {
  if (document.getElementById('trainManualStyle')) return;
  const st = document.createElement('style');
  st.id = 'trainManualStyle';
  st.textContent = `
.tman {
  --tman-ink:#3a2c20; --tman-chap:#ece7dd; --tman-num:#4a3526; --tman-num-fg:#ffffff;
  --tman-pink:#e2a2b4; --tman-rule:#6b5444;
  --tman-key-bg:#c0352b; --tman-key-fg:#ffffff; --tman-key-body:#fbeeee; --tman-key-text:#b4352b;
  --tman-say-bg:#fdf5cf; --tman-say-line:#e3d28a; --tman-say-text:#3a2c20;
  --tman-staff-bg:#dce8f2; --tman-staff-line:#a9c4da; --tman-staff-text:#1c3a52; --tman-staff-tag:#2b6ca3;
  --tman-warn:#cc2a24; --tman-box-line:#d9534f;
  --tman-cell:#d8d2c8; --tman-cell-head:#f3efe8;
}
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) .tman {
  --tman-ink:#e7e9ec; --tman-chap:#2e2a25; --tman-num:#6b5444;
  --tman-pink:#b4788a; --tman-rule:#6b5444;
  --tman-key-bg:#a8352b; --tman-key-body:#3a2422; --tman-key-text:#f0a8a0;
  --tman-say-bg:#3a3523; --tman-say-line:#6b6233; --tman-say-text:#f3ead0;
  --tman-staff-bg:#22323f; --tman-staff-line:#3d5f78; --tman-staff-text:#d6e7f4; --tman-staff-tag:#7fb6e0;
  --tman-warn:#ff8f85; --tman-box-line:#a8554f;
  --tman-cell:#3b4048; --tman-cell-head:#2a2e34;
} }
:root[data-theme="dark"] .tman {
  --tman-ink:#e7e9ec; --tman-chap:#2e2a25; --tman-num:#6b5444;
  --tman-pink:#b4788a; --tman-rule:#6b5444;
  --tman-key-bg:#a8352b; --tman-key-body:#3a2422; --tman-key-text:#f0a8a0;
  --tman-say-bg:#3a3523; --tman-say-line:#6b6233; --tman-say-text:#f3ead0;
  --tman-staff-bg:#22323f; --tman-staff-line:#3d5f78; --tman-staff-text:#d6e7f4; --tman-staff-tag:#7fb6e0;
  --tman-warn:#ff8f85; --tman-box-line:#a8554f;
  --tman-cell:#3b4048; --tman-cell-head:#2a2e34;
}
.tman { line-height:1.6; }
.tman__head { display:flex; align-items:center; gap:10px; margin-bottom:10px; flex-wrap:wrap; }
.tman__title { font-size:20px; font-weight:700; color:var(--text); }
.tman__badge {
  background:var(--tman-key-bg); color:var(--tman-key-fg); font-size:11px; font-weight:700;
  border-radius:4px; padding:3px 8px;
}
.tman__store { font-size:12px; color:var(--text-sub); margin:-4px 0 14px; }
.tman-toc__chap { margin-bottom:10px; }
.tman-toc__chap-t { display:flex; align-items:center; gap:8px; font-weight:700; color:var(--text); margin-bottom:4px; }
.tman-toc__n {
  background:var(--tman-num); color:var(--tman-num-fg); font-size:12px; font-weight:700;
  min-width:20px; height:20px; border-radius:3px; display:inline-flex; align-items:center; justify-content:center;
}
.tman-toc__link {
  display:block; width:100%; text-align:left; background:none; border:0; cursor:pointer;
  padding:5px 8px 5px 30px; font-size:14px; color:var(--accent); border-radius:6px;
}
.tman-toc__link:hover { background:var(--surface-2); }
.tman-toc__sub { color:var(--text-sub); font-size:12px; margin-left:6px; }
.tman-legend { display:grid; gap:8px; }
.tman-legend__row { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:10px; align-items:center; }
.tman-legend__d { font-size:13px; color:var(--text-sub); }
.tman__chap {
  display:flex; align-items:center; gap:10px; background:var(--tman-chap); color:var(--tman-ink);
  border-radius:8px; padding:10px 12px; margin:22px 0 12px;
}
.tman__chap-n {
  background:var(--tman-num); color:var(--tman-num-fg); font-size:15px; font-weight:700;
  min-width:26px; height:26px; border-radius:4px; display:inline-flex; align-items:center; justify-content:center;
}
.tman__chap-t { font-size:17px; font-weight:700; }
.tman__sec { margin:16px 0 8px; border-bottom:2px solid var(--tman-rule); padding-bottom:4px; }
.tman__sec-t {
  display:flex; align-items:baseline; gap:8px; flex-wrap:wrap;
  border-left:5px solid var(--tman-pink); padding-left:8px; color:var(--text);
}
.tman__sec-t b { font-size:16px; }
.tman__sec-t span { font-size:12px; color:var(--text-sub); }
.tman__key { display:flex; align-items:stretch; margin:8px 0 10px; border-radius:4px; overflow:hidden; }
.tman__key-l {
  background:var(--tman-key-bg); color:var(--tman-key-fg); font-size:11px; font-weight:700;
  padding:5px 10px; display:flex; align-items:center; white-space:nowrap;
}
.tman__key-t {
  background:var(--tman-key-body); color:var(--tman-key-text); font-weight:700; font-size:14px;
  padding:5px 10px; flex:1 1 auto;
}
.tman__step { display:flex; align-items:flex-start; gap:8px; margin:12px 0 4px; }
.tman__step-n {
  background:var(--tman-num); color:var(--tman-num-fg); font-size:12px; font-weight:700;
  min-width:20px; height:20px; border-radius:3px; display:inline-flex; align-items:center; justify-content:center;
  margin-top:2px; flex:0 0 auto;
}
.tman__step-t { font-size:15px; font-weight:700; color:var(--text); }
.tman__say {
  background:var(--tman-say-bg); border:1px solid var(--tman-say-line); color:var(--tman-say-text);
  font-weight:700; border-radius:4px; padding:8px 10px; margin:6px 0;
}
.tman__staff {
  background:var(--tman-staff-bg); border:1px solid var(--tman-staff-line); color:var(--tman-staff-text);
  font-weight:700; border-radius:4px; padding:8px 10px; margin:6px 0;
}
.tman__tag { color:var(--tman-staff-tag); font-size:12px; }
.tman__warn {
  color:var(--tman-warn); font-weight:700; font-size:14px; margin:6px 0 6px 8px;
  display:flex; gap:6px; align-items:flex-start;
}
.tman__point { color:var(--text); font-weight:700; font-size:14px; margin:8px 0; display:flex; gap:7px; align-items:flex-start; }
.tman__point-m { color:var(--text-sub); }
.tman__plain { color:var(--text); font-size:14px; margin:5px 0 5px 8px; }
.tman__note { color:var(--text-sub); font-size:13px; margin:3px 0 3px 22px; }
.tman__h2 { display:flex; align-items:center; gap:7px; font-size:15px; font-weight:700; color:var(--text); margin:16px 0 6px; }
.tman__h2::before { content:'●'; color:var(--tman-pink); font-size:11px; }
.tman__h2-line { border-bottom:1px solid var(--line); margin-bottom:8px; }
.tman__h3 { font-size:12px; color:var(--text-sub); margin:10px 0 4px; }
.tman__table { border:1px solid var(--tman-cell); border-radius:4px; overflow:hidden; margin:8px 0; }
.tman__tr { display:flex; border-top:1px solid var(--tman-cell); }
.tman__tr:first-child { border-top:0; }
.tman__td { padding:7px 10px; font-size:14px; color:var(--text); }
.tman__td:first-child {
  background:var(--tman-cell-head); font-weight:700; flex:0 0 38%;
  border-right:1px solid var(--tman-cell); display:flex; align-items:center;
}
.tman__td:last-child { flex:1 1 auto; display:flex; align-items:center; }
.tman__group { border:1px solid var(--tman-cell); border-radius:4px; margin:8px 0; overflow:hidden; }
.tman__group-h { background:var(--tman-cell-head); color:var(--text); font-size:13px; padding:6px 10px; }
.tman__group-b { padding:8px 10px; }
.tman__box { border:1px solid var(--tman-box-line); border-radius:4px; margin:10px 0; overflow:hidden; }
.tman__box-t { background:var(--tman-key-body); color:var(--tman-key-text); font-weight:700; font-size:14px; padding:6px 10px; }
.tman__box-l { font-size:14px; color:var(--text); padding:5px 10px; }
.tman__up { margin:14px 0 4px; }
.tman-open { width:100%; display:flex; align-items:center; gap:10px; text-align:left; }
.tman-open__t { font-weight:700; }
.tman-open__s { font-size:12px; color:var(--text-sub); }
`;
  document.head.appendChild(st);
}

/** 1行作ります（文字は textContent で入れます） */
function tmanEl(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}

/** 【スタッフへ】のような頭の札を、小さい字で出します */
function tmanLine(text, cls) {
  const line = tmanEl('div', cls);
  const m = String(text).match(/^(【[^】]+】)([\s\S]*)$/);
  if (m) {
    line.appendChild(tmanEl('span', 'tman__tag', m[1]));
    line.appendChild(document.createTextNode(m[2]));
  } else {
    line.textContent = text;
  }
  return line;
}

/**
 * そこまで飛びます
 *
 * ★上の帯（.app-header）は sticky で動かないので、そのまま scrollIntoView すると
 *   見出しが帯の下に隠れます。帯の高さは画面の幅で変わるので、**そのとき測ります**
 *   （CSS に数を書くと、幅が変わったときに合わなくなります）。
 *   帯が見つからなければ 0 として、今までどおり一番上に合わせます（落ちません）。
 */
function tmanScrollTo(先) {
  const 帯 = document.querySelector('.app-header');
  const 高さ = 帯 ? 帯.getBoundingClientRect().height : 0;
  const y = 先.getBoundingClientRect().top + window.scrollY - 高さ - 8;
  window.scrollTo({ top: Math.max(y, 0), behavior: 'smooth' });
}

/**
 * 行1つを描きます
 *
 * ★ここにない種類が config.js に入っていたら、検算（test_train_manual.js）が止めます。
 *   データにあるのに描けない（押しても出てこない）のを、画面を開く前に見つけるためです。
 */
function trainManualRow(row) {
  if (row.k === 'step') {
    const wrap = tmanEl('div', 'tman__step');
    wrap.appendChild(tmanEl('span', 'tman__step-n', String(row.n)));
    wrap.appendChild(tmanEl('span', 'tman__step-t', row.t));
    return wrap;
  }
  if (row.k === 'say' || row.k === 'staff') {
    const cls = row.k === 'say' ? 'tman__say' : 'tman__staff';
    const wrap = tmanEl('div', cls);
    row.t.forEach((t) => wrap.appendChild(tmanLine(t, '')));
    return wrap;
  }
  if (row.k === 'warn') {
    const wrap = tmanEl('div', 'tman__warn');
    wrap.appendChild(tmanEl('span', '', '！'));
    wrap.appendChild(tmanEl('span', '', row.t));
    return wrap;
  }
  if (row.k === 'point') {
    const wrap = tmanEl('div', 'tman__point');
    wrap.appendChild(tmanEl('span', 'tman__point-m', '□'));
    wrap.appendChild(tmanEl('span', '', row.t));
    return wrap;
  }
  if (row.k === 'plain') return tmanEl('div', 'tman__plain', row.t);
  if (row.k === 'note') return tmanEl('div', 'tman__note', row.t);
  if (row.k === 'h2') {
    const wrap = tmanEl('div', 'tman__h2-line');
    wrap.appendChild(tmanEl('div', 'tman__h2', row.t));
    return wrap;
  }
  if (row.k === 'h3') return tmanEl('div', 'tman__h3', `▼ ${row.t}`);
  if (row.k === 'table') {
    const wrap = tmanEl('div', 'tman__table');
    row.rows.forEach((cells) => {
      const tr = tmanEl('div', 'tman__tr');
      cells.forEach((c) => tr.appendChild(tmanEl('div', 'tman__td', c)));
      wrap.appendChild(tr);
    });
    return wrap;
  }
  if (row.k === 'group') {
    const wrap = tmanEl('div', 'tman__group');
    wrap.appendChild(tmanEl('div', 'tman__group-h', row.head));
    const body = tmanEl('div', 'tman__group-b');
    row.rows.forEach((r) => body.appendChild(trainManualRow(r)));
    wrap.appendChild(body);
    return wrap;
  }
  if (row.k === 'box') {
    const wrap = tmanEl('div', 'tman__box');
    wrap.appendChild(tmanEl('div', 'tman__box-t', row.t));
    row.lines.forEach((t) => wrap.appendChild(tmanEl('div', 'tman__box-l', `・${t}`)));
    return wrap;
  }
  // ★知らない種類。黙って消すと「入れたのに出ない」になるので、そのまま字で出します
  return tmanEl('div', 'tman__plain', String(row.t || ''));
}

/** 教育ページの一番上に出る、マニュアルを開くボタン */
function renderTrainManualButton(manual) {
  // ★ボタンの見た目もこのCSSで作るので、開く前に差し込みます
  //   （開いたときだけ差し込んでいて、ボタンが素のままで出ていました）
  if (manual) trainManualStyle();
  if (!trainManualBtnBox) {
    trainManualBtnBox = document.createElement('div');
    el.trainList.insertBefore(trainManualBtnBox, el.trainList.firstChild);
  }
  trainManualBtnBox.innerHTML = '';
  if (!manual) return;

  const card = tmanEl('div', 'cash-box');
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'btn tman-open';
  btn.appendChild(tmanEl('span', '', '📕'));
  const body = tmanEl('span', '');
  body.appendChild(tmanEl('span', 'tman-open__t', manual.title));
  body.appendChild(document.createTextNode(' '));
  body.appendChild(tmanEl('span', 'tman-open__s', manual.sub));
  btn.appendChild(body);
  btn.addEventListener('click', () => { trainManualOpen = true; render(); window.scrollTo(0, 0); });
  card.appendChild(btn);
  trainManualBtnBox.appendChild(card);
}

/** マニュアルの中身 */
function renderTrainManual(manual) {
  trainManualStyle();
  if (!trainManualBox) {
    trainManualBox = tmanEl('div', 'tman is-hidden');
    el.viewTrain.appendChild(trainManualBox);
  }
  trainManualBox.innerHTML = '';
  trainManualAnchors.clear();
  if (!manual) return;

  /* 見出しと「← 一覧へ」 */
  const head = tmanEl('div', 'tman__head');
  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'btn';
  back.textContent = '← 一覧へ';
  back.addEventListener('click', () => { trainManualOpen = false; render(); window.scrollTo(0, 0); });
  head.appendChild(back);
  head.appendChild(tmanEl('span', 'tman__title', manual.title));
  head.appendChild(tmanEl('span', 'tman__badge', manual.sub));
  trainManualBox.appendChild(head);
  trainManualBox.appendChild(tmanEl('p', 'tman__store', manual.store));

  /* もくじ */
  const toc = tmanEl('div', 'cash-box');
  const tocHead = tmanEl('div', 'cash-box__head');
  tocHead.appendChild(tmanEl('h2', 'cash-box__title', 'もくじ'));
  toc.appendChild(tocHead);
  manual.chapters.forEach((chap) => {
    const box = tmanEl('div', 'tman-toc__chap');
    const t = tmanEl('div', 'tman-toc__chap-t');
    t.appendChild(tmanEl('span', 'tman-toc__n', String(chap.n)));
    t.appendChild(tmanEl('span', '', chap.title));
    box.appendChild(t);
    chap.sections.forEach((sec) => {
      const 鍵 = `${chap.n}/${sec.title}`;
      const link = document.createElement('button');
      link.type = 'button';
      link.className = 'tman-toc__link';
      link.appendChild(tmanEl('span', '', sec.title));
      if (sec.sub) link.appendChild(tmanEl('span', 'tman-toc__sub', sec.sub));
      link.addEventListener('click', () => {
        const 先 = trainManualAnchors.get(鍵);
        if (先) tmanScrollTo(先);
      });
      box.appendChild(link);
    });
    toc.appendChild(box);
  });
  trainManualBox.appendChild(toc);

  /* このマニュアルの見かた */
  if (manual.legend && manual.legend.length) {
    const box = tmanEl('div', 'cash-box');
    const h = tmanEl('div', 'cash-box__head');
    h.appendChild(tmanEl('h2', 'cash-box__title', 'このマニュアルの見かた'));
    box.appendChild(h);
    const grid = tmanEl('div', 'tman-legend');
    manual.legend.forEach((g) => {
      const row = tmanEl('div', 'tman-legend__row');
      const 見本 = tmanEl('div', '');
      見本.appendChild(trainManualRow(
        g.k === 'say' || g.k === 'staff' ? { k: g.k, t: [g.t] } : { k: g.k, t: g.t }
      ));
      row.appendChild(見本);
      row.appendChild(tmanEl('div', 'tman-legend__d', g.d));
      grid.appendChild(row);
    });
    box.appendChild(grid);
    trainManualBox.appendChild(box);
  }

  /* 本文 */
  manual.chapters.forEach((chap) => {
    const bar = tmanEl('div', 'tman__chap');
    bar.appendChild(tmanEl('span', 'tman__chap-n', String(chap.n)));
    bar.appendChild(tmanEl('span', 'tman__chap-t', chap.title));
    trainManualBox.appendChild(bar);

    chap.sections.forEach((sec) => {
      const card = tmanEl('div', 'cash-box');
      const secHead = tmanEl('div', 'tman__sec');
      const t = tmanEl('div', 'tman__sec-t');
      t.appendChild(tmanEl('b', '', sec.title));
      if (sec.sub) t.appendChild(tmanEl('span', '', sec.sub));
      secHead.appendChild(t);
      card.appendChild(secHead);
      trainManualAnchors.set(`${chap.n}/${sec.title}`, card);

      if (sec.key) {
        const key = tmanEl('div', 'tman__key');
        key.appendChild(tmanEl('span', 'tman__key-l', 'ここが大事'));
        key.appendChild(tmanEl('span', 'tman__key-t', sec.key));
        card.appendChild(key);
      }
      sec.rows.forEach((row) => card.appendChild(trainManualRow(row)));
      trainManualBox.appendChild(card);
    });

    const up = tmanEl('div', 'tman__up');
    const upBtn = document.createElement('button');
    upBtn.type = 'button';
    upBtn.className = 'linkbtn';
    upBtn.textContent = '↑ もくじへ';
    upBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
    up.appendChild(upBtn);
    trainManualBox.appendChild(up);
  });
}

/* ------------------------------------------------------------
 *  提出（全項目チェックで押せる）
 * ---------------------------------------------------------- */

/**
 * その日の提出が、まだ端末の送信箱に残っているか（＝サーバーへ送れていない）
 *
 * ★送信箱は localStorage にあるので、**アプリを閉じて開き直しても残ります。**
 *   提出は js/sync.js の hookStore で `{ t: 'submit', k: '店舗id/YYYY-MM-DD' }` の形で積まれ、
 *   送れたら送信箱から取り除かれます。
 * ★共有していない端末では、Sync.enqueue が何も積まないので、いつも false です。
 */
function 提出がまだ送信箱にある(storeId, dateStr) {
  if (typeof Sync === 'undefined' || typeof Sync.outbox !== 'function') return false;
  const key = `${storeId}/${dateStr}`;
  return Sync.outbox().some((op) => op && op.t === 'submit' && op.k === key);
}

/**
 * 提出の札だけを描き直す（送れたら 琥珀色 → 緑）
 *
 * ★裏で送れたとき、同期は Sync.onChange を呼びます（js/app.js の「起動」＝本部の持ち物）。
 *   そこから呼んでもらうための口です。**クローズの日別画面を開いているときだけ**描き直します。
 * ★チェックの一覧は描き直しません。打っている申し送りや、見ている位置を動かさないためです。
 */
function 提出の札を描き直す() {
  if (!el.viewDay || el.viewDay.classList.contains('is-hidden')) return;
  if (!state.storeId || !state.d) return;
  const dateStr = ymd(state.y, state.m, state.d);
  const rec = Store.getDay(state.storeId, dateStr);
  const closed = closedOn(state.storeId, state.d);
  const showList = !closed || hasAnyData(rec);
  const items = selectedDayItems();
  renderSubmit(closed, showList, dateStr, rec, items, countDone(rec, items));
  // ★週間掃除の提出カードも同じ画面に出るので、一緒に描き直します（送れたら 琥珀色 → 緑）。
  //   2026-12-01、週間掃除。クローズの見出しの中ですが、この1行に限りクローズの了承ずみ（決裁.md）
  if (typeof renderWeekSubmit === 'function') renderWeekSubmit(dateStr);
}

function renderSubmit(closed, showList, dateStr, rec, items, done) {
  // 定休日で項目を出していない日は提出そのものが不要
  el.submitCard.classList.toggle('is-hidden', !showList);
  if (!showList) return;

  renderSyncWarn();

  const submitted = !!rec.submittedAt;
  const remain = items.length - done;
  const hasStaff = !!(rec.staff || '').trim();
  // 全項目チェック済み、かつ担当者を選んでいることが提出の条件です
  const canSubmit = items.length > 0 && remain === 0 && hasStaff;

  // 送っているあいだは、ボタンを引っこめて「送信中…」だけにします
  const sending = state.sending === `${state.storeId}/${dateStr}`;

  /* ★提出を押したが、まだサーバーへ送れていないあいだは、緑の「提出済み」にしません
       （2026-12-01、ko-dai さんの指示・全店舗）。
       2026-11-30、バグるで「22:30に出したのに、23:30に未提出の知らせが来た」ことがありました。
       端末は「提出済み」と出し、サーバーは「未提出」と答える。どちらも嘘ではありませんが、現場から見れば誤報です。
       ★見るのは端末の送信箱です。前の赤い行（state.sendError）は画面の記憶だけにあり、
         **アプリを閉じると消えて、緑の「提出済み」だけが残っていました。** */
  const unsent = submitted && !sending && 提出がまだ送信箱にある(state.storeId, dateStr);

  el.submitCard.classList.toggle('is-submitted', submitted && !sending && !unsent);
  el.submitCard.classList.toggle('is-unsent', unsent);
  el.submitCard.classList.toggle('is-sending', sending);
  el.submitBtn.classList.toggle('is-hidden', submitted || sending);
  el.unsubmitBtn.classList.toggle('is-hidden', !submitted || sending);
  el.submitBtn.disabled = !canSubmit;

  if (sending) {
    el.submitStatus.innerHTML =
      '<span class="submit-card__sending"><span class="submit-card__spin"></span>送信中…</span>'
      + '<span class="submit-card__meta">みんなの端末に届くまで、この画面のままお待ちください</span>';
    return;
  }

  if (submitted) {
    const t = new Date(rec.submittedAt);
    const いつ = `${t.getMonth() + 1}/${t.getDate()} ${pad2(t.getHours())}:${pad2(t.getMinutes())}`;
    const だれ = rec.submittedBy ? '　' + rec.submittedBy : '';
    // ★「いつ」は端末で押した時刻です。サーバーに届いた時刻ではありません
    el.submitStatus.innerHTML = unsent
      ? `<span class="submit-card__mark">まだ送れていません</span>`
        + `<span class="submit-card__meta">${いつ} に提出を押しました${だれ}</span>`
      : `<span class="submit-card__mark">提出済み</span>`
        + `<span class="submit-card__meta">${いつ}${だれ}</span>`;
  } else if (canSubmit) {
    el.submitStatus.innerHTML = '<span class="submit-card__ready">全項目チェック済みです</span>';
  } else if (remain > 0) {
    el.submitStatus.innerHTML =
      `<span class="submit-card__remain">未チェックが残り ${remain} 項目あります</span>` +
      `<span class="submit-card__meta">全てチェックして担当者を選ぶと提出できます</span>`;
  } else {
    el.submitStatus.innerHTML =
      '<span class="submit-card__remain">担当者が選ばれていません</span>' +
      '<span class="submit-card__meta">上の「担当者」から選ぶと提出できます</span>';
  }

  // 送れていないわけと、どうすれば送られるか
  // （上の帯にも出ますが、目は提出ボタンのあたりにあるためです）
  /* ★出すのは、送信箱に残っているときだけです。
       提出は、サーバーに断られても送信箱から捨てません（js/sync.js の _dropAdminOps が submit を外しています）。
       送信箱から消えるのは**送れたときだけ**なので、「送信箱にはないのに、わけだけある」は
       「押したときは15秒で送れず（Sync.waitSent）、そのあと裏で送れた」です。
       わけ（state.sendError）は送れても画面の記憶に残るので、ここで出すと
       **緑の「提出済み」の下に「まだ送れていません」が出ます**（2026-12-01、本部が見つけました）。 */
  if (unsent) {
    // ★わけは、押したその画面のあいだだけ分かります。閉じて開き直したあとは、わけは出ません
    const この日のわけ = state.sendError && state.sendErrorKey === `${state.storeId}/${dateStr}` ? state.sendError : '';
    el.submitStatus.innerHTML +=
      `<span class="submit-card__unsent">${この日のわけ ? この日のわけ + '<br>' : ''}`
      + 'この端末には残っています。電波の届くところでアプリを開いておくと、自動で送られます。</span>';
  }
}

function submitDay() {
  const dateStr = ymd(state.y, state.m, state.d);
  const rec = Store.getDay(state.storeId, dateStr);
  const items = selectedDayItems();
  const remain = items.length - countDone(rec, items);
  // 念のため（ボタンは無効化済み）。担当者が未選択のときも提出しません
  if (remain > 0 || !(rec.staff || '').trim()) return;

  askConfirm({
    item: `${state.m}月${state.d}日の確認作業`,
    message: `${items.length}項目全てのチェックが終わりました。担当者は ${rec.staff} さんです。提出しますか？`,
    okLabel: '提出する',
  }).then(async (ok) => {
    if (!ok) return;
    Store.submit(state.storeId, dateStr);
    await sendSubmit(`${state.storeId}/${dateStr}`);
  });
}

/**
 * 提出を送り切るまで「送信中…」を出す
 *
 * ★普段のチェックは待たせません（裏で送ります）。提出だけは、
 *   みんなの画面に出たことを見届けてから終わりにします。
 */
async function sendSubmit(key) {
  state.sending = key;
  state.sendError = '';
  render();

  const res = await Sync.waitSent();

  state.sending = '';
  state.sendError = res.ok ? '' : (res.error || '送れませんでした');
  state.sendErrorKey = res.ok ? '' : key;
  render();
}

function unsubmitDay() {
  const dateStr = ymd(state.y, state.m, state.d);
  askConfirm({
    item: `${state.m}月${state.d}日の提出`,
    message: '提出を取り消します。全店舗提出記録では「未提出」に戻ります。',
    okLabel: '取り消す',
    danger: true,
  }).then((ok) => {
    if (!ok) return;
    Store.unsubmit(state.storeId, dateStr);
    render();
  });
}

/* ------------------------------------------------------------
 *  店舗選択（アプリを開いて最初の画面）
 * ---------------------------------------------------------- */
function renderStorePicker() {
  const dateStr = ymd(state.y, state.m, state.d);
  const dow = new Date(state.y, state.m - 1, state.d).getDay();
  el.storesDate.textContent = `${state.m}月${state.d}日（${DOW[dow]}）の確認作業`;

  el.storeGrid.innerHTML = '';
  STORES.forEach((s) => {
    const closed = Closed.isClosed(s.id, state.y, state.m, state.d);
    const rec = Store.getDay(s.id, dateStr);

    let kind = 'todo', text = '未提出';
    if (closed) { kind = 'closed'; text = '定休日'; }
    else if (rec.submittedAt) { kind = 'done'; text = '提出済み'; }

    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'store-card store-card--' + kind;
    b.style.setProperty('--card-color', s.color);

    const chip = document.createElement('span');
    chip.className = 'logo-chip logo-chip--card';
    fillLogo(chip, s);

    const name = document.createElement('span');
    name.className = 'store-card__name';
    name.textContent = s.name;

    const status = document.createElement('span');
    status.className = 'store-card__status';
    status.textContent = text;

    b.appendChild(chip);
    b.appendChild(name);
    b.appendChild(status);
    b.addEventListener('click', () => {
      state.storeId = s.id;
      // 店舗を選んだら、その店舗の業務一覧へ。
      // 人によって入る店舗が変わるので、前回の続きには飛ばしません
      state.view = 'tasks';
      writeHash();
      render();
      window.scrollTo(0, 0);
    });
    li.appendChild(b);
    el.storeGrid.appendChild(li);
  });
}

/** 店舗選択画面に戻る */
function goHome() {
  state.storeId = '';
  state.view = 'stores';
  writeHash();
  render();
  window.scrollTo(0, 0);
}

/** 業務を選ぶ画面へ */
function goTasks() {
  state.view = 'tasks';
  writeHash();
  render();
  window.scrollTo(0, 0);
}

/* ------------------------------------------------------------
 *  今日のシフト（店舗選択画面の T3Dining の欄から開く。2026-10-11、ko-dai さんの指示）
 *
 *  「店舗選択画面のクローズの提出記録の上に今日のシフトというボタンを作成してください。
 *    そのボタンを押すと各店舗の選択画面になり、そこから店舗を選択するとその店舗の今日のシフトが見れるように」
 *
 *  ★**表は、シフトの部署の shiftTodayDraw(入れ物, 店舗id) が描きます。本部は写しません。**
 *    「表示の仕方はシフト部署が作成したものを全く同じように」という指示です。写すと、片方だけ直した日にずれます。
 *    見た目（.shift-tt…）も、あちらの shiftTodayStyle が自分で入れます。css/style.css には書いていません。
 *  ★「今日」は、あちらの shiftTodayStr()（業務上の今日。朝6時までは前の日）。本部で別に決めません。
 *  ★前の日・次の日へも動けます（2026-11-15、ko-dai さん「ここの今日のシフトもシフト作成ページと同じように次の日などが見れるように」）。
 *    ボタンと見出しは、あちらの shiftTodayNav・shiftTodayHeading（シフトの小窓・提出ページと同じ部品）。見ている日は todayShiftDay。
 *    店舗を開く・選び直すと今日に戻ります。同期の描き直しでは、動いた日のままです。
 *  ★店舗を選ぶ所は、アプリを開いたときの店舗選択（renderStorePicker）と**わざと形を変えてあります**
 *    （ko-dai さん「混同しないよう、店舗選択のデザインは少し変えて」。決まりは css/style.css の .today-…）。
 *  ★読むだけです。記録には何も書きません。開いたときに、最新を取りに行くだけです（Sync.scheduleFlush）。
 *  ★検算は .claude/skills/t3works-zentai/test_today_shift.py。
 * ---------------------------------------------------------- */

/** 「今日のシフト」に出す店舗（シフトを組む店舗だけ。名簿だけの店舗には、出す表がありません） */
function todayShiftStores() {
  return STORES.filter((s) => shiftBuilds(s.id));
}

/** 今日のシフトを開く。店舗を渡さなければ、店舗を選ぶ画面 */
function openTodayShift(storeId) {
  state.storeId = '';
  state.view = 'today';
  todayShiftStore = storeId || '';
  todayShiftDay = '';        // ★店舗を開く・選び直すときは、いつも今日から（前に別の日を見ていても）
  todayShiftDrawn = '';
  writeHash();
  render();
  window.scrollTo(0, 0);
  // ★店舗を開いたら、その場で最新を取りに行きます（届いたら、同期の描き直しが表を描き直します）
  if (todayShiftStore && Sync.enabled() && Sync.pin()) Sync.scheduleFlush(200);
}

/** さっき描いた「店舗/日付」。同じ表の描き直し（同期）では、見ていた横の位置を戻します */
let todayShiftDrawn = '';

function renderToday() {
  /* ★「今日」を決める部品と表を描く部品は、js/shift-sheet.js にあります（2026-10-11、シフトの部署が移しました）。
       端末に古い js/shift-sheet.js が残ったまま、新しい js/app.js だけが届くと、ここにないことがあります。
       転ばずに、そう出します（あちらの shiftTodayDraw と同じ文です）。読み込み直せば直ります。
     ★ないときに、本部で「今日」を決め直しません（決め方が2か所になるため） */
  if (typeof shiftTodayStr !== 'function') {
    el.todayDate.textContent = '';
    if (el.todayTitle) el.todayTitle.textContent = '今日のシフト';
    if (el.todayNav) el.todayNav.innerHTML = '';
    el.todayPick.classList.add('is-hidden');
    el.todayTable.classList.remove('is-hidden');
    el.todayBody.textContent = '新しい版を読み込んでいる途中です。画面を読み込み直してください。';
    todayShiftDrawn = '';
    return;
  }
  const 今日 = shiftTodayStr();
  const 店 = todayShiftStores().find((s) => s.id === todayShiftStore);
  /* ★前の日・次の日へ動く部品（shiftTodayNav・shiftTodayHeading）も js/shift-sheet.js にあります（2026-11-15、ko-dai さんの指示。
       シフトの小窓・提出ページと同じもの）。古い js/shift-sheet.js のときは、ボタンを出さずに今日だけを出します
     ★index.html が古いまま（ボタンを置く場所がない）ときも同じです。転ばずに、今日だけを出します */
  const 動ける = typeof shiftTodayNav === 'function' && typeof shiftTodayHeading === 'function' && !!el.todayNav;
  if (!店 || !動ける) todayShiftDay = '';
  const 日 = todayShiftDay || 今日;
  const [y, m, d] = 日.split('-').map(Number);
  el.todayDate.textContent = `${y}年${m}月${d}日（${DOW[new Date(y, m - 1, d).getDay()]}）`;
  // ★見出しは「今日のシフト」のままにしません。別の日の表を、今日のつもりで読まないためです
  if (el.todayTitle) el.todayTitle.textContent = 店 && 動ける ? shiftTodayHeading(日) : '今日のシフト';

  el.todayPick.classList.toggle('is-hidden', !!店);
  el.todayTable.classList.toggle('is-hidden', !店);

  /* ---- 店舗を選ぶ ---- */
  if (!店) {
    todayShiftDrawn = '';
    if (el.todayNav) el.todayNav.innerHTML = '';
    el.todayStores.innerHTML = '';
    todayShiftStores().forEach((s) => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'today-store';
      b.style.setProperty('--card-color', s.color);

      const chip = document.createElement('span');
      chip.className = 'logo-chip';
      fillLogo(chip, s);
      const name = document.createElement('span');
      name.className = 'today-store__name';
      name.textContent = s.name;
      b.append(chip, name);
      if (Closed.isClosed(s.id, y, m, d)) {
        const 休 = document.createElement('span');
        休.className = 'today-store__closed';
        休.textContent = '定休日';
        b.appendChild(休);
      }
      const go = document.createElement('span');
      go.className = 'today-store__go';
      go.textContent = 'シフトを見る ›';
      b.appendChild(go);

      b.addEventListener('click', () => openTodayShift(s.id));
      li.appendChild(b);
      el.todayStores.appendChild(li);
    });
    return;
  }

  /* ---- その店舗の、見ている日のシフト（描くのはシフトの部署の関数） ---- */
  const 横の入れ物 = () => el.todayBody.querySelector('.shift-tt__scroll');
  const これ = `${店.id}/${日}`;
  const 同じ表 = todayShiftDrawn === これ;
  const 横 = 同じ表 && 横の入れ物() ? 横の入れ物().scrollLeft : null;
  shiftTodayDraw(el.todayBody, 店.id, 日);
  todayShiftDrawn = これ;
  if (横 !== null && 横の入れ物()) 横の入れ物().scrollLeft = 横;   // 同期の描き直し：見ていた横の位置のまま
  else if (typeof shiftTodayToNow === 'function') shiftTodayToNow(el.todayBody);   // 開いたとき：いまの時刻の少し前から

  /* ---- 前の日・次の日のボタン（表の外に置きます。表の中は shiftTodayDraw が毎回入れかえるため） ---- */
  if (!動ける) return;
  el.todayNav.innerHTML = '';
  el.todayNav.appendChild(shiftTodayNav(日, (先) => {
    const 前の横 = 横の入れ物() ? 横の入れ物().scrollLeft : 0;
    todayShiftDay = 先 === shiftTodayStr() ? '' : 先;
    renderToday();
    // 今日に戻ったら、いまの時刻のあたりから（上の描き直しがそうします）。別の日は、見ていた横の位置のまま（日を比べやすいように）
    if (todayShiftDay && 横の入れ物()) 横の入れ物().scrollLeft = 前の横;
  }));
}

/* ------------------------------------------------------------
 *  アルバイトの画面（シフト提出ページ）を、アプリの中で開く枠（2026-10-11、ko-dai さんの指示）
 *
 *  「アルバイトが触る単体のアプリは表示させないでください。ワークスからアルバイト画面に飛んだときは閉じるボタンだけ付けてください。
 *    マインからアルバイト画面に飛んだときはマインと同じものを表示させてください」（オーナーから入ったときも、マインと同じ）
 *
 *  ★**提出ページ（shift/）は、1文字も変えていません。**ここは、その外側に付ける枠です（中は iframe）。
 *    アルバイトが自分で開く提出ページには、何も付きません。
 *  ★マイン   … ヘッダー（同期の印・ホーム・Manage・提出記録・設定）を残して、その下に出します。**右上は本物のまま**です
 *              （提出ページに同期の印を描き足すと、中身のない飾りになります。本物を残す方を選びました）
 *    ワークス … 全面に出して、閉じるボタンだけ
 *    オーナー … カードが、マインの `?open=parttime` を開きます。閉じると、オーナーに戻ります
 *  ★開いているあいだにヘッダーから別の画面へ移ったら、枠はしまいます（下の画面と食いちがわないように）。
 *  ★中のページを入れかえるのは location.replace です（iframe の src を書きかえると、戻るの履歴が1つ増えます）。
 *  ★検算は .claude/skills/t3works-zentai/test_pt_frame.py。
 * ---------------------------------------------------------- */
let ptFrameFrom = '';   // 'owner' ＝ オーナーのカードから来た（閉じたら、オーナーへ戻ります）

/** 枠を置く場所：マインはヘッダーの上の段の下、ワークスは全面 */
function ptFramePlace() {
  const 枠 = $('ptFrame');
  if (!枠) return;
  const 上の段 = isMine() ? document.querySelector('.app-header__inner') : null;
  枠.classList.toggle('pt-frame--cover', !上の段);
  枠.style.top = 上の段 ? `${Math.max(0, Math.round(上の段.getBoundingClientRect().bottom))}px` : '';
}

/** 枠の中のページを入れかえる（★戻るの履歴を増やしません） */
function ptFrameLoad(url) {
  const 中 = $('ptFramePage');
  if (!中) return;
  try { 中.contentWindow.location.replace(url); } catch (e) { 中.src = url; }
}

/**
 * アルバイトの画面を、枠の中に開く
 *
 *   url  … shiftSubmitUrl() が作った提出ページの URL（見本の番号つきでもよい）
 *   from … 'owner' なら、閉じたときにオーナーへ戻ります
 *
 * ★開くのは、このアプリと同じ場所の提出ページ（shift/）だけです。よその URL は、枠の中に入れません。
 * ★枠の部品がないとき（端末に古い index.html が残っている）は、今までどおり別の窓で開きます。
 */
function ptFrameOpen(url, from) {
  const 枠 = $('ptFrame');
  if (!枠 || !$('ptFramePage')) { window.open(url, '_blank', 'noopener'); return; }
  let 先;
  try { 先 = new URL(url, location.href); } catch (e) { return; }
  if (先.origin !== location.origin || 先.pathname !== new URL(shiftSubmitUrl()).pathname) return;
  ptFrameFrom = from || '';
  枠.classList.remove('is-hidden');
  document.documentElement.classList.add('is-pt-open');
  ptFramePlace();
  ptFrameLoad(先.href);
}

/** 枠をしまう（★しまうだけ。オーナーへは戻りません。ヘッダーから別の画面へ移ったときに使います） */
function ptFrameHide() {
  const 枠 = $('ptFrame');
  if (!枠 || 枠.classList.contains('is-hidden')) return false;
  枠.classList.add('is-hidden');
  document.documentElement.classList.remove('is-pt-open');
  ptFrameLoad('about:blank');   // 中のページを止めます（開いたままだと、裏で動き続けます）
  // ★オーナーから来た印（?open=parttime）を URL から外します。残すと、読み込み直すたびに枠が開きます
  if (/[?&]open=parttime(&|$)/.test(location.search)) {
    try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) { /* 外せなくても、動きは同じです */ }
  }
  return true;
}

/** 「閉じる」を押したとき。オーナーから来ていたら、オーナーへ戻ります */
function ptFrameClose() {
  const オーナーから = ptFrameFrom === 'owner';
  ptFrameFrom = '';
  if (!ptFrameHide()) return;
  const 戻る先 = オーナーから ? $('toOwnerBtn') : null;
  if (戻る先 && 戻る先.href) location.href = 戻る先.href;
}

/** オーナーのカードから来たとき（…/mine/?open=parttime）。★マインでだけ開きます */
function ptFrameFromUrl() {
  if (!isMine() || !/[?&]open=parttime(&|$)/.test(location.search)) return;
  ptFrameOpen(shiftSubmitUrl(), 'owner');
}

/* ------------------------------------------------------------
 *  業務選択（店舗を選んだあとの画面）
 *
 *  ただの入口ではなく、その店舗の「いまの状況」を並べています。
 *  ここを見れば、どの業務が残っているかが分かります。
 * ---------------------------------------------------------- */

/** 業務ごとの、その店舗のいまの状況 { text, kind } */
function taskStatus(taskId, storeId) {
  const dateStr = ymd(TODAY.y, TODAY.m, TODAY.d);

  if (taskId === 'day') {
    if (Closed.isClosed(storeId, TODAY.y, TODAY.m, TODAY.d)) return { text: '本日は定休日', kind: 'closed' };
    const rec = Store.getDay(storeId, dateStr);
    if (rec.submittedAt) return { text: '本日 提出済み', kind: 'done' };
    const items = getChecklist(storeId).flatMap((sec) =>
      sec.items.filter((it) => appliesTo(it, getStore(storeId), TODAY.y, TODAY.m, TODAY.d, sec)));
    const done = countDone(rec, items);
    return { text: `本日 ${done} / ${items.length}`, kind: 'todo' };
  }

  if (taskId === 'week') {
    // ★月単位の店舗の状況は、週間掃除の見出しの weekTaskStatus が出します（2026-11-25、本部。週間掃除の願い⑦。決裁.md）。
    //   ないあいだ（古い版の中身と混ざったとき）は、今までどおり期で出します
    if (typeof weekTaskStatus === 'function') return weekTaskStatus(storeId);
    const period = periodOfDate(TODAY.y, TODAY.m, TODAY.d);
    const st = periodStatus(storeId, period);
    if (!st.total) return { text: '項目なし', kind: 'none' };
    if (st.submittedAt) return { text: `提出済み ${st.rate}%`, kind: 'done' };
    const last = periodEndOf(period);
    const [, lm, ld] = last.split('-').map(Number);
    return { text: `${st.rate}%　提出 ${lm}/${ld}`, kind: 'todo' };
  }

  if (taskId === 'anytime') {
    const items = getAnytime(storeId);
    if (!items.length) return { text: '項目なし', kind: 'none' };
    // 期限がない掃除なので、達成率ではなく「まだ一度も記録がない数」を出します
    const rec = Store.getDay(storeId, ANYTIME_KEY);
    const never = items.filter((it) => !rec.items?.[it.id]?.at).length;
    return never
      ? { text: `${items.length}件　未記録 ${never}`, kind: 'todo' }
      : { text: `${items.length}件`, kind: 'none' };
  }

  if (taskId === 'cash') {
    if (Closed.isClosed(storeId, TODAY.y, TODAY.m, TODAY.d)) return { text: '本日は定休日', kind: 'closed' };
    const cash = cashOf(storeId, dateStr);
    return cash
      ? { text: `本日 ${cashText(cash.sales)}円`, kind: 'done' }
      : { text: '本日 まだ', kind: 'todo' };
  }

  if (taskId === 'train') {
    const people = Trainees.list(storeId);
    const total = trainTotal(storeId);
    // ★項目を先に見ます。項目がないのに「みんな終わりました」と出すと嘘になります
    if (!total) return { text: trainManual(storeId) ? 'マニュアル' : '項目がまだ', kind: 'none' };
    if (!people.length) return { text: '名前がまだ', kind: 'none' };
    const all = getTraining(storeId).flatMap((sec) => sec.items);
    const going = people.filter((p) => {
      const items = trainItems(storeId, p.id);
      return all.filter((it) => (items[it.id] || {}).done).length < total;
    }).length;
    return going
      ? { text: `教育中 ${going}人`, kind: 'todo' }
      : { text: 'みんな終わりました', kind: 'done' };
  }

  if (taskId === 'month') {
    return { text: `${TODAY.m}月の一覧`, kind: 'none' };
  }
  return { text: '', kind: 'none' };
}

function renderTaskPicker() {
  const store = getStore(state.storeId);
  const dow = new Date(TODAY.y, TODAY.m - 1, TODAY.d).getDay();

  el.tasksTitle.textContent = store.name;
  el.tasksDate.textContent = `${TODAY.m}月${TODAY.d}日（${DOW[dow]}）　業務を選んでください`;

  el.taskGrid.innerHTML = '';
  taskList(store.id).forEach((task) => {
    const st = taskStatus(task.id, store.id);

    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'task-card task-card--' + st.kind;
    b.style.setProperty('--card-color', store.color);

    // 店舗カードのロゴにあたる場所。業務は絵文字で見分けます
    const icon = document.createElement('span');
    icon.className = 'task-card__icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = task.icon || '';

    const main = document.createElement('span');
    main.className = 'task-card__main';
    const name = document.createElement('span');
    name.className = 'task-card__name';
    name.textContent = task.name;
    const sub = document.createElement('span');
    sub.className = 'task-card__sub';
    sub.textContent = task.sub || '';
    main.append(name, sub);

    const status = document.createElement('span');
    status.className = 'task-card__status';
    status.textContent = st.text;

    b.append(icon, main, status);
    b.addEventListener('click', () => {
      state.view = task.id;
      // 業務を開くときは今日に合わせる（別の店舗に入る日もあるため）
      state.y = TODAY.y; state.m = TODAY.m; state.d = TODAY.d;
      // ★シフトだけは「今日」ではなく「募集中の半月」を開きます。
      //   募集は先の半月にかけるものなので、今日の半月を開いてしまうと、
      //   出してもらった希望がどこにも見えません（実際そうなりました）
      if (task.id === 'shift') {
        const p = shiftFirstPeriod(state.storeId);
        state.y = p.y;
        state.m = p.m;
        state.d = p.half === 1 ? 1 : 16;
        shiftHalf = p.half;
      }
      writeHash();
      render();
      window.scrollTo(0, 0);
    });
    li.appendChild(b);
    el.taskGrid.appendChild(li);
  });

  // 配達記録の入口（バグるだけ・マネージで決めた人だけ）
  if (driveLinkShows(store.id)) el.taskGrid.appendChild(driveLinkCard(store));
}

/* ------------------------------------------------------------
 *  ワークスの業務一覧に出す、配達記録の入口（2026-10-12、ko-dai さんの指示）
 *
 *  決めた人のアカウントにだけ、ワークスのバグるの業務一覧に「配達記録」を出します。
 *  ★**誰に出すかは、コードに書きません。**このファイルは公開されています（誰でも読めます）。
 *    マネージの「社員のアカウント」で「配達記録」にチェックを入れた人だけです（置き場は js/storage.js の DriveLink）。
 *    端末は、サーバーが返した自分の名前（Sync.myName。ヘッダーに出ている名前）と見くらべます。
 *    番号を入れていない端末・名前が出ていない端末には、出ません。
 *  ★マインには出しません。T3Dining の欄に、もとから入口があります（ko-dai さん「オーナーは何も変えないで」）。
 *  ★配達記録は別のアプリ（drive/）なので、業務（TASKS）には足しません。押すと、そちらへ移ります。
 *    `?from=works` を付けるので、あちらに「ワークスに戻る」が出ます（drive/js/drive.js）。
 *    ★枠（ptFrame）の中では開きません。配達記録も同期をするので、同じ端末で2つ同時に動かすと、
 *      片方が取り込んだ記録を、もう片方の画面が知らないままになります
 *  ★これは入口を出すかどうかだけです。配達記録そのものは、合言葉を知っていれば開けます（店舗のタブレット用のアプリ）。
 *  ★検算は .claude/skills/t3works-zentai/test_drive_link.py。
 * ---------------------------------------------------------- */
const DRIVE_LINK_STORE = 'baguru';

function driveLinkShows(storeId) {
  return storeId === DRIVE_LINK_STORE && !isMine()
    && typeof DriveLink !== 'undefined' && DriveLink.has(Sync.myName());
}

function driveLinkCard(store) {
  const li = document.createElement('li');
  const a = document.createElement('a');
  a.className = 'task-card task-card--none';
  a.id = 'taskDriveLink';
  a.href = 'drive/?from=works';
  a.style.setProperty('--card-color', store.color);

  const icon = document.createElement('span');
  icon.className = 'task-card__icon';
  icon.setAttribute('aria-hidden', 'true');
  icon.textContent = '🛵';
  const main = document.createElement('span');
  main.className = 'task-card__main';
  const name = document.createElement('span');
  name.className = 'task-card__name';
  name.textContent = '配達記録';
  const sub = document.createElement('span');
  sub.className = 'task-card__sub';
  sub.textContent = 'アルバイトの交通費';
  main.append(name, sub);
  const status = document.createElement('span');
  status.className = 'task-card__status';
  status.textContent = '開く ›';
  a.append(icon, main, status);
  li.appendChild(a);
  return li;
}

/* ------------------------------------------------------------
 *  立替金
 *
 *  お店ではなく「人」と「月」でまとめます。
 *  1件＝1つの項目として  _expense/2026-08  の中に入るので、
 *  同期の仕組み（スプレッドシート）はそのまま使えます。
 * ---------------------------------------------------------- */
/** いま見ている月の記録 */
function expenseRec() {
  return Store.getDay(EXPENSE_STORE, expenseMonthKey(state.y, state.m));
}

/**
 * いま何文字か（★マインだけに出します）
 *
 *  立替金は**1か月まるごとで1行**なので、件数が増えるほど1マスが太ります。
 *  5万文字を超えると、その月は**書けなくなります**（他の記録は無事です）。
 *
 * ★これは「測るだけ」です。上限は動きません。
 *   区切りを足すかどうかは、**実際の数字を見てから**決めます
 *   （「渡した相手」が入ると1件が何件に分かれるかは、使ってみないと分かりません。
 *     2026-09-07 の時点では推測でした。入りはじめるのは 2026年10月分からです）。
 *
 * ★数え方はGASと同じです。あちらは記録まるごとを `JSON.stringify` して
 *   1マスに書くので、こちらも同じものを数えます。
 */
function renderExpenseSize() {
  const 箱 = el.expenseSize;
  if (!箱) return;
  // 現場のワークスには出しません。読んでも手の打ちようがない数字なので
  if (document.body.dataset.mode !== 'mine') {
    箱.classList.add('is-hidden');
    return;
  }
  let 文字数 = 0;
  try {
    文字数 = JSON.stringify(expenseRec()).length;
  } catch (e) {
    箱.classList.add('is-hidden');
    return;
  }
  const 余裕 = CELL_MAX / Math.max(文字数, 1);
  箱.classList.remove('is-hidden');
  箱.classList.toggle('is-near', 文字数 > CELL_SOFT);
  箱.textContent =
    `${文字数.toLocaleString()} / ${CELL_MAX.toLocaleString()} 文字`
    + `（余裕 ${余裕 >= 10 ? Math.round(余裕) : 余裕.toFixed(1)}倍）`
    + (文字数 > CELL_SOFT
      ? '　★4万文字を超えました。区切りを足す時期です'
      : '');
}

/** 1件分の明細だけ取り出す（精算済みの印は除く） */
function expenseEntries(rec) {
  const items = rec.items || {};
  return Object.keys(items)
    .filter((id) => !id.startsWith('paid:') && items[id] && items[id].yen)
    .map((id) => ({ id, ...items[id] }))
    .sort((a, b) => (a.d || '').localeCompare(b.d || '') || (a.at || '').localeCompare(b.at || ''));
}

/**
 * 人ごとにまとめる
 *
 * 並びは、クローズの担当者プルダウンと同じ順番です。
 * 月が変わっても同じ場所に同じ人がいる方が、探しやすいためです
 * （順番を変えたいときは、マネージの「担当者」で並べ替えます）。
 *
 * 立て替えが1件もない人も、¥0 として行を出します。
 * 「この人はまだ入れていないのか、それとも本当に0円なのか」が
 * ひと目で分かるようにするためです（配達記録の表と同じ考え方）。
 *
 * 担当者リストにない名前（辞めた方など）は、記録があるときだけ
 * 一番下に出ます。
 */
function expenseByPerson(rec) {
  const order = Staff.list();
  const map = new Map();
  order.forEach((name) => map.set(name, []));   // 0円の人も行を出すため、先に並べておく

  expenseEntries(rec).forEach((e) => {
    const name = e.by || '（名前なし）';
    if (!map.has(name)) map.set(name, []);
    map.get(name).push(e);
  });
  const rank = (name) => {
    const i = order.indexOf(name);
    return i < 0 ? order.length : i;   // リストにない人は下へ
  };

  return [...map.entries()]
    .map(([name, list]) => ({
      name,
      list,
      total: list.reduce((t, e) => t + (Number(e.yen) || 0), 0),
      paid: (rec.items || {})[expensePaidKey(name)] || null,
    }))
    // リストにない人どうしは、金額の大きい順に並べます
    .sort((a, b) => rank(a.name) - rank(b.name) || b.total - a.total);
}

/* ------------------------------------------------------------
 *  一覧に出す行（★1件 ＝ 1行）
 *
 *  ★2026-10-01、ko-dai さんの指示で**まとめるのをやめました。**
 *    前はキャッチだけ「日付 × 立て替えた人 × 店舗」で1行にまとめ、
 *    合計の人数と金額を出していました（2名100円 と 3名150円 → 5名250円）。
 *    ★**入れたとおりに見えないと、入れまちがいに気づけません。**
 *    いまは、どの種類も**入れた1件がそのまま1行**です。
 *
 *  渡した相手は一覧には出しません。キャッチの行の「明細」を押すと、
 *  その日・その人・その店舗の分を1件ずつ見て、直したり消したりできます。
 *
 *  ★`people` はキャッチ以外は 0 です（人数を持たない種類のため）。
 *    `isCatch` は「明細」ボタンを出すかどうかに使います。
 * ---------------------------------------------------------- */
function 明細の行(list) {
  return list.map((e) => ({
    d: e.d || '',
    by: e.by || '',
    store: e.store || '',
    list: [e],
    people: e.kind === 'catch' ? (Number(e.people) || 0) : 0,
    yen: Number(e.yen) || 0,
    isCatch: e.kind === 'catch',
  }));
}

/**
 * 行の領収書のしるし（1件 ＝ 1行なので ◯ か × だけです）
 *
 * ★まとめていたころは「まざっている → △」がありました。
 *   2026-10-01 にまとめるのをやめたので、△ は出ません。
 */
function rowReceipt(e) {
  return e && e.receipt
    ? { mark: '◯', none: false, title: '領収書あり' }
    : { mark: '×', none: true, title: '領収書なし' };
}

function yenText(n) {
  return '¥' + (Number(n) || 0).toLocaleString('ja-JP');
}

/**
 * 金額を「¥ だけ小さく、数字は大きく」出す
 *
 * 帳簿らしい見え方にするためのものです。¥ を消してしまうと
 * 何の数字か分からなくなるので、消さずに控えめにしています。
 */
function yenMarkup(n) {
  return `<span class="yen-mark">¥</span>${(Number(n) || 0).toLocaleString('ja-JP')}`;
}

function renderExpense() {
  const rec = expenseRec();
  const people = expenseByPerson(rec);
  // 立て替えがあった人だけ。人数や未精算の数は、この人たちで数えます
  // （0円の人は「渡すものがない」ので、精算のしようがありません）
  const paying = people.filter((p) => p.total > 0);
  const total = paying.reduce((t, p) => t + p.total, 0);
  const unpaid = paying.filter((p) => !(p.paid && p.paid.done));

  const unpaidYen = unpaid.reduce((t, p) => t + p.total, 0);

  el.expenseMonth.textContent = `${state.y}年${state.m}月`;

  /* ---- 表紙の数字 ---- */
  el.expenseTotalYen.innerHTML = yenMarkup(total);
  el.expenseUnpaidYen.innerHTML = yenMarkup(unpaidYen);
  el.expensePeople.innerHTML =
    `${paying.length}<span class="ledger-figure__unit">人</span>`;
  // 渡していない分が残っている月だけ、この数字に色を付けます
  el.expenseUnpaidBox.classList.toggle('is-on', unpaidYen > 0);
  // 数字を出しているので、下の一文は「記録がない」ときの案内だけにします
  el.expenseSummary.textContent = paying.length ? '' : 'この月の記録はまだありません。';
  el.expenseSummary.classList.toggle('is-hidden', paying.length > 0);
  renderExpenseSize();

  /* ---- 上の表：人ごとの合計と精算（スプレッドシートの「N月合計」） ---- */
  el.expenseTotalWrap.classList.toggle('is-hidden', people.length === 0);
  el.expenseTotals.innerHTML = '';
  people.forEach((p) => {
    const done = !!(p.paid && p.paid.done);
    const zero = p.total === 0;
    const tr = document.createElement('tr');
    if (done) tr.className = 'is-paid';
    else if (zero) tr.className = 'is-zero';   // 立て替えがない人は色を落とす

    const name = document.createElement('td');
    name.className = 'exp-total__name';
    name.textContent = p.name;

    const yenTd = document.createElement('td');
    yenTd.className = 'exp-total__yen';
    if (zero) yenTd.textContent = '—';
    else yenTd.innerHTML = yenMarkup(p.total);

    const act = document.createElement('td');
    // 0円の人には精算ボタンを出しません（押しても渡すものがないため）
    if (!zero) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'exp-paid-btn' + (done ? ' is-done' : '');
      btn.textContent = done ? '済 ' + (shortDate(p.paid.at) || '') : '精算';
      btn.title = done ? '押すと精算をとり消します' : '現金を渡したら押します';
      btn.addEventListener('click', () => togglePaid(p));
      act.appendChild(btn);
    }

    tr.append(name, yenTd, act);
    el.expenseTotals.appendChild(tr);
  });

  /* ---- 一番下の合計行（帳簿の〆） ---- */
  el.expenseFoot.innerHTML = '';
  if (paying.length) {
    const tr = document.createElement('tr');
    tr.className = 'ledger-foot';
    tr.innerHTML =
      `<td class="exp-total__name">合計　<span class="ledger-foot__note">${paying.length}人</span></td>` +
      `<td class="exp-total__yen">${yenMarkup(total)}</td><td></td>`;
    el.expenseFoot.appendChild(tr);
  }

  /* ---- 下：人ごとの明細（立て替えがあった人だけ） ---- */
  el.expenseList.innerHTML = '';
  paying.forEach((p) => {
    const done = !!(p.paid && p.paid.done);
    // ★1件 ＝ 1行です（2026-10-01 からまとめません）
    const 明細行 = 明細の行(p.list);
    const card = document.createElement('section');
    card.className = 'exp-card' + (done ? ' is-paid' : '');

    const head = document.createElement('div');
    head.className = 'exp-card__head';
    // 名前・件数・その人の合計。上の表を見に戻らなくても分かるようにします
    // ★件数は「入れた件数」です（1件 ＝ 1行なので、下に出ている行の数と同じです）
    head.innerHTML =
      '<span class="exp-card__name"></span>' +
      `<span class="exp-card__count">${明細行.length}件</span>` +
      `<span class="exp-card__total">${yenMarkup(p.total)}</span>`;
    head.querySelector('.exp-card__name').textContent = p.name;
    if (done) {
      const tag = document.createElement('span');
      tag.className = 'exp-card__paid';
      tag.textContent = '精算済み ' + (shortDate(p.paid.at) || '');
      head.appendChild(tag);
    }
    card.appendChild(head);

    const list = document.createElement('ul');
    list.className = 'exp-rows';
    明細行.forEach((g) => {
      const e = g.list[0];
      const li = document.createElement('li');
      li.className = 'exp-row';
      const [, m, d] = (g.d || '').split('-');
      const receipt = rowReceipt(e);
      // キャッチは、その1件の人数で名前を作り直します（例：こじゃれキャッチ 3名）
      // ★消すときの確かめも同じ部品を通します（見た目と確認がずれないように）
      const label = expenseRowName(e);
      li.innerHTML =
        `<span class="exp-row__date">${m ? `${+m}/${+d}` : '—'}</span>` +
        '<span class="exp-row__label"></span>' +
        `<span class="exp-row__receipt${receipt.none ? ' is-none' : ''}"` +
        ` title="${receipt.title}">${receipt.mark}</span>` +
        `<span class="exp-row__yen">${yenMarkup(g.yen)}</span>`;
      li.querySelector('.exp-row__label').textContent = label;
      /* ★何件分かは添えません。1件 ＝ 1行なので、いつも1件です */

      /* ★ボタンは、どの行も多くて2つまでにします（2026-10-01）。
           `.exp-row` は名前だけが縮む作りなので、3つ並べると
           iPhone の幅で名前が2行に折り返します。
         ・まだ精算していない … 編集 と ×（キャッチも同じです）
         ・精算が済んでいる   … 直せないので、キャッチだけ「明細」（見るだけ） */
      if (g.isCatch && done) {
        // 精算が済むと直せませんが、渡した相手は見られるようにしておきます
        const open = document.createElement('button');
        open.type = 'button';
        open.className = 'row-edit';
        open.textContent = '明細';
        open.title = '渡した相手を見る';
        open.addEventListener('click', () => openCatchDetail(g));
        li.appendChild(open);
      } else if (!done) {
        // 精算が済むまでは、間違えて入れたものを直したり消したりできます
        const edit = document.createElement('button');
        edit.type = 'button';
        edit.className = 'row-edit';
        edit.textContent = '編集';
        edit.title = 'この1件を直す';
        edit.addEventListener('click', () => openExpenseForm(e));
        li.appendChild(edit);

        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'exp-row__del';
        del.textContent = '×';
        del.title = 'この1件を消す';
        del.addEventListener('click', () => removeExpense(e));
        li.appendChild(del);
      }
      list.appendChild(li);
    });
    card.appendChild(list);
    el.expenseList.appendChild(card);
  });
}

async function togglePaid(p) {
  const key = expenseMonthKey(state.y, state.m);
  const done = !!(p.paid && p.paid.done);
  if (done) {
    const ok = await askConfirm({
      item: p.name,
      message: '精算済みをとり消します。よろしいですか？',
    });
    if (!ok) return;
    Store.setItem(EXPENSE_STORE, key, expensePaidKey(p.name), { done: false, by: '' });
  } else {
    const ok = await askConfirm({
      item: `${p.name}　${yenText(p.total)}`,
      message: `${state.m}月分を現金で渡したことにします。よろしいですか？`,
      okLabel: '渡した',
    });
    if (!ok) return;
    Store.setItem(EXPENSE_STORE, key, expensePaidKey(p.name), { done: true, by: p.name });
  }
  renderExpense();
  renderSyncStatus();
}

/**
 * 画面に出ている行の名前（消すときの確かめに使います）
 *
 * ★一覧は `expenseLabelOf` で名前を作り直しています（取り込んだ記録は
 *   表に書いてあった文字がそのまま `label` に入っていて、形が違うためです）。
 *   **確認の画面と、押した行の見た目は、同じでないと困ります。**
 */
function expenseRowName(e) {
  return e.kind === 'catch'
    ? expenseLabelOf('catch', e.store, Number(e.people) || 0)
    : (e.label || '（項目なし）');
}

async function removeExpense(e) {
  /* ★キャッチは渡した相手も添えます。同じ日・同じ店舗・同じ人数・同じ金額が
     2件あると、相手がないと**どちらを消すのか見分けられません。**
     戻せない操作なので、ここは見分けが付くようにしておきます */
  // ★まいと（キャッチだけの行き先）は渡した相手がいません。名前は内容（「まいとキャッチ◯名」）に出ているので、ここでは足しません
  const 相手 = (e.kind === 'catch' && (e.who || '').trim()) ? `　→ ${e.who.trim()}` : '';
  const ok = await askConfirm({
    item: `${expenseRowName(e)}${相手}　${yenText(e.yen)}`,
    message: 'この1件を消します。よろしいですか？',
    okLabel: '消す',
    danger: true,
  });
  if (!ok) return;
  // 金額を0にすると一覧から外れます（消したことも同期で全端末に伝わります）
  Store.setItem(EXPENSE_STORE, expenseMonthKey(state.y, state.m), e.id, { yen: 0, done: false });
  renderLedger();
  renderSyncStatus();
}

/**
 * お金の一覧を出しなおす
 *
 * 現金支払い管理表とキャッチ集計は同じ記録を見ているので、
 * どちらから直しても、いま開いている方を出しなおします。
 */
function renderLedger() {
  if (state.view === 'catch') renderCatch();
  else renderExpense();
}

/* ---- 入力画面 ----
 *
 *  何も渡さなければ「新しく入れる」画面、
 *  一覧の「編集」から1件を渡すと「直す」画面になります。
 *  直したときは同じ番号に上書きするので、二重にはなりません。
 */
let expReceipt = true;
let expKind = '';     // 支払い項目の種類（parking / buy / catch / change / other）
let expStore = '';    // 買い出し・キャッチのときの店舗
let expEditing = null; // 直しているとき、その1件

/**
 * 「渡した相手」の選び方。店舗ごとにまとめて出します。
 * いま選んでいる店舗の人が一番上、そのあとに他店舗の人が続きます
 * （他店舗の子に渡すこともあるので、消さずに残しています）。
 */
function fillWhoOptions(who) {
  const map = CatchStaff.all();
  el.expWho.innerHTML = '<option value="">選んでください</option>';
  // ★キャッチだけの行き先（まいと）には渡した相手がいないので、一覧に出しません
  const order = pickableStores().map((x) => x.id).filter((id) => !isCatchOnlyStore(id))
    .sort((a, b) => (b === expStore ? 1 : 0) - (a === expStore ? 1 : 0));
  const known = [];
  order.forEach((id) => {
    const names = map[id] || [];
    if (!names.length) return;
    const g = document.createElement('optgroup');
    g.label = getStore(id).name;
    names.forEach((n) => {
      const o = document.createElement('option');
      o.value = n; o.textContent = n;
      g.appendChild(o);
      known.push(n);
    });
    el.expWho.appendChild(g);
  });
  const other = document.createElement('option');
  other.value = CATCH_OTHER;
  other.textContent = 'その他（名前を書く）';
  el.expWho.appendChild(other);
  el.expWho.value = (who && known.includes(who)) ? who : (who ? CATCH_OTHER : '');
}

function openExpenseForm(entry) {
  expEditing = entry || null;
  el.expDate.value = expEditing ? expEditing.d : ymd(TODAY.y, TODAY.m, TODAY.d);
  el.expLabel.value = '';
  el.expYen.value = expEditing ? expEditing.yen : '';
  el.expPeople.value = expEditing && expEditing.people ? expEditing.people : '';

  /* 渡した相手（キャッチのとき）。リストにない人は「その他」で名前を書きます */
  const who = expEditing ? (expEditing.who || '') : '';
  fillWhoOptions(who);
  el.expWhoFree.value = el.expWho.value === CATCH_OTHER ? who : '';
  el.expenseError.textContent = '';
  expReceipt = expEditing ? !!expEditing.receipt : true;
  expKind = expEditing ? (expEditing.kind || '') : '';
  expStore = expEditing ? (expEditing.store || '') : '';
  // 「その他」は内容を自由に書いているので、その文字も戻します
  if (expEditing && getExpenseKind(expKind) && getExpenseKind(expKind).free) {
    el.expLabel.value = expEditing.label || '';
  }
  renderReceiptSeg();

  el.expenseFormTitle.textContent = expEditing ? '記録を直す' : '立て替えを記録する';
  el.expenseSave.textContent = expEditing ? '直す' : '記録する';

  const names = Staff.list();
  // 担当者リストから消された人の記録を直すときも、その名前を残しておきます
  if (expEditing && expEditing.by && !names.includes(expEditing.by)) names.push(expEditing.by);
  el.expBy.innerHTML = '<option value="">選んでください</option>';
  names.forEach((n) => {
    const o = document.createElement('option');
    o.value = n;
    o.textContent = n;
    el.expBy.appendChild(o);
  });
  if (expEditing) el.expBy.value = expEditing.by || '';
  // ★立て替えた人で、まいと（キャッチだけの行き先）を出すかが変わります（catchOnlyPayers）
  el.expBy.onchange = () => renderExpenseForm();

  /* 支払い項目のボタン */
  el.expChips.innerHTML = '';
  EXPENSE_KINDS.forEach((kind) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'exp-chip';
    b.dataset.kind = kind.id;
    b.textContent = kind.name;
    b.addEventListener('click', () => { expKind = kind.id; renderExpenseForm(); });
    el.expChips.appendChild(b);
  });

  /* 店舗のボタン（買い出し・キャッチのときだけ出ます）
     まいと（CATCH_ONLY_STORES）は買い出しには出しません。
     お店ではないので、そこへ買い出しに行くことがないためです */
  el.expStores.innerHTML = '';
  pickableStores().forEach((s) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'exp-chip';
    b.dataset.store = s.id;
    if (CATCH_ONLY_STORES.some((x) => x.id === s.id)) b.dataset.catchOnly = '1';
    // 選んだときは、その店舗の色にします（一覧の店舗カードと同じ色）
    b.style.setProperty('--pick-color', s.color);
    // 略さない名前を出します（「おいでん」ではなく「おいでんテラス」）
    b.textContent = s.name;
    b.addEventListener('click', () => {
      expStore = s.id;
      fillWhoOptions(el.expWho.value === CATCH_OTHER ? el.expWhoFree.value : el.expWho.value);
      renderExpenseForm();
    });
    el.expStores.appendChild(b);
  });

  renderExpenseForm();
  el.expenseModal.classList.remove('is-hidden');
}

/** 選んだ項目に合わせて、下の入力欄を出し入れします */
function renderExpenseForm() {
  const kind = getExpenseKind(expKind);
  const isCatch = !!(kind && kind.who);
  [...el.expChips.children].forEach((b) => b.classList.toggle('is-on', b.dataset.kind === expKind));

  /* まいと（キャッチだけの行き先）は、**キャッチのときで、マネージで登録した人が立て替えたときだけ**出します
     （2026-10-16、ko-dai さんの指示。前はキャッチなら誰のときでも出す作りで、保留にしてありました）。
     出さなくなったときは、選んだままにならないよう外します（見えないものが選ばれている状態を作らない） */
  const by = el.expBy.value;
  [...el.expStores.children].forEach((b) => {
    const only = b.dataset.catchOnly === '1';
    const 出す = !only || (isCatch && !!by && catchOnlyPayers(b.dataset.store).includes(by));
    b.classList.toggle('is-hidden', !出す);
    /* ★札そのものに「表示しない」を付けます（2026-10-16）。
         `css/style.css`（本部の持ちもの）に `.exp-chip.is-hidden` の決まりがなく、印だけでは隠れませんでした
         （まいとは保留で札が作られていなかったので、今まで気づきませんでした）。
         押せないのに見えている札になっていたため、ここで直接隠します */
    b.style.display = 出す ? '' : 'none';
    if (!出す && expStore === b.dataset.store) expStore = '';
    b.classList.toggle('is-on', b.dataset.store === expStore);
  });
  // ★まいとを選んだときは、渡した相手を入れません（まいとの名前で集計に出ます）
  const 行き先だけ = isCatchOnlyStore(expStore);

  /* 渡した相手が要るかは日付で決まります（config.js の CATCH_WHO_FROM）。
     それより前の分は欄を出さず、人数と金額だけで記録できます。
     ★ここに月の名前を書かないこと。設定を動かしたとき、ここだけ古く残ります */
  const whoOn = isCatch && !行き先だけ && catchWhoNeeded(el.expDate.value);
  el.expStoreField.classList.toggle('is-hidden', !(kind && kind.store));
  el.expPeopleField.classList.toggle('is-hidden', !(kind && kind.people));
  el.expWhoField.classList.toggle('is-hidden', !whoOn);
  el.expWhoNote.classList.toggle('is-hidden', !(isCatch && !whoOn && !行き先だけ));
  if (isCatch && !whoOn && !行き先だけ) el.expWhoNote.innerHTML = catchWhoNoteText();
  el.expFreeField.classList.toggle('is-hidden', !(kind && kind.free));
  el.expWhoFree.classList.toggle('is-hidden', el.expWho.value !== CATCH_OTHER);
}

function renderReceiptSeg() {
  [...el.expReceiptSeg.querySelectorAll('.seg__btn')].forEach((b) => {
    b.classList.toggle('is-on', (b.dataset.receipt === '1') === expReceipt);
  });
}

function saveExpense() {
  const d = el.expDate.value;
  const by = el.expBy.value;
  const kind = getExpenseKind(expKind);
  // 全角で入っていても読めるよう、ここでも半角に直してから数字にします
  const people = Math.round(Number(toHalfWidthNumber(el.expPeople.value)));
  const y = Math.round(Number(toHalfWidthNumber(el.expYen.value)));
  const label = expenseLabelOf(expKind, expStore, people, el.expLabel.value);
  const who = el.expWho.value === CATCH_OTHER ? el.expWhoFree.value.trim() : el.expWho.value;

  if (!d) { el.expenseError.textContent = '支払った日を入れてください。'; return; }
  if (!by) { el.expenseError.textContent = '立て替えた人を選んでください。'; return; }
  if (!kind) { el.expenseError.textContent = '支払い項目を選んでください。'; return; }
  if (kind.store && !expStore) { el.expenseError.textContent = 'どの店舗かを選んでください。'; return; }
  if (kind.people && (!people || people <= 0)) { el.expenseError.textContent = '人数を入れてください。'; return; }
  // 渡した相手が要るかは日付で決まります（config.js の CATCH_WHO_FROM）。★まいとは要りません
  const 行き先だけ = isCatchOnlyStore(expStore);
  if (kind.who && !行き先だけ && catchWhoNeeded(d) && !who) {
    el.expenseError.textContent = '渡した相手を選んでください。';
    return;
  }
  if (!label) { el.expenseError.textContent = '内容を入れてください。'; return; }
  if (!y || y <= 0) { el.expenseError.textContent = '金額を入れてください。'; return; }

  // 入れ先は「支払った日の月」。月をまたいで入れても、正しい月に入ります
  const [yy, mm] = d.split('-').map(Number);
  const key = expenseMonthKey(yy, mm);
  const id = expEditing ? expEditing.id
    : 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  // 直すときに日付を別の月へ動かした場合は、元の月から取り除いてから移します
  if (expEditing) {
    const from = expenseMonthKey(state.y, state.m);
    if (from !== key) Store.setItem(EXPENSE_STORE, from, id, { yen: 0, done: false });
  }

  Store.setItem(EXPENSE_STORE, key, id, {
    done: true, d, by, label, yen: y, receipt: expReceipt,
    // あとから店舗ごとに集計できるよう、選んだ内容もそのまま残します
    kind: expKind, store: expStore || '', people: kind.people ? people : 0,
    // ★まいと（キャッチだけの行き先）は、渡した相手を入れません（catchWhoName が「まいと」と出します）
    who: kind.who && !行き先だけ ? who : '',
  });

  // 入れた月を表示する（先月分を入れたときも、その場で確かめられます）
  state.y = yy;
  state.m = mm;
  el.expenseModal.classList.add('is-hidden');
  writeHash();
  renderLedger();
  renderSyncStatus();
}

/* ------------------------------------------------------------
 *  キャッチ集計
 *
 *  現金支払い管理表に入れた「キャッチ」だけを取り出して、
 *  その月に 店舗ごとで 何人つれてきて いくら払ったか を出します。
 * ---------------------------------------------------------- */
function catchByStore() {
  const entries = expenseEntries(expenseRec()).filter((e) => e.kind === 'catch');

  const map = new Map();
  const add = (id) => {
    if (!map.has(id)) map.set(id, { id, list: [], people: 0, yen: 0 });
    return map.get(id);
  };
  catchStoreIds().forEach(add);              // 0人の月でも行を出すため、先に並べておく
  entries.forEach((e) => {
    const row = add(e.store || '');
    row.list.push(e);
    row.people += Number(e.people) || 0;
    row.yen += Number(e.yen) || 0;
  });

  return [...map.values()].filter((r) => r.id || r.list.length);
}

/* ------------------------------------------------------------
 *  キャッチのランキング
 *
 *  「誰に いくら渡したか」で数えます。相手は現金支払い管理表の
 *  キャッチの記録に入っている who です。
 *
 *  ★並びは人数の多い順です（2026-11-25、ko-dai さんの指示。前は金額の多い順）。
 *    1人あたりの金額は人によって違う（50円・100円など）ので、金額順と人数順は並びが変わります。
 *    割合の帯と円グラフも人数で測ります（金額で測ると、上の人より下の人の帯が長くなるため）
 * ---------------------------------------------------------- */

/** ランキングを「この月」で見るか「全て」で見るか */
let rankRange = 'near';
/** 店舗でしぼる（空なら全店舗＝会社全部） */
let rankFilter = '';

/** キャッチの記録を集めます（全てのときは、入っている月を全部読みます） */
function catchEntriesFor(range) {
  if (range !== 'all') {
    return expenseEntries(expenseRec()).filter((e) => e.kind === 'catch');
  }
  const dump = Store.adapter.dump();
  const out = [];
  Object.keys(dump).forEach((key) => {
    if (!key.startsWith(EXPENSE_STORE + '/')) return;
    const items = (dump[key] || {}).items || {};
    Object.keys(items).forEach((id) => {
      const v = items[id];
      if (v && v.yen && v.kind === 'catch') out.push({ id, ...v });
    });
  });
  return out;
}

/** 人ごとに足して、人数の多い順に並べます（人数が同じなら金額の多い順） */
function catchRanking(range, storeId) {
  const map = new Map();
  catchEntriesFor(range)
    .filter((e) => !storeId || e.store === storeId)
    .forEach((e) => {
      // ★まいと（キャッチだけの行き先）は、渡した相手の代わりに「まいと」の名前で数えます
      const name = catchWhoName(e) || '（相手なし）';
      if (!map.has(name)) map.set(name, { name, people: 0, yen: 0, count: 0 });
      const r = map.get(name);
      r.people += Number(e.people) || 0;
      r.yen += Number(e.yen) || 0;
      r.count += 1;
    });
  return [...map.values()].sort((a, b) => b.people - a.people || b.yen - a.yen
    || a.name.localeCompare(b.name, 'ja'));
}

/* 円グラフと帯の色。上位8人まで色を分けて、それより下は灰色にまとめます。
   明るい画面でも暗い画面でも読める明るさにそろえてあります */
const RANK_COLORS = ['#2f9e6e', '#3d7fd6', '#e0892c', '#9a63cf', '#d1566d',
  '#2fa3b5', '#8c9a35', '#b4713f'];
const RANK_REST_COLOR = '#98a2ac';
const RANK_TOP = 8;

function rankColor(i) { return i < RANK_TOP ? RANK_COLORS[i] : RANK_REST_COLOR; }

/** 円グラフに出す名前。長すぎると絵からはみ出すので、みじかくします */
function rankShortName(name) {
  return name.length > 6 ? `${name.slice(0, 5)}…` : name;
}

/** 人数の割合を、まんなかに合計を出した円グラフ（ドーナツ）にします
 *  ★index.html の下の字は「金額の割合」のままなので、ここで書き直します（index.html は本部の持ち物） */
function renderRankPie(list) {
  const total = list.reduce((t, r) => t + r.people, 0);
  const cap = el.rankPie.querySelector('.rank-pie__cap');
  if (cap) cap.textContent = '人数の割合';
  el.rankPie.classList.toggle('is-hidden', !total);
  if (!total) { el.rankPieBox.innerHTML = ''; return; }

  // 上位8人はそのまま。9人目からは「他」にひとまとめ。★人数が0の人は輪に出しません（細い線が残るため）
  const parts = list.slice(0, RANK_TOP).filter((r) => r.people > 0).map((r) => ({
    name: r.name, people: r.people, color: RANK_COLORS[list.indexOf(r)],
  }));
  const restPeople = list.slice(RANK_TOP).reduce((t, r) => t + r.people, 0);
  if (restPeople) {
    const rest = list.slice(RANK_TOP).filter((r) => r.people > 0).length;
    parts.push({ name: `他${rest}人`, people: restPeople, color: RANK_REST_COLOR });
  }

  /* 輪のかたち。まわりに名前を出すので、横長の絵にしています */
  const VW = 220, VH = 158;                 // 絵ぜんたいの大きさ
  const CX = 110, CY = 79;                  // 輪のまんなか
  const R = 46, BAND = 17;                  // 半径と、輪の太さ
  const OUT = R + BAND / 2;                 // 輪の外がわ
  const C = 2 * Math.PI * R;
  const gap = parts.length > 1 ? C * 0.008 : 0;   // 色と色のあいだの細いすき間

  let acc = 0;
  const marks = [];
  const arcs = parts.map((p) => {
    const f = p.people / total;
    // その色のまん中の向き（12時から時計まわり）
    marks.push({ ...p, f, mid: (acc + f / 2) * 2 * Math.PI - Math.PI / 2 });
    const len = f * C;
    const draw = Math.max(len - gap, 0.6);
    const off = -acc * C;
    acc += f;
    return `<circle class="rank-pie__arc" cx="${CX}" cy="${CY}" r="${R}" stroke="${p.color}"
        stroke-width="${BAND}"
        stroke-dasharray="${draw.toFixed(2)} ${(C - draw).toFixed(2)}"
        stroke-dashoffset="${off.toFixed(2)}" transform="rotate(-90 ${CX} ${CY})"></circle>`;
  }).join('');

  /* ---- まわりに出す名前。細すぎる色は出しません（重なって読めなくなるため） ---- */
  const labels = marks.filter((m) => m.f >= 0.015);
  const right = [], left = [];
  labels.forEach((m) => {
    m.dir = Math.cos(m.mid) >= 0 ? 1 : -1;
    m.y0 = CY + (OUT + 7) * Math.sin(m.mid);
    (m.dir > 0 ? right : left).push(m);
  });
  // 上から順にならべ、近すぎるものは下へずらして重なりを防ぎます
  const STEP = 12, TOP = 11, BOTTOM = VH - 9;
  [right, left].forEach((side) => {
    side.sort((a, b) => a.y0 - b.y0);
    let y = TOP;
    side.forEach((m) => { m.y = Math.max(m.y0, y); y = m.y + STEP; });
    const over = side.length ? side[side.length - 1].y - BOTTOM : 0;
    if (over > 0) side.forEach((m) => { m.y = Math.max(m.y - over, TOP); });
  });

  const leads = labels.map((m) => {
    const x0 = CX + OUT * Math.cos(m.mid), y0 = CY + OUT * Math.sin(m.mid);
    const x1 = CX + (OUT + 6) * Math.cos(m.mid), y1 = CY + (OUT + 6) * Math.sin(m.mid);
    const lx = CX + m.dir * 64;
    return `<polyline class="rank-pie__lead" stroke="${m.color}"
        points="${x0.toFixed(1)},${y0.toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)} `
      + `${(lx - m.dir * 4).toFixed(1)},${m.y.toFixed(1)}"></polyline>`;
  }).join('');

  const texts = labels.map((m) => {
    const nm = rankShortName(m.name);
    // 長い名前は少し小さくして、絵からはみ出さないようにします
    const fs = nm.length >= 6 ? 5.2 : nm.length >= 5 ? 6 : 7;
    const lx = CX + m.dir * 64;
    return `<text class="rank-pie__label" x="${lx}" y="${(m.y + 2.4).toFixed(1)}"
        text-anchor="${m.dir > 0 ? 'start' : 'end'}" style="font-size:${fs}px">`
      + '<tspan class="rank-pie__labelName"></tspan>'
      + `<tspan class="rank-pie__labelPct" dx="2.5" style="font-size:${(fs * 0.82).toFixed(1)}px">`
      + `${Math.round(m.f * 100)}%</tspan></text>`;
  }).join('');

  const yen = list.reduce((t, r) => t + r.yen, 0);
  // まんなかの金額は、けたが増えたら小さくして輪からはみ出さないようにします
  const fs = yen >= 10000000 ? 9 : yen >= 1000000 ? 10.5 : 12;
  el.rankPieBox.innerHTML = `
    <svg class="rank-pie__svg" viewBox="0 0 ${VW} ${VH}" role="img"
         aria-label="渡した相手ごとの人数の割合">
      <circle class="rank-pie__hole" cx="${CX}" cy="${CY}" r="${R}"
              stroke-width="${BAND}"></circle>
      ${arcs}
      ${leads}
      ${texts}
      <text class="rank-pie__yen" x="${CX}" y="${CY - 1}" style="font-size:${fs}px">¥${yen.toLocaleString('ja-JP')}</text>
      <text class="rank-pie__people" x="${CX}" y="${CY + 10}">${total.toLocaleString('ja-JP')}名</text>
    </svg>`;

  // 名前はそのまま入れると危ないので、DOMで入れます
  [...el.rankPieBox.querySelectorAll('.rank-pie__labelName')].forEach((t, i) => {
    t.textContent = rankShortName(labels[i].name);
  });
  // マウスを乗せると、正しい名前と割合が出ます
  [...el.rankPieBox.querySelectorAll('.rank-pie__arc')].forEach((c, i) => {
    const t = document.createElementNS('http://www.w3.org/2000/svg', 'title');
    t.textContent = `${parts[i].name}　${((parts[i].people / total) * 100).toFixed(1)}%`;
    c.appendChild(t);
  });
}

function renderCatchRank() {
  const all = catchRanking(rankRange, '');
  const list = catchRanking(rankRange, rankFilter);

  el.rankCount.textContent = list.length ? `（${list.length}人）` : '';

  /* ---- 店舗でしぼるボタン ---- */
  el.rankFilter.innerHTML = '';
  const chip = (id, label) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'exp-chip' + (rankFilter === id ? ' is-on' : '');
    b.dataset.store = id;
    if (id) b.style.setProperty('--pick-color', getStore(id).color);
    b.textContent = label;
    b.addEventListener('click', () => { rankFilter = id; renderCatchRank(); });
    el.rankFilter.appendChild(b);
  };
  chip('', '全店舗');
  catchStoreIds().forEach((id) => chip(id, getStore(id).name));

  /* ---- 順位 ---- */
  el.rankRows.innerHTML = '';
  if (!list.length) {
    const tr = document.createElement('tr');
    tr.innerHTML = '<td class="exp-total__name" colspan="5">キャッチの記録がありません。</td>';
    el.rankRows.appendChild(tr);
    el.rankFoot.innerHTML = '';
    renderRankPie([]);
    return;
  }

  const total = list.reduce((t, r) => t + r.yen, 0);
  const peopleTotal = list.reduce((t, r) => t + r.people, 0);

  // 人数が同じなら同じ順位にします
  let rank = 0, prev = null;
  list.forEach((r, i) => {
    if (prev === null || r.people !== prev) rank = i + 1;
    prev = r.people;

    const tr = document.createElement('tr');
    if (rank <= 3) tr.classList.add('is-top', 'is-top' + rank);

    const no = document.createElement('td');
    no.className = 'rank-no';
    no.textContent = rank;

    const name = document.createElement('td');
    name.className = 'exp-total__name rank-name';
    const dot = document.createElement('span');
    dot.className = 'rank-dot';
    dot.style.background = rankColor(i);
    name.append(dot, document.createTextNode(r.name));

    const people = document.createElement('td');
    people.className = 'exp-total__yen';
    people.innerHTML = r.people ? `${r.people.toLocaleString('ja-JP')}<span class="ledger-unit">名</span>` : '—';

    const yen = document.createElement('td');
    yen.className = 'exp-total__yen';
    yen.innerHTML = yenMarkup(r.yen);

    /* 帯の長さ＝全体の人数に占める割合。表の右にあく場所を、この帯でうめます */
    const pct = peopleTotal ? (r.people / peopleTotal) * 100 : 0;
    const share = document.createElement('td');
    share.className = 'rank-share';
    share.innerHTML = '<span class="rank-share__in">'
      + `<span class="rank-bar"><i style="width:${pct.toFixed(1)}%;`
      + `background:${rankColor(i)}"></i></span>`
      + `<b class="rank-pct">${pct.toFixed(1)}<span class="ledger-unit">%</span></b></span>`;

    tr.append(no, name, people, yen, share);
    el.rankRows.appendChild(tr);
  });

  /* ---- 合計 ---- */
  el.rankFoot.innerHTML =
    '<tr class="ledger-foot"><td class="exp-total__name" colspan="2">合計</td>'
    + `<td class="exp-total__yen">${peopleTotal.toLocaleString('ja-JP')}<span class="ledger-unit">名</span></td>`
    + `<td class="exp-total__yen">${yenMarkup(total)}</td>`
    + '<td class="rank-share"><span class="rank-share__in"><b class="rank-pct">100'
    + '<span class="ledger-unit">%</span></b></span></td></tr>';

  renderRankPie(list);

  // 全店舗の人数と合わないときは、しぼっていることが分かるようにします
  el.rankNote.classList.toggle('is-hidden', !all.length);
}

function renderCatch() {
  renderCatchRank();
  const rows = catchByStore();
  const people = rows.reduce((t, r) => t + r.people, 0);
  const total = rows.reduce((t, r) => t + r.yen, 0);

  el.catchMonth.textContent = `${state.y}年${state.m}月`;
  el.catchPeopleTotal.innerHTML = `${people}<span class="ledger-figure__unit">名</span>`;
  el.catchYenTotal.innerHTML = yenMarkup(total);
  el.catchSummary.textContent = people ? '' : 'この月のキャッチの記録はまだありません。';
  el.catchSummary.classList.toggle('is-hidden', people > 0);

  el.catchTotals.innerHTML = '';
  rows.forEach((r) => {
    const tr = document.createElement('tr');
    if (!r.people) tr.className = 'is-zero';   // 0人の店舗は色を落とす

    const name = document.createElement('td');
    name.className = 'exp-total__name';
    name.textContent = r.id ? getStore(r.id).name : '（店舗なし）';
    // 店舗の色を細い帯で添えます（一覧画面の店舗カードと同じ色）
    if (r.id && r.people) tr.style.setProperty('--row-color', getStore(r.id).color);

    const p = document.createElement('td');
    p.className = 'exp-total__yen';
    p.innerHTML = r.people ? `${r.people}<span class="ledger-unit">名</span>` : '—';

    const y = document.createElement('td');
    y.className = 'exp-total__yen';
    y.innerHTML = r.yen ? yenMarkup(r.yen) : '—';

    tr.append(name, p, y);
    el.catchTotals.appendChild(tr);
  });

  /* ---- 一番下の合計行 ---- */
  el.catchFoot.innerHTML = '';
  if (people) {
    const tr = document.createElement('tr');
    tr.className = 'ledger-foot';
    tr.innerHTML =
      '<td class="exp-total__name">合計</td>' +
      `<td class="exp-total__yen">${people}<span class="ledger-unit">名</span></td>` +
      `<td class="exp-total__yen">${yenMarkup(total)}</td>`;
    el.catchFoot.appendChild(tr);
  }

  /* ---- 店舗ごとの明細 ---- */
  el.catchList.innerHTML = '';
  rows.filter((r) => r.list.length).forEach((r) => {
    // ★1件 ＝ 1行です（2026-10-01 からまとめません。店舗はこのカードの店舗）
    const 明細行 = 明細の行(r.list);
    const card = document.createElement('section');
    card.className = 'exp-card';
    // 左の帯と店舗名の色。一覧画面の店舗カードと同じ色を使います
    if (r.id) card.style.setProperty('--card-color', getStore(r.id).color);

    const head = document.createElement('div');
    head.className = 'exp-card__head';
    head.innerHTML =
      '<span class="exp-card__name"></span>' +
      `<span class="exp-card__count">${r.people}名</span>` +
      `<span class="exp-card__total">${yenMarkup(r.yen)}</span>`;
    head.querySelector('.exp-card__name').textContent = r.id ? getStore(r.id).name : '（店舗なし）';
    card.appendChild(head);

    const list = document.createElement('ul');
    list.className = 'exp-rows';
    明細行.forEach((g) => {
      const li = document.createElement('li');
      li.className = 'exp-row';
      const [, m, d] = (g.d || '').split('-');
      li.innerHTML =
        `<span class="exp-row__date">${m ? `${+m}/${+d}` : '—'}</span>` +
        '<span class="exp-row__label"></span>' +
        `<span class="exp-row__yen">${yenMarkup(g.yen)}</span>`;
      // 人数 → 立て替えた人 の順に出します（渡した相手は「明細」の中）
      const labelEl = li.querySelector('.exp-row__label');
      labelEl.textContent = `${g.people}名${g.by ? '　立替 ' + g.by : ''}`;

      const open = document.createElement('button');
      open.type = 'button';
      open.className = 'row-edit';
      open.textContent = '明細';
      open.title = '渡した相手を見る・直す';
      open.addEventListener('click', () => openCatchDetail(g));
      li.appendChild(open);

      list.appendChild(li);
    });
    card.appendChild(list);
    el.catchList.appendChild(card);
  });
}

/* ------------------------------------------------------------
 *  キャッチの明細（まとめた1行の中身）
 *
 *  一覧では「日付 × 立て替えた人 × 店舗」で1行にまとめているので、
 *  誰にいくら渡したかは、この画面で見て、1件ずつ直します。
 * ---------------------------------------------------------- */

/** いま開いているかたまり。{ d, by, store } */
let catchDetail = null;

function openCatchDetail(g) {
  catchDetail = { d: g.d, by: g.by, store: g.store };
  renderCatchDetail();
  el.catchDetailModal.classList.remove('is-hidden');
}

function closeCatchDetail() {
  catchDetail = null;
  el.catchDetailModal.classList.add('is-hidden');
}

/** 「8/6（水）」のかたち */
function catchDetailDate(str) {
  const [y, m, d] = (str || '').split('-').map(Number);
  if (!y || !m || !d) return '日付なし';
  return `${m}/${d}（${DOW[new Date(y, m - 1, d).getDay()]}）`;
}

/**
 * 中身を出す
 *
 * 開いたまま直したり消したりできるので、そのつど数えなおします。
 * 全部消して空になったら、この画面は閉じます。
 */
function renderCatchDetail() {
  if (!catchDetail) return;
  const { d, by, store } = catchDetail;
  const rec = expenseRec();
  const list = expenseEntries(rec).filter((e) => e.kind === 'catch'
    && (e.d || '') === d && (e.by || '') === by && (e.store || '') === store);
  if (!list.length) { closeCatchDetail(); return; }

  const people = list.reduce((t, e) => t + (Number(e.people) || 0), 0);
  const yen = list.reduce((t, e) => t + (Number(e.yen) || 0), 0);
  // 精算が済んだ月の分は、金額が変わってしまうと困るので直せなくします
  const paid = (rec.items || {})[expensePaidKey(by)];
  const locked = !!(paid && paid.done);

  /* 見出し：いつ・どの店舗・誰が立て替えたか */
  el.catchDetailHead.textContent =
    `${catchDetailDate(d)}　${store ? getStore(store).name : '（店舗なし）'}　立替 ${by || '（名前なし）'}`;
  // 店舗の色を細い帯で添えます（キャッチ集計のカードと同じ色）
  el.catchDetailHead.style.setProperty('--card-color', store ? getStore(store).color : 'var(--money)');

  /* 1件ずつ：渡した相手・人数・金額 */
  el.catchDetailList.innerHTML = '';
  list.forEach((e) => {
    const li = document.createElement('li');
    li.className = 'catch-detail__row';
    li.innerHTML =
      '<span class="catch-detail__who"></span>' +
      `<span class="catch-detail__people">${Number(e.people) || 0}<span class="ledger-unit">名</span></span>` +
      `<span class="catch-detail__yen">${yenMarkup(e.yen)}</span>`;
    li.querySelector('.catch-detail__who').textContent = catchWhoName(e) || '（相手なし）';

    if (!locked) {
      const act = document.createElement('span');
      act.className = 'catch-detail__act';

      const edit = document.createElement('button');
      edit.type = 'button';
      edit.className = 'row-edit';
      edit.textContent = '直す';
      edit.title = 'この1件を直す';
      edit.addEventListener('click', () => {
        closeCatchDetail();
        openExpenseForm(e);
      });
      act.appendChild(edit);

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'exp-row__del';
      del.textContent = '×';
      del.title = 'この1件を消す';
      del.addEventListener('click', async () => {
        await removeExpense(e);
        renderCatchDetail();   // 消したあとの中身を出しなおす
      });
      act.appendChild(del);

      li.appendChild(act);
    }
    el.catchDetailList.appendChild(li);
  });

  /* 一番下の合計。ボタンの場所は空のまま置いて、金額の位置をそろえます */
  el.catchDetailFoot.innerHTML =
    `<span class="catch-detail__who">合計　<span class="ledger-foot__note">${list.length}件</span></span>` +
    `<span class="catch-detail__people">${people}<span class="ledger-unit">名</span></span>` +
    `<span class="catch-detail__yen">${yenMarkup(yen)}</span>` +
    (locked ? '' : '<span class="catch-detail__act"></span>');

  el.catchDetailNote.textContent = locked
    ? '精算が済んでいるので、直したり消したりはできません。'
    : '';
  el.catchDetailNote.classList.toggle('is-hidden', !locked);
}

/* ============================================================
 *  精算履歴（経理担当だけ・T3 Works Mine にしか出しません）
 *
 *  その月分をまとめて会社の口座から払った記録です。
 *  金額はここでは持たず、現金支払い管理表から毎回計算します。
 *  スプレッドシートで  ='1月'!C17  と参照していたのと同じで、
 *  あとから明細を直せば、この表の金額も勝手に付いてきます。
 * ============================================================ */

/** その月の立替の合計（現金支払い管理表の合計と同じ数字） */
function expenseTotalOf(y, m) {
  const rec = Store.getDay(EXPENSE_STORE, expenseMonthKey(y, m));
  return expenseEntries(rec).reduce((t, e) => t + (Number(e.yen) || 0), 0);
}

/** その月の精算（まだなら null） */
function settleOf(y, m) {
  const rec = Store.getDay(EXPENSE_STORE, expenseMonthKey(y, m));
  const s = (rec.items || {})[SETTLE_KEY];
  return s && s.d ? s : null;
}

/**
 * 精算日と出金口座を入れられる状態か
 *
 * 経理担当も現場の T3 Works を使うので、この画面は誰でも開けます。
 * そのかわり、ひらいた直後は必ず「見るだけ」にしておき、
 * 🔒 をわざと押したときだけ入力できるようにします。
 * 画面を出入りすると false に戻ります（触りっぱなしを防ぐため）。
 */
let settleUnlocked = false;

/** 1年12か月分の行 */
function settleRows(y) {
  const rows = [];
  for (let m = 1; m <= 12; m++) {
    rows.push({ y, m, yen: expenseTotalOf(y, m), settle: settleOf(y, m) });
  }
  return rows;
}

function renderSettle() {
  const rows = settleRows(state.y);
  const total = rows.reduce((t, r) => t + r.yen, 0);
  const first = rows.slice(0, 6).reduce((t, r) => t + r.yen, 0);   // 上半期
  const last = rows.slice(6).reduce((t, r) => t + r.yen, 0);       // 下半期
  // 金額があるのに精算日が入っていない月＝まだ払っていない月
  const yet = rows.filter((r) => r.yen && !r.settle);

  el.settleYear.textContent = `${state.y}年`;
  el.settleSummary.textContent = total
    ? `年間 ${yenText(total)}　精算待ち ${yet.length}か月（${yenText(yet.reduce((t, r) => t + r.yen, 0))}）`
    : 'この年の記録はまだありません。';

  el.settleRows.innerHTML = '';
  rows.forEach((r) => {
    const tr = document.createElement('tr');
    // 記録がない月は色を落とし、精算待ちの月は目立たせます
    if (!r.yen) tr.className = 'is-zero';
    else if (!r.settle) tr.className = 'is-yet';
    if (r.y === TODAY.y && r.m === TODAY.m) tr.classList.add('is-now');

    const month = document.createElement('td');
    month.className = 'exp-total__name';
    month.textContent = `${r.m}月`;

    const yen = document.createElement('td');
    yen.className = 'exp-total__yen';
    yen.innerHTML = r.yen ? yenMarkup(r.yen) : '—';

    const date = document.createElement('td');
    date.className = 'settle-cell';
    if (r.yen && !r.settle) date.classList.add('is-yet');
    const day = document.createElement('span');
    day.textContent = r.settle ? shortDate2(r.settle.d) : (r.yen ? '未精算' : '—');
    date.appendChild(day);
    // スマホでは出金口座の列を出さないので、その分をここに小さく添えます
    // （どちらを出すかは CSS が幅で決めます）
    if (r.settle && r.settle.label) {
      const sub = document.createElement('span');
      sub.className = 'settle-cell__acc';
      sub.textContent = r.settle.label;
      date.appendChild(sub);
    }

    const acc = document.createElement('td');
    acc.className = 'settle-cell';
    acc.textContent = (r.settle && r.settle.label) || '—';

    /* ---- 押すところ ----
       かぎを開けたときだけ、押せる形のボタンを出します。
       行のどこを押せばいいのか迷わないよう、
       「未精算」の文字ではなく、はっきりしたボタンにしています */
    const act = document.createElement('td');
    act.className = 'settle-act';
    if (r.yen && settleUnlocked) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'settle-btn' + (r.settle ? '' : ' is-todo');
      // 画面が狭いときは短い方だけ出します（どちらを出すかは CSS が決めます）
      btn.innerHTML = r.settle
        ? '直す'
        : '<span class="settle-btn__long">精算を入れる</span>'
          + '<span class="settle-btn__short">入れる</span>';
      btn.title = r.settle
        ? '精算日と出金口座を直します'
        : 'この月分を払ったら、精算日と出金口座を入れます';
      btn.addEventListener('click', () => openSettleForm(r));
      act.appendChild(btn);
    }

    tr.append(month, yen, date, acc, act);
    el.settleRows.appendChild(tr);
  });

  /* ---- 下の合計（スプレッドシートの F7・F13・C14 にあたる行） ---- */
  el.settleFoot.innerHTML = '';
  const foot = (label, yen, cls) => {
    const tr = document.createElement('tr');
    tr.className = 'settle-foot' + (cls ? ' ' + cls : '');
    tr.innerHTML =
      '<td class="exp-total__name"></td>' +
      `<td class="exp-total__yen">${yenMarkup(yen)}</td><td></td><td></td><td></td>`;
    tr.querySelector('.exp-total__name').textContent = label;
    el.settleFoot.appendChild(tr);
  };
  foot('1〜6月', first);
  foot('7〜12月', last);
  foot('年間合計', total, 'settle-foot--total ledger-foot');

  renderSettleLock();
}

/** 🔒 のボタンの見た目 */
function renderSettleLock() {
  const b = el.settleLockBtn;
  b.classList.toggle('is-on', settleUnlocked);
  b.setAttribute('aria-pressed', settleUnlocked ? 'true' : 'false');
  b.querySelector('.settle-lock__icon').textContent = settleUnlocked ? '✏️' : '🔒';
  b.querySelector('.settle-lock__name').textContent = settleUnlocked
    ? '入力できます'
    : '見るだけになっています';
  // スマホではボタンの文字が「入れる」に縮むので、文言は「右の緑のボタン」にしています
  b.querySelector('.settle-lock__sub').textContent = settleUnlocked
    ? '月の行の右にある緑のボタンを押してください（もう一度ここを押すと見るだけに戻ります）'
    : '経理担当の方は、ここを押すと精算を入れるボタンが出ます';
}

/** 2026-08-04 → 8/4 */
function shortDate2(str) {
  const [, m, d] = (str || '').split('-');
  return m ? `${+m}/${+d}` : '';
}

/* -------- 精算日と出金口座を入れる -------- */
let settleEditing = null;   // いま直している { y, m, yen, settle }

function openSettleForm(row) {
  settleEditing = row;
  el.settleFormTitle.textContent = `${row.y}年${row.m}月分の精算`;
  el.settleFormYen.textContent = yenText(row.yen);
  el.settleDate.value = (row.settle && row.settle.d) || ymd(TODAY.y, TODAY.m, TODAY.d);
  el.settleAccount.value = (row.settle && row.settle.label) || '';
  el.settleError.textContent = '';
  el.settleClear.classList.toggle('is-hidden', !row.settle);

  /* よく使う口座のボタン。過去に入れた口座もそのまま候補にします */
  const used = [];
  settleRows(row.y).forEach((r) => {
    const name = r.settle && r.settle.label;
    if (name && !used.includes(name)) used.push(name);
  });
  const names = [...new Set(SETTLE_ACCOUNTS.concat(used))];

  el.settleAccounts.innerHTML = '';
  names.forEach((name) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'exp-chip';
    b.textContent = name;
    b.addEventListener('click', () => {
      el.settleAccount.value = name;
      markSettleChips();
    });
    el.settleAccounts.appendChild(b);
  });
  markSettleChips();
  el.settleModal.classList.remove('is-hidden');
}

/** いま入っている口座と同じボタンに色を付ける */
function markSettleChips() {
  const now = el.settleAccount.value.trim();
  [...el.settleAccounts.children].forEach((b) => {
    b.classList.toggle('is-on', b.textContent === now);
  });
}

function saveSettle() {
  if (!settleEditing) return;
  const d = el.settleDate.value;
  const account = el.settleAccount.value.trim();
  if (!d) { el.settleError.textContent = '精算日を入れてください。'; return; }
  if (!account) { el.settleError.textContent = '出金口座を入れてください。'; return; }

  const { y, m } = settleEditing;
  Store.setItem(EXPENSE_STORE, expenseMonthKey(y, m), SETTLE_KEY, {
    done: true, d, label: account,
  });
  el.settleModal.classList.add('is-hidden');
  renderSettle();
  renderSyncStatus();
}

async function clearSettle() {
  if (!settleEditing) return;
  const { y, m } = settleEditing;
  const ok = await askConfirm({
    item: `${y}年${m}月分`,
    message: '精算日と出金口座を消して、「未精算」に戻します。立て替えの記録は消えません。',
    okLabel: '消す',
    danger: true,
  });
  if (!ok) return;

  // 空にすることで消えたことにします（消えたことも他の端末に伝わります）
  Store.setItem(EXPENSE_STORE, expenseMonthKey(y, m), SETTLE_KEY, {
    done: false, d: '', label: '',
  });
  el.settleModal.classList.add('is-hidden');
  renderSettle();
  renderSyncStatus();
}

/* ============================================================
 *  会議資料
 *    もとは Google スプレッドシート「2026_売上比率_会議」。
 *
 *    ・数字   … js/meeting-data.js に入れてあるのは「もとの数字」だけです。
 *               率・差・累計はここで計算します（もとのシートは月によって
 *               計算式がちがっていたので、そちらの率は使いません）。
 *    ・キャッチ … シートの数字ではなく、このアプリのキャッチ集計
 *               （現金支払い管理表に入れた分）から拾います。
 *    ・議事録 … _meeting/YYYY-MM に1つずつ入れます。表に直接書けます。
 * ============================================================ */

/** 入っている月のうち、一番新しい月。1つもなければ null */
function latestMeetingMonth() {
  if (typeof MEETING_DATA === 'undefined') return null;
  const keys = Object.keys(MEETING_DATA).sort();
  if (!keys.length) return null;
  const [y, m] = keys[keys.length - 1].split('-');
  return { y: +y, m: +m };
}

/** その月のデータ。なければ null */
/**
 * その月の数字。
 *   下じき … meeting-data.js（2026年1〜6月を取り込んだもの）
 *   上ぬり … _meeting/YYYY-MM に保存された数字
 *            num:店舗id  … 日報から取り込んだ5項目
 *            util:店舗id … 手で入れた光熱費
 *            sheet:店舗id … 会議資料のスプレッドシートの数（一番上に重ねます。MEETING_LAYERS）
 * 何度も呼ばれるので、取り込みや手入力があるまでは覚えたものを返します。
 */
let meetingSeq = 0;
const meetingMemo = { key: '', seq: -1, val: null };

function meetingOf(y, m) {
  const key = meetingMonthKey(y, m);
  if (meetingMemo.key === key && meetingMemo.seq === meetingSeq) return meetingMemo.val;
  const base = (typeof MEETING_DATA === 'undefined') ? null : (MEETING_DATA[key] || null);
  const val = meetingWithSaved(base, key);
  meetingMemo.key = key;
  meetingMemo.seq = meetingSeq;
  meetingMemo.val = val;
  return val;
}

/**
 * 記録の中の、数字の層（★うしろほど強い。同じ項目が2つの層にあれば、うしろの層の数が出ます）
 *
 *   num:   … 日報から取り込んだ数（売上・客数・原価・人件費・社員）
 *   util:  … 手で入れた光熱費
 *   sheet: … 会議資料のスプレッドシート「売上比率_会議」の数。★使うのはキャッチだけです（MEETING_SHEET_FIELDS）
 *
 * ★どの数字が、どこを正とするか（2026-10-08、ko-dai さんの決め。同じ日に2回決め直しています）
 *     売上・客数・原価・人件費 … **日報のまとめのページ**。「必ず日報のまとめと誤差ないように」
 *     キャッチ               … スプレッドシートの数があればそれ。なければキャッチ集計（立替金の記録）
 *     光熱費                 … 手で入れた数（日報にもない）
 *   はじめは「売上なども、スプレッドシートに合わせる」でした。スプレッドシートは日報をある日に写した数で、
 *   日報はそのあとも直されます。日報と違う数が残るので、「日報の数にする」に変わりました。
 */
const MEETING_LAYERS = ['num:', 'util:', 'sheet:'];

/**
 * sheet: の層から使う項目
 *
 * ★日報から読む項目は、sheet: に入っていても**使いません**（日報のまとめが正のため）。
 *   記録を書きかえる順番や、消し忘れに頼らず、ここで止めます。
 */
const MEETING_SHEET_FIELDS = ['katch', 'katchPeople'];

function meetingLayerOf(id) {
  return MEETING_LAYERS.findIndex((p) => id.indexOf(p) === 0);
}

/** その月に、スプレッドシートのキャッチ（sheet: の katch）が入っているか */
function meetingHasSheet(y, m) {
  const items = Store.getDay(MEETING_STORE, meetingMonthKey(y, m)).items || {};
  return Object.keys(items).some((k) => {
    if (k.indexOf('sheet:') !== 0) return false;
    const v = (items[k] && items[k].value) || {};
    return ['now', 'last'].some((side) => typeof (v[side] || {}).katch === 'number');
  });
}

function meetingWithSaved(base, key) {
  const items = Store.getDay(MEETING_STORE, key).items || {};
  const ids = Object.keys(items)
    .filter((k) => meetingLayerOf(k) >= 0)
    // ★層の順に重ねます（記録の中の並び順に頼りません）
    .sort((a, b) => meetingLayerOf(a) - meetingLayerOf(b));
  if (!ids.length) return base;

  const out = { rows: {}, notes: (base && base.notes) || [] };
  if (base) {
    Object.entries(base.rows).forEach(([id, v]) => {
      out.rows[id] = { now: (v.now || []).slice(), last: (v.last || []).slice() };
    });
  }
  ids.forEach((k) => {
    const sid = k.split(':')[1];
    const saved = items[k] && items[k].value;
    if (!saved || !sid) return;
    if (!out.rows[sid]) out.rows[sid] = { now: [], last: [] };
    ['now', 'last'].forEach((side) => {
      const src = saved[side];
      if (!src) return;
      if (!out.rows[sid][side]) out.rows[sid][side] = [];
      Object.keys(src).forEach((f) => {
        // ★sheet: の層から使うのは、決まった項目（キャッチ）だけです
        if (k.indexOf('sheet:') === 0 && !MEETING_SHEET_FIELDS.includes(f)) return;
        const i = MEETING_FIELDS.indexOf(f);
        if (i >= 0 && typeof src[f] === 'number') out.rows[sid][side][i] = src[f];
      });
    });
  });
  return out;
}

/** 数字の配列（meeting-data.js の並び）を名前つきに開く */
function meetingRow(arr) {
  const o = {};
  MEETING_FIELDS.forEach((k, i) => { o[k] = (arr && arr[i] !== undefined) ? arr[i] : null; });
  return o;
}

/** 何店舗分かを1つに足す（合計の行を、店舗と同じ形で作るため） */
function meetingSum(rows) {
  const o = {};
  MEETING_FIELDS.forEach((k) => { o[k] = 0; });
  rows.forEach((r) => MEETING_FIELDS.forEach((k) => { o[k] += Number(r[k]) || 0; }));
  return o;
}

/**
 * その月のキャッチ（店舗id → { yen, people }）
 * 現金支払い管理表で「キャッチ」を選んで入れた分を、店舗ごとに足します
 * （キャッチ集計のページと同じ数字になります）
 */
function meetingCatchOf(y, m) {
  const rec = Store.getDay(EXPENSE_STORE, expenseMonthKey(y, m));
  const out = {};
  expenseEntries(rec)
    .filter((e) => e.kind === 'catch')
    .forEach((e) => {
      const id = e.store || '';
      if (!out[id]) out[id] = { yen: 0, people: 0 };
      out[id].yen += Number(e.yen) || 0;
      out[id].people += Number(e.people) || 0;
    });
  return out;
}

/**
 * 表の1行に、キャッチ（金額と人数）を入れます
 *   v     … その店舗の、今年か昨年の数字（meetingRow の返すもの）。ここへ書きこみます
 *   集計  … キャッチ集計の数 { yen, people }（なければ undefined）
 * 返すもの … スプレッドシートの数を出したら true
 *
 * ★スプレッドシートの数（sheet: の katch）があれば、それが勝ちます。0 でも勝ちます
 *   （スプレッドシートに 0 と入っている＝その月はキャッチなし、という記録です）。
 */
function meetingCatchFill(v, 集計) {
  if (typeof v.katch === 'number') {
    v.katchPeople = typeof v.katchPeople === 'number' ? v.katchPeople : 0;
    return true;
  }
  v.katch = (集計 || {}).yen || 0;
  v.katchPeople = (集計 || {}).people || 0;
  return false;
}

/**
 * 1月から m 月までのうち、数字が入っている月の数と、一番新しい月
 *
 * 7月・8月のように まだ入力されていない月を開いたときに、
 * 累計の見出しや円グラフの目安が先に進んでしまわないようにするためです。
 */
function meetingFilledUpTo(y, m) {
  let count = 0, last = 0;
  for (let i = 1; i <= m; i += 1) {
    if (meetingOf(y, i)) { count += 1; last = i; }
  }
  return { count, last };
}

/** 1月から m 月までの税抜売上（店舗ごと）。{ 店舗id: { ex, lastEx } } */
function meetingCumByStore(y, m) {
  const out = {};
  STORES.forEach((s) => { out[s.id] = { ex: 0, lastEx: 0 }; });
  for (let i = 1; i <= m; i += 1) {
    const rec = meetingOf(y, i);
    if (!rec) continue;
    Object.entries(rec.rows).forEach(([id, v]) => {
      if (!out[id]) out[id] = { ex: 0, lastEx: 0 };
      out[id].ex += meetingRow(v.now).ex || 0;
      out[id].lastEx += meetingRow(v.last).ex || 0;
    });
  }
  return out;
}

/* ------------------------------------------------------------
 *  表の列
 *
 *  1つの項目につき「今年・昨年・差」の3列。もとのシートと同じ並びです。
 *    main    … その升目の主の数字   mainKind: yen=金額 / num=人数 / pct=率
 *    sub     … 主の数字に添える数字（原価なら金額の下に率）
 *    goodWhen… 増えた方が良いか（差の色分けに使います）
 *  1つの表に全部入れると横に長くなりすぎるので、3つに分けています。
 * ---------------------------------------------------------- */
/**
 * 原価率。★日報の「まとめ」タブが出している原材料費率と同じ出し方です
 *   原価（＝仕入の税込累計）÷ 税込売上
 * 原価はもともと税込の数字なので、割る相手も税込にそろえます。
 * もとのスプレッドシートは昨年だけ税抜売上で割っていて土俵が違いました。
 * ko-dai の指示で、今年も昨年も税込にそろえてあります（2026年8月15日）。
 * 人件費率と光熱費率は税のない数字なので、今年・昨年とも税抜売上で割ります。
 * F/L はこの2つの率の足し算です（6月のシートと同じ）。
 */
/**
 * アルバイトのみの人件費 ＝ 人件費 − 社員（分からなければ null）
 *
 * ★日報のまとめ（G32 − G29）・ジャーナル（人件費 − 社員の行）と同じ決め方です。
 *   交通費は「アルバイトのみ」に入ります（日報の表もそうなっています）。
 * ★社員の数を読んでいない年月は null（画面は —）。0 と読めた月は「社員が日報に入っていない月」で、
 *   そのときは人件費がそのままアルバイトのみになります（まちがいではありません）。
 */
function meetingLaborPart(v) {
  if (!v || typeof v.labor !== 'number') return null;
  // ★人件費に社員が入っていない年（NIPPOU_社員なしの最後の年 まで）は、人件費がそのままアルバイトのみ
  if (v.laborPartOnly) return v.labor;
  if (typeof v.laborStaff !== 'number') return null;
  return v.labor - v.laborStaff;
}

/**
 * 総合計の人件費（社員を入れた人件費。分からなければ null）
 *
 * ★人件費に社員が入っていない年は、総合計が分からないので null（画面は —）。
 *   その年の人件費は「アルバイトのみ」の欄に出ます（meetingLaborPart）。
 */
function meetingLaborTotal(v) {
  if (!v || typeof v.labor !== 'number' || v.laborPartOnly) return null;
  return v.labor;
}

/**
 * 原価率 ＝ 原価 ÷ **税込**売上
 *
 * ★原価がもともと税込の数字だからです（2026年8月15日に ko-dai が決めました）。
 *   人件費率・光熱費率は**税抜**で割ります（税のない数字だから）。F/L はその2つの足し算。
 *
 * ★**ジャーナルの画面も、この関数をそのまま呼びます**（2026-09-23）。
 *   仕入・人件費を打つすぐ下に、その日と今月の率を出すためです。
 *   **式を書き写さず、ここ1つを呼ぶ**形にしてもらっています。
 *   ★それでも「どの行を足して原価・人件費にするか」の決め方は2か所あります。
 *     **ここを変えるときは、ジャーナルに一声かけてください**（向こうの画面が黙って変わります）。
 */
function meetingCostRate(v) {
  return v.inc ? v.cost / v.inc : null;
}

const MEETING_MODES = {
  sales: [
    { label: '税込売上', mainKind: 'yen', main: (v) => v.inc, goodWhen: 'up' },
    { label: '税抜売上', mainKind: 'yen', main: (v) => v.ex, goodWhen: 'up' },
    { label: '来店人数', mainKind: 'num', unit: '人', main: (v) => v.guests, goodWhen: 'up' },
    { label: '客単価', mainKind: 'yen', goodWhen: 'up',
      main: (v) => (v.guests ? Math.round(v.ex / v.guests) : null) },
  ],
  cost: [
    // big … 金額と率のどちらも大きく出します（会議で一番見る2つ）
    { label: '原価', mainKind: 'yen', subKind: 'pct', goodWhen: 'down', big: true,
      main: (v) => v.cost, sub: (v) => meetingCostRate(v) },
    /* ★人件費と F/L は「総合計」と「アルバイトのみ」の2つ（2026-10-01、ko-dai さんの指示）。
         日報のまとめ・ジャーナルと同じ分け方です（アルバイトのみ ＝ 人件費 − 社員）。
         ★2025年までは、日報の人件費に社員が入っていません（ko-dai さん）。その年の人件費は
           「アルバイトのみ」に入り、「総合計」は — です（NIPPOU_社員なしの最後の年）。
         2026年でも、社員の数を読んでいない月（バグるの8月まで・取り込み直す前）は「アルバイトのみ」が — です */
    { label: '人件費（総合計）', mainKind: 'yen', subKind: 'pct', goodWhen: 'down', big: true,
      main: (v) => meetingLaborTotal(v),
      sub: (v) => { const t = meetingLaborTotal(v); return (t === null || !v.ex) ? null : t / v.ex; } },
    { label: '人件費（アルバイトのみ）', mainKind: 'yen', subKind: 'pct', goodWhen: 'down', big: true,
      main: (v) => meetingLaborPart(v),
      sub: (v) => { const a = meetingLaborPart(v); return (a === null || !v.ex) ? null : a / v.ex; } },
    { label: 'F/L（総合計）', mainKind: 'pct', goodWhen: 'down',
      main: (v) => {
        const c = meetingCostRate(v);
        const t = meetingLaborTotal(v);
        return (c === null || t === null || !v.ex) ? null : c + t / v.ex;
      } },
    { label: 'F/L（アルバイトのみ）', mainKind: 'pct', goodWhen: 'down',
      main: (v) => {
        const c = meetingCostRate(v);
        const a = meetingLaborPart(v);
        return (c === null || a === null || !v.ex) ? null : c + a / v.ex;
      } },
    // キャッチは金額と人数の2段です。差も2段とも引き算です（meetingDiffCol）。
    // 人数も会議で見る数字なので、金額と同じ大きさで出します（big）
    // ★色は、このページの決まり（増えたら赤・減ったら緑）にそろえます（2026-10-16、ko-dai さんの指示。前は色なし）
    { label: 'キャッチ', mainKind: 'yen', subKind: 'num', subUnit: '人', goodWhen: 'down', big: true,
      main: (v) => v.katch, sub: (v) => v.katchPeople },
  ],
  // 光熱費も、もとのシートと同じように金額と率の両方を出します。
  // ★その下に使用量を1行ずつ足しています。金額だけだと、値上がりで増えたのか
  //   使いすぎで増えたのかが分かりません。使用量が並んでいれば見分けられます
  // ★使用量を上下2つ持つ項目（いまは電気だけ）は、シートと同じく2行にします。
  //   行の名前は呼び名（useName・use2Name）で「電気 使用量（電灯）」「（動力）」（2026-10-29 から。前は「（上）」「（下）」）
  // ★種類を持つ項目（いまはガスだけ）は、今年の使用量の下に「都市ガス」「プロパン」と添えます（note）。
  //   シートと同じ所です（2026-10-29、ko-dai さんの指示）
  util: MEETING_UTIL_ROWS.reduce((rows, u) => rows.concat([
    { label: u.name, mainKind: 'yen', subKind: 'pct', goodWhen: 'down', big: true,
      main: (v) => v[u.key], sub: (v) => (v.ex ? v[u.key] / v.ex : null) },
    { label: `${u.name} 使用量${u.use2 ? `（${u.useName}）` : ''}`, mainKind: 'num', unit: u.unit, goodWhen: 'down',
      main: (v) => v[u.use], note: u.kind ? (store) => u.kind[store.id] || '' : null },
  ], u.use2 ? [
    { label: `${u.name} 使用量（${u.use2Name}）`, mainKind: 'num', unit: u.unit, goodWhen: 'down',
      main: (v) => v[u.use2] },
  ] : []), []).concat([
    { label: '光熱費 合計', mainKind: 'yen', subKind: 'pct', goodWhen: 'down', big: true,
      main: (v) => (v.gas + v.water + v.power) || null,
      sub: (v) => (v.ex ? (v.gas + v.water + v.power) / v.ex : null) },
  ]),
};

/** いまどの表を出しているか */
let meetingMode = 'sales';

/**
 * 数字を書き出す（差のときは符号を付けます）
 *   yen   … 金額      num … 人数
 *   pct   … 率（％）。差のときは「率がどれだけ動いたか」を％で出します
 *   ratio … 前の年から何％増えたか減ったか
 */
function meetingNum(n, kind, unit, diff) {
  if (n === null || n === undefined || !isFinite(n) || (!diff && !n)) return '—';
  const isPct = kind === 'pct' || kind === 'ratio';
  if (diff && Math.round(isPct ? n * 1000 : n) === 0) return '±0';
  const sign = diff ? (n > 0 ? '+' : '−') : '';
  const v = diff ? Math.abs(n) : n;
  if (isPct) return `${sign}${(v * 100).toFixed(1)}%`;
  if (kind === 'num') return `${sign}${Math.round(v).toLocaleString('ja-JP')}<span class="ledger-unit">${unit || ''}</span>`;
  return sign + yenMarkup(Math.round(v));
}

/**
 * 差の色（★2026-10-16、ko-dai さんの指示）
 *
 *   売上のページ               … 増えた（＋）は緑、減った（−）は赤（goodWhen: 'up'）
 *   原価と人件費・光熱費のページ … 増えた（＋）は赤、減った（−）は緑（goodWhen: 'down'）
 *   ±0 と「—」は色なし
 *
 * ★上の段と下の段に、**それぞれの向きで**色を付けます。前は上の段（金額）の向きだけで升目ごと塗っていて、
 *   人件費の金額が減って率が上がった店が「+1.2% なのに緑」に見えていました。
 * ★上の段の色は `css/style.css` の `.meeting-table td.is-vs.is-good / .is-bad`（本部の持ちもの）。
 *   下の段は、その同じ色を升目の中で付け直します（CSS は下の段に親の色を引き継がせるため）。
 *   **色を変えるときは2か所一緒に**（test_meeting_diff.py が、CSS とここが同じ色かを見ています）。
 */
const MEETING_DIFF_COLORS = {
  'is-good': 'color-mix(in srgb, var(--ok) 80%, var(--text))',
  'is-bad': 'color-mix(in srgb, var(--ng) 80%, var(--text))',
};

/** 差の数の向き（'is-good'・'is-bad'・色なしは ''）。画面で ±0 と出る数は色なしです */
function meetingDiffTone(col, n, kind) {
  if (!col.goodWhen || typeof n !== 'number' || !isFinite(n)) return '';
  const isPct = kind === 'pct' || kind === 'ratio';
  if (Math.round(isPct ? n * 1000 : n) === 0) return '';
  return (col.goodWhen === 'up') === (n > 0) ? 'is-good' : 'is-bad';
}

/** 1つの升目（主の数字と、あれば下に添える数字） */
function meetingCell(col, v, opts = {}) {
  const diff = !!opts.diff;
  const main = col.main ? col.main(v) : null;
  const sub = col.sub ? col.sub(v) : null;
  let cls = 'mt-cell';
  cls += opts.last ? ' is-last' : (opts.diff ? '' : ' is-now');
  let subStyle = '';
  if (diff) {
    cls += ' is-vs';
    const 上 = meetingDiffTone(col, main, col.mainKind);
    if (上) cls += ` ${上}`;
    // ★下の段は、下の段の向きで色を付けます（上の段と向きが違う月があるため）
    const 下 = meetingDiffTone(col, sub, col.subKind);
    // 色なしは、差の列の普段の色（`.meeting-table td.is-vs` の var(--text-sub)）
    subStyle = ` style="color: ${下 ? MEETING_DIFF_COLORS[下] : 'var(--text-sub)'}"`;
  }
  if (col.big) cls += ' mt-cell--two';
  // 添え書き（ガスの種類）は今年の升目だけに出します。シートも、昨年の升目には書いていません。
  // 字は `js/config.js` の決まった言葉だけですが、念のため HTML の記号は落とします
  const note = !diff && !opts.last && col.note && opts.store ? col.note(opts.store) : '';
  const subHtml = col.sub
    ? `<span class="mt-sub"${subStyle}>${meetingNum(sub, col.subKind, col.subUnit, diff)}</span>`
    : (note ? `<span class="mt-sub">${String(note).replace(/[&<>"]/g, '')}</span>` : '');
  return `<td class="${cls}"><span class="mt-main">${meetingNum(main, col.mainKind, col.unit, diff)}</span>${subHtml}</td>`;
}

/**
 * 差の升目に出すもの（★2026-10-16、ko-dai さんの指示で決まりを1つにそろえました）
 *
 *   上段 … 今年 − 昨年
 *   下段 … ・2段ある項目（原価・人件費・光熱費＝金額と率／キャッチ＝金額と人数）は、
 *            **下の段どうしの引き算**（率なら 26.0% − 24.0% ＝ +2.0%、キャッチなら人数の差）
 *          ・1段の項目（売上・客数・客単価・使用量）は、前の年から何％増えたか減ったか
 *   率だけの項目（F/L）は、率どうしの引き算の1段だけです（引き算がそのまま％のため）。
 *
 * ★今年か昨年のどちらかが「—」（数字がない・0）なら、差も「—」です。
 *   前は、昨年が空でも差を出していて、去年のキャッチがない月に「今年の数＝差」と出ていました（34か所）。
 * ★前は、原価・人件費・光熱費の下の段が「金額が何％増えたか」でした。上の2つの升目の下の段は「率」なので、
 *   同じ高さに違う意味の％が並び、率の差に見えていました（224か所）。
 */
function meetingDiffCol(col, now, last) {
  const a = col.main ? col.main(now) : null;
  const b = col.main ? col.main(last) : null;
  // 今年・昨年の升目に数字が出るときだけ、差を出します（0 と空は、升目でも「—」です）
  const 出る = (x) => typeof x === 'number' && isFinite(x) && x !== 0;
  /* ★率は、升目に出ている桁（小数1けた）にそろえてから引きます。
       そろえずに引くと、画面の「26.3% − 24.4%」と差が 0.1 ずれることがあります（見た人が引き算して合わない） */
  const 見たまま = (x, kind) => (kind === 'pct' ? Math.round(x * 1000) / 1000 : x);
  const d = (x, y, kind) => (出る(x) && 出る(y) ? 見たまま(x, kind) - 見たまま(y, kind) : null);
  const out = { ...col, main: () => d(a, b, col.mainKind), sub: null, subKind: 'ratio', subUnit: '' };

  if (col.sub) {
    // 2段ある項目は、下の段も引き算です（率なら率どうし、キャッチなら人数どうし）
    const s = d(col.sub(now), col.sub(last), col.subKind);
    out.sub = () => s;
    out.subKind = col.subKind;
    out.subUnit = col.subUnit;
  } else if (col.mainKind !== 'pct') {
    // 1段の項目は、前の年から何％増えたか減ったか
    const r = d(a, b) === null ? null : a / b - 1;
    out.sub = () => r;
  }
  return out;
}

/** 1項目分の3つの升目（今年・昨年・差）。store は添え書き（ガスの種類）を引くためのもの */
function meetingCells(col, now, last, store) {
  return meetingCell(col, now, { store })
    + meetingCell(col, last, { last: true })
    + meetingCell(meetingDiffCol(col, now, last), null, { diff: true });
}

/* ------------------------------------------------------------
 *  議事録
 * ---------------------------------------------------------- */

/** 取り込んだ議題に付ける項目名（写す前と後で同じものになるようにします） */
function meetingNoteId(i) {
  return `n${String(i + 1).padStart(3, '0')}`;
}

/** その月の議題。まだ一度も直していない月は、取り込んだメモをそのまま見せます */
function meetingNotes(y, m) {
  const rec = Store.getDay(MEETING_STORE, meetingMonthKey(y, m));
  const items = rec.items || {};
  const seeded = items[MEETING_SEED_KEY] && items[MEETING_SEED_KEY].done;

  if (!seeded) {
    // まだ写していない月。id は seedMeetingNotes が付けるものと同じにしておきます
    // （そうしておかないと、取り込んだ議題を直したときに新しい議題として増えます）
    const src = meetingOf(y, m);
    return ((src && src.notes) || []).map((g, i) => ({
      id: meetingNoteId(i), seq: i, text: g.join('\n'),
    }));
  }
  return Object.keys(items)
    .filter((id) => id !== MEETING_SEED_KEY && items[id] && items[id].done && (items[id].text || '').trim())
    .map((id) => ({ id, seq: Number(items[id].seq) || 0, text: items[id].text }))
    .sort((a, b) => a.seq - b.seq || a.id.localeCompare(b.id));
}

/**
 * はじめて直すときに、取り込んだメモを記録として書き写します
 *
 * こうしておくと、取り込んだ議題も足した議題も同じ扱いになり、
 * どれでも直せる・消せるようになります（写すのは1回だけです）。
 */
function seedMeetingNotes(y, m) {
  const key = meetingMonthKey(y, m);
  const rec = Store.getDay(MEETING_STORE, key);
  if (rec.items && rec.items[MEETING_SEED_KEY] && rec.items[MEETING_SEED_KEY].done) return;
  const src = meetingOf(y, m);
  ((src && src.notes) || []).forEach((g, i) => {
    Store.setItem(MEETING_STORE, key, meetingNoteId(i), { done: true, text: g.join('\n'), seq: i });
  });
  Store.setItem(MEETING_STORE, key, MEETING_SEED_KEY, { done: true });
}

/**
 * 枠に書いた内容を保存します
 *
 *   書いている途中でも少し手が止まったら保存し、
 *   他を押したとき（blur）にももう一度保存します。
 *   「他を押したとき」だけにすると、書いたまま月を送ったり
 *   アプリを閉じたりしたときに消えてしまうためです。
 *
 *   保存しても画面は作り直しません。作り直すと、書いている途中の
 *   枠から入力の位置（カーソル）が外れてしまうためです。
 *   空いている枠に書いたときだけ、その枠を議題に格上げして、
 *   下に新しい空の枠を1つ足します。
 */
function saveMeetingNote(box, opts = {}) {
  const text = box.value.replace(/\r/g, '').trim();
  const was = box.dataset.was || '';
  const id = box.dataset.id;

  if (!text && !id) return;                       // 空いている枠のまま。何もしません
  if (text === was) return;                       // 何も変わっていない

  seedMeetingNotes(state.y, state.m);
  const key = meetingMonthKey(state.y, state.m);

  if (!text) {
    // からっぽにしたら、その議題は消えます。
    // ただし消すのは、書き終えて枠から出たときだけです
    // （書き直そうと全部消しただけで消えてしまわないように）
    if (!opts.done) return;
    Store.setItem(MEETING_STORE, key, id, { done: false, text: '' });
    renderMeetingNotes();
    renderSyncStatus();
    return;
  }

  if (id) {
    Store.setItem(MEETING_STORE, key, id, { done: true, text, seq: Number(box.dataset.seq) || 0 });
    box.dataset.was = text;
  } else {
    // 一番下の空いている枠。書くと議題が1つ増えます
    const notes = meetingNotes(state.y, state.m);
    const seq = notes.length ? notes[notes.length - 1].seq + 1 : 0;
    const newId = 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    Store.setItem(MEETING_STORE, key, newId, { done: true, text, seq });
    promoteMeetingNoteBox(box, newId, seq, notes.length + 1);
  }
  renderSyncStatus();
}

/** 空いている枠を議題に変えて、その下に新しい空の枠を足します */
function promoteMeetingNoteBox(box, id, seq, no) {
  box.dataset.id = id;
  box.dataset.seq = seq;
  box.dataset.was = box.value.replace(/\r/g, '').trim();
  box.placeholder = '';
  const item = box.parentElement;
  item.classList.remove('meeting-note--new');
  item.querySelector('.meeting-note__no').textContent = no;
  el.meetingNotes.appendChild(meetingNoteRow(null, 0));
  el.meetingNoteCount.textContent = `（${no}件）`;
}

/* ------------------------------------------------------------
 *  画面を作る
 * ---------------------------------------------------------- */
function renderMeeting() {
  const rec = meetingOf(state.y, state.m);
  // 「2026年6月」の右に「7月の会議」。どちらの月の話かを取り違えないためです
  const heldText = meetingHeldText(state.y, state.m, state.y);
  el.meetingNotesOf.textContent = `（${heldText}の会議）`;
  el.meetingMonth.innerHTML = `${state.y}年${state.m}月`
    + `<span class="meeting-held">${heldText}の会議</span>`;

  /* ---- その月の店舗ごとの数字を並べる ---- */
  const katch = meetingCatchOf(state.y, state.m);
  const katchLast = meetingCatchOf(state.y - 1, state.m);
  const list = [];
  let シートのキャッチ = false;   // 今年のキャッチに、スプレッドシートの数を出している店舗があるか
  if (rec) {
    STORES.forEach((s) => {
      const v = rec.rows[s.id];
      if (!v) return;
      const now = meetingRow(v.now);
      const last = meetingRow(v.last);
      // ★人件費に社員が入っていない年は、その人件費を「アルバイトのみ」として扱います
      now.laborPartOnly = state.y <= NIPPOU_社員なしの最後の年;
      last.laborPartOnly = state.y - 1 <= NIPPOU_社員なしの最後の年;
      /* キャッチ … ★スプレッドシートの数が記録にあれば、それを出します（2026-10-08、ko-dai さんの決め）。
           なければ、今までどおりキャッチ集計（立替金の記録）から数えます。
           ★金額がスプレッドシートの数なら、人数もスプレッドシートの数です（出どころを混ぜません） */
      if (meetingCatchFill(now, katch[s.id])) シートのキャッチ = true;
      meetingCatchFill(last, katchLast[s.id]);
      list.push({ store: s, now, last });
    });
  }
  const has = list.length > 0;

  /* キャッチは店舗ごとに数えるので、店舗が入っていない記録は
     どの店舗にも出ません。埋もれないよう、ここで知らせます */
  /* ★スプレッドシートのキャッチを出している月は、知らせません。
       表の数は立替金の記録から数えたものではないので、「記録に店舗を入れると表に出ます」が嘘になります */
  const loose = シートのキャッチ ? null : (katch[''] || null);
  el.meetingCatchWarn.classList.toggle('is-hidden', !(has && loose && loose.yen));
  if (loose && loose.yen) {
    el.meetingCatchWarn.textContent =
      `店舗が入っていないキャッチが ${loose.people.toLocaleString('ja-JP')}名`
      + `／¥${loose.yen.toLocaleString('ja-JP')} あります。`
      + '現金支払い管理表でその記録に店舗を入れると、この表に出ます。';
  }

  el.meetingSummary.textContent = has ? '' : 'この月の数字は、まだ入っていません。';
  el.meetingSummary.classList.toggle('is-hidden', has);
  el.meetingTableWrap.classList.toggle('is-hidden', !has);
  el.meetingBar.classList.toggle('is-hidden', !has);

  if (has) {
    renderMeetingTable(list);
  } else {
    // 数字のない月に切り替えたとき、前の月の表が残らないように空にします
    el.meetingHead.innerHTML = '';
    el.meetingBody.innerHTML = '';
    el.meetingScrollHint.classList.add('is-hidden');
  }
  renderMeetingMonths();
  renderNippou();
  el.utilEdit.classList.toggle('is-hidden', meetingMode !== 'util');
  renderMeetingLast();
  renderMeetingCum();
  renderMeetingGoals();
  renderMeetingNotes();
}

/** 1〜12月のタブ。数字が入っている月は濃く出します */
function renderMeetingMonths() {
  el.meetingMonths.innerHTML = '';
  for (let m = 1; m <= 12; m += 1) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'meeting-month';
    b.classList.toggle('is-on', m === state.m);
    b.classList.toggle('is-filled', !!meetingOf(state.y, m));
    // 「6月」の下に「7月会議」。数字の月と会議の月を取り違えないためです
    const h = meetingHeldMonth(state.y, m);
    b.innerHTML = `<span class="meeting-month__m">${m}月</span>`
      + `<span class="meeting-month__meet">${h.y === state.y ? '' : '翌'}${h.m}月会議</span>`;
    b.addEventListener('click', () => {
      flushMeetingNotes();
      state.m = m;
      writeHash();
      render();
    });
    el.meetingMonths.appendChild(b);
  }
}

/**
 * その月の数字を見る会議は、翌月に開きます（6月の数字 → 7月の会議）。
 * もとのスプレッドシートの「6月（7月会議用）」と同じ数え方です。
 */
function meetingHeldMonth(y, m) {
  return m === 12 ? { y: y + 1, m: 1 } : { y, m: m + 1 };
}

/**
 * 会議の月の書き方。年をまたぐとき（12月の数字＝翌年1月の会議）だけ
 * 年も書きます。12月と1月を取り違えないためです。
 */
function meetingHeldText(y, m, base) {
  const h = meetingHeldMonth(y, m);
  return h.y === base ? `${h.m}月` : `${h.y}年${h.m}月`;
}

/**
 * 先月の会議で決まったこと
 *
 * ★2026-10-01 まで、ここは**1行目（見出し）だけ**を出していました（`split('\n')[0]`）。
 *   長く書いた議題や、改行して何行かに分けた議題が、**翌月になると途中で切れて**見えました。
 *   ko-dai さんの指示で、**書いたとおり全部**を、改行もそのまま出すようにしました。
 *
 * ★改行は `<br>` を1つずつ挟みます。中身は `textContent` で入れて、
 *   書いた文字を HTML として読ませません（いままでと同じ守り方です）。
 */
function renderMeetingLast() {
  const d = new Date(state.y, state.m - 2, 1);
  const y = d.getFullYear(), m = d.getMonth() + 1;
  const notes = meetingNotes(y, m);

  el.meetingLast.classList.toggle('is-hidden', !notes.length);
  if (!notes.length) return;

  // 5月の数字は6月の会議で話しているので、会議の月で書きます
  el.meetingLastTitle.textContent = `${meetingHeldText(y, m, state.y)}会議の議題`;
  el.meetingLastGoTo = { y, m };
  el.meetingLastList.innerHTML = '';
  notes.forEach((note, i) => {
    const li = document.createElement('li');
    li.className = 'meeting-last__item';
    li.innerHTML = '<span class="meeting-last__no"></span><span class="meeting-last__text"></span>';
    li.querySelector('.meeting-last__no').textContent = i + 1;
    const 文 = li.querySelector('.meeting-last__text');
    (note.text || '').split('\n').forEach((行, k) => {
      if (k) 文.appendChild(document.createElement('br'));
      文.appendChild(document.createTextNode(行));
    });
    el.meetingLastList.appendChild(li);
  });
}

/** 今年と昨年をとなり合わせに並べた表 */
function renderMeetingTable(list) {
  const cols = MEETING_MODES[meetingMode] || MEETING_MODES.sales;

  /* ---- 見出しは2段。上が項目、下が「2026年 / 昨年 / 差」 ---- */
  const top = document.createElement('tr');
  top.className = 'meeting-head-top';
  top.innerHTML = '<th rowspan="2" class="meeting-th-name">店舗</th>'
    + cols.map((c) => `<th colspan="3" class="meeting-th-group">${c.label}</th>`).join('');

  const sub = document.createElement('tr');
  sub.className = 'meeting-head-sub';
  sub.innerHTML = cols.map(() =>
    `<th class="is-now">${state.y}年</th><th class="is-last">昨年</th><th class="is-vs">差</th>`).join('');

  el.meetingHead.innerHTML = '';
  el.meetingHead.append(top, sub);

  /* ---- 店舗の行 ---- */
  el.meetingBody.innerHTML = '';
  list.forEach(({ store, now, last }) => {
    const tr = document.createElement('tr');
    tr.style.setProperty('--row-color', store.color);
    const name = document.createElement('th');
    name.scope = 'row';
    name.className = 'meeting-td-name';
    name.textContent = store.name;
    tr.appendChild(name);
    cols.forEach((c) => tr.insertAdjacentHTML('beforeend', meetingCells(c, now, last, store)));
    el.meetingBody.appendChild(tr);
  });


  // 表が画面に入りきらないときだけ、横にすべらせる案内を出します
  updateMeetingScrollHint();
}

/** 表がはみ出しているかを測って、案内を出し入れします */
function updateMeetingScrollHint() {
  const wrap = el.meetingTableWrap;
  if (wrap.classList.contains('is-hidden') || !wrap.clientWidth) {
    el.meetingScrollHint.classList.add('is-hidden');
    return;
  }
  el.meetingScrollHint.classList.toggle('is-hidden', wrap.scrollWidth <= wrap.clientWidth + 1);
}

/** 1月からの累計（別枠）。店舗ごとと、6店舗・5店舗の合計 */
function renderMeetingCum() {
  const cum = meetingCumByStore(state.y, state.m);
  el.meetingCumTitle.textContent = `${state.y}年累計売上（税抜）`;
  el.meetingCumYearHead.textContent = `${state.y}年`;

  const shown = STORES.filter((s) => cum[s.id] && cum[s.id].ex);
  el.meetingCumBody.innerHTML = '';
  shown.forEach((s) => {
    const c = cum[s.id];
    const tr = document.createElement('tr');
    tr.style.setProperty('--row-color', s.color);
    tr.innerHTML = '<th scope="row" class="meeting-td-name"></th>'
      + `<td class="mt-cell is-now">${meetingNum(c.ex, 'yen')}</td>`
      + `<td class="mt-cell is-last">${meetingNum(c.lastEx, 'yen')}</td>`
      + `<td class="mt-cell is-vs${c.lastEx ? (c.ex >= c.lastEx ? ' is-good' : ' is-bad') : ''}">`
      + `<span class="mt-main">${c.lastEx ? meetingNum(c.ex - c.lastEx, 'yen', '', true) : '—'}</span>`
      + `<span class="mt-sub">${c.lastEx ? meetingNum(c.ex / c.lastEx - 1, 'ratio', '', true) : ''}</span></td>`;
    tr.querySelector('.meeting-td-name').textContent = s.name;
    el.meetingCumBody.appendChild(tr);
  });

  /* 6店舗の合計と、昨年もあった5店舗だけの合計。
     6店舗の方は昨年の数字がないので、そこは「—」にします */
  const five = SALES_TARGET_FIVE_STORES;
  const all6 = shown.reduce((t, s) => t + cum[s.id].ex, 0);
  const now5 = shown.filter((s) => five.includes(s.id)).reduce((t, s) => t + cum[s.id].ex, 0);
  const last5 = shown.filter((s) => five.includes(s.id)).reduce((t, s) => t + cum[s.id].lastEx, 0);

  const row = (label, now, last) =>
    '<tr class="meeting-foot"><th scope="row" class="meeting-td-name">' + label + '</th>'
    + `<td class="mt-cell is-now">${meetingNum(now, 'yen')}</td>`
    + `<td class="mt-cell is-last">${last ? meetingNum(last, 'yen') : '—'}</td>`
    + `<td class="mt-cell is-vs${last ? (now >= last ? ' is-good' : ' is-bad') : ''}">`
    + `<span class="mt-main">${last ? meetingNum(now - last, 'yen', '', true) : '—'}</span>`
    + `<span class="mt-sub">${last ? meetingNum(now / last - 1, 'ratio', '', true) : ''}</span></td></tr>`;

  el.meetingCumFoot.innerHTML =
    (shown.length > five.length ? row(`年間${shown.length}店舗累計`, all6, 0) : '')
    + row(`年間${five.length}店舗累計`, now5, last5);

  el.meetingCumWrap.classList.toggle('is-hidden', !shown.length);
}

/* ------------------------------------------------------------
 *  日報からの取り込み
 *
 *  ブラウザからスプレッドシートは読めないので、GAS（バックエンド）に
 *  「このフォルダの、この年月のファイルの、このセルを読んで」と頼みます。
 *  返ってきた数字は _meeting/YYYY-MM に入れるので、普段の同期で
 *  みんなの端末にも届きます。光熱費とキャッチは日報にないので触りません。
 * ---------------------------------------------------------- */
let nippouBusy = false;
/** 取り込みの結果を、どの月のものとして出しているか */
let nippouShownKey = '';

/* ------------------------------------------------------------
 *  会議資料の数字を、記録へ写す（1回だけ）
 *
 *  ★`js/meeting-data.js` は GitHub Pages で誰でも読めます。会社の売上・原価・
 *    人件費が店舗別・月別に出てしまうので、公開から外します。
 *    外すと画面から消えるので、先にここで記録（スプレッドシート）へ写します。
 *    写したあとは、ファイルがなくても今までどおり出ます。
 *
 *  ★すでに記録がある店舗は書き換えません。日報から取り込み直した分を
 *    上書きしないためです。二度押しても増えません。
 *
 *  ★キャッチは写しません。`renderMeeting()` がいつも立替金の集計で
 *    上書きするので、記録に入れても使われません。
 * ---------------------------------------------------------- */

/** 1店舗分の数字を、日報から取り込む分（num）と光熱費（util）に分けます */
function meetingMoveSplit(arr) {
  const num = {};
  const util = {};
  MEETING_FIELDS.forEach((f, i) => {
    const n = arr && arr[i];
    if (typeof n !== 'number') return;
    if (NIPPOU_FIELDS.includes(f)) num[f] = n;
    else if (MEETING_UTIL_FIELDS.includes(f)) util[f] = n;
  });
  return { num, util };
}

/** その月を写します。書いた件数を返します */
function meetingMoveMonth(key) {
  const data = MEETING_DATA[key];
  if (!data) return 0;
  const items = Store.getDay(MEETING_STORE, key).items || {};
  let wrote = 0;
  Object.entries(data.rows || {}).forEach(([sid, v]) => {
    const num = {};
    const util = {};
    ['now', 'last'].forEach((side) => {
      const got = meetingMoveSplit(v[side]);
      if (Object.keys(got.num).length) num[side] = got.num;
      if (Object.keys(got.util).length) util[side] = got.util;
    });
    if (Object.keys(num).length && !items[`num:${sid}`]) {
      Store.setItem(MEETING_STORE, key, `num:${sid}`, { value: num });
      wrote += 1;
    }
    if (Object.keys(util).length && !items[`util:${sid}`]) {
      Store.setItem(MEETING_STORE, key, `util:${sid}`, { value: util });
      wrote += 1;
    }
  });
  Store.setItem(MEETING_STORE, key, MEETING_MOVED_KEY, { done: true });
  return wrote;
}

/**
 * 写せたかを、記録から読み直して確かめます
 *
 * ★見るのは「同じ数字か」ではなく「記録に数字があるか」です。
 *   日報から取り込み直した月は、もとの数字と違っていて構いません。
 *   大事なのは、ファイルを外しても画面が欠けないことです。
 */
function meetingMoveCheck(key) {
  const data = MEETING_DATA[key];
  const items = Store.getDay(MEETING_STORE, key).items || {};
  const ng = [];
  Object.entries(data.rows || {}).forEach(([sid, v]) => {
    ['now', 'last'].forEach((side) => {
      const got = meetingMoveSplit(v[side]);
      const num = ((items[`num:${sid}`] || {}).value || {})[side] || {};
      const util = ((items[`util:${sid}`] || {}).value || {})[side] || {};
      Object.keys(got.num).forEach((f) => {
        if (typeof num[f] !== 'number') ng.push(`${sid} ${side} ${f}`);
      });
      Object.keys(got.util).forEach((f) => {
        if (typeof util[f] !== 'number') ng.push(`${sid} ${side} ${f}`);
      });
    });
  });
  return ng;
}

/** まだ写していない月 */
function meetingMoveRest() {
  if (typeof MEETING_DATA === 'undefined') return [];
  return Object.keys(MEETING_DATA).sort().filter((k) => {
    const items = Store.getDay(MEETING_STORE, k).items || {};
    return !(items[MEETING_MOVED_KEY] && items[MEETING_MOVED_KEY].done);
  });
}

/** 1回押せば、入っている月を全部写します */
function moveMeetingData() {
  const keys = Object.keys(MEETING_DATA || {}).sort();
  const lines = [];
  let wrote = 0;
  let ng = 0;
  keys.forEach((key) => {
    wrote += meetingMoveMonth(key);
    const bad = meetingMoveCheck(key);
    const [y, m] = key.split('-');
    const stores = Object.keys(MEETING_DATA[key].rows || {}).length;
    if (bad.length) {
      ng += 1;
      lines.push({ ok: false, text: `${Number(y)}年${Number(m)}月　★入っていません：${bad.slice(0, 4).join('／')}` });
    } else {
      lines.push({ ok: true, text: `${Number(y)}年${Number(m)}月　${stores}店舗　✓` });
    }
  });
  meetingSeq += 1;
  renderMeeting();
  meetingMoveShow(lines, ng
    ? '★入っていない月があります。ko-dai に知らせてください'
    : `全部そろいました（${keys.length}か月・${wrote}件を書きました）。同期が終わるまで待ってください`);
}

/** 結果を出します */
function meetingMoveShow(lines, head) {
  const list = document.getElementById('meetingMoveList');
  if (!list) return;
  list.innerHTML = '';
  [{ head: true, text: head }].concat(lines).forEach((l) => {
    const li = document.createElement('li');
    li.className = 'nippou__row' + (l.head ? ' is-head' : '') + (l.ok === false ? ' is-ng' : '');
    li.textContent = l.text;
    list.appendChild(li);
  });
  list.classList.remove('is-hidden');
}

/**
 * 写すボタンを出します
 *
 * ★index.html は本部のファイルなので触りません。ここで足します。
 *   写し終われば消えます（`js/meeting-data.js` を外したあとも出ません）。
 */
function renderMeetingMove() {
  let box = document.getElementById('meetingMove');
  const rest = meetingMoveRest();

  if (typeof MEETING_DATA === 'undefined' || !rest.length) {
    if (box) box.classList.add('is-hidden');
    return;
  }

  if (!box) {
    box = document.createElement('div');
    box.id = 'meetingMove';

    const head = document.createElement('div');
    head.className = 'nippou__head';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn';
    btn.textContent = '会議資料の数字を記録へ写す';
    btn.addEventListener('click', moveMeetingData);
    const note = document.createElement('span');
    note.className = 'nippou__note';
    note.id = 'meetingMoveNote';
    head.append(btn, note);

    const list = document.createElement('ul');
    list.className = 'nippou__list is-hidden';
    list.id = 'meetingMoveList';

    box.append(head, list);
    el.nippouBox.appendChild(box);
  }

  box.classList.remove('is-hidden');
  const note = document.getElementById('meetingMoveNote');
  if (note) {
    note.textContent = `1回押すと、${rest.length}か月分が記録に入ります`
      + '（公開ファイルを外すための下ごしらえです）';
  }
}

/**
 * その月の数字を、いつ日報から取り込んだか
 *
 * ★会議資料の数字は、「日報から取り込む」を押したときの**写し**です。
 *   日報は月が終わったあとも直されます（仕入の締め・検算）。写しが古いままだと、
 *   日報ともスプレッドシートとも数字が合わなくなります（2026-10-08、9月分で実際に起きました）。
 *   いつの写しかを画面に出して、古いことに気づけるようにします。
 * ★時刻は、取り込みのとき `num:店舗id` の `at` に入れます（`pullNippou`）。
 *   スプレッドシートへ書く道具（gas/会議資料に書く.gs）も同じ `at` を読み、古い写しは書きません。
 *   **名前を変えるときは2か所一緒に**（検算 test_nippou_stamp.py が、両方を同じ記録で動かして見ています）。
 *
 * 返すもの … null（取り込んだ数字がない）
 *            { at: 一番古い時刻 }（店舗で時刻が違えば、古い方）
 *            { at: null }（時刻のない店舗がある＝時刻を入れる前に取り込んだ月）
 */
function nippouPulledAt(y, m) {
  const items = Store.getDay(MEETING_STORE, meetingMonthKey(y, m)).items || {};
  const ats = Object.keys(items)
    .filter((k) => k.indexOf('num:') === 0)
    .map((k) => (items[k] && items[k].at) || null);
  if (!ats.length) return null;
  if (ats.some((a) => !a)) return { at: null };
  return { at: ats.slice().sort()[0] };
}

/** 取り込みのボタンの横に出す一文（取り込んだ数字がなければ空） */
function nippouPulledText(y, m, いま = new Date()) {
  const p = nippouPulledAt(y, m);
  if (!p) return '';
  /* ★マインで開いたとき、1時間たっていれば自動で読み直します（nippouAutoPull）。そのことを書きます */
  const 自動 = `開いたとき、${NIPPOU_AUTO_分}分たっていれば自動で読み直します`;
  if (!p.at) return `いつ日報から取り込んだか分からない数です（${自動}）`;
  const d = new Date(p.at);
  const 日 = Math.floor((いま.getTime() - d.getTime()) / 86400000);
  const 時刻 = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
  return `日報から取り込んだのは ${d.getMonth() + 1}月${d.getDate()}日 ${時刻}${日 >= 1 ? `（${日}日前）` : ''} です（${自動}）`;
}

/** スプレッドシートのキャッチを出している月に出す一文（ない月は空） */
function meetingSheetText(y, m) {
  if (!meetingHasSheet(y, m)) return '';
  return '★この月のキャッチは、スプレッドシートの数です（売上・客数・原価・人件費は、日報の数です）';
}

/* ------------------------------------------------------------
 *  自動の取り込み直し（★マインだけ・2026-10-08、ko-dai さんの決め）
 *
 *  会議資料の数は、日報から取り込んだときの写しです。日報はあとから直されます
 *  （2026年9月分は、1週間で20か所変わっていました）。
 *  「必ず日報のまとめのページと誤差ないように」するために、マインで月を開いたとき、
 *  前の取り込みから時間がたっていたら、押さなくても読み直します。
 *
 *  ★現場の端末（ワークス）は読みません。日報を読むのに10秒ほどかかり、サーバーも使うためです。
 *    マインが読み直した数は、普段の同期で現場にも届きます。
 *  ★これからの月は読みません（日報がまだないか、空です）。
 *  ★読めなかったときに叩き続けないよう、同じ月を自動で試すのは NIPPOU_AUTO_分 に1回までです。
 * ---------------------------------------------------------- */
const NIPPOU_AUTO_分 = 60;
/** 月のキー → 最後に自動で試した時刻（この画面を開いている間だけ覚えます） */
const nippouAutoTried = {};

/** いま、この月を自動で読み直すべきか */
function nippouAutoWanted(y, m, いま = new Date()) {
  if (!isMine()) return false;
  if (!Sync.enabled()) return false;
  const folders = NippouFolders.all();
  if (!STORES.some((s) => folders[s.id])) return false;
  if (y * 100 + m > いま.getFullYear() * 100 + (いま.getMonth() + 1)) return false;
  const 幅 = NIPPOU_AUTO_分 * 60000;
  const 試した = nippouAutoTried[meetingMonthKey(y, m)];
  if (試した && いま.getTime() - 試した < 幅) return false;
  const p = nippouPulledAt(y, m);
  if (p && p.at && いま.getTime() - new Date(p.at).getTime() < 幅) return false;
  return true;
}

function nippouAutoPull() {
  if (nippouBusy || state.view !== 'meeting') return;
  if (!nippouAutoWanted(state.y, state.m)) return;
  nippouAutoTried[meetingMonthKey(state.y, state.m)] = Date.now();
  // ★描いている途中から呼ばれます。描き終わってから読みはじめます
  Promise.resolve().then(() => pullNippou({ 自動: true }));
}

function renderNippou() {
  renderMeetingMove();
  const folders = NippouFolders.all();
  const n = STORES.filter((s) => folders[s.id]).length;
  el.nippouNote.textContent = n
    ? `${state.y}年${state.m}月と、${state.y - 1}年${state.m}月の日報を読みます（${n}店舗）`
    : 'マネージの「日報フォルダ」に登録すると使えます';
  // ★いつの写しかを、すぐ下の行に出します（古いことに気づけるように）
  const 行 = n ? [nippouPulledText(state.y, state.m), meetingSheetText(state.y, state.m)] : [];
  行.filter(Boolean).forEach((文) => {
    el.nippouNote.appendChild(document.createElement('br'));
    el.nippouNote.appendChild(document.createTextNode(文));
  });
  el.nippouPull.disabled = !n || nippouBusy || !Sync.enabled();

  // 別の月に移ったら、前の月の結果は消します（どの月の話か分からなくなるため）
  if (nippouShownKey && nippouShownKey !== meetingMonthKey(state.y, state.m)) {
    el.nippouResult.classList.add('is-hidden');
    nippouShownKey = '';
  }
  // ★マインで開いたとき、前の取り込みから時間がたっていたら、自動で読み直します
  nippouAutoPull();
}

/**
 * 日報から取り込みます
 *   opts.自動 … 自動の取り込み直し（nippouAutoPull）から呼ばれたとき true。
 *               ★ボタンから呼ばれたときは、ここにクリックの出来事が入ってきます（自動ではありません）
 */
async function pullNippou(opts) {
  const 自動 = !!(opts && opts.自動 === true);
  if (nippouBusy) return;
  const folders = NippouFolders.all();
  const targets = STORES.filter((s) => folders[s.id]);
  if (!targets.length) return;

  /* ★頼んだときの年月を先に覚えます。
     読むのに数秒かかるので、その間に月を切り替えられると、
     覚えておかないと「いま開いている月」に入れてしまいます */
  const y = state.y;
  const m = state.m;
  const key = meetingMonthKey(y, m);

  nippouBusy = true;
  el.nippouPull.disabled = true;
  el.nippouPull.textContent = '読んでいます…';
  el.nippouResult.classList.add('is-hidden');

  const res = await Sync.ask('nippou', {
    y,
    m,
    stores: targets.map((s) => ({
      id: s.id, folder: NippouFolders.idOf(s.id), cells: nippouAsk(s.id, y, m),
    })),
  });

  nippouBusy = false;
  el.nippouPull.textContent = '日報から取り込む';

  const lines = [{ head: true,
    text: 自動 ? `${y}年${m}月の日報を、自動で読み直しました` : `${y}年${m}月として取り込みました` }];
  // ★いつ取り込んだかを、数字と一緒に残します（1回の取り込みで、どの店舗も同じ時刻）
  const 取り込んだ時刻 = new Date().toISOString();
  if (!res.ok) {
    lines.push({ ok: false, text: res.error || '取り込めませんでした' });
  } else {
    targets.forEach((s) => {
      const got = (res.stores || {})[s.id] || {};
      const val = {};
      const parts = [];
      let ng = false;
      /* ★読めなかった側（今年・昨年）は、前に入っていた数を残します（2026-10-08）。
           前は、今年の分だけ読めないと「昨年の分だけ」で上書きして、今年の数が消えていました */
      const 前の = (Store.getDay(MEETING_STORE, key).items || {})[`num:${s.id}`] || {};
      const 前の数 = 前の.value || {};
      const 読めた = {};
      const 変わった = [];
      const 残す = (side, 文) => {
        if (前の数[side]) { val[side] = 前の数[side]; parts.push(`${文}（前の数のままです）`); } else parts.push(文);
      };
      [['now', y], ['last', y - 1]].forEach(([side, year]) => {
        const g = got[side];
        if (!g || g.error) { 残す(side, `${year}年 ${(g && g.error) || '読めません'}`); return; }
        // 年ごとに配置が違うことがあるので、その年月の配置で組み立てます
        const o = nippouPick(s.id, nippouYm(year, m), g);
        // 売上が0の日報は、まだ書きこまれていないものとして入れません
        if (!o.inc && !o.ex) { 残す(side, `${g.name || year} まだ数字が入っていません`); return; }
        // ★検算。日報としてありえない数なら、入れずに知らせます
        const hen = nippouCheck(o);
        if (hen) { ng = true; 残す(side, `${g.name || `${year}年`} ★${hen}`); return; }
        // ★検算だけに使った項目は、記録に入れません
        val[side] = nippouKeep(o);
        読めた[side] = true;
        // ★前の数から変わった項目を覚えます（日報があとから直されたことに気づけるように）
        if (前の数[side]) {
          const 名前 = { inc: '税込', ex: '税抜', guests: '客数', cost: '原価', labor: '人件費', laborStaff: '社員' };
          NIPPOU_FIELDS.forEach((f) => {
            const 前 = 前の数[side][f];
            if (typeof 前 === 'number' && typeof val[side][f] === 'number' && 前 !== val[side][f]) {
              変わった.push(`${side === 'now' ? '今年' : '昨年'}の${名前[f] || f}`);
            }
          });
        }
        // どのファイルを読んだかを出します（月がずれていないか、ここで分かります）
        parts.push(`${g.name || `${year}年`} ✓`);
      });
      /* ★時刻は、今年の分を読めたときだけ新しくします。
           今年の数が前のままなのに「いま取り込んだ」と出すと、古い数を新しいと思わせます */
      if (読めた.now || 読めた.last) {
        Store.setItem(MEETING_STORE, key, `num:${s.id}`,
          { value: val, at: 読めた.now ? 取り込んだ時刻 : (前の.at || null) });
      }
      if (変わった.length) parts.push(`★前の数から変わりました：${変わった.join('・')}`);
      lines.push({ ok: !ng && !!読めた.now, name: s.name, text: parts.join('　') });
    });
    meetingSeq += 1;
  }

  // 表を先に描き直してから結果を出します
  // （月を切り替えていた場合、結果が消えてしまわないように）
  renderMeeting();

  nippouShownKey = key;
  el.nippouResult.innerHTML = '';
  lines.forEach((l) => {
    const li = document.createElement('li');
    li.className = 'nippou__row' + (l.head ? ' is-head' : '') + (l.ok === false ? ' is-ng' : '');
    if (l.name) {
      const b = document.createElement('b');
      b.textContent = l.name;
      li.appendChild(b);
    }
    li.appendChild(document.createTextNode(l.text));
    el.nippouResult.appendChild(li);
  });
  el.nippouResult.classList.remove('is-hidden');
}

/* ------------------------------------------------------------
 *  光熱費の手入力
 *
 *  日報にはガス・水道・電気が入っていないので、ここだけ手で入れます。
 *  取り込みとは別の項目（util:店舗id）に入れるので、日報から取り込んでも
 *  消えません。逆に、ここで保存しても取り込んだ数字は消しません。
 *
 *  ★今年と昨年を横に並べて、一度に入れます（2026-10-29、ko-dai さんの指示）。
 *    並びはスプレッドシート「2026_売上比率_会議」と同じです：
 *      ガス｜ガス使用量｜【昨年】ガス｜【昨年】ガス使用量｜水道｜…
 *    前は「今年／昨年」の切り替えで片方ずつ入れていました。切り替えると、
 *    保存する前に入れた方の数が消えていました。
 * ---------------------------------------------------------- */
/** ★もう使いません。`index.html` の切り替え（#utilYear・いまは隠しています）を押したときに、イベント登録が書くだけです */
let utilSide = 'now';

/** 1つの項目の中の並び（今年 → 昨年）。head は見出しの頭に付ける字 */
const UTIL_SIDES = [
  { side: 'now', head: '' },
  { side: 'last', head: '【昨年】' },
];
/** 昨年の欄の地の色。スプレッドシートも、昨年の列だけ色を変えています */
const UTIL_LAST_BG = 'color-mix(in srgb, var(--ok) 9%, transparent)';

/** その月・その年の光熱費（画面に出ているもの）を取り出します */
function utilValues(side) {
  const rec = meetingOf(state.y, state.m);
  const out = {};
  STORES.forEach((s) => {
    const row = rec && rec.rows[s.id];
    const v = meetingRow(row && row[side]);
    out[s.id] = {};
    MEETING_UTIL_FIELDS.forEach((f) => { out[s.id][f] = Number(v[f]) || 0; });
  });
  return out;
}

function openUtilForm() {
  // 切り替え（`index.html` の #utilYear）は使わなくなったので隠します。
  // 表が横に倍の長さになるので、パネルを表の幅（.modal__panel--table）に広げます
  el.utilYear.style.display = 'none';
  const panel = el.utilModal.querySelector('.modal__panel');
  if (panel && panel.classList) panel.classList.add('modal__panel--table');
  fillUtilForm();
  el.utilModal.classList.remove('is-hidden');
}

/**
 * 見出し（2段）。`index.html` に書いてある見出しは切り替えのころの並びなので、ここで作り直します。
 * 列は MEETING_UTIL_ROWS から作るので、項目を足しても、見出しと欄がずれません
 */
function fillUtilHead() {
  const table = el.utilRows.parentNode;
  const head = table && table.tHead;
  if (!head) return;
  const 地 = (side) => (side === 'last' ? ` style="background: ${UTIL_LAST_BG}"` : '');
  const top = '<tr><th rowspan="2">店舗</th>'
    + MEETING_UTIL_ROWS.map((u) => `<th colspan="${UTIL_SIDES.length * 2}">${u.name}</th>`).join('')
    + '</tr>';
  const sub = '<tr>' + MEETING_UTIL_ROWS.map(() => UTIL_SIDES.map(({ side, head: 頭 }) =>
    `<th class="util-sub"${地(side)}>${頭}金額</th><th class="util-sub"${地(side)}>${頭}使用量</th>`).join('')).join('')
    + '</tr>';
  head.innerHTML = top + sub;
}

function fillUtilForm() {
  fillUtilHead();
  const vals = { now: utilValues('now'), last: utilValues('last') };
  el.utilRows.innerHTML = '';
  STORES.forEach((s) => {
    const tr = document.createElement('tr');
    const name = document.createElement('td');
    name.className = 'util-name';
    name.textContent = s.name;
    tr.appendChild(name);

    // ガス・水道・電気それぞれに、今年の「金額」「使用量」、昨年の「金額」「使用量」の4つを並べます
    /* ★使用量を上下2つ持つ項目（いまは電気だけ）は、同じ枠の中に入れる欄を上下に2つ置きます。
         スプレッドシートの並びと同じです。入れる欄は幅いっぱい（`.util-input` の width: 100%）なので、
         同じ枠に入れると自然に上下に並びます */
    const 欄を作る = (sid, side, f, hint, 使用量か) => {
      const input = document.createElement('input');
      input.type = 'number';
      input.inputMode = 'numeric';
      input.className = 'util-input' + (使用量か ? ' util-input--use' : '');
      input.dataset.store = sid;
      input.dataset.side = side;
      input.dataset.field = f;
      input.value = vals[side][sid][f] || '';
      input.placeholder = hint;
      return input;
    };
    MEETING_UTIL_ROWS.forEach((u) => {
      UTIL_SIDES.forEach(({ side }) => {
        [{ f: u.key, hint: '円' }, { f: u.use, hint: u.unit }].forEach((box) => {
          const td = document.createElement('td');
          const 使用量か = box.f === u.use;
          if (side === 'last') td.style.background = UTIL_LAST_BG;
          const 上 = td.appendChild(欄を作る(s.id, side, box.f, u.use2 && 使用量か ? `${u.useName} ${u.unit}` : box.hint, 使用量か));
          if (u.use2 && 使用量か) {
            const 下 = 欄を作る(s.id, side, u.use2, `${u.use2Name} ${u.unit}`, true);
            下.style.marginTop = '6px';   // 上の欄とくっつかないように
            /* ★上下に積むのは「折り返し」に頼らず、欄を1行ずつ（block）にして積みます。
                 行の一番右の枠には `.exp-total td:last-child { white-space: nowrap; }`（`css/style.css`）が効くので、
                 折り返しに頼ると、昨年の電気使用量だけ上下が横に並んで、表の右からはみ出しました（2026-10-29、ko-dai さんの知らせ） */
            上.style.display = 'block';
            下.style.display = 'block';
            td.appendChild(下);
          }
          // ガスの種類（都市ガス・プロパン）は、今年の使用量の下に。スプレッドシートと同じ所です
          const 種類 = 使用量か && side === 'now' && u.kind ? (u.kind[s.id] || '') : '';
          if (種類) {
            const k = document.createElement('div');
            k.className = 'util-kind';
            k.textContent = 種類;
            k.style.cssText = 'margin-top: 4px; font-size: 11px; font-weight: 700; color: var(--text-sub); text-align: center;';
            td.appendChild(k);
          }
          tr.appendChild(td);
        });
      });
    });
    el.utilRows.appendChild(tr);
  });
}

function saveUtilForm() {
  const key = meetingMonthKey(state.y, state.m);
  // 今年も昨年も画面に出ているので、出ている欄をそのまま保存します
  const typed = {};
  [...el.utilRows.querySelectorAll('.util-input')].forEach((i) => {
    const sid = i.dataset.store;
    const side = i.dataset.side;
    if (!UTIL_SIDES.some((x) => x.side === side)) return;   // 今年でも昨年でもない欄は無視します
    if (!typed[sid]) typed[sid] = { now: {}, last: {} };
    typed[sid][side][i.dataset.field] = Math.max(Math.round(Number(i.value) || 0), 0);
  });

  STORES.forEach((s) => {
    Store.setItem(MEETING_STORE, key, `util:${s.id}`, { value: typed[s.id] || { now: {}, last: {} } });
  });

  meetingSeq += 1;
  el.utilModal.classList.add('is-hidden');
  renderMeeting();
}

/** 年間目標に対する進み具合（円グラフ） */
function renderMeetingGoals() {
  const cum = meetingCumByStore(state.y, state.m);
  // 目安は「入力されている月の数 ÷ 12」。まだ入っていない月まで数えると、
  // どの店舗も遅れているように見えてしまいます
  const filled = meetingFilledUpTo(state.y, state.m);
  const pace = filled.count / 12;
  el.meetingGoalPace.textContent = filled.count
    ? `（${filled.last}月まで＝目安 ${Math.round(pace * 100)}%）` : '';

  /* ★目標はマネージで登録します（設定なので、公開ウェブには出ません）。
     1つも登録がないときは、黙って消さずに知らせます。
     消えたのか、まだ入れていないのかが分からないのが一番こまるためです */
  el.meetingGoals.innerHTML = '';
  if (!SalesTargets.any()) {
    const p = document.createElement('p');
    p.className = 'expense-note';
    p.textContent = '年間の売上目標がまだ登録されていません（マネージで登録します）';
    el.meetingGoals.appendChild(p);
    el.meetingGoals.classList.remove('is-hidden');
    el.meetingGoalNote.classList.add('is-hidden');
    return;
  }

  const five = SALES_TARGET_FIVE_STORES;
  const targets = SalesTargets.all();
  const items = STORES
    .filter((s) => targets[s.id] && cum[s.id] && cum[s.id].ex)
    .map((s) => ({ name: s.name, color: s.color, now: cum[s.id].ex, goal: targets[s.id] }));

  const now5 = five.reduce((t, id) => t + ((cum[id] || {}).ex || 0), 0);
  const goal5 = salesTargetFive();
  if (now5 && goal5) {
    items.unshift({
      name: `${five.length}店舗 合計`, color: 'var(--money)',
      now: now5, goal: goal5, big: true,
    });
  }

  el.meetingGoals.classList.toggle('is-hidden', !items.length);
  el.meetingGoalNote.classList.toggle('is-hidden', !items.length);
  items.forEach((it) => el.meetingGoals.appendChild(goalCard(it, pace)));
}

/** 円グラフ1つ分 */
function goalCard({ name, color, now, goal, big }, pace) {
  const ratio = goal ? now / goal : 0;
  const R = 42;
  const C = 2 * Math.PI * R;
  const shown = Math.min(ratio, 1);                // 輪は100%で止め、数字は本当の値を出します
  const card = document.createElement('section');
  card.className = 'goal-card' + (big ? ' goal-card--big' : '');
  card.style.setProperty('--goal-color', color);
  // 目安の印を置く角度（12時から時計回り）
  const a = (pace * 2 * Math.PI) - Math.PI / 2;

  /* 目安との差。「いまの時期なら ここまで」に対して
     さきに進んでいるか、おくれているかを言葉で出します */
  const gap = (ratio - pace) * 100;
  const late = gap < 0;
  const gapText = Math.abs(gap) < 0.05
    ? '±0%'
    : `${late ? '−' : '+'}${Math.abs(gap).toFixed(1)}%`;

  card.innerHTML = `
    <svg class="goal-ring" viewBox="0 0 100 100" role="img" aria-label="${name} ${Math.round(ratio * 100)}%">
      <circle class="goal-ring__bg" cx="50" cy="50" r="${R}"></circle>
      <circle class="goal-ring__fill" cx="50" cy="50" r="${R}"
              stroke-dasharray="${(C * shown).toFixed(1)} ${C.toFixed(1)}"
              transform="rotate(-90 50 50)"></circle>
      <line class="goal-ring__pace"
            x1="${(50 + (R - 9) * Math.cos(a)).toFixed(1)}" y1="${(50 + (R - 9) * Math.sin(a)).toFixed(1)}"
            x2="${(50 + (R + 9) * Math.cos(a)).toFixed(1)}" y2="${(50 + (R + 9) * Math.sin(a)).toFixed(1)}"></line>
      <text class="goal-ring__pct" x="50" y="54">${(ratio * 100).toFixed(1)}%</text>
    </svg>
    <p class="goal-card__name"></p>
    <p class="goal-card__yen">${yenMarkup(now)}</p>
    <dl class="goal-card__rows">
      <div class="goal-row"><dt>目標</dt><dd>${yenMarkup(goal)}</dd></div>
      <div class="goal-row goal-row--left"><dt>残り</dt><dd>${now >= goal
        ? '<span class="goal-done">目標をこえました</span>'
        : yenMarkup(goal - now)}</dd></div>
    </dl>
    <p class="goal-card__pace">
      <span class="goal-gap ${late ? 'is-late' : 'is-ahead'}">${gapText}</span>
      <span class="goal-card__paceLabel">目安 ${Math.round(pace * 100)}%</span>
    </p>
  `;
  card.querySelector('.goal-card__name').textContent = name;
  return card;
}

/** 議題1つ分の枠を作ります（note が null なら、一番下の空いている枠） */
function meetingNoteRow(note, i) {
  const item = document.createElement('div');
  item.className = 'meeting-note' + (note ? '' : ' meeting-note--new');

  const no = document.createElement('span');
  no.className = 'meeting-note__no';
  no.textContent = note ? i + 1 : '＋';

  const box = document.createElement('textarea');
  box.className = 'meeting-note__text';
  box.rows = 1;
  /* ★中央にそろえます（2026-10-01、ko-dai さんの指示）。
       見た目の決まりは本来 `css/style.css`（本部の持ちもの）に書くものですが、
       この枠はここで作っていて、高さもここ（`growNoteBox`）で決めています。
       同じやり方で揃え方だけ決めれば、共通のファイルに触らずに済み、
       よその画面にも響きません。本部が CSS へ移すときは、この1行を消してください */
  box.style.textAlign = 'center';
  box.value = note ? note.text : '';
  box.dataset.id = note ? note.id : '';
  box.dataset.seq = note ? note.seq : '';
  box.dataset.was = note ? note.text : '';
  box.placeholder = note ? '' : 'ここに書くと、議題が1つ増えます';

  let timer = null;
  box.addEventListener('input', () => {
    growNoteBox(box);
    clearTimeout(timer);
    timer = setTimeout(() => saveMeetingNote(box), 700);   // 手が止まったら保存
  });
  box.addEventListener('blur', () => {
    clearTimeout(timer);
    saveMeetingNote(box, { done: true });
  });

  item.append(no, box);
  return item;
}

/** 議事録。枠にそのまま書けます */
function renderMeetingNotes() {
  const notes = meetingNotes(state.y, state.m);
  el.meetingNoteCount.textContent = notes.length ? `（${notes.length}件）` : '';
  el.meetingNotes.innerHTML = '';
  notes.forEach((note, i) => el.meetingNotes.appendChild(meetingNoteRow(note, i)));
  el.meetingNotes.appendChild(meetingNoteRow(null, 0));   // 一番下の、空いている枠
  [...el.meetingNotes.querySelectorAll('.meeting-note__text')].forEach(growNoteBox);
}

/** 書きかけのまま画面を離れるときに、取りこぼさないよう保存します */
function flushMeetingNotes() {
  if (state.view !== 'meeting') return;
  [...el.meetingNotes.querySelectorAll('.meeting-note__text')]
    .forEach((box) => saveMeetingNote(box));
}

/** 書いた行数に合わせて枠の高さを伸ばします */
function growNoteBox(box) {
  box.style.height = 'auto';
  box.style.height = `${box.scrollHeight}px`;
}

/* ------------------------------------------------------------
 *  全店舗提出記録
 *
 *    上 … その月のカレンダー。1日分の升目に6店舗の印が並びます
 *    中 … 選んだ日の中身（今までどおりの一覧）
 *    下 … その月のミスの記録
 * ---------------------------------------------------------- */

function renderReport() {
  renderReportCalendar();
  renderReportDay();
  renderMissList('close');
}

/**
 * その月のカレンダー
 *
 * 6店舗 × 31日分の記録を1日ずつ読むと、そのたびに保存データを
 * まるごと読み直すことになって重くなります。店舗ごとに1回だけ
 * Store.getMonth で読み、そこから引きます。
 */
function renderReportCalendar() {
  const { y, m } = state;
  const ym = `${y}-${pad2(m)}`;
  const byStore = {};
  STORES.forEach((s) => { byStore[s.id] = Store.getMonth(s.id, ym) || {}; });
  const misses = missCountByDay(y, m);

  el.reportMonth.textContent = `${y}年${m}月`;

  /* ---- 曜日の見出し ---- */
  el.calHead.innerHTML = '';
  DOW.forEach((w, i) => {
    const c = document.createElement('span');
    c.className = 'cal__dow' + (i === 0 ? ' is-sun' : (i === 6 ? ' is-sat' : ''));
    c.textContent = w;
    el.calHead.appendChild(c);
  });

  /* ---- 日の升目 ---- */
  el.calGrid.innerHTML = '';
  const first = new Date(y, m - 1, 1).getDay();     // その月の1日の曜日
  const last = daysInMonth(y, m);
  for (let i = 0; i < first; i += 1) {
    const blank = document.createElement('span');
    blank.className = 'cal__cell is-empty';
    el.calGrid.appendChild(blank);
  }

  let doneAll = 0, targetAll = 0;
  for (let d = 1; d <= last; d += 1) {
    const dateStr = ymd(y, m, d);
    const dow = new Date(y, m - 1, d).getDay();
    const future = dateStr > ymd(TODAY.y, TODAY.m, TODAY.d);

    const cell = document.createElement('button');
    cell.type = 'button';
    cell.className = 'cal__cell'
      + (d === state.d ? ' is-picked' : '')
      + (dateStr === ymd(TODAY.y, TODAY.m, TODAY.d) ? ' is-today' : '')
      + (future ? ' is-future' : '')
      + (dow === 0 ? ' is-sun' : (dow === 6 ? ' is-sat' : ''));

    const num = document.createElement('span');
    num.className = 'cal__num';
    num.textContent = d;
    cell.appendChild(num);

    /* 店舗の印。
         提出した店舗 … その店舗のアイコン
         定休日       … アイコンをうすく
         未提出       … アイコンは出さず、最後に「未◯」と数で出します */
    const marks = document.createElement('span');
    marks.className = 'cal__marks';
    let done = 0, target = 0, yet = 0;
    STORES.forEach((s) => {
      const closed = Closed.isClosed(s.id, y, m, d);
      const submitted = !closed && !!(byStore[s.id][pad2(d)] || {}).submittedAt;
      if (!closed) {
        target += 1;
        if (submitted) done += 1; else yet += 1;
      }
      if (!closed && !submitted) return;          // 未提出はアイコンを出しません

      const chip = document.createElement('span');
      chip.className = 'logo-chip cal-logo' + (closed ? ' is-closed' : '');
      chip.title = `${s.name}${closed ? '（定休日）' : '（提出済み）'}`;
      fillLogo(chip, s);
      marks.appendChild(chip);
    });
    // まだ出ていない店舗の数。過ぎた日だけ赤くして、目に留まるようにします
    if (yet) {
      const left = document.createElement('span');
      left.className = 'cal-yet' + (future ? '' : ' is-late');
      left.textContent = `未${yet}`;
      left.title = `未提出 ${yet}店舗`;
      marks.appendChild(left);
    }
    cell.appendChild(marks);

    // その日のミスの数
    if (misses[dateStr]) {
      const badge = document.createElement('span');
      badge.className = 'cal-miss';
      badge.textContent = misses[dateStr] > 1 ? misses[dateStr] : '!';
      badge.title = `ミスの記録 ${misses[dateStr]}件`;
      cell.appendChild(badge);
    }
    if (!future && target && done === target) cell.classList.add('is-all');
    if (!future) { doneAll += done; targetAll += target; }

    cell.addEventListener('click', () => {
      state.d = d;
      writeHash();
      render();
    });
    el.calGrid.appendChild(cell);
  }

  el.reportMonthSummary.textContent = targetAll
    ? `今日までの提出 ${doneAll} / ${targetAll}（定休日を除く）`
    : '';
  el.reportMonthSummary.classList.toggle('is-all-done', targetAll > 0 && doneAll === targetAll);
}

/** 選んだ日の中身（店舗ごとの提出状況） */
function renderReportDay() {
  const dateStr = ymd(state.y, state.m, state.d);
  const dow = new Date(state.y, state.m - 1, state.d).getDay();
  el.reportDate.textContent = `${state.y}年${state.m}月${state.d}日（${DOW[dow]}）`;

  let submitted = 0, closedCount = 0;
  el.reportList.innerHTML = '';

  STORES.forEach((s) => {
    const closed = Closed.isClosed(s.id, state.y, state.m, state.d);
    const rec = Store.getDay(s.id, dateStr);
    const items = closed ? [] : itemsForDay(s.id, state.d);
    const done = countDone(rec, items);

    let kind, text, sub = '';
    if (closed) {
      kind = 'closed'; text = '定休日';
      closedCount++;
    } else if (rec.submittedAt) {
      const t = new Date(rec.submittedAt);
      kind = 'done'; text = '提出済み';
      sub = `${pad2(t.getHours())}:${pad2(t.getMinutes())}${rec.submittedBy ? '　' + rec.submittedBy : ''}`;
      submitted++;
    } else {
      kind = 'todo'; text = '未提出';
      sub = `${done} / ${items.length} 項目`;
    }

    const li = document.createElement('li');
    li.className = 'report-item report-item--' + kind;

    const chip = document.createElement('span');
    chip.className = 'logo-chip logo-chip--tab';
    fillLogo(chip, s);

    const name = document.createElement('span');
    name.className = 'report-item__name';
    name.textContent = s.name;

    const status = document.createElement('span');
    status.className = 'report-item__status';
    status.innerHTML = `<span class="report-item__badge">${text}</span>` +
      (sub ? `<span class="report-item__sub">${sub}</span>` : '');

    // 店舗の行を押すと、その店舗のクローズの画面へ
    const go = document.createElement('button');
    go.type = 'button';
    go.className = 'report-item__go';
    go.append(chip, name, status);
    go.addEventListener('click', () => {
      state.storeId = s.id;
      state.view = 'day';
      writeHash();
      render();
    });

    // 「じつはできていなかった」をその場で残せるようにします
    const miss = document.createElement('button');
    miss.type = 'button';
    miss.className = 'report-item__miss';
    miss.textContent = 'ミス';
    miss.title = `${s.name}のミスを記録する`;
    miss.addEventListener('click', () => openMissForm('close', null, { d: dateStr, store: s.id }));

    li.append(go, miss);
    el.reportList.appendChild(li);
  });

  const target = STORES.length - closedCount;
  el.reportSummary.textContent =
    `提出済み ${submitted} / ${target} 店舗` +
    (closedCount ? `（定休日 ${closedCount} 店舗を除く）` : '');
  el.reportSummary.classList.toggle('is-all-done', target > 0 && submitted === target);
}

/* ------------------------------------------------------------
 *  ミスの記録（クローズと週間掃除の両方で使います）
 *
 *  記録は kind で分けています。
 *    close … クローズの提出記録のページ
 *    week  … 週間掃除の達成状況のページ
 *  古い記録には kind がないので、その場合は close として扱います。
 * ---------------------------------------------------------- */

/** 画面ごとの部品。同じ作りを2か所で使い回します */
const MISS_UI = {
  close: {
    count: 'missCount', filter: 'missFilter', tally: 'missTally', list: 'missList',
    empty: 'この月のミスの記録はありません。',
  },
  week: {
    count: 'wmissCount', filter: 'wmissFilter', tally: 'wmissTally', list: 'wmissList',
    empty: 'この期のミスの記録はありません。',
  },
};

/** 画面ごとの「この月／この期」と「全て」、店舗のしぼり */
const missView = {
  close: { range: 'near', filter: '' },
  week: { range: 'near', filter: '' },
};

/**
 * 入っているミスを全部（新しい順）
 *
 * 保存データを1回だけ読み、_miss/ で始まる入れ物を全て集めます。
 */
function missAll(kind) {
  const dump = Store.adapter.dump();
  const out = [];
  Object.keys(dump).forEach((key) => {
    if (!key.startsWith(MISS_STORE + '/')) return;
    const ym = key.slice(MISS_STORE.length + 1);
    const items = (dump[key] || {}).items || {};
    Object.keys(items).forEach((id) => {
      const v = items[id];
      if (!v || !v.done || !(v.text || '').trim()) return;
      if ((v.kind || 'close') !== kind) return;
      out.push({ id, ym, ...v });
    });
  });
  return out.sort((a, b) => (b.d || '').localeCompare(a.d || '') || (b.at || '').localeCompare(a.at || ''));
}

/** いま見ている範囲（クローズ＝その月／週間掃除＝その期）に入っているか */
function missInRange(kind, e) {
  if (kind === 'week') {
    const [y, m, d] = (e.d || '').split('-').map(Number);
    if (!y) return false;
    // ★店舗ごとの目盛りで絞ります（2026-11-25、本部の⑧・ko-dai さんの「B」）。
    //   2週間の店舗はその期、1か月で区切る店舗は（切り替わったあとなら）その月。
    //   店舗のない記録と、関数がない（古い config.js と混ざった）ときは今までどおり期
    if (e.store && typeof weekUnitKey === 'function') {
      return weekUnitKey(e.store, weekStartOf(y, m, d)) === weekUnitKey(e.store, currentWeek());
    }
    return periodOfDate(y, m, d) === currentPeriod();
  }
  return (e.d || '').startsWith(missMonthKey(state.y, state.m));
}

/** その月のミスを「日付 → 件数」に（提出記録のカレンダーの印） */
function missCountByDay(y, m) {
  const out = {};
  missAll('close')
    .filter((e) => (e.d || '').startsWith(missMonthKey(y, m)))
    .forEach((e) => { out[e.d] = (out[e.d] || 0) + 1; });
  return out;
}

/** ミスの一覧（この月・この期／全て、店舗でしぼれます） */
function renderMissList(kind) {
  const ui = MISS_UI[kind];
  const view = missView[kind];
  const everything = missAll(kind);
  const all = view.range === 'all' ? everything : everything.filter((e) => missInRange(kind, e));
  const list = view.filter ? all.filter((e) => e.store === view.filter) : all;

  const $count = $(ui.count), $filter = $(ui.filter), $tally = $(ui.tally), $list = $(ui.list);
  $count.textContent = list.length ? `（${list.length}件）` : '';

  /* ---- 店舗でしぼるボタン。件数も出します ---- */
  const countOf = (id) => all.filter((e) => e.store === id).length;
  $filter.innerHTML = '';
  const chip = (id, label, n) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'exp-chip' + (view.filter === id ? ' is-on' : '');
    b.dataset.store = id;
    if (id) b.style.setProperty('--pick-color', getStore(id).color);
    b.textContent = n ? `${label} ${n}` : label;
    b.addEventListener('click', () => { view.filter = id; renderMissList(kind); });
    $filter.appendChild(b);
  };
  chip('', `全店舗 ${all.length}`, 0);
  STORES.forEach((s) => chip(s.id, s.name, countOf(s.id)));

  /* ---- 店舗ごとの件数（多い順）---- */
  const tally = STORES.map((s) => ({ s, n: countOf(s.id) })).filter((r) => r.n)
    .sort((a, b) => b.n - a.n);
  $tally.textContent = tally.length > 1
    ? '多い順　' + tally.map((r) => `${r.s.name} ${r.n}件`).join('　／　') : '';
  $tally.classList.toggle('is-hidden', tally.length < 2);

  /* ---- 一覧 ---- */
  $list.innerHTML = '';
  if (!list.length) {
    const li = document.createElement('li');
    li.className = 'miss-empty';
    li.textContent = view.range === 'all' ? 'ミスの記録はまだありません。' : ui.empty;
    $list.appendChild(li);
    return;
  }

  list.forEach((e) => {
    const store = getStore(e.store);
    const li = document.createElement('li');
    li.className = 'miss-item';
    if (store) li.style.setProperty('--row-color', store.color);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'miss-item__btn';
    const [yy, mm, dd] = (e.d || '').split('-');
    // 全てを見ているときは、何年かも分かるようにします
    const date = mm ? ((view.range === 'all' ? `${yy}/` : '') + `${+mm}/${+dd}`) : '—';
    btn.innerHTML =
      `<span class="miss-item__date">${date}</span>` +
      '<span class="miss-item__store"></span>' +
      '<span class="miss-item__who"></span>' +
      '<span class="miss-item__text"></span>' +
      `<span class="miss-item__by">${e.by ? '記録 ' + e.by : ''}</span>`;
    btn.querySelector('.miss-item__store').textContent = store ? store.name : '（店舗なし）';
    btn.querySelector('.miss-item__who').textContent = e.who || '—';
    btn.querySelector('.miss-item__text').textContent = e.text || '';
    btn.addEventListener('click', () => openMissForm(kind, e));

    li.appendChild(btn);
    $list.appendChild(li);
  });
}

/* -------- ミスを記録する画面（1つを使い回します） -------- */
let missEditing = null;
let missStore = '';
let missKind = 'close';

function openMissForm(kind, entry, preset = {}) {
  missKind = kind;
  missEditing = entry || null;
  missStore = entry ? (entry.store || '') : (preset.store || '');
  el.missDate.value = entry ? entry.d : (preset.d || ymd(state.y, state.m, state.d));
  el.missText.value = entry ? (entry.text || '') : '';
  el.missError.textContent = '';
  el.missFormTitle.textContent = (entry ? 'ミスの記録を直す' : 'ミスを記録する')
    + (kind === 'week' ? '（週間掃除）' : '');
  el.missSave.textContent = entry ? '直す' : '記録する';
  el.missDeleteRow.classList.toggle('is-hidden', !entry);

  /* 記録した人 */
  const names = Staff.list();
  if (entry && entry.by && !names.includes(entry.by)) names.push(entry.by);
  el.missBy.innerHTML = '<option value="">選んでください</option>';
  names.forEach((n) => {
    const o = document.createElement('option');
    o.value = n; o.textContent = n;
    el.missBy.appendChild(o);
  });
  el.missBy.value = entry ? (entry.by || '') : '';

  /* ミスした人。リストにない人（アルバイトなど）は「その他」で名前を書きます */
  const who = entry ? (entry.who || '') : '';
  const list = Staff.list();
  el.missWho.innerHTML = '<option value="">選んでください</option>';
  list.forEach((n) => {
    const o = document.createElement('option');
    o.value = n; o.textContent = n;
    el.missWho.appendChild(o);
  });
  const other = document.createElement('option');
  other.value = MISS_OTHER;
  other.textContent = 'その他（名前を書く）';
  el.missWho.appendChild(other);

  const known = who && list.includes(who);
  el.missWho.value = known ? who : (who ? MISS_OTHER : '');
  el.missWhoFree.value = known ? '' : who;
  renderMissWhoField();

  /* 店舗のボタン */
  el.missStores.innerHTML = '';
  STORES.forEach((s) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'exp-chip';
    b.dataset.store = s.id;
    b.style.setProperty('--pick-color', s.color);
    b.textContent = s.name;
    b.addEventListener('click', () => { missStore = s.id; renderMissChips(); });
    el.missStores.appendChild(b);
  });
  renderMissChips();

  el.missModal.classList.remove('is-hidden');
}

function renderMissChips() {
  [...el.missStores.children].forEach((b) => b.classList.toggle('is-on', b.dataset.store === missStore));
}

/** 「その他」を選んだときだけ、名前を書く欄を出します */
function renderMissWhoField() {
  el.missWhoFree.classList.toggle('is-hidden', el.missWho.value !== MISS_OTHER);
}

function saveMiss() {
  const d = el.missDate.value;
  const by = el.missBy.value;
  const who = el.missWho.value === MISS_OTHER
    ? el.missWhoFree.value.trim()
    : el.missWho.value;
  const text = el.missText.value.replace(/\r/g, '').trim();

  if (!d) { el.missError.textContent = '日付を入れてください。'; return; }
  if (!missStore) { el.missError.textContent = 'どの店舗かを選んでください。'; return; }
  if (el.missWho.value === MISS_OTHER && !who) {
    el.missError.textContent = 'ミスした人の名前を書いてください。'; return;
  }
  if (!text) { el.missError.textContent = '内容を入れてください。'; return; }

  // 入れ先は「その日の月」。月をまたいで入れても、正しい月に入ります
  const [yy, mm, dd] = d.split('-').map(Number);
  const key = missMonthKey(yy, mm);
  const id = missEditing ? missEditing.id
    : 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  // 直すときに日付を別の月へ動かした場合は、元の月から取り除いてから移します
  // （どの月に入っている記録かは、一覧を作るときに ym として持たせてあります）
  if (missEditing) {
    const from = missEditing.ym || key;
    if (from !== key) Store.setItem(MISS_STORE, from, id, { done: false, text: '' });
  }

  Store.setItem(MISS_STORE, key, id, {
    done: true, d, store: missStore, text, who, by, kind: missKind,
  });

  // その記録が見える場所へ移します
  state.y = yy; state.m = mm;
  state.d = Math.min(dd, daysInMonth(yy, mm));
  el.missModal.classList.add('is-hidden');
  writeHash();
  render();
  renderSyncStatus();
}

async function removeMiss() {
  if (!missEditing) return;
  const store = getStore(missEditing.store);
  const ok = await askConfirm({
    item: `${(missEditing.d || '').replace(/^\d{4}-/, '')}　${store ? store.name : ''}`,
    message: 'このミスの記録を消します。よろしいですか？',
    okLabel: '消す',
    danger: true,
  });
  if (!ok) return;

  // 中身を空にすると一覧から外れます（消したことも同期で全端末に伝わります）
  Store.setItem(MISS_STORE, missEditing.ym || missMonthKey(state.y, state.m), missEditing.id,
    { done: false, text: '' });
  el.missModal.classList.add('is-hidden');
  render();
  renderSyncStatus();
}

/** 「この月／この期」と「全て」の切り替えを取り付けます */
function bindMissRange(kind, id) {
  $(id).addEventListener('click', (e) => {
    const b = e.target.closest('.seg__btn');
    if (!b) return;
    missView[kind].range = b.dataset.range;
    [...$(id).children].forEach((n) => n.classList.toggle('is-on', n === b));
    renderMissList(kind);
  });
}

/** 表示中の日付を前後にずらす（月・年をまたいでもOK） */
/** 週間掃除の一覧を1年ずらします（その年の1つ目の期に移ります） */
function shiftWeekAllYear(diff) {
  const year = state.y + diff;
  let p = periodOfDate(year, 1, 1);
  if (p.slice(0, 4) < String(year)) p = addDaysStr(p, 14);
  goToWeek(p);
  writeHash();
  render();
}

/** 提出記録のカレンダーを1か月ずらします（日は その月に収まる日に寄せます） */
function shiftReportMonth(diff) {
  const dt = new Date(state.y, state.m - 1 + diff, 1);
  state.y = dt.getFullYear();
  state.m = dt.getMonth() + 1;
  state.d = Math.min(state.d, daysInMonth(state.y, state.m));
  writeHash();
  render();
}

function shiftDay(diff) {
  const dt = new Date(state.y, state.m - 1, state.d + diff);
  state.y = dt.getFullYear();
  state.m = dt.getMonth() + 1;
  state.d = dt.getDate();
  writeHash();
  render();
}

/** 表示中の月を前後にずらす（立替金の画面で使います） */
function shiftMonth(diff) {
  const dt = new Date(state.y, state.m - 1 + diff, 1);
  state.y = dt.getFullYear();
  state.m = dt.getMonth() + 1;
  state.d = Math.min(state.d, daysInMonth(state.y, state.m));
  writeHash();
  render();
}

/* ------------------------------------------------------------
 *  この日だけ営業／休業にする切り替え
 * ---------------------------------------------------------- */
function renderDayFlags(closed, dateStr) {
  const ex = Closed.exceptionOn(state.storeId, dateStr);

  el.overrideTag.classList.toggle('is-hidden', !ex);
  if (ex) {
    el.overrideTag.textContent = ex === 'closed' ? '臨時休業' : '臨時営業';
    el.overrideTag.className = 'override-tag override-tag--' + ex;
  }
  el.overrideReset.classList.toggle('is-hidden', !ex);
  el.closedToggle.textContent = closed ? 'この日は営業する' : 'この日を休業にする';
}

/** この日の営業／休業を切り替える */
function toggleDayClosed() {
  const dateStr = ymd(state.y, state.m, state.d);
  const closed = closedOn(state.storeId, state.d);
  const next = closed ? 'open' : 'closed';

  askConfirm({
    item: `${state.m}月${state.d}日`,
    message: next === 'closed'
      ? 'この日を休業にします。確認作業は不要になり、確認漏れにも数えません。'
      : 'この日を営業日にします。通常どおり確認作業が表示されます。',
    okLabel: next === 'closed' ? '休業にする' : '営業にする',
  }).then((ok) => {
    if (!ok) return;
    // 曜日の設定と同じ結果になるなら例外は持たない（設定が散らからないように）
    const byDow = Closed.dows(state.storeId).includes(new Date(state.y, state.m - 1, state.d).getDay());
    Closed.setException(state.storeId, dateStr, (next === 'closed') === byDow ? null : next);
    render();
  });
}

/* ------------------------------------------------------------
 *  担当者プルダウン
 * ---------------------------------------------------------- */
function renderStaffSelect(current) {
  const names = Staff.list();
  // 過去に選ばれた名前がリストから消えていても表示は残す
  if (current && !names.includes(current)) names.unshift(current);

  el.staffSelect.innerHTML = '';
  const blank = document.createElement('option');
  blank.value = '';
  blank.textContent = '未選択';
  el.staffSelect.appendChild(blank);

  names.forEach((name) => {
    const o = document.createElement('option');
    o.value = name;
    o.textContent = name;
    el.staffSelect.appendChild(o);
  });

  // ★担当者の出し入れは**マネージだけ**です（ko-dai の指示・2026-09-05）。
  //   前はここに「＋ 担当者リストを編集…」を出していましたが、
  //   押しても設定が開くだけで、**そこに編集する所はありません**でした。
  //   名前と中身が食いちがっていたので、消しました。
  //   まだ1人も登録がないときだけ、どこで登録するかを出します（選べません）。
  if (!names.length) {
    const どこ = document.createElement('option');
    どこ.value = '';
    どこ.disabled = true;
    どこ.textContent = '担当者はマネージで登録します';
    el.staffSelect.appendChild(どこ);
  }

  el.staffSelect.value = current;
  el.staffSelect.classList.toggle('is-empty', !current);
}

/** 1項目の行を組み立て */
function buildItemRow(storeId, dateStr, item, data) {
  data = data || { done: false, value: '', at: null };

  const row = document.createElement('div');
  row.className = 'item' + (data.done ? ' is-done' : '');

  const cb = document.createElement('input');
  cb.type = 'checkbox';
  cb.className = 'item__check';
  cb.checked = !!data.done;
  cb.id = `chk-${item.id}`;

  const body = document.createElement('div');
  body.className = 'item__body';

  const label = document.createElement('label');
  label.className = 'item__label';
  label.htmlFor = cb.id;
  label.textContent = item.label;
  body.appendChild(label);

  if (item.hint) {
    const hint = document.createElement('p');
    hint.className = 'item__hint';
    hint.textContent = item.hint;
    body.appendChild(hint);
  }

  /* 数値・テキスト入力 */
  if (item.type === 'number' || item.type === 'text') {
    const wrap = document.createElement('div');
    wrap.className = 'item__value';
    const input = document.createElement('input');
    input.className = 'item__input' + (item.type === 'text' ? ' item__input--text' : '');
    input.value = data.value || '';
    if (item.type === 'number') {
      input.type = 'text';
      input.inputMode = 'decimal';
      input.placeholder = '数値を入力';
      // 全角の数字（１２３）で入れても半角に直します
      bindNumericInput(input);
    } else {
      input.type = 'text';
      input.placeholder = '内容を入力';
    }
    input.addEventListener('change', () => {
      // 数値の項目は、貼り付けなどで全角のまま残った場合もここで直します
      if (item.type === 'number') input.value = toHalfWidthNumber(input.value);
      Store.setItem(storeId, dateStr, item.id, { value: input.value });
      renderDayTabs(false);
    });
    wrap.appendChild(input);
    if (item.unit) {
      const u = document.createElement('span');
      u.className = 'item__unit';
      u.textContent = item.unit;
      wrap.appendChild(u);
    }
    body.appendChild(wrap);
  }

  /* チェックした時刻（担当者はその日の担当者なので項目ごとには出さない） */
  const time = document.createElement('span');
  time.className = 'item__time';
  time.textContent = timeText(data);

  /* チェックを入れるときは、押したその場で入れます。
     ★もとは入れるときも「完了にする」の確認を出していましたが、
       2026-09-18 に ko-dai さんの指示でやめました。まちがえたら、もう一度押せば外せます。
     外すときだけ確かめます。提出済みの日に外すと、提出の取り消しまで起きるためです。 */
  const apply = (on, unsubmit) => {
    cb.checked = on;
    const next = Store.setItem(storeId, dateStr, item.id, { done: on });
    if (unsubmit) Store.unsubmit(storeId, dateStr);
    row.classList.toggle('is-done', on);
    time.textContent = timeText(next);
    refreshProgress();
    renderDayTabs(false);
  };

  cb.addEventListener('click', (e) => {
    // click の時点で checked は既に反転済み＝「これから入れたい状態」
    if (cb.checked) { apply(true, false); return; }

    // 外すとき：preventDefault で見た目を元に戻し、「はい」のときだけ外します
    e.preventDefault();
    const wasSubmitted = !!Store.getDay(storeId, dateStr).submittedAt;
    askConfirm({
      item: item.label,
      message: wasSubmitted
        ? 'この項目のチェックを外します。この日は提出済みのため、提出も取り消されます。'
        : 'この項目のチェックを外します。よろしいですか？',
      okLabel: 'チェックを外す',
      danger: true,
    }).then((ok) => { if (ok) apply(false, wasSubmitted); });
  });

  row.appendChild(cb);
  row.appendChild(body);
  row.appendChild(time);
  return row;
}

function timeText(data) {
  if (!data.done || !data.at) return '';
  const t = new Date(data.at);
  return `${pad2(t.getHours())}:${pad2(t.getMinutes())}`;
}

/** チェック後に進捗バーとセクション件数だけ更新 */
function refreshProgress() {
  const rec = Store.getDay(state.storeId, ymd(state.y, state.m, state.d));
  const items = selectedDayItems();
  const done = countDone(rec, items);
  const pct = items.length ? Math.round((done / items.length) * 100) : 0;
  el.progressBar.style.width = pct + '%';
  el.progressBar.classList.toggle('is-done', done === items.length && items.length > 0);
  el.progressText.textContent = items.length ? `${done} / ${items.length}` : '定休日';

  const ignoreClosed = closedOn(state.storeId, state.d);
  getChecklist(state.storeId).forEach((sec) => {
    const badge = el.checklist.querySelector(`.section__count[data-section-id="${sec.id}"]`);
    if (!badge) return;
    const secItems = sectionItemsForDay(sec, state.storeId, state.d, ignoreClosed);
    const n = countDone(rec, secItems);
    badge.textContent = `${n} / ${secItems.length}`;
    badge.classList.toggle('is-done', n === secItems.length);
  });

  el.updated.textContent = rec.updatedAt
    ? `最終更新：${new Date(rec.updatedAt).toLocaleString('ja-JP')}${rec.updatedBy ? '（' + rec.updatedBy + '）' : ''}`
    : '';

  refreshSubmitCard();
}

/** チェックのたびに提出ボタンの状態も作り直す */
function refreshSubmitCard() {
  const dateStr = ymd(state.y, state.m, state.d);
  const rec = Store.getDay(state.storeId, dateStr);
  const closed = closedOn(state.storeId, state.d);
  const items = selectedDayItems();
  renderSubmit(closed, !closed || hasAnyData(rec), dateStr, rec, items, countDone(rec, items));
  renderWeekSubmit(dateStr);
}

/* ============================================================
 *  描画：週間掃除ビュー
 *
 *  縦が項目、横が週（日曜はじまり）。1週ずつ／2週まとめて を選べます。
 *  記録は「週」ごとに1つで、クローズの記録とは別に持っています
 *  （キーは storeId/W2026-08-02 の形。config.js の weekRecKey）。
 *
 *  提出と達成率の単位は「2週間（期）」です。期の1週目の記録に
 *  提出の印と備考を持たせています。
 *
 *  ★1か月で区切る店舗（config.js の WEEKLY_MONTH_FROM。2026-11-25〜）は、
 *    切り替わった週から「月の表」になります（横がその月の4〜5週）。
 *    提出と備考は M<YYYY-MM> の行です。期か月かは weekUnitOf で1回だけ決めます。
 * ============================================================ */

/** いま見ている週（日曜の日付） */
function currentWeek() {
  return weekStartOf(state.y, state.m, state.d);
}

/** いま見ている期（2週間）の1週目 */
function currentPeriod() {
  return periodStartOf(currentWeek());
}

/** 表示する週を移す。日付は、その週の日曜に合わせます */
function goToWeek(weekStart) {
  const [y, m, d] = weekStart.split('-').map(Number);
  state.y = y; state.m = m; state.d = d;
}

/** いま見ている月（'YYYY-MM'）。週の水曜が入っている月です */
function currentMonth() {
  return weekMonthOf(currentWeek());
}

/** いま見ているところは、月で区切るか（1か月で区切る店舗の、切り替わったあとの週） */
function viewingMonth() {
  return isMonthMode(state.storeId, currentWeek());
}

/*
 * ★下の3つは、本部のイベント登録が**この名前で**呼びます（2026-11-25、本部との約束。決裁.md）。
 *   名前を変えると、黙って2週間のまま動きます。test_weekly.js が名前を見張っています。
 *   stepWeekView・stepWeekAll は**日を動かすだけ**です（writeHash と render は呼ぶ側が呼びます）。
 */

/** 備考を書く行の名前（storeId/ の後ろ。例 W2026-11-22・M2026-12） */
function weekNoteKey() {
  return weekUnitOf(state.storeId, currentWeek()).key;
}

/** 前・次へ送る（1か月で区切る店舗は1か月、それ以外は2週間） */
function stepWeekView(dir) {
  const storeId = state.storeId;
  if (viewingMonth()) {
    const weeks = storeMonthWeeks(storeId, shiftMonthStr(currentMonth(), dir));
    // 切り替わる前の月へ戻るときは、切り替わる直前の期へ
    goToWeek(weeks.length ? weeks[0] : addDaysStr(monthModeStart(storeId), -14));
    return;
  }
  // 期から次へ送ると、切り替わる週（月の1週目）にちょうど着きます
  goToWeek(addDaysStr(currentPeriod(), dir * 14));
}

/** 6店舗の達成状況の前・次。今までどおり2週間ずつ（ko-dai さん「B」＝店舗ごとに目盛りを変える。
 *  1か月で区切る店舗は、選んだ日が入っている月をカードに出します。renderWeekAllPeriod） */
function stepWeekAll(dir) {
  goToWeek(addDaysStr(currentPeriod(), dir * 14));
}

/**
 * 業務選択のカードに出す、週間掃除のいまの状況 { text, kind }
 * ★業務選択の taskStatus がこの名前で呼びます（2026-11-25、本部が⑦でつなぎました。決裁.md）。
 *   2週間の店舗では、今までの taskStatus の週間掃除と同じ文を返します。
 */
function weekTaskStatus(storeId) {
  const u = weekUnitOf(storeId, weekStartOf(TODAY.y, TODAY.m, TODAY.d));
  const st = u.status;
  if (!st.total) return { text: '項目なし', kind: 'none' };
  if (st.submittedAt) return { text: `提出済み ${st.rate}%`, kind: 'done' };
  const [, lm, ld] = u.last.split('-').map(Number);
  return { text: `${st.rate}%　提出 ${lm}/${ld}`, kind: 'todo' };
}

/** ISO日時を「8/12」の形にする */
function shortDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d)) return '';
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

function renderWeekView() {
  const storeId = state.storeId;
  // ★1か月で区切る店舗の、切り替わったあとの週は「月の表」
  if (viewingMonth()) { renderMonthTable(storeId); return; }
  const period = currentPeriod();
  const weeks = periodWeeks(period);
  const nowWeek = weekStartOf(TODAY.y, TODAY.m, TODAY.d);

  /* ---- 見出しと送り戻し ---- */
  el.weekNavMain.textContent = periodRangeLabel(period);
  el.weekNavSub.textContent = period === periodStartOf(nowWeek) ? 'この2週間' : '2週間分';
  weekNavWords('今期', '2週間');

  /* ---- 表 ---- */
  const items = getWeekly(storeId).filter((it) => weeks.some((w) => weeklyAppliesTo(it, w, storeId)));
  const empty = items.length === 0;
  el.weekEmpty.classList.toggle('is-hidden', !empty);
  el.weekNoteCard.classList.toggle('is-hidden', empty);
  el.periodCard.classList.toggle('is-hidden', empty);
  el.weekTableWrap.classList.toggle('is-hidden', empty);

  const t = el.weekTable;
  t.innerHTML = '';

  const thead = document.createElement('thead');
  const htr = document.createElement('tr');
  htr.innerHTML = '<th class="col-item">掃除する場所</th>';
  weeks.forEach((w, i) => {
    const th = document.createElement('th');
    // 横1列に収める（「8/9〜8/15」を1行で）
    th.innerHTML =
      `<span class="week-th__nth">${i + 1}週目</span>` +
      `<span class="week-th__range">${weekShortLabel(w)}〜${weekShortLabel(weekEndOf(w))}</span>`;
    if (w === nowWeek) {
      th.classList.add('is-now');
      // 左右どちらが今週かが ひと目で分かるように札を出します
      th.insertAdjacentHTML('beforeend', '<span class="week-th__now">今週</span>');
    }
    th.title = weekRangeLabel(w);
    htr.appendChild(th);
  });
  thead.appendChild(htr);
  t.appendChild(thead);

  const tbody = document.createElement('tbody');
  // ホール・キッチン・トイレ…の見出しで区切って並べます
  const groups = groupWeekly(items);
  groups.forEach((g) => {
    // 見出しが1つしかないときは、わざわざ帯を出しません
    if (groups.length > 1) {
      const htr2 = document.createElement('tr');
      htr2.className = 'week-group';
      const gtd = document.createElement('td');
      gtd.colSpan = 3;
      // 色の棒＋名前。上に余白を空けて、項目の行と見分けやすくします
      const glabel = document.createElement('span');
      glabel.className = 'week-group__label';
      glabel.textContent = g.name;
      gtd.appendChild(glabel);
      htr2.appendChild(gtd);
      tbody.appendChild(htr2);
    }

    g.items.forEach((it, i) => {
      const tr = document.createElement('tr');
      // 1行おきに色を付けて、目が横にすべらないようにします（見出しごとに数え直し）
      if (i % 2 === 1) tr.classList.add('is-alt');

      const nameTd = document.createElement('td');
      nameTd.className = 'col-item';
      nameTd.textContent = it.label;
      // 毎週やるものにだけ印を付けます（2週に1回のものは、マスが1つに
      // つながっているので印は付けません）。
      // ★毎月の項目（1か月で区切る店舗が切り替わる前の期）は、2週と見分けられるよう「毎月」
      const every = weeklyEvery(it);
      if (every !== 'biweek') {
        const tag = document.createElement('span');
        tag.className = 'week-every';
        tag.textContent = WEEKLY_EVERY[every].tag;
        nameTd.appendChild(tag);
      }
      tr.appendChild(nameTd);

      // 2週に1回の項目は、記録を期の1週目にまとめて持ち、マスも1つにつなげます
      // （毎月の項目も、期で見る間は同じ。config.js の periodSlots と合わせています）
      if (every !== 'week') {
        const td = weekCell(storeId, it, period, nowWeek);
        td.classList.add('week-cell--span');
        td.colSpan = 2;
        tr.appendChild(td);
      } else {
        weeks.forEach((w) => tr.appendChild(weekCell(storeId, it, w, nowWeek)));
      }
      tbody.appendChild(tr);
    });
  });
  t.appendChild(tbody);

  renderPeriodCard(storeId, period);

  /* ---- 備考（期ごと） ---- */
  el.weekNote.value = Store.getDay(storeId, weekRecKey(period)).note || '';
  el.weekNote.placeholder = 'この2週間の気付き、次回への申し送りなど';

  /* ---- 随時掃除（上の表とは別物。達成率には入れません） ---- */
  renderAnytimeBlock();
}

/** 表のマス1つ。押すと「やった人」を選ぶ画面が出ます */
function weekCell(storeId, item, week, nowWeek) {
  const td = document.createElement('td');
  td.className = 'week-cell';
  if (week === nowWeek) td.classList.add('is-now');
  if (week > nowWeek) td.classList.add('is-future');

  if (!weeklyAppliesTo(item, week, storeId)) {
    td.classList.add('is-future');
    td.innerHTML = '<span class="cell-mark cell-mark--none">–</span>';
    return td;
  }

  const cur = Store.getDay(storeId, weekRecKey(week)).items?.[item.id];
  const btn = weekDoneButton(cur);
  btn.title = `${item.label}　${weekRangeLabel(week)}`;
  btn.addEventListener('click', () => openDoerModal(item, week));
  td.appendChild(btn);
  return td;
}

/** マスの中のボタン（✓・担当者・日付）。期の表と月の表で共通です */
function weekDoneButton(cur) {
  const done = !!cur?.done;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'week-btn' + (done ? ' is-done' : '');

  // 済んだマスは「✓ 担当者 日付」を横1列に並べます
  const mark = document.createElement('span');
  mark.className = 'week-btn__mark';
  mark.textContent = done ? '✓' : '・';
  btn.appendChild(mark);

  if (done) {
    if (cur.by) {
      const by = document.createElement('span');
      by.className = 'week-btn__name';
      by.textContent = cur.by;
      btn.appendChild(by);
    }
    const at = shortDate(cur.at);
    if (at) {
      const when = document.createElement('span');
      when.className = 'week-btn__date';
      when.textContent = at;
      btn.appendChild(when);
    }
  }
  return btn;
}

/**
 * 送りのボタンの文字（index.html に書いてあるのは2週間の文字なので、月の表のときはここで書き換えます）
 *   today … 「今期」か「今月」／ span … 読み上げ用の「前の2週間」「前の1か月」
 */
function weekNavWords(today, span) {
  const t = document.getElementById('weekToday');
  const p = document.getElementById('weekPrev');
  const n = document.getElementById('weekNext');
  if (t) t.textContent = today;
  if (p) p.setAttribute('aria-label', `前の${span}`);
  if (n) n.setAttribute('aria-label', `次の${span}`);
}

/* ------------------------------------------------------------
 *  月の表（1か月で区切る店舗。2026-11-25〜）
 *
 *  横がその月の4〜5週。マスは config.js の monthSlots のとおりです。
 *    毎週 … 週ごとに1マス
 *    2週に1回 … 月の前半・後半で1マスずつ（つなげて出します）
 *    毎月 … 月に1マス（全部の週をつなげて出します）
 *  ★1か月の全部の項目を、いつ・だれがやったか、この1枚で見られるようにしています
 * ---------------------------------------------------------- */
function renderMonthTable(storeId) {
  const ym = currentMonth();
  const weeks = storeMonthWeeks(storeId, ym);
  const nowWeek = weekStartOf(TODAY.y, TODAY.m, TODAY.d);
  const nowYm = isMonthMode(storeId, nowWeek) ? weekMonthOf(nowWeek) : '';

  /* ---- 見出しと送り戻し ---- */
  el.weekNavMain.textContent = monthTitle(ym);
  el.weekNavSub.textContent = (ym === nowYm ? '今月　' : '') + monthRangeLabel(storeId, ym);
  weekNavWords('今月', '1か月');

  /* ---- 表 ---- */
  const slots = monthSlots(storeId, ym);
  const items = [];
  const seen = new Set();
  slots.forEach((s) => { if (!seen.has(s.item.id)) { seen.add(s.item.id); items.push(s.item); } });
  const empty = items.length === 0;
  el.weekEmpty.classList.toggle('is-hidden', !empty);
  el.weekNoteCard.classList.toggle('is-hidden', empty);
  el.periodCard.classList.toggle('is-hidden', empty);
  el.weekTableWrap.classList.toggle('is-hidden', empty);

  const t = el.weekTable;
  t.innerHTML = '';

  const thead = document.createElement('thead');
  const htr = document.createElement('tr');
  htr.innerHTML = '<th class="col-item">掃除する場所</th>';
  weeks.forEach((w, i) => {
    const th = document.createElement('th');
    // 5週あっても狭い画面に収まるよう、「1週目」と日付を2行にします
    th.innerHTML =
      `<span class="week-th__nth">${i + 1}週目</span><br>` +
      `<span class="week-th__range">${weekShortLabel(w)}〜</span>`;
    if (w === nowWeek) {
      th.classList.add('is-now');
      th.insertAdjacentHTML('beforeend', '<span class="week-th__now">今週</span>');
    }
    th.title = weekRangeLabel(w);
    htr.appendChild(th);
  });
  thead.appendChild(htr);
  t.appendChild(thead);

  const tbody = document.createElement('tbody');
  const groups = groupWeekly(items);
  groups.forEach((g) => {
    if (groups.length > 1) {
      const htr2 = document.createElement('tr');
      htr2.className = 'week-group';
      const gtd = document.createElement('td');
      gtd.colSpan = weeks.length + 1;
      const glabel = document.createElement('span');
      glabel.className = 'week-group__label';
      glabel.textContent = g.name;
      gtd.appendChild(glabel);
      htr2.appendChild(gtd);
      tbody.appendChild(htr2);
    }

    g.items.forEach((it, i) => {
      const tr = document.createElement('tr');
      if (i % 2 === 1) tr.classList.add('is-alt');

      const nameTd = document.createElement('td');
      nameTd.className = 'col-item';
      nameTd.textContent = it.label;
      // 月の表では、どの頻度にも印を付けます（毎週・2週・毎月）
      const tag = document.createElement('span');
      tag.className = 'week-every';
      tag.textContent = WEEKLY_EVERY[weeklyEvery(it)].tag;
      nameTd.appendChild(tag);
      tr.appendChild(nameTd);

      // マスを週の順に並べます。マスのない週（足した日より前など）は「–」
      const mine = slots.filter((s) => s.item.id === it.id);
      for (let k = 0; k < weeks.length;) {
        const slot = mine.find((s) => s.week === weeks[k]);
        if (slot) {
          tr.appendChild(monthCell(storeId, slot, nowWeek));
          k += slot.weeks.length;
        } else {
          const td = document.createElement('td');
          td.className = 'week-cell is-future' + (weeks[k] === nowWeek ? ' is-now' : '');
          td.innerHTML = '<span class="cell-mark cell-mark--none">–</span>';
          tr.appendChild(td);
          k += 1;
        }
      }
      tbody.appendChild(tr);
    });
  });
  t.appendChild(tbody);

  renderPeriodCard(storeId, weeks[0]);

  /* ---- 備考（月ごと。M<YYYY-MM> の行） ---- */
  el.weekNote.value = Store.getDay(storeId, monthRecKey(ym)).note || '';
  el.weekNote.placeholder = 'この1か月の気付き、次回への申し送りなど';

  /* ---- 随時掃除（上の表とは別物。達成率には入れません） ---- */
  renderAnytimeBlock();
}

/** 月の表のマス1つ。何週かつながったマスもあります */
function monthCell(storeId, slot, nowWeek) {
  const td = document.createElement('td');
  td.className = 'week-cell';
  const span = slot.weeks.length;
  if (span > 1) {
    td.classList.add('week-cell--span');
    td.colSpan = span;
  } else if (slot.week === nowWeek) {
    td.classList.add('is-now');
  }
  if (slot.week > nowWeek) td.classList.add('is-future');

  const cur = Store.getDay(storeId, slot.key).items?.[slot.item.id];
  const btn = weekDoneButton(cur);
  btn.title = `${slot.item.label}　${weeksRangeLabel(slot.weeks)}`;
  btn.addEventListener('click', () => openDoerModal(slot.item, slot.week, slot));
  td.appendChild(btn);
  return td;
}

/* ------------------------------------------------------------
 *  達成率の円グラフ（ドーナツ）
 *
 *  中央に％の数字を大きく置き、輪の長さで進み具合を見せます。
 *  数字が主役で、輪はその補助です。
 * ---------------------------------------------------------- */
function donut(rate, { size = 96, stroke = 10, color = 'var(--store)', label = '' } = {}) {
  const NS = 'http://www.w3.org/2000/svg';
  const pct = Math.min(Math.max(rate, 0), 100);
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;

  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
  svg.setAttribute('class', 'donut');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `${label}達成率 ${rate}%`);

  const title = document.createElementNS(NS, 'title');
  title.textContent = `${label}達成率 ${rate}%`;
  svg.appendChild(title);

  // 下地の輪（100%分の目盛り）
  const track = document.createElementNS(NS, 'circle');
  track.setAttribute('class', 'donut__track');
  track.setAttribute('cx', size / 2);
  track.setAttribute('cy', size / 2);
  track.setAttribute('r', r);
  track.setAttribute('stroke-width', stroke);
  svg.appendChild(track);

  // 進んだ分の輪。12時から時計回りに伸びます
  if (pct > 0) {
    const arc = document.createElementNS(NS, 'circle');
    arc.setAttribute('class', 'donut__arc');
    arc.setAttribute('cx', size / 2);
    arc.setAttribute('cy', size / 2);
    arc.setAttribute('r', r);
    arc.setAttribute('stroke-width', stroke);
    arc.setAttribute('stroke-dasharray', `${(circ * pct) / 100} ${circ}`);
    arc.setAttribute('transform', `rotate(-90 ${size / 2} ${size / 2})`);
    arc.style.stroke = pct === 100 ? 'var(--ok)' : color;
    svg.appendChild(arc);
  }

  const text = document.createElementNS(NS, 'text');
  text.setAttribute('class', 'donut__value');
  text.setAttribute('x', size / 2);
  text.setAttribute('y', size / 2);
  text.setAttribute('text-anchor', 'middle');
  text.setAttribute('dominant-baseline', 'central');
  text.style.fill = pct === 100 ? 'var(--ok)' : color;
  text.textContent = `${rate}%`;
  svg.appendChild(text);

  return svg;
}

/* ------------------------------------------------------------
 *  この2週間（1か月で区切る店舗は、この1か月）の達成状況と提出
 * ---------------------------------------------------------- */
function renderPeriodCard(storeId, week) {
  const u = weekUnitOf(storeId, week);
  const st = u.status;
  const submitted = !!st.submittedAt;

  el.periodTitle.textContent = `この${u.name} ${u.range}`;
  el.periodRate.textContent = `${st.rate}%`;
  el.periodRate.classList.toggle('is-full', st.rate === 100);
  el.periodBar.style.width = `${st.rate}%`;
  el.periodBar.classList.toggle('is-done', st.rate === 100);

  const remain = st.total - st.done;
  el.periodCount.textContent = `${st.done} / ${st.total} マス` +
    (st.total === 0 ? '' : remain === 0 ? '　全て済んでいます' : `　残り ${remain} マス`);

  // ★まだサーバーへ送れていない提出は、緑の「提出済み」にしません（2026-12-01。提出の札と同じ）
  const unsent = submitted && weekSubmitUnsent(storeId, u.key);
  el.periodCard.classList.toggle('is-submitted', submitted && !unsent);

  // 提出はクローズのページで行うので、ここではいつ提出できるかだけ案内します
  const last = u.last;
  if (unsent) {
    const d = new Date(st.submittedAt);
    el.periodWhen.textContent =
      `まだ送れていません（${d.getMonth() + 1}/${d.getDate()} ${pad2(d.getHours())}:${pad2(d.getMinutes())} に提出を押しました`
      + `${st.submittedBy ? '　' + st.submittedBy : ''}）。電波の届くところでアプリを開いておくと、自動で送られます`;
    el.periodWhen.classList.remove('is-done');
  } else if (submitted) {
    const d = new Date(st.submittedAt);
    el.periodWhen.textContent =
      `提出済み　${d.getMonth() + 1}/${d.getDate()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}` +
      `${st.submittedBy ? '　' + st.submittedBy : ''}`;
    el.periodWhen.classList.add('is-done');
  } else {
    const [, lm, ld] = last.split('-').map(Number);
    el.periodWhen.textContent = TODAY_STR > last
      ? `未提出です（提出日は ${lm}/${ld} でした）。クローズの ${lm}/${ld} から提出できます`
      : `提出は最終日の ${lm}/${ld}（土）に、クローズの提出ボタンの下に出ます`;
    el.periodWhen.classList.remove('is-done');
  }
}

/* ------------------------------------------------------------
 *  週間掃除の提出（クローズのページの、提出ボタンの下）
 *
 *  2週間に1回でよいので、その2週間の最終日（2週目の土曜）を
 *  開いているときだけ出します。出し忘れたときのために、
 *  最終日を過ぎても未提出のあいだは出したままにしています。
 * ---------------------------------------------------------- */
function renderWeekSubmit(dateStr) {
  const storeId = state.storeId;
  // 期か月か（1か月で区切る店舗は、月の最後の週の土曜に出します）
  const u = weekUnitOf(storeId, weekStartOf(state.y, state.m, state.d));
  const last = u.last;
  const st = u.status;
  const submitted = !!st.submittedAt;

  // 出す日：その2週間の最終日。ただし提出済みならその日だけ、
  // 未提出なら最終日を過ぎたあとも出しておく
  const isLast = dateStr === last;
  // ★2026-11-25 に見つけたこと：区切りを「見ている日」から決めているので、dateStr が last を
  //   越えることはなく、この overdue は働いていません（最終日にだけ出ます）。直すかは未定。報告ずみ
  const overdue = !submitted && dateStr > last && dateStr <= addDaysStr(last, 13);
  const show = st.total > 0 && (isLast || overdue);

  el.weekSubmitCard.classList.toggle('is-hidden', !show);
  if (!show) return;

  const [, lm, ld] = last.split('-').map(Number);
  el.weekSubmitRange.textContent = u.range + (overdue ? `　※${lm}/${ld}が提出日でした` : '');
  el.periodSubmitBtn.textContent = `この${u.name}分を提出する`;
  el.weekSubmitRate.textContent = `達成率 ${st.rate}%（${st.done} / ${st.total} マス）`;
  el.weekSubmitRate.classList.toggle('is-full', st.rate === 100);

  const sending = state.sending === `${state.storeId}/${u.key}`;
  /* ★提出を押したが、まだサーバーへ送れていないあいだは、緑の「提出済み」にしません
       （2026-12-01。クローズの提出の札と同じ形。ko-dai さんと決めた順番でクローズのあとに直しました）。
       見るのは端末の送信箱です（weekSubmitUnsent）。閉じて開き直しても残るので、琥珀色のまま残ります */
  const unsent = submitted && !sending && weekSubmitUnsent(storeId, u.key);
  el.weekSubmitCard.classList.toggle('is-submitted', submitted && !sending && !unsent);
  el.weekSubmitCard.classList.toggle('is-unsent', unsent);
  el.weekSubmitCard.classList.toggle('is-sending', sending);
  el.periodSubmit.classList.toggle('is-hidden', submitted || sending);
  el.periodDone.classList.toggle('is-hidden', !submitted || sending);
  weekDoneLabel(unsent);
  weekUnsentNote(null);

  if (sending) {
    el.weekSubmitRate.innerHTML =
      '<span class="submit-card__sending"><span class="submit-card__spin"></span>送信中…</span>';
    return;
  }

  if (submitted) {
    const d = new Date(st.submittedAt);
    // ★「いつ」は端末で押した時刻です。サーバーに届いた時刻ではありません
    const いつ = `${d.getMonth() + 1}/${d.getDate()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
    const だれ = st.submittedBy ? '　' + st.submittedBy : '';
    el.periodDoneMeta.textContent = unsent
      ? `${いつ} に提出を押しました${だれ}　達成率 ${st.rate}%`
      : `${いつ}${だれ}　達成率 ${st.rate}%`;
    /* 送れていないわけと、どうすれば送られるか。★琥珀色のときだけ出します。
       提出は断られても送信箱から捨てないので、送信箱から消えた＝送れた、です。
       わけ（state.sendError）は送れても画面の記憶に残るので、緑の下に出すと
       「提出済み」と「まだ送れていません」が並びます（クローズで本部が見つけたこと） */
    if (unsent) {
      weekUnsentNote(state.sendError && state.sendErrorKey === `${storeId}/${u.key}` ? state.sendError : '');
    }
  } else {
    fillStaffOptions(el.periodStaff, st.staff);
    refreshPeriodSubmitBtn();
  }
}

/**
 * 週間掃除の提出が、まだ端末の送信箱に残っているか（＝サーバーへ送れていない）
 *
 * クローズの 提出がまだ送信箱にある を、週間掃除の行の名前（W<期の1週目>・M<YYYY-MM>）で呼びます。
 * 週間掃除の提出も、送信箱には `店舗id/W…`・`店舗id/M…` の形で積まれるので、同じ探し方で当たります。
 * ★クローズは「名前を変えるときは先に知らせる」と約束してくれています。test_weekly.js が名前を見張ります
 */
function weekSubmitUnsent(storeId, key) {
  return typeof 提出がまだ送信箱にある === 'function' && 提出がまだ送信箱にある(storeId, key);
}

/**
 * 提出の札の「提出済み」の文字（index.html の #periodDone の中）を、
 * 送れていないあいだは琥珀色の「まだ送れていません」に替えます（.submit-card.is-unsent .submit-card__mark）
 */
function weekDoneLabel(unsent) {
  const 札 = el.periodDone.querySelector('[data-week-done]') || el.periodDone.querySelector('.submit-card__ready');
  if (!札) return;
  札.dataset.weekDone = '1';
  札.className = unsent ? 'submit-card__mark' : 'submit-card__ready';
  札.textContent = unsent ? 'まだ送れていません' : '提出済み';
}

/**
 * 「この端末には残っています…」の行。why が null なら取り除きます。
 * ★出し入れの CSS（隠すクラス）がないので、要るときだけ作って、要らないときは取り除きます。
 *   わけは人の目に触れる文なので、innerHTML ではなく文字として入れます
 */
function weekUnsentNote(why) {
  const 前の = document.getElementById('weekSubmitUnsent');
  if (前の) 前の.remove();
  if (why === null) return;
  const note = document.createElement('span');
  note.id = 'weekSubmitUnsent';
  note.className = 'submit-card__unsent';
  if (why) {
    note.appendChild(document.createTextNode(why));
    note.appendChild(document.createElement('br'));
  }
  note.appendChild(document.createTextNode('この端末には残っています。電波の届くところでアプリを開いておくと、自動で送られます。'));
  el.periodDone.insertAdjacentElement('afterend', note);
}

/**
 * 同期が止まっていたら、その場で知らせる
 *
 * ★クローズは、同じ日を何人かで見ます。同期が止まっている端末は
 *   「誰かが提出したのに、こちらは未提出のまま」になります。
 *   ヘッダーの小さなしるしだけでは気づけないので、ここにも出します。
 */
function renderSyncWarn() {
  if (!el.syncWarn) return;
  if (!Sync.enabled() || !Sync.pin()) {
    el.syncWarn.classList.add('is-hidden');
    return;
  }

  // ★まず「まだ送れていない分」を見ます。
  //   チェックや提出はいったんこの端末に入り、あとからまとめて送られます。
  //   ここが残ったままアプリを閉じると、みんなの画面には出ません。
  //   実際に、64項目全部チェックしてあるのに提出だけ届いていない日がありました
  const waiting = Sync.outbox().length;
  const stale = Sync.lastSyncAt && (Date.now() - Sync.lastSyncAt.getTime() > 5 * 60 * 1000);
  const never = !Sync.lastSyncAt;

  // ★これが最優先です。シートに保存できなかった記録があると、
  //   送れたように見えて中身が入っていません。他の知らせより先に出します
  if (Sync.serverWarn) {
    el.syncWarn.classList.remove('is-hidden');
    el.syncWarn.className = 'sync-warn';
    el.syncWarn.textContent = Sync.serverWarn;
    return;
  }

  if (waiting) {
    el.syncWarn.classList.remove('is-hidden');
    el.syncWarn.className = 'sync-warn is-waiting';
    el.syncWarn.textContent = `まだ送れていない入力が ${waiting}件 あります。`
      + '電波の届くところでアプリを開いたままにしてください。'
      + '送れるまで、他の人の画面には出ません。';
    return;
  }

  // ★静かに送り直している最中は出しません（Sync.shownError）。ヘッダーの丸と同じ条件です
  const bad = !!Sync.shownError() || stale || never;
  el.syncWarn.className = 'sync-warn' + (bad ? '' : ' is-hidden');
  if (!bad) return;
  el.syncWarn.textContent = (Sync.shownError() || 'しばらく同期できていません')
    + '　他の人が提出しても、この画面には出ていないかもしれません。'
    + 'ヘッダーの印を押すと、今すぐ同期します。';
}

/** 提出する人を選ぶまで、週間掃除の提出ボタンは押せません */
function refreshPeriodSubmitBtn() {
  const picked = !!el.periodStaff.value;
  el.periodSubmitBtn.disabled = !picked;
  el.periodStaff.classList.toggle('is-empty', !picked);
  el.weekSubmitHint.textContent = picked ? '' : '提出する人を選ぶと提出できます';
}

/** 担当者のプルダウンを作る（空欄つき） */
function fillStaffOptions(select, current) {
  const names = Staff.list();
  select.innerHTML = '';
  const blank = document.createElement('option');
  blank.value = '';
  blank.textContent = '選択…';
  select.appendChild(blank);
  names.forEach((n) => {
    const o = document.createElement('option');
    o.value = n;
    o.textContent = n;
    select.appendChild(o);
  });
  select.value = names.includes(current) ? current : '';
}

function submitPeriod() {
  const storeId = state.storeId;
  const u = weekUnitOf(storeId, currentWeek());
  const st = u.status;
  if (st.total === 0) return;

  const name = el.periodStaff.value;
  if (!name) return; // 念のため（ボタンは無効化済み）

  const remain = st.total - st.done;
  askConfirm({
    item: `週間掃除　${u.range}`,
    message: (remain === 0
      ? `${st.total}マス全てが済んでいます（達成率 100%）。`
      : `達成率 ${st.rate}%（${st.done} / ${st.total} マス）で提出します。`
        + `未実施が ${remain} マスありますが、このまま提出しますか？`)
      + `\n提出する人は ${name} さんです。`,
    okLabel: '提出する',
  }).then(async (ok) => {
    if (!ok) return;
    Store.setStaff(storeId, u.key, name);
    Store.submit(storeId, u.key);
    await sendSubmit(`${storeId}/${u.key}`);
  });
}

function unsubmitPeriod() {
  const storeId = state.storeId;
  const u = weekUnitOf(storeId, currentWeek());
  askConfirm({
    item: `週間掃除　${u.range}`,
    message: '提出を取り消します。6店舗の達成状況では「未提出」に戻ります。',
    okLabel: '取り消す',
    danger: true,
  }).then((ok) => {
    if (!ok) return;
    Store.unsubmit(storeId, u.key);
    render();
  });
}

/* ============================================================
 *  描画：6店舗の達成状況（週間掃除）
 * ============================================================ */
function renderWeekAll() {
  renderWeekAllYear();
  renderWeekAllPeriod();
  renderMissList('week');
}

/**
 * その年の「期」を全部ならべる
 *
 * 週間掃除は2週間で1つの区切りなので、日のカレンダーではなく期をならべます。
 * 中の見かたは提出記録のカレンダーと同じで、
 *   出した店舗 … その店舗のアイコン
 *   項目がない … アイコンをうすく
 *   まだの店舗 … アイコンは出さず「未◯」と数で
 * です。
 */
function renderWeekAllYear() {
  const year = state.y;
  el.weekAllYear.textContent = `${year}年`;
  // ★ミスも店舗ごとの目盛りで数えます（2週間の店舗は今までどおり期。1か月で区切る店舗は月）
  const missCounts = weekAllMissCounts(missAll('week'));
  const misses = missCounts.period;
  const now = currentPeriod();
  const today = ymd(TODAY.y, TODAY.m, TODAY.d);

  /* その年に始まる期を集めます */
  let p = periodOfDate(year, 1, 1);
  if (p.slice(0, 4) < String(year)) p = addDaysStr(p, 14);
  const list = [];
  while (p.slice(0, 4) === String(year)) { list.push(p); p = addDaysStr(p, 14); }

  el.weekAllGrid.innerHTML = '';
  let doneAll = 0, targetAll = 0;
  list.forEach((start) => {
    const future = start > today;
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.className = 'period-cell'
      + (start === now ? ' is-picked' : '')
      + (future ? ' is-future' : '');

    const label = document.createElement('span');
    label.className = 'period-cell__label';
    label.textContent = periodRangeLabel(start).replace(/（.）/g, '');
    cell.appendChild(label);

    const marks = document.createElement('span');
    marks.className = 'cal__marks';
    let done = 0, target = 0, yet = 0;
    STORES.forEach((s) => {
      // ★1か月で区切る店舗の、切り替わったあとの期は出しません（下の月のマスに出ます）。
      //   2週間の店舗の決め方は今までと同じです（config.js の weekAllPeriodMark）
      const mark = weekAllPeriodMark(s.id, start);
      if (mark === 'skip') return;
      const none = mark === 'none';                // この期は対象の項目がない
      if (!none) {
        target += 1;
        if (mark === 'done') done += 1; else yet += 1;
      }
      if (mark === 'yet') return;

      const chip = document.createElement('span');
      chip.className = 'logo-chip cal-logo' + (none ? ' is-closed' : '');
      chip.title = `${s.name}${none ? '（項目なし）' : '（提出済み）'}`;
      fillLogo(chip, s);
      marks.appendChild(chip);
    });
    if (yet) {
      const left = document.createElement('span');
      left.className = 'cal-yet' + (future ? '' : ' is-late');
      left.textContent = `未${yet}`;
      left.title = `未提出 ${yet}店舗`;
      marks.appendChild(left);
    }
    cell.appendChild(marks);

    if (misses[start]) {
      const badge = document.createElement('span');
      badge.className = 'cal-miss';
      badge.textContent = misses[start] > 1 ? misses[start] : '!';
      badge.title = `ミスの記録 ${misses[start]}件`;
      cell.appendChild(badge);
    }
    if (!future && target && done === target) cell.classList.add('is-all');
    if (!future) { doneAll += done; targetAll += target; }

    cell.addEventListener('click', () => {
      goToWeek(start);
      writeHash();
      render();
    });
    el.weekAllGrid.appendChild(cell);
  });

  // 1か月で区切る店舗の月のマス（ない年は出しません）
  const monthSum = renderWeekAllMonths(year, missCounts.month, today);
  doneAll += monthSum.done; targetAll += monthSum.target;

  el.weekAllYearSummary.textContent = targetAll ? `今までの提出 ${doneAll} / ${targetAll}` : '';
  el.weekAllYearSummary.classList.toggle('is-all-done', targetAll > 0 && doneAll === targetAll);
}

/**
 * 1か月で区切る店舗の「月のマス」（2026-11-25、ko-dai さん「B」＝店舗ごとに目盛りを変える）
 *
 * 期の格子のすぐ下に、1か月で区切る店舗だけの格子を出します。切り替わった月がない年は出しません。
 * 中の見かたは期のマスと同じです（出した店舗はアイコン・項目なしはうすく・まだは「未◯」）。
 * ★index.html に枠を足さず、ここで作ります（共通のファイルに触らないため）
 *
 * 戻り値 … { done, target }（年のまとめ「今までの提出」に足します）
 */
function renderWeekAllMonths(year, misses, today) {
  const stores = STORES.filter((s) => weeklyUsesMonth(s.id));
  const months = [];
  for (let m = 1; m <= 12; m++) {
    const ym = `${year}-${String(m).padStart(2, '0')}`;
    if (stores.some((s) => weekAllMonthMark(s.id, ym) !== 'skip')) months.push(ym);
  }

  let box = document.getElementById('weekAllMonthBox');
  if (!months.length) {
    if (box) box.classList.add('is-hidden');
    return { done: 0, target: 0 };
  }
  if (!box) {
    box = document.createElement('div');
    box.id = 'weekAllMonthBox';
    box.innerHTML = '<p class="report-summary" id="weekAllMonthHead"></p>'
      + '<div class="period-grid" id="weekAllMonthGrid"></div>';
    el.weekAllGrid.insertAdjacentElement('afterend', box);
  }
  box.classList.remove('is-hidden');
  document.getElementById('weekAllMonthHead').textContent =
    `1か月で区切る店舗（${stores.map((s) => s.name).join('・')}）`;

  const grid = document.getElementById('weekAllMonthGrid');
  grid.innerHTML = '';
  const pickedYm = weekMonthOf(currentWeek());
  let doneAll = 0, targetAll = 0;
  months.forEach((ym) => {
    // その月の最初の週（切り替わる月は、切り替わった週から）
    const first = stores.map((s) => storeMonthWeeks(s.id, ym)[0]).filter(Boolean).sort()[0];
    const future = first > today;
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.className = 'period-cell'
      + (ym === pickedYm && currentWeek() >= first ? ' is-picked' : '')   // 選んでいる日が、この月（切り替わったあと）に入っている
      + (future ? ' is-future' : '');

    const label = document.createElement('span');
    label.className = 'period-cell__label';
    label.textContent = `${Number(ym.slice(5))}月`;
    cell.appendChild(label);

    const marks = document.createElement('span');
    marks.className = 'cal__marks';
    let done = 0, target = 0, yet = 0;
    stores.forEach((s) => {
      const mark = weekAllMonthMark(s.id, ym);
      if (mark === 'skip') return;
      const none = mark === 'none';
      if (!none) {
        target += 1;
        if (mark === 'done') done += 1; else yet += 1;
      }
      if (mark === 'yet') return;

      const chip = document.createElement('span');
      chip.className = 'logo-chip cal-logo' + (none ? ' is-closed' : '');
      chip.title = `${s.name}${none ? '（項目なし）' : '（提出済み）'}`;
      fillLogo(chip, s);
      marks.appendChild(chip);
    });
    if (yet) {
      const left = document.createElement('span');
      left.className = 'cal-yet' + (future ? '' : ' is-late');
      left.textContent = `未${yet}`;
      left.title = `未提出 ${yet}店舗`;
      marks.appendChild(left);
    }
    cell.appendChild(marks);

    if (misses[ym]) {
      const badge = document.createElement('span');
      badge.className = 'cal-miss';
      badge.textContent = misses[ym] > 1 ? misses[ym] : '!';
      badge.title = `ミスの記録 ${misses[ym]}件`;
      cell.appendChild(badge);
    }
    if (!future && target && done === target) cell.classList.add('is-all');
    if (!future) { doneAll += done; targetAll += target; }

    cell.addEventListener('click', () => {
      goToWeek(first);
      writeHash();
      render();
    });
    grid.appendChild(cell);
  });
  return { done: doneAll, target: targetAll };
}

/** 選んだ期の中身（店舗ごとの達成率） */
function renderWeekAllPeriod() {
  const period = currentPeriod();
  el.weekAllRange.textContent = periodRangeLabel(period);

  // ★店舗ごとの目盛り（2026-11-25、ko-dai さん「B」）：2週間の店舗はこの期、
  //   1か月で区切る店舗は（切り替わったあとなら）この日が入っている月を出します
  const rows = STORES.map((store) => {
    const u = weekUnitOf(store.id, currentWeek());
    return { store, u, st: u.status };
  });
  const 月の店 = rows.filter((r) => r.u.month);
  // 下のミスの一覧の「この期」（index.html の文字）は、1か月で区切る店舗が入るときは「この期・月」に（本部の⑧）
  const 近く = document.querySelector('#wmissRange [data-range="near"]');
  if (近く) 近く.textContent = 月の店.length ? 'この期・月' : 'この期';
  const active = rows.filter((r) => r.st.total > 0);
  const submitted = active.filter((r) => r.st.submittedAt).length;
  const avg = active.length
    ? Math.round(active.reduce((n, r) => n + r.st.rate, 0) / active.length)
    : 0;

  el.weekAllSummary.textContent = (active.length
    ? `平均の達成率 ${avg}%　提出済み ${submitted} / ${active.length} 店舗`
    : 'この2週間に対象の項目がある店舗はありません。')
    + (月の店.length ? `　※${月の店.map((r) => r.store.name).join('・')}は${Number(月の店[0].u.ym.slice(5))}月の分` : '');
  el.weekAllSummary.classList.toggle('is-all-done', active.length > 0 && submitted === active.length);

  el.weekAllList.innerHTML = '';
  rows.forEach(({ store, st, u }) => {
    const li = document.createElement('li');
    li.className = 'rate-item';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'rate-card';
    btn.style.setProperty('--card-color', store.color);

    // 店舗選択の画面と同じ並び（ロゴ → 店名 → 中身）にそろえます
    const chip = document.createElement('span');
    chip.className = 'logo-chip logo-chip--rate';
    fillLogo(chip, store);
    btn.appendChild(chip);

    const name = document.createElement('span');
    name.className = 'rate-card__name';
    name.textContent = store.name;
    btn.appendChild(name);

    // 6店舗を並べて比べる画面なので、輪の色はそろえます。
    // 店舗の見分けはロゴ・店名・カードの上の色が持たせます
    btn.appendChild(donut(st.total ? st.rate : 0, {
      size: 104, stroke: 10, color: 'var(--accent)', label: `${store.name}の`,
    }));

    const count = document.createElement('span');
    count.className = 'rate-card__count';
    count.textContent = (u.month ? `${Number(u.ym.slice(5))}月　` : '')
      + (st.total ? `${st.done} / ${st.total} マス` : '項目なし');
    btn.appendChild(count);

    const badge = document.createElement('span');
    badge.className = 'rate-card__badge ' +
      (!st.total ? 'rate-card__badge--none'
        : st.submittedAt ? 'rate-card__badge--done' : 'rate-card__badge--todo');
    badge.textContent = !st.total ? '—' : st.submittedAt ? '提出済み' : '未提出';
    if (st.submittedAt && st.submittedBy) badge.title = `提出者 ${st.submittedBy}`;
    btn.appendChild(badge);

    btn.addEventListener('click', () => {
      state.storeId = store.id;
      state.view = 'week';
      // 1か月で区切る店舗は、その月の表を開きます
      goToWeek(u.month ? storeMonthWeeks(store.id, u.ym)[0] : period);
      writeHash();
      render();
      window.scrollTo(0, 0);
    });
    li.appendChild(btn);
    el.weekAllList.appendChild(li);
  });
}

/* ---------- やった人を選ぶ ---------- */
let doerTarget = null; // { item, week }

function openDoerModal(item, week, slot) {
  // 月の表のマスは、記録を書く行（W か M）を slot.key に持っています
  const key = slot ? slot.key : weekRecKey(week);
  doerTarget = { kind: 'week', item, week, key };
  el.doerItem.textContent = item.label;
  if (slot) {
    el.doerWeek.textContent = slot.weeks.length > 1
      ? `${weeksRangeLabel(slot.weeks)} のうち1回`
      : weekRangeLabel(week);
  } else {
    el.doerWeek.textContent = weeklyEvery(item) !== 'week'
      ? `${periodRangeLabel(periodStartOf(week))} のうち1回`
      : weekRangeLabel(week);
  }

  const cur = Store.getDay(state.storeId, key).items?.[item.id];
  const done = !!cur?.done;
  el.doerClear.classList.toggle('is-hidden', !done);

  fillDoerNames(done, cur);
  el.doerModal.classList.remove('is-hidden');
}

/**
 * 随時掃除の「やった人」を選ぶ画面
 * 週の指定がないので、押した日がそのまま「最後にやった日」になります
 */
function openAnytimeDoer(item) {
  doerTarget = { kind: 'anytime', item, week: null };
  el.doerItem.textContent = item.label;

  const cur = Store.getDay(state.storeId, ANYTIME_KEY).items?.[item.id];
  const done = !!cur?.at;
  el.doerWeek.textContent = done
    ? `最後にやったのは ${shortDate(cur.at)}（${cur.by || '担当者なし'}）`
    : 'まだ記録がありません';
  el.doerClear.classList.toggle('is-hidden', !done);

  fillDoerNames(done, cur);
  el.doerModal.classList.remove('is-hidden');
}

/** 担当者のボタンを並べる（週間掃除・随時掃除で共通） */
function fillDoerNames(done, cur) {
  const names = Staff.list();
  el.doerGrid.innerHTML = '';
  if (!names.length) {
    el.doerGrid.innerHTML = '<p class="modal__note">担当者が登録されていません。管理アプリから登録してください。</p>';
  }
  names.forEach((name) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'doer-btn' + (done && cur.by === name ? ' is-current' : '');
    b.textContent = name;
    b.addEventListener('click', () => pickDoer(name));
    el.doerGrid.appendChild(b);
  });
}

function closeDoerModal() {
  doerTarget = null;
  el.doerModal.classList.add('is-hidden');
}

/** 記録の入れ先。随時掃除は日付ではなく1つのまとまりに入れます */
function doerKey(target) {
  if (target.kind === 'anytime') return ANYTIME_KEY;
  return target.key || weekRecKey(target.week);
}

function doerRedraw() {
  // 随時掃除も週間掃除ページの中にあるので、まとめて描き直します
  renderWeekView();
  renderSyncStatus();
}

function pickDoer(name) {
  if (!doerTarget) return;
  const target = doerTarget;
  Store.setItem(state.storeId, doerKey(target), target.item.id, { done: true, by: name });
  closeDoerModal();
  doerRedraw();
}

function clearDoer() {
  if (!doerTarget) return;
  const target = doerTarget;
  Store.setItem(state.storeId, doerKey(target), target.item.id, { done: false, by: '' });
  closeDoerModal();
  doerRedraw();
}

/* ============================================================
 *  描画：随時掃除ビュー（決まった間隔がない掃除）
 *
 *  期限がないので、できた・できないの判定はしません。
 *  「最後にやった日」と「そこから何日たったか」だけを見せます。
 * ============================================================ */
/** 日付（ISO）から今日までの日数。今日なら 0 */
function daysAgo(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  if (isNaN(d)) return null;
  const a = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const b = new Date(TODAY.y, TODAY.m - 1, TODAY.d);
  return Math.round((b - a) / 86400000);
}

/** 「今日」「昨日」「12日前」のような言い方にする */
function agoLabel(n) {
  if (n === null) return '';
  if (n <= 0) return '今日';
  if (n === 1) return '昨日';
  return `${n}日前`;
}

function renderAnytimeBlock() {
  const storeId = state.storeId;
  const items = getAnytime(storeId).filter(anytimeShows);
  // 項目がない店舗では、この かたまり ごと出しません
  el.anytimeBlock.classList.toggle('is-hidden', items.length === 0);
  if (!items.length) return;

  const rec = Store.getDay(storeId, ANYTIME_KEY);
  const groups = groupWeekly(items); // 見出しは週間掃除と同じ分け方

  el.anytimeList.innerHTML = '';
  groups.forEach((g) => {
    if (groups.length > 1) {
      const head = document.createElement('li');
      head.className = 'anytime-group';
      head.innerHTML = `<span class="week-group__label">${g.name}</span>`;
      el.anytimeList.appendChild(head);
    }

    g.items.forEach((item) => {
      const cur = rec.items?.[item.id];
      const n = daysAgo(cur?.at);

      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'anytime-row' + (n === null ? ' is-never' : '');

      const main = document.createElement('span');
      main.className = 'anytime-row__main';
      const name = document.createElement('span');
      name.className = 'anytime-row__name';
      name.textContent = item.label;
      main.appendChild(name);
      if (item.note) {
        const note = document.createElement('span');
        note.className = 'anytime-row__note';
        note.textContent = item.note;
        main.appendChild(note);
      }

      const last = document.createElement('span');
      last.className = 'anytime-row__last';
      if (n === null) {
        last.innerHTML = '<span class="anytime-row__ago">まだ記録なし</span>';
      } else {
        last.innerHTML =
          `<span class="anytime-row__ago">${agoLabel(n)}</span>` +
          `<span class="anytime-row__date">${shortDate(cur.at)}${cur.by ? '　' + cur.by : ''}</span>`;
      }

      b.append(main, last);
      b.addEventListener('click', () => openAnytimeDoer(item));
      li.appendChild(b);
      el.anytimeList.appendChild(li);
    });
  });
}

/* ============================================================
 *  描画：月間表ビュー（確認漏れの一覧チェック用）
 * ============================================================ */
function renderMonthView() {
  const storeId = state.storeId;
  const ym = `${state.y}-${pad2(state.m)}`;
  const month = Store.getMonth(storeId, ym);
  const last = daysInMonth(state.y, state.m);
  const sections = getChecklist(storeId);
  const startDate = Store.firstDate(storeId); // 運用開始前は「対象外」扱い（×にしない）

  /** 前日まで＝確認漏れの判定対象。本日はまだ営業中なので漏れに数えない */
  const isPast = (dateStr) =>
    dateStr < TODAY_STR && !!startDate && dateStr >= startDate;
  const isToday = (dateStr) => dateStr === TODAY_STR;

  /* ---- 表 ---- */
  const t = el.monthTable;
  t.innerHTML = '';

  const thead = document.createElement('thead');
  const htr = document.createElement('tr');
  htr.innerHTML = '<th class="col-item">確認項目</th>';
  for (let d = 1; d <= last; d++) {
    const dow = new Date(state.y, state.m - 1, d).getDay();
    const th = document.createElement('th');
    th.textContent = d;
    if (dow === 0) th.className = 'is-sun';
    if (dow === 6) th.className = 'is-sat';
    if (closedOn(storeId, d)) th.classList.add('is-closed');
    if (ymd(state.y, state.m, d) === TODAY_STR) th.classList.add('is-today');
    htr.appendChild(th);
  }
  thead.appendChild(htr);
  t.appendChild(thead);

  const tbody = document.createElement('tbody');
  let missCount = 0;

  sections.forEach((sec) => {
    const secTr = document.createElement('tr');
    secTr.className = 'row-section';
    secTr.innerHTML = `<td class="col-item">${sec.title}</td><td colspan="${last}"></td>`;
    tbody.appendChild(secTr);

    sec.items.forEach((it) => {
      const tr = document.createElement('tr');
      const th = document.createElement('td');
      th.className = 'col-item';
      th.textContent = it.label;
      tr.appendChild(th);

      for (let d = 1; d <= last; d++) {
        const dateStr = ymd(state.y, state.m, d);
        const rec = month[pad2(d)];
        const done = !!rec?.items?.[it.id]?.done;
        const td = document.createElement('td');
        td.className = 'day-cell';
        if (closedOn(storeId, d)) {
          td.innerHTML = '<i class="cell-mark cell-mark--closed">休</i>';
          td.classList.add('is-closed');
        } else if (!appliesTo(it, getStore(storeId), state.y, state.m, d)) {
          // その日は対象外の項目（例：肉の日POP、翌日が休みのランチメニュー）
          td.innerHTML = '<i class="cell-mark cell-mark--off"></i>';
          td.classList.add('is-off');
        } else if (done) {
          td.innerHTML = '<i class="cell-mark cell-mark--ok">✓</i>';
        } else if (isPast(dateStr)) {
          td.innerHTML = '<i class="cell-mark cell-mark--ng">×</i>';
          missCount++;
        } else if (isToday(dateStr)) {
          td.innerHTML = '<i class="cell-mark cell-mark--wait">未</i>';
        } else {
          td.innerHTML = '<i class="cell-mark cell-mark--none">–</i>';
        }
        td.addEventListener('click', () => {
          state.d = d;
          state.view = 'day';
          writeHash();
          render();
        });
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    });
  });

  /* 合計行 */
  const totalTr = document.createElement('tr');
  totalTr.className = 'row-total';
  const ttd = document.createElement('td');
  ttd.className = 'col-item';
  ttd.textContent = '完了数 / 全項目';
  totalTr.appendChild(ttd);

  let pastDays = 0, fullDays = 0, closedDays = 0, todayDone = null, todayTotal = 0, totalChecks = 0;
  for (let d = 1; d <= last; d++) {
    const dateStr = ymd(state.y, state.m, d);
    const rec = month[pad2(d)];
    const closed = closedOn(storeId, d);
    const dayItems = itemsForDay(storeId, d); // 定休日は0件、日によっても対象項目数が変わる
    const done = countDone(rec, dayItems);
    const td = document.createElement('td');

    if (closed) {
      // 定休日は対象日数にも確認漏れにも数えない
      if (isPast(dateStr) || isToday(dateStr)) closedDays++;
      if (isToday(dateStr)) todayDone = 'closed';
      td.innerHTML = '<i class="cell-mark cell-mark--closed">休</i>';
      td.classList.add('is-closed');
      td.title = `${state.m}/${d}　定休日`;
    } else {
      if (isPast(dateStr)) { pastDays++; totalChecks += dayItems.length; }
      if (isToday(dateStr)) { todayDone = done; todayTotal = dayItems.length; }
      if (dayItems.length > 0 && done === dayItems.length && (isPast(dateStr) || isToday(dateStr))) fullDays++;
      td.textContent = done;
      td.title = `${state.m}/${d}　${done} / ${dayItems.length}`;
      if (isPast(dateStr) && done < dayItems.length) td.classList.add('cell-mark--ng');
    }
    totalTr.appendChild(td);
  }
  tbody.appendChild(totalTr);
  t.appendChild(tbody);

  /* ---- サマリー ---- */
  const rate = totalChecks ? Math.round(((totalChecks - missCount) / totalChecks) * 100) : 0;
  const unit = (s) => `<span style="font-size:13px"> ${s}</span>`;
  const stat = (label, value, ng) =>
    `<div class="stat"><div class="stat__label">${label}</div><div class="stat__value${ng ? ' is-ng' : ''}">${value}</div></div>`;

  el.monthSummary.innerHTML =
    stat('対象日数（前日まで）', pastDays + unit('日')) +
    (closedDays ? stat('定休日', closedDays + unit('日')) : '') +
    stat('全項目クリアの日', fullDays + unit('日')) +
    stat('確認漏れ（前日まで）', missCount + unit('件'), missCount > 0) +
    stat('実施率', rate + unit('%')) +
    (todayDone === null
      ? ''
      : stat('本日の進捗',
          todayDone === 'closed'
            ? '<span style="font-size:17px">定休日</span>'
            : `${todayDone}<span style="font-size:13px"> / ${todayTotal}</span>`));
}

/* ============================================================
 *  全体描画
 * ============================================================ */
/* ============================================================
 *  シフト（管理者だけの画面）
 *
 *  アルバイトは別に配る提出ページ（…/shift/）から希望を出します。
 *  ここはその希望を集めて、こちらで組む場所です。
 *
 *  組み方
 *    1.「希望を取り込む」で、出してもらった人を枠に並べます
 *    2. 多い日は名前をタップして外す／時刻を直す
 *    3.「表で見る」で印刷、「文字でコピー」でLINEに貼る
 *
 *  ★取り込みは何度押しても、外した人を戻しません。
 *    一度取り込んだ組み合わせを taken に控えているためです。
 * ============================================================ */

/** いま開いている半月（1 = 1〜15日／2 = 16日〜末日）。年と月は state を使います */
let shiftHalf = 1;

/** 名前をタップしたときに、どこを直そうとしているか */
let shiftPickAt = null;   // { dateStr, slotId, index }（index が null なら「足す」）

function shiftRecKey() {
  return shiftKey(state.storeId, state.y, state.m, shiftHalf);
}

function shiftRec() {
  return Store.getDay(SHIFT_STORE, shiftRecKey());
}

/** その日の組んだ結果（なければ空） */
/**
 * その日の組んだ結果
 *
 * ★出すときに必ず入り時間の早い順にそろえます。
 *   入れた順のまま出すと、あとから足した早い人が下に来て、
 *   表を上から読めなくなるためです。
 */
function shiftDayOf(rec, dateStr) {
  const v = (rec.items || {})[shiftDayKey(dateStr)] || {};
  // 時刻の入っていない人は、その枠の普段の時刻として読みます
  // （時刻なしで入れていたころの分が残っていても、表が空白になりません）
  // ★見本（テスト用）の人は、組んだ表にも出しません
  const arr = (id, x) => shiftSort((Array.isArray(x) ? x : [])
    .filter((e) => e && !isShiftTester(e.n))
    .map((e) => (
      e.t === '' || e.t === undefined || e.t === null
        ? { ...e, t: shiftDefaultTime(state.storeId, id) }
        : e
    )));
  // ★ラストの行（popo だけ）。記録では dinner の中に入っているので、出勤時刻で分けて出します
  //   （→ js/config.js の「ラスト」の節。書くときは saveShiftDay が dinner へ戻します）。
  //   ラストのない店舗は、last が空のままです
  const 夜 = shiftSplitLast(state.storeId, arr('dinner', v.dinner));
  return {
    open: arr('open', v.open),
    lunch: arr('lunch', v.lunch),
    dinner: 夜.dinner,
    last: 夜.last,
    memo: v.memo || '',
    // その日のパティの枠（'lunch' か 'dinner'。なければ空）
    patty: SHIFT_PATTY_SLOTS.includes(v.patty) ? v.patty : '',
    // 人が足りないマス（'dinner|k' → あと何人欲しいか）。その人数だけ赤く出します
    short: shiftShortMap(v.short),
  };
}

/**
 * その日のメモ
 *
 * 書いたものがあればそれ。なければ、はじめから入れておく文
 * （29日と2月9日の「肉の日」）を出します。
 * ★「肉の日」が出るのはバグるだけです（js/config.js の SHIFT_MEAT_DAY_STORES）。
 *   いま開いている店舗を渡します。渡し忘れると、バグるにも出なくなります
 */
function shiftMemoOf(rec, dateStr) {
  return shiftDayOf(rec, dateStr).memo || shiftDefaultMemo(dateStr, state.storeId);
}

function saveShiftDay(dateStr, day) {
  // ★ラストの行の人は、記録では dinner に入れます（記録の形は open／lunch／dinner の3つのまま。
  //   → js/config.js の「ラスト」の節）。読むときに shiftDayOf がまた分けます
  const 夜 = (day.last && day.last.length) ? shiftSort(day.dinner.concat(day.last)) : day.dinner;
  Store.setItem(SHIFT_STORE, shiftRecKey(), shiftDayKey(dateStr), {
    open: day.open, lunch: day.lunch, dinner: 夜,
    memo: day.memo, patty: day.patty || '',
    short: shiftShortMap(day.short),
  });
}

/** パティの選び先を開いている日（開いていなければ空） */
let pattyOpen = '';

/**
 * 出してもらった希望を全部。名簿の順に並べます
 *
 * ★見本（テスト用）の人は、ここで外します。ここを通ってから
 *   「取り込む」「提出を見る」「入る人を選ぶ」に行くので、1か所で足ります。
 *
 * ★希望は**人ごとの別の行**（`_shiftw/…`）に入っています。
 *   古い分は組んだ行の中に `w:名前` で入っているので、両方から集めます。
 *   同じ人が両方にいたら、**人ごとの行の方**を使います（新しい方です）。
 *
 * ★at を省くと、いま開いている半月のものを読みます。
 *   **他の半月を見るときは必ず渡してください。**希望が別の行になったので、
 *   rec を渡すだけでは「どの半月か」が分からなくなりました
 *   （shiftFirstPeriod が先の半月を見にいきます）。
 */
function shiftWishes(rec, at) {
  const p = at || {
    storeId: state.storeId, y: state.y, m: state.m, half: shiftHalf,
  };
  const order = shiftBuildNames(p.storeId);
  const found = new Map();
  // ★その人の普段の持ち場（名簿で決めたもの）。マスの「＋2」を、キッチンとホールに分けて数えるのに使います
  //   （→ shiftRestByLane）。取り込むときに入る列と同じ決め方です（決めていない人は左の持ち場 → shiftTake）。
  //   ★名簿はここで1回だけ読みます（マスごとに読むと、古い端末で目に見えて重くなります）
  const 持ち場 = {};
  ShiftStaff.people(p.storeId).forEach((x) => { 持ち場[x.n] = x.p || ''; });

  const put = (name, v) => {
    if (!name || isShiftTester(name)) return;
    found.set(name, {
      name,
      lane: shiftLaneOf({ p: 持ち場[name] }),
      days: v.days && typeof v.days === 'object' ? v.days : {},
      // 連絡は日ごとに書いてもらいます。note は日ごとにする前の書き方で、
      // そのころに出してもらった分がまだ残っているので読めるようにしています
      notes: v.notes && typeof v.notes === 'object' ? v.notes : {},
      note: v.note || '',
      sentAt: v.sentAt || null,
    });
  };

  // 古い分（組んだ行の中の w:名前）。先に入れて、新しい方で上書きします
  Object.keys(rec.items || {}).forEach((k) => {
    if (k.indexOf('w:') !== 0) return;
    put(k.slice(2), rec.items[k] || {});
  });

  // いまの形（人ごとの行）
  const head = shiftWishRowHead(p.storeId, p.y, p.m, p.half);
  Store.keysUnder(SHIFT_WISH_STORE).forEach((key) => {
    if (key.indexOf(head) !== 0) return;
    const v = (Store.getDay(SHIFT_WISH_STORE, key).items || {})[SHIFT_WISH_ITEM];
    // 名前は行の中に書いてあります（キーは番号なので、名前を直しても迷いません）
    if (v) put(String(v.n || ''), v);
  });

  const out = [...found.values()];
  return out.sort((a, b) => {
    const ia = order.indexOf(a.name), ib = order.indexOf(b.name);
    return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib);
  });
}

/**
 * その日、組んだ表の「その枠」に入る希望
 *
 * ★F（通し）はランチの枠に入ります。ディナーには出しません
 *   （今のスプレッドシートで、ランチのセルだけ塗りつぶしているのと同じ）。
 *
 * ★wishes は shiftWishes() の結果です。画面を描くときは15日×3枠＝45回
 *   呼ばれるので、そのつど作り直さずに1回作ったものを渡します
 *   （名簿の読み込みが毎回入ると、古い端末で目に見えて重くなります）。
 */
function shiftWishInto(wishes, dateStr, slotId) {
  const out = [];
  wishes.forEach((w) => {
    (w.days[dateStr] || []).forEach((e) => {
      // ★時刻を入れる店舗（popo）は、出勤時刻で行を決めます（22時以降はラスト → shiftWishRow）
      if (!e || shiftWishRow(state.storeId, e) !== slotId) return;
      // e … 退勤時刻（時刻を入れる店舗だけ入っています）
      // lane … その人の普段の持ち場（名簿で決めたもの。決めていない人は左の持ち場）
      out.push({
        name: w.name, t: e.t || '', e: e.e || '', s: e.s,
        full: e.s === SHIFT_FULL_ID,
        lane: shiftLaneOf({ p: w.lane }),
      });
    });
  });
  return out;
}

/**
 * まだ入れていない希望の数を、持ち場ごとに（{ k: 2, h: 4 } の形）
 *
 * ★2026-10-08、ko-dai さん「＋６などで数字が表示されていると思いますが、これをキッチンとホールごとに
 *   ＋表記するようにしてください」。前は、左の持ち場（キッチン）のマスにだけ、両方を合わせた数を出していました。
 * ★分けるのは**名簿で決めた普段の持ち場**です。「希望を取り込む」と同じ決め方なので、
 *   「＋2」と出ているマスには、取り込むとその2人が入ります。決めていない人は、左の持ち場に数えます。
 * ★数えるのは「その日のどこにも入っていない人」です。立ち上げからランチへ回した人まで数えると、
 *   いつまでも減らないためです。**どちらの持ち場に入れたかは見ません**（ホールの人をキッチンに入れても、
 *   ホールの数が1つ減ります）。
 * ★持ち場を全部足すと、前に出していた数と同じです（分けただけで、数える人は変えていません）。
 */
function shiftRestByLane(wishes, day, dateStr, slotId) {
  const inDay = (n) => shiftSlotsOf(state.storeId).some((sl) => day[sl.id].some((e) => e.n === n));
  const out = {};
  SHIFT_LANES.forEach((l) => { out[l.id] = 0; });
  shiftWishInto(wishes, dateStr, slotId).forEach((w) => {
    // ★持ち場はここでも確かめ直します（付いていない・知らない持ち場でも、左の持ち場に数えて、数から落としません）
    if (!inDay(w.name)) out[shiftLaneOf({ p: w.lane })] += 1;
  });
  return out;
}

/** 一度取り込んだ組み合わせ。古い形も新しい形も読めます（→ shiftTakenRead） */
function shiftTakenSet(rec) {
  return shiftTakenRead((rec.items || {})[SHIFT_TAKEN_KEY]);
}

/** 枠の中の並び順。早い時刻から、同じ時刻なら名簿の順 */
function shiftSort(list) {
  const order = shiftBuildNames(state.storeId);
  return list.slice().sort((a, b) => {
    // 時刻が入っていない人（F など）は、その枠の一番下に置きます
    const ta = a.t === '' || a.t === undefined ? 99 : Number(a.t);
    const tb = b.t === '' || b.t === undefined ? 99 : Number(b.t);
    if (ta !== tb) return ta - tb;
    const ia = order.indexOf(a.n), ib = order.indexOf(b.n);
    return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib);
  });
}

/**
 * その日、その人が実際にどこに入っているか
 *
 * 提出の一覧を、組んだシフトと突き合わせるために使います。
 * 入れたり外したりすれば、こちらの見ためもすぐ変わります。
 */
function shiftPlacedOn(rec, dateStr, name) {
  const day = shiftDayOf(rec, dateStr);
  const out = [];
  shiftSlotsOf(state.storeId).forEach((slot) => {
    day[slot.id].forEach((e) => {
      // ★ディナー・ラストの行の人は、印が残っていても F にしません（→ js/config.js の shiftIsFull）
      if (e.n === name) out.push({ slot: slot.id, t: e.t, e: e.e, f: !!e.f && shiftIsFull(state.storeId, e, slot.id) });
    });
  });
  return out;
}

/** その日が定休日か（半月の画面は月をまたがないので、日付から直に見ます） */
function shiftClosedOn(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return Closed.isClosed(state.storeId, y, m, d);
}

/**
 * その半月に、その人が希望を出した日数（出）と、シフトに入れた日数（入）
 *
 * ★提出を見るの「出7 → 入4」と、組む画面の名前の前の「4/7」は、**ここ1か所で数えます**（2026-10-22）。
 *   定休日は数えません。1日に2つの枠に入っていても（仕込みと営業・立ち上げとランチなど）、1日と数えます。
 *   w … shiftWishes の1人分（希望を出していない人は空）／open … 定休日を除いた、その半月の日
 */
function shiftWishTally(rec, w, name, open) {
  let 出 = 0;
  let 入 = 0;
  open.forEach((d) => {
    if (((w && w.days[d]) || []).length) 出 += 1;
    if (shiftPlacedOn(rec, d, name).length) 入 += 1;
  });
  return { 出, 入 };
}

/**
 * 組む画面の札に出す「入れた日数/希望を出した日数」（2026-10-22、ko-dai さん「Aさんが7回出して4回入っていたら4/7Aさんという表記に」）
 *
 * ★札は1回の描き直しで何十枚も作るので、**1回の描き直しの中では、人ごとに1回だけ数えます**。
 *   wishes（shiftWishes の結果）は描き直しのたびに新しく作られるので、それを鍵にして覚えます。
 *   組み替えるたびに描き直されるので、数はいつも最新です
 */
const shiftTallyMemo = new WeakMap();
function shiftTallyFor(rec, wishes, name) {
  let 覚え = shiftTallyMemo.get(wishes);
  if (!覚え) {
    覚え = { open: shiftDays(state.y, state.m, shiftHalf).filter((d) => !shiftClosedOn(d)), 人: {} };
    shiftTallyMemo.set(wishes, 覚え);
  }
  if (!覚え.人[name]) 覚え.人[name] = shiftWishTally(rec, wishes.find((x) => x.name === name), name, 覚え.open);
  return 覚え.人[name];
}

/* -------- 半月を動かす -------- */

function shiftGo(y, m, half) {
  state.y = y;
  state.m = m;
  shiftHalf = half;
  state.d = Math.min(half === 1 ? 1 : 16, daysInMonth(y, m));
  writeHash(true);
  render();
}

function shiftGoStep(step) {
  const n = shiftStep(state.y, state.m, shiftHalf, step);
  shiftGo(n.y, n.m, n.half);
}

function shiftGoToday() {
  const t = businessDate();
  shiftGo(t.getFullYear(), t.getMonth() + 1, shiftHalfOf(t.getDate()));
}

/**
 * 画面を開いたときに出す半月
 *
 * ★「今日が入っている半月」ではありません。
 *   出してもらうのは先の半月なので、今日の半月を開くと
 *   「取り込んでも何も入らない」ことになります（実際そうなりました）。
 *   募集中のものがあればそれを、なければ次に募集する半月を出します。
 */
function shiftFirstPeriod(storeId) {
  const t = businessDate();
  const now = { y: t.getFullYear(), m: t.getMonth() + 1, half: shiftHalfOf(t.getDate()) };
  // 今の半月から先へ4つ見て、募集中のものがあればそこを出す
  for (let i = 0; i <= 4; i += 1) {
    const p = shiftStep(now.y, now.m, now.half, i);
    const rec = Store.getDay(SHIFT_STORE, shiftKey(storeId, p.y, p.m, p.half));
    if (shiftPhaseOf(rec) === SHIFT_OPEN) return p;
  }
  // 募集中がなければ、まだ確定していなくて「もう誰かが出している」半月
  for (let i = 0; i <= 4; i += 1) {
    const p = shiftStep(now.y, now.m, now.half, i);
    const rec = Store.getDay(SHIFT_STORE, shiftKey(storeId, p.y, p.m, p.half));
    if (shiftPhaseOf(rec) === SHIFT_BUILT) continue;
    // ★ここは「他の半月」を見ています。半月を渡さないと、
    //   いま開いている半月の希望を数えてしまいます
    if (shiftWishes(rec, { storeId, ...p }).length) return p;
  }
  // どれもなければ「次の半月」。★今の半月は出しません。
  //   募集をかけるのは先の半月なので、いま動いている半月を開いても
  //   「取り込んでも何も入らない」ことになるためです
  return shiftStep(now.y, now.m, now.half, 1);
}

/* -------- 取り込み -------- */

/**
 * 出してもらった希望を、まだ入れていない分だけ枠に並べます
 *
 * ★すでに外した人は戻しません。一度取り込んだ組み合わせを
 *   taken に控えていて、そこに載っているものは飛ばすためです。
 */
function shiftTake() {
  const rec = shiftRec();
  const wishes = shiftWishes(rec);
  const taken = shiftTakenSet(rec);
  let added = 0;

  shiftDays(state.y, state.m, shiftHalf).forEach((dateStr) => {
    if (shiftClosedOn(dateStr)) return;
    const day = shiftDayOf(rec, dateStr);
    let touched = false;

    /* ★立ち上げで出した人は、立ち上げにだけ入れます。
       提出ページでは「立ち上げ」と、そのあとの「ランチ／F」を対にして出して
       もらっています。そのまま取り込むと、立ち上げとランチの両方に同じ名前が
       並んでしまい、二人いるように見えていました。
       ★そのあとどこへ入れるかは、組む人がつまんで動かして決めます。
       ★Fで出していた人は、立ち上げの名前に F を付けて残します
         （通しで入る、という情報が消えないようにするためです）。 */
    const openWish = new Map();
    shiftWishInto(wishes, dateStr, 'open').forEach((w) => openWish.set(w.name, w));
    const pairFull = new Set();
    if (openWish.size) {
      shiftWishInto(wishes, dateStr, 'lunch').forEach((w) => {
        if (openWish.has(w.name) && w.full) pairFull.add(w.name);
      });
    }

    shiftSlotsOf(state.storeId).forEach((slot) => {
      shiftWishInto(wishes, dateStr, slot.id).forEach((w) => {
        // 立ち上げで出している人の、そのあとの分（ランチ／F）は入れません
        if (slot.id !== 'open' && openWish.has(w.name)) return;
        // 印は「出してもらったときの枠」で付けます。ランチとFは別ものとして数えます
        const mark = shiftTakenId(w.name, dateStr, w.s);
        if (taken.has(mark)) return;
        taken.add(mark);
        if (day[slot.id].some((e) => e.n === w.name)) return;
        // ★名簿で決めてある「普段の持ち場」に入れます（マネージ・ワークス・マインの
        //   どの名簿で決めても同じ印です）。決めていない人は、ひとまず左の持ち場（キッチン）です
        const entry = {
          n: w.name,
          t: w.t || shiftDefaultTime(state.storeId, w.s),
          p: ShiftStaff.laneOf(state.storeId, w.name) || SHIFT_LANES[0].id,
        };
        // ★退勤時刻（時刻を入れる店舗だけ）。出してもらったものをそのまま入れます
        if (w.e) entry.e = w.e;
        if (w.full || (slot.id === 'open' && pairFull.has(w.name))) entry.f = true;
        day[slot.id].push(entry);
        added += 1;
        touched = true;
      });
    });

    if (touched) {
      shiftSlotsOf(state.storeId).forEach((slot) => { day[slot.id] = shiftSort(day[slot.id]); });
      saveShiftDay(dateStr, day);
    }
  });

  // ★新しい短い形で書き直します。古い形（list）で入っていた分も、
  //   読むときに足してあるので、ここで書き直せば取りこぼしません
  Store.setItem(SHIFT_STORE, shiftRecKey(), SHIFT_TAKEN_KEY, shiftTakenWrite(taken));
  return added;
}

async function onShiftTake() {
  const rec = shiftRec();
  const wishes = shiftWishes(rec);
  if (!wishes.length) {
    el.shiftWishNote.textContent = 'まだ誰も希望を出していません';
    return;
  }
  const added = shiftTake();
  render();
  el.shiftWishNote.textContent = added
    ? `${added}人分を入れました`
    : '新しく入れるものはありませんでした';
}

/* -------- 募集をはじめる・確定する -------- */

/**
 * 募集をはじめる
 *
 * ★同じ店舗で募集中の半月は1つだけにします。
 *   2つ開いていると、アルバイトの提出ページにどちらを出すか決められません。
 */
/** 募集を始める画面を開く（期限をここで決めます。4店舗は期間の終わりも。2026-11-19） */
function openShiftRecruit() {
  // ★前の期限がもう過ぎていたら使いません（そのまま始めると、始めたとたんに締め切りになります。2026-11-02）
  const 前の期限 = shiftDueOf(shiftRec());
  el.shiftOpenDue.min = shiftCalToday();
  el.shiftOpenDue.value = 前の期限 && 前の期限 >= shiftCalToday()
    ? 前の期限 : shiftDueDefault(state.y, state.m, shiftHalf);
  shiftSpanFieldSync();
  shiftOpenWhenSync();
  el.shiftOpenModal.classList.remove('is-hidden');
}

/**
 * 募集を始める画面の「募集する期間」（こじゃれ・炭まろ・ちゃこる・おいでんテラスだけ。2026-11-19、ko-dai さんの指示）
 *
 * ★始めは、いま開いている半月の初日です（1日か16日）。選べるのは「この半月だけ」か「1か月」です（→ js/config.js の shiftSpanChoices）。
 * ★index.html は本部のファイルなので、欄はここで作って、期限の欄の上に差し込みます。他の店舗では隠します。
 * ★初めの値は、いまの半月がまとめた期間の始めで、その終わりが選べるものなら、その期間の終わり。そうでなければ「この半月だけ」です
 *   （前に3か月で始めた募集は、選べるものにないので「この半月だけ」になります）。
 */
function shiftSpanFieldSync() {
  let box = document.getElementById('shiftOpenSpanField');
  const on = shiftUsesSpan(state.storeId);
  if (!box) {
    if (!on) return;
    box = document.createElement('label');
    box.className = 'field';
    box.id = 'shiftOpenSpanField';
    const cap = document.createElement('span');
    cap.className = 'field__label';
    cap.textContent = '募集する期間（半月か1か月。始めは、いま開いている半月の初日です）';
    const sel = document.createElement('select');
    sel.className = 'field__input';
    sel.id = 'shiftOpenSpanTo';
    sel.addEventListener('change', shiftOpenWhenSync);
    box.append(cap, sel);
    el.shiftOpenDue.closest('.field').insertAdjacentElement('beforebegin', box);
  }
  box.style.display = on ? '' : 'none';
  if (!on) return;
  const sel = document.getElementById('shiftOpenSpanTo');
  const いまの期間 = shiftSpanOf(shiftRec(), state.y, state.m, shiftHalf);
  const 始め = shiftDays(state.y, state.m, shiftHalf)[0];
  sel.innerHTML = '';
  shiftSpanChoices(state.y, state.m, shiftHalf).forEach((c) => {
    const o = document.createElement('option');
    o.value = c.to;
    o.textContent = c.label;
    sel.appendChild(o);
  });
  const 選べる = [...sel.options].map((o) => o.value);
  sel.value = いまの期間 && いまの期間.from === 始め && 選べる.includes(いまの期間.to) ? いまの期間.to : 選べる[0];
}

/** 募集を始める画面で選んでいる期間の半月（{ y, m, half } の配列。4店舗でなければ、いまの半月だけ） */
function shiftOpenHalves() {
  const sel = document.getElementById('shiftOpenSpanTo');
  if (!shiftUsesSpan(state.storeId) || !sel || !sel.value) return [{ y: state.y, m: state.m, half: shiftHalf }];
  return shiftSpanHalves(shiftDays(state.y, state.m, shiftHalf)[0], sel.value) || [{ y: state.y, m: state.m, half: shiftHalf }];
}

/** 募集を始める画面の見出しと説明を、選んでいる期間に合わせる */
function shiftOpenWhenSync() {
  const halves = shiftOpenHalves();
  const 始め = shiftDays(halves[0].y, halves[0].m, halves[0].half)[0];
  const 最後 = halves[halves.length - 1];
  const 終わりの日 = shiftDays(最後.y, 最後.m, 最後.half);
  const label = halves.length > 1 ? shiftSpanLabel(始め, 終わりの日[終わりの日.length - 1]) : shiftRangeLabel(state.y, state.m, shiftHalf);
  el.shiftOpenWhen.textContent = `${state.y}年 ${label} の募集`;
  const 入る = (p) => halves.some((h) => h.y === p.y && h.m === p.m && h.half === p.half);
  const others = shiftOpenOthers().filter((p) => !入る(p));
  // ★期間に入る半月がもう確定ずみなら、そう書きます（募集中に戻るため）
  const 確定ずみ = halves.slice(1).filter((p) => shiftPhaseOf(Store.getDay(SHIFT_STORE, shiftKey(state.storeId, p.y, p.m, p.half))) === SHIFT_BUILT);
  el.shiftOpenNote.textContent = (others.length
    ? `今募集中の ${others.map((p) => p.label).join('・')} は締め切られます。始めると、みんなの提出ページには ${label} が出ます。`
    : 'みんなの提出ページに、この期間と期限が出るようになります。')
    + (halves.length > 1 ? `アルバイトは ${label} の全部の日を、1回でまとめて出します。` : '')
    + (確定ずみ.length ? `${確定ずみ.map((p) => shiftRangeLabel(p.y, p.m, p.half)).join('・')} は確定ずみですが、募集中に戻ります。` : '');
}

/** 募集を始める */
function startShiftRecruit() {
  const due = el.shiftOpenDue.value;
  if (!due) { el.shiftOpenNote.textContent = '提出の期限を選んでください。'; return; }
  // ★期限の次の日の 0:00 から出せなくなります（2026-11-02）。過ぎた日だと、始めたとたんに締め切りです
  if (due < shiftCalToday()) {
    el.shiftOpenNote.textContent = '提出の期限が、もう過ぎた日になっています。今日か、それより後の日を選んでください。';
    return;
  }

  // ★まとめて募集する期間（4店舗だけ。2026-11-19）。全部の半月に、同じ期限と同じ始め・終わりを入れます。
  //   半月1つのときは始め・終わりを空にします（前にまとめていた印を残さないため）
  const halves = shiftOpenHalves();
  const 始め = shiftDays(halves[0].y, halves[0].m, halves[0].half)[0];
  const 最後 = shiftDays(halves[halves.length - 1].y, halves[halves.length - 1].m, halves[halves.length - 1].half);
  const 期間 = halves.length > 1 ? { from: 始め, to: 最後[最後.length - 1] } : null;
  const 入る = (p) => halves.some((h) => h.y === p.y && h.m === p.m && h.half === p.half);
  shiftOpenOthers().filter((p) => !入る(p)).forEach((p) => shiftSetPhase(p.y, p.m, p.half, SHIFT_BUILT));
  halves.forEach((p) => shiftSetPhase(p.y, p.m, p.half, SHIFT_OPEN, due, 期間));
  el.shiftOpenModal.classList.add('is-hidden');
  render();
}

/**
 * いま開いている半月と同じ期間にまとめた半月（{ y, m, half } の配列。自分を含む・古い順）
 *
 * ★まとめていなければ、いまの半月だけです。
 * ★始め・終わりと募集の状態がそろっている半月だけを入れます（同期の途中で、片方の半月だけ新しいことがあるため。
 *   サーバーの shiftSpanOf と同じ決まり）。確定・再開は、ここで返した半月の全部にかけます。
 */
function shiftSpanHalvesHere() {
  const here = { y: state.y, m: state.m, half: shiftHalf };
  const rec = shiftRec();
  const sp = shiftSpanOf(rec, state.y, state.m, shiftHalf);
  if (!sp) return [here];
  const phase = shiftPhaseOf(rec);
  return (shiftSpanHalves(sp.from, sp.to) || [here]).filter((p) => {
    const r = Store.getDay(SHIFT_STORE, shiftKey(state.storeId, p.y, p.m, p.half));
    const s = shiftSpanOf(r, p.y, p.m, p.half);
    return shiftPhaseOf(r) === phase && !!s && s.from === sp.from && s.to === sp.to;
  });
}

/** 確定・再開の確認に出す期間の見出し（まとめた期間なら「12/1〜12/31」） */
function shiftSpanLabelHere() {
  const sp = shiftSpanOf(shiftRec(), state.y, state.m, shiftHalf);
  return sp ? shiftSpanLabel(sp.from, sp.to) : shiftRangeLabel(state.y, state.m, shiftHalf);
}

/** 確定する（提出を締め切る） */
async function buildShiftDone() {
  const label = shiftSpanLabelHere();
  // ★まとめて募集した期間（2026-11-19）は、期間の全部の半月をまとめて確定します。人数も期間の全部で数えます
  const halves = shiftSpanHalvesHere();
  const n = halves.reduce((sum0, p) => {
    const rec = Store.getDay(SHIFT_STORE, shiftKey(state.storeId, p.y, p.m, p.half));
    return sum0 + shiftDays(p.y, p.m, p.half)
      .filter((s) => !shiftClosedOn(s))
      .reduce((sum, s) => {
        const day = shiftDayOf(rec, s);
        return sum + shiftSlotsOf(state.storeId).reduce((k, slot) => k + day[slot.id].length, 0);
      }, 0);
  }, 0);

  const ok = await askConfirm({
    item: `${label} のシフトを確定します`,
    message: `${n}人分が入っています。\n`
      + '確定すると、みんなが自分のスマホでシフト表を見られるようになります。\n'
      + '希望の受け付けは終わります（組んだ内容はあとから直せます）。',
    okLabel: '確定する',
    danger: true,
  });
  if (!ok) return;
  halves.forEach((p) => shiftSetPhase(p.y, p.m, p.half, SHIFT_BUILT));
  render();
}

/**
 * 半月の募集の状態を書く
 *
 *   期間 … まとめて募集する期間（{ from, to }。2026-11-19）。渡さなければ前のものを残します（確定するときに、まとめた印を消さないため）。
 *          null なら消します（半月1つで募集を始めるとき）
 */
function shiftSetPhase(y, m, half, v, due, 期間) {
  const key = shiftKey(state.storeId, y, m, half);
  // 期限は、渡されなければ前のものをそのまま残します
  // （確定するときに、募集のときに決めた期限を消さないため）
  const keep = due === undefined
    ? shiftDueOf(Store.getDay(SHIFT_STORE, key))
    : (due || '');
  // ★一時的な再開（reopen）は、募集を始め直す・確定するときに消します（setItem は前の中身に重ねるため）
  const 中身 = { v, at: new Date().toISOString(), due: keep, reopen: '' };
  // ★始め・終わりも、空で上書きしないと前のものが残ります（setItem は重ねるため）
  if (期間 !== undefined) {
    中身.from = 期間 ? 期間.from : '';
    中身.to = 期間 ? 期間.to : '';
  }
  Store.setItem(SHIFT_STORE, key, SHIFT_PHASE_KEY, 中身);
}

/* -------- 提出を一時的に再開する（2026-11-02、ko-dai さんの指示） --------
 *
 *  期限の次の日の 0:00 から、提出ページで出せなくなります（サーバーが断ります）。
 *  出し忘れた人がいたときは、ここで**今日の 24時まで**受け付けます。
 *  ★再開した日は items.phase.reopen。期限は書き換えません（提出ページに元の期限を出すため）。
 *  ★再開しているあいだは、もう出した人も直せます（人ごとには分けていません）。
 */
function shiftSetReopen(d) {
  // ★まとめて募集した期間（2026-11-19）は、期間の全部の半月にかけます（サーバーは期間の一番古い半月で数えます）
  const at = new Date().toISOString();
  shiftSpanHalvesHere().forEach((p) => {
    Store.setItem(SHIFT_STORE, shiftKey(state.storeId, p.y, p.m, p.half), SHIFT_PHASE_KEY, { at, reopen: d });
  });
}

async function shiftReopenStart() {
  const 今日 = shiftCalToday();
  const ok = await askConfirm({
    item: `${shiftSpanLabelHere()} の提出を、今日だけ再開します`,
    message: `今日 ${shiftDayLabel(今日, DOW)} の24時まで、提出ページから出せるようになります。\n`
      + '出し忘れた人に知らせてください。\n'
      + 'このあいだは、もう出した人も直せます。日付が変わると、また締め切られます。',
    okLabel: '再開する',
  });
  if (!ok) return;
  shiftSetReopen(今日);
  render();
}

async function shiftReopenEnd() {
  const ok = await askConfirm({
    item: '再開を終えます',
    message: 'いまから、提出ページで出せなくなります。',
    okLabel: '終える',
  });
  if (!ok) return;
  shiftSetReopen('');
  render();
}

/**
 * 組む画面の上に「提出を一時的に再開する」（期限を過ぎた募集中の半月だけ）
 *
 * ★ヘルプ要請と同じく、**自分の段に置きます**（同じ段に足すとスマホで押し込まれます → helpReqBtnSync）。
 *   index.html は本部のファイルなので、段はここで作ります。
 */
function shiftReopenSync(rec) {
  const 前の段 = document.querySelector('#shiftTop .shift-top__acts');
  if (!前の段) return;
  const due = shiftDueOf(rec);
  const on = shiftPhaseOf(rec) === SHIFT_OPEN && !!due && shiftCalToday() > due;
  let row = document.getElementById('shiftReopenActs');
  if (!row) {
    if (!on) return;
    row = document.createElement('div');
    row.id = 'shiftReopenActs';
    row.className = 'shift-top__acts';
    const b = document.createElement('button');
    b.type = 'button';
    b.id = 'shiftReopenBtn';
    b.className = 'btn';
    b.addEventListener('click', () => {
      if (shiftLateOf(shiftRec())) shiftReopenStart();
      else shiftReopenEnd();
    });
    row.appendChild(b);
    前の段.insertAdjacentElement('afterend', row);
  }
  row.style.display = on ? '' : 'none';
  if (!on) return;
  const b = document.getElementById('shiftReopenBtn');
  const late = shiftLateOf(rec);
  b.textContent = late ? '提出を一時的に再開する' : '再開を終える（いま締め切る）';
  b.classList.toggle('btn--primary', late);
}

/**
 * いま募集中の、他の半月（全部。前後8つ分を見ます）
 *
 * ★まとめて募集した期間（2026-11-19）は、募集中の半月が2つ以上あります。新しく募集を始めるときに、全部締め切ります。
 *   前は「1つだけ」探していました（半月1つしか募集しなかったため）。
 */
function shiftOpenOthers() {
  const here = shiftKey(state.storeId, state.y, state.m, shiftHalf);
  const out = [];
  for (let i = -8; i <= 8; i += 1) {
    const p = shiftStep(state.y, state.m, shiftHalf, i);
    const key = shiftKey(state.storeId, p.y, p.m, p.half);
    if (key === here) continue;
    if (shiftPhaseOf(Store.getDay(SHIFT_STORE, key)) === SHIFT_OPEN) {
      out.push({ ...p, label: shiftRangeLabel(p.y, p.m, p.half) });
    }
  }
  return out;
}

/* -------- 描画 -------- */

/* ============================================================
 *  シフトに入る人（名簿と、配る番号）
 *
 *  ★ワークスにもマインにも、**全店舗**に出します。
 *    名前の登録と番号の配布を、各店長にまかせるためです（ko-dai の指示・2026-09-05）。
 *  ★番号は**伏せて**出します。ワークスはアルバイトも同じPINで入るので、
 *    そのまま出すと「番号で本人を決める」仕組みが崩れます
 *    （他人の番号で出せてしまいます）。「見る」を押した人の分だけ出します。
 *  ★マネージにも同じものがあります。あちらは管理用PINの内側なので、
 *    番号をはじめから出しています。
 * ============================================================ */

/** 番号を出している人（押した分だけ。画面を離れると忘れます） */
let shiftCodeOpen = new Set();

/** 「他店舗にも所属」を開いている人の番号（1人分だけ開きます） */
let shiftLinkOpen = '';

/**
 * 名簿を出している店舗（空なら出していません）
 *
 * ★名前も番号も、**普段は出しません。**ワークスはお店の端末で開きっぱなしに
 *   なることがあり、誰がいつ見るか分からないためです。押したときだけ出します。
 * ★店舗を変えたら閉じます（別の店舗の名簿が、そのまま出たままにならないように）。
 * ★アプリを裏に回したときも閉じます（置いたまま離れたとき用）。
 */
let shiftRosterOpenFor = '';
/**
 * この端末は管理用PINか（null＝まだ聞いていない）
 *
 * ★名簿（`shiftStaff`）は**管理用PINが要る設定**です（`ADMIN_SETTINGS`）。
 *   ふつうのPINの端末で名前や番号を直すと、
 *     ① 画面ではいったん変わる
 *     ② サーバーが断る（`need_admin`）→ 送信箱から**黙って捨てられる**
 *     ③ 次に取り込んだときに、**元に戻る**
 *   という順で消えます。**赤い帯も出ません。**
 *   （2026-09-07、実地で①②③をなぞって確かめました）
 *   なので、直せない端末では**先にそう出します。**
 */
let shiftRosterAdmin = null;
let shiftRosterAsking = false;

/**
 * 名簿を直すのに、管理用PINが要るか
 *
 * ★`ADMIN_SETTINGS` を見ます。**ここで判断を書き固めません。**
 *   本部が `shiftStaff` を外したら、この画面の警告も**自動で消えます**。
 *   2か所に書くと、片方だけ直したときに画面がうそをつきます（今日3回ありました）。
 */
function shiftRosterNeedsAdmin() {
  return typeof ADMIN_SETTINGS !== 'undefined' && ADMIN_SETTINGS.includes('shiftStaff');
}

function shiftRosterProbe() {
  if (!shiftRosterNeedsAdmin()) return;   // 要らないなら、聞きに行きません
  if (shiftRosterAdmin !== null || shiftRosterAsking) return;
  // ★PINを入れていない端末では聞きません（聞いても答えが出ません）
  if (typeof Sync === 'undefined' || !Sync.enabled || !Sync.enabled() || !Sync.pin()) return;
  shiftRosterAsking = true;
  Sync.probeAdmin().then((r) => {
    shiftRosterAsking = false;
    // 通信できなかったときは「分からない」のままにします（勝手に警告を出さない）
    if (r && !r.error) { shiftRosterAdmin = !!r.admin; renderKeepScroll(); }
  }).catch(() => { shiftRosterAsking = false; });
}

/** 名簿を閉じる（出していたものは全部忘れます） */
function shiftRosterClose() {
  shiftRosterOpenFor = '';
  shiftCodeOpen = new Set();
  shiftLinkOpen = '';
  shiftRenameOpen = '';
  shiftReqEditing = '';
}

/** 「名前を直す」を開いている人の番号（1人分だけ開きます） */
let shiftRenameOpen = '';
/** 直したあとに一言だけ出す知らせ */
let shiftRenameNote = '';

/**
 * 名簿の中で、いま字を打っているか
 *
 * ★同期がうまくいくたびに、画面全体が描き直されます（js/sync.js が render() を呼ぶ。普段は60秒・続くときは3秒おき）。
 *   名簿の欄を作り直すと、**打っている途中の字が消え、キーボードも閉じます**（名前の欄・名前を直す欄・承認の名前の欄）。
 *   なので、名簿の中の欄で打っているあいだは、名簿だけ作り直しません。他の所はふつうに描き直します。
 * ★ボタンを押したあとは描き直してほしいので、見るのは「字を打つ欄」だけです（ボタンは見ません）。
 *   Enter で決めるときは、欄から離れてから描き直します（→ shiftRosterDone）。
 */
function shiftRosterTyping(box) {
  const a = document.activeElement;
  if (!a || !box || !box.contains(a)) return false;
  return a.tagName === 'TEXTAREA' || (a.tagName === 'INPUT' && (a.type === 'text' || a.type === ''));
}

/** 名簿で何か決めたあと：打っていた欄から離れてから、描き直します（離れないと、上の守りで描き直されません） */
function shiftRosterDone() {
  const a = document.activeElement;
  if (a && a.blur) a.blur();
  renderKeepScroll();
}

/**
 * 裏に回ったら閉じる、の一度だけの仕掛け
 *
 * ★起動のところ（共通）には足さず、名簿を初めて描くときに1回だけ付けます。
 */
let shiftRosterHooked = false;
function shiftRosterHook() {
  if (shiftRosterHooked) return;
  shiftRosterHooked = true;
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden || !shiftRosterOpenFor) return;
    shiftRosterClose();
    if (state.view === 'shift') renderKeepScroll();
  });
}

function renderShiftRoster(組む) {
  shiftRosterHook();
  let box = document.getElementById('shiftRoster');
  if (!box) {
    box = document.createElement('section');
    box.id = 'shiftRoster';
    box.className = 'card';
    el.viewShift.insertBefore(box, el.viewShift.firstChild);
  }
  const store = getStore(state.storeId);
  const people = ShiftStaff.people(state.storeId);
  const 見本 = people.find((p) => isShiftTester(p.n));
  // ★店舗を変えたら閉じます
  if (shiftRosterOpenFor && shiftRosterOpenFor !== state.storeId) shiftRosterClose();
  const 出す = shiftRosterOpenFor === state.storeId;
  // ★名簿の中で字を打っているあいだは、作り直しません（打っている字が消えるため。→ shiftRosterTyping）
  if (出す && shiftRosterTyping(box)) return;
  box.innerHTML = '';

  const h = document.createElement('h2');
  h.className = 'card__title';
  h.textContent = 'シフトに入る人';
  // ★「シフトの使い方」（2026-09-24、ko-dai さんの指示）。開いているときは見出しの右に置きます
  //   ★その下に「今日のシフト」が付きます（2026-10-11、ko-dai さんの指示。→ shiftRosterBtns）
  //   （閉じているときは、下の「◯人が登録されています」の行の右）
  if (出す) {
    const head = document.createElement('div');
    head.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;';
    head.append(h, shiftRosterBtns());
    box.appendChild(head);
  } else {
    box.appendChild(h);
  }

  /* ★閉じているあいだは、名前も番号も**作りません**。
     隠すだけだと、画面の中には残ってしまうためです */
  if (!出す) {
    const note = document.createElement('p');
    note.className = 'card__note';
    note.innerHTML = people.length
      ? `${people.length}人が登録されています。`
        + '<b>名前と番号は、押したときだけ出します。</b>'
      : 'まだ登録されていません。';
    // ★行の右の空いている所に「シフトの使い方」を置きます（2026-09-24、ko-dai さんの指示）。狭い画面では下に回ります
    const 行 = document.createElement('div');
    行.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;';
    note.style.flex = '1 1 18em';
    行.append(note, shiftRosterBtns());
    box.appendChild(行);
    // ★番号の申請は、閉じているあいだは**件数だけ**出します（名前は出しません。名簿と同じ決まり）
    const 待ち = shiftReqCount(state.storeId);
    if (待ち) {
      const req = document.createElement('p');
      req.className = 'card__note';
      req.style.cssText = 'font-weight:700;color:var(--ng);';
      req.textContent = `★番号の申請が${待ち}件あります。「名前と番号を出す」を押すと、承認できます。`;
      box.appendChild(req);
    }

    const row = document.createElement('div');
    row.className = 'card__actions';
    const open = document.createElement('button');
    open.type = 'button';
    open.className = 'btn btn--primary';
    open.textContent = people.length ? '名前と番号を出す' : '名前を登録する';
    open.addEventListener('click', () => {
      shiftRosterOpenFor = state.storeId;
      renderKeepScroll();
    });
    row.appendChild(open);
    box.appendChild(row);
    return;
  }

  shiftRosterProbe();
  // ★「高校生」の、アルバイトの画面へ渡す名前だけの写しが、正（番号ごとの印）とずれていたら、ここで合わせます
  //   （ずれているときだけ書きます。名簿を書き換えて人が入れかわったあとなど → js/config.js の shiftHsPublish）
  shiftHsPublish(state.storeId);
  if (shiftRosterNeedsAdmin() && shiftRosterAdmin === false) {
    // ★直せない端末。押しても消えるので、先に言います
    const 警告 = document.createElement('p');
    警告.className = 'card__note';
    警告.style.cssText = 'font-weight:700;color:var(--ng);'
      + 'border:1px solid var(--ng);border-radius:9px;padding:9px 11px;';
    警告.innerHTML = '★この端末では、<b>名前・番号・チェック・持ち場を直しても保存されません。</b><br>'
      + '名簿を直すには<b>管理用のPIN</b>が要ります（マネージと同じPINです）。<br>'
      + '見るだけなら、このままで大丈夫です。';
    box.appendChild(警告);
  }

  // ★番号の申請（あるときだけ出します）。開いたときに、14日を過ぎたものを片づけます
  shiftReqSweep(state.storeId);
  const 申請の欄 = shiftReqBox(state.storeId);
  if (申請の欄) box.appendChild(申請の欄);

  const note = document.createElement('p');
  note.className = 'card__note';
  // ★番号は申請で配ります（2026-09-24、ko-dai さん「今番号をLINEで送る人はいません。今後登録する人は全て申請を出します」）。
  //   ここで手で足した人には番号が自動で入らないので、「見る」で本人に伝えてもらいます
  note.innerHTML = '1行に1人。保存すると<b>1人ずつに番号</b>が作られます。<br>'
    + '★<b>新しい人は、ここに書かずに提出ページから申請</b>してもらってください（承認すると、番号が本人のスマホに自動で入ります）。'
    + 'ここで手で足した人には番号が自動で入らないので、下の一覧の「見る」で番号を見て、本人にだけ伝えてください。<br>'
    + '<b>番号は本人だけのもの</b>です。他の人に見せないでください'
    + '（番号を知っていれば、その人として出せてしまいます）。<br>'
    + '名前を消しても、<b>組みおわったシフトはそのまま残ります</b>。<br>'
    + '★<b>消した名前を戻すと、番号は新しくなります。</b>前の番号では入れません。'
    + '名前を打ちまちがえたときも同じです（消える人がいるときは、保存の前に聞きます）。<br>'
    + '★<b>名前だけを直すとき</b>（ひらがなを漢字に、フルネームに など）は、下の一覧の<b>「名前を直す」</b>を使ってください。<b>番号は変わりません。</b>'
    + (組む ? '' : '<br>この店舗は、まだシフトを組んでいません。名前と番号だけ先に用意できます。');
  box.appendChild(note);

  const area = document.createElement('textarea');
  area.className = 'field__input field__input--area';
  area.rows = Math.max(6, people.length + 2);
  area.value = people.map((p) => p.n).join('\n');
  area.placeholder = '\u5c71\u7530\n\u4f50\u85e4\n\u9234\u6728';
  box.appendChild(area);

  const row = document.createElement('div');
  row.className = 'card__actions';
  const save = document.createElement('button');
  save.type = 'button';
  save.className = 'btn btn--primary';
  save.textContent = '名前を保存';
  save.addEventListener('click', () => {
    // ★消える人がいたら、先に聞きます。名前を1文字打ちまちがえただけでも、
    //   その人は名簿から消え、番号が使えなくなります（画面には何も出ません）
    if (!shiftRosterConfirm(state.storeId, area.value)) return;
    ShiftStaff.saveFromText(state.storeId, area.value);
    shiftRosterDone();
  });
  row.appendChild(save);

  const hide = document.createElement('button');
  hide.type = 'button';
  hide.className = 'btn';
  hide.textContent = '隠す';
  hide.addEventListener('click', () => {
    shiftRosterClose();
    renderKeepScroll();
  });
  row.appendChild(hide);

  if (!見本) {
    const demo = document.createElement('button');
    demo.type = 'button';
    demo.className = 'btn';
    demo.textContent = '見本（テスト用）を作る';
    demo.title = 'アルバイトの画面を見るための、この店舗の見本を作ります';
    demo.addEventListener('click', () => {
      const now = ShiftStaff.people(state.storeId).map((p) => p.n);
      ShiftStaff.saveFromText(state.storeId, now.concat([SHIFT_TESTER_NAME]).join('\n'));
      renderKeepScroll();
    });
    row.appendChild(demo);
  }
  box.appendChild(row);

  box.appendChild(shiftCodeList(store, people));
}

/* -------- 番号の申請（番号をまだ持っていない人。2026-09-24、ko-dai さんの指示） --------
 *
 *  アルバイトが提出ページで「申請」→ ここで店長が承認 → その人の端末に番号が自動で入ります。
 *  サーバーは cloudflare/worker.js の「申請」の節。行の形は js/config.js の SHIFT_REQ_STORE のところ。
 *
 *  ★承認は**ワークス（ふつうのPIN）でできます**（ko-dai さんの判断。店長にマネージの権限は渡さない）。
 *    名簿がもともとふつうのPINで書けるので、承認だけ管理にしても守りは増えません（本部と確認ずみ、決裁.md）。
 *  ★承認・断るは**専用の書き込み**（shiftApprove／shiftDeny）で送ります。t:'item' では送りません（行の形を守るため）。
 *    誰が承認したかはサーバーが書きます（端末からは送りません）。
 *  ★**同じ名前の人が名簿にいるときは承認できません。**承認すると、その人の番号を渡すことになるためです（本部の決め）。
 *    本人なら、名簿の番号を今までどおり LINE で送ってください。
 *  ★断ったら「みんなの画面から消しました」と出します。**「消しました」とは言いません**（シートの版履歴には残るため）。
 *  ★名前は、閉じているあいだは出しません（件数だけ）。
 *  ★★お店を複数選んで申請できます（2026-09-24、ko-dai さんの指示）。店ごとに1行ずつ届き、**店ごとに承認します**。
 *    承認された店だけで提出できます。**番号は1人に1つ**：2つ目の店の承認は、1つ目の店の番号でその店の名簿に入れます。
 *    同じ申請の行は、申請id（行のキーの「店舗id-」のあと）が同じです（→ shiftReqSiblings）。
 *  ★承認の前に、いまの名簿と申請を取り直します（→ shiftReqFresh）。名簿は全店舗で1つの設定なので、
 *    よその店が承認した直後に古い名簿のまま足すと、よその店が足した人を上書きして消してしまうためです。
 *  ★名前は店ごとです。2つ目の店では、その店で直した名前で入ります（よその店の名前は変わりません）。
 * ---------------------------------------------------------- */
/** 一言だけ出す知らせ（断ったあとなど）。1回出したら消えます */
let shiftReqNote = '';
/** 「承認」を押して、名前を直しているところの申請（行のキー） */
let shiftReqEditing = '';
/** 承認の前の取り直しを待っているあいだ（★取り直しで名簿が描き直されても、2回承認しないため） */
let shiftReqBusy = false;

/**
 * 全部の店の申請（消えたものは出しません）
 * { key: 行のキー, store: 店舗id, id: 申請id, rec: 行の中身 }。★店舗id に「-」は入らないので、最初の「-」で分けます
 */
function shiftReqRows() {
  if (typeof Store === 'undefined' || !Store.adapter) return [];
  const 箱 = Store.adapter.dump();
  return Store.keysUnder(SHIFT_REQ_STORE).map((k) => {
    const at = k.indexOf('-');
    const key = `${SHIFT_REQ_STORE}/${k}`;
    return { key, store: at > 0 ? k.slice(0, at) : '', id: at > 0 ? k.slice(at + 1) : '', rec: 箱[key] };
  }).filter((x) => x.store && x.id && x.rec && typeof x.rec === 'object' && !x.rec.消えた && x.rec.n);
}

/** その店舗の申請（消えたものは出しません。古い順）。rows を渡せば、読み直しません */
function shiftReqList(storeId, rows) {
  if (!storeId) return [];
  return (rows || shiftReqRows()).filter((x) => x.store === storeId)
    .sort((a, b) => String(a.rec.at || '').localeCompare(String(b.rec.at || '')));
}

/** 同じ申請（同じ合言葉）で、よその店に出ている行。rows を渡せば、読み直しません */
function shiftReqSiblings(key, rows) {
  const all = rows || shiftReqRows();
  const me = all.find((x) => x.key === key);
  const id = me ? me.id : String(key || '').slice(String(key || '').indexOf('-') + 1);
  return all.filter((x) => x.key !== key && x.id === id && !shiftReqOld(x.rec));
}

/**
 * 同じ申請で、よその店がもう承認した番号（なければ ''）
 * ★2つ以上あれば、先に承認された方（すれ違いで番号が2つできても、どの端末でも同じ方を選びます）
 */
function shiftReqSiblingCode(key, rows) {
  const ok = shiftReqSiblings(key, rows).filter((x) => x.rec.st === 'ok' && x.rec.c)
    .sort((a, b) => String(a.rec.承認の時 || '~').localeCompare(String(b.rec.承認の時 || '~'))
      || String(a.store).localeCompare(String(b.store)));
  return ok.length ? String(ok[0].rec.c) : '';
}

/**
 * 承認の前に、いまの名簿と申請を取り直す（送信箱の分も送ります）
 *
 * ★名簿（shiftStaff）は全店舗で1つの設定で、**丸ごと上書き**です（js/sync.js）。
 *   よその店が承認して名簿に足した直後に、この端末の古い名簿のまま足すと、**よその店が足した人を消します。**
 *   同期は普段60秒おきなので、取り直さないと最大60秒すれ違います。取り直せば1秒ほどです。
 * ★★**取り直せなかったら、承認しません**（返り値に理由の文。取り直せたら ''）。
 *   はじめは「取り直せなくても手元の分で進める」にしていましたが、本部の指摘で改めました（2026-09-24 深夜）：
 *   取り直せないのは、よその端末がまさに同期している最中や電波の悪いときで、**すれ違いが一番起きやすいとき**です。
 *   そこで進めると、上書きで消えるのは**よその店の人**で、消えたことは誰にも見えません。
 * ★取り直せたかは `Sync.lastSyncAt` が新しくなったかで見ます（js/sync.js は同期が通ったときだけ作り直します）。
 *   前の同期が終わらないまま `flush()` を呼ぶと、js/sync.js の「重ねません」で**何もせずに帰る**ので、
 *   `await` が終わっただけでは取り直せたことになりません。
 * ★同期しない端末（口がない）は、上書きする相手がいないので、そのまま進めます。
 */
async function shiftReqFresh() {
  if (typeof Sync === 'undefined' || !Sync.enabled || !Sync.enabled() || !Sync.flush) return '';
  if (!Sync.pin()) return 'PIN が入っていないので、承認できません。PIN を入れてから、もう一度押してください。';
  const 取り直せない = 'いまの名簿を取り直せませんでした（電波が悪いか、同期が混み合っています）。\n'
    + '少し待ってから、もう一度「この名前で承認」を押してください。';
  try {
    const 期限 = Date.now() + 15000;
    while (Sync.running && Date.now() < 期限) await new Promise((r) => setTimeout(r, 200));
    if (Sync.running) return 取り直せない;
    const 前 = Sync.lastSyncAt;
    await Sync.flush();
    return Sync.lastSyncAt && Sync.lastSyncAt !== 前 && !Sync.lastError ? '' : 取り直せない;
  } catch (e) {
    return 取り直せない;
  }
}

/** 14日を過ぎたか（読めない時刻も過ぎた扱い） */
function shiftReqOld(rec) {
  const at = Date.parse(String((rec && rec.at) || ''));
  return !isFinite(at) || at < Date.now() - SHIFT_REQ_DAYS * 86400000;
}

/** 承認を待っている件数（★申請の画面を止めているあいだは 0。js/config.js の SHIFT_REQ_ON） */
function shiftReqCount(storeId) {
  if (!SHIFT_REQ_ON) return 0;
  return shiftReqList(storeId).filter((x) => x.rec.st === 'wait' && !shiftReqOld(x.rec)).length;
}

/**
 * 14日を過ぎた申請を片づける（名簿を開いたときだけ。サーバーはもう「見つかりません」を返しています）
 * ★名前を行に残さないためです（断ったときと同じ形。本部の条件2）。送れる端末（PINあり）のときだけ
 */
function shiftReqSweep(storeId) {
  if (!SHIFT_REQ_ON) return;
  if (typeof Sync === 'undefined' || !Sync.enabled || !Sync.enabled() || !Sync.pin()) return;
  shiftReqList(storeId).filter((x) => shiftReqOld(x.rec)).forEach((x) => shiftReqDeny(x.key, x.rec, false));
}

/**
 * 申請の一覧に出す名前
 *
 * ★承認ずみなら、その番号の人の**この店の名簿の名前**を出します（2026-09-28、ko-dai さんの指示
 *   「承認するときに名前を変えた場合、ここの部分も変更した名前になるように」）。
 *   承認のときに直した名前も、あとで「名前を直す」で直した名前も、そのまま出ます。
 * ★申請の行の名前（n）は書き換えません。出すときに名簿から引くだけです（行はサーバーとも持ち合っているため）。
 * ★名簿にその番号の人がいなければ（名簿から消した・よその端末でまだ届いていない）、申請された名前のままです。
 */
function shiftReqName(storeId, rec) {
  if (rec && rec.st === 'ok' && rec.c) {
    const who = ShiftStaff.people(storeId).find((p) => String(p.c || '') === String(rec.c));
    if (who && who.n) return who.n;
  }
  return String((rec && rec.n) || '');
}

/** 申請で選んだ持ち場の名前（ない・知らないものは ''） */
function shiftReqLane(rec) {
  return (SHIFT_LANES.find((l) => l.id === (rec && rec.p)) || {}).name || '';
}

function shiftReqWhen(rec) {
  const d = new Date(String(rec.at || ''));
  if (!isFinite(d.getTime())) return '';
  return `${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/**
 * 承認：名簿に足して番号を作り、その番号を申請の行に書きます
 *
 * ★名前は店長が直してから足せます（2026-09-24、ko-dai さんの指示。ひらがなを漢字に、名前だけをフルネームに など）。
 *   直した名前で名簿に入り、その人の端末にも直した名前で出ます。あとから直して番号が変わる、を防ぐためです。
 *   申請の行の名前（n）は、申請されたときのままにしておきます（行は店長の画面にしか出ません）。
 *   ★一覧に出す名前は、承認ずみなら名簿の名前です（→ shiftReqName。2026-09-28）
 * ★★同じ申請を、よその店がもう承認していれば、**その番号で**この店の名簿に入れます（番号は1人に1つ）。
 *   まだなら、申請id から番号を作ります（→ shiftCodeFrom。2つの店がすれ違って承認しても同じ番号になる）。
 * ★呼ぶ前に shiftReqFresh で取り直してください（名簿の上書きを防ぐ）。ここでは、行をもう一度読み直してから決めます。
 */
function shiftReqApprove(storeId, key, rec, 直した名前) {
  const name = String(直した名前 === undefined || 直した名前 === null ? (rec.n || '') : 直した名前).replace(/\s+/g, ' ').trim();
  if (!name) {
    window.alert('名前を入れてください');
    return;
  }
  if (Array.from(name).length > 20) {
    window.alert('名前は20文字までにしてください');
    return;
  }
  // ★取り直しのあいだに、他の端末で承認・断られていたら何もしません（番号を2つ作らない）
  const いま = Store.adapter.dump()[key];
  if (いま && (いま.消えた || いま.st !== 'wait')) {
    shiftReqEditing = '';
    shiftReqNote = 'この申請は、他の端末でもう承認されたか、断られていました。';
    shiftRosterDone();
    return;
  }
  const rows = shiftReqRows();
  const よその番号 = shiftReqSiblingCode(key, rows);
  const よその店 = よその番号
    ? shiftReqSiblings(key, rows).filter((x) => x.rec.st === 'ok' && String(x.rec.c) === よその番号)
      .map((x) => (getStore(x.store) || {}).name || x.store)
    : [];
  const map = ShiftStaff.all();
  const list = map[storeId] || [];
  // ★よその店で承認した番号の人が、もうこの店の名簿にいる（「他店舗にも所属」で先に足してあった）
  const もういる = よその番号 ? list.find((p) => String(p.c || '') === よその番号) : null;
  const 同名 = list.find((p) => p.n === name);
  if (同名 && 同名 !== もういる) {
    window.alert(`同じ名前の「${name}」さんが、もう名簿にいます。\n\n`
      + (よその番号
        ? `この人は${よその店.join('・')}で承認ずみです。本人なら、この申請は「断る」を押し、`
          + `${よその店[0]}の名簿の「他店舗にも所属」でこの店を選んでください（1人にまとまり、番号が1つになります）。\n`
        : '本人なら、名簿の番号を今までどおり LINE で送って、この申請は「断る」を押してください。\n')
      + '別の人なら、名前を直して承認してください（名簿は1つの店舗に同じ名前を2人入れられません）。');
    return;
  }
  if (isShiftTester(name) && !もういる) {
    window.alert(`名前に「テスト」が入っていると、見本（テスト用）の人になります。\n名前を変えて申請し直してもらってください。`);
    return;
  }
  const 直した = name !== String(rec.n || '').trim() ? `\n（申請された名前：${rec.n}）` : '';
  const 持ち場 = shiftReqLane(rec);
  const よその文 = よその番号 ? `\n★${よその店.join('・')}で承認ずみの人です。同じ番号でこの店にも入ります。` : '';
  // ★もう名簿にいる人でも、ここで打った名前にします（2026-09-28、ko-dai さんの指示。名前は店ごと）。直すのはこの店の名簿だけ。
  //   名前を渡されなかったとき（打っていない）は、この店の名簿の名前のままです（申請された名前には戻しません）
  const 打った = 直した名前 !== undefined && 直した名前 !== null;
  const 名前を直す = !!もういる && 打った && もういる.n !== name;
  if (!window.confirm((もういる
    ? `「${もういる.n}」さんは、もうこの店の名簿にいます（${よその店.join('・')}で承認ずみの人と同じ番号）。\n`
      + (名前を直す ? `この店の名簿の名前を「${name}」に直して、この申請を承認ずみにします（他の店の名前は変わりません）。` : 'この申請を承認ずみにします。')
    : `「${name}」さんとして名簿に足して、番号を渡します。${直した}`
      + (持ち場 ? `\n持ち場：${持ち場}（申請で選んだもの）` : '') + よその文)
    + '\n\n★本人だと確かめましたか？\n（知らない人の申請は「断る」を押してください）')) return;
  let code = '';
  if (もういる) {
    if (名前を直す) {
      const r = shiftRename(storeId, もういる.n, name);
      if (!r.ok) {
        window.alert(r.error);
        return;
      }
    }
    code = String(もういる.c);
    // 持ち場が決まっていなければ、申請で選んだものにします（★名前を直したときは、直した名前で探します）
    if (持ち場 && !もういる.p) ShiftStaff.setLane(storeId, 名前を直す ? name : もういる.n, rec.p);
  } else {
    // ★申請id（行のキーの「店舗id-」のあと）から作ります。どの店・どの端末で作っても同じ番号です。
    //   使っている番号は**全部の店の名簿**から集めます（ShiftStaff.codes() はシフトを組む店だけなので使いません）
    const 使用中 = Object.keys(map).reduce((a, id) => a.concat((map[id] || []).map((q) => String(q.c || ''))), [])
      .filter(Boolean);
    code = よその番号 || shiftCodeFrom(key.slice(key.indexOf('-') + 1), 使用中) || makeShiftCode(使用中);
    // ★申請で選んだ持ち場で名簿に入れます（2026-09-24、ko-dai さんの指示）。持ち場のない申請は、決めないまま
    map[storeId] = list.concat([{ n: name, c: code, s: false, p: 持ち場 ? rec.p : '' }]);
    ShiftStaff.save(map);
  }
  const who = ShiftStaff.people(storeId).find((p) => String(p.c || '') === code);
  if (!who || !who.c) {
    window.alert('番号を作れませんでした。もう一度お試しください');
    return;
  }
  Store.adapter.set(key, { ...(いま || rec), st: 'ok', c: who.c });
  Sync.enqueue({ t: 'shiftApprove', k: key, v: { c: who.c } }, true);
  shiftReqEditing = '';
  shiftReqNote = `「${who.n}」さんを承認しました。その人の端末に番号が入ります（`
    + (もういる ? 'もう名簿にいた人です' : '名簿にも足しました' + (持ち場 ? `。持ち場は${持ち場}` : ''))
    + (よその番号 ? `。${よその店.join('・')}と同じ番号です` : '') + '）。';
  shiftRosterDone();
}

/** 断る（承認を取り消すときも同じ）。行を「消えた」にします */
function shiftReqDeny(key, rec, 聞く, 出す名前) {
  if (聞く && !window.confirm(`「${出す名前 || rec.n}」さんの申請を断ります。よろしいですか？`
    + (rec.st === 'ok' ? '\n\n★もう承認ずみです。名簿に足した名前は残るので、要らなければ名簿から消してください。' : ''))) return;
  Store.adapter.set(key, { 消えた: true, 消した時: new Date().toISOString() });
  Sync.enqueue({ t: 'shiftDeny', k: key }, true);
  if (聞く) {
    shiftReqEditing = '';
    shiftReqNote = 'みんなの画面から消しました。';
    shiftRosterDone();
  }
}

/** 申請の欄（なければ null。★申請の画面を止めているあいだは出しません） */
function shiftReqBox(storeId) {
  if (!SHIFT_REQ_ON) return null;
  const rows = shiftReqRows();
  const list = shiftReqList(storeId, rows).filter((x) => !shiftReqOld(x.rec));
  const note1 = shiftReqNote;
  shiftReqNote = '';
  if (!list.length && !note1) return null;
  const wrap = document.createElement('div');
  wrap.style.cssText = 'border:1px solid var(--line);border-radius:9px;padding:10px 12px;margin:0 0 12px;';
  const h = document.createElement('h3');
  h.className = 'card__sub';
  h.textContent = '番号の申請';
  wrap.appendChild(h);
  if (note1) {
    const p = document.createElement('p');
    p.className = 'card__note';
    p.style.cssText = 'font-weight:700;color:var(--ok);';
    p.textContent = note1;
    wrap.appendChild(p);
  }
  if (list.length) {
    const how = document.createElement('p');
    how.className = 'card__note';
    how.innerHTML = 'アルバイトが提出ページから申請すると、ここに出ます。<b>本人だと確かめてから</b>「承認」を押してください。'
      + '承認すると名簿に足され、<b>その人の端末に番号が自動で入ります</b>（LINE で送らなくて大丈夫です）。';
    wrap.appendChild(how);
  }
  list.forEach((x) => {
    const line = document.createElement('div');
    line.style.cssText = 'display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 0;border-top:1px solid var(--line);';
    const name = document.createElement('b');
    name.textContent = shiftReqName(storeId, x.rec);
    line.appendChild(name);
    const when = document.createElement('span');
    when.style.cssText = 'font-size:12px;color:var(--text-sub);';
    const st = x.rec.st === 'ok' ? (x.rec.got ? '受け取りずみ' : '承認ずみ（まだ受け取っていません）') : '申請';
    const 持ち場 = shiftReqLane(x.rec);
    when.textContent = `${shiftReqWhen(x.rec)} ${st}${持ち場 ? `・${持ち場}` : ''}`;
    line.appendChild(when);
    // ★よその店にも同じ申請を出している人（お店を複数選んだ人）。承認は店ごとです
    const よそ = shiftReqSiblings(x.key, rows);
    if (よそ.length) {
      const also = document.createElement('span');
      also.style.cssText = 'font-size:12px;color:var(--text-sub);width:100%;';
      also.textContent = '他の店にも申請：' + よそ.map((y) => ((getStore(y.store) || {}).short || y.store)
        + (y.rec.st === 'ok' ? '（承認ずみ）' : '')).join('・');
      line.appendChild(also);
    }
    const よその番号 = x.rec.st === 'wait' ? shiftReqSiblingCode(x.key, rows) : '';
    // ★よその店で承認ずみの人が、「他店舗にも所属」でもうこの店の名簿にいるとき（その人のこの店の名前）
    const この店の名前 = よその番号
      ? (ShiftStaff.people(storeId).find((p) => String(p.c || '') === よその番号) || {}).n || '' : '';
    if (x.rec.st === 'wait' && shiftReqEditing === x.key) {
      // ★承認の前に、名簿に入れる名前を直せます（そのままでもかまいません）
      wrap.appendChild(line);
      const edit = document.createElement('div');
      edit.style.cssText = 'display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:0 0 10px;';
      const cap = document.createElement('span');
      cap.style.cssText = 'font-size:12px;color:var(--text-sub);width:100%;';
      cap.textContent = '名簿に入れる名前（ひらがなを漢字に、名前だけをフルネームに などは、ここで直してから承認してください。あとから直すより確かです）'
        + (shiftReqLane(x.rec) ? `。持ち場は申請で選んだ「${shiftReqLane(x.rec)}」で入ります（あとで名簿のボタンで変えられます）` : '')
        + (この店の名前 ? `。★この店の名簿に「${この店の名前}」さんとして、もう入っている人です。名前を変えると、この店の名簿の名前だけ直ります（名前は店ごとです）`
          : よその番号 ? '。★他の店で承認ずみの人です。同じ番号で、この店の名簿にもここで決めた名前で入ります（名前は店ごとです）' : '');
      edit.appendChild(cap);
      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'field__input';
      input.maxLength = 20;
      input.value = この店の名前 || x.rec.n;
      input.style.cssText = 'flex:1 1 12em;min-width:10em;';
      edit.appendChild(input);
      const go = document.createElement('button');
      go.type = 'button';
      go.className = 'btn btn--small btn--primary';
      go.textContent = 'この名前で承認';
      // ★押したら、まず最新を取り直してから承認します（→ shiftReqFresh。よその店の承認と名簿を上書きし合わないため）
      const 決める = async () => {
        if (shiftReqBusy) return;
        shiftReqBusy = true;
        const 名前 = input.value;
        go.disabled = true;
        go.textContent = '確かめています…';
        try {
          const だめ = await shiftReqFresh();
          if (だめ) window.alert(だめ);
          else shiftReqApprove(storeId, x.key, x.rec, 名前);
        } finally {
          shiftReqBusy = false;
          go.disabled = false;
          go.textContent = 'この名前で承認';
        }
      };
      go.addEventListener('click', 決める);
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !imeEnter(e)) 決める(); });
      edit.appendChild(go);
      const stop = document.createElement('button');
      stop.type = 'button';
      stop.className = 'btn btn--small';
      stop.textContent = 'やめる';
      stop.addEventListener('click', () => { shiftReqEditing = ''; shiftRosterDone(); });
      edit.appendChild(stop);
      wrap.appendChild(edit);
      return;
    }
    if (x.rec.st === 'wait') {
      const ok = document.createElement('button');
      ok.type = 'button';
      ok.className = 'btn btn--small btn--primary';
      ok.textContent = '承認';
      ok.addEventListener('click', () => { shiftReqEditing = x.key; shiftRosterDone(); });
      line.appendChild(ok);
    }
    if (!(x.rec.st === 'ok' && x.rec.got)) {
      const no = document.createElement('button');
      no.type = 'button';
      no.className = 'btn btn--small';
      no.textContent = x.rec.st === 'ok' ? '取り消す' : '断る';
      no.addEventListener('click', () => shiftReqDeny(x.key, x.rec, true, shiftReqName(storeId, x.rec)));
      line.appendChild(no);
    }
    wrap.appendChild(line);
  });
  return wrap;
}

/** 配る番号の一覧。番号は押した人の分だけ出します */
function shiftCodeList(store, people) {
  const wrap = document.createElement('div');
  if (!people.length) {
    const p = document.createElement('p');
    p.className = 'card__note';
    p.textContent = '名前を保存すると、ここに番号が出ます。';
    wrap.appendChild(p);
    return wrap;
  }

  const h = document.createElement('h3');
  h.className = 'card__sub';
  h.textContent = '配る番号';
  wrap.appendChild(h);
  if (shiftRenameNote) {
    const done = document.createElement('p');
    done.className = 'card__note';
    done.style.cssText = 'font-weight:700;color:var(--ok);';
    done.textContent = shiftRenameNote;
    shiftRenameNote = '';
    wrap.appendChild(done);
  }

  const url = document.createElement('p');
  url.className = 'card__note';
  url.innerHTML = `提出ページのURLは <b>${shiftSubmitUrl()}</b>（全員おなじです）。<br>`
    + '<b>他店舗にも所属</b>を押して店舗を選ぶと、その人は提出ページで'
    + '<b>店舗を切り替えられる</b>ようになります。<br>'
    + '選んだ店舗の名簿にも<b>同じ番号で入る</b>ので、'
    + '<b>向こうでも押された状態</b>になります（二重に登録しなくて済みます）。<br>'
    + '<b>キッチン／ホール</b>は、その人の普段の持ち場です。希望を取り込むと、ここで決めた側に入ります'
    + '（決めていない人はキッチン。もう一度押すと外れます）。<b>もう組んだ分は動きません。</b>'
    // ★高校生の説明は、ボタンを出す店舗（バグる）にだけ出します
    + (shiftUsesHs(state.storeId)
      ? `<br><b>高校生</b>を押した人は、<b>「今日のシフト」の表で、ディナー（F も）が${shiftHsEndText()}まで</b>と出ます（もう一度押すと外れます）。`
      : '');
  wrap.appendChild(url);

  // ★番号は申請で配るので、「送りずみ ◯/◯人」・名前の左の送りずみのチェック・番号の「コピー」は出しません
  //   （2026-09-24、ko-dai さん「今番号をLINEで送る人はいません」「消してください」）。
  //   記録の `s`（送りずみの印）は消さずに残っています（マネージの名簿はまだ使います。番号を作り直したとき、本人に届ける道が要るため）

  people.forEach((p) => {
    const line = document.createElement('div');
    line.className = 'shift-code';
    // ★見た目は css/style.css（本部のもの）に足さず、ここで持たせます
    line.style.cssText = 'display:flex;align-items:center;gap:8px;flex-wrap:wrap;'
      + 'padding:8px 0;border-bottom:1px solid var(--line);';
    const name = document.createElement('b');
    name.textContent = p.n + (isShiftTester(p.n) ? '（見本）' : '');
    line.appendChild(name);

    // ★普段の持ち場（キッチン／ホール）。マネージの名簿と同じもので、同じ印（`p`）を
    //   `ShiftStaff.setLane` で直します。希望を取り込むと、ここで決めた側に入ります
    //   （→ ShiftStaff.laneOf）。もう一度押すと「決めていない」に戻ります（マネージと同じ）。
    //   ★持ち場は店舗ごとです。他店舗にも所属している人でも、向こうの持ち場は変わりません
    // ★見た目は manage/css/admin.css の `.lane-btn` に寄せて、ここで持たせます
    //   （css/style.css は本部のもの）。指で押すので、マネージより少し大きめです
    const lanes = document.createElement('span');
    lanes.style.cssText = 'display:inline-flex;gap:4px;flex:0 0 auto;';
    SHIFT_LANES.forEach((lane) => {
      const on = p.p === lane.id;
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = lane.name;
      b.title = on ? 'もう一度押すと、決めていない状態に戻ります' : `${lane.name}にする`;
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.style.cssText = 'border-radius:7px;font:inherit;font-size:12px;font-weight:700;'
        + 'padding:7px 11px;cursor:pointer;white-space:nowrap;'
        + (on
          ? 'border:1px solid var(--store);background:var(--store);color:#fff;'
          : 'border:1px solid var(--line);background:var(--surface-2);color:var(--text-weak);');
      b.addEventListener('click', () => {
        ShiftStaff.setLane(state.storeId, p.n, on ? '' : lane.id);
        renderKeepScroll();
      });
      lanes.appendChild(b);
    });
    line.appendChild(lanes);

    const code = document.createElement('span');
    code.className = 'shift-code__num';
    code.style.cssText = 'font-family:ui-monospace,monospace;letter-spacing:.08em;'
      + 'color:var(--text-sub);min-width:6.5em;';
    const 出す = shiftCodeOpen.has(p.c);
    code.textContent = 出す ? p.c : '••••••';
    line.appendChild(code);

    const see = document.createElement('button');
    see.type = 'button';
    see.className = 'btn btn--small';
    see.textContent = 出す ? '隠す' : '見る';
    see.addEventListener('click', () => {
      if (出す) shiftCodeOpen.delete(p.c); else shiftCodeOpen.add(p.c);
      renderKeepScroll();
    });
    line.appendChild(see);

    // ★他店舗にも所属。押すと店舗を選べます。
    //   2店舗以上に入っている人だけ、提出ページで店舗を切り替えられます
    const よそ = shiftLinkedStores(p.c).filter((id) => id !== state.storeId);
    const link = document.createElement('button');
    link.type = 'button';
    link.className = 'btn btn--small' + (よそ.length ? ' btn--primary' : '');
    link.textContent = よそ.length
      ? `他店舗にも所属：${よそ.map((id) => (getStore(id) || {}).short || id).join('・')}`
      : '他店舗にも所属';
    link.addEventListener('click', () => {
      shiftLinkOpen = shiftLinkOpen === p.c ? '' : p.c;
      renderKeepScroll();
    });
    line.appendChild(link);

    // ★名前だけを直す（番号はそのまま。2026-09-24、ko-dai さんの指示）→ shiftRename（js/config.js）
    const rename = document.createElement('button');
    rename.type = 'button';
    rename.className = 'btn btn--small';
    rename.textContent = '名前を直す';
    rename.addEventListener('click', () => {
      shiftRenameOpen = shiftRenameOpen === p.c ? '' : p.c;
      shiftRosterDone();
    });
    line.appendChild(rename);

    // ★高校生（2026-10-11、ko-dai さんの指示。**バグるだけ** → js/config.js の「高校生」の節）。
    //   「名前を直す」の右。押した人は、今日のシフトの表で、ディナー（F も）が 22:00 までと出ます。もう一度押すと外れます。
    //   ★印は名簿の中ではなく、番号ごとに別の行に持ちます（名前を直しても、付いたままです）
    if (shiftUsesHs(state.storeId)) {
      const on = shiftHsByCode(state.storeId, p.c);
      const hs = document.createElement('button');
      hs.type = 'button';
      hs.className = 'btn btn--small' + (on ? ' btn--primary' : '');
      hs.textContent = '高校生';
      hs.title = on ? 'もう一度押すと外れます' : `高校生にする（今日のシフトで、${shiftHsEndText()}までと出ます）`;
      hs.setAttribute('data-shift-hs', on ? 'on' : 'off');
      hs.setAttribute('aria-pressed', on ? 'true' : 'false');
      hs.addEventListener('click', () => {
        shiftSetHs(state.storeId, p.c, !on);
        renderKeepScroll();
      });
      line.appendChild(hs);
    }

    // ★見本は、社員がその場でアルバイトの画面を開けるようにします
    if (isShiftTester(p.n)) {
      const open = document.createElement('a');
      open.className = 'btn btn--small';
      open.href = shiftSubmitUrl(p.c);
      open.target = '_blank';
      open.rel = 'noopener';
      open.textContent = 'アルバイトの画面を見る';
      // ★本部の枠（ptFrameOpen）で開きます。マインはヘッダーの下、ワークスは全面＋閉じるボタン。
      //   枠の部品がない端末（古い版が残っている）では、今までどおり別のタブで開きます（2026-10-11・本部が足した）
      open.addEventListener('click', (e) => {
        if (typeof ptFrameOpen === 'function') { e.preventDefault(); ptFrameOpen(open.href); }
      });
      line.appendChild(open);
    }
    wrap.appendChild(line);

    if (shiftLinkOpen === p.c) wrap.appendChild(shiftLinkPicker(p));
    if (shiftRenameOpen === p.c) wrap.appendChild(shiftRenameBox(p));
  });
  return wrap;
}

/**
 * 「名前を直す」を押したときの欄（番号はそのまま）
 *
 * ★名簿の大きな欄で書き換えると番号が変わりますが、ここで直すと**番号は変わりません**。
 *   承認で番号を受け取った人も、そのまま入れます。
 * ★直すのは、この店の名簿だけです（2026-09-24、ko-dai さんの指示。名前は店ごと）。他店舗にも所属している人でも、向こうの名前は変わりません。
 */
function shiftRenameBox(person) {
  const box = document.createElement('div');
  box.style.cssText = 'padding:8px 0 12px;display:flex;flex-wrap:wrap;gap:8px;'
    + 'align-items:center;border-bottom:1px solid var(--line);';
  const cap = document.createElement('span');
  cap.style.cssText = 'font-size:12px;color:var(--text-sub);width:100%;';
  const よその店 = shiftLinkedStores(person.c).filter((id) => id !== state.storeId).map((id) => (getStore(id) || {}).short || id);
  cap.textContent = `「${person.n}」さんの名前を直します。★番号はそのままです（この人はそのまま入れます）。`
    + (よその店.length ? `直すのはこの店の名簿だけで、${よその店.join('・')}の名簿の名前は変わりません。` : '')
    + '組みおわったシフトは前の名前のまま残り、直す前に出してもらっていた希望は、取り込むと前の名前で入ります。';
  box.appendChild(cap);
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'field__input';
  input.maxLength = 20;
  input.value = person.n;
  input.style.cssText = 'flex:1 1 12em;min-width:10em;';
  box.appendChild(input);
  const go = document.createElement('button');
  go.type = 'button';
  go.className = 'btn btn--small btn--primary';
  go.textContent = '直す';
  const 決める = () => {
    const r = shiftRename(state.storeId, person.n, input.value);
    if (!r.ok) {
      window.alert(r.error);
      return;
    }
    const 新 = String(input.value).replace(/\s+/g, ' ').trim();
    shiftRenameOpen = '';
    shiftRenameNote = `「${person.n}」さんを「${新}」さんに直しました（番号はそのまま）。`
      + (よその店.length ? `${よその店.join('・')}の名簿の名前は、そのままです。` : '');
    shiftRosterDone();
  };
  go.addEventListener('click', 決める);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !imeEnter(e)) 決める(); });
  box.appendChild(go);
  const stop = document.createElement('button');
  stop.type = 'button';
  stop.className = 'btn btn--small';
  stop.textContent = 'やめる';
  stop.addEventListener('click', () => { shiftRenameOpen = ''; shiftRosterDone(); });
  box.appendChild(stop);
  return box;
}

/**
 * 「他店舗にも所属」を押したときの、店舗選び
 *
 * ★選ぶと、その店舗の名簿にも**同じ番号**で入ります。**その店での名前を聞きます**（はじめはこの店の名前。
 *   2026-09-28、ko-dai さんの指示で、店ごとに決められるようにしました → shiftToggleLinked）。
 *   なので**向こうの店舗から見ても、このボタンが押された状態**になります。
 *   同じ人を二重に登録する手間が消えます。
 */
function shiftLinkPicker(person) {
  const box = document.createElement('div');
  box.style.cssText = 'padding:8px 0 12px;display:flex;flex-wrap:wrap;gap:8px;'
    + 'align-items:center;border-bottom:1px solid var(--line);';

  const cap = document.createElement('span');
  cap.style.cssText = 'font-size:12px;color:var(--text-sub);width:100%;';
  cap.textContent = `${person.n} さんが入っている店舗を選んでください`
    + '（ここで選ぶと、向こうの名簿にも同じ番号で入ります。その店での名前を聞くので、名前は店ごとに決められます）';
  box.appendChild(cap);

  const いま = new Set(shiftLinkedStores(person.c));
  STORES.forEach((s) => {
    const b = document.createElement('button');
    b.type = 'button';
    const on = いま.has(s.id);
    const ここ = s.id === state.storeId;
    b.className = 'btn btn--small' + (on ? ' btn--primary' : '');
    b.textContent = s.short + (ここ ? '（ここ）' : '');
    // ★いまいる店舗は外せません。外すと、押している本人が消えてしまいます
    b.disabled = ここ;
    if (ここ) b.style.opacity = '.6';
    b.addEventListener('click', () => {
      // ★人は番号で見ます。足す先に同じ名前の別の人がいたら、ここで聞きます
      //   （→ shiftToggleLinked。マネージと同じもの。2026-09-18、本部の残り③の①）
      if (!shiftToggleLinked(state.storeId, person, s.id)) return;
      renderKeepScroll();
    });
    box.appendChild(b);
  });
  return box;
}

/* -------- 今日のシフト（タイムテーブル。2026-10-11、ko-dai さんの指示） --------
 *
 *  名簿の欄の「シフトの使い方」の下の「今日のシフト」から開きます。その日のシフトを、**縦に名前・横に時刻**の表で出します。
 *  ★時刻の軸と、帯をどこからどこまで引くか・色の分け方は js/config.js の「今日のシフト」の節（shiftTableModel）。
 *  ★**表を描く部品は js/shift-sheet.js にあります**（shiftTodayRender・shiftTodayStyle・shiftTodayStr・shiftTodayToNow）。
 *    アルバイトの提出ページ（shift/）でも同じ表を出すためです（2026-10-11、ko-dai さんの指示。提出ページは js/app.js を読みません）。
 *    ここ（js/app.js）にあるのは、**端末の記録から今日の分を読んで、その部品に渡す所**（shiftTodayDraw）と、ボタン・小窓だけです。
 *  ★読む所は **shiftTodayDraw(入れ物, 店舗id)** の1つです。**いま開いている店舗（state）を見ません。**
 *    本部が、店舗選択の画面からも同じ表を出しています（写すとずれるので、同じ関数を呼んでもらっています）。
 *    ★同じ名前の関数を、ここと js/shift-sheet.js の両方に書かないこと（後から読む方が黙って勝ちます。本部の試験が鳴ります）。
 *  ★「今日」は業務上の今日です（朝6時までは前の日。→ js/config.js の businessDate）。
 *  ★読むだけです。記録には何も書きません。
 *  ★検算は .claude/skills/t3works-shift/today-table.js。
 * ---------------------------------------------------------- */

/**
 * その店舗の、その日のシフトを、入れ物の中に描く
 *
 *   box     … 描く先（中身は入れかえます）
 *   storeId … 店舗の id（★いま開いている店舗は見ません。どの画面からでも呼べます）
 *   dateStr … 'YYYY-MM-DD'。渡さなければ、業務上の今日
 *   返すもの … 描いた中身（js/config.js の shiftTableModel の形）
 *
 * ★端末にいま入っている記録を読んで、その場で描きます（待ちません）。
 *   記録がまだ届いていない端末では「まだ入っていません」と出るので、届いたあとにもう一度呼んでください
 *   （シフトの画面の小窓は、描き直しのたびに shiftTodayRefresh が呼び直します）。
 */
function shiftTodayDraw(box, storeId, dateStr) {
  // ★表を描く部品（js/shift-sheet.js）が、端末に古いまま残っていることがあります（新しい js/app.js だけ先に届いたとき）。
  //   そのまま進むと転ぶので、先にそう出します。読み込み直せば直ります
  if (typeof shiftTodayRender !== 'function') {
    box.textContent = '新しい版を読み込んでいる途中です。画面を読み込み直してください。';
    return null;
  }
  shiftExtraStyle();
  const 日 = dateStr || shiftTodayStr();
  const [y, m, d] = 日.split('-').map(Number);
  const rec = Store.getDay(SHIFT_STORE, shiftKey(storeId, y, m, shiftHalfOf(d)));
  const day = (rec.items || {})[shiftDayKey(日)] || {};
  const store = getStore(storeId) || {};
  return shiftTodayRender(box, {
    storeId,
    dateStr: 日,
    day,
    title: `${shiftDayLabel(日, DOW)}　${store.name || storeId}`,
    notes: Closed.isClosed(storeId, y, m, d) ? [{ text: 'この日は定休日です。' }] : [],
    // まだ確定していない半月は、表の上にそう出します（人が入っているときだけ）
    draft: shiftPhaseOf(rec) !== SHIFT_BUILT,
    memo: day.memo || shiftDefaultMemo(日, storeId),
    名簿の順: shiftBuildNames(storeId),
  });
}

/** 名簿の欄に置く「今日のシフト」 */
function shiftTodayBtn() {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'btn';
  b.id = 'shiftTodayBtn';
  b.textContent = '今日のシフト';
  b.addEventListener('click', openShiftToday);
  return b;
}

/**
 * 名簿の欄の右に置くボタン（上に「シフトの使い方」、**その下に「今日のシフト」**）
 *
 * ★「今日のシフト」は、シフトを組む店舗にだけ出します（名簿だけの店舗には、出す表がないため）。
 */
function shiftRosterBtns() {
  const 箱 = document.createElement('div');
  箱.id = 'shiftRosterBtns';
  箱.style.cssText = 'display:flex;flex-direction:column;align-items:stretch;gap:6px;';
  箱.appendChild(shiftGuideBtn());
  if (shiftBuilds(state.storeId)) 箱.appendChild(shiftTodayBtn());
  return 箱;
}

function openShiftToday() {
  let m = document.getElementById('shiftTodayModal');
  if (!m) {
    m = document.createElement('div');
    m.id = 'shiftTodayModal';
    m.className = 'modal is-hidden';
    m.innerHTML = `
      <div class="modal__backdrop" data-shift-today-close></div>
      <div class="modal__panel modal__panel--wide modal__panel--fixed-head" role="dialog" aria-modal="true"
        aria-labelledby="shiftTodayTitle" style="max-width:1100px;">
        <div class="modal__topbar">
          <h2 class="modal__title" id="shiftTodayTitle">今日のシフト</h2>
          <button type="button" class="modal__x" data-shift-today-close title="閉じる" aria-label="閉じる">✕</button>
        </div>
        <div id="shiftTodayNav"></div>
        <div class="modal__body" id="shiftTodayBody"></div>
      </div>`;
    document.body.appendChild(m);
    m.querySelectorAll('[data-shift-today-close]').forEach((x) => {
      x.addEventListener('click', () => m.classList.add('is-hidden'));
    });
  }
  m.dataset.store = state.storeId;
  // ★開くときは、いつも今日から（前に別の日を見ていても）
  m.dataset.date = '';
  const body = m.querySelector('#shiftTodayBody');
  shiftTodayShowDay(m);
  m.classList.remove('is-hidden');
  body.scrollTop = 0;
  if (typeof shiftTodayToNow === 'function') shiftTodayToNow(body);
}

/**
 * 小窓に、見ている日のシフトを描く（見出しと、前の日・次の日のボタンも一緒に直します）
 *
 * ★見ている日は m.dataset.date です。**空なら今日**（朝6時に日付が変わったら、新しい今日になります）。
 *   別の日を見ているあいだは、その日のままです（同期の描き直しで今日に戻りません）。
 * ★ボタンの部品（shiftTodayNav）は js/shift-sheet.js にあります（提出ページと同じもの）。
 *   端末に古い js/shift-sheet.js が残っているときは、ボタンを出さずに今日の表だけ描きます（転ばないように）。
 */
function shiftTodayShowDay(m) {
  const body = m.querySelector('#shiftTodayBody');
  const nav = m.querySelector('#shiftTodayNav');
  const 動ける = typeof shiftTodayNav === 'function' && typeof shiftTodayRender === 'function';
  if (!動ける) m.dataset.date = '';
  const 日 = m.dataset.date || (typeof shiftTodayStr === 'function' ? shiftTodayStr() : '');
  shiftTodayDraw(body, m.dataset.store || state.storeId, 日 || undefined);
  if (nav) nav.innerHTML = '';
  if (!動ける) return;
  m.querySelector('#shiftTodayTitle').textContent = shiftTodayHeading(日);
  nav.appendChild(shiftTodayNav(日, (先) => {
    const 横の位置 = () => body.querySelector('.shift-tt__scroll');
    const 横 = 横の位置() ? 横の位置().scrollLeft : 0;
    m.dataset.date = 先 === shiftTodayStr() ? '' : 先;
    shiftTodayShowDay(m);
    body.scrollTop = 0;
    // 今日に戻ったら、いまの時刻のあたりから。別の日は、見ていた横の位置のまま（日を比べやすいように）
    if (!m.dataset.date) shiftTodayToNow(body);
    else if (横の位置()) 横の位置().scrollLeft = 横;
  }));
}

/**
 * 小窓を開いているあいだに記録が届いたら、描き直す（renderShift が呼びます）
 *
 * ★同期は60秒ごとに描き直しを呼びます。開いたまま置いてある端末でも、他の端末の直しが出ます。
 *   今日を見ているときは、日付が変わったあと（朝6時）は新しい今日になります。
 *   前の日・次の日へ動いているときは、その日のままです。見ていた位置は戻します。
 */
function shiftTodayRefresh() {
  const m = document.getElementById('shiftTodayModal');
  if (!m || m.classList.contains('is-hidden')) return;
  const body = m.querySelector('#shiftTodayBody');
  const 横の位置 = () => body.querySelector('.shift-tt__scroll');
  const 横 = 横の位置() ? 横の位置().scrollLeft : 0;
  const 縦 = body.scrollTop;
  shiftTodayShowDay(m);
  if (横の位置()) 横の位置().scrollLeft = 横;
  body.scrollTop = 縦;
}

/* -------- シフトの使い方（2026-09-24、ko-dai さんの指示） --------
 *
 *  名簿の欄の「シフトの使い方」から開きます（閉じているときは「◯人が登録されています」の行の右、開いているときは見出しの右）。
 *  初めて触る人が、名簿づくりから確定まで1人で進められるように、シフトの画面だけを順に説明します。
 *  ★店舗の形ごとに分けます（仕込み・営業の4店舗／ランチのあるお店＝バグる／時刻を入れるお店＝popo）。開いた店舗の形が先に出ます。
 *  ★見本の画面は、本物の画面と同じ部品（class）で組んだ絵です。押しても動きません。
 *    名前は「Aさん」などの作り物、番号は「••••••」（6桁の数は誰かの番号になりえるので、例に書きません）。
 *  ★枠の名前と時刻は、その店舗の設定から取ります（マネージで直した名前がそのまま出ます）。
 *  ★中身は使い方（help/index.html の6章。マニュアルの持ち物）と重なります。**画面の文やボタンを変えたら、ここも直すこと。**
 *    検算は .claude/skills/t3works-shift/shift-guide.js（ボタンの名前が本物の画面にあるかを数えます）。
 * ---------------------------------------------------------- */
function shiftGuideEsc(s) {
  return String(s === null || s === undefined ? '' : s)
    .replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

/** 店舗の形（'yoru' 仕込み・営業／'hiru' ランチのあるお店／'range' 出勤〜退勤の時刻を入れるお店） */
function shiftGuideKindOf(storeId) {
  if (shiftUsesRange(storeId)) return 'range';
  return shiftSlotsOf(storeId).some((s) => s.id === 'lunch') ? 'hiru' : 'yoru';
}
const SHIFT_GUIDE_KINDS = ['yoru', 'hiru', 'range'];
function shiftGuideStores(kind) {
  return SHIFT_STORES.filter((id) => shiftGuideKindOf(id) === kind);
}
/** いま出している形（開き直すと、その店舗の形に戻ります） */
let shiftGuideKind = '';

/** 名簿の欄に置く「シフトの使い方」 */
function shiftGuideBtn() {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'btn';
  b.id = 'shiftGuideBtn';
  b.textContent = 'シフトの使い方';
  b.addEventListener('click', openShiftGuide);
  return b;
}

function openShiftGuide() {
  let m = document.getElementById('shiftGuideModal');
  if (!m) {
    m = document.createElement('div');
    m.id = 'shiftGuideModal';
    m.className = 'modal is-hidden';
    m.innerHTML = `
      <div class="modal__backdrop" data-shift-guide-close></div>
      <div class="modal__panel modal__panel--wide modal__panel--fixed-head" role="dialog" aria-modal="true"
        aria-labelledby="shiftGuideTitle" style="max-width:760px;">
        <div class="modal__topbar">
          <h2 class="modal__title" id="shiftGuideTitle">シフトの使い方</h2>
          <button type="button" class="modal__x" data-shift-guide-close title="閉じる" aria-label="閉じる">✕</button>
        </div>
        <div class="seg" id="shiftGuideKinds" style="flex-wrap:wrap;margin:0 0 10px;"></div>
        <div class="modal__body" id="shiftGuideBody"></div>
      </div>`;
    document.body.appendChild(m);
    m.querySelectorAll('[data-shift-guide-close]').forEach((x) => {
      x.addEventListener('click', () => m.classList.add('is-hidden'));
    });
  }
  shiftGuideKind = shiftGuideKindOf(state.storeId);
  shiftGuideDraw(m);
  m.classList.remove('is-hidden');
}

function shiftGuideDraw(m) {
  const kinds = m.querySelector('#shiftGuideKinds');
  kinds.innerHTML = '';
  SHIFT_GUIDE_KINDS.filter((k) => shiftGuideStores(k).length).forEach((k) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'seg__btn' + (k === shiftGuideKind ? ' is-on' : '');
    b.textContent = shiftGuideStores(k).map((id) => (getStore(id) || {}).short || id).join('・');
    // ★短い名前（バグる・popo）は折らずにそのままの幅、長い名前（4店舗）が残りの幅を使います
    //   （同じ幅だと、4店舗の名前がスマホで4行に折れました）
    const 長い = b.textContent.length > 6;
    b.style.flex = 長い ? '1 1 0' : '0 0 auto';
    if (!長い) b.style.whiteSpace = 'nowrap';
    b.addEventListener('click', () => {
      shiftGuideKind = k;
      shiftGuideDraw(m);
    });
    kinds.appendChild(b);
  });
  const body = m.querySelector('#shiftGuideBody');
  body.innerHTML = shiftGuideHtml(shiftGuideKind);
  body.scrollTop = 0;
}

/* ---- 説明の部品 ---- */
function shiftGuideH(n, t) {
  return `<h3 id="shiftGuide${n}" style="margin:22px 0 8px;font-size:15px;display:flex;align-items:center;gap:8px;">`
    + `<span style="flex:0 0 auto;width:1.7em;height:1.7em;line-height:1.7em;text-align:center;border-radius:50%;`
    + `background:var(--accent);color:#fff;font-size:12px;">${n}</span><span>${t}</span></h3>`;
}
function shiftGuideP(h) { return `<p style="margin:0 0 8px;line-height:1.75;">${h}</p>`; }
function shiftGuideOl(items) {
  return `<ol style="margin:0 0 8px;padding-left:1.5em;line-height:1.85;">${items.map((x) => `<li>${x}</li>`).join('')}</ol>`;
}
function shiftGuideUl(items) {
  return `<ul style="margin:0 0 8px;padding-left:1.3em;line-height:1.8;">${items.map((x) => `<li>${x}</li>`).join('')}</ul>`;
}
/** 大事なところ（赤い線の囲み） */
function shiftGuideWarn(h) {
  return `<p style="margin:6px 0 10px;padding:8px 11px;border:1px solid var(--ng);border-radius:9px;line-height:1.7;">${h}</p>`;
}
/** 見本の画面の枠（押しても動きません） */
function shiftGuideShot(inner, cap) {
  return '<div aria-hidden="true" style="border:1px dashed var(--line);border-radius:12px;padding:12px;margin:10px 0 4px;'
    + 'background:var(--surface-2);pointer-events:none;overflow-x:auto;">' + inner + '</div>'
    + `<p class="modal__note" style="margin:0 0 14px;">▲ ${cap || '見本の画面です（押しても動きません）'}</p>`;
}
/** ボタンの見本 */
function shiftGuideB(t, cls) {
  return `<button type="button" tabindex="-1" class="btn${cls ? ` ${cls}` : ''}">${t}</button>`;
}
/** プルダウンの見本（中の字だけ） */
function shiftGuideSel(t) {
  return `<span class="field__input" style="display:inline-flex;align-items:center;justify-content:space-between;gap:10px;width:auto;min-width:5.5em;padding:7px 10px;">${t}<span style="color:var(--text-sub);">▾</span></span>`;
}
/** 時と分を回して選ぶ（shiftWheel）の見本 */
function shiftGuideWheel(h, mm) {
  return `<span style="display:inline-flex;align-items:center;gap:6px;">${shiftGuideSel(h)}<span>：</span>${shiftGuideSel(mm)}</span>`;
}
/** LINE の吹き出しの見本 */
function shiftGuideLine(text) {
  return '<div style="max-width:320px;margin:4px 0 0 auto;background:#8de055;color:#111;border-radius:14px 14px 2px 14px;'
    + `padding:9px 12px;font-size:13px;line-height:1.6;white-space:pre-line;">${shiftGuideEsc(text)}</div>`;
}

/** 表の見本（2日分。data は [日付][枠][持ち場] = [{ t, n, cls, f }] と short・wish） */
function shiftGuideGrid(rep, days, opt) {
  const slots = shiftSlotsOf(rep);
  const o = opt || {};
  let h = '<div class="shift-grid-wrap"><table class="shift-grid"><tr><th></th>';
  days.forEach((d) => { h += `<th class="shift-grid__date" colspan="${SHIFT_LANES.length}">${d.label}</th>`; });
  h += '</tr><tr><th></th>';
  days.forEach(() => SHIFT_LANES.forEach((l) => { h += `<th class="shift-grid__lane">${l.name}</th>`; }));
  h += '</tr>';
  slots.forEach((slot, si) => {
    h += `<tr${si > 0 ? ' class="is-slot-top"' : ''}><th class="shift-grid__slot shift-grid__slot--${slot.id}">${shiftGuideEsc(slot.name)}</th>`;
    days.forEach((d) => SHIFT_LANES.forEach((l) => {
      const cell = ((d.cells || {})[slot.id] || {})[l.id] || {};
      h += '<td class="shift-cell">';
      (cell.people || []).forEach((e) => {
        // ★本物と同じく、上の段に時刻・下の段に名前（→ shiftChipFill）。字を縮めるのは、出勤〜退勤の長い時刻だけ
        const 縮める = String(e.t || '').indexOf('〜') >= 0;
        const F = e.f ? '<b class="chip-f">F</b>' : '';
        h += `<button type="button" tabindex="-1" class="shift-chip${e.cls ? ` ${e.cls}` : ''}"${縮める ? ' style="container-type:inline-size;"' : ''}>`
          + (e.t ? `<span class="chip-time" style="${shiftChipTimeStyle(縮める)}">${e.t}</span><span class="chip-name" style="display:block;">${e.n}${F}</span>`
            : `${e.n}${F}`)
          + '</button>';
      });
      for (let k = 0; k < (cell.short || 0); k += 1) h += '<button type="button" tabindex="-1" class="shift-short">＋</button>';
      // ★本物と同じく、持ち場ごとに出します（→ shiftRestByLane）
      const wish = cell.wish || 0;
      h += `<button type="button" tabindex="-1" class="shift-add${wish ? ' has-wish' : ''}">${wish ? `＋${wish}` : '＋'}</button></td>`;
    }));
    h += '</tr>';
  });
  h += '<tr><th class="shift-grid__slot shift-grid__slot--memo">メモ</th>';
  days.forEach((d) => {
    h += `<td class="shift-grid__memo" colspan="${SHIFT_LANES.length}"><span class="shift-memo" style="display:block;min-height:1.6em;">${d.memo || ''}</span></td>`;
  });
  h += '</tr>';
  if (o.help) {
    h += '<tr><th class="shift-grid__slot shift-grid__slot--memo">ヘルプ</th>';
    days.forEach((d) => {
      h += `<td class="shift-grid__memo" colspan="${SHIFT_LANES.length}">`;
      if (d.helpTags) h += `<div class="memo-tags">${d.helpTags}</div>`;
      h += '<div class="patty-box"><button type="button" tabindex="-1" class="shift-patty">ヘルプ要請</button>'
        + '<button type="button" tabindex="-1" class="shift-patty">人員過多</button></div>'
        + '<div class="patty-box"><button type="button" tabindex="-1" class="shift-patty">ヘルプに出す</button></div></td>';
    });
    h += '</tr>';
  }
  return `${h}</table></div>`;
}
/** 表の上の札（ヘルプ要請など）の見本 */
function shiftGuideTag(t, color) {
  return `<button type="button" tabindex="-1" class="memo-tag is-on" style="border-color:${color};color:${color};`
    + `background:color-mix(in srgb, ${color} 12%, transparent);">${t}</button>`;
}

/** 小窓の見本 */
function shiftGuidePanel(title, inner) {
  return '<div class="modal__panel" style="box-shadow:none;max-height:none;margin:0 auto;">'
    + `<h2 class="modal__title">${title}</h2>${inner}</div>`;
}

/**
 * 形ごとの中身
 * ★枠の名前・時刻は、その形の一番目の店舗の設定から取ります（同じ形の店舗は同じ枠です）
 */
function shiftGuideHtml(kind) {
  const 店 = shiftGuideStores(kind);
  const rep = 店[0];
  if (!rep) return '';
  const 店名 = 店.map((id) => (getStore(id) || {}).name || id).join('・');
  const slots = shiftSlotsOf(rep);
  const 名 = (id) => shiftGuideEsc((slots.find((s) => s.id === id) || {}).name || id);
  const 最後 = slots[slots.length - 1];
  const ヘルプ = 店.some((id) => SHIFT_HELP_STORES.includes(id));
  const yoru = kind === 'yoru';
  const range = kind === 'range';
  const out = [];
  let n = 0;
  const 次 = () => { n += 1; return n; };

  /* ---- はじめに ---- */
  // ★番号は申請で配ります。LINE で番号を送る説明は書きません
  //   （2026-09-24、ko-dai さん「今番号をLINEで送る人はいません。今後登録する人は全て申請を出します」）
  out.push(shiftGuideP(`<b>${店名}</b>のシフトの作り方です。上から順に進めれば、アルバイトの登録から確定まで終わります。`
    + '画面の絵は見本です（名前は作り物です）。'));
  out.push(shiftGuideOl([
    'アルバイトに<b>提出ページ</b>（QR コード・URL）を渡す',
    'アルバイトが提出ページで<b>番号を申請</b>し、お店が<b>承認</b>する（名簿に入り、番号は本人のスマホに入ります）',
    '<b>シフト募集を始める</b>（提出の期限を決める）→ LINE で知らせる',
    'アルバイトが<b>提出ページ</b>から希望を出す',
    '集まった希望を<b>取り込んで</b>、表を<b>組む</b>'
      + (ヘルプ ? '（足りない日は、他の店舗とヘルプを出し合う）' : ''),
    '足りない日を LINE で募る',
    '<b>シフトを確定する</b> → LINE で知らせる・印刷する',
  ]));
  out.push(shiftGuideWarn('★シフトの画面は<b>2つ</b>あります。<b>お店が組む画面</b>（この画面）と、'
    + '<b>アルバイトが希望を出す提出ページ</b>（アルバイトのスマホ）です。アルバイトはこのアプリを使いません。'));

  /* ---- 1 提出ページを渡す ---- */
  out.push(shiftGuideH(次(), '提出ページを、アルバイトに渡す'));
  out.push(shiftGuideP('店舗名の横の<b>「QR・URL」</b>を押すと、提出ページの QR コードと URL が出ます。'
    + 'その場で読み取ってもらうか、<b>「URLをコピー」</b>で LINE に貼って送ります。URL は全員同じです（誰の希望かは番号で決まります）。'));
  out.push(shiftGuideUl([
    'アルバイトには、提出ページを<b>ホーム画面に置いてもらう</b>のがおすすめです（番号を覚えたままになります）',
  ]));

  /* ---- 2 番号の申請（アルバイトのスマホ） ---- */
  out.push(shiftGuideH(次(), 'アルバイトが番号を申請する（アルバイトのスマホ）'));
  out.push(shiftGuideOl([
    '提出ページを開き、<b>「番号をまだ持っていない」</b>を押します',
    '<b>お店</b>（入っているお店を全部）を選び、<b>名前</b>と<b>持ち場</b>を入れて<b>「申請する」</b>',
    // ★申請したことを店長に伝えてもらう手順は、なくしました（2026-09-28、ko-dai さんの指示）
  ]));
  out.push(shiftGuideShot(
    '<div class="card" style="margin:0;max-width:360px;">'
      + '<h2 class="card__title">番号の申請</h2>'
      + '<div class="field"><span class="field__label">お店（入っているお店を全部選んでください）</span>'
      + '<div style="display:flex;flex-wrap:wrap;gap:6px;">'
      + SHIFT_STORES.map((id) => `<span style="flex:1 1 30%;text-align:center;border-radius:9px;padding:8px 2px;font-size:12px;font-weight:700;`
        + `${id === rep ? 'border:1px solid var(--store);background:var(--store);color:#fff;' : 'border:1px solid var(--line);background:var(--surface-2);color:var(--text-weak);'}">`
        + `${shiftGuideEsc((getStore(id) || {}).name || id)}</span>`).join('')
      + '</div></div>'
      + '<div class="field"><span class="field__label">名前</span><span class="field__input" style="display:block;">Dさん</span></div>'
      + `<div class="field"><span class="field__label">持ち場</span>${shiftGuideSel('ホール')}</div>`
      + shiftGuideB('申請する', 'btn--primary btn--wide')
      + '</div>',
    '提出ページの申請の見本です。お店はいくつでも選べます（選んだお店ごとに申請が届きます）'));

  /* ---- 3 承認して名簿に入れる ---- */
  out.push(shiftGuideH(次(), '申請を承認して、名簿に入れる'));
  out.push(shiftGuideOl([
    '申請が届くと、この画面の一番上「シフトに入る人」に<b>「番号の申請が◯件あります」</b>と出ます。<b>「名前と番号を出す」</b>を押します',
    '「番号の申請」の欄で、本人だと確かめて<b>「承認」</b>',
    '名簿に入れる名前を確かめて（ひらがなを漢字に、などはここで直せます）<b>「この名前で承認」</b>',
    '名簿に入り、<b>番号がその人のスマホに自動で入ります</b>。その人の画面に番号が1度出るので、控えてもらいます',
    '知らない人の申請は<b>「断る」</b>',
  ]));
  out.push(shiftGuideShot(
    '<div class="card" style="margin:0;">'
      + '<h3 class="card__sub">番号の申請</h3>'
      + '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 0;border-top:1px solid var(--line);">'
      + '<b>Dさん</b><span style="font-size:12px;color:var(--text-sub);">10/1 20:30 申請・ホール</span>'
      + `${shiftGuideB('承認', 'btn--small btn--primary')}${shiftGuideB('断る', 'btn--small')}</div>`
      + '<h3 class="card__sub" style="margin-top:12px;">名簿（承認した人）</h3>'
      + ['Aさん', 'Bさん'].map((nm, i) => '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 0;border-bottom:1px solid var(--line);">'
        + `<b>${nm}</b>`
        + '<span style="display:inline-flex;gap:4px;">'
        + `<span style="border-radius:7px;font-size:12px;font-weight:700;padding:7px 11px;${i === 0 ? 'border:1px solid var(--store);background:var(--store);color:#fff;' : 'border:1px solid var(--line);background:var(--surface-2);color:var(--text-weak);'}">キッチン</span>`
        + `<span style="border-radius:7px;font-size:12px;font-weight:700;padding:7px 11px;${i === 1 ? 'border:1px solid var(--store);background:var(--store);color:#fff;' : 'border:1px solid var(--line);background:var(--surface-2);color:var(--text-weak);'}">ホール</span></span>`
        + `${shiftGuideB('名前を直す', 'btn--small')}</div>`).join('')
      + '</div>',
    '番号の申請と名簿の見本です（名簿の行は、使うボタンだけ描いています）'));
  out.push(shiftGuideUl([
    '名前の右の<b>「キッチン」「ホール」</b>は、その人の普段の持ち場です（はじめは申請で選んだ持ち場）。希望を取り込むと、この持ち場に入ります',
    '名前だけを直すとき（ひらがなを漢字に など）は、その人の行の<b>「名前を直す」</b>を使います（番号は変わりません）。'
      + '大きな枠の名前を書き換えると、番号が新しくなり、前の番号では入れなくなります',
    '2つの店舗で働く人は、申請のときに<b>両方のお店を選んで</b>もらい、それぞれのお店で承認します（番号は1つのままです）。'
      + 'あとから足すときは、名簿の<b>「他店舗にも所属」</b>で店舗を選びます',
    '<b>番号は本人だけのもの</b>です。他の人に見せないでください（番号を知っていれば、その人として出せてしまいます）',
    '<b>「見本（テスト用）を作る」</b>→「アルバイトの画面を見る」で、アルバイトと同じ提出ページを見られます',
  ]));

  /* ---- 4 募集 ---- */
  out.push(shiftGuideH(次(), '期間を選んで、シフト募集を始める'));
  out.push(shiftGuideOl([
    '表の上の<b>‹ ›</b> で、組みたい半月（例：10/1〜10/15）にします。<b>「今期」</b>でいまの半月に戻ります',
    '<b>「シフト募集を始める」</b>を押します',
    // ★仕込み・営業の4店舗は、何か月分かをまとめて募集できます（2026-11-19、ko-dai さんの指示 → 「何か月分をまとめて募集する」）
    ...(kind === 'yoru' ? ['1か月分をまとめて募集するときは、<b>「募集する期間」</b>で「1か月」を選びます'
      + '（1日から開いていれば月末まで＝例：12/1〜12/31、16日から開いていれば次の月の15日まで＝例：11/16〜12/15）。'
      + 'アルバイトは期間の全部の日を1回で出し、確定と「提出を一時的に再開する」も期間の全部にかかります'] : []),
    '<b>提出の期限</b>（この日までに出してもらう日）を選んで<b>「始める」</b>',
  ]));
  out.push(shiftGuideShot(shiftGuidePanel('シフト募集を始める',
    '<p class="doer__item">2026年 10/1〜10/15 の募集</p>'
      + '<div class="field"><span class="field__label">提出の期限（この日までに出してもらいます）</span>'
      + '<span class="field__input" style="display:block;">2026/09/28</span></div>'
      + '<p class="modal__note">みんなの提出ページに、この期間と期限が出るようになります。</p>'
      + `<div class="modal__actions modal__actions--confirm">${shiftGuideB('やめる')}${shiftGuideB('始める', 'btn--primary')}</div>`)));
  out.push(shiftGuideP('始めると、表の上が<b>「募集中」</b>になり、<b>「シフト募集をLINEにコピー」</b>が出ます。'
    + '押して、お店の LINE グループに貼り付けて送ってください（文はマネージで店舗ごとに直せます）。'));
  out.push(shiftGuideShot(
    '<div class="shift-top" style="margin:0;"><div class="shift-top__line"><span class="shift-phase shift-phase--open">募集中</span>'
      + '<span class="shift-top__count">提出 0 / 5人</span></div>'
      + `<div class="shift-top__acts">${shiftGuideB('シフト募集をLINEにコピー')}</div></div>`
      + shiftGuideLine('10月前半のシフト提出をお願いします！\n期限は9月28日（月）までです！'),
    'コピーした文を LINE に貼った見本です'));
  out.push(shiftGuideUl([
    // ★4店舗は半月か1か月で募集します（2026-11-19 → 「何か月分をまとめて募集する」）。「1つの半月だけ」とは書きません
    kind === 'yoru'
      ? '募集できるのは、店舗ごとに<b>1つの期間だけ</b>です（半月か1か月）。次の募集を始めると、前の募集は締め切られます'
      : '募集できるのは、店舗ごとに<b>1つの半月だけ</b>です。次の半月の募集を始めると、前の半月は締め切られます',
    // ★2026-11-02、ko-dai さんの指示（期限の次の日の 0:00 から出せない・一時的に再開できる）
    '<b>提出の期限の日のうちは</b>出せます。<b>次の日の0時から</b>、提出ページで出せなくなります（表の上が<b>「締め切りました」</b>になります）',
    '出し忘れた人がいたら<b>「提出を一時的に再開する」</b>を押すと、<b>その日の24時まで</b>出せるようになります。'
      + '早く締めたいときは<b>「再開を終える（いま締め切る）」</b>',
  ]));

  /* ---- 5 アルバイトの提出 ---- */
  out.push(shiftGuideH(次(), 'アルバイトが希望を出す（アルバイトのスマホ）'));
  const 提出の手順 = ['提出ページを開きます。承認された人は番号が入っているので、そのまま希望を出す画面になります'
    + '（ホーム画面のアイコンや別のスマホで番号を聞かれたら、控えた<b>番号</b>を入れて「進む」）'];
  if (yoru) {
    提出の手順.push(`出られる日に<b>「${名('open')}」</b>か<b>「${名('dinner')}」</b>を押します（${名('open')}を押すと、そのまま${名('dinner')}も入ります）`);
    // ★2026-10-29 から、提出ページの営業は時刻のボタン（js/config.js の shiftSubmitTimes。組む画面の時刻とは別）。並びは設定から作ります
    //   ★端末に古い js/config.js が残っていても転ばないように、関数があるかを先に見ます
    const 提出の時刻 = (typeof shiftSubmitTimes === 'function' && shiftSubmitTimes(店[0], 'dinner')) || [];
    提出の手順.push(提出の時刻.length > 1
      ? `<b>${名('dinner')} は何時から？</b>と出たら、<b>入れる時刻を押します</b>（${shiftTimeText(提出の時刻[0])}〜${shiftTimeText(提出の時刻[提出の時刻.length - 1])} の`
        + `${Math.round((Number(提出の時刻[1]) - Number(提出の時刻[0])) * 60)}分おき）。選ばないまま出そうとすると止まります`
      : '<b>何時から入れるか</b>を、<b>時</b>と<b>分</b>のプルダウンで選びます。選ばないまま出そうとすると止まります');
  } else if (range) {
    提出の手順.push('入れる日の<b>出勤</b>と<b>退勤</b>を、<b>時</b>と<b>分</b>のプルダウンで選びます（出勤が「—」の日は入れない日）');
  } else {
    提出の手順.push(`出られる日に<b>「${名('open')}」「F」「${名('lunch')}」「${名('dinner')}」</b>のどれかを押します（F は${名('lunch')}から${名('dinner')}まで通し）`);
    提出の手順.push(`「◯◯ は何時から？」と出たら、入れる時刻を押します。${名('open')}を押した人には「${名('open')}のあとは？」（${名('lunch')}だけか F か）も出ます`);
  }
  // ★提出ページのボタンは「提出する」です（shift/index.html の #send。2026-09-25 まで「出す」と書きまちがえていた）
  提出の手順.push('日ごとの<b>連絡</b>（例：20時まで）も書けます。最後に一番下の<b>「提出する」</b>');
  提出の手順.push('提出の期限の日の24時までは、何度でも出し直せます');
  out.push(shiftGuideOl(提出の手順));
  const 日のカード = (() => {
    const 箱 = 'style="border:1px solid var(--line);border-radius:12px;padding:10px 12px;background:var(--surface);margin-bottom:10px;"';
    const 枠ボタン = (t, on, color) => `<span style="flex:1 1 0;text-align:center;border-radius:9px;padding:10px 2px;font-size:13px;font-weight:700;`
      + `${on ? `background:${color || 'var(--pick)'};border:1px solid ${color || 'var(--pick)'};color:#fff;` : 'background:var(--surface-2);border:1px solid var(--line);color:var(--text-weak);'}">${t}</span>`;
    if (range) {
      return `<div ${箱}><b>10/5（月）</b>`
        + `<div style="display:flex;align-items:center;gap:10px;margin-top:8px;"><span style="flex:0 0 2.6em;font-size:13px;color:var(--text-sub);">出勤</span>${shiftGuideWheel('11時', '00分')}</div>`
        + `<div style="display:flex;align-items:center;gap:10px;margin-top:8px;"><span style="flex:0 0 2.6em;font-size:13px;color:var(--text-sub);">退勤</span>${shiftGuideWheel('17時', '00分')}</div></div>`;
    }
    if (yoru) {
      // ★提出ページの営業は、時刻のボタン（2026-10-29 → shiftSubmitTimes）。見本は頭の5つを並べ、4つ目を押した形にします
      const 並び = ((typeof shiftSubmitTimes === 'function' && shiftSubmitTimes(店[0], 'dinner')) || []).slice(0, 5);
      const 時刻 = 並び.length
        ? 並び.map((t, i) => `<span style="border:1px solid ${i === 3 ? 'var(--pick)' : 'var(--line)'};border-radius:8px;padding:6px 9px;font-size:12.5px;`
          + `${i === 3 ? 'background:var(--pick);color:#fff;' : ''}">${shiftTimeText(t)}</span>`).join('') + '<span style="font-size:12.5px;color:var(--text-sub);">…</span>'
        : shiftGuideWheel('17時', '30分');
      return `<div ${箱}><b>10/5（月）</b><div style="display:flex;gap:6px;margin-top:8px;">${枠ボタン(名('open'), false)}${枠ボタン(名('dinner'), true, 'var(--shift-dinner)')}</div>`
        + `<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:8px;"><span style="font-size:12.5px;font-weight:700;">${名('dinner')} は何時から？</span>${時刻}</div></div>`;
    }
    return `<div ${箱}><b>10/5（月）</b><div style="display:flex;gap:6px;margin-top:8px;">${枠ボタン(名('open'), false)}${枠ボタン('F', false)}`
      + `${枠ボタン(名('lunch'), true, 'var(--shift-lunch)')}${枠ボタン(名('dinner'), false)}</div>`
      + `<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:8px;"><span style="font-size:12.5px;font-weight:700;">${名('lunch')} は何時から？</span>`
      + ['11:00', '11:30', '12:00'].map((t, i) => `<span style="border:1px solid ${i === 0 ? 'var(--pick)' : 'var(--line)'};border-radius:8px;padding:6px 9px;font-size:12.5px;${i === 0 ? 'background:var(--pick);color:#fff;' : ''}">${t}</span>`).join('')
      + '</div></div>';
  })();
  out.push(shiftGuideShot(
    '<div style="max-width:360px;margin:0 auto;">'
      + '<div style="font-size:22px;font-weight:800;margin:0 0 8px;">Aさん <span style="font-size:12px;font-weight:400;color:var(--text-sub);">さんの シフト提出</span></div>'
      + 日のカード
      + `<div><button type="button" tabindex="-1" class="btn btn--primary" style="width:100%;">提出する</button></div></div>`,
    'アルバイトの提出ページの見本です（アルバイトのスマホに出ます）'));

  /* ---- 6 取り込む ---- */
  out.push(shiftGuideH(次(), '集まった希望を見て、表に取り込む'));
  out.push(shiftGuideOl([
    '表の上の<b>「提出 3 / 5人」</b>で、何人出したかが分かります',
    '<b>「提出を見る」</b>で、誰がどの日に出したかを一覧で見られます（出していない人も分かります）。'
      + '一覧のマスを押すと、組む画面と同じ小窓が開き、その人をその日のシフトに入れる・時刻を直す・外す、ができます（出していない日も）',
    '<b>「希望を取り込む」</b>を押すと、出した希望が表に入ります。名簿で決めた持ち場（キッチン／ホール）の列に入ります',
  ]));
  out.push(shiftGuideShot(
    '<div class="shift-top" style="margin:0;"><div class="shift-top__line"><span class="shift-phase shift-phase--open">募集中</span>'
      + '<span class="shift-top__count">提出 3 / 5人</span></div><p class="shift-top__note">3人分を入れました</p>'
      + `<div class="shift-top__acts">${shiftGuideB('提出を見る')}${shiftGuideB('希望を取り込む')}${shiftGuideB('これまでのシフト表')}</div></div>`));
  out.push(shiftGuideUl([
    '取り込んだあとに出してもらった分は、もう一度「希望を取り込む」を押すと足されます（一度入れた人は二重に入りません）',
    'マスの<b>「＋2」</b>は、その日に希望を出していて、まだ表に入っていない人の数です。<b>キッチンとホールに分けて</b>出ます（名簿で決めた持ち場。決めていない人はキッチンに数えます）',
  ]));

  /* ---- 7 組む ---- */
  out.push(shiftGuideH(次(), '表を組む（足す・直す・動かす）'));
  // ★社員側だけで退勤を決める店舗（4店舗）の、退勤の選び先。説明の字は、設定から作ります（数字を書き写しません）
  const 退勤の並び = shiftStaffEnd(rep) ? shiftEndTimes(rep) : [];
  const 退勤の例 = 退勤の並び.includes('22') ? '22:00' : shiftTimeText(退勤の並び[0] || '');
  const 例 = (() => {
    if (yoru) {
      return [
        { label: '10/5（月）', memo: '店長17時〜', cells: {
          open: { k: { people: [{ t: '14:00', n: 'Aさん' }] } },
          // ★退勤を決めた人は「〜22:00」「〜ラスト」が付きます（決めていない Cさん は開始時刻だけ）
          dinner: { k: { people: [{ t: `17:00〜${退勤の例}`, n: 'Aさん' }, { t: `18:00〜${SHIFT_END_LAST_NAME}`, n: 'Bさん' }] }, h: { people: [{ t: '17:00', n: 'Cさん' }], short: 1 } },
        }, helpTags: shiftGuideTag('ヘルプ要請 ホールあと１人（２人中）', 'var(--ng)') },
        { label: '10/6（火）', cells: {
          open: { k: { wish: 2 }, h: { wish: 1 } },
          dinner: { k: { people: [{ t: '17:30', n: 'Dさん' }] }, h: { people: [{ t: '17:00', n: 'Eさん' }] } },
        } },
      ];
    }
    if (range) {
      return [
        { label: '10/5（月）', cells: {
          open: { k: { people: [{ t: '10:30〜15:00', n: 'Aさん' }] } },
          // ★通し（灰色）の人は、ランチの行（ディナー・ラストの行の人は灰色にならない → shiftIsFull）
          lunch: { k: { people: [{ t: '11:30〜22:00', n: 'Dさん', cls: 'is-full' }] }, h: { people: [{ t: '11:00〜17:00', n: 'Bさん' }] } },
          dinner: { k: { people: [{ t: '17:00〜23:00', n: 'Cさん' }] }, h: { short: 1 } },
        } },
        { label: '10/6（火）', cells: { lunch: { k: { wish: 2 }, h: { wish: 1 } }, dinner: { h: { people: [{ t: '18:00〜23:00', n: 'Eさん' }] } },
          last: { h: { people: [{ t: '22:00〜27:00', n: 'Aさん' }] } } } },
      ];
    }
    return [
      { label: '10/5（月）', cells: {
        open: { k: { people: [{ t: '10:30', n: 'Aさん' }] } },
        lunch: { k: { people: [{ t: '11:00', n: 'Bさん', cls: 'is-full', f: true }] }, h: { people: [{ t: '11:30', n: 'Cさん' }] } },
        dinner: { h: { people: [{ t: '17:00', n: 'Dさん' }], short: 1 } },
      } },
      { label: '10/6（火）', cells: { lunch: { k: { wish: 2 }, h: { wish: 1 } }, dinner: { k: { people: [{ t: '17:00', n: 'Eさん', cls: 'is-early' }] } } } },
    ];
  })();
  out.push(shiftGuideShot(shiftGuideGrid(rep, 例, { help: ヘルプ }), '表の見本です（2日分）'));
  const 組む手順 = [
    '<b>マスの「＋」</b>を押すと、そのマスに入れる人を選べます。名前を押すと入ります',
    range ? '入れる前に<b>出勤時刻</b>（と退勤時刻）を<b>時</b>と<b>分</b>で選べます。選ばなければ、その人が出した時刻で入ります。<b>出勤時刻で、入る行が決まります</b>'
      + (shiftLastFrom(店[0]) !== null ? `（${shiftTimeText(shiftTimeKey(shiftLastFrom(店[0])))}以降の出勤は「${名('last')}」の行）` : '')
      : (yoru ? '入れる前に<b>開始時刻</b>を<b>時</b>と<b>分</b>で選べます。選ばなければ、その人が出した時刻で入ります'
        : '入れる前に<b>開始時刻</b>を押して選べます。選ばなければ、その人が出した時刻で入ります'),
    // ★退勤は社員側だけで決めます（2026-10-08、ko-dai さんの指示）。アルバイトの出し方は変わりません
    退勤の並び.length ? `<b>退勤時刻</b>も決められます（${shiftTimeText(退勤の並び[0])}〜${shiftTimeText(退勤の並び[退勤の並び.length - 1])} の${Math.round(Number(shiftStaffEnd(rep).step) * 60)}分おき`
      + (shiftEndHasLast(rep) ? `と、時の並びの一番下の<b>「${SHIFT_END_LAST_NAME}」</b>` : '') + '）。'
      + `決めると、名前の上に <b>17:00〜${退勤の例}</b>${shiftEndHasLast(rep) ? ` や <b>18:00〜${SHIFT_END_LAST_NAME}</b>` : ''} のように出て、アルバイトの提出ページの決まったシフト表にも、同じ字で出ます。`
      + '決めなければ、今までどおり開始時刻だけです。<b>アルバイトの希望の出し方は変わりません</b>（退勤は、お店が決めます）' : '',
    // ★「早上がり」を使わない店舗（4店舗と popo）の形には、「早上がり」を書きません
    //   （2026-09-25・10-09、ko-dai さんの指示。店舗は js/config.js の shiftUsesEarly で決めます）
    !shiftUsesEarly(rep) ? '<b>入っている名前を押す</b>と、時刻・持ち場を直したり、<b>「この人を外す」</b>で外したりできます'
      : '<b>入っている名前を押す</b>と、時刻・持ち場を直したり、<b>「早上がり」</b>にしたり、<b>「この人を外す」</b>で外したりできます',
    '名前を<b>長押ししてつまむ</b>と、別のマス（別の日・別の枠）へ動かせます',
    // ★名前の前の数（2026-10-22）。組み替えるたびに変わります
    '名前の前の <b>4/7</b> は、この半月に<b>シフトに入れた日数／希望を出した日数</b>です（7日出して4日入っている）。入れたり外したりすると、その場で変わります',
    '人が足りないマスには、「＋」の小窓の<b>「あと何人欲しいか」</b>で人数を入れます。<b>赤い「＋」</b>が付き、人を入れると消えます',
    '<b>メモ</b>の行には、その日の連絡（社員の動きなど）を書けます',
  ];
  // 退勤を決めない店舗では、上の退勤の行が空なので、手順から外します
  for (let i = 組む手順.length - 1; i >= 0; i -= 1) if (!組む手順[i]) 組む手順.splice(i, 1);
  if (kind === 'hiru') 組む手順.push(`<b>F</b>（通し）は名前のうしろに「F」が付きます。${名('open')}や${名('lunch')}の人を押すと、ランチだけか F かを変えられます。`
    + `F の人を${名('dinner')}の行へ動かすと、F は自動で外れます`);
  if (range) 組む手順.push('灰色の人は通し（ランチからディナーまで）です。時刻から自動で決まります。'
    + `${名('dinner')}${shiftLastFrom(店[0]) !== null ? `・${名('last')}` : ''}の行に入れた人は、灰色になりません`);
  out.push(shiftGuideOl(組む手順));
  out.push(shiftGuideShot(shiftGuidePanel('入る人を選ぶ',
    `<p class="doer__item">10/5（月） ${shiftGuideEsc(最後.name)} ・ ホール</p>`
      + '<div class="field"><span class="field__label">持ち場</span><div class="seg"><span class="seg__btn">キッチン</span><span class="seg__btn is-on">ホール</span></div></div>'
      + `<div class="field"><span class="field__label">${range ? '出勤時刻' : '開始時刻'}（選ばなければ、その人の希望どおりに入ります）</span>`
      + `${yoru || range ? shiftGuideWheel(range ? '18時' : '17時', '00分') : '<div class="seg seg--wrap"><span class="seg__btn">17:00</span><span class="seg__btn">17:30</span><span class="seg__btn">18:00</span></div>'}</div>`
      + (退勤の並び.length ? `<div class="field"><span class="field__label">退勤時刻（決めなければ、開始時刻だけが出ます）</span>${shiftGuideWheel(`${退勤の例.split(':')[0]}時`, `${退勤の例.split(':')[1]}分`)}</div>` : '')
      + '<div class="field"><span class="field__label">あと何人欲しいか（その人数だけ赤く出ます）</span>'
      + `<span style="display:inline-flex;gap:8px;align-items:center;"><span class="field__input" style="display:inline-block;width:5em;text-align:center;">1</span>${shiftGuideB('決める')}</span></div>`
      + `<div style="display:flex;gap:6px;flex-wrap:wrap;">${shiftGuideB('Cさん')}${shiftGuideB('Eさん')}</div>`),
    '「＋」を押したときの小窓の見本です'));

  /* ---- 8 ヘルプ（4店舗だけ） ---- */
  if (ヘルプ) {
    out.push(shiftGuideH(次(), '他の店舗とヘルプを出し合う'));
    out.push(shiftGuideP(`<b>${SHIFT_HELP_STORES.map((id) => (getStore(id) || {}).name || id).join('・')}</b>の4店舗は、表の一番下の<b>「ヘルプ」</b>の行で、人を貸し借りできます。`));
    out.push(shiftGuideUl([
      '<b>ヘルプ要請</b>（人が欲しい日）… キッチンかホールかを選び、<b>あと何人欲しいか</b>を入れて「決める」。'
        + 'その日に人が入ると（手で足す・他の店舗から来る）、<b>入った人数だけ自動で減り、そろうと消えます</b>',
      '<b>人員過多</b>（人が余る日）… キッチンかホールかを選び、<b>何人出せるか</b>を入れて「決める」',
      '<b>ヘルプに出す</b>… 自分の店舗の人を、他の店舗へ手伝いに出します。誰を・どの店舗に・キッチンかホールか・どの枠か・何時からを選んで「決める」。'
        + '<b>向こうの店舗の表に、そのまま入ります</b>（名前のうしろに送り元の店舗が付きます）',
      '出したものは、ボタンの上に札で並びます。札を押すと直せます（0人で取り消し）',
      '表の上の<b>「ヘルプ要請・人員過多を見る」</b>で、<b>4店舗が出しているもの</b>（自分の店舗の分も）を日付ごとに見られます。'
        + '<b>出るのは、表で開いている期間（半月、1か月で募集しているなら1か月）の分だけ</b>です。出ていると件数が付きます',
    ]));
    out.push(shiftGuideShot(shiftGuidePanel('ヘルプ要請・人員過多を見る',
      '<p class="modal__note">4店舗が出しているものです（10/1〜10/15 のうち、今日から先。この店の分も出ます）。</p>'
        + '<p style="margin:10px 0 4px;font-weight:700;">10/5（月）</p>'
        + [['炭まろ', 'ヘルプ要請', 'var(--ng)', 'ホール あと１人（２人中）', true], ['ちゃこる', '人員過多', 'var(--ok)', 'キッチン １人', false]]
          .map(([s, k, c, t, me]) => '<div style="display:flex;gap:10px;align-items:baseline;padding:5px 2px;border-bottom:1px solid var(--line);">'
            + `<span style="flex:0 0 7em;font-weight:700;">${s}${me ? '<span style="display:block;font-size:11px;font-weight:400;color:var(--text-sub);">この店</span>' : ''}</span>`
            + `<span style="flex:0 0 5.5em;font-weight:700;color:${c};">${k}</span><span>${t}</span></div>`).join('')),
      '「ヘルプ要請・人員過多を見る」の見本です（炭まろで開いたとき）'));
  }

  /* ---- 足りない日を LINE で ---- */
  out.push(shiftGuideH(次(), '足りない日を、LINE で募る'));
  out.push(shiftGuideP('赤い「＋」（人が足りないマス）がある日があると、表の上に<b>「足りない日をLINEにコピー（◯日分）」</b>が出ます。'
    + '押して LINE に貼ると、足りない日と人数が入った文になります。人を入れて赤い「＋」が消えれば、文からも消えます。'));
  out.push(shiftGuideShot(
    `<div class="shift-top__acts" style="margin:0;">${shiftGuideB('足りない日をLINEにコピー（2日分）')}</div>`
      + shiftGuideLine(`10/5(月)${最後.name}１人\n10/8(木)${最後.name}２人\n\n少しでも入れる人いたらお願いします！`)));

  /* ---- 確定 ---- */
  out.push(shiftGuideH(次(), 'シフトを確定して、知らせる'));
  out.push(shiftGuideOl([
    '表ができたら、表の下の<b>「シフトを確定する」</b>を押し、確かめて<b>「確定する」</b>',
    '確定すると、<b>アルバイトの提出ページに、決まったシフト表が出ます</b>（希望の受け付けは終わります）',
    '<b>「シフト確定をLINEにコピー」</b>を押して、LINE グループに貼って知らせます',
    '紙に貼るときは<b>「印刷」</b>、画像やファイルで送るときは<b>「PDFで保存」「JPEGで保存」</b>'
      + (range ? '（popo は A4 横 2枚に分かれます）' : ''),
  ]));
  out.push(shiftGuideShot(
    `<div style="display:flex;gap:8px;flex-wrap:wrap;">${shiftGuideB('シフトを確定する', 'btn--primary')}</div>`
      + `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">${shiftGuideB('印刷')}${shiftGuideB('PDFで保存')}${shiftGuideB('JPEGで保存')}</div>`
      + shiftGuideLine(`シフト確定しました！\n各自確認をお願いします！\n\n10/8(木)${最後.name}１人\n出れる人がいたら連絡ください！`)));
  out.push(shiftGuideUl([
    '確定したあとも、表は直せます。直した分は、アルバイトの画面にもそのまま出ます',
    '確定を取り消して希望を集め直すときは<b>「募集をやり直す」</b>',
    '前の半月の表は<b>「これまでのシフト表」</b>で見られます',
    // ★「今日のシフト」（2026-10-11、ko-dai さんの指示）。この窓を開くボタンのすぐ下にあります
    //   2026-11-02 から、前の日・次の日へ動けます（→ 今日のシフトの節の shiftTodayShowDay）
    '今日入っている人は、この窓を開いたボタンのすぐ下の<b>「今日のシフト」</b>で見られます。<b>「‹ 前の日」</b><b>「次の日 ›」</b>で、前後の日にも動けます',
  ]));

  // ★行き先は、ワークスの使い方の6章（シフト）へ直に。マインの「使い方を見る」はマインの使い方（help/mine/）へ行き、
  //   そこに組む手順はないため（2026-09-24、マニュアルの指摘）。この窓はワークスでもマインでも開きます
  const 本 = `${typeof ASSET_BASE !== 'undefined' ? ASSET_BASE : ''}help/index.html#s6`;
  out.push(`<p class="modal__note" style="margin:20px 0 6px;">もっと詳しい説明は、<a href="${本}" target="_blank" rel="noopener">`
    + 'ワークスの使い方の6章（シフト）</a>にあります。</p>');
  return out.join('');
}

/**
 * ラストの行（popo）の色と、印刷のときの行の高さ
 *
 * ★css/style.css は本部のファイルなので、足す分は**ここから1回だけ**差し込みます（2026-10-08）。
 *   立ち上げ・ランチ・ディナーの色（`--shift-open` など）と同じ書き方にそろえてあります。
 *   ★マスの塗り（`td[data-slot="last"]`）は、style.css の3つと同じ**一番弱い書き方**です。
 *     マスに直に色を書く（style 属性）と、落とし先の青（`.shift-cell.is-drop`）などの状態の色を消します
 *     （style.css の「土台は一番弱く」の説明のとおり）。
 * ★印刷の行の高さは、style.css が「3〜5行目」と行の番号で決めています。ラストは6行目なので、
 *   行に印（`is-row-last`）を付けて、ここで高さを渡します（→ shiftSheetTable）。
 */
function shiftExtraStyle() {
  if (document.getElementById('shiftExtraStyle')) return;
  const st = document.createElement('style');
  st.id = 'shiftExtraStyle';
  st.textContent = ':root{--shift-last:#1f7a8c}'
    + '@media (prefers-color-scheme: dark){:root{--shift-last:#6cc4d6}}'
    + ':root[data-theme="dark"]{--shift-last:#6cc4d6}'
    + '.shift-grid__slot--last{color:var(--shift-last)}'
    + '.shift-grid tr > th.shift-grid__slot.shift-grid__slot--last{background:color-mix(in srgb, var(--shift-last) 24%, var(--surface-2))}'
    + 'td[data-slot="last"]{background:color-mix(in srgb, var(--shift-last) 12%, var(--surface))}'
    + '.wish-chip--last{background:var(--shift-last)}'
    + '.wish-chip--last.is-yet{color:var(--shift-last)}'
    + 'body.print-shift .shift-sheet tr.is-row-last td{height:var(--row-last, 10mm)}'
    // ★紙の1人分の組み方：時刻の段の行送り1・名前の段の行送り1.1・下の空き0（＝名前の大きさの2.1倍）。
    //   js/shift-sheet.js の SHIFT_ROW_EM と**同じ数**です。行の高さはこの数で決めているので、
    //   css/style.css（本部のファイル）の指定が変わっても紙からはみ出さないよう、紙のときだけここで決め直します。
    //   メモは 6pt・行送り1.3（SHIFT_MEMO_PT・SHIFT_MEMO_LINE_MM と同じ）。長いメモは、どこででも折り返して全文出します
    + '@media print{'
    // ★紙の下の、見えない空きを消します。画面用の下の空き（body の padding-bottom 16px＝4.2mm。日付の帯の分）と、
    //   最後の表の下の空き（3mm）が紙にも付いていて、紙の高さ 204mm のうち約7mmを使っていました。
    //   そのため「8mm 残している」つもりの余裕が 1〜3mm しかなく、メモが少し長いだけで紙がもう1枚出ていました
    + 'body.print-shift{padding:0 !important;margin:0 !important}'
    + 'body.print-shift .shift-sheet:last-child{margin-bottom:0 !important}'
    // 2枚目の見出し（popo）は、1枚目の見出しと同じ高さにします（画面用の空き14pxのままだと、2枚目だけ2mm下がります）
    + 'body.print-shift .shift-sheet__page{margin:0 0 2mm !important;font-size:12pt !important;line-height:1.55 !important}'
    + 'body.print-shift .shift-sheet__name{margin-bottom:0}'
    + 'body.print-shift .shift-sheet__at{line-height:1}'
    + 'body.print-shift .shift-sheet__who{line-height:1.1}'
    + 'body.print-shift .shift-sheet td.shift-sheet__memo{font-size:6pt;line-height:1.3;white-space:normal;overflow-wrap:anywhere;word-break:break-all}'
    + '}';
  document.head.appendChild(st);
}

function renderShift() {
  shiftExtraStyle();
  // ★名簿（シフトに入る人）は全店舗に出します。シフトを組むところは
  //   SHIFT_STORES の店舗だけです。組まない店舗では、名簿だけを出して
  //   あとは隠します（空の表を見せても、できることがないためです）
  const 組む = shiftBuilds(state.storeId);
  renderShiftRoster(組む);
  // 「今日のシフト」の小窓を開いていたら、届いた記録で描き直します
  shiftTodayRefresh();
  // 「提出を見る」を開いていたら、入れた・外した・届いた記録で描き直します（2026-10-22）
  shiftWishRefresh();
  [...el.viewShift.children].forEach((c) => {
    if (c.id === 'shiftRoster') return;
    c.classList.toggle('is-hidden', !組む);
  });
  if (!組む) return;

  el.shiftNavMain.textContent = `${shiftRangeLabel(state.y, state.m, shiftHalf)}`;
  el.shiftNavSub.textContent = `${state.y}年${state.m}月 ${shiftHalf === 1 ? '前半' : '後半'}`;

  const rec = shiftRec();
  const names = shiftBuildNames(state.storeId);
  const wishes = shiftWishes(rec);
  const sent = wishes.filter((w) => w.sentAt).length;
  const phase = shiftPhaseOf(rec);

  /* -------- 募集の状態 -------- */
  // ★期限を過ぎた募集中は「締め切りました」（提出ページで出せません。2026-11-02）。札の色は「まだ」と同じ灰色
  const 締め切り = shiftLateOf(rec);
  const 再開した日 = phase === SHIFT_OPEN && !締め切り ? shiftReopenOf(rec) : '';
  const 再開中 = !!再開した日 && shiftCalToday() > shiftDueOf(rec);
  el.shiftPhase.textContent = 締め切り ? '締め切りました' : 再開中 ? '再開中' : shiftPhaseText(phase);
  el.shiftPhase.className = 'shift-phase shift-phase--' + (締め切り ? 'yet' : (phase || 'yet'));
  el.shiftOpenBtn.classList.toggle('is-hidden', phase === SHIFT_OPEN);
  el.shiftOpenBtn.textContent = phase === SHIFT_BUILT ? '募集をやり直す' : 'シフト募集を始める';
  // 確定は、募集をはじめてからでないと押せません
  el.shiftBuildBtn.disabled = phase !== SHIFT_OPEN;
  // ★「確定済み」は漢字（2026-09-25、ko-dai さんの指示）
  el.shiftBuildBtn.textContent = phase === SHIFT_BUILT
    ? 'このシフトは確定済みです'
    : 'シフトを確定する';

  el.shiftWishCount.textContent = names.length ? `提出 ${sent} / ${names.length}人` : '名簿が未登録';
  if (!names.length) {
    el.shiftWishNote.textContent = 'マネージの「シフトに入る人」で登録してください';
  } else if (!phase) {
    el.shiftWishNote.textContent = '募集をはじめると、みんなの提出ページに出ます';
  } else if (!sent) {
    el.shiftWishNote.textContent = 'まだ誰も出していません';
  } else {
    const yet = names.filter((n) => !wishes.some((w) => w.name === n && w.sentAt));
    el.shiftWishNote.textContent = yet.length ? `まだの人：${yet.join('・')}` : '全員そろいました';
  }
  // 募集中は、決めた期限も添えます
  const due = shiftDueOf(rec);
  if (phase === SHIFT_OPEN && due) {
    el.shiftWishNote.textContent += `　／　提出 ${shiftDueLabel(due, DOW)}`
      + (再開中 ? '（いまは再開中。今日の24時まで出せます）'
        : 締め切り ? '（期限を過ぎたので、いまは出せません）' : '');
  }
  // ★まとめて募集した期間（2026-11-19）。この半月がどの期間の一部かを添えます（確定・再開は期間の全部にかかるため）
  const まとめた期間 = phase ? shiftSpanOf(rec, state.y, state.m, shiftHalf) : null;
  if (まとめた期間) {
    el.shiftWishNote.textContent += `　／　${shiftSpanLabel(まとめた期間.from, まとめた期間.to)} をまとめて`
      + (phase === SHIFT_OPEN ? '募集しています' : '確定しました');
  }
  shiftReopenSync(rec);

  // ★順番が大事です。**幅を先に測ってから、中身を消します。**
  //
  //   この表はページの高さの8割以上（実測 4183px のうち 3562px）を占めます。
  //   中身を消したあとに clientWidth を読むと、そこで空のまま作り直しが起きて
  //   ページが 621px まで縮み、**ブラウザがスクロール位置を一番上に切り詰めます**。
  //   そのあと表を入れ直しても、位置は戻りません。
  //   同期は60秒ごとに render() を呼ぶので、下を見ているあいだに
  //   何度でも一番上へ飛ばされていました（ワークスでもマインでも同じです）。
  //
  //   クローズや週間掃除で起きなかったのは、消す中身がページの高さの
  //   大半ではないからです。この画面だけの症状でした。
  const cols = shiftCols(el.shiftDays.clientWidth || window.innerWidth);
  const days = shiftDays(state.y, state.m, shiftHalf);

  // ★組み立ててから、一度に入れかえます。消してから1つずつ足すと、
  //   そのあいだに幅や高さを読む処理が入ったとき、また同じことが起きます
  const できあがり = document.createDocumentFragment();
  // ★決まり文句がまだ登録されていない店舗には、そう出します。
  //   コードから名前を抜いたので、登録するまでボタンは出ません。
  //   黙って消すと「直したのか壊れたのか」が分かりません（2026-09-07）
  if (shiftMemoTagsAsk(state.storeId)) {
    const 知らせ = document.createElement('p');
    知らせ.className = 'shift-said';
    知らせ.textContent = 'メモの決まり文句は、マネージの「メモの決まり文句」で登録します'
      + '（登録するまで、メモ欄の下のボタンは出ません）';
    できあがり.appendChild(知らせ);
  }
  for (let i = 0; i < days.length; i += cols) {
    できあがり.appendChild(shiftGridBlock(rec, wishes, days.slice(i, i + cols)));
  }
  el.shiftDays.innerHTML = '';
  el.shiftDays.appendChild(できあがり);

  // 足りない日をLINEに送る文。★表を直せば数も文も変わります
  shiftShortCopyBox(rec);
  // ヘルプ要請・人員過多（4店舗だけ）の「ヘルプ要請・人員過多を見る」
  helpReqBtnSync();
}

/**
 * 日を横に並べた表（今のスプレッドシートと同じ作り）
 *
 *  ・横に SHIFT_COLS 日分
 *  ・1日は持ち場（キッチン／ホール）で2列に分かれます
 *  ・縦は 立ち上げ／ランチ／ディナー、一番下が連絡
 *
 *  縦に1日ずつ並べていたころより、前後の日と見くらべやすくなります。
 *  幅が足りないときは、この表だけが横にスクロールします。
 */
function shiftGridBlock(rec, wishes, days) {
  const wrap = document.createElement('div');
  wrap.className = 'shift-grid-wrap';
  const table = document.createElement('table');
  table.className = 'shift-grid';

  /* 1行目：日付（1日で持ち場の数だけ列を使います） */
  const head = document.createElement('tr');
  head.appendChild(document.createElement('th'));
  days.forEach((s) => {
    const [, m, d] = s.split('-').map(Number);
    const dow = new Date(s.replace(/-/g, '/')).getDay();
    const [yy] = s.split('-').map(Number);
    const th = document.createElement('th');
    th.colSpan = SHIFT_LANES.length;
    // 祝日は日曜と同じ色にします（休みの日と分かるように）
    const holi = isHoliday(yy, m, d);
    th.className = 'shift-grid__date'
      + (dow === 0 || holi ? ' is-sun' : dow === 6 ? ' is-sat' : '');
    th.textContent = shiftDayLabel(s, DOW);
    head.appendChild(th);
  });
  table.appendChild(head);

  /* 2行目：持ち場 */
  const lanes = document.createElement('tr');
  lanes.appendChild(document.createElement('th'));
  days.forEach(() => SHIFT_LANES.forEach((l) => {
    const th = document.createElement('th');
    th.className = 'shift-grid__lane';
    th.textContent = l.name;
    lanes.appendChild(th);
  }));
  table.appendChild(lanes);

  /* 枠ごとの行 */
  shiftSlotsOf(state.storeId).forEach((slot, si) => {
    const tr = document.createElement('tr');
    // ★枠の変わり目に太い線を引きます（立ち上げ｜ランチ｜ディナー）。
    //   線そのものは css/style.css の `.shift-grid tr.is-slot-top`（本部）です。
    //   1つめの枠には付けません。上の「持ち場」の行との境目は、もう付いています
    if (si > 0) tr.className = 'is-slot-top';
    const th = document.createElement('th');
    th.className = `shift-grid__slot shift-grid__slot--${slot.id}`;
    th.textContent = slot.name;
    tr.appendChild(th);

    days.forEach((dateStr) => {
      if (shiftClosedOn(dateStr)) {
        // 定休日は、枠の行をまとめて1つのマスにします
        if (si === 0) {
          const td = document.createElement('td');
          td.className = 'is-closed';
          td.colSpan = SHIFT_LANES.length;
          td.rowSpan = shiftSlotsOf(state.storeId).length;
          td.textContent = '定休日';
          tr.appendChild(td);
        }
        return;
      }
      const day = shiftDayOf(rec, dateStr);
      // まだ入れていない希望の数（持ち場ごと）。その日・その枠で1回だけ数えて、マスに配ります
      const 残り = shiftRestByLane(wishes, day, dateStr, slot.id);
      SHIFT_LANES.forEach((lane, li) => {
        const td = shiftCell(rec, wishes, day, dateStr, slot, lane, 残り[lane.id] || 0);
        // パティの枠は、その日のその枠全部を桃色のふちで囲みます
        if (day.patty === slot.id) {
          td.classList.add('is-patty');
          if (li === 0) td.classList.add('is-patty-first');
          if (li === SHIFT_LANES.length - 1) td.classList.add('is-patty-last');
        }
        tr.appendChild(td);
      });
    });
    table.appendChild(tr);
  });

  /* 一番下：連絡（こちらのメモと、アルバイトからの連絡） */
  const memo = document.createElement('tr');
  const memoTh = document.createElement('th');
  memoTh.className = 'shift-grid__slot shift-grid__slot--memo';
  memoTh.textContent = 'メモ';
  memo.appendChild(memoTh);
  days.forEach((dateStr) => {
    const td = document.createElement('td');
    td.colSpan = SHIFT_LANES.length;
    td.className = 'shift-grid__memo';
    if (shiftClosedOn(dateStr)) {
      td.classList.add('is-closed');
      memo.appendChild(td);
      return;
    }

    // ★メモは、長くても**全文見える**ように、折り返して欄が下へ伸びる形です（2026-10-09、ko-dai さん
    //   「メモ欄に書いたものが長いと途中で切れて見れないので、シフトを組む画面でも全文見れるように」）。
    //   前は1行だけの欄（input）で、はみ出した分は見えませんでした。
    //   ★見た目は今までと同じ（css/style.css の .shift-memo）。足りない分だけ、ここで持たせます
    //   ★メモは1行の文のままです。改行は入れません（Enter は「書き終わり」。貼り付けた改行は、空白に直します）
    const input = document.createElement('textarea');
    input.rows = 1;
    input.className = 'shift-memo';
    input.style.cssText = 'display:block;resize:none;overflow:hidden;line-height:1.4;word-break:break-all;overflow-wrap:anywhere;';
    // ★バグるだけ、29日と2月9日は「肉の日」がはじめから入ります（shiftDefaultMemo）
    input.value = shiftMemoOf(rec, dateStr);
    input.addEventListener('input', () => shiftMemoFit(input));
    input.addEventListener('keydown', (ev) => {
      // 変換を決める Enter（日本語を打っている途中）は、そのまま通します
      if (ev.key !== 'Enter' || ev.isComposing || ev.keyCode === 229) return;
      ev.preventDefault();
      input.blur();
    });
    input.addEventListener('change', () => {
      const 文 = shiftMemoText(input.value);
      if (文 !== input.value) { input.value = 文; shiftMemoFit(input); }
      const now = shiftDayOf(shiftRec(), dateStr);
      now.memo = 文;
      saveShiftDay(dateStr, now);
    });
    td.appendChild(input);
    // 表が画面に入ってから、中身に合わせて高さを決めます（入る前は、高さが測れません）
    shiftMemoFitSoon(input);

    // アルバイトからのその日の連絡。組むときに見えないと意味がないので、ここに出します
    const said = wishes
      .filter((w) => w.notes[dateStr])
      .map((w) => `${w.name}「${w.notes[dateStr]}」`);
    if (said.length) {
      const box = document.createElement('p');
      box.className = 'shift-said';
      box.textContent = said.join('　');
      td.appendChild(box);
    }

    // ★決まり文句が1つもない店舗（仕込み／営業の4店舗）では、行ごと出しません。
    //   空の箱を置くと、メモの下にすき間だけが残ります
    if (shiftMemoTagsOf(state.storeId).length) {
      td.appendChild(shiftMemoTagBox(dateStr, input));
    }
    // ★パティを使わない店舗（popo・仕込み／営業の4店舗）では、ボタンごと出しません
    if (shiftHasPatty(state.storeId)) {
      td.appendChild(shiftPattyBox(shiftDayOf(rec, dateStr), dateStr));
    }
    memo.appendChild(td);
  });
  table.appendChild(memo);

  // ★ヘルプ要請・人員過多（4店舗だけ → SHIFT_HELP_STORES）
  if (shiftHelpOn(state.storeId)) table.appendChild(shiftHelpRow(days));

  wrap.appendChild(table);
  return wrap;
}

/* -------- ヘルプ要請・人員過多（2026-09-18、ko-dai さんの指示） --------
 *
 * こじゃれ・炭まろ・ちゃこる・おいでんテラスの4店舗だけ（SHIFT_HELP_STORES）。
 *   日付ごと … 表の一番下の「ヘルプ」の行に「ヘルプ要請」「人員過多」のボタン。
 *              押すとキッチンかホールかと人数を選びます。出したものはボタンの上に並び、
 *              押せば直せます（0人にすると取り消し）。
 *   店舗どうし … 上の「ヘルプ要請・人員過多を見る」で、**自分の店舗も含めた4店舗**が出しているものを
 *              日付ごとに見られます（どの店舗が・何人・キッチンかホールか）。
 *              ★2026-09-24、ko-dai さんの指示で名前を「ヘルプ要請を見る」から変え、自分の店舗の分も出すようにしました。
 *   ★ヘルプ要請は、**入った人数だけ自動で減り、そろったら消えます**（2026-09-24、ko-dai さんの指示）。
 *              要請を出したときに、その日・その持ち場に入っている人数を `b` に控えます（→ helpReqStaffCount）。
 *              あとから人が入れば（手で足す・他の店舗から「ヘルプに出す」で来る・希望を取り込む）その分だけ減ります。
 *              ★人を外せば、また増えます（その日の人数で毎回数え直すため。書き換えはしません）。
 *              ★`b` のない要請（この直しより前に出したもの）は減りません。出し直すと減るようになります。
 *              人員過多は、今までどおり出した人数のままです。
 * ★見た目は、すでにある .patty-box／.shift-patty／.memo-tags／.memo-tag／.modal を
 *   使い回しています（css/style.css は本部のもので、足していません）。
 *   色だけ、ヘルプ要請を赤（--ng）、人員過多を緑（--ok）にして見分けます。
 * ★記録の形は js/config.js の「ヘルプ要請・人員過多」。
 */
const HELP_REQ_COLOR = { help: 'var(--ng)', over: 'var(--ok)' };

function helpReqKindName(id) {
  const k = HELP_REQ_KINDS.find((v) => v.id === id);
  return k ? k.name : id;
}
function helpReqLaneName(id) {
  const l = SHIFT_LANES.find((v) => v.id === id);
  return l ? l.name : id;
}

/** 出したときのまま（生）の1項目。なければ null */
function helpReqRaw(storeId, dateStr, kindId, laneId) {
  const items = Store.getDay(HELP_REQ_STORE, helpReqKey(storeId, dateStr)).items || {};
  const v = items[helpReqItem(dateStr, kindId, laneId)];
  return v && typeof v === 'object' ? v : null;
}

/**
 * その店舗・その日・その持ち場に、いま入っている人の数
 *
 * ★同じ人が仕込みと営業の両方にいても1人です（枠ではなく人で数えます）。
 * ★他の店舗から「ヘルプに出す」で来た人も数えます（受け入れる店舗の表に入るため → helpSendWrite）。
 * ★見本（テスト用）の人は数えません。表を生のまま読みます（時刻の補いは要らないため）。
 */
function helpReqStaffCount(storeId, dateStr, laneId) {
  const { raw } = helpDayRaw(storeId, dateStr);
  const 人 = new Set();
  ['open', 'lunch', 'dinner'].forEach((slot) => (Array.isArray(raw[slot]) ? raw[slot] : []).forEach((e) => {
    if (!e || !e.n || isShiftTester(e.n) || shiftLaneOf(e) !== laneId) return;
    人.add(`${e.n}|${e[HELP_FROM_KEY] || ''}`);
  }));
  return 人.size;
}

/**
 * ヘルプ要請の「あと何人」（出した人数から、そのあと入った人数を引いたもの。0 より小さくはしません）
 * ★人員過多は引きません（出した人数のまま）。`b` のない要請も引きません（→ 上の見出し）
 */
function helpReqLeft(storeId, dateStr, kindId, laneId, v) {
  const n = v ? Math.max(0, Math.floor(Number(v.n)) || 0) : 0;
  if (!n || kindId !== 'help' || v.b === undefined || v.b === null || !isFinite(Number(v.b))) return n;
  const 入った = Math.max(0, helpReqStaffCount(storeId, dateStr, laneId) - Number(v.b));
  return Math.max(0, n - 入った);
}

/**
 * その店舗・その日に出ているもの。0人のもの（取り消したもの・そろったもの）は入れません
 * { kind, lane, n: あと何人, total: 出した人数 }
 */
function helpReqOf(storeId, dateStr) {
  const out = [];
  HELP_REQ_KINDS.forEach((k) => SHIFT_LANES.forEach((l) => {
    const v = helpReqRaw(storeId, dateStr, k.id, l.id);
    const n = helpReqLeft(storeId, dateStr, k.id, l.id, v);
    if (n > 0) out.push({ kind: k.id, lane: l.id, n, total: Math.floor(Number(v.n)) || n });
  }));
  return out;
}

/** その日・その種類・その持ち場の「あと何人」（出していない・そろったなら 0） */
function helpReqCount(storeId, dateStr, kindId, laneId) {
  return helpReqLeft(storeId, dateStr, kindId, laneId, helpReqRaw(storeId, dateStr, kindId, laneId));
}

/** 「ヘルプ要請 キッチン２人」（途中まで入ったら「あと１人（２人中）」） */
function helpReqNumText(r) {
  return r.total && r.total > r.n ? `あと${shiftZen(r.n)}人（${shiftZen(r.total)}人中）` : `${shiftZen(r.n)}人`;
}

/**
 * 「ヘルプ要請・人員過多を見る」に出す期間（{ from, to, label }。2026-11-25、ko-dai さんの指示）
 *
 * ko-dai さん「ヘルプ要請・人員過多が翌月のシフトでも残ったままなので、募集している期間で登録したものが見れるようにしてください」。
 * ★組む画面でいま開いている半月です。1か月でまとめて募集しているなら、その1か月（→ js/config.js の shiftSpanOf）。
 *   前は今日から先の全部を出していたので、翌月のシフトを開いても今月の分が並んでいました。
 */
function helpReqPeriod() {
  const sp = shiftSpanOf(shiftRec(), state.y, state.m, shiftHalf);
  if (sp) return { from: sp.from, to: sp.to, label: shiftSpanLabel(sp.from, sp.to) };
  const days = shiftDays(state.y, state.m, shiftHalf);
  return { from: days[0], to: days[days.length - 1], label: shiftRangeLabel(state.y, state.m, shiftHalf) };
}

/**
 * 4店舗が出しているもの（今日から先だけ。★自分の店舗の分も入れます）
 *
 *   期間 … { from, to }（'YYYY-MM-DD'）。渡せば、その期間の日だけにします（→ helpReqPeriod。画面はいつも渡します）
 *
 * ★2026-09-24 までは他の3店舗の分だけでした（ko-dai さんの指示で、自分の分も並べて見られるように）。
 * ★ヘルプ要請は「あと何人」で、そろったものは入れません（→ helpReqLeft）。
 * ★並びは 日付 → 店舗（SHIFT_HELP_STORES の順）→ 種類 → 持ち場。
 */
function helpReqAll(期間) {
  const 店の順 = (id) => SHIFT_HELP_STORES.indexOf(id);
  const 種の順 = (id) => HELP_REQ_KINDS.findIndex((v) => v.id === id);
  const 場の順 = (id) => SHIFT_LANES.findIndex((v) => v.id === id);
  const out = [];
  const keys = Store.keysUnder(HELP_REQ_STORE);
  SHIFT_HELP_STORES.forEach((sid) => {
    keys.filter((k) => k.startsWith(`${sid}-`)).forEach((key) => {
      const items = Store.getDay(HELP_REQ_STORE, key).items || {};
      Object.keys(items).forEach((ik) => {
        const [d, kind, lane] = ik.split('|');
        if (!/^\d{4}-\d{2}-\d{2}$/.test(d || '') || d < TODAY_STR) return;
        // ★期間の外の日は出しません（2026-11-25。翌月のシフトを開いても今月の分が並んでいたため）
        if (期間 && (d < 期間.from || d > 期間.to)) return;
        if (種の順(kind) < 0 || 場の順(lane) < 0) return;
        const v = items[ik];
        const n = helpReqLeft(sid, d, kind, lane, v);
        if (n <= 0) return;
        out.push({ d, store: sid, kind, lane, n, total: Math.floor(Number((v || {}).n)) || n });
      });
    });
  });
  out.sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0)
    || 店の順(a.store) - 店の順(b.store) || 種の順(a.kind) - 種の順(b.kind)
    || 場の順(a.lane) - 場の順(b.lane));
  return out;
}

/** 表の一番下の「ヘルプ」の行 */
function shiftHelpRow(days) {
  const tr = document.createElement('tr');
  const th = document.createElement('th');
  th.className = 'shift-grid__slot shift-grid__slot--memo';
  th.textContent = 'ヘルプ';
  tr.appendChild(th);
  days.forEach((dateStr) => {
    const td = document.createElement('td');
    td.colSpan = SHIFT_LANES.length;
    td.className = 'shift-grid__memo';
    if (shiftClosedOn(dateStr)) {
      td.classList.add('is-closed');
      tr.appendChild(td);
      return;
    }
    // 出しているもの（押すと直せます）
    const 出した = helpReqOf(state.storeId, dateStr);
    if (出した.length) {
      const list = document.createElement('div');
      list.className = 'memo-tags';
      出した.forEach((r) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'memo-tag is-on';
        b.style.borderColor = HELP_REQ_COLOR[r.kind];
        b.style.color = HELP_REQ_COLOR[r.kind];
        b.style.background = `color-mix(in srgb, ${HELP_REQ_COLOR[r.kind]} 12%, transparent)`;
        b.textContent = `${helpReqKindName(r.kind)} ${helpReqLaneName(r.lane)}${helpReqNumText(r)}`;
        b.addEventListener('click', () => openHelpReq(dateStr, r.kind, r.lane));
        list.appendChild(b);
      });
      td.appendChild(list);
    }
    // ヘルプに出した人（他の店舗の表から数え直します → helpSentFrom）。押すと取り消せます
    const 送った = helpSentFrom(state.storeId, dateStr);
    if (送った.length) {
      const list = document.createElement('div');
      list.className = 'memo-tags';
      送った.forEach((x) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'memo-tag is-on';
        b.style.borderColor = HELP_SEND_COLOR;
        b.style.color = HELP_SEND_COLOR;
        b.style.background = `color-mix(in srgb, ${HELP_SEND_COLOR} 12%, transparent)`;
        b.textContent = helpSentText(x);
        b.addEventListener('click', () => helpSendCancel(dateStr, x));
        list.appendChild(b);
      });
      td.appendChild(list);
    }
    // 「ヘルプ要請」「人員過多」
    const acts = document.createElement('div');
    acts.className = 'patty-box';
    HELP_REQ_KINDS.forEach((k) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'shift-patty';
      b.textContent = k.name;
      b.addEventListener('click', () => openHelpReq(dateStr, k.id));
      acts.appendChild(b);
    });
    td.appendChild(acts);
    // 「ヘルプに出す」（段を分けます。3つ並べるとスマホで字が詰まるため）
    const acts2 = document.createElement('div');
    acts2.className = 'patty-box';
    const send = document.createElement('button');
    send.type = 'button';
    send.className = 'shift-patty';
    send.textContent = 'ヘルプに出す';
    send.addEventListener('click', () => openHelpSend(dateStr));
    acts2.appendChild(send);
    td.appendChild(acts2);
    tr.appendChild(td);
  });
  return tr;
}

/**
 * ヘルプ要請・人員過多を書く（小窓の「決める」）。n は打たれた人数（字でもよい）
 *
 * ★出していないものを0人で「決める」だけなら、書きません（要らない同期を増やさないため）。
 *   そろって消えているものも、生の人数が残っていれば 0 を書きます（取り消した、を残すため）。
 * ★ヘルプ要請は、いまその持ち場に入っている人数を `b` に控えます。ここから増えた分だけ「あと何人」が減ります。
 *   直したとき（人数を変えたとき）も控え直すので、打った人数は「いまから、あと何人」です。
 */
function helpReqSave(storeId, dateStr, kindId, laneId, n0) {
  const n = Math.min(HELP_REQ_MAX, Math.max(0, Math.floor(Number(n0)) || 0));
  const 前 = helpReqRaw(storeId, dateStr, kindId, laneId);
  if (!(n > 0 || (前 && Math.floor(Number(前.n)) > 0))) return false;
  const v = { n, at: new Date().toISOString() };
  if (kindId === 'help' && n > 0) v.b = helpReqStaffCount(storeId, dateStr, laneId);
  Store.setItem(HELP_REQ_STORE, helpReqKey(storeId, dateStr), helpReqItem(dateStr, kindId, laneId), v);
  return true;
}

/**
 * ヘルプ要請・人員過多を出す／直す小窓
 *
 * ★持ち場（キッチン／ホール）を選ぶと、その持ち場でいま出している人数が入ります。
 *   0人か空で「決める」と取り消しです。
 */
function openHelpReq(dateStr, kindId, laneId) {
  let m = document.getElementById('helpReqModal');
  if (!m) {
    m = document.createElement('div');
    m.id = 'helpReqModal';
    m.className = 'modal is-hidden';
    m.innerHTML = `
      <div class="modal__backdrop" data-help-req-close></div>
      <div class="modal__panel modal__panel--confirm" role="dialog" aria-modal="true" aria-labelledby="helpReqTitle">
        <h2 class="modal__title" id="helpReqTitle"></h2>
        <div class="field">
          <span class="field__label">キッチンかホールか</span>
          <div class="seg" id="helpReqLanes"></div>
        </div>
        <label class="field">
          <span class="field__label" id="helpReqCountLabel">何人か</span>
          <input type="text" class="field__input" id="helpReqCount" inputmode="numeric"
            autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"
            placeholder="0" style="text-align:center;">
        </label>
        <p class="modal__note" id="helpReqNote"></p>
        <div class="modal__actions modal__actions--confirm">
          <button type="button" class="btn" data-help-req-close>やめる</button>
          <button type="button" class="btn btn--primary" id="helpReqGo">決める</button>
        </div>
      </div>`;
    document.body.appendChild(m);
    m.querySelectorAll('[data-help-req-close]').forEach((x) => {
      x.addEventListener('click', () => m.classList.add('is-hidden'));
    });
    m.querySelector('#helpReqGo').addEventListener('click', () => {
      const at = m._at;
      if (!at || !at.lane) return;
      const raw = toHalfWidthNumber(String(m.querySelector('#helpReqCount').value || '')).trim();
      helpReqSave(at.store, at.d, at.kind, at.lane, raw);
      m.classList.add('is-hidden');
      renderKeepScroll();
    });
    m.querySelector('#helpReqCount').addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !imeEnter(e)) m.querySelector('#helpReqGo').click();
    });
  }
  // ★店舗は開いたときのものを控えます。小窓を開いたまま店舗を移っても、取りちがえません
  m._at = { store: state.storeId, d: dateStr, kind: kindId, lane: laneId || '' };
  const 描く = () => {
    const at = m._at;
    m.querySelector('#helpReqTitle').textContent = `${shiftDayLabel(at.d, DOW)}　${helpReqKindName(at.kind)}`;
    m.querySelector('#helpReqTitle').style.color = HELP_REQ_COLOR[at.kind];
    m.querySelector('#helpReqCountLabel').textContent = at.kind === 'help'
      ? 'あと何人欲しいか' : '何人出せるか';
    m.querySelector('#helpReqNote').textContent = (at.kind === 'help'
      ? 'この日に人が入ると（手で足す・他の店舗からヘルプに来る）、入った人数だけ減り、そろうと消えます。' : '')
      + '0人にすると取り消します。4店舗の「ヘルプ要請・人員過多を見る」に出ます。';
    const box = m.querySelector('#helpReqLanes');
    box.innerHTML = '';
    SHIFT_LANES.forEach((l) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'seg__btn' + (at.lane === l.id ? ' is-on' : '');
      b.textContent = l.name;
      b.addEventListener('click', () => {
        at.lane = l.id;
        const now = helpReqCount(at.store, at.d, at.kind, l.id);
        m.querySelector('#helpReqCount').value = now ? String(now) : '';
        描く();
        m.querySelector('#helpReqCount').focus();
      });
      box.appendChild(b);
    });
    // 持ち場を選ぶまでは「決める」を押せません（どちらか分からないまま出さないため）
    m.querySelector('#helpReqGo').disabled = !at.lane;
  };
  const now = laneId ? helpReqCount(state.storeId, dateStr, kindId, laneId) : 0;
  m.querySelector('#helpReqCount').value = now ? String(now) : '';
  描く();
  m.classList.remove('is-hidden');
}

/* -------- ヘルプに出す（2026-09-18、ko-dai さんの指示） --------
 *
 * 誰を・どの店舗に・キッチンかホールか・仕込みか営業か・何時から、を選ぶと、
 * **受け入れる店舗のシフトに直接入ります**（記録の決まりは js/config.js の
 * 「ヘルプに出す」）。送り元の表には「アアア→炭まろ 営業17:00〜」の札が出て、
 * 押すと取り消せます（受け入れる店舗の表からも消えます）。
 */
const HELP_SEND_COLOR = 'var(--accent)';

/** その日の、受け入れる店舗の記録（生のまま。直すときに他の項目を1つも変えないため） */
function helpDayRaw(storeId, dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const key = shiftKey(storeId, y, m, shiftHalfOf(d));
  const raw = (Store.getDay(SHIFT_STORE, key).items || {})[shiftDayKey(dateStr)] || {};
  return { key, raw };
}

/**
 * その店舗がその日に「ヘルプに出した」人（他の店舗の表から数え直します）
 *
 * ★送り元には持っていません（→ js/config.js「ヘルプに出す」）。
 * ★並びは 受け入れる店舗（SHIFT_HELP_STORES の順）→ 時刻 → 名前。
 */
function helpSentFrom(fromStore, dateStr) {
  const out = [];
  SHIFT_HELP_STORES.forEach((to) => {
    if (to === fromStore) return;
    const { raw } = helpDayRaw(to, dateStr);
    ['open', 'lunch', 'dinner'].forEach((slot) => {
      (Array.isArray(raw[slot]) ? raw[slot] : []).forEach((e) => {
        if (e && e[HELP_FROM_KEY] === fromStore) {
          out.push({ n: e.n, to, slot, t: e.t, p: e.p || '' });
        }
      });
    });
  });
  const 店の順 = (id) => SHIFT_HELP_STORES.indexOf(id);
  return out.sort((a, b) => 店の順(a.to) - 店の順(b.to)
    || (Number(a.t) || 0) - (Number(b.t) || 0) || String(a.n).localeCompare(String(b.n), 'ja'));
}

/** 受け入れる店舗の表に、1人足す／外す（他の人・メモ・パティ・足りない数は1つも変えません） */
function helpSendWrite(to, dateStr, slot, entry, remove) {
  const { key, raw } = helpDayRaw(to, dateStr);
  const list = (Array.isArray(raw[slot]) ? raw[slot] : []).slice();
  if (remove) {
    const at = list.findIndex((e) => e && e.n === entry.n && e[HELP_FROM_KEY] === entry.h
      && String(e.t) === String(entry.t) && (e.p || '') === (entry.p || ''));
    if (at < 0) return false;
    list.splice(at, 1);
  } else {
    list.push({ n: entry.n, t: entry.t, p: entry.p || '', [HELP_FROM_KEY]: entry.h });
  }
  // ★setItem は「いまの中身＋直した分」を1項目として書きます。直すのはこの枠だけです
  Store.setItem(SHIFT_STORE, key, shiftDayKey(dateStr), { [slot]: list });
  return true;
}

function helpSendCancel(dateStr, sent) {
  const 店 = (getStore(sent.to) || {}).name || sent.to;
  if (!window.confirm(`${helpSentText(sent)} を取り消します。\n${店}のシフトからも外れます。`)) return;
  helpSendWrite(sent.to, dateStr, sent.slot, { n: sent.n, t: sent.t, p: sent.p, h: state.storeId }, true);
  renderKeepScroll();
}

/** 「ヘルプに出す」の小窓 */
function openHelpSend(dateStr) {
  let m = document.getElementById('helpSendModal');
  if (!m) {
    m = document.createElement('div');
    m.id = 'helpSendModal';
    m.className = 'modal is-hidden';
    m.innerHTML = `
      <div class="modal__backdrop" data-help-send-close></div>
      <div class="modal__panel modal__panel--wide" role="dialog" aria-modal="true" aria-labelledby="helpSendTitle">
        <h2 class="modal__title" id="helpSendTitle" style="color:${HELP_SEND_COLOR};"></h2>
        <div class="field"><span class="field__label">誰を</span><div class="seg" id="helpSendWho" style="flex-wrap:wrap;"></div></div>
        <div class="field"><span class="field__label">どの店舗に</span><div class="seg" id="helpSendTo"></div>
          <p class="modal__note" id="helpSendAsk" style="margin:6px 0 0;"></p></div>
        <div class="field"><span class="field__label">キッチンかホールか</span><div class="seg" id="helpSendLane"></div></div>
        <div class="field"><span class="field__label" id="helpSendSlotLabel">どの枠か</span><div class="seg" id="helpSendSlot"></div></div>
        <div class="field"><span class="field__label">何時から</span>
          <div class="seg" id="helpSendTimes" style="flex-wrap:wrap;"></div>
          <div class="free-time" style="margin-top:6px;">
            <input type="text" class="field__input" id="helpSendFree" inputmode="numeric" autocomplete="off"
              autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="他の時刻（例 17:30）">
          </div></div>
        <p class="modal__note">決めると、向こうの店舗のシフトのその日・その時刻に入ります（名簿に名前がなくても出ます）。</p>
        <div class="modal__actions modal__actions--confirm">
          <button type="button" class="btn" data-help-send-close>やめる</button>
          <button type="button" class="btn btn--primary" id="helpSendGo">決める</button>
        </div>
      </div>`;
    document.body.appendChild(m);
    m.querySelectorAll('[data-help-send-close]').forEach((x) => {
      x.addEventListener('click', () => m.classList.add('is-hidden'));
    });
    m.querySelector('#helpSendFree').addEventListener('input', () => {
      const t = shiftTimeFrom(m.querySelector('#helpSendFree').value);
      if (t !== null) { m._at.t = t; m._draw(false); }
    });
    m.querySelector('#helpSendGo').addEventListener('click', () => {
      const at = m._at;
      // 手で打った時刻は、読めたときだけ使います（読めなければ止めます）
      const free = m.querySelector('#helpSendFree').value.trim();
      if (free) {
        const t = shiftTimeFrom(free);
        if (t === null) { window.alert(`「${free}」は時刻として読めません。17:30 のように打ってください。`); return; }
        at.t = t;
      }
      if (!at.n || !at.to || !at.lane || !at.slot || at.t === '') return;
      helpSendWrite(at.to, at.d, at.slot, { n: at.n, t: at.t, p: at.lane, h: at.from });
      m.classList.add('is-hidden');
      renderKeepScroll();
    });
  }
  const 名簿 = shiftBuildNames(state.storeId);
  const 人の持ち場 = (n) => ((ShiftStaff.all()[state.storeId] || []).find((p) => p.n === n) || {}).p || '';
  const ほか = SHIFT_HELP_STORES.filter((id) => id !== state.storeId);
  // ★送り元は開いたときのものを控えます。小窓を開いたまま店舗を移っても、取りちがえません
  m._at = { from: state.storeId, d: dateStr, n: '', to: ほか.length === 1 ? ほか[0] : '', lane: '', slot: '', t: '' };
  m.querySelector('#helpSendFree').value = '';

  const ボタン = (box, list, now, pick) => {
    box.innerHTML = '';
    list.forEach(({ id, name }) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'seg__btn' + (now === id ? ' is-on' : '');
      b.textContent = name;
      b.addEventListener('click', () => pick(id));
      box.appendChild(b);
    });
  };
  m._draw = (枠から) => {
    const at = m._at;
    m.querySelector('#helpSendTitle').textContent = `${shiftDayLabel(at.d, DOW)}　ヘルプに出す`;
    ボタン(m.querySelector('#helpSendWho'), 名簿.map((n) => ({ id: n, name: n })), at.n, (n) => {
      at.n = n;
      // 普段の持ち場が決まっている人は、それを先に選んでおきます
      if (!at.lane && 人の持ち場(n)) at.lane = 人の持ち場(n);
      m._draw(false);
    });
    if (!名簿.length) m.querySelector('#helpSendWho').textContent = 'シフトに入る人が、まだ登録されていません。';
    ボタン(m.querySelector('#helpSendTo'), ほか.map((id) => ({ id, name: (getStore(id) || {}).short || id })), at.to, (id) => {
      at.to = id; at.slot = ''; at.t = '';
      m._draw(true);
    });
    // 向こうが出しているヘルプ要請を、選ぶときの目安に出します
    const 要請 = at.to ? helpReqOf(at.to, at.d).filter((r) => r.kind === 'help') : [];
    m.querySelector('#helpSendAsk').textContent = !at.to ? ''
      : 要請.length ? `${(getStore(at.to) || {}).short}のヘルプ要請：${要請.map((r) => `${helpReqLaneName(r.lane)}${shiftZen(r.n)}人`).join('、')}`
        : `${(getStore(at.to) || {}).short}からは、この日のヘルプ要請は出ていません。`;
    ボタン(m.querySelector('#helpSendLane'), SHIFT_LANES.map((l) => ({ id: l.id, name: l.name })), at.lane, (id) => {
      at.lane = id;
      m._draw(false);
    });
    // 枠と時刻は**受け入れる店舗の**設定から出します（店舗ごとに時刻がちがうため）
    const 枠 = at.to ? shiftSlotsOf(at.to) : [];
    if (枠から && 枠.length && !at.slot) at.slot = 枠[枠.length - 1].id;   // 普段は営業から
    ボタン(m.querySelector('#helpSendSlot'), 枠.map((sl) => ({ id: sl.id, name: sl.name })), at.slot, (id) => {
      at.slot = id; at.t = '';
      m._draw(true);
    });
    if (!at.to) m.querySelector('#helpSendSlot').textContent = '先に店舗を選んでください';
    const 今の枠 = 枠.find((sl) => sl.id === at.slot);
    // ★`every` の枠（4店舗）は普段の時刻を持たないので、先に入れておきません
    if (枠から && 今の枠 && at.t === '' && !今の枠.every) at.t = 今の枠.pick || (今の枠.times || [])[0] || '';
    const 時刻の箱 = m.querySelector('#helpSendTimes');
    const 手で = m.querySelector('#helpSendFree').parentNode;
    if (今の枠 && 今の枠.every) {
      // 4店舗は、時と分を回して選びます（→ shiftWheel）。手で打つ欄は要りません
      時刻の箱.innerHTML = '';
      時刻の箱.appendChild(shiftWheel(今の枠.times || [], at.t, (t) => {
        at.t = t;
        m._draw(false);
      }, 'field__input'));
      手で.style.display = 'none';
    } else {
      手で.style.display = '';
      ボタン(時刻の箱, (今の枠 ? 今の枠.times || [] : []).map((t) => ({ id: t, name: shiftTimeText(t) })), at.t, (t) => {
        at.t = t;
        m.querySelector('#helpSendFree').value = '';
        m._draw(false);
      });
    }
    m.querySelector('#helpSendGo').disabled = !(at.n && at.to && at.lane && at.slot && at.t !== '');
  };
  m._draw(true);
  m.classList.remove('is-hidden');
}

/**
 * 組む画面の上に「ヘルプ要請・人員過多を見る」（4店舗だけ）
 *
 * ★**自分の段に置きます。**いまの4つのボタン（募集を始める・提出を見る・
 *   希望を取り込む・これまでのシフト表）と同じ段に足すと、スマホでは5つが
 *   1列に押し込まれて、どれも縦書きのようになりました（2026-09-18 に確かめた）。
 * ★段ごと出し入れします。`.shift-top__acts` は display:flex なので、
 *   hidden では消えません（作者の CSS が勝つため）。style.display で切ります。
 */
function helpReqBtnSync() {
  const 前の段 = document.querySelector('#shiftTop .shift-top__acts');
  if (!前の段) return;
  let row = document.getElementById('helpReqActs');
  const on = shiftHelpOn(state.storeId);
  if (!row) {
    if (!on) return;
    row = document.createElement('div');
    row.id = 'helpReqActs';
    row.className = 'shift-top__acts';
    const b0 = document.createElement('button');
    b0.type = 'button';
    b0.id = 'helpReqListBtn';
    b0.className = 'btn';
    b0.addEventListener('click', openHelpReqList);
    row.appendChild(b0);
    前の段.insertAdjacentElement('afterend', row);
  }
  row.style.display = on ? '' : 'none';
  if (!on) return;
  const b = document.getElementById('helpReqListBtn');
  // ★出ていれば、数を添えます（開くと出るものの数。自分の店舗の分も入ります）。開かなくても気づけるように
  //   ★数えるのは、開いている期間の分だけです（開くと出るものと同じ数にするため → helpReqPeriod）
  const n = helpReqAll(helpReqPeriod()).length;
  b.textContent = n ? `ヘルプ要請・人員過多を見る（${n}件）` : 'ヘルプ要請・人員過多を見る';
}

/** 4店舗が出しているもの（日付ごと。★自分の店舗の分も出します） */
function openHelpReqList() {
  let m = document.getElementById('helpReqListModal');
  if (!m) {
    m = document.createElement('div');
    m.id = 'helpReqListModal';
    m.className = 'modal is-hidden';
    m.innerHTML = `
      <div class="modal__backdrop" data-help-list-close></div>
      <div class="modal__panel modal__panel--wide" role="dialog" aria-modal="true" aria-labelledby="helpReqListTitle">
        <h2 class="modal__title" id="helpReqListTitle">ヘルプ要請・人員過多を見る</h2>
        <p class="modal__note" id="helpReqListNote"></p>
        <div id="helpReqListBody"></div>
        <div class="modal__actions modal__actions--confirm" style="margin-top:14px;">
          <button type="button" class="btn" data-help-list-close>閉じる</button>
        </div>
      </div>`;
    document.body.appendChild(m);
    m.querySelectorAll('[data-help-list-close]').forEach((x) => {
      x.addEventListener('click', () => m.classList.add('is-hidden'));
    });
  }
  // ★組む画面で開いている期間の分だけ（2026-11-25、ko-dai さんの指示 → helpReqPeriod）
  const 期間 = helpReqPeriod();
  const list = helpReqAll(期間);
  const 店たち = SHIFT_HELP_STORES.map((id) => getStore(id).name);
  m.querySelector('#helpReqListNote').textContent = `${店たち.join('・')}が出しているものです`
    + `（${期間.label} のうち、今日から先。この店の分も出ます）。`
    + 'ヘルプ要請は、人が入った分だけ減り、そろうと消えます。';
  const body = m.querySelector('#helpReqListBody');
  body.innerHTML = '';
  if (!list.length) {
    const p = document.createElement('p');
    p.textContent = `${期間.label} には、どの店舗からも出ていません。`;
    p.style.cssText = 'margin:8px 0;color:var(--text-sub);';
    body.appendChild(p);
  }
  let 前の日 = '';
  list.forEach((r) => {
    if (r.d !== 前の日) {
      前の日 = r.d;
      const h = document.createElement('p');
      h.textContent = shiftDayLabel(r.d, DOW);
      h.style.cssText = 'margin:12px 0 4px;font-weight:700;';
      body.appendChild(h);
    }
    const line = document.createElement('div');
    line.style.cssText = 'display:flex;gap:10px;align-items:baseline;padding:5px 2px;'
      + 'border-bottom:1px solid var(--line);';
    const 店 = document.createElement('span');
    店.textContent = getStore(r.store).name;
    店.style.cssText = 'flex:0 0 7em;font-weight:700;';
    // ★自分の店舗の分には、名前の下に小さく印を付けます（並べて見られるように出していますが、取りちがえないため）
    if (r.store === state.storeId) {
      const 印 = document.createElement('span');
      印.textContent = 'この店';
      印.style.cssText = 'display:block;font-size:11px;font-weight:400;color:var(--text-sub);';
      店.appendChild(印);
    }
    const 種 = document.createElement('span');
    種.textContent = helpReqKindName(r.kind);
    種.style.cssText = `flex:0 0 5.5em;font-weight:700;color:${HELP_REQ_COLOR[r.kind]};`;
    const 中 = document.createElement('span');
    中.textContent = `${helpReqLaneName(r.lane)} ${helpReqNumText(r)}`;
    line.append(店, 種, 中);
    body.appendChild(line);
  });
  m.classList.remove('is-hidden');
}

/**
 * 名前の札の中身を入れる。**上の段に時刻・下の段に名前**（全部の店舗）
 *
 * ★2026-10-07、ko-dai さん「時間が変な部分で改行されてしまうので、上段に時間、下段に名前になるように」（popo）。
 *   「10:30〜17:00」は札の幅より広く、1行に並べると「10:30〜17:0／0 名前」と時刻の途中で切れていました
 *   （札は `word-break: break-all`。名前が長いときに折り返すためのもの）。
 * ★同じ日に「他の店舗も二段に揃えてください」。枠で選ぶ店舗（こじゃれ・バグるなど）は「17:00 名前」の1行で、
 *   スマホの4列だと4文字・5文字の名前が「17:00 よんも／じ」と途中で折り返していました。
 *   名前だけで1段使えるので、幅430で6文字、幅390で5文字まで1行に収まります。
 * ★時刻は折り返しません。popo の長い時刻だけ、札の幅に合わせて字を小さくします（見た目は js/config.js の shiftChipTimeStyle）。
 * ★時刻のない人は、名前だけです（段を作りません）。
 * ★見た目は css/style.css（本部のもの）に足さず、ここで持たせます。
 * ★つまんで動かすときの影（beginShiftDrag）は札を丸ごと写すので、同じ2段で出ます。
 * ★返すのは**名前の段**です。通しの「F」は名前のうしろに付けるので、呼ぶ側はここに足します
 *   （札に足すと、F だけが3段目に落ちます）。
 */
function shiftChipFill(chip, storeId, slotId, e) {
  const time = shiftTimeSpan(storeId, slotId, e);
  if (!time) {
    chip.textContent = shiftNameText(storeId, slotId, e);
    return chip;
  }
  // ★4店舗（こじゃれなど）は、退勤を決めた人だけ「17:00〜22:00」「17:00〜ラスト」と長くなります。
  //   その札だけ縮めます（退勤を決めていない「17:00」は、今までどおりの大きさ）
  const 縮める = shiftUsesRange(storeId) || time.indexOf('〜') >= 0;
  if (縮める) chip.style.containerType = 'inline-size';
  const 上 = document.createElement('span');
  上.className = 'chip-time';
  上.style.cssText = shiftChipTimeStyle(縮める);
  上.textContent = time;
  const 下 = document.createElement('span');
  下.className = 'chip-name';
  下.style.cssText = 'display:block;';
  下.textContent = String((e && e.n) || '') + helpFromLabel(e);
  chip.append(上, 下);
  return 下;
}

/** メモに入れる文（前後の空白を落とし、改行は空白1つに直します。メモは1行の文のままにします） */
function shiftMemoText(v) {
  return String(v || '').replace(/\s*[\r\n]+\s*/g, ' ').trim();
}

/**
 * メモの欄の高さを、中身に合わせます（長いメモは折り返して、全文見えるように）
 *
 * ★2行以上になったら左よせにします。真ん中ぞろえのまま折り返すと、行の頭がそろわず読みにくいためです。
 *   1行のあいだは、今までどおり真ん中です。
 */
function shiftMemoFit(ta) {
  if (!ta || !ta.style) return;
  ta.style.height = 'auto';
  const h = ta.scrollHeight;
  if (!h) return;   // まだ画面に入っていない（測れない）
  // ふちの線の分（上下1pxずつ）を足します。足さないと、最後の行の下が少し欠けます
  ta.style.height = `${h + 2}px`;
  const 一行 = parseFloat(getComputedStyle(ta).lineHeight) || 17;
  ta.style.textAlign = h > 一行 * 1.9 + 12 ? 'left' : '';
}

/** 画面に入ったあとで、メモの欄の高さを合わせます（画面の幅が変わったときも合わせ直します） */
let shiftMemoFitHooked = false;
function shiftMemoFitSoon(ta) {
  // ★合わせるきっかけは3つ重ねます。画面を描く合図（requestAnimationFrame）だけだと、アプリが裏にあるあいだに
  //   表を作り直したとき（他の端末の直しが届いたとき）に合図が来ず、長いメモが1行のまま残ります
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => shiftMemoFit(ta));
  setTimeout(() => shiftMemoFit(ta), 0);
  setTimeout(() => shiftMemoFit(ta), 300);
  if (shiftMemoFitHooked || typeof window === 'undefined' || !window.addEventListener) return;
  shiftMemoFitHooked = true;
  const 全部 = () => document.querySelectorAll('textarea.shift-memo').forEach((x) => shiftMemoFit(x));
  window.addEventListener('resize', 全部);
  // アプリを表に戻したときにも合わせ直します（裏にいるあいだは、高さが測れないことがあるため）
  document.addEventListener('visibilitychange', () => { if (!document.hidden) 全部(); });
}

/** 表の1マス（その日・その枠・その持ち場） */
function shiftCell(rec, wishes, day, dateStr, slot, lane, rest) {
  const td = document.createElement('td');
  td.className = 'shift-cell';
  // つまんで動かすときの行き先。どのマスに落としたかを、ここから読みます
  td.dataset.date = dateStr;
  td.dataset.slot = slot.id;
  td.dataset.lane = lane.id;

  day[slot.id].forEach((e, i) => {
    if (shiftLaneOf(e) !== lane.id) return;
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.dataset.i = i;
    chip.dataset.n = e.n;
    chip.addEventListener('pointerdown', (ev) => startShiftDrag(ev, chip));
    // ★F かどうかは shiftIsFull にまかせます。時刻を入れる店舗（popo）では
    //   入っている時刻から毎回決まるので、時刻を直せば塗りも変わります。
    //   ★行も渡します（ディナー・ラストの行の人は F にしない。2026-10-22、ko-dai さんの指示）
    const 通し = shiftIsFull(state.storeId, e, slot.id);
    // ★早上がりを使わない店舗では、記録に残っていても印を出しません（→ shiftUsesEarly）
    const 早上がり = !!e.early && shiftUsesEarly(state.storeId);
    chip.className = 'shift-chip' + (通し ? ' is-full' : '') + (早上がり ? ' is-early' : '');
    let 名前の段 = shiftChipFill(chip, state.storeId, slot.id, e);
    // ★名前の前に「入れた日数/希望を出した日数」（4/7）。**組む画面だけ**です（印刷・今日のシフト・アルバイトの画面には出しません）。
    //   2026-10-22、ko-dai さん「シフトを組む画面にのみ名前の右側に何回シフト提出していて何回シフトに入れているか」（が分かるように）
    //   「Aさんが7回出して4回入っていたら4/7Aさんという表記に」「組み替えたりしたらその都度最新の数字に」。
    //   ★「右側」とあったが、例の「4/7Aさん」に合わせて名前の前に置いた（ko-dai さんに伝えた）。
    //   ★ヘルプで来た人（よその店舗の人）には出しません（この店舗の希望を出す人ではないため）
    if (!e[HELP_FROM_KEY]) {
      const 数 = shiftTallyFor(rec, wishes, e.n);
      const c = document.createElement('span');
      c.className = 'chip-count';
      c.textContent = `${数.入}/${数.出}`;
      c.title = `この半月に希望を出した日 ${数.出}日・シフトに入れた日 ${数.入}日`;
      c.style.cssText = 'white-space:nowrap;font-size:.8em;font-weight:400;opacity:.75;font-variant-numeric:tabular-nums;';
      // ★名前は1つのかたまり（inline-block）にして、数のうしろに置きます。札に1行で入りきらないときは、
      //   **名前の途中ではなく、数と名前のあいだで折れます**（数が名前の上の段に回る）。
      //   数を字のまま前に足すと、4〜5文字の名前が「かきくけ／こ」と途中で折れました（幅 390・320 で測った。
      //   前に ko-dai さんに「名前が途中で折り返す」と言われて2段にした札なので、それを崩さないため）。
      //   名前そのものが札より長いときは、今までどおり名前の中で折れます（max-width）
      const 名 = document.createElement('span');
      名.className = 'chip-who';
      名.style.cssText = 'display:inline-block;max-width:100%;';
      名.append(...名前の段.childNodes);
      名前の段.append(c, 名);
      // F の印は、名前のすぐうしろ（名前と一緒に動く）
      名前の段 = 名;
    }
    // ★通しの人は名前のうしろに F。塗りだけだと、ぱっと見て分かりません。
    //   popo は「字は出さなくていい」とのことなので、塗りだけです
    //   ★F は名前の段に足します（札に足すと、F だけが3段目に落ちます）
    if (通し && shiftShowsFullMark(state.storeId)) {
      const mark = document.createElement('b');
      mark.className = 'chip-f';
      mark.textContent = 'F';
      名前の段.appendChild(mark);
    }
    const note = [通し ? (shiftUsesRange(state.storeId) ? '通し（ランチからディナーまで）' : 'F（ランチからディナーまで通し）') : '', 早上がり ? '早上がり' : ''].filter(Boolean);
    if (note.length) chip.title = note.join('・');
    chip.addEventListener('click', () => {
      if (shiftDrag.justMoved) return;   // 動かした直後は、開かない
      openShiftPick(dateStr, slot.id, lane.id, i);
    });
    td.appendChild(chip);
  });

  // ★あと何人欲しいか。人数の分だけ、赤いあきを名前の下に出します
  //   （元のシフト表で、足りないところのマスを赤く塗っているのと同じ意味です）。
  //   押すとそのままここに人を入れられて、入れた分だけ赤が消えます
  const short = shiftShortOf(day, slot.id, lane.id);
  for (let k = 0; k < short; k += 1) {
    const gap = document.createElement('button');
    gap.type = 'button';
    gap.className = 'shift-short';
    gap.textContent = '＋';
    gap.title = `あと${short}人欲しい（押すと入れられます）`;
    gap.addEventListener('click', () => openShiftPick(dateStr, slot.id, lane.id, null));
    td.appendChild(gap);
  }

  // まだ入れていない希望の数。押す前に、あと何人いるかが分かるように出します。
  // ★キッチンとホールに分けて、それぞれのマスに出します（2026-10-08。数え方は shiftRestByLane）。
  //   前は左の持ち場にだけ、両方を合わせた数を出していました
  // ★この下の shiftMemoTagBox の説明の見張り（test.js）が、ここまで見ます。かぎかっこを書かないこと
  const add = document.createElement('button');
  add.type = 'button';
  add.className = 'shift-add' + (rest ? ' has-wish' : '');
  add.textContent = rest ? `＋${rest}` : '＋';
  add.title = rest ? `希望を出していて、まだ入っていない${lane.name}の人が${rest}人います` : '人を足す';
  add.addEventListener('click', () => openShiftPick(dateStr, slot.id, lane.id, null));
  td.appendChild(add);

  return td;
}

/**
 * メモにすぐ足せる決まり文句のボタン
 *
 * ★社員の動きの連絡です。毎回おなじ言葉を打つので、ボタンにしています。
 *   押すたびに足す・外すが入れかわります。
 * ★**ここに例として名前を書かないでください。**このファイルも公開されます。
 *   中身はマネージで登録します（→ ShiftMemoTags）。
 * ★決まり文句が空の店舗では、呼ぶ側が行ごと出しません（shiftMemoTagsOf）。
 * ★印刷・PDF・JPEG にボタンは出ません（メモの中身だけが出ます）。
 */
function shiftMemoTagBox(dateStr, input) {
  const box = document.createElement('div');
  box.className = 'memo-tags';
  shiftMemoTagsOf(state.storeId).forEach((tag) => {
    const b = document.createElement('button');
    b.type = 'button';
    const on = shiftMemoHas(input.value, tag);
    b.className = 'memo-tag' + (on ? ' is-on' : '');
    b.textContent = tag;
    b.title = on ? 'もう一度押すと消えます' : 'メモに足す';
    b.addEventListener('click', () => {
      const now = shiftDayOf(shiftRec(), dateStr);
      now.memo = shiftMemoToggle(input.value, tag);
      saveShiftDay(dateStr, now);
      render();
    });
    box.appendChild(b);
  });
  return box;
}

/**
 * メモの下に置く、パティのボタン
 *
 * ★日とその枠に付くもので、人に付くものではないので、マスの中ではなく
 *   その日の下にまとめて置いています。
 * ★印刷・PDF・JPEG にはボタンは出ません（別に組み立てているため）。
 *   桃色のふちだけが出ます。
 */
function shiftPattyBox(day, dateStr) {
  const box = document.createElement('div');
  box.className = 'patty-box';

  const now = day.patty;
  const open = pattyOpen === dateStr;

  if (!open) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'shift-patty' + (now ? ' is-on' : '');
    b.textContent = now ? `パティ：${getShiftSlot(state.storeId, now).name}` : 'パティ';
    b.title = 'この日のパティの枠を選ぶ';
    b.addEventListener('click', () => { pattyOpen = dateStr; render(); });
    box.appendChild(b);
    return box;
  }

  // 押したあと：どの枠にするかを選びます
  SHIFT_PATTY_SLOTS.concat(['']).forEach((id) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'shift-patty' + (now === id ? ' is-on' : '');
    b.textContent = id ? getShiftSlot(state.storeId, id).name : 'なし';
    b.addEventListener('click', () => {
      const fresh = shiftDayOf(shiftRec(), dateStr);
      fresh.patty = id;
      saveShiftDay(dateStr, fresh);
      pattyOpen = '';
      render();
    });
    box.appendChild(b);
  });
  return box;
}


/* ============================================================
 *  シフトの名前を、つまんで動かす
 *
 *  ・名前を0.35秒押し続けると持ち上がります
 *    （すぐ動かしたときは、今までどおり画面のスクロールです）
 *  ・指を動かすと、その下のマスが青くなります
 *  ・離すと、そのマスへ移ります（キッチン⇄ホール、ランチ⇄ディナー、別の日も）
 *
 *  ★iPhone・iPadでは、ブラウザに元からある「ドラッグ」の仕組みが効きません。
 *    なので、指の位置を自分で追いかけています（マネージの並べ替えと同じ作りです）。
 *  ★枠が変わるときは、時刻をその枠の普段の時刻に入れかえます。
 *    ランチの11:00をディナーに持っていっても、そのままでは意味が通らないためです。
 * ============================================================ */
const shiftDrag = {
  chip: null, from: null, ghost: null, cell: null,
  timer: null, x: 0, y: 0, active: false, raf: 0, justMoved: false,
};

function startShiftDrag(e, chip) {
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  const td = chip.closest('.shift-cell');
  if (!td) return;

  cancelShiftDrag();
  shiftDrag.chip = chip;
  shiftDrag.from = {
    date: td.dataset.date,
    slot: td.dataset.slot,
    lane: td.dataset.lane,
    index: Number(chip.dataset.i),
    // ★誰を持ったかも覚えておきます。つまんでいるあいだに、他の端末の
    //   直しが届いて並びが変わることがあり、番号だけだと別人を動かしてしまいます
    name: chip.dataset.n || '',
  };
  shiftDrag.x = e.clientX;
  shiftDrag.y = e.clientY;
  shiftDrag.timer = setTimeout(() => beginShiftDrag(), 350);

  document.addEventListener('pointermove', onShiftDragMove, { passive: false });
  document.addEventListener('pointerup', endShiftDrag);
  document.addEventListener('pointercancel', cancelShiftDrag);
  document.addEventListener('touchmove', blockShiftScroll, { passive: false });
}

function beginShiftDrag() {
  const chip = shiftDrag.chip;
  if (!chip) return;
  shiftDrag.active = true;
  shiftDrag.timer = null;

  // 指について回る影。中身は名前そのままにして、どれを持っているか分かるようにします
  const box = chip.getBoundingClientRect();
  const ghost = chip.cloneNode(true);
  ghost.className = 'shift-chip shift-ghost';
  ghost.style.width = `${box.width}px`;
  ghost.style.left = `${box.left}px`;
  ghost.style.top = `${box.top}px`;
  document.body.appendChild(ghost);
  shiftDrag.ghost = ghost;

  chip.classList.add('is-moving');
  document.body.classList.add('is-dragging');
  if (navigator.vibrate) navigator.vibrate(15);
  moveShiftGhost(shiftDrag.x, shiftDrag.y);
}

function blockShiftScroll(e) {
  if (shiftDrag.active) e.preventDefault();
}

function onShiftDragMove(e) {
  if (!shiftDrag.active) {
    // 持ち上がる前に動いたら、スクロールしたいのだと見なして取りやめます
    const far = Math.abs(e.clientX - shiftDrag.x) > 8 || Math.abs(e.clientY - shiftDrag.y) > 8;
    if (far) cancelShiftDrag();
    return;
  }
  e.preventDefault();
  moveShiftGhost(e.clientX, e.clientY);
  shiftAutoScroll(e.clientY);
}

/** 影を指の位置へ運び、下にあるマスを光らせます */
function moveShiftGhost(x, y) {
  const g = shiftDrag.ghost;
  if (!g) return;
  const box = g.getBoundingClientRect();
  g.style.left = `${x - box.width / 2}px`;
  g.style.top = `${y - box.height / 2}px`;

  const under = document.elementFromPoint(x, y);
  const cell = under ? under.closest('.shift-cell') : null;
  if (cell === shiftDrag.cell) return;
  if (shiftDrag.cell) shiftDrag.cell.classList.remove('is-drop');
  shiftDrag.cell = cell;
  if (cell) cell.classList.add('is-drop');
}

/** 画面の端まで持っていったら、ゆっくりスクロールします */
function shiftAutoScroll(y) {
  cancelAnimationFrame(shiftDrag.raf);
  const margin = 80;
  const step = y < margin ? -9 : y > window.innerHeight - margin ? 9 : 0;
  if (!step) return;
  const tick = () => {
    if (!shiftDrag.active) return;
    window.scrollBy(0, step);
    shiftDrag.raf = requestAnimationFrame(tick);
  };
  shiftDrag.raf = requestAnimationFrame(tick);
}

function endShiftDrag() {
  const wasActive = shiftDrag.active;
  const from = shiftDrag.from;
  const cell = shiftDrag.cell;
  cancelShiftDrag();
  if (!wasActive || !from || !cell) return;

  // 動かした直後の click で「直す」が開かないようにします
  shiftDrag.justMoved = true;
  setTimeout(() => { shiftDrag.justMoved = false; }, 400);

  moveShiftChip(from, {
    date: cell.dataset.date,
    slot: cell.dataset.slot,
    lane: cell.dataset.lane,
  });
}

function cancelShiftDrag() {
  clearTimeout(shiftDrag.timer);
  cancelAnimationFrame(shiftDrag.raf);
  if (shiftDrag.ghost) shiftDrag.ghost.remove();
  if (shiftDrag.chip) shiftDrag.chip.classList.remove('is-moving');
  if (shiftDrag.cell) shiftDrag.cell.classList.remove('is-drop');
  document.body.classList.remove('is-dragging');
  shiftDrag.timer = null;
  shiftDrag.active = false;
  shiftDrag.chip = null;
  shiftDrag.from = null;
  shiftDrag.ghost = null;
  shiftDrag.cell = null;
  document.removeEventListener('pointermove', onShiftDragMove);
  document.removeEventListener('pointerup', endShiftDrag);
  document.removeEventListener('pointercancel', cancelShiftDrag);
  document.removeEventListener('touchmove', blockShiftScroll);
}

/**
 * 中身を作り直しても、見ている場所が動かないようにします
 *
 * ★シフトの表は、いったん空にしてから作り直しています。その一瞬だけ
 *   ページが短くなるので、ブラウザが「そこまで下げられない」と考えて
 *   一番上まで戻してしまいます。前の位置を覚えておいて、書き戻します。
 */
function renderKeepScroll() {
  const y = window.scrollY;
  render();
  if (window.scrollY !== y) window.scrollTo(0, y);
}

/**
 * 退勤時刻を選ぶところ
 *
 * ★退勤を持つ店舗だけに出します（shiftUsesEnd）。時刻を入れる店舗（popo）と、
 *   社員側だけで退勤を決める4店舗（こじゃれ・炭まろ・ちゃこる・おいでんテラス。2026-10-08、ko-dai さんの指示）。
 *   4店舗は 20:00〜23:45 の15分おきと、時の並びの一番下の「ラスト」から選びます。
 * ★入れ物は index.html ではなく、ここで作って差し込みます。
 *   index.html は本部のファイルなので、部署からは触りません。
 * ★出勤より前の時刻は出しません（10:00出勤で9:00退勤は作れません）。
 */
function renderShiftEndTimes(使うか, dateStr, slotId, index, entry, 選べる時刻) {
  let box = document.getElementById('shiftPickEndField');
  if (!box) {
    if (!使うか) return;
    box = document.createElement('div');
    box.id = 'shiftPickEndField';
    box.className = 'field';
    const cap = document.createElement('span');
    cap.className = 'field__label';
    cap.id = 'shiftPickEndLabel';
    cap.textContent = '退勤時刻';
    const seg = document.createElement('div');
    seg.className = 'seg seg--wrap';
    seg.id = 'shiftPickEnds';
    box.append(cap, seg);
    // 出勤時刻のすぐ下に置きます
    el.shiftPickTimeField.parentNode.insertBefore(box, el.shiftPickTimeField.nextSibling);
  }
  box.classList.toggle('is-hidden', !使うか);
  if (!使うか) return;

  // ★欄の名前は、開くたびに入れ直します（店舗を替えても、入れ物は同じものを使い回すため）。
  //   4店舗は、アルバイトが退勤を出さないので、決めなくてもよいことを書きます
  const 社員が決める = !!shiftStaffEnd(state.storeId);
  const cap = document.getElementById('shiftPickEndLabel');
  if (cap) cap.textContent = 社員が決める ? '退勤時刻（決めなければ、開始時刻だけが出ます）' : '退勤時刻';

  const seg = document.getElementById('shiftPickEnds');
  seg.innerHTML = '';
  const 出勤 = Number(entry ? entry.t : shiftPickAt.time);
  const いま = String((entry ? entry.e : shiftPickAt.end) || '');
  // 出勤より前は出しません
  const 並び = 選べる時刻.filter((t) => !(isFinite(出勤) && Number(t) <= 出勤));

  // ★時と分を回して選びます（2026-09-24、ko-dai さんの指示。出勤と同じ形）。
  //   直すときも閉じません。「—」を選ぶと退勤を外します（退勤は入れなくてもよいため）
  seg.appendChild(shiftWheel(並び, いま, (t) => {
    if (entry) {
      const now = shiftDayOf(shiftRec(), dateStr);
      const 直した = { ...now[slotId][index] };
      if (t) 直した.e = t;
      else delete 直した.e;
      now[slotId][index] = 直した;
      now[slotId] = shiftSort(now[slotId]);
      saveShiftDay(dateStr, now);
      shiftPickAt.index = now[slotId].indexOf(直した);
      renderShiftPick();
      renderKeepScroll();
    } else {
      shiftPickAt.end = t;
      renderShiftPick();
    }
  }, 'field__input', shiftEndHasLast(state.storeId) ? [{ value: SHIFT_END_LAST, label: SHIFT_END_LAST_NAME }] : []));
}

/** 名前を、別のマスへ移します */
function moveShiftChip(from, to) {
  if (from.date === to.date && from.slot === to.slot && from.lane === to.lane) return;

  const dayFrom = shiftDayOf(shiftRec(), from.date);
  // つまんだときの番号を先に見て、違う人になっていたら名前で探し直します
  let at = from.index;
  const same = (e) => e && e.n === from.name && shiftLaneOf(e) === from.lane;
  if (!same(dayFrom[from.slot][at])) {
    at = dayFrom[from.slot].findIndex(same);
  }
  const entry = at >= 0 ? dayFrom[from.slot][at] : null;
  if (!entry) return;   // 動かすあいだに、その人が消えていた

  const moved = { ...entry, p: to.lane };
  // 枠が変わったら、時刻はその枠の普段の時刻に入れかえます
  if (from.slot !== to.slot) moved.t = shiftDefaultTime(state.storeId, to.slot);
  // ★F（通し）の人をディナー（ラスト）の行へ動かしたら、もう通しではありません。印を外します
  //   （2026-10-22、ko-dai さんの指示。時刻をじかに書いて17時以降にしたときと同じ → applyShiftFreeTime）。
  //   ランチへ戻しても F には戻りません（F にするなら、小窓の「ランチだけか、通し（F）か」で）
  if (moved.f && !shiftIsFull(state.storeId, moved, to.slot)) delete moved.f;
  // ★退勤が出勤より前（か同じ）になったら、退勤を外します（小窓で出勤を直したときと同じ決め方）。
  //   ディナーの「19:00〜22:00」の人をラストへ動かすと「22:00〜22:00」になっていました
  if (moved.e !== undefined && moved.e !== '' && moved.t !== '' && moved.t !== undefined
    && Number(moved.e) <= Number(moved.t)) delete moved.e;

  if (from.date === to.date) {
    dayFrom[from.slot].splice(at, 1);
    dayFrom[to.slot].push(moved);
    shiftFillShort(dayFrom, to.slot, to.lane);   // 赤いあきが1つ埋まります
    saveShiftDay(from.date, dayFrom);
  } else {
    dayFrom[from.slot].splice(at, 1);
    saveShiftDay(from.date, dayFrom);
    // ★書いたあとに読み直します（同じ人の分を二重に持たないため）
    const dayTo = shiftDayOf(shiftRec(), to.date);
    dayTo[to.slot].push(moved);
    shiftFillShort(dayTo, to.slot, to.lane);
    saveShiftDay(to.date, dayTo);
  }
  renderKeepScroll();
}

/* -------- 人を選ぶ・直す -------- */

/**
 * person … その人だけを入れる・直す小窓にするとき（提出を見るのマスから開いたとき。→ openShiftPickFor）
 */
function openShiftPick(dateStr, slotId, laneId, index, person) {
  shiftPickAt = { dateStr, slotId, laneId, index, time: '', end: '', full: undefined, person: person || '' };
  const slot = getShiftSlot(state.storeId, slotId);
  const lane = SHIFT_LANES.find((l) => l.id === laneId) || SHIFT_LANES[0];
  const [, m, d] = dateStr.split('-').map(Number);
  const dow = new Date(dateStr.replace(/-/g, '/')).getDay();

  el.shiftPickTitle.textContent = person
    ? (index === null ? `${person}をシフトに入れる` : `${person}のシフトを直す`)
    : (index === null ? '入る人を選ぶ' : '直す');
  el.shiftPickWhen.textContent = `${m}/${d}（${DOW[dow]}） ${slot.name} ・ ${lane.name}`;
  // ★提出を見るの小窓から開いたときは、その上に出します。2つとも同じ重なり順（css/style.css の .modal。本部のファイル）で、
  //   提出を見るの方が index.html のあとに書いてあるので、そのままだと下に隠れます。css は触らず、ここで直に上げます
  el.shiftPickModal.style.zIndex = person ? '61' : '';
  renderShiftPick();
  el.shiftPickModal.classList.remove('is-hidden');
}

function closeShiftPick() {
  el.shiftPickModal.classList.add('is-hidden');
  el.shiftPickModal.style.zIndex = '';
  shiftPickAt = null;
}

/**
 * 提出を見るのマスから、その人・その日の小窓を開く（2026-10-22、ko-dai さん「提出を見るからもシフトを入れれるように」
 * 「提出されていてもされていなくてもその人の該当する日にちのマスを選択したら、各店舗シフトを組む画面で出てくる
 * 何時から入れるかなどの画面が表示されてシフトに入れたり消したりできるように」）
 *
 * ★小窓は、組む画面のマスから開くものと同じです（時刻・退勤・持ち場・F・早上がり・外す。店舗ごとの形もそのまま）。
 * ★どの枠で開くか（枠を渡さなければ）：その日に入っている枠 → 希望を出した枠 → ディナー（営業）。
 *   入っていれば「直す」（外すこともできる）、入っていなければ「入れる」で開きます。
 *   枠で選ぶ店舗は、小窓の上の「枠」のボタンで、別の枠に入れる・別の枠の分を直す、に切りかえられます（→ renderShiftPickSlots）
 */
function openShiftPickFor(dateStr, name, 枠) {
  const rec = shiftRec();
  const day = shiftDayOf(rec, dateStr);
  const 行 = shiftSlotsOf(state.storeId).map((s) => s.id);
  let slotId = 枠 && 行.includes(枠) ? 枠 : '';
  if (!slotId) slotId = 行.find((id) => day[id].some((e) => e.n === name)) || '';
  if (!slotId) {
    const w = shiftWishes(rec).find((x) => x.name === name);
    const 出した = ((w && w.days[dateStr]) || [])[0];
    if (出した) slotId = shiftWishRow(state.storeId, 出した);
  }
  if (!slotId || !行.includes(slotId)) slotId = 行.includes('dinner') ? 'dinner' : 行[0];
  const index = day[slotId].findIndex((e) => e.n === name);
  const laneId = index >= 0
    ? shiftLaneOf(day[slotId][index])
    : shiftLaneOf({ p: ShiftStaff.laneOf(state.storeId, name) });
  openShiftPick(dateStr, slotId, laneId, index >= 0 ? index : null, name);
}

/**
 * 提出を見るから開いた小窓の「枠」のボタン（枠で選ぶ店舗だけ。時刻を入れる店舗＝popo は、出勤時刻で行が決まるので出しません）
 *
 * ★入っている枠には時刻が付きます。押すと、その枠の分を直す（入っていれば）か、その枠に入れる（入っていなければ）に切りかわります。
 *   仕込みと営業の両方に入る人（4店舗）や、立ち上げとランチに入る人（バグる）がいるためです。
 * ★入れ物は index.html（本部）に書かず、ここで作って差し込みます（退勤の欄と同じ → renderShiftEndTimes）
 */
function renderShiftPickSlots(day) {
  let box = document.getElementById('shiftPickSlotField');
  const 人 = shiftPickAt ? shiftPickAt.person : '';
  const 使う = !!人 && !shiftUsesRange(state.storeId);
  if (!box) {
    if (!使う) return;
    box = document.createElement('div');
    box.id = 'shiftPickSlotField';
    box.className = 'field';
    const cap = document.createElement('span');
    cap.className = 'field__label';
    cap.textContent = '枠（押すと切りかわります。入っている枠には時刻が出ます）';
    const seg = document.createElement('div');
    seg.className = 'seg seg--wrap';
    seg.id = 'shiftPickSlots';
    box.append(cap, seg);
    // 持ち場の欄の上に置きます
    const 持ち場の欄 = el.shiftPickLanes.parentNode;
    持ち場の欄.parentNode.insertBefore(box, 持ち場の欄);
  }
  box.classList.toggle('is-hidden', !使う);
  if (!使う) return;
  const seg = document.getElementById('shiftPickSlots');
  seg.innerHTML = '';
  shiftSlotsOf(state.storeId).forEach((sl) => {
    const 入っている = day[sl.id].find((e) => e.n === 人);
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'seg__btn' + (sl.id === shiftPickAt.slotId ? ' is-on' : '');
    b.textContent = 入っている ? `${sl.name} ${shiftTimeSpan(state.storeId, sl.id, 入っている) || '（入っている）'}` : sl.name;
    b.addEventListener('click', () => openShiftPickFor(shiftPickAt.dateStr, 人, sl.id));
    seg.appendChild(b);
  });
}

/**
 * 直すときに出す「その人が、その日をどう出したか」
 *
 * ★名前を押したのに、こちらで入れた時刻しか見えないと
 *   「希望どおりなのか、ずらしたのか」が分かりませんでした（2026-09-10）。
 *   出してもらった枠・時刻・F・連絡と、**いつ出したか**をここに出します。
 * ★提出していない人（こちらで入れた人）も、そう分かるようにします。
 *   黙って何も出さないと、「読み込めていないのか」と迷います。
 * ★見た目は、いまある `wish-chip` と `shift-said` を借ります
 *   （`css/style.css` は本部のファイルなので、新しい見た目は足しません）。
 */
/** 入れる前 … まだシフトに入れていない人のとき（提出を見るから開いた「入れる」小窓。2026-10-22）。言い方だけ変えます */
function shiftPickWishBox(dateStr, name, 入れる前) {
  const box = document.createElement('div');
  box.id = 'shiftPickWishBox';
  if (!name) return box;

  const w = shiftWishes(shiftRec()).find((x) => x.name === name);
  const list = (w && w.days[dateStr]) || [];

  const line = document.createElement('p');
  line.className = 'modal__note';
  if (!w || !w.sentAt) {
    // 提出そのものがない人。こちらで入れた人です
    line.textContent = 入れる前 ? `${name}さんは、この半月をまだ提出していません`
      : `${name}さんは、この半月をまだ提出していません（こちらで入れた人です）`;
    box.appendChild(line);
    return box;
  }
  const 出した日時 = new Date(w.sentAt);
  const いつ = Number.isNaN(出した日時.getTime())
    ? '' : `　提出 ${出した日時.toLocaleString('ja-JP')}`;
  line.textContent = list.length
    ? `${name}さんが出してくれた希望${いつ}`
    : `${name}さんは、この日は希望を出していません${入れる前 ? '' : '（希望なしで入れています）'}${いつ}`;
  box.appendChild(line);

  if (list.length) {
    const chips = document.createElement('p');
    chips.className = 'wish-legend__slots';
    list.forEach((e) => {
      const slot = getShiftSlot(state.storeId, e.s);
      const chip = document.createElement('span');
      chip.className = `wish-chip wish-chip--${e.s}`;
      const t = e.t !== '' && e.t !== undefined ? shiftTimeText(e.t) : '';
      const en = e.e !== '' && e.e !== undefined ? shiftTimeText(e.e) : '';
      // F は枠の名前が出ないので、字で出します
      const 名 = e.s === SHIFT_FULL_ID ? 'F（通し）' : (slot ? slot.name : e.s);
      chip.textContent = 名 + (t ? ` ${t}${en ? '〜' + en : ''}` : '');
      chips.appendChild(chip);
    });
    box.appendChild(chips);
  }

  if (w.notes[dateStr]) {
    const said = document.createElement('p');
    said.className = 'shift-said';
    said.textContent = `連絡「${w.notes[dateStr]}」`;
    box.appendChild(said);
  }
  return box;
}

function renderShiftPick() {
  if (!shiftPickAt) return;
  const { dateStr, slotId, index } = shiftPickAt;
  const slot = getShiftSlot(state.storeId, slotId);
  const rec = shiftRec();
  const day = shiftDayOf(rec, dateStr);
  const entry = index === null ? null : day[slotId][index];

  /* その人が、その日をどう出したか（直すときだけ） */
  // ★index.html は本部のファイルなので、置き場所を書き足さずに
  //   日付の行のうしろへ差し込みます。開き直すたびに入れかえます
  const 前の = document.getElementById('shiftPickWishBox');
  if (前の) 前の.remove();
  // ★提出を見るから開いたとき（その人を入れる小窓）も、その人がその日をどう出したかを出します（2026-10-22）
  const 誰 = entry ? entry.n : shiftPickAt.person;
  if (誰) {
    el.shiftPickWhen.insertAdjacentElement('afterend', shiftPickWishBox(dateStr, 誰, !entry));
  }

  /* 枠（提出を見るから開いたときだけ。→ renderShiftPickSlots） */
  renderShiftPickSlots(day);

  /* 出勤時刻 */
  // ★時刻を入れる店舗（popo）では、枠ごとの時刻ではなく
  //   「選べる時刻を全部」から選びます。枠は出勤時刻で決まるためです
  const 時刻で入れる = shiftUsesRange(state.storeId);
  // ★popo は組む画面だけ15分おき（2026-11-20、ko-dai さんの指示 → js/config.js の staffStep）。提出ページは30分おきのまま
  const 選べる時刻 = 時刻で入れる ? shiftRangeTimes(state.storeId, 'in', true) : slot.times;
  el.shiftPickTimes.innerHTML = '';
  el.shiftPickTimeField.classList.toggle('is-hidden', !選べる時刻.length);
  // ★時と分を回して選ぶ店舗（`every` の4店舗と、時刻を入れる popo。2026-09-24 から popo も）
  const 回して選ぶ = 選べる時刻.length && (時刻で入れる || !!slot.every);
  el.shiftPickTimeLabel.textContent = entry
    ? (時刻で入れる ? '出勤時刻' : '開始時刻') + (回して選ぶ ? '（選ぶと変わります）' : '（押すと変わります）')
    : (時刻で入れる ? '出勤時刻（選ばなければ、その人の希望どおりに入ります）'
      : '開始時刻（選ばなければ、その人の希望どおりに入ります）');
  if (時刻で入れる && 選べる時刻.length) {
    // ★popo も、時と分を回して選びます（2026-09-24、ko-dai さんの指示「こじゃれと同じように」）。
    //   前は30分おきのボタンを29個並べていました。
    //   ★直すときも閉じません（時を選んだあと、続けて分を回せるように）。出勤時刻が変わると入る行も変わるので
    //     （10:30 は立ち上げ、11:00 はランチ…）、行を移して、いまの人の行と位置を取り直します。
    //   ★入っている人の出勤を空にはしません（「—」を選んだら元に戻します。空にするなら「外す」）
    el.shiftPickTimes.appendChild(shiftWheel(選べる時刻,
      entry ? String(entry.t || '') : shiftPickAt.time, (t) => {
        if (entry) {
          if (t === '') { renderShiftPick(); return; }
          const now = shiftDayOf(shiftRec(), dateStr);
          const 直した = { ...now[slotId][index], t };
          // ★退勤が出勤より前になったら、退勤を外します（提出ページの setRange と同じ決め方）
          if (直した.e !== undefined && 直した.e !== '' && Number(直した.e) <= Number(t)) delete 直した.e;
          const 行き先 = shiftSlotByTime(t, state.storeId);
          now[slotId].splice(index, 1);
          now[行き先].push(直した);
          now[行き先] = shiftSort(now[行き先]);
          if (行き先 !== slotId) now[slotId] = shiftSort(now[slotId]);
          saveShiftDay(dateStr, now);
          shiftPickAt.slotId = 行き先;
          shiftPickAt.index = now[行き先].indexOf(直した);
          // 行が変わったら、小窓の見出し（「ランチ ・ ホール」）も書き直します
          if (行き先 !== slotId) {
            const [, mm, dd] = dateStr.split('-').map(Number);
            const 曜 = new Date(dateStr.replace(/-/g, '/')).getDay();
            const 持ち場 = SHIFT_LANES.find((l) => l.id === shiftPickAt.laneId) || SHIFT_LANES[0];
            el.shiftPickWhen.textContent = `${mm}/${dd}（${DOW[曜]}） ${getShiftSlot(state.storeId, 行き先).name} ・ ${持ち場.name}`;
          }
          renderShiftPick();
          renderKeepScroll();
        } else {
          shiftPickAt.time = t;
          renderShiftPick();
        }
      }, 'field__input'));
  } else if (選べる時刻.length && slot.every) {
    // ★こじゃれ・炭まろ・ちゃこる・おいでんテラスは、時と分を回して選びます
    //   （→ shiftWheel。2026-09-18、ko-dai さんの指示）。
    //   ★直すときも**閉じません。**時を選んだあと、続けて分を回せるようにするためです。
    //     時刻が変わると並びが変わるので、いまの人の位置を取り直します
    el.shiftPickTimes.appendChild(shiftWheel(選べる時刻,
      entry ? String(entry.t || '') : shiftPickAt.time, (t) => {
        if (entry) {
          const now = shiftDayOf(shiftRec(), dateStr);
          const 直した = { ...now[slotId][index], t };
          // ★退勤が開始より前（か同じ）になったら、退勤を外します（popo と同じ決め方。「ラスト」は外しません）
          if (t !== '' && 直した.e !== undefined && 直した.e !== '' && Number(直した.e) <= Number(t)) delete 直した.e;
          now[slotId].splice(index, 1);
          now[slotId].push(直した);
          now[slotId] = shiftSort(now[slotId]);
          saveShiftDay(dateStr, now);
          shiftPickAt.index = now[slotId].indexOf(直した);
          renderShiftPick();
          renderKeepScroll();
        } else {
          shiftPickAt.time = t;
          renderShiftPick();
        }
      }, 'field__input'));
  } else if (選べる時刻.length) {
    選べる時刻.forEach((t) => {
      const b = document.createElement('button');
      b.type = 'button';
      // ★「足す」ときは、押されるまでどれも光らせません。
      //   既定の時刻を光らせておくと、希望を出した人（18:30など）を選んだときに
      //   「17:00が選ばれているのに18:30で入る」ことになり、食い違って見えます
      const on = entry ? String(entry.t || '') === t : shiftPickAt.time === t;
      b.className = 'seg__btn' + (on ? ' is-on' : '');
      b.textContent = shiftTimeText(t);
      b.addEventListener('click', () => {
        if (entry) {
          const now = shiftDayOf(shiftRec(), dateStr);
          const 直した = { ...now[slotId][index], t };
          // ★時刻を入れる店舗では、出勤時刻を変えたら入る行も変わります
          //   （10:30 は立ち上げ、11:00 はランチ…）。同じ行に置いたままだと
          //   「ランチの行に18時の人がいる」ことになって読みまちがえます
          const 行き先 = 時刻で入れる ? shiftSlotByTime(t, state.storeId) : slotId;
          now[slotId].splice(index, 1);
          now[行き先].push(直した);
          now[行き先] = shiftSort(now[行き先]);
          if (行き先 !== slotId) now[slotId] = shiftSort(now[slotId]);
          saveShiftDay(dateStr, now);
          closeShiftPick();
          renderKeepScroll();
        } else {
          shiftPickAt.time = t;
          renderShiftPick();
        }
      });
      el.shiftPickTimes.appendChild(b);
    });
  }

  /* 退勤時刻（退勤を持つ店舗だけ。popo と、社員側だけで退勤を決める4店舗） */
  // ★退勤は、出勤とは別の幅から選びます（popo は 13:00〜27:00。4店舗は 20:00〜23:45 と「ラスト」）。
  //   出勤の一覧をそのまま渡すと、深夜の時刻が出せません（→ js/config.js の shiftEndTimes）
  renderShiftEndTimes(shiftUsesEnd(state.storeId), dateStr, slotId, index, entry, shiftEndTimes(state.storeId));

  /* --- ここまで --- */
  /* 持ち場（キッチン／ホール） */
  el.shiftPickLanes.innerHTML = '';
  const nowLane = entry ? shiftLaneOf(entry) : shiftPickAt.laneId;
  SHIFT_LANES.forEach((lane) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'seg__btn' + (lane.id === nowLane ? ' is-on' : '');
    b.textContent = lane.name;
    b.addEventListener('click', () => setShiftLane(lane.id));
    el.shiftPickLanes.appendChild(b);
  });

  /* 時刻をじかに書く */
  el.shiftPickFreeField.classList.toggle('is-hidden', !slot.times.length);
  el.shiftPickFree.value = entry && entry.t !== '' && entry.t !== undefined
    ? shiftTimeText(entry.t) : '';

  /* 通し（F）。ランチと立ち上げの枠で出します。
     ★立ち上げから通しで入る人がいるので、立ち上げでも選べるようにしてあります */
  // ★時刻を入れる店舗（popo）では、Fは出勤・退勤から毎回決まります。
  //   手で切り替えるものではないので、この欄は出しません
  // ★F（通し）のないお店（仕込み／営業の4店舗＝こじゃれ・炭まろ・ちゃこる・おいでんテラス）では出しません
  //   （2026-09-24、ko-dai さんの指示「立ち上げのあとは？の部分は消して」）。ランチがないので F もなく、
  //   仕込みのあとは営業しかないためです。提出ページも同じ決め方です（shift/js/submit.js の「立ち上げのあとは？」）
  const Fがある = shiftWishSlots(state.storeId).some((s) => s.id === SHIFT_FULL_ID);
  const canFull = !時刻で入れる && Fがある && (slotId === 'lunch' || slotId === 'open');
  el.shiftPickFullField.classList.toggle('is-hidden', !canFull);
  if (canFull) {
    el.shiftPickFullLabel.textContent = slotId === 'open'
      ? '立ち上げのあとは？'
      : 'ランチだけか、通し（F）か';
    const on = entry ? !!entry.f : !!shiftPickAt.full;
    el.shiftPickFullOff.classList.toggle('is-on', !on);
    el.shiftPickFullOn.classList.toggle('is-on', on);
  }

  /* 早上がり。もう入っている人なら、どの枠でも出します
     （立ち上げ・ランチ・ディナーでも早めに上がることがあるため）
     ★こじゃれ・炭まろ・ちゃこる・おいでんテラスでは出しません（2026-09-25、ko-dai さんの指示 → shiftUsesEarly）
     ★popo でも出しません（2026-10-09、ko-dai さんの指示。押す所は「最後まで」と「早上がり」の2つとも、欄ごと隠れます） */
  el.shiftPickEarlyField.classList.toggle('is-hidden', index === null || !shiftUsesEarly(state.storeId));
  if (entry) {
    el.shiftPickEarlyOff.classList.toggle('is-on', !entry.early);
    el.shiftPickEarlyOn.classList.toggle('is-on', !!entry.early);
  }

  /* 人が足りないマス。マスに付くものなので、人を足すときだけ出します（提出を見るから開いたときは、マスから開いていないので出しません） */
  el.shiftPickShortField.classList.toggle('is-hidden', index !== null || !!shiftPickAt.person);
  if (index === null && !shiftPickAt.person) {
    const n = shiftShortOf(day, slotId, shiftPickAt.laneId);
    el.shiftPickShort.value = n ? String(n) : '';
  }

  /* 名前 */
  el.shiftPickNames.innerHTML = '';
  el.shiftPickNameField.classList.toggle('is-hidden', index !== null);
  el.shiftPickRemove.classList.toggle('is-hidden', index === null);

  if (index === null) {
    // その日のどこかに入っている人は、もう出しません（二重に入れないため）
    const already = [];
    shiftSlotsOf(state.storeId).forEach((sl) => day[sl.id].forEach((e) => already.push(e.n)));
    let wish = shiftWishInto(shiftWishes(rec), dateStr, slotId)
      .filter((w) => !already.includes(w.name));
    let others = shiftBuildNames(state.storeId)
      .filter((n) => !already.includes(n) && !wish.some((w) => w.name === n));
    // ★提出を見るから開いたとき（2026-10-22）は、その人だけを出します。
    //   別の枠にもう入っていても出します（仕込みと営業の両方に入る人がいるため）。同じ枠に入っていれば「直す」で開くので、ここには来ません
    const 人 = shiftPickAt.person;
    if (人) {
      wish = shiftWishInto(shiftWishes(rec), dateStr, slotId).filter((w) => w.name === 人);
      others = wish.length ? [] : [人];
    }

    const addGroup = (title, list, isWish) => {
      if (!list.length) return;
      const h = document.createElement('p');
      h.className = 'shift-pick__group';
      h.textContent = title;
      el.shiftPickNames.appendChild(h);
      const grid = document.createElement('div');
      grid.className = 'doer-grid';
      list.forEach((item) => {
        const name = isWish ? item.name : item;
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'doer-btn' + (isWish ? ' is-wish' : '') + (isWish && item.full ? ' is-full' : '');
        const when = isWish && item.t
          ? `（${shiftTimeText(item.t)}${item.e ? '〜' + shiftTimeText(item.e) : ''}）` : '';
        b.textContent = (isWish && item.full ? 'F ' : '') + name + when;
        b.addEventListener('click', () => {
          const now = shiftDayOf(shiftRec(), dateStr);
          const t = shiftPickAt.time || (isWish && item.t) || shiftDefaultTime(state.storeId, slotId);
          // 通しかどうかは、押した切り替え → その人の希望、の順で決めます
          const full = shiftPickAt.full !== undefined ? shiftPickAt.full : !!(isWish && item.full);
          const add = { n: name, t, p: shiftPickAt.laneId };
          if (slotId === 'lunch' && full) add.f = true;
          // ★退勤時刻。押した選び → その人の希望、の順です
          const 退勤 = shiftPickAt.end || (isWish && item.e) || '';
          // ★開始より前（か同じ）の退勤は入れません（退勤を選んだあとに、開始を後ろへずらしたとき）。「ラスト」は入れます
          if (退勤 && !(Number(退勤) <= Number(t))) add.e = 退勤;
          // ★出勤時刻で入る行が決まる店舗では、押した行ではなく時刻で決めます
          const 行き先 = shiftUsesRange(state.storeId) ? shiftSlotByTime(t, state.storeId) : slotId;
          now[行き先].push(add);
          now[行き先] = shiftSort(now[行き先]);
          shiftFillShort(now, 行き先, shiftPickAt.laneId);
          saveShiftDay(dateStr, now);
          closeShiftPick();
          renderKeepScroll();
        });
        grid.appendChild(b);

        // 立ち上げに希望を出した人には、時間をずらして入れる道も出します。
        // 立ち上げが多い日に、押すだけでランチへ回せるようにするためです。
        // ★ランチを使っていない店舗（夜だけのお店）では、回し先がないので出しません
        const to = slotId === 'open' && isWish ? shiftSpillTo(state.storeId) : null;
        if (to) {
          const spill = document.createElement('button');
          spill.type = 'button';
          spill.className = 'shift-spill';
          spill.textContent = `${name}を ${to.label}`;
          spill.addEventListener('click', () => {
            const now = shiftDayOf(shiftRec(), dateStr);
            if (now[to.slot].some((e) => e.n === name)) { closeShiftPick(); return; }
            now[to.slot].push({ n: name, t: to.time, p: shiftPickAt.laneId });
            now[to.slot] = shiftSort(now[to.slot]);
            shiftFillShort(now, to.slot, shiftPickAt.laneId);
            saveShiftDay(dateStr, now);
            closeShiftPick();
            renderKeepScroll();
          });
          grid.appendChild(spill);
        }
      });
      el.shiftPickNames.appendChild(grid);
    };

    // ★希望を出している人は、持ち場ごとに分けて出します（押したマスの持ち場が先）。
    //   マスの「＋2」は持ち場ごとの数なので、開いたときに同じ人数が先頭に並ぶようにします。
    //   他の持ち場の人も、今までどおり選べます（ホールの人をキッチンに入れる日があるため）
    const 押した持ち場 = shiftLaneOf({ p: shiftPickAt.laneId });
    if (人) {
      // ★その人だけ。押すと入ります（時刻・退勤・持ち場は、上で選んだもの。選ばなければ、その人が出した時刻）
      addGroup('名前を押すと、シフトに入ります', wish, true);
      addGroup('名前を押すと、シフトに入ります（この枠の希望は出していません）', others, false);
    } else {
      SHIFT_LANES.slice().sort((a, b) => (b.id === 押した持ち場) - (a.id === 押した持ち場)).forEach((l) => {
        addGroup(`希望を出している人（${l.name}）`, wish.filter((w) => shiftLaneOf({ p: w.lane }) === l.id), true);
      });
      addGroup('その他の人', others, false);
    }

    if (!wish.length && !others.length) {
      el.shiftPickNames.innerHTML = '<p class="modal__note">入れられる人がいません。'
        + 'マネージの「シフトに入る人」で登録してください。</p>';
    }
  }
}

/** 持ち場を変える */
function setShiftLane(laneId) {
  if (!shiftPickAt) return;
  const { dateStr, slotId, index } = shiftPickAt;
  if (index === null) {
    shiftPickAt.laneId = laneId;
    renderShiftPick();
    return;
  }
  const now = shiftDayOf(shiftRec(), dateStr);
  now[slotId][index] = { ...now[slotId][index], p: laneId };
  saveShiftDay(dateStr, now);
  closeShiftPick();
  renderKeepScroll();
}

/**
 * 時刻をじかに書く
 *
 * ボタンにない時刻（11:15 など）を入れるためのものです。
 * ★パソコンでもiPadでもiPhoneでも同じように使えます。
 */
function applyShiftFreeTime() {
  if (!shiftPickAt) return;
  const t = shiftTimeFrom(el.shiftPickFree.value);
  if (t === null) {
    el.shiftPickFree.classList.add('is-ng');
    return;
  }
  el.shiftPickFree.classList.remove('is-ng');
  const { dateStr, slotId, index } = shiftPickAt;
  if (index === null) {
    shiftPickAt.time = t;
    renderShiftPick();
    return;
  }

  const now = shiftDayOf(shiftRec(), dateStr);
  const entry = { ...now[slotId][index], t };
  // ★退勤が開始より前（か同じ）になったら、退勤を外します（小窓で時と分を選んだときと同じ決め方）
  if (entry.e !== undefined && entry.e !== '' && Number(entry.e) <= Number(t)) delete entry.e;

  // ★入れた時刻に合う枠へ、自動で移します。
  //   立ち上げの欄に「18:00」と書いてあるより、ディナーの欄に
  //   入っていた方が、表を見たときに読みまちがえません。
  //   立ち上げへは戻しません（立ち上げに入れたいときは、立ち上げの ＋ から）。
  let to = shiftSlotByTime(t, state.storeId);
  // ★時刻を入れる店舗（popo）は、いつも出勤時刻で行が決まります（立ち上げへも移します。時と分で選んだときと同じ）。
  //   行に残すと、記録を読み直したときに別の行に出ます（行は出勤時刻から決め直すため）
  if (to === 'open' && !shiftUsesRange(state.storeId)) to = slotId;
  // ★F（通し）の人を17時以降にずらしたら、それはもう通しではありません。
  //   通しの印（灰色の塗り）を外して、ディナーの枠へ移します
  if (entry.f && to === 'dinner') delete entry.f;
  else if (entry.f) to = slotId;
  if (to && to !== slotId) {
    now[slotId].splice(index, 1);
    now[to].push(entry);
    now[to] = shiftSort(now[to]);
  } else {
    now[slotId][index] = entry;
    now[slotId] = shiftSort(now[slotId]);
  }

  saveShiftDay(dateStr, now);
  closeShiftPick();
  renderKeepScroll();
}

/** 「早上がり」を切り替える（Fで入れているが、早めに帰す人） */
function setShiftEarly(on) {
  if (!shiftPickAt || shiftPickAt.index === null || !shiftUsesEarly(state.storeId)) return;
  const { dateStr, slotId, index } = shiftPickAt;
  const now = shiftDayOf(shiftRec(), dateStr);
  const e = { ...now[slotId][index] };
  if (on) e.early = true;
  else delete e.early;
  now[slotId][index] = e;
  saveShiftDay(dateStr, now);
  closeShiftPick();
  renderKeepScroll();
}

/**
 * そのマスに1人入ったので、足りない人数を1つ減らします
 *
 * ★赤いあきを押して人を入れたときに、その赤が消えるようにするためです。
 *   外したときは戻しません（そのつもりで外すこともあるためです）。
 */
function shiftFillShort(day, slotId, laneId) {
  const key = shiftShortKey(slotId, laneId);
  const n = day.short[key] || 0;
  if (n > 1) day.short[key] = n - 1;
  else if (n === 1) delete day.short[key];
}

/** 「あと何人欲しいか」を書き入れる */
function applyShiftShort() {
  if (!shiftPickAt) return;
  const { dateStr, slotId, laneId } = shiftPickAt;
  // 全角の数字で打たれても読めるようにします
  const raw = toHalfWidthNumber(String(el.shiftPickShort.value || '')).trim();
  // 空っぽや0は「足りている」の意味にします
  const n = Math.min(SHIFT_SHORT_MAX, Math.max(0, Math.floor(Number(raw)) || 0));
  const now = shiftDayOf(shiftRec(), dateStr);
  const key = shiftShortKey(slotId, laneId);
  if (n > 0) now.short[key] = n;
  else delete now.short[key];
  saveShiftDay(dateStr, now);
  closeShiftPick();
  renderKeepScroll();
}

/** 「通し（F）」を切り替える */
function setShiftFull(on) {
  if (!shiftPickAt) return;
  const { dateStr, slotId, index } = shiftPickAt;
  if (index === null) {
    // 「足す」ときは、まだ入れていないので覚えておくだけ
    shiftPickAt.full = on;
    renderShiftPick();
    return;
  }
  const now = shiftDayOf(shiftRec(), dateStr);
  const e = { ...now[slotId][index] };
  if (on) e.f = true;
  else delete e.f;
  now[slotId][index] = e;
  saveShiftDay(dateStr, now);
  closeShiftPick();
  renderKeepScroll();
}

function removeShiftPick() {
  if (!shiftPickAt || shiftPickAt.index === null) return;
  const { dateStr, slotId, index } = shiftPickAt;
  const now = shiftDayOf(shiftRec(), dateStr);
  now[slotId].splice(index, 1);
  saveShiftDay(dateStr, now);
  closeShiftPick();
  render();
}

/* -------- 足りない日を、LINEに送る文にする -------- */

/**
 * その半月で、まだ人が足りない日
 *
 * ★赤い「あき」（マスの ＋）に入れた人数から作ります。押して人を入れれば
 *   その分だけ減るので、**表を直せば文も直ります**（別に打ち直しません）。
 * ★持ち場（キッチン／ホール）は分けません。枠ごとに足します。★popo だけは分けて書きます（→ shiftShortByLane）。
 * ★**過ぎた日は入れません。**「9/1に来てください」とは頼めないためです。
 */
function shiftShortDays(rec) {
  const 今日 = TODAY_STR;   // ★過ぎた日は入れません
  const 枠一覧 = shiftSlotsOf(state.storeId);
  // ★立ち上げは**ランチに足して**出します（2026-09-10、ko-dai の指示）。
  //   「立ち上げ2人、ランチ2人」と分けて書くより「ランチ4人」の方が、
  //   受け取った人が自分に当てはめやすいためです。
  //   ★ランチを使っていない店舗（仕込み／営業の4店舗）では**足しません**。
  //     足し先がなく、「仕込み」はランチとは別の時間帯だからです。
  //     画面の表と、赤いあきの数え方は今までどおりです。**送る文だけの話です**
  const 足し先 = 枠一覧.some((sl) => sl.id === 'lunch') ? 'lunch' : null;
  // ★popo だけ、持ち場（キッチン／ホール）まで分けて書きます（2026-10-08、ko-dai さんの指示
  //   「◯/◯(◯)ランチキッチン◯人のように、いつどの時間帯でどこのポジションが何人必要か」→ shiftShortByLane）
  const 分ける = shiftShortByLane(state.storeId);
  const out = [];
  // ★まとめて募集した期間（2026-11-19）は、期間の全部の半月から探します（LINE の文が、開いている半月の分だけにならないように）
  const 半月たち = shiftSpanHalvesHere();
  const 日と記録 = [];
  半月たち.forEach((p) => {
    const ここ = p.y === state.y && p.m === state.m && p.half === shiftHalf;
    const r = ここ ? rec : Store.getDay(SHIFT_STORE, shiftKey(state.storeId, p.y, p.m, p.half));
    shiftDays(p.y, p.m, p.half).forEach((dateStr) => 日と記録.push([dateStr, r]));
  });
  日と記録.forEach(([dateStr, r]) => {
    if (dateStr < 今日) return;
    if (shiftClosedOn(dateStr)) return;
    const day = shiftDayOf(r, dateStr);
    const まとめ = {};
    枠一覧.forEach((slot) => {
      SHIFT_LANES.forEach((lane) => {
        const n = shiftShortOf(day, slot.id, lane.id);
        if (n <= 0) return;
        const 行き先 = 足し先 && slot.id === 'open' ? 足し先 : slot.id;
        // ★持ち場まで分けて書く店舗（popo）は、枠×持ち場ごとに数えます。他は枠ごとに足します
        const どこ = 分ける ? shiftShortKey(行き先, lane.id) : 行き先;
        まとめ[どこ] = (まとめ[どこ] || 0) + n;
      });
    });
    // 並びは枠の順のままにします（ランチ→ディナー→ラスト）。持ち場は キッチン→ホール
    const 枠 = [];
    枠一覧.forEach((slot) => {
      if (!分ける) {
        if (まとめ[slot.id]) 枠.push({ name: slot.name, n: まとめ[slot.id] });
        return;
      }
      SHIFT_LANES.forEach((lane) => {
        const n = まとめ[shiftShortKey(slot.id, lane.id)];
        if (n) 枠.push({ name: slot.name + lane.name, n });
      });
    });
    if (枠.length) out.push({ dateStr, 枠 });
  });
  return out;
}

/** 足りない日の一覧を、1日1行の文にします */
function shiftShortLines(list) {
  return list.map(({ dateStr, 枠 }) => {
    const [, m, d] = dateStr.split('-').map(Number);
    const dow = new Date(dateStr.replace(/-/g, '/')).getDay();
    const 中身 = 枠.map((k) => `${k.name}${shiftZen(k.n)}人`).join('、');
    return `${m}/${d}(${DOW[dow]})${中身}`;
  });
}

/** そのまま送れる文にします（文は店舗ごとにマネージで直せます） */
function shiftLineMessage(kindId, list) {
  if (kindId === 'open') return shiftOpenMessage();
  return shiftLineFill(shiftLineTextOf(state.storeId, kindId), shiftShortLines(list));
}

/**
 * 定休日なのに「この日は営業する」と入れてある日
 *
 * ★店舗を名指しにしていません。**その店舗の定休日の曜日**に例外が
 *   入っている日を拾います。いまは バグる・おいでんテラスが火曜、
 *   ちゃこるが日曜、こじゃれ・炭まろ・popo は定休日なしなので、
 *   ko-dai さんの言われたとおりの出かたになります。
 *   ★名指しにすると、マネージで定休日を変えたときに**黙って合わなくなります**
 *     （定休日はマネージの「⚙ 設定 → 定休日」で変えられます）。
 * ★ただ例外が入っているだけでは出しません。**その曜日が定休日のときだけ**です。
 *   普段営業している日に「営業する」と入れても、知らせることがありません。
 * ★過ぎた日も外しません。募集は先の半月にかけるものなので、
 *   この文を出す時点では全部これからの日です（足りない日の方は、
 *   もう入れられないので過ぎた日を外しています）。
 */
function shiftOpenDays() {
  const 定休 = Closed.dows(state.storeId);
  if (!定休.length) return [];
  // ★まとめて募集した期間（2026-11-19）は、期間の全部の日から探します
  const sp = shiftSpanOf(shiftRec(), state.y, state.m, shiftHalf);
  return (sp ? shiftSpanDays(sp.from, sp.to) : shiftDays(state.y, state.m, shiftHalf)).filter((dateStr) => {
    if (Closed.exceptionOn(state.storeId, dateStr) !== 'open') return false;
    return 定休.includes(new Date(dateStr.replace(/-/g, '/')).getDay());
  }).map((dateStr) => {
    const [, m, d] = dateStr.split('-').map(Number);
    const dow = new Date(dateStr.replace(/-/g, '/')).getDay();
    return `${m}/${d}（${DOW[dow]}）`;
  });
}

/** 募集を始めたことを知らせる文 */
function shiftOpenMessage() {
  const 表 = {};
  // ★まとめて募集した期間（2026-11-19）は「12月」「12/16〜1/15」。半月1つなら今までどおり「12月前半」
  const sp = shiftSpanOf(shiftRec(), state.y, state.m, shiftHalf);
  表[SHIFT_LINE_MARK_HALF] = sp ? shiftSpanLineLabel(sp.from, sp.to) : shiftHalfLabel(state.m, shiftHalf);
  表[SHIFT_LINE_MARK_DUE] = shiftDueText(shiftDueOf(shiftRec()), DOW);
  表[SHIFT_LINE_MARK_OPEN] = shiftOpenDays().join('・');
  // ★期限が入っていない半月もあります（期限を決められるようになる前に
  //   募集を始めたもの）。そのときは「期限はまでです！」になるので、
  //   営業する日と同じように**行ごと落とします**
  return shiftLineFillMarks(
    shiftLineTextOf(state.storeId, 'open'), 表,
    [SHIFT_LINE_MARK_OPEN, SHIFT_LINE_MARK_DUE],
  );
}

/* -------- 提出ページの QR と URL（2026-09-18、ko-dai さんの指示） --------
 *
 * ★組む画面の**店舗名の横**に「QR・URL」のボタンを置きます。
 *   普段は出さず、**押したときだけ** QR と URL を出します（コピーのボタン付き）。
 *   アルバイトに配るとき、この画面からそのまま見せたり送ったりできます。
 * ★`index.html` は本部のファイルなので、ボタンも中身もここで作って差し込みます。
 *   見た目は、すでにある `.today-btn` と `.modal` をそのまま使います（CSS は足していません）。
 * ★店舗の見出しは**全部の業務で共通**です。シフト以外の業務に移ったときに
 *   残らないよう、`render()` が毎回 `shiftQrBtnSync(isShift)` を呼びます。
 * ★中身は全店舗で同じです（どの店舗の誰かは番号で決まるため）。
 *   URL と絵は `SHIFT_SHARE_URL` ／ `SHIFT_QR_IMG`（js/config.js）。
 */
function shiftQrBtnSync(on) {
  let b = document.getElementById('shiftQrBtn');
  if (!b) {
    if (!on) return;
    const 置き場 = el.storeClosedBadge && el.storeClosedBadge.parentNode;
    if (!置き場) return;
    b = document.createElement('button');
    b.type = 'button';
    b.id = 'shiftQrBtn';
    b.className = 'today-btn';
    b.style.marginLeft = '0';   // .today-btn は右へ寄せる形なので、店舗名のすぐ横に戻します
    b.textContent = 'QR・URL';
    b.title = 'シフト提出ページの QR コードと URL';
    b.addEventListener('click', openShiftQr);
    置き場.appendChild(b);
  }
  b.hidden = !on;
}

function openShiftQr() {
  let m = document.getElementById('shiftQrModal');
  if (!m) {
    m = document.createElement('div');
    m.id = 'shiftQrModal';
    m.className = 'modal is-hidden';
    m.innerHTML = `
      <div class="modal__backdrop" data-shift-qr-close></div>
      <div class="modal__panel modal__panel--confirm" role="dialog" aria-modal="true" aria-labelledby="shiftQrTitle">
        <h2 class="modal__title" id="shiftQrTitle">シフト提出のQRコード</h2>
        <img id="shiftQrImg" alt="シフト提出ページのQRコード" width="220" height="220"
          style="display:block;width:220px;height:220px;margin:0 auto 10px;">
        <p class="modal__note">スマホのカメラで読み取ると、シフト提出のページが開きます。<br>
          番号がまだない人は、開いた画面の「番号をまだ持っていない」から申請できます。</p>
        <textarea class="field__input" id="shiftQrUrl" rows="2" readonly
          style="font-size:12.5px;text-align:center;margin-bottom:12px;resize:none;"></textarea>
        <div class="modal__actions modal__actions--confirm">
          <button type="button" class="btn" data-shift-qr-close>閉じる</button>
          <button type="button" class="btn btn--primary" id="shiftQrCopy">URLをコピー</button>
        </div>
      </div>`;
    document.body.appendChild(m);
    m.querySelectorAll('[data-shift-qr-close]').forEach((x) => {
      x.addEventListener('click', () => m.classList.add('is-hidden'));
    });
    const 入れ物 = m.querySelector('#shiftQrUrl');
    // 押したら全部選びます（コピーできない端末でも、そのまま長押しで写せるように）
    入れ物.addEventListener('focus', () => 入れ物.select());
    const 写す = m.querySelector('#shiftQrCopy');
    // ★写すのは3段です（本部の js/share.js の 写す() と同じ順。2026-09-18）。
    //   ① 新しいやり方（navigator.clipboard）
    //   ② 断られたら、URL を選んで古いやり方（execCommand）。新しいやり方を断る
    //      端末やアプリの中の画面で効くことがあります（確かめ用のブラウザもこれで写せました）
    //   ③ それもだめなら、選んだ状態のまま「長押しでコピー」と案内します
    const できた = () => {
      写す.textContent = 'コピーしました';
      setTimeout(() => { 写す.textContent = 'URLをコピー'; }, 1800);
    };
    写す.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(SHIFT_SHARE_URL);
        できた();
        return;
      } catch (e) { /* 下の古いやり方を試します */ }
      入れ物.focus();
      入れ物.select();
      let 写せた = false;
      try { 写せた = document.execCommand('copy'); } catch (e) { 写せた = false; }
      if (写せた) { できた(); return; }
      // ★この案内は**すぐ戻しません。**長押しして写すあいだ出ていないと、
      //   何をすればいいのか分からなくなります（閉じて開き直すと戻ります）
      写す.textContent = '選んだURLを長押しでコピー';
    });
  }
  // ★マイン（mine/）から開くと相対の img/ は /mine/img/ を見に行って404になるので、
  //   ロゴと同じく ASSET_BASE を前に付けます
  m.querySelector('#shiftQrImg').src = ASSET_BASE + SHIFT_QR_IMG;
  m.querySelector('#shiftQrUrl').value = SHIFT_SHARE_URL;
  m.querySelector('#shiftQrCopy').textContent = 'URLをコピー';
  m.classList.remove('is-hidden');
}

/**
 * LINEに送る文をコピーするボタン
 *
 * ★`index.html` は本部のファイルなので、置き場所を書き足さずに
 *   提出の集まりぐあいの下へ差し込みます。
 * ★**描き直すたびに作り直します。**赤いあきを直せば、押したときに出る文も
 *   その場で変わります（人を入れれば減り、足せば増えます）。
 * ★出す場面を分けます。押しても意味のないボタンを置くと、
 *   「壊れているのか」と迷います。
 *     シフト募集       … 募集中のとき
 *     足りない日をさがす … 足りない日が1日でもあるとき
 *     シフト確定       … 確定ずみのとき（足りない日がなくても出します）
 */
function shiftShortCopyBox(rec) {
  const 前の = document.getElementById('shiftShortCopy');
  if (前の) 前の.remove();

  const list = shiftShortDays(rec);
  const 確定 = shiftPhaseOf(rec) === SHIFT_BUILT;
  const 出す = [];
  // ★募集中のあいだ、ずっと出しておきます。始めた直後に押すのがふつうですが、
  //   「送りそびれた」「もう一度流したい」ことがあるためです
  if (shiftPhaseOf(rec) === SHIFT_OPEN) 出す.push({ id: 'open', label: 'シフト募集をLINEにコピー' });
  if (list.length) 出す.push({ id: 'ask', label: `足りない日をLINEにコピー（${list.length}日分）` });
  if (確定) 出す.push({ id: 'done', label: 'シフト確定をLINEにコピー' });
  if (!出す.length) return;

  const box = document.createElement('div');
  box.id = 'shiftShortCopy';
  box.className = 'shift-top__acts';

  出す.forEach(({ id, label }) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn';
    b.textContent = label;
    b.addEventListener('click', async () => {
      const text = shiftLineMessage(id, list);
      try {
        await navigator.clipboard.writeText(text);
        b.textContent = 'コピーしました';
        setTimeout(() => { b.textContent = label; }, 1800);
      } catch (e) {
        // コピーできない端末では、文をそのまま出して選べるようにします
        const 前 = box.querySelector('textarea');
        if (前) 前.remove();
        const ta = document.createElement('textarea');
        ta.readOnly = true;
        ta.rows = text.split('\n').length + 1;
        ta.style.width = '100%';
        ta.value = text;
        box.style.display = 'block';
        box.appendChild(ta);
        ta.select();
        b.textContent = 'ここから写してください';
      }
    });
    box.appendChild(b);
  });
  el.shiftWishNote.insertAdjacentElement('afterend', box);
}

/* -------- 提出の一覧 -------- */

/**
 * 出してもらった希望を、名前×日付の表で見る
 *
 *  スマレジの提出一覧と同じ形です。誰がどの日に出しているかを
 *  ひと目で見くらべられるようにしています（縦に並べると、
 *  「この日は誰が出しているか」を数えるのに何度も往復することになります）。
 */
/** 提出を見るで、いま押しているマス（{ d, name }。描き直しても、押したマスと上の欄を戻すため） */
let shiftWishPicked = null;

function openShiftWishes() {
  shiftWishPicked = null;
  renderShiftWishes();
  el.shiftWishModal.classList.remove('is-hidden');
}

/**
 * 提出を見るを開いていたら、いまの記録で描き直す（2026-10-22）
 *
 * ★提出を見るから小窓でシフトに入れた・外した・時刻を直した、同期で他の端末の直しが届いた、のたびに呼ばれます（renderShift から）。
 *   マスの中身と「出7 → 入4」が、その場で変わります。見ていた位置（縦・横）と、押していたマスは戻します
 */
function shiftWishRefresh() {
  if (!el.shiftWishModal || el.shiftWishModal.classList.contains('is-hidden')) return;
  const 位置 = (b) => (b ? [b.scrollTop, b.scrollLeft] : null);
  const 戻す = (b, v) => { if (b && v) { b.scrollTop = v[0]; b.scrollLeft = v[1]; } };
  const パネル = el.shiftWishModal.querySelector('.modal__panel');
  const 前 = [位置(パネル), 位置(el.shiftWishList), 位置(el.shiftWishList.querySelector('.wish-wrap'))];
  renderShiftWishes();
  戻す(パネル, 前[0]);
  戻す(el.shiftWishList, 前[1]);
  戻す(el.shiftWishList.querySelector('.wish-wrap'), 前[2]);
}

function renderShiftWishes() {
  // ★パソコン・タブレットでは、パネルが画面いっぱいに広がります
  //   （`index.html` の `modal__panel--table` ＋ `css/style.css` の @media。どちらも本部）。
  //   ここで classList.add もしていましたが、**同じことを2か所でやることになる**ので
  //   外しました。付ける場所は index.html の1か所だけです（2026-09-10）
  const rec = shiftRec();
  const names = shiftBuildNames(state.storeId);
  const wishes = shiftWishes(rec);
  const days = shiftDays(state.y, state.m, shiftHalf);
  const open = days.filter((d) => !shiftClosedOn(d));

  const sent = wishes.filter((w) => w.sentAt).length;
  el.shiftWishWhen.textContent =
    `${shiftRangeLabel(state.y, state.m, shiftHalf)}　提出 ${sent} / ${names.length}人`;

  el.shiftWishList.innerHTML = '';
  if (!names.length) {
    el.shiftWishList.innerHTML = '<p class="modal__note">'
      + 'マネージの「シフトに入る人」で名前を登録してください。</p>';
    return;
  }

  const table = document.createElement('table');
  table.className = 'wish-table';
  // ★枠の一覧は**1回だけ**作ります。shiftSlotsOf は毎回 Store を読むので、
  //   名前×日（10人×15日＝150回）で呼ぶと、古い端末で目に見えて重くなります
  //   （shiftWishInto に書いてあるのと同じ理由です）
  const 枠一覧 = shiftSlotsOf(state.storeId);

  /* 見出し（日付） */
  const head = document.createElement('tr');
  const corner = document.createElement('th');
  corner.className = 'wish-table__name';
  corner.textContent = '名前';
  head.appendChild(corner);
  days.forEach((d) => {
    const [, m, dd] = d.split('-').map(Number);
    const [yy] = d.split('-').map(Number);
    const dow = new Date(d.replace(/-/g, '/')).getDay();
    const holi = isHoliday(yy, m, dd);
    const th = document.createElement('th');
    th.className = 'wish-table__day'
      + (dow === 0 || holi ? ' is-sun' : dow === 6 ? ' is-sat' : '')
      + (shiftClosedOn(d) ? ' is-closed' : '');
    th.innerHTML = `${dd}<br><span class="wish-table__dow">${DOW[dow]}${holi ? '祝' : ''}</span>`;
    head.appendChild(th);
  });
  table.appendChild(head);

  /* 1人ずつ。★組んだシフトと突き合わせて出します */
  names.forEach((name) => {
    const w = wishes.find((x) => x.name === name);
    const tr = document.createElement('tr');
    if (!w || !w.sentAt) tr.className = 'is-yet';

    // その人が「出した日」と「実際に入った日」を数えます（組む画面の「4/7」と同じ数え方 → shiftWishTally）
    const { 出: wished, 入: placed } = shiftWishTally(rec, w, name, open);

    const th = document.createElement('th');
    th.className = 'wish-table__name';
    th.innerHTML = `${name}<br><span class="wish-table__count">`
      + (w && w.sentAt ? `出${wished} → 入${placed}` : 'まだ') + '</span>';
    tr.appendChild(th);

    days.forEach((d) => {
      const td = document.createElement('td');
      if (shiftClosedOn(d)) { td.className = 'is-closed'; tr.appendChild(td); return; }

      const mine = shiftPlacedOn(rec, d, name);
      const list = (w && w.days[d]) || [];

      // ★出したものと入れたものを、**枠ごとに突き合わせて**から出します。
      //   前は「1人でも入れたら、出した分は出さない」でした。そのため
      //   ランチだけ入れた日に、ディナーの希望が消えて見えていました。
      //   出方は4とおりあります（→ 下の「見かた」）：
      //     ① 出して、入れた（同じ時刻）      … 濃い　18:00
      //     ② 出して、入れた（時刻が違う）    … 濃い　17:00→18:00
      //     ③ 出したが、まだ入れていない      … 薄い　17:00
      //     ④ 出していないのに、入れた        … 濃い　＊18:00
      const 組 = [];
      枠一覧.forEach((sl) => {
        const 入れた = mine.filter((e) => e.slot === sl.id);
        // ★時刻を入れる店舗（popo）は、出勤時刻で行を決めます（22時以降はラスト → shiftWishRow）
        const 出した = list.filter((e) => shiftWishRow(state.storeId, e) === sl.id);
        if (入れた.length) {
          入れた.forEach((e, i) => 組.push({ 入: e, 出: 出した[i] || 出した[0] || null }));
        } else {
          出した.forEach((e) => 組.push({ 入: null, 出: e }));
        }
      });

      組.forEach(({ 入, 出 }) => {
        const chip = document.createElement('span');
        if (入) {
          const slot = getShiftSlot(state.storeId, 入.slot);
          // F（通し）は、ランチの枠にいても F の色で出します
          const kind = 入.f ? SHIFT_FULL_ID : 入.slot;
          const 入れた時刻 = 入.t !== '' && 入.t !== undefined ? shiftTimeText(入.t) : '';
          const 出した時刻 = 出 && 出.t !== '' && 出.t !== undefined ? shiftTimeText(出.t) : '';
          // ★希望なしで入れた人は、**字でも**印を付けます。
          //   ふちの線（is-extra）だけだと、濃い色のチップの上では
          //   ほとんど見えませんでした（2026-09-10、ko-dai の指摘）
          chip.className = `wish-chip wish-chip--${kind}` + (出 ? '' : ' is-extra');
          if (出 && 出した時刻 && 入れた時刻 && 出した時刻 !== 入れた時刻) {
            // ★出した時刻と入れた時刻の**両方**を出します。
            //   片方だけだと「希望どおりなのか、ずらしたのか」が分かりません
            chip.textContent = `${出した時刻}→${入れた時刻}`;
            chip.title = `${入.f ? 'F（通し）' : slot ? slot.name : ''}`
              + `　出してもらった時刻 ${出した時刻} → シフトに入れた時刻 ${入れた時刻}`;
          } else {
            chip.textContent = (出 ? '' : '＊')
              + (入れた時刻 || (slot ? slot.name : ''));
            chip.title = `${入.f ? 'F（通し）' : slot ? slot.name : ''}`
              + (入れた時刻 ? ' ' + 入れた時刻 : '')
              + (出 ? '（出してもらったとおりに入れました）' : '（希望なしで入れました）');
          }
        } else {
          // ★色と名前は、時刻を入れる店舗では行（ラストなど）、枠で選ぶ店舗では選んだ枠（F は F の色）
          const 種 = shiftUsesRange(state.storeId) ? shiftWishRow(state.storeId, 出) : 出.s;
          const slot = getShiftSlot(state.storeId, 種);
          if (!slot) return;
          const 時刻 = 出.t !== '' && 出.t !== undefined ? shiftTimeText(出.t) : '';
          chip.className = `wish-chip wish-chip--${種} is-yet`;
          chip.textContent = 時刻 || slot.name;
          chip.title = `${slot.name}${時刻 ? ' ' + 時刻 : ''}（出してもらいましたが、まだ入れていません）`;
        }
        td.appendChild(chip);
      });

      if (w && w.notes[d]) {
        const note = document.createElement('span');
        note.className = 'wish-note';
        note.textContent = '連';
        note.title = w.notes[d];
        td.appendChild(note);
      }
      // ★押すと、その人がその日に出した時刻（何時から何時まで）を上の欄に出します
      //   （2026-10-08、ko-dai さんの指示。全部の店舗）。マスには出勤の時刻しか出ていないためです。
      // ★あわせて、組む画面と同じ小窓を、その人・その日で開きます。シフトに入れる・時刻を直す・外す、ができます
      //   （2026-10-22、ko-dai さん「提出を見るからもシフトを入れれるように」「提出されていてもされていなくても…」）。
      //   そのため、何もないマス（出していない・入れていない）も押せます。定休日のマスは押せません（上で返しています）
      td.style.cursor = 'pointer';
      td.addEventListener('click', () => {
        const 前 = table.querySelector('td[data-picked]');
        if (前) { 前.removeAttribute('data-picked'); 前.style.boxShadow = ''; }
        td.setAttribute('data-picked', '1');
        td.style.boxShadow = 'inset 0 0 0 2px var(--accent)';
        shiftWishPicked = { d, name };
        shiftWishDetail(詳しく, d, name, w, mine);
        openShiftPickFor(d, name);
      });
      // 描き直したときは、押していたマスの印を戻します
      if (shiftWishPicked && shiftWishPicked.d === d && shiftWishPicked.name === name) {
        td.setAttribute('data-picked', '1');
        td.style.boxShadow = 'inset 0 0 0 2px var(--accent)';
      }
      tr.appendChild(td);
    });
    table.appendChild(tr);
  });

  // ★押したマスの中身を出す欄。表の上に置き、表を送っても見えるように貼り付けます
  const 詳しく = document.createElement('div');
  詳しく.id = 'shiftWishDetail';
  詳しく.style.cssText = 'position:sticky;top:0;z-index:3;margin:0 0 8px;padding:8px 10px;border:1px solid var(--line);'
    + 'border-radius:9px;background:var(--surface-2);font-size:13px;line-height:1.6;';
  // ★描き直したときは、押していたマスの中身を出し直します（入れた・外した・直した、がすぐ見えるように）
  if (shiftWishPicked && names.includes(shiftWishPicked.name)) {
    const { d, name } = shiftWishPicked;
    shiftWishDetail(詳しく, d, name, wishes.find((x) => x.name === name) || null, shiftPlacedOn(rec, d, name));
  } else {
    shiftWishDetail(詳しく, '', '', null, []);
  }
  el.shiftWishList.appendChild(詳しく);

  const wrap = document.createElement('div');
  wrap.className = 'wish-wrap';
  wrap.appendChild(table);
  el.shiftWishList.appendChild(wrap);

  /* 見かた。★1つの印につき1行にします。
     つないで書くと、どの印がどの説明か分からなくなりました */
  const legend = document.createElement('div');
  legend.className = 'wish-legend';
  legend.innerHTML =
    '<p class="wish-legend__slots">'
    + shiftWishSlots(state.storeId)
      .map((sl) => `<span class="wish-chip wish-chip--${sl.id}">${sl.name}</span>`).join('')
    + '</p>'
    + [
      ['<span class="wish-chip wish-chip--lunch">濃い</span>',
        'シフトに入れた。出してもらった時刻と違うときは「17:00→18:00」と両方出ます'],
      ['<span class="wish-chip wish-chip--lunch is-extra">＊</span>',
        '希望なしで入れた（時刻の頭に ＊ が付きます）'],
      ['<span class="wish-chip wish-chip--lunch is-yet">薄い</span>',
        '出してもらったが、まだ入れていない'],
      ['<span class="wish-note">連</span>', '連絡あり（押すと中身が出ます）'],
      ['<span style="font-weight:700;">押す</span>', 'マスを押すと、出してもらった時刻（何時から何時まで）と、シフトに入れた時刻が上に出ます。'
        + 'あわせて、組む画面と同じ小窓が開き、その日にシフトに入れる・時刻を直す・外す、ができます（出していない日も）'],
    ].map(([mark, text]) => `<p class="wish-legend__row">${mark}<span>${text}</span></p>`).join('');
  el.shiftWishList.appendChild(legend);
}

/**
 * 提出の一覧で、押したマスの中身（その人が、その日に出した時刻）
 *
 * ★2026-10-08、ko-dai さん「提出されたシフトを押すと何時から何時までのシフトが出されているか確認できるように」
 *   「これは全店舗でできるように」。マスには出勤（開始）の時刻しか出ていませんでした。
 * ★時刻を入れる店舗（popo）は「11:00〜15:00」と出勤〜退勤。
 *   枠で選ぶ店舗は、出してもらうのが**開始の時刻だけ**なので「営業 17:30から」です（退勤は聞いていません）。
 * ★dateStr が空のときは、使い方の一言だけ出します（まだ何も押していないとき）。
 * ★見た目は css/style.css（本部）に足さず、いまある `wish-chip`・`shift-said` を借ります。
 */
function shiftWishDetail(box, dateStr, name, w, mine) {
  box.innerHTML = '';
  const 行 = (字, 太い) => {
    const p = document.createElement('p');
    p.style.cssText = 'margin:0;' + (太い ? 'font-weight:700;' : '');
    p.textContent = 字;
    box.appendChild(p);
    return p;
  };
  if (!dateStr) {
    行('マスを押すと、その人が出した時刻（何時から何時まで）がここに出ます。').style.color = 'var(--text-sub)';
    return;
  }
  const [, m, d] = dateStr.split('-').map(Number);
  const dow = new Date(dateStr.replace(/-/g, '/')).getDay();
  行(`${m}/${d}（${DOW[dow]}）　${name}さん`, true);

  const 時刻で入れる = shiftUsesRange(state.storeId);
  const 時 = (v) => (v !== '' && v !== undefined && v !== null ? shiftTimeText(v) : '');
  const 札 = (種, 字, うすい) => {
    const c = document.createElement('span');
    c.className = `wish-chip wish-chip--${種}` + (うすい ? ' is-yet' : '');
    c.style.cssText = 'display:inline-block;margin:0 6px 0 0;';
    c.textContent = 字;
    return c;
  };
  const 並べる = (見出し, 札たち, ないとき) => {
    const p = document.createElement('p');
    p.style.cssText = 'margin:2px 0 0;';
    const h = document.createElement('span');
    h.style.cssText = 'color:var(--text-sub);margin-right:6px;';
    h.textContent = 見出し;
    p.appendChild(h);
    if (札たち.length) 札たち.forEach((c) => p.appendChild(c));
    else p.appendChild(document.createTextNode(ないとき));
    box.appendChild(p);
  };

  /* 出してもらった希望 */
  const list = (w && w.days[dateStr]) || [];
  const 出した = list.map((e) => {
    const 種 = 時刻で入れる ? shiftWishRow(state.storeId, e) : e.s;
    const slot = getShiftSlot(state.storeId, 種);
    const 名 = e.s === SHIFT_FULL_ID && !時刻で入れる ? 'F（通し）' : (slot ? slot.name : '');
    const t = 時(e.t);
    const en = 時(e.e);
    // 出勤〜退勤がそろっていれば「11:00〜15:00」。開始だけなら「17:30から」
    const いつ = t && en ? `${t}〜${en}` : (t ? `${t}から` : '');
    return 札(種, [名, いつ].filter(Boolean).join(' '), true);
  });
  並べる('出してもらった希望', 出した,
    !w || !w.sentAt ? 'この半月は、まだ提出していません' : 'この日は、希望を出していません');
  if (w && w.sentAt) {
    const 出した日時 = new Date(w.sentAt);
    if (!Number.isNaN(出した日時.getTime())) {
      行(`提出 ${出した日時.toLocaleString('ja-JP')}`).style.cssText = 'margin:0;font-size:11.5px;color:var(--text-sub);';
    }
  }

  /* シフトに入れた分 */
  const 入れた = (mine || []).map((e) => {
    const slot = getShiftSlot(state.storeId, e.slot);
    const t = 時(e.t);
    // ★退勤は「ラスト」のこともあります（4店舗 → shiftEndText）
    const en = e.e !== '' && e.e !== undefined && e.e !== null ? shiftEndText(e.e) : '';
    // 開始がなくて退勤だけ決めた人は「〜22:30」（表の札と同じ字）
    const いつ = t && en ? `${t}〜${en}` : (t ? `${t}から` : (en ? `〜${en}` : ''));
    return 札(e.f ? SHIFT_FULL_ID : e.slot, [e.f ? 'F（通し）' : (slot ? slot.name : ''), いつ].filter(Boolean).join(' '), false);
  });
  並べる('シフトに入れた', 入れた, 'まだ入れていません');

  if (w && w.notes[dateStr]) {
    const said = document.createElement('p');
    said.className = 'shift-said';
    said.style.margin = '4px 0 0';
    said.textContent = `連絡「${w.notes[dateStr]}」`;
    box.appendChild(said);
  }
}

/* -------- 表にする（印刷・PDF・JPEG） --------
 *
 *  画面と印刷で作りがずれないよう、いったん「表の中身」だけを作って、
 *  それを HTML と 画像（canvas）の両方から使います。
 *  1つのかたまりは8日分。今のスプレッドシートと同じ区切りです。
 */

/** 印刷やPDFに出す、表の中身 */
function shiftSheetModel(pageIndex) {
  const rec = shiftRec();
  const store = getStore(state.storeId);
  const days = shiftDays(state.y, state.m, shiftHalf);
  const blocks = [];

  const per = shiftPrintCols(days.length, state.storeId);
  for (let from = 0; from < days.length; from += per) {
    const part = days.slice(from, from + per);
    const head = part.map((s) => {
      const [, m, d] = s.split('-').map(Number);
      const dow = new Date(s.replace(/-/g, '/')).getDay();
      const [yy] = s.split('-').map(Number);
      const holi = isHoliday(yy, m, d);
      return {
        key: s, label: `${m}/${d}`,
        // 祝はかっこの外に出します（9/21（月）祝）
        dow: `（${DOW[dow]}）` + (holi ? '祝' : ''),
        sun: dow === 0 || holi, sat: dow === 6,
        closed: shiftClosedOn(s),
      };
    });

    const rows = shiftSlotsOf(state.storeId).map((slot) => ({
      // ★id … どの枠の行か（ラストの行は高さの決め方が違うため → shiftSheetTable）
      id: slot.id,
      label: slot.name,
      cells: part.flatMap((s) => {
        const day = shiftDayOf(rec, s);
        return SHIFT_LANES.map((lane) => ({
          closed: shiftClosedOn(s),
          patty: day.patty === slot.id,
          short: shiftShortOf(day, slot.id, lane.id),
          names: shiftClosedOn(s) ? [] : day[slot.id]
            .filter((e) => shiftLaneOf(e) === lane.id)
            .map((e) => ({
              text: shiftNameText(state.storeId, slot.id, e),
              parts: shiftNameParts(state.storeId, slot.id, e),
              full: shiftIsFull(state.storeId, e, slot.id), early: !!e.early && shiftUsesEarly(state.storeId),
            })),
        }));
      }),
    }));

    // ★ヘルプに出した人は、その日のメモの行に「ヘルプ：…」で足します（送り元の店舗の紙にも
    //   いつ・誰を・どこへ出したか分かるように。2026-09-18）。記録のメモは変えません
    const memo = part.map((s) => {
      if (shiftClosedOn(s)) return '';
      const 送った = shiftHelpOn(state.storeId) ? helpSentFrom(state.storeId, s) : [];
      const 足す = 送った.length ? `ヘルプ：${送った.map(helpSentText).join('、')}` : '';
      return [shiftMemoOf(rec, s), 足す].filter(Boolean).join('　');
    });
    blocks.push({ head, rows, memo });
  }

  // ★1枚分だけを返します。2枚に分ける店舗（popo）は、
  //   前の段2つが1枚目、あとの2つが2枚目です
  const 枚数 = shiftPrintPages(state.storeId);
  const 段の数 = Math.ceil(blocks.length / 枚数);
  const 何枚目 = Number(pageIndex) > 0 ? Number(pageIndex) : 0;
  const この枚 = 枚数 > 1
    ? blocks.slice(何枚目 * 段の数, (何枚目 + 1) * 段の数)
    : blocks;

  const 見出し = `${shiftRangeLabel(state.y, state.m, shiftHalf)} ${store.name} シフト表`;
  return {
    // ★2枚に分けるときは「（1/2）」を付けます。どちらが先か分からないと、
    //   貼るときに前後が入れかわります
    title: 枚数 > 1 ? `${見出し}（${何枚目 + 1}/${枚数}）` : 見出し,
    // ★枠は店舗ごとに違います。絵を描くところは店舗を知らないので、ここで渡します
    slots: shiftSlotsOf(state.storeId),
    blocks: この枚,
  };
}

/** その店舗のシフト表を、1枚ずつのモデルにして返します */
function shiftSheetPages() {
  const 枚数 = shiftPrintPages(state.storeId);
  const out = [];
  for (let i = 0; i < 枚数; i += 1) out.push(shiftSheetModel(i));
  return out;
}

/* -------- 画面に出す表 -------- */
function renderShiftSheet() {
  const pages = shiftSheetPages();
  el.shiftSheetTitle.textContent = pages[0].title;
  el.shiftSheet.innerHTML = '';

  // 列の幅は「一番多い日数」でそろえます。後ろの段が少ない半月でも、
  // 前の段と同じ幅にしておくと、続きの表として読めます
  const 決め = pages.map((model) => {
    const perDay = model.blocks.reduce((n, b) => Math.max(n, b.head.length), 1);
    return { perDay, size: shiftSheetMetrics(model, perDay) };
  });
  // ★字の大きさは、全部の紙で1つにそろえます（2枚に分ける店舗＝popo。2026-10-22、ko-dai さん「均等になるように」）。
  //   小さい方の紙の字を上限にして、大きい方の紙を決め直します（行の高さも、その字に合わせて決め直されます）
  const 字 = Math.min(...決め.map((x) => x.size.pt));
  決め.forEach((x, i) => {
    if (x.size.pt > 字) x.size = shiftSheetMetrics(pages[i], x.perDay, 字);
  });

  pages.forEach((model, i) => {
    // 2枚に分ける店舗（popo）は、2枚目の上に見出しを出します。
    // どこからが2枚目か、画面でも分かるようにするためです
    if (i > 0) {
      const cap = document.createElement('p');
      cap.className = 'shift-sheet__page';
      cap.textContent = model.title;
      // ★見た目は css を足さずに、ここで持たせます（css/style.css は本部のもの）
      cap.style.cssText = 'margin:14px 0 6px;font-weight:700;text-align:center;'
        + 'font-size:13px;' + cap.style.cssText;
      // ★紙では、ここで改ページします。指定は css/style.css（本部のファイル）に
      //   足さず、ここで直に入れます
      cap.style.breakBefore = 'page';
      cap.style.pageBreakBefore = 'always';   // 古いブラウザ向け
      el.shiftSheet.appendChild(cap);
    }
    const { perDay, size } = 決め[i];
    model.blocks.forEach((b) => el.shiftSheet.appendChild(shiftSheetTable(b, perDay, size)));
  });
}

function shiftSheetTable(block, perDay, size) {
  const table = document.createElement('table');
  table.className = 'shift-sheet';
  // 日数の少ない段は、その分短くします（右はしが空くだけで、列の幅は同じ）
  if (perDay && block.head.length < perDay) {
    table.style.setProperty('--sheet-w', `${(block.head.length / perDay) * 100}%`);
  }
  if (size) {
    table.style.setProperty('--name-pt', `${size.pt}pt`);
    table.style.setProperty('--row-open', `${size.openMm}mm`);
    table.style.setProperty('--row-slot', `${size.slotMm}mm`);
    // ★ラストの行（popo だけ）。行に付けた印（is-row-last）と、この高さで決まります（→ shiftExtraStyle）
    if (size.lastMm) table.style.setProperty('--row-last', `${size.lastMm}mm`);
  }

  const head = document.createElement('tr');
  head.appendChild(document.createElement('th'));
  block.head.forEach((d) => {
    const th = document.createElement('th');
    th.colSpan = SHIFT_LANES.length;
    th.className = d.sun ? 'is-sun' : d.sat ? 'is-sat' : '';
    th.textContent = `${d.label}${d.dow}`;
    head.appendChild(th);
  });
  table.appendChild(head);

  const lanes = document.createElement('tr');
  lanes.appendChild(document.createElement('th'));
  block.head.forEach(() => SHIFT_LANES.forEach((l) => {
    const th = document.createElement('th');
    th.className = 'shift-sheet__lane';
    th.textContent = l.name;
    lanes.appendChild(th);
  }));
  table.appendChild(lanes);

  block.rows.forEach((row, ri) => {
    const tr = document.createElement('tr');
    const ラスト = row.id === SHIFT_LAST_ID;
    if (ラスト) tr.className = 'is-row-last';
    const th = document.createElement('th');
    th.className = 'shift-sheet__label';
    // ★枠名だけ縦書きにします。1文字分の幅で足りるので、
    //   その分日付の列を広くできます（メモは横書きのままです）。
    //   縦書きは中の span に付けます。マスに直に付けると、
    //   字が右のはしに寄って真ん中に来ません
    const vlab = document.createElement('span');
    vlab.className = 'shift-sheet__vlabel';
    vlab.textContent = row.label;
    th.appendChild(vlab);
    tr.appendChild(th);

    let i = 0;
    block.head.forEach((d) => {
      if (d.closed) {
        i += SHIFT_LANES.length;
        if (ri === 0) {
          const td = document.createElement('td');
          td.className = 'is-closed';
          td.colSpan = SHIFT_LANES.length;
          td.rowSpan = block.rows.length;
          td.textContent = '定休日';
          tr.appendChild(td);
        }
        return;
      }
      SHIFT_LANES.forEach((lane, li) => {
        const cell = row.cells[i];
        i += 1;
        const td = document.createElement('td');
        // ★字の大きさは、どのマスも表の字（--name-pt。表に1つだけ付けます）。マスごとには変えません
        //   （2026-10-22、ko-dai さん「枠によって文字の大きさが異なる時があるので均等になるように」。
        //   前は、人がたくさん入っているマスだけ、そのマスの中で小さくしていました → js/shift-sheet.js の shiftSheetMetrics）
        // パティの枠は、キッチンとホールをまとめて桃色のふちで囲みます
        if (cell.patty) {
          td.classList.add('is-patty');
          if (li === 0) td.classList.add('is-patty-first');
          if (li === SHIFT_LANES.length - 1) td.classList.add('is-patty-last');
        }
        // ★F（通し）は名前を灰色で塗ります。今のスプレッドシートで
        //   ランチのセルを塗りつぶしているのと同じ意味です。
        //   早上がりの人は、そのうえに橙のふちを付けます
        cell.names.forEach((n) => td.appendChild(shiftNameSpan(n)));
        // 足りない人数の分だけ、赤いあきを名前の下に出します
        for (let k = 0; k < cell.short; k += 1) {
          const gap = document.createElement('span');
          gap.className = 'shift-sheet__name is-short';
          gap.textContent = '\u00a0';
          td.appendChild(gap);
        }
        tr.appendChild(td);
      });
    });
    table.appendChild(tr);
  });

  const memo = document.createElement('tr');
  const memoTh = document.createElement('th');
  memoTh.className = 'shift-sheet__label';
  memoTh.textContent = 'メモ';
  memo.appendChild(memoTh);
  block.head.forEach((d, i) => {
    const td = document.createElement('td');
    td.colSpan = SHIFT_LANES.length;
    td.className = 'shift-sheet__memo' + (d.closed ? ' is-closed' : '');
    td.textContent = block.memo[i] || '';
    memo.appendChild(td);
  });
  table.appendChild(memo);

  return table;
}

/* ============================================================
 *  ★PDFのシフトを入れる仕掛けは、外しました（2026-09-05）
 *
 *  9/1〜9/15 のバグるの表を、そのまま12日分持っていました。
 *  **アルバイト22人の名前・持ち場・出勤時刻**が入っていて、
 *  公開したアプリの js に、そのまま乗っていました
 *  （`…/T3Works/js/app.js` を開けば誰でも読めました）。
 *
 *  「1回押したら外す」と書いてありましたが、外されないまま公開が続きました。
 *  ★同じ形のものを作らないでください。人の名前が入るデータを
 *    コードに直接書くと、公開した時点で誰でも読めます。
 *    入れたいものがあれば、貼り付ける欄を作って手元から読ませてください。
 * ============================================================ */

/* -------- これまでのシフト表 -------- */

/**
 * 確定ずみの半月を、新しい順に返します
 *
 * ★キーは '_shift/baguru-2026-09-1' の形なので、
 *   店舗の分だけ拾って、年・月・前後半に読み直します。
 */
function shiftBuiltPeriods() {
  const all = Store.adapter.dump() || {};
  const head = `${SHIFT_STORE}/${state.storeId}-`;
  const out = [];
  Object.keys(all).forEach((k) => {
    if (k.indexOf(head) !== 0) return;
    const hit = k.slice(head.length).match(/^(\d{4})-(\d{2})-([12])$/);
    if (!hit) return;
    if (shiftPhaseOf(all[k] || {}) !== SHIFT_BUILT) return;
    out.push({ y: Number(hit[1]), m: Number(hit[2]), half: Number(hit[3]) });
  });
  out.sort((a, b) => (b.y - a.y) || (b.m - a.m) || (b.half - a.half));
  return out;
}

function openShiftPast() {
  const list = shiftBuiltPeriods();
  el.shiftPastList.innerHTML = '';
  if (!list.length) {
    el.shiftPastList.innerHTML = '<p class="modal__note">確定したシフトは、まだありません。</p>';
  }
  list.forEach((p) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'past-item';
    const main = document.createElement('b');
    main.textContent = shiftRangeLabel(p.y, p.m, p.half);
    const sub = document.createElement('span');
    sub.textContent = `${p.y}年${p.m}月 ${p.half === 1 ? '前半' : '後半'}`;
    b.append(main, sub);
    b.addEventListener('click', () => {
      closeShiftPast();
      shiftGo(p.y, p.m, p.half);
      openShiftSheet();
    });
    el.shiftPastList.appendChild(b);
  });
  el.shiftPastModal.classList.remove('is-hidden');
}

function closeShiftPast() {
  el.shiftPastModal.classList.add('is-hidden');
}

/**
 * iPhone や iPad か
 *
 * ★iPadOS は「Macintosh」と名乗るので、指で触れるかどうかも見ます
 *   （指で触れる Mac はありません）。
 */
function isTouchApple() {
  const ua = navigator.userAgent || '';
  if (/iPhone|iPod|iPad/.test(ua)) return true;
  return /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
}

/**
 * 印刷する
 *
 * ★iPhone・iPad で画面をそのまま刷ると、3つ困ったことが起きます。
 *   ・「このWebサイトから自動的に印刷することは禁止されています」と聞かれる
 *   ・向きが縦のままで始まる
 *   ・横にしても、幅の合わせ方がパソコンと違うので2枚に分かれる
 *   どれもこちらでは直せない（ブラウザが決めている）ので、
 *   A4横1枚のPDFを作って渡します。出てきた画面で「プリント」を選べば刷れます。
 */
function printShiftSheet() {
  if (isTouchApple()) return saveShiftFile('pdf');
  return window.print();
}

function openShiftSheet() {
  renderShiftSheet();
  el.shiftPrintNote.classList.toggle('is-hidden', !isTouchApple());
  // 印刷したときに、この表だけが紙に出るようにするための目印（css の @media print）
  document.body.classList.add('print-shift');
  el.shiftSheetModal.classList.remove('is-hidden');
}

function closeShiftSheet() {
  el.shiftSheetModal.classList.add('is-hidden');
  document.body.classList.remove('print-shift');
}

/** 画像（JPEG）で保存する */
function saveShiftImage() {
  return saveShiftFile('jpg');
}

/** PDFで保存する */
function saveShiftPdf() {
  return saveShiftFile('pdf');
}

/**
 * シフト表をファイルにして渡す
 *
 *  パソコン … 保存先を選ぶ画面が出ます。Finder のどこにでも置けます
 *             （前に保存した場所を覚えているので、2回目からは1回押すだけです）
 *  iPhone   … 共有の画面が出ます。そのままLINEに送るか、ファイルに保存できます
 *  それ以外 … 普段のダウンロードになります
 *
 *  ★保存先を選ぶ画面は、押したその場で開きます。
 *    先に絵を作ってから開くと、ブラウザが「押した流れ」と見なさなくなり、
 *    画面が出ないことがあるためです。
 */
async function saveShiftFile(kind) {
  const isPdf = kind === 'pdf';
  const name = shiftFileName(isPdf ? 'pdf' : 'jpg');
  const type = isPdf ? 'application/pdf' : 'image/jpeg';

  const make = async () => {
    // ★2枚に分ける店舗（popo）は、1枚ずつ描きます
    const pages = shiftSheetPages();
    const canvases = pages.map((model) => {
      const c = document.createElement('canvas');
      drawShiftSheet(c, model);
      return c;
    });
    // ★字の大きさは、全部の紙で1つにそろえます（2026-10-22、ko-dai さん「均等になるように」）。
    //   小さい字になった紙に合わせて、大きい字の紙だけ描き直します（1枚の店舗は描き直しません）
    const 字 = Math.min(...canvases.map((c) => c.shiftNamePx || Infinity));
    canvases.forEach((c, i) => {
      if (isFinite(字) && c.shiftNamePx > 字 + 0.01) drawShiftSheet(c, pages[i], undefined, 字);
    });
    // ★細い線と小さい字がつぶれないよう、高めにします（0.92だと字のふちがにじみます）
    const 焼く = (c) => new Promise((r) => c.toBlob(r, 'image/jpeg', 0.95));

    if (isPdf) {
      const jpegs = [];
      for (const c of canvases) {
        const one = await 焼く(c);
        if (!one) return null;
        jpegs.push(new Uint8Array(await one.arrayBuffer()));
      }
      return makePdf(jpegs, canvases[0].width, canvases[0].height);
    }

    // 画像は1つのファイルにしたいので、2枚目を下につなげます
    // （LINEに送るときに2つに分かれていると、片方だけ見て終わることがあります）
    if (canvases.length === 1) return 焼く(canvases[0]);
    const 縦 = document.createElement('canvas');
    縦.width = canvases[0].width;
    縦.height = canvases.reduce((h, c) => h + c.height, 0);
    const cx = 縦.getContext('2d');
    cx.fillStyle = '#ffffff';
    cx.fillRect(0, 0, 縦.width, 縦.height);
    let y = 0;
    canvases.forEach((c) => { cx.drawImage(c, 0, y); y += c.height; });
    return 焼く(縦);
  };

  if (window.showSaveFilePicker) {
    let handle;
    try {
      handle = await window.showSaveFilePicker({
        suggestedName: name,
        // id を付けておくと、前に保存した場所から開いてくれます
        id: 't3works-shift',
        startIn: 'documents',
        types: [{
          description: isPdf ? 'PDF' : 'JPEG画像',
          accept: isPdf ? { 'application/pdf': ['.pdf'] } : { 'image/jpeg': ['.jpg', '.jpeg'] },
        }],
      });
    } catch (e) {
      return;   // 「キャンセル」を押しただけなので、何も言いません
    }
    const blob = await make();
    if (!blob) return;
    const w = await handle.createWritable();
    await w.write(blob);
    await w.close();
    el.shiftWishNote.textContent = `${name} を保存しました`;
    return;
  }

  const blob = await make();
  if (!blob) return;
  await handOut(new File([blob], name, { type }), name);
}

function shiftFileName(ext) {
  const store = getStore(state.storeId);
  const [a, b] = shiftRangeLabel(state.y, state.m, shiftHalf).split('〜');
  return `${store.name}シフト_${state.y}_${a.replace('/', '-')}-${b.replace('/', '-')}.${ext}`;
}

/**
 * できたファイルを渡す（保存先を選ぶ画面が使えない端末むけ）
 *
 * iPhone では「共有」から、そのままLINEに送れます。
 * 共有が使えない端末では、普段のダウンロードにします。
 */
async function handOut(file, name) {
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      // ★`title` は渡しません。**LINEがそれを文として一緒に送ります**
      //   （「バグるシフト_2026_9-16-9-30.jpg」が画像の前に流れていました。
      //     2026-09-13、ko-dai の指摘）。画像だけを送りたいので外します。
      //   ★ファイルの名前は消えません。`new File(…, name)` で持っているので、
      //     「ファイルに保存」したときの名前は今までどおりです。
      await navigator.share({ files: [file] });
      return;
    }
  } catch (e) {
    // 共有をやめただけのこともあるので、ここでは何も言いません
    if (e && e.name === 'AbortError') return;
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}


/** さっき取りに行った「店舗/日付」。同じ日で何度も取りに行かないための目印 */
let lastDayPulled = '';

/**
 * 描き直しても、見ている行を動かしません（2026-10-01、ko-dai さんの指示。js/sync.js の 位置を保って）
 *
 * ★同期の他にも、あとから自動で描き直す所があります（ジャーナルの昨年の売上・日ごとの数の読み込み など）。
 *   どこから呼ばれても、ここを通れば同じ守りが効きます。
 * ★画面を選んだときの「一番上へ」は、呼んだ側が描き直しのあとで scrollTo(0, 0) します。そちらは変わりません。
 * ★試験の中など、js/sync.js がないときは、そのまま描きます。
 */
function render() {
  if (typeof 位置を保って === 'function') 位置を保って(render中身);
  else render中身();
}

function render中身() {
  el.appTitle.textContent = APP_NAME;
  el.appCompany.textContent = APP.company;
  renderWho();

  // 会社ロゴ（読めなければ枠ごと隠す）
  const logoSrc = APP.logo ? ASSET_BASE + APP.logo : '';
  if (logoSrc && el.appLogo.getAttribute('src') !== logoSrc) {
    el.appLogo.addEventListener('error', () => el.appLogo.parentElement.classList.add('is-hidden'), { once: true });
    el.appLogo.src = logoSrc;
  }

  const isStores = state.view === 'stores';
  const isTasks = state.view === 'tasks';
  const isReport = state.view === 'report';
  const isDay = state.view === 'day';
  const isWeek = state.view === 'week';
  const isWeekAll = state.view === 'weekall';
  const isExpense = state.view === 'expense';
  const isCatch = state.view === 'catch';
  const isSettle = state.view === 'settle';
  const isMeeting = state.view === 'meeting';
  const isShift = state.view === 'shift';
  const isCash = state.view === 'cash';
  const isTrain = state.view === 'train';
  const isToday = state.view === 'today';

  /* お金の画面にいるあいだは body に印を付けます。
     入力画面や確認ダイアログは画面をまたいで使い回しているので、
     この印を見てボタンの色を青から緑に切り替えます */
  document.body.classList.toggle('is-money', isExpense || isCatch || isSettle || isMeeting);
  /* 会議資料は横に長い表を出すので、そのあいだだけページの幅をひろげます */
  document.body.classList.toggle('is-wide', isMeeting);

  /* ---- 今日のシフト（店舗に属さない画面）。出し入れは、この1行だけで決めます ----
     ★下の3つの道（業務選択・店舗選択・その他の画面）のどれを通っても、ここで隠れます */
  if (el.viewToday) el.viewToday.classList.toggle('is-hidden', !isToday);
  if (isToday && el.viewToday) {
    document.documentElement.style.setProperty('--store', APP.accent || '#2b7fd4');
    document.title = `今日のシフト｜${APP_NAME}`;
    el.storeTabs.classList.add('is-hidden');
    el.storeHead.classList.add('is-hidden');
    el.dayTabs.classList.add('is-hidden');
    document.body.classList.add('no-daytabs');
    // ★シフトの小窓と同じ幅（1100px まで）で出します。シフトの画面の「幅を広げる印」が残っていたら外します
    document.body.classList.remove('is-shift-wide');
    // ★他の画面は、名前を書き並べずに全部隠します（画面が増えたとき、ここに足し忘れると2つ重なって出るため）
    document.querySelectorAll('main > section.view').forEach((v) => {
      if (v !== el.viewToday) v.classList.add('is-hidden');
    });
    renderToday();
    renderSyncStatus();
    return;
  }

  /* ---- 業務選択画面：店舗の見出しだけ出して、業務の中身は出さない ---- */
  if (isTasks) {
    const store = getStore(state.storeId);
    document.documentElement.style.setProperty('--store', store.color);
    document.title = `${store.name}｜${APP_NAME}`;
    el.storeTabs.classList.remove('is-hidden');
    el.storeHead.classList.add('is-hidden');
    el.dayTabs.classList.add('is-hidden');
    document.body.classList.add('no-daytabs');
    el.viewStores.classList.add('is-hidden');
    el.viewDay.classList.add('is-hidden');
    el.viewWeek.classList.add('is-hidden');
    el.viewWeekAll.classList.add('is-hidden');
    el.viewMonth.classList.add('is-hidden');
    el.viewReport.classList.add('is-hidden');
    el.viewExpense.classList.add('is-hidden');
    el.viewCatch.classList.add('is-hidden');
    el.viewSettle.classList.add('is-hidden');
    el.viewMeeting.classList.add('is-hidden');
    el.viewShift.classList.add('is-hidden');
    el.viewCash.classList.add('is-hidden');
    el.viewTrain.classList.add('is-hidden');
    el.viewTasks.classList.remove('is-hidden');
    renderStoreTabs();
    renderTaskPicker();
    renderSyncStatus();
    return;
  }
  el.viewTasks.classList.add('is-hidden');

  /* ---- 店舗選択画面：店舗に属する部品は全て隠す ---- */
  if (isStores) {
    document.documentElement.style.setProperty('--store', APP.accent || '#2b7fd4');
    document.title = APP_NAME;
    el.storeTabs.classList.add('is-hidden');
    el.storeHead.classList.add('is-hidden');
    el.dayTabs.classList.add('is-hidden');
    document.body.classList.add('no-daytabs'); // お知らせバーの位置を下げるため
    el.viewDay.classList.add('is-hidden');
    el.viewWeek.classList.add('is-hidden');
    el.viewWeekAll.classList.add('is-hidden');
    el.viewMonth.classList.add('is-hidden');
    el.viewReport.classList.add('is-hidden');
    el.viewExpense.classList.add('is-hidden');
    el.viewCatch.classList.add('is-hidden');
    el.viewSettle.classList.add('is-hidden');
    el.viewMeeting.classList.add('is-hidden');
    el.viewShift.classList.add('is-hidden');
    el.viewCash.classList.add('is-hidden');
    el.viewTrain.classList.add('is-hidden');
    el.viewStores.classList.remove('is-hidden');
    renderStorePicker();
    renderSyncStatus();
    return;
  }

  el.viewStores.classList.add('is-hidden');
  el.storeTabs.classList.toggle('is-hidden', isWeekAll || isExpense || isCatch || isSettle || isMeeting);
  // 週間掃除は週ごとに送って見る画面なので、日タブは出しません
  const noDays = isReport || isWeek || isWeekAll || isExpense || isCatch || isSettle
    || isMeeting || isShift || isTrain;
  el.dayTabs.classList.toggle('is-hidden', noDays);
  document.body.classList.toggle('no-daytabs', noDays);

  const store = getStore(state.storeId);
  document.documentElement.style.setProperty('--store', store.color);
  document.title = `${store.name}｜${APP_NAME}`;
  el.storeName.textContent = store.name;
  fillLogo(el.storeLogo, store);

  // 定休日をいつでも見えるように、店舗名の横に出しておく
  const closedDows = Closed.dows(store.id);
  el.storeClosedBadge.classList.toggle('is-hidden', closedDows.length === 0);
  if (closedDows.length) {
    el.storeClosedBadge.textContent = '毎週' + closedDows.map((n) => DOW[n]).join('・') + '曜定休';
  }
  // シフトの画面のときだけ、店舗名の横に「QR・URL」（→ shiftQrBtnSync）
  shiftQrBtnSync(isShift);

  renderStoreTabs();
  renderMonthTabs();
  renderDayTabs();

  // 全店舗の画面は店舗に属さないので、店舗見出しごと隠す
  el.storeHead.classList.toggle('is-hidden', isReport || isWeekAll || isExpense || isCatch || isSettle || isMeeting);
  // 週間掃除は2週間ずつ送るので、年・月タブは使いません
  el.storeHead.classList.toggle('is-weekview', isWeek || isShift || isTrain);
  // いま開いている業務の名前（タップで業務の一覧に戻ります）
  const task = getTask(state.view);
  if (task) el.taskBarName.textContent = task.name;

  el.viewDay.classList.toggle('is-hidden', !isDay);
  el.viewWeek.classList.toggle('is-hidden', !isWeek);
  el.viewWeekAll.classList.toggle('is-hidden', !isWeekAll);
  el.viewMonth.classList.toggle('is-hidden', state.view !== 'month');
  el.viewReport.classList.toggle('is-hidden', !isReport);
  el.viewExpense.classList.toggle('is-hidden', !isExpense);
  el.viewCatch.classList.toggle('is-hidden', !isCatch);
  el.viewSettle.classList.toggle('is-hidden', !isSettle);
  el.viewMeeting.classList.toggle('is-hidden', !isMeeting);
  el.viewShift.classList.toggle('is-hidden', !isShift);
  el.viewCash.classList.toggle('is-hidden', !isCash);
  el.viewTrain.classList.toggle('is-hidden', !isTrain);
  // ★シフトの画面だけ、横幅の上限（1100px）を外します。
  //   iPadやパソコンの広い画面で、横に並べる日数を増やすためです
  document.body.classList.toggle('is-shift-wide', isShift);

  // 精算履歴から離れたら、必ず「見るだけ」に戻します
  // （ブラウザの戻るで帰ってきたときも、開けっぱなしにしないため）
  if (!isSettle) settleUnlocked = false;

  // ★クローズの日を開いたら、その場で最新を取りに行きます。
  //   「アプリを開いたのに、さっき誰かが提出した分が出ない」を防ぎます
  if (isDay) {
    const here = `${state.storeId}/${ymd(state.y, state.m, state.d)}`;
    if (here !== lastDayPulled) {
      lastDayPulled = here;
      Sync.scheduleFlush(200);
    }
  }

  // ★今日のクローズを開いているあいだだけ、10秒おきに取りに行きます。
  //   同じ日を何人かで見るのはこの画面だけなので、ここだけ早くします
  //   （ずっと10秒おきにすると、Apps Script の1日の上限に当たります）
  const wasHot = Sync.hot;
  Sync.hot = isDay && ymd(state.y, state.m, state.d) === ymd(TODAY.y, TODAY.m, TODAY.d);
  // ★見ている店舗。他の端末の記録が届いて速くなる（3秒おき）のは、この店舗の記録のときだけです（js/sync.js）
  Sync.店舗 = state.storeId || '';
  if (Sync.hot !== wasHot && typeof Sync._loop === 'function') Sync._loop();

  if (isShift) renderShift();
  else if (isTrain) renderTrain();
  else if (isCash) renderCash();
  else if (isMeeting) renderMeeting();
  else if (isSettle) renderSettle();
  else if (isCatch) renderCatch();
  else if (isExpense) renderExpense();
  else if (isReport) renderReport();
  else if (isDay) renderDayView();
  else if (isWeek) renderWeekView();
  else if (isWeekAll) renderWeekAll();
  else renderMonthView();

  renderSyncStatus();
}

/* ============================================================
 *  セクションの折りたたみ状態（店舗ごとに記憶）
 * ============================================================ */
const FOLD_KEY = APP.storageKey + ':folded';

function foldedSet() {
  try {
    return new Set(JSON.parse(localStorage.getItem(FOLD_KEY) || '[]'));
  } catch (e) {
    return new Set();
  }
}
function isFolded(sectionId) {
  return foldedSet().has(`${state.storeId}:${sectionId}`);
}
function setFolded(sectionId, folded) {
  const set = foldedSet();
  const key = `${state.storeId}:${sectionId}`;
  if (folded) set.add(key);
  else set.delete(key);
  localStorage.setItem(FOLD_KEY, JSON.stringify([...set]));
}

/* ============================================================
 *  誤チェック防止の確認ダイアログ
 *  askConfirm(...).then(ok => ...) で使う
 * ============================================================ */
let confirmResolve = null;

function askConfirm({ item, message, okLabel, danger }) {
  el.confirmItem.textContent = item || '';
  el.confirmMessage.textContent = message || '';
  el.confirmOk.textContent = okLabel || 'はい';
  el.confirmOk.classList.toggle('btn--danger', !!danger);
  el.confirmDialog.classList.remove('is-hidden');
  setTimeout(() => el.confirmOk.focus(), 50);

  return new Promise((resolve) => {
    confirmResolve = resolve;
  });
}

function closeConfirm(answer) {
  if (el.confirmDialog.classList.contains('is-hidden')) return;
  el.confirmDialog.classList.add('is-hidden');
  const resolve = confirmResolve;
  confirmResolve = null;
  if (resolve) resolve(answer);
}

/* ============================================================
 *  共有同期の状態表示・PIN
 * ============================================================ */
function renderSyncStatus() {
  const st = Sync.status();
  el.syncChip.classList.toggle('is-hidden', st.kind === 'off');
  if (st.kind !== 'off') {
    // 文字は出さず、形と色だけで見せます（狭いヘッダーでも場所を取らないため）。
    // 「未送信 3件」などの詳しい説明は、設定の画面と長押しの吹き出しに出ます。
    el.syncChip.className = 'sync-chip sync-chip--' + st.kind;
    el.syncChip.innerHTML = Sync.iconSvg(st.kind);
    el.syncChip.title = st.text + '（タップで今すぐ同期）';
    el.syncChip.setAttribute('aria-label', '同期の状態：' + st.text);
  }

  // 設定画面の説明も、共有版かどうかで出し分ける
  el.syncField.classList.toggle('is-hidden', !Sync.enabled());
  /* ★共有していないとき（プレビュー）は、**「番号を入れる」ボタンだけ**を隠します。
       押すと合言葉から聞く画面が出て、プレビューの約束
       （「PINを聞かれず、通信もしません」＝道具/プレビューを作る.py）を破るためです。
     ★★**「番号」の欄そのものは消しません。**はじめ欄ごと隠して出しましたが、
       記憶 `demo-account-gating` の決まりに反していました
       （「見本のときに隠してよいのは**本物のデータを書き換えてしまうボタン**だけ。
       見るだけの部品は出す」「意味のないボタンは**その1つだけ**消す。まとめて帯ごと消さない」）。
       帯ごと消すと、**プレビューから「番号」の欄の見た目を確かめる道がなくなります**
       （マニュアルは絵を手で組み直すことになりました）。2026-09-22 に直しました。 */
  el.codeChange.classList.toggle('is-hidden', !Sync.enabled());
  if (Sync.enabled()) {
    const n = Sync.outbox().length;
    // 最終同期の時刻も出しておく。届かないときの切り分けに使えます
    const t = Sync.lastSyncAt;
    const at = t ? `（最終同期 ${t.getHours()}:${String(t.getMinutes()).padStart(2, '0')}）` : '';
    // ★静かに送り直している最中は空になります（Sync.shownError）。赤と同じ条件で出します
    el.syncInfo.textContent = Sync.shownError()
      ? `${Sync.shownError()}（未送信 ${n}件。つながり次第、自動で送られます）`
      : n
        ? `未送信 ${n}件。まもなく送信されます。${at}`
        : `全店舗と同期できています。${at}`;
  }
}

/* ★ヘッダーに「〇〇さんのアカウント」を出します。
     名前はサーバーが返したものです（端末は名簿を持ちません）。 */
function renderWho() {
  const 名 = Sync.myName();
  el.appWho.textContent = 名 ? `${名}さんのアカウント` : '';
  el.appWho.classList.toggle('is-hidden', !名);
}

/* ★設定の「番号」の行（配達記録の renderCodeInfo と同じ文です。本部、2026-09-22）

   ★**名前が出るのはサーバーが返したときだけです。**端末は名簿を持ちません。
     番号は入っているのに名前が出ないときは、まだ一度も同期が通っていないか、
     登録されていない番号です（「入っています」と言い切らないのはそのためです）。 */
function renderCodeInfo() {
  const 名 = Sync.myName();
  el.codeInfo.textContent = 名
    ? `「${名}」の番号が入っています。`
    : Sync.code()
      ? '番号は入っていますが、まだ確かめられていません。「今すぐ同期」を押してください。'
      : '番号は入っていません。';
}

/* ★「PINを入れ直す」から開いたときだけ true。
     前は同じ入口を通っていたので、**PINが入っている端末では番号の欄しか出ず、
     PINを入れ直せませんでした**（配達記録と同じ穴。マニュアルの指摘、本部が直しました 2026-09-22）。 */
let PINを入れ直す = false;

function openPinModal(message, opts = {}) {
  PINを入れ直す = !!opts.入れ直す;
  el.pinInput.value = '';
  el.pinError.textContent = message || '';
  // ★PINが入っているなら、聞くのは番号だけです（「PINを入れ直す」のときを除きます）
  const pin済み = !!Sync.pin() && !PINを入れ直す;
  el.pinInput.closest('.pin-row').classList.toggle('is-hidden', pin済み);
  // ★入れ直すときは番号の欄を出しません（番号は設定の「番号」から別に入れます）
  el.codeField.classList.toggle('is-hidden', PINを入れ直す);
  document.getElementById('pinTitle').textContent = PINを入れ直す
    ? '合言葉（PIN）を入れ直してください'
    : pin済み ? 'あなたの番号を入れてください' : '合言葉（PIN）を入力してください';
  el.pinMessage.innerHTML = PINを入れ直す
    ? '新しい合言葉を入れて「開く」を押します。<br>まちがっていたときは、いまの合言葉のままにします。'
    : pin済み
      ? '誰が入力したかが分かるようにするための、あなただけの番号です。<br>'
      + '一度入れれば、この端末では次回から不要です。'
      : '全店舗で共有しているデータを開くために必要です。<br>'
      + '一度入力すれば、この端末では次回から不要です。';
  el.codeInput.value = Sync.code();
  /* 「あとで」は、**PINが通っているあいだだけ**出します。
     ★ここを出しておかないと、番号を配り終える前に全員が止まります
     ★★ただし**サーバーが番号を求めているとき（締めつけ後）は出しません。**
        あとで閉じても同期できず、赤いまま何もできなくなるためです。
        この画面は背景を押しても閉じません（`pinModal` の backdrop に data-close がありません）。
        つまり**番号を入れるまで閉じられない**のが、締めつけ後の正しい形です（2026-09-16）。 */
  el.codeLater.classList.toggle('is-hidden', !pin済み || !!Sync.needStaffCode);
  // 「やめる」は入れ直すときだけです（はじめての合言葉は、入れるまで閉じません）
  el.pinCancel.classList.toggle('is-hidden', !PINを入れ直す);
  el.pinModal.classList.remove('is-hidden');
  setTimeout(() => (pin済み ? el.codeInput : el.pinInput).focus(), 50);
}

/**
 * 「PINを入れ直す」（配達記録と同じ形。本部、2026-09-22）
 *
 * ★確かめは `Sync.ping()` で1回だけします。
 *   ・同期（flush）は、まちがったPINを受け取ると**端末のPINを消します**（js/sync.js の bad_pin）。
 *     入れ直しをまちがえただけで、今まで動いていたPINまでなくなるので使いません。
 *     ping はPINを消しません。だめだったら、入れ直す前のPINに戻します
 *   ・まちがったPINの ping も、同期と同じ締め出しの数（pinFail）に数えられます。
 *     10分に10回で**全店舗が約10分締め出されます。**自動で送り直さないこと。
 *     二度押しで2回飛ばないよう、確かめ中は受け付けません
 */
let PINを確かめ中 = false;

async function PINを入れ替える() {
  if (PINを確かめ中) return;
  const pin = toHalfWidth(el.pinInput.value).trim();
  if (!pin) { el.pinError.textContent = 'PINを入力してください。'; return; }
  const 前のPIN = Sync.pin();
  PINを確かめ中 = true;
  el.pinError.textContent = '確認中…';
  try {
    Sync.setPin(pin);
    const res = await Sync.ping();
    // ★need_staff_code は「PINは合っている。番号が要る」という返事です
    if (res.ok || res.code === 'need_staff_code') {
      PINを入れ直す = false;
      if (!res.ok) { openPinModal('合言葉は通りました。番号を入れてください。'); return; }
      el.pinModal.classList.add('is-hidden');
      renderWho();
      Sync.start(); render();
      Sync.scheduleFlush(0);
      return;
    }
    // だめだったときは、入れ直す前のPINに戻します（消さずに残す）
    if (前のPIN) Sync.setPin(前のPIN); else Sync.clearPin();
    el.pinError.textContent = res.code === 'bad_pin'
      ? 'PINが違います。入れ直す前のPINのままにしてあります。'
      : res.code === 'locked'
        ? 'PINの入力を続けて間違えたため、しばらく受け付けません（約10分）。入れ直す前のPINのままにしてあります。'
        : `${res.error || '確かめられませんでした。'}（入れ直す前のPINのままにしてあります）`;
  } finally {
    PINを確かめ中 = false;
  }
}

/** 番号だけを聞きたいとき（PINは通っている） */
function askStaffCode(message) {
  openPinModal(message || '');
}

async function submitPin() {
  if (PINを入れ直す) return PINを入れ替える();
  // 全角で入れても通るように、半角に直してから確かめます
  if (Sync.pin()) {
    // PINは通っています。番号だけ確かめます
    const code = toHalfWidth(el.codeInput.value).trim();
    if (!code) { el.pinError.textContent = '番号を入れてください。'; return; }
    el.pinError.textContent = '確認中…';
    Sync.setCode(code);
    const res = await Sync.ping();
    if (res.ok && res.who) {
      el.pinModal.classList.add('is-hidden');
      renderWho();
      Sync.start(); render();
      // ★たまっている分をすぐ送ります（番号が要ると言われて止まっていた分です）
      Sync.scheduleFlush(0);
    } else if (res.ok) {
      /* ★通ったのに「誰か」が返ってこない＝**登録されていない番号**です。
           番号を必須にする前は、サーバーが止めないので通ってしまいます。
           前はそのまま閉じていたので、**違う番号でも入れたように見えました**（2026-09-16）。 */
      Sync.clearCode();
      renderWho();
      el.pinError.textContent = 'この番号は登録されていません。渡された6桁を確かめてください。';
    } else {
      // ★番号がまちがっていても、PINは消しません
      el.pinError.textContent = res.error || 'この番号は使えません。';
    }
    return;
  }
  const pin = toHalfWidth(el.pinInput.value).trim();
  if (!pin) { el.pinError.textContent = 'PINを入力してください。'; return; }
  el.pinError.textContent = '確認中…';
  Sync.setPin(pin);
  const code = toHalfWidth(el.codeInput.value).trim();
  if (code) Sync.setCode(code);
  await Sync.flush();
  if (Sync.pin()) {
    el.pinModal.classList.add('is-hidden');
    renderWho();
    Sync.start();
    render();
  } else {
    el.pinError.textContent = Sync.lastError || 'PINが違います。もう一度入力してください。';
  }
}

/* ============================================================
 *  設定モーダル
 * ============================================================ */
/* ------------------------------------------------------------
 *  端末の保存の使い具合（設定の画面に出します）
 *
 *  なぜ出すか … 「保存できません」が起きるまで、誰も残りが分からないためです。
 *  数字が上限に近づいてきたら、古い月を落とす手当てをします。
 * ---------------------------------------------------------- */
function renderStoreUsage() {
  const box = document.getElementById('storeUsage');
  if (!box) return;
  const u = Store.usage();
  const mb = u.mb < 0.1 ? u.mb.toFixed(2) : u.mb.toFixed(1);
  const where = u.isOld
    ? `古い置き場所です。<b>${mb}MB / 目安5MB</b>`
    : `新しい置き場所（数百MBまで置けます）。<b>${mb}MB</b>`;
  const warn = u.isOld && u.mb > 3.5
    ? '<br><b>★上限に近づいています。</b>' : '';
  box.innerHTML = `${where}　記録 ${u.keys}件${warn}`;
}

function openModal() {
  renderSyncStatus();
  renderCodeInfo();
  // ヘッダーのしるしが何を表しているかの一覧（実物と同じ絵を並べます）
  el.syncLegend.innerHTML = Sync.legendHtml();
  /* ★赤くなった記録。**開いたときに書きます。**
       赤は次の同期が通った瞬間に消えるので、その場で見張らせるのではなく、
       あとから読める形にしてあります（2026-09-14） */
  if (el.syncLog) el.syncLog.innerHTML = Sync.logHtml();
  // 版の番号。困ったときに「この番号を教えて」と聞くためのものです
  const v = Updater.current();
  el.appVersionText.innerHTML = v
    ? `今入っているのは <b>${v}</b> です。`
    : '（手元で開いているため、版の番号はありません）';
  renderStoreUsage();
  el.modal.classList.remove('is-hidden');
  // スマホでいきなりキーボードが出ないよう、自動フォーカスはしない
}

function closeModal() {
  el.modal.classList.add('is-hidden');
}

/* ============================================================
 *  イベント登録
 * ============================================================ */
function bindEvents() {
  /* 業務の一覧へ戻る */
  $('taskBar').addEventListener('click', goTasks);
  // 業務のページから、店舗選択まで一気に戻る
  $('taskBarHome').addEventListener('click', goHome);
  $('tasksBackBtn').addEventListener('click', goHome);

  /* 年送り */
  $('prevYear').addEventListener('click', () => {
    state.y--;
    state.d = Math.min(state.d, daysInMonth(state.y, state.m));
    writeHash(); render();
  });
  $('nextYear').addEventListener('click', () => {
    state.y++;
    state.d = Math.min(state.d, daysInMonth(state.y, state.m));
    writeHash(); render();
  });
  $('todayBtn').addEventListener('click', () => {
    state.y = TODAY.y; state.m = TODAY.m; state.d = TODAY.d;
    goToDay();
    writeHash(); render();
  });

  /* その日の担当者 */
  el.staffSelect.addEventListener('change', () => {
    const dateStr = ymd(state.y, state.m, state.d);
    Store.setStaff(state.storeId, dateStr, el.staffSelect.value);
    el.staffSelect.classList.toggle('is-empty', !el.staffSelect.value);
    refreshProgress();
  });

  /* 申し送りメモ（入力が止まったら保存） */
  let noteTimer = null;
  const saveNote = () => {
    Store.setNote(state.storeId, ymd(state.y, state.m, state.d), el.note.value);
    refreshProgress();
  };
  el.note.addEventListener('input', () => {
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => { noteTimer = null; saveNote(); }, 600);
  });
  el.note.addEventListener('blur', () => { clearTimeout(noteTimer); noteTimer = null; saveNote(); });

  /* 週間掃除の備考（入力が止まったら保存）
     ★どの行に書くか・どれだけ送るかは、週間掃除の見出しの関数が決めます（2026-11-25、本部。週間掃除の願い。決裁.md）：
       weekNoteKey() … 備考を書く行（月単位の店舗は M<YYYY-MM>、それ以外は W<期の1週目>）
       stepWeekView(dir)・stepWeekAll(dir) … 日を動かすだけ（writeHash と render は、ここで呼びます）
     ★関数がまだない（古い版の js/app.js の中身と混ざった）ときは、今までどおり2週間で動きます */
  let weekNoteTimer = null;
  const saveWeekNote = () => {
    const 行 = typeof weekNoteKey === 'function' ? weekNoteKey() : weekRecKey(currentPeriod());
    Store.setNote(state.storeId, 行, el.weekNote.value);
    renderSyncStatus();
  };
  el.weekNote.addEventListener('input', () => {
    clearTimeout(weekNoteTimer);
    weekNoteTimer = setTimeout(() => { weekNoteTimer = null; saveWeekNote(); }, 600);
  });
  el.weekNote.addEventListener('blur', () => { clearTimeout(weekNoteTimer); weekNoteTimer = null; saveWeekNote(); });

  /* ------------------------------------------------------------
   *  アプリを閉じる・裏に回すとき
   *
   *  ★申し送りは「打ち終わって0.6秒」で保存しています。打った直後に
   *    閉じられると、その端末にすら残りません。ここで先に保存してから、
   *    ためている分をまとめて送り出します。
   *  ★打ちかけがないときは何もしません（別の画面を見ているときに
   *    空の申し送りで上書きしてしまわないため）。
   * ---------------------------------------------------------- */
  const flushEdits = () => {
    if (noteTimer) { clearTimeout(noteTimer); noteTimer = null; saveNote(); }
    if (weekNoteTimer) { clearTimeout(weekNoteTimer); weekNoteTimer = null; saveWeekNote(); }
    if (typeof Sync !== 'undefined') Sync.flushNow();
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) flushEdits(); });
  window.addEventListener('pagehide', flushEdits);

  /* 週間掃除：やった人を選ぶ */
  el.doerModal.querySelectorAll('[data-doer-close]').forEach((n) =>
    n.addEventListener('click', closeDoerModal)
  );
  el.doerClear.addEventListener('click', clearDoer);

  /* 週間掃除：前・次へ送る（2週間の店舗は2週間ずつ、月単位の店舗は1か月ずつ。決めるのは週間掃除の stepWeekView） */
  const shiftWeek = (dir) => {
    if (typeof stepWeekView === 'function') stepWeekView(dir);
    else goToWeek(addDaysStr(currentPeriod(), dir * 14));
    writeHash();
    render();
  };
  $('weekPrev').addEventListener('click', () => shiftWeek(-1));
  $('weekNext').addEventListener('click', () => shiftWeek(1));
  $('weekToday').addEventListener('click', () => {
    state.y = TODAY.y; state.m = TODAY.m; state.d = TODAY.d;
    writeHash(); render();
  });

  /* 週間掃除：2週間分の提出（提出する人を選ぶまで押せません） */
  el.periodStaff.addEventListener('change', refreshPeriodSubmitBtn);
  el.periodSubmitBtn.addEventListener('click', submitPeriod);
  $('periodUnsubmitBtn').addEventListener('click', unsubmitPeriod);

  /* 6店舗の達成状況 */
  $('weekAllBtn').addEventListener('click', () => openAllStores('weekall'));
  $('weekAllBack').addEventListener('click', goHome);
  // ★どれだけ送るかは週間掃除の stepWeekAll（ないあいだは今までどおり2週間）
  const shiftWeekAll = (dir) => {
    if (typeof stepWeekAll === 'function') stepWeekAll(dir);
    else goToWeek(addDaysStr(currentPeriod(), dir * 14));
    writeHash(); render();
  };
  $('weekAllPrev').addEventListener('click', () => shiftWeekAll(-1));
  $('weekAllNext').addEventListener('click', () => shiftWeekAll(1));
  /* 年の送り。その年の1つ目の期に移ります */
  $('weekAllYearPrev').addEventListener('click', () => shiftWeekAllYear(-1));
  $('weekAllYearNext').addEventListener('click', () => shiftWeekAllYear(1));
  $('weekAllToday').addEventListener('click', () => {
    state.y = TODAY.y; state.m = TODAY.m; state.d = TODAY.d;
    writeHash(); render();
  });
  $('storesWeekAllBtn').addEventListener('click', () => openAllStores('weekall'));

  /* 確認ダイアログ */
  el.confirmOk.addEventListener('click', () => closeConfirm(true));
  el.confirmDialog.querySelectorAll('[data-confirm-cancel]').forEach((n) =>
    n.addEventListener('click', () => closeConfirm(false))
  );

  /* 提出 */
  /* アルバイトの教育 */
  el.trainAdd.addEventListener('click', addTrainee);
  el.trainNewName.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !imeEnter(e)) addTrainee();
  });
  el.trainBack.addEventListener('click', () => { trainPerson = ''; render(); });
  el.trainRemove.addEventListener('click', removeTrainee);
  el.trainDoneHead.addEventListener('click', () => { trainDoneOpen = !trainDoneOpen; render(); });

  /* 現金売上 */
  el.cashFile.addEventListener('change', onCashFile);
  el.cashToNippou.addEventListener('click', writeNippou);
  el.cashShot.addEventListener('click', openShot);
  el.cashSave.addEventListener('click', saveCash);
  el.cashTabDay.addEventListener('click', () => setCashTab('day'));
  el.cashTabWeek.addEventListener('click', () => setCashTab('week'));
  el.cashWeekPrev.addEventListener('click', () => moveCashWeek(-1));
  el.cashWeekNext.addEventListener('click', () => moveCashWeek(1));
  el.cashWeekThis.addEventListener('click', () => moveCashWeek(0));
  el.cashRedo.addEventListener('click', redoCash);
  bindHalfWidthInput(el.cashSales, 'number');
  // ★記録の現金売上を直したら、表の現金売上（日報に書く数）にもそろえます
  el.cashSales.addEventListener('input', journal記録の現金を表へ写す);
  el.shotModal.querySelectorAll('[data-shot-close]').forEach((n) =>
    n.addEventListener('click', () => el.shotModal.classList.add('is-hidden')));
  el.cashOcrLink.addEventListener('click', openOcrText);
  el.ocrCopy.addEventListener('click', copyOcrText);
  el.ocrModal.querySelectorAll('[data-ocr-close]').forEach((n) =>
    n.addEventListener('click', () => el.ocrModal.classList.add('is-hidden')));

  el.submitBtn.addEventListener('click', submitDay);
  el.unsubmitBtn.addEventListener('click', unsubmitDay);

  /* 全店舗提出記録（店舗に属さない画面なので、戻り先は店舗選択） */
  const openAllStores = (view) => {
    state.storeId = '';
    state.view = view;
    writeHash(); render(); window.scrollTo(0, 0);
  };
  $('reportBtn').addEventListener('click', () => openAllStores('report'));
  $('reportBack').addEventListener('click', goHome);
  $('homeBtn').addEventListener('click', goHome);
  $('storesReportBtn').addEventListener('click', () => openAllStores('report'));

  /* 今日のシフト（店舗選択画面 → 店舗を選ぶ → その店舗の今日のシフト） */
  /* ★部品がなければ、何もしません。端末に古い index.html が残ったまま、新しい js/app.js だけが届くことがあります
       （版の印 ?v= はサーバーが見ないため）。そのとき、ここで転ぶとアプリ全体が開かなくなります。
       読み込み直せば新しい index.html が届き、ボタンが出ます */
  const 今日のシフトの口 = [['storesTodayBtn', () => openTodayShift('')], ['todayBack', goHome],
    ['todayPickBack', () => openTodayShift('')]];
  今日のシフトの口.forEach(([id, する]) => { const b = $(id); if (b) b.addEventListener('click', する); });

  /* アルバイトの画面を開く枠（★部品がなければ、何もしません。今日のシフトの口と同じわけです） */
  if ($('ptFrameClose')) $('ptFrameClose').addEventListener('click', ptFrameClose);
  // ヘッダーから別の画面へ移ったら、枠はしまいます（オーナーへは戻りません）
  window.addEventListener('hashchange', ptFrameHide);
  ['homeBtn', 'reportBtn'].forEach((id) => { const b = $(id); if (b) b.addEventListener('click', ptFrameHide); });
  // 画面を回したとき・幅が変わったとき、ヘッダーの下に合わせ直します
  window.addEventListener('resize', () => {
    const 枠 = $('ptFrame');
    if (枠 && !枠.classList.contains('is-hidden')) ptFramePlace();
  });

  /* 立替金 */
  $('storesExpenseBtn').addEventListener('click', () => openAllStores('expense'));
  $('expenseBack').addEventListener('click', goHome);
  $('expenseAddBtn').addEventListener('click', () => openExpenseForm());
  /* -------- シフト -------- */
  el.shiftPrev.addEventListener('click', () => shiftGoStep(-1));
  el.shiftNext.addEventListener('click', () => shiftGoStep(1));
  el.shiftToday.addEventListener('click', shiftGoToday);
  el.shiftWishBtn.addEventListener('click', openShiftWishes);
  el.shiftTakeBtn.addEventListener('click', onShiftTake);
  el.shiftOpenBtn.addEventListener('click', openShiftRecruit);
  el.shiftOpenGo.addEventListener('click', startShiftRecruit);
  document.querySelectorAll('[data-shift-open-close]')
    .forEach((b) => b.addEventListener('click', () => el.shiftOpenModal.classList.add('is-hidden')));
  el.shiftBuildBtn.addEventListener('click', buildShiftDone);
  el.shiftSheetBtn.addEventListener('click', openShiftSheet);
  el.shiftPdfBtn.addEventListener('click', saveShiftPdf);
  el.shiftJpegBtn.addEventListener('click', saveShiftImage);
  el.shiftPickRemove.addEventListener('click', removeShiftPick);
  el.shiftPickFreeGo.addEventListener('click', applyShiftFreeTime);
  el.shiftPickFree.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !imeEnter(e)) applyShiftFreeTime(); });
  bindHalfWidthInput(el.shiftPickFree, 'code');
  el.shiftPickEarlyOn.addEventListener('click', () => setShiftEarly(true));
  el.shiftPickEarlyOff.addEventListener('click', () => setShiftEarly(false));
  el.shiftPickFullOn.addEventListener('click', () => setShiftFull(true));
  el.shiftPickFullOff.addEventListener('click', () => setShiftFull(false));
  el.shiftPickShortGo.addEventListener('click', applyShiftShort);
  el.shiftPickShort.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !imeEnter(e)) applyShiftShort(); });
  bindHalfWidthInput(el.shiftPickShort, 'code');
  el.shiftPrintBtn.addEventListener('click', printShiftSheet);
  el.shiftPastBtn.addEventListener('click', openShiftPast);
  // ★画面の幅が変わったら、並べる日数を決め直します。
  //   iPadを横にしたときや、窓の大きさを変えたときのためです。
  //   日数が変わったときだけ組み直します（毎回だと入力中に消えます）
  let lastCols = 0;
  window.addEventListener('resize', () => {
    if (!el.viewShift || el.viewShift.classList.contains('is-hidden')) return;
    const now = shiftCols(el.shiftDays.clientWidth || window.innerWidth);
    if (now === lastCols) return;
    lastCols = now;
    render();
  });
  document.querySelectorAll('[data-shift-past-close]')
    .forEach((b) => b.addEventListener('click', closeShiftPast));
  document.querySelectorAll('[data-shift-pick-close]')
    .forEach((b) => b.addEventListener('click', closeShiftPick));
  document.querySelectorAll('[data-shift-wish-close]')
    .forEach((b) => b.addEventListener('click', () => el.shiftWishModal.classList.add('is-hidden')));
  document.querySelectorAll('[data-shift-sheet-close]')
    .forEach((b) => b.addEventListener('click', closeShiftSheet));

  el.expenseSave.addEventListener('click', saveExpense);
  // 全角の数字で入れても半角に直します（日本語キーボードのままでも入力できる）
  bindNumericInput(el.expYen);
  bindNumericInput(el.expPeople);
  el.expenseModal.querySelectorAll('[data-close-expense]').forEach((n) =>
    n.addEventListener('click', () => el.expenseModal.classList.add('is-hidden'))
  );
  el.expReceiptSeg.addEventListener('click', (e) => {
    const b = e.target.closest('.seg__btn');
    if (!b) return;
    expReceipt = b.dataset.receipt === '1';
    renderReceiptSeg();
  });
  /* キャッチ集計 */
  $('storesCatchBtn').addEventListener('click', () => openAllStores('catch'));
  $('catchBack').addEventListener('click', goHome);
  $('catchPrev').addEventListener('click', () => shiftMonth(-1));
  $('catchNext').addEventListener('click', () => shiftMonth(1));
  /* ランキングの範囲を切り替える */
  $('rankRange').addEventListener('click', (e) => {
    const b = e.target.closest('.seg__btn');
    if (!b) return;
    rankRange = b.dataset.range;
    [...$('rankRange').children].forEach((n) => n.classList.toggle('is-on', n === b));
    renderCatchRank();
  });
  /* 渡した相手で「その他」を選んだら、名前を書く欄を出す */
  el.expWho.addEventListener('change', renderExpenseForm);
  /* 日付を動かすと「渡した相手」の要る・要らないが変わります（CATCH_WHO_FROM） */
  el.expDate.addEventListener('change', renderExpenseForm);
  el.expDate.addEventListener('input', renderExpenseForm);
  /* まとめた行を開いた「キャッチの明細」 */
  el.catchDetailModal.querySelectorAll('[data-close-catch-detail]').forEach((n) =>
    n.addEventListener('click', closeCatchDetail)
  );
  $('catchThisMonth').addEventListener('click', () => {
    state.y = TODAY.y; state.m = TODAY.m;
    writeHash(); render();
  });

  $('expensePrev').addEventListener('click', () => shiftMonth(-1));
  $('expenseNext').addEventListener('click', () => shiftMonth(1));
  $('expenseThisMonth').addEventListener('click', () => {
    state.y = TODAY.y; state.m = TODAY.m;
    writeHash(); render();
  });

  /* 会議資料。ひらいたときは、入っている月のうち 一番新しい月を出します */
  $('storesMeetingBtn').addEventListener('click', () => {
    const last = latestMeetingMonth();
    if (last) { state.y = last.y; state.m = last.m; }
    openAllStores('meeting');
  });
  $('meetingLastGo').addEventListener('click', () => {
    const to = el.meetingLastGoTo;
    if (!to) return;
    flushMeetingNotes();
    state.y = to.y; state.m = to.m;
    writeHash(); render();
  });
  $('meetingBack').addEventListener('click', () => { flushMeetingNotes(); goHome(); });
  $('meetingPrev').addEventListener('click', () => { flushMeetingNotes(); shiftMonth(-1); });
  $('meetingNext').addEventListener('click', () => { flushMeetingNotes(); shiftMonth(1); });
  $('meetingThisMonth').addEventListener('click', () => {
    flushMeetingNotes();
    state.y = TODAY.y; state.m = TODAY.m;
    writeHash(); render();
  });
  // アプリを閉じたり、他のアプリに移ったときも取りこぼしません
  window.addEventListener('pagehide', flushMeetingNotes);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushMeetingNotes();
  });
  /* iPadを回したときなど、幅が変わったら案内を出し直します。
     どちらか片方だけだと取りこぼす端末があったので、両方かけています
     （同じことを2回やっても害はありません） */
  const watchWidth = () => { if (state.view === 'meeting') updateMeetingScrollHint(); };
  window.addEventListener('resize', watchWidth);
  window.addEventListener('orientationchange', () => setTimeout(watchWidth, 200));
  if (typeof ResizeObserver === 'function') {
    new ResizeObserver(watchWidth).observe(el.meetingTableWrap);
  }
  /* 率と金額の切り替え */
  el.meetingModeSeg.addEventListener('click', (e) => {
    const b = e.target.closest('.seg__btn');
    if (!b) return;
    meetingMode = b.dataset.mode;
    [...el.meetingModeSeg.children].forEach((n) => n.classList.toggle('is-on', n === b));
    renderMeeting();
  });

  /* 日報からの取り込み */
  el.nippouPull.addEventListener('click', pullNippou);

  /* 光熱費の手入力 */
  el.utilEdit.addEventListener('click', openUtilForm);
  el.utilSave.addEventListener('click', saveUtilForm);
  el.utilYear.addEventListener('click', (e) => {
    const b = e.target.closest('.seg__btn');
    if (!b) return;
    utilSide = b.dataset.side;
    [...el.utilYear.children].forEach((n) => n.classList.toggle('is-on', n === b));
    fillUtilForm();
  });
  el.utilModal.querySelectorAll('[data-close-util]').forEach((n) => {
    n.addEventListener('click', () => el.utilModal.classList.add('is-hidden'));
  });

  /* 精算履歴。ひらくたびに「見るだけ」に戻します
     （SETTLE_PAGE_ON が false のあいだは、入口ごと出しません） */
  $('expenseSettleBtn').classList.toggle('is-hidden', !SETTLE_PAGE_ON);
  $('expenseSettleBtn').addEventListener('click', () => {
    settleUnlocked = false;
    openAllStores('settle');
  });
  $('settleBack').addEventListener('click', () => {
    settleUnlocked = false;
    openAllStores('expense');
  });
  el.settleLockBtn.addEventListener('click', () => {
    settleUnlocked = !settleUnlocked;
    renderSettle();
  });
  $('settlePrev').addEventListener('click', () => { state.y -= 1; writeHash(); render(); });
  $('settleNext').addEventListener('click', () => { state.y += 1; writeHash(); render(); });
  $('settleThisYear').addEventListener('click', () => {
    state.y = TODAY.y;
    writeHash(); render();
  });
  el.settleSave.addEventListener('click', saveSettle);
  el.settleClear.addEventListener('click', clearSettle);
  el.settleAccount.addEventListener('input', markSettleChips);
  el.settleModal.querySelectorAll('[data-close-settle]').forEach((n) =>
    n.addEventListener('click', () => el.settleModal.classList.add('is-hidden'))
  );
  $('reportPrev').addEventListener('click', () => shiftDay(-1));
  $('reportNext').addEventListener('click', () => shiftDay(1));
  /* カレンダーの月送り。日は、その月に入る範囲へ寄せます */
  $('reportMonthPrev').addEventListener('click', () => shiftReportMonth(-1));
  $('reportMonthNext').addEventListener('click', () => shiftReportMonth(1));
  /* ミスの記録（クローズと週間掃除で、同じ入力画面を使います） */
  bindMissRange('close', 'missRange');
  bindMissRange('week', 'wmissRange');
  el.missWho.addEventListener('change', renderMissWhoField);
  $('missAdd').addEventListener('click', () => openMissForm('close'));
  $('wmissAdd').addEventListener('click', () => openMissForm('week'));
  el.missSave.addEventListener('click', saveMiss);
  $('missDelete').addEventListener('click', removeMiss);
  el.missModal.querySelectorAll('[data-close-miss]').forEach((n) =>
    n.addEventListener('click', () => el.missModal.classList.add('is-hidden'))
  );
  $('reportToday').addEventListener('click', () => {
    state.y = TODAY.y; state.m = TODAY.m; state.d = TODAY.d;
    writeHash(); render();
  });

  /* この日だけ営業／休業 */
  el.closedToggle.addEventListener('click', toggleDayClosed);
  el.overrideReset.addEventListener('click', () => {
    Closed.setException(state.storeId, ymd(state.y, state.m, state.d), null);
    render();
  });

  /* 共有同期 */
  el.syncChip.addEventListener('click', () => Sync.flush());
  if (el.syncLogClear) {
    el.syncLogClear.addEventListener('click', () => {
      // ★消してよいか聞きます。あとから読むためのものなので、うっかり消すと戻せません
      if (!confirm('赤くなった記録を消します。よろしいですか。')) return;
      Sync.clearLog();
      el.syncLog.innerHTML = Sync.logHtml();
    });
  }
  $('syncNow').addEventListener('click', () => Sync.flush());
  $('pinChange').addEventListener('click', () => { closeModal(); openPinModal('', { 入れ直す: true }); });
  /* ★「番号を入れる」。`入れ直す` を付けないので、PINが入っている端末では**番号の欄だけ**が出ます
       （openPinModal の `pin済み`）。PINがまだの端末では合言葉から聞きます */
  $('codeChange').addEventListener('click', () => { closeModal(); openPinModal(); });
  // 入れ直すのをやめる。PINは入れ直す前のまま（まだ何も変えていません）
  el.pinCancel.addEventListener('click', () => {
    if (PINを確かめ中) return;
    PINを入れ直す = false;
    el.pinModal.classList.add('is-hidden');
  });
  $('pinOk').addEventListener('click', submitPin);
  el.pinInput.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !imeEnter(e)) submitPin(); });
  el.codeInput.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !imeEnter(e)) submitPin(); });
  bindHalfWidthInput(el.codeInput, 'code');
  // ★「番号はあとで」。全員に配り終えるまでのあいだ、誰も止めないための逃げ道です。
  //   マネージで必須に切り替えたあとは、サーバーが止めるのでここは効きません
  el.codeLater.addEventListener('click', () => {
    el.pinModal.classList.add('is-hidden');
    Sync.start(); render();
  });
  bindHalfWidthInput(el.pinInput, 'code');
  // 貼り付けた内容が正しいか目で確かめられるようにする
  $('pinReveal').addEventListener('click', () => {
    const show = el.pinInput.type === 'password';
    el.pinInput.type = show ? 'text' : 'password';
    $('pinReveal').textContent = show ? '隠す' : '表示';
  });

  /* 設定（この端末の設定のみ。項目・担当者・定休日は管理アプリで） */
  el.settingsBtn.addEventListener('click', () => openModal());

  // 「今すぐ最新にする」…控えを捨てて読み直します
  el.forceUpdate.addEventListener('click', () => {
    el.forceUpdate.disabled = true;
    el.forceUpdate.textContent = '読み直しています…';
    Updater.force();
  });
  el.modal.querySelectorAll('[data-close]').forEach((n) => n.addEventListener('click', closeModal));
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!el.confirmDialog.classList.contains('is-hidden')) closeConfirm(false);
    else if (!el.doerModal.classList.contains('is-hidden')) closeDoerModal();
    else if (!el.catchDetailModal.classList.contains('is-hidden')) closeCatchDetail();
    else closeModal();
  });

  /* 戻る／進むボタン、直接URL入力 */
  window.addEventListener('hashchange', () => {
    readHash();
    writeHash(true); // 月間表オフのときなど、読み替えた結果をURLにも反映する
    render();
  });
}

/* ============================================================
 *  起動
 * ============================================================ */
async function init() {
  /* ★起動の見張り（index.html の <head>）が、この印を読みます（2026-09-25）。
       'storage' … 端末の保存を開いているところ ／ true … 最初の描画まで終わった
       ★名前を変えるときは index.html と2か所一緒に。ずれると、全部の端末に帯が出ます
         （test_start_watch.py が見ています） */
  window.T3_START = 'storage';
  readHash();
  writeHash(true);
  bindEvents();

  // ★一番先に保存先を用意します。
  //   ここで待たないと、まだ読み込めていない状態で画面を描いてしまい、
  //   「記録が消えた」ように見えてしまいます。
  //   失敗しても、いままでの場所でそのまま動きます（storage.js の boot）
  Store.onError = showStoreError;
  await Store.boot();
  window.addEventListener('pagehide', () => Store.flushNow());

  // ★途中で終わった作業を、続きからやり直します。
  //   画面に戻ってきたときにも見ます（アプリを裏に回すと通信が切られるため）
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      cashWakeAgain();   // ★画面を隠すと錠は外れます。まだ動いていれば掛け直します
      cashResume();
    }
  });
  window.addEventListener('pageshow', () => cashResume());

  render();
  window.T3_START = true;   // ★起動の見張りへ：最初の描画まで終わりました
  ptFrameFromUrl();          // オーナーのカードから来たとき（?open=parttime）、アルバイトの画面を枠の中に開きます

  // 新しい版が公開されたら画面下で知らせる（PINの有無に関係なく動かす）
  Updater.start();

  // 共有版のとき：PIN未入力なら先に聞く。入力済みならすぐ同期を始める
  if (Sync.enabled()) {
    /* ★サーバーが「番号を入れてください」と言ってきたら、その場で聞きます。
         ★2026-09-16 まで、`Sync.needStaffCode` を**誰も見ていませんでした。**
           締めつけ（マネージの `staffCodeRequired`）を入れると、既にアプリを
           使っている人は**赤い帯が出るだけ**で、どこから番号を入れるのか
           分かりませんでした（「PINを入れ直す」の中にあることを知っている人しか入れられない）。
         ★開くのは1回だけにします。閉じたあとに何度も開くと、操作を妨げます。
           もう一度出したいときは、設定の「PINを入れ直す」から開けます。 */
    let 番号を聞いた = false;
    Sync.onChange = () => {
      renderSyncStatus();
      renderSyncWarn();
      // ★送れたら、提出の札を琥珀色 → 緑に描き直す（クローズ。2026-12-01）
      if (typeof 提出の札を描き直す === 'function') 提出の札を描き直す();
      if (Sync.needStaffCode && !番号を聞いた
          && el.pinModal.classList.contains('is-hidden')) {
        番号を聞いた = true;
        askStaffCode(Sync.lastError || 'あなたの番号を入れてください。');
      }
      if (!Sync.needStaffCode) 番号を聞いた = false;
    };
    if (!Sync.pin()) openPinModal();
    else { Sync.start(); cashResume(); }
    return;
  }

  // 担当者が1人も登録されていなければ、最初に設定を開く
  if (Staff.list().length === 0) openModal();
}

/* ------------------------------------------------------------
 *  端末に保存できなかったときの知らせ
 *
 *  一番こわいのは「チェックしたのに保存されていない」を
 *  誰も気づかないまま閉じてしまうことなので、必ず画面に出します。
 * ---------------------------------------------------------- */
function showStoreError(message) {
  let box = document.getElementById('storeError');
  if (!box) {
    box = document.createElement('div');
    box.id = 'storeError';
    box.className = 'store-error';
    document.body.appendChild(box);
  }
  box.textContent = `⚠ ${message}`;
  box.classList.remove('is-hidden');
}

init();
