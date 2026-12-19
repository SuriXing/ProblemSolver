import { locale, t } from './locale.js';
import { stories, questions } from './letters.js';
import { setAmbience } from './cinema.js';
import { makeOrderDeck } from './order';
import shop from './assets/shop.jpg';
import table from './assets/table.jpg';
import mail from './assets/mail.jpg';
import coast from './assets/shore.jpg';
const images = { shop, table, milkbox: mail };

const $ = (id) => document.getElementById(id);
const stage = $('stage'),
  box = $('box');
const destinations = ['shop', 'table', 'milkbox'];
function localizeHeader() {
  $('classic').textContent = t('classic.label');
  $('info').textContent = t('shell.info');
}
localizeHeader();
locale.on('languageChanged', localizeHeader);
const ui = { page: '', returnTo: 'shop', roundTopic: 0, voice: 0, draft: '', exercise: null };
const btn = (text, action, cls = 'solid') =>
  `<button class="${cls}" data-action="${action}">${text}</button>`;
const go = (text, page, cls = 'outline', discard = false) =>
  `<button class="${cls}" data-page="${page}"${discard ? ' data-discard' : ''}>${text}</button>`;

const note = (i) => `<p class="scenario" lang="en">${stories[i].text}</p>`;
const letter = (text) => `<div class="letter" lang="en"><p>${text}</p></div>`;
function render(html, moveFocus = true) {
  const surface = document.getElementById('stationPanel') || stage;
  surface.innerHTML = html;
  if (!ui.repainting) surface.scrollTop = 0;
  if (moveFocus && !ui.repainting) {
    window.scrollTo(0, 0);
    const title = stage.querySelector('h1');
    if (title) {
      title.tabIndex = -1;
      title.focus({ preventScroll: true });
    }
  }
}
function dialog(title, content, actions) {
  box.innerHTML = `<h2 id="dialogTitle">${title}</h2><p>${content}</p><div class="bar">${actions}</div>`;
  box.showModal();
}
function info() {
  const paragraphs = ['controls', 'stations', 'privacy', 'retention'].map((k) => t('guide.' + k));
  dialog(t('guide.title'), paragraphs.join('<br><br>'), btn(t('guide.ok'), 'dismiss'));
}
function street() {
  const actions =
    go(t('shop.enter'), 'island', 'solid') +
    go(t('shop.write'), 'write') +
    go(t('shop.beach'), 'beach') +
    go('Mentor Table', 'round', 'textlink') +
    go(t('map.lookout'), 'lookout', 'textlink') +
    go(t('shop.study'), 'milkbox', 'textlink');
  const links = [
    ['shop', t('shop.entrance'), t('shop.midnight')],
    ['table', 'Mentor Table', t('shop.table')],
    ['milkbox', t('shop.lab'), t('shop.morning')],
  ];
  ui.redraw = street;
  render(`<section class="scene scene--shop"><img class="art" src="${shop}" alt="${t('shop.image')}"><div class="shade"></div>
 <div class="sceneText"><p class="kicker">${t('shop.kicker')}</p><h1>${t('shell.title')}</h1><p>${t('shop.intro')}</p><div class="coverActions">${actions}</div></div>
 <div class="stageFoot">${links.map(([id, place, label]) => `<button data-page="${id}" class="sceneLink" ${id === 'shop' ? 'aria-current="page"' : ''}><img src="${images[id]}" alt=""><span><small>${place}</small>${label}</span></button>`).join('')}
 <div class="fine">${t('shop.local')}<br>${t('shop.private')}</div></div></section>`);
}
function writing() {
  ui.redraw = writing;
  render(`<section class="wrap"><div class="between">${go(t('desk.back'), '' + ui.returnTo, 'textlink')}<span class="notice">${t('desk.local')}</span></div><h1 class="heading">${t('desk.title')}</h1>
    <div class="write"><div><p class="fine">${t('desk.privacy')}</p></div>
    <div><div class="paper"><label for="draft">${t('desk.dear')}</label><textarea id="draft" maxlength="600" rows="6" autocomplete="off" spellcheck="false" autocorrect="off" placeholder="${t('desk.placeholder')}"></textarea><div class="between">${btn(t('desk.sample'), 'fill', 'textlink')}<small id="count"></small></div></div>
    <div class="bar">${btn(t('desk.fold'), 'fold')}${go(t('desk.cancel'), ui.returnTo, 'outline', true)}</div><p id="hint" class="status" role="status"></p></div></div></section>`);
  const draft = $('draft');
  draft.value = ui.draft;
  draft.oninput = () => {
    ui.draft = draft.value;
    $('count').textContent = ui.draft.length + ' / 600';
    $('hint').textContent = '';
  };
  draft.oninput();
}
function folded() {
  if (!ui.draft.trim()) {
    $('hint').textContent = t('desk.empty');
    $('draft').focus();
    return;
  }
  ui.redraw = folded;
  render(
    `<section class="wrap"><p class="notice">${t('desk.preview')}</p><h1 class="heading">${t('desk.review')}</h1><div class="paper folded"><p id="copy"></p></div><div class="bar">${btn(t('desk.edit'), 'edit', 'outline')}${go(t('desk.cancel'), ui.returnTo, 'outline', true)}${btn(t('desk.label'), 'intent')}</div><p class="fine rule">${t('desk.erase')}</p></section>`,
  );
  $('copy').textContent = ui.draft;
}
function round() {
  ui.redraw = round;
  render(`<section class="stationSheet"><div class="between">${go(lastWorld?.inside ? t('mentor.back') : t('milk.back'), 'island', 'textlink')}<small>${t('mentor.mock')}</small></div>
    <h1>Mentor Table</h1><p>${t('mentor.intro')}</p>
    <div class="strip" id="topics">${stories.map((a, i) => btn(t('topics.' + a.id), 'topic' + i, '')).join('')}</div>
    <p id="roundStory" class="scenario"></p>
    <div class="strip" id="voices">${[t('mentor.one'), t('mentor.three')].map((n, i) => btn(n, 'voice' + i, '')).join('')}</div>
    <div id="responses" aria-live="polite"></div><div class="bar">${go(t('mentor.quiet'), 'quiet')}${go(t('mentor.write'), 'write', 'textlink')}${btn(t('mentor.site'), 'mentorSite', 'textlink')}</div></section>`);
  updateTable();
}
function updateTable() {
  for (const [parent, active] of [
    ['topics', ui.roundTopic],
    ['voices', ui.voice],
  ])
    Array.from($(parent).children).forEach((b, i) => b.setAttribute('aria-pressed', i === active));
  const story = stories[ui.roundTopic];
  $('roundStory').textContent = t('topics.' + story.id + 'note');
  $('responses').innerHTML = ['listener', 'analyst', 'questioner']
    .slice(0, ui.voice ? 3 : 1)
    .map((key, j) => `<p><small>${t('mentor.' + key)}</small><br>${t('voices.' + story.id + j)}</p>`)
    .join('');
}

let releaseStation;
const views = {
  milkbox: 'milkbox',
  choose: 'milkbox',
  write: 'write',
  round: 'round',
  table: 'round',
  quiet: 'round',
  lighthouse: 'lighthouse',
  lookout: 'lookout',
  beach: 'beach',
};
function setupStation(next) {
  const kind = views[next];
  if (!kind) return;
  stage.innerHTML = `<div class="station" data-kind="${kind}"><div id="liveSet" aria-hidden="true" data-fallback="${t('shell.island')}"></div><div id="stationPanel"></div></div>`;
  const host = $('liveSet');
  import('./station.js')
    .then(({ mountStation }) => {
      if (host.isConnected) releaseStation = mountStation(host, kind);
    })
    .catch(() => {
      if (host.isConnected) host.classList.add('fallback');
    });
}
function milkbox() {
  ui.redraw = milkbox;
  render(`<section class="stationSheet"><div class="between">${go(t('milk.back'), 'island', 'textlink')}<small>${t('milk.label')}</small></div>
 <h1>${t('milk.title')}</h1><p>${t('milk.hint')}</p>
 <label for="milkNote" class="srOnly">${t('milk.body')}</label><textarea spellcheck="false" autocomplete="off" id="milkNote" rows="5" maxlength="600" placeholder="${t('milk.placeholder')}"></textarea>
 <small>${t('milk.privacy')}</small>
 <div class="bar">${btn(t('milk.fold'), 'sealMilk')}${btn(t('milk.clear'), 'cleanMilk', 'textlink')}</div><p id="milkHint" role="status"></p>
 <div class="labDoor"><strong>${t('milk.name')}</strong><p>${t('milk.notice')}</p>${go(t('milk.start'), 'choose', 'outline')}</div></section>`);
}
function readingLight(received = false) {
  render(
    `<section class="stationSheet"><div class="between">${go(t('milk.back'), 'island', 'textlink')}<small>${t('beacon.label')}</small></div><h1>${t('beacon.title')}</h1><p>${t('beacon.intro')}</p><div class="beacon"><div class="strip">${btn(t('beacon.wait'), 'empty', '')}${btn(t('beacon.open'), 'received', '')}</div><div class="paper" id="beaconState" aria-live="polite"></div></div><div class="bar">${go(t('beacon.watch'), 'lookout')}${go(t('beacon.find'), 'beach', 'textlink')}</div></section>`,
  );
  beacon(received);
}
function lookout() {
  ui.redraw = lookout;
  render(
    `<section class="lookoutControls"><h1>${t('map.lookout')}</h1>${go(t('beacon.return'), 'island', 'outline')}</section>`,
  );
}
let disposeWorld,
  lastWorld = null;
function unmountWorld() {
  releaseStation?.();
  releaseStation = null;
  if (typeof disposeWorld === 'function') disposeWorld();
  disposeWorld = null;
}
async function showIsland() {
  render(`<section id="islandMount" aria-label="${t('map.region')}"></section>`);
  const mount = $('islandMount');
  try {
    const { mountIsland } = await import('./world.js');
    if (!mount.isConnected) return;
    disposeWorld = mountIsland(
      mount,
      (dest, state) => {
        if (ui.page === 'island' && !box.open) {
          lastWorld = state || null;
          visit(dest);
        }
      },
      lastWorld,
    );
    return;
  } catch {
    if (!mount.isConnected) return;
    mount.replaceChildren();
  }
  mount.innerHTML = `<div class="fallbackIsland"><div><h1>${t('shell.island')}</h1><p>${t('map.missing')}</p><div class="bar">${['shop', 'round', 'lookout', 'milkbox', 'beach', 'lighthouse', 'write'].map((id) => go(t('map.' + id), id)).join('')}</div></div></div>`;
}
const bottleTopics = [
  {
    accept: true,
    id: 'F',
    words:
      /朋友|友谊|合照|落单|疏远|孤独|忽略|friend|photo|left out|replace|lonely|invite|友達|友だち|仲間|写真|친구|사진|소외|amig|amistad|foto|soledad/i,
  },
  {
    accept: false,
    id: 'P',
    words:
      /妈妈|爸爸|家长|家里|父母|误解|亲子|parent|mom|dad|mother|father|family|家族|両親|母|父|부모|엄마|아빠|가족|familia|madre|padre|mamá|papá/i,
  },
  {
    accept: true,
    id: 'S',
    words:
      /考试|学业|成绩|分数|努力|学习|数学|作业|test|grade|study|math|exam|school|homework|試験|テスト|勉強|成績|시험|공부|수학|학교|nota|escuela|clase|estudi|matemática/i,
  },
];
function readBottle(i) {
  const item = bottleTopics[i];
  if (!item) return null;
  return {
    accept: item.accept,
    tag: t('topics.' + item.id),
    title: t('bottles.' + item.id + 'title'),
    body: t('bottles.' + item.id),
  };
}
function themeOf(txt) {
  return [1, 0, 2].find((i) => bottleTopics[i].words.test(txt)) ?? -1;
}
const returned = new Set(); // Only simulated bottle IDs for this visit; never store the text.
const bottleLabel = (i) =>
  !bottleTopics[i].accept ? t('beach.read') : returned.has(i) ? t('beach.sent') : t('beach.invited');
function beach(i = -1) {
  const b = readBottle(i);
  ui.bottle = i;
  ui.replyDraft = '';
  const intro = t('beach.intro');
  const body = b
    ? `<p>${b.body}</p><div class="bottleLabel"><strong>${bottleLabel(i)}</strong><small>${!b.accept ? t('beach.closed') : returned.has(i) ? t('beach.ended') : t('beach.optional')}</small></div>`
    : `<p>${intro}</p>`;
  const options = b
    ? ''
    : `<div class="seaList">${bottleTopics
        .map((_, j) => readBottle(j))
        .map(
          (v, j) =>
            `<button data-action="bottle${j}"><strong>${v.tag} · ${v.title}</strong><small>${bottleLabel(j)}</small></button>`,
        )
        .join('')}</div>`;
  ui.redraw = () => beach(i);
  render(
    `<section class="scene shore"><img class="art" src="${coast}" alt="${t('beach.image')}"><div class="shade"></div><div class="shoreCard"><small>${t('beach.notice')}</small><h1>${b ? b.title : t('beach.title')}</h1>${body}${options}<div class="bar">${b?.accept && !returned.has(i) ? btn(t('beach.reply'), 'bottleReply') : ''}${b ? btn(t('beach.return'), 'seaList', 'outline') : btn(t('beach.drift'), 'drift')}${go(lastWorld?.inside ? t('beach.room') : t('beach.island'), 'island', 'textlink')}${go(t('beach.write'), 'write', 'textlink')}</div></div></section>`,
  );
}
function respondBottle(preview = false) {
  const i = ui.bottle,
    b = readBottle(i);
  if (!b?.accept || returned.has(i)) return;
  ui.redraw = () => respondBottle(preview);
  render(
    `<section class="wrap focusSheet"><small class="notice">${b.tag} · ${t('beach.invited')} / ${t('shell.demo')}</small><h1 class="heading">${preview ? t('reply.confirm') : t('reply.title')}</h1><div class="paper"><small>${b.title}</small><p>${b.body}</p></div><p class="answerHint">${preview ? t('reply.warning') : t('reply.help')}</p>${preview ? '<div class="paper folded" id="replyCopy"></div>' : `<label for="replyText">${t('reply.label')}</label><textarea id="replyText" maxlength="500" autocomplete="off" placeholder="${t('reply.placeholder')}"></textarea>`}<div class="bar">${preview ? btn(t('reply.send'), 'bottleSend') + btn(t('desk.edit'), 'bottleReply', 'outline') : btn(t('reply.preview'), 'bottlePreview')}${btn(t('reply.cancel'), 'bottleCancel', 'textlink')}</div><p class="notice" id="replyWarning" role="status"></p></section>`,
  );
  if (preview) $('replyCopy').textContent = ui.replyDraft;
  else {
    $('replyText').value = ui.replyDraft;
    $('replyText').focus();
  }
}
function beacon(show) {
  ui.redraw = () => readingLight(show);
  $('beaconState').textContent = show ? t('beacon.sample') : t('beacon.empty');
  stage
    .querySelectorAll('.beacon .strip button')
    .forEach((b, j) => b.setAttribute('aria-pressed', j === Number(show)));
}
function intent() {
  ui.redraw = intent;
  render(
    `<section class="wrap focusSheet"><small class="notice">${t('label.notice')}</small><h1 class="heading">${t('label.title')}</h1><p>${t('label.help')}</p><div class="options">${[
      ['read', t('label.listen'), t('label.none')],
      ['wait', t('beach.invited'), t('label.once')],
    ]
      .map(
        ([k, t, d]) =>
          `<button class="option" data-action="tag-${k}"><strong>${t}</strong><span>${d}</span></button>`,
      )
      .join(
        '',
      )}</div><div class="bar">${btn(t('desk.edit'), 'edit', 'outline')}${go(t('label.cancel'), ui.returnTo, 'textlink', true)}</div><details><summary>${t('label.alternatives')}</summary><p>${t('label.keywords')}</p><div class="bar">${btn(t('label.find'), 'send-bottle', 'outline')}${btn(t('label.mentors'), 'send-invite', 'outline')}</div></details></section>`,
  );
}
function handleShore(a) {
  if (a === 'intent') {
    intent();
    return true;
  }
  if (a === 'tag-read' || a === 'tag-wait') {
    const yes = a === 'tag-wait';
    dialog(
      yes ? t('label.confirm') : t('beach.read'),
      yes ? t('label.yes') : t('label.no'),
      btn(t('label.again'), 'dismiss', 'outline') +
        btn(t('label.send'), yes ? 'send-wait' : 'send-read'),
    );
    return true;
  }
  if (a === 'send-read' || a === 'send-wait') {
    const yes = a === 'send-wait';
    box.close();
    ui.draft = '';
    delivery(yes);
    return true;
  }
  if (a === 'seaList') {
    beach();
    return true;
  }
  if (a === 'bottleCancel') {
    beach(ui.bottle);
    return true;
  }
  if (a === 'bottleReply') {
    respondBottle();
    return true;
  }
  if (a === 'bottlePreview') {
    ui.replyDraft = $('replyText').value.trim();
    if (!ui.replyDraft) {
      $('replyWarning').textContent = t('reply.empty');
      return true;
    }
    respondBottle(true);
    return true;
  }
  if (a === 'bottleSend') {
    if (!bottleTopics[ui.bottle]?.accept || returned.has(ui.bottle) || !ui.replyDraft) return true;
    returned.add(ui.bottle);
    ui.replyDraft = '';
    receipt();
    return true;
  }
  if (a === 'empty' || a === 'received') {
    beacon(a === 'received');
    return true;
  }
  if (/^bottle[0-2]$/.test(a)) {
    beach(Number(a.slice(-1)));
    return true;
  }
  if (a === 'drift') {
    const i = ui.bottle;
    beach(i < 0 ? Math.floor(Math.random() * 3) : (i + 1 + Math.floor(Math.random() * 2)) % 3);
    return true;
  }
  if (a.startsWith('send-')) {
    const match = themeOf(ui.draft);
    ui.draft = '';

    if (a === 'send-bottle') {
      visit('beach');
      if (match >= 0) beach(match);
      return true;
    }
    visit('round');
    if (match >= 0) {
      ui.roundTopic = match;
      updateTable();
    } else $('roundStory').textContent = t('mentor.unknown');
    return true;
  }
  return false;
}

const nextOrder = makeOrderDeck(stories.length);
function choose() {
  ui.redraw = choose;
  render(`<section class="wrap"><div class="between">${go(t('study.back'), 'milkbox', 'textlink')}<span class="notice">${t('study.demo')}</span></div><h1 class="heading" >${t('milk.name')}</h1>
 <p>${t('study.choose')}</p>
 <p class="fine">${t('study.explain')}</p>
 <div class="options">${stories.map((story, i) => `<button class="option" data-action="story${i}"><strong>${t('topics.' + story.id)} / ${t('topics.' + story.id + 'title')}</strong><span lang="en">${story.text}</span></button>`).join('')}</div></section>`);
}
function start(topic) {
  ui.exercise = { topic, order: nextOrder(topic), scores: [[], [], []], index: 0, phase: 'reading' };
  grade();
}
const showScore = (value) => (value === 'SKIP' ? t('rating.skip') : value);
function grade() {
  const x = ui.exercise;
  if (!x || x.phase !== 'reading') return;
  const { topic, order, scores, index } = x;
  ui.redraw = grade;
  render(`<section class="wrap study"><div class="between"><span class="notice">${t('study.demo')}</span>${go(t('study.exit'), 'milkbox', 'textlink', true)}</div>
 <div class="stepper" >${t('milk.name')} / ${t('study.progress', { number: index + 1 })}</div><h1>${t('study.letter', { number: index + 1 })}</h1>${note(topic)}
 <div class="columns"><div class="paper">${letter(stories[topic].letters[order[index]])}</div>
 <div class="rating"><h2>${t('study.imagine')}</h2><span class="anchor">${[1, 2, 3, 4, 5].map((v) => `${v} ${t('rating.s' + v)}`).join(' · ')}<br>${t('rating.hint')}</span>
 ${questions.map((key, q) => `<fieldset class="grade"><legend><strong>${t('rating.' + key)}</strong><span>${t('rating.q' + q)}</span></legend><div class="scores">${[1, 2, 3, 4, 5, 'SKIP'].map((v) => `<label><input type="radio" name="q${q}" value="${v}" ${v === scores[index][q] ? 'checked' : ''} aria-label="${v === 'SKIP' ? showScore(v) : v + ' ' + t('rating.s' + v)}"><span>${showScore(v)}</span></label>`).join('')}</div></fieldset>`).join('')}
 <div class="bar">${index ? btn(t('rating.previous'), 'previous', 'outline') : ''}${btn(index < 2 ? t('rating.next') : t('rating.lock'), 'advance')}${btn(t('rating.rest'), 'skip', 'textlink')}</div><p class="status" id="error" role="status"></p></div></div></section>`);
  for (const input of stage.querySelectorAll('input'))
    input.onchange = () => {
      scores[index][+input.name.slice(1)] = input.value === 'SKIP' ? 'SKIP' : +input.value;
      $('error').textContent = '';
    };
}
function advance() {
  const x = ui.exercise;
  if (!x || x.phase !== 'reading') return;
  for (let i = 0; i < questions.length; i++)
    if (!x.scores[x.index][i]) {
      $('error').textContent = t('rating.missing', { item: t('rating.' + questions[i]) });
      stage.querySelector(`[name=q${i}]`).focus();
      return;
    }
  if (x.index < 2) {
    x.index++;
    grade();
    return;
  }
  x.phase = 'locked';
  x.scores.forEach((row) => Object.freeze(row));
  Object.freeze(x.scores);
  locked();
}
function reveal() {
  const x = ui.exercise;
  if (!x || x.phase !== 'locked') return;
  x.phase = 'revealed';
  $('feedback').value = '';
  results();
}
function exportTrial() {
  const x = ui.exercise;
  if (x?.phase !== 'revealed') return;
  const key = ['H', 'S', 'M'],
    id = stories[x.topic].id,
    seq = x.order.map((i) => key[i]).join('');
  const rows = x.order.map((r, i) =>
    ['SIMULATION_ONLY', id, seq, i + 1, key[r], ...x.scores[i]].join(','),
  );
  const csv = [
    'mode,case_id,order,position,simulated_source,understood,comfort,genuine,perspective,burden',
    ...rows,
  ].join('\r\n');
  const a = document.createElement('a');
  a.download = `SIMULATION-${id}-${seq}.csv`;
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  $('saved').textContent = t('reveal.saved');
}

function locked() {
  const x = ui.exercise;
  ui.redraw = locked;
  render(
    `<section class="wrap focusSheet"><div class="between"><small class="notice">${t('reveal.locked')}</small>${go(t('study.exit'), 'milkbox', 'textlink', true)}</div><h1 class="heading">${t('reveal.line')}</h1><p>${t('reveal.reason')}</p><p>${t('reveal.privacy')}</p><details><summary>${t('reveal.review')}</summary>${x.order.map((r, j) => `<h3>${t('study.letter', { number: j + 1 })}</h3>${letter(stories[x.topic].letters[r])}`).join('')}</details><label for="feedback">${t('reveal.comment')}</label><textarea id="feedback" rows="3" maxlength="240" spellcheck="false" autocomplete="off" placeholder="${t('reveal.placeholder')}"></textarea><small>${t('reveal.erase')}</small><div class="bar">${btn(t('reveal.reveal'), 'reveal')}${btn(t('reveal.without'), 'noComment', 'outline')}</div></section>`,
  );
}
function results() {
  const { topic, order, scores } = ui.exercise;
  ui.redraw = results;
  render(`<section class="wrap"><p class="notice">${t('study.demo')}</p><h1 class="heading">${t('reveal.title')}</h1><p>${t('reveal.summary')}</p>
 <div class="summary">${order.map((role, j) => `<details><summary><b>${t('study.letter', { number: j + 1 })}</b> ${t('reveal.source' + role)}<small>${questions.map((label, q) => t('rating.' + label) + ' ' + showScore(scores[j][q])).join(' ')}</small></summary><div class="paper">${letter(stories[topic].letters[role])}</div></details>`).join('')}</div>
 <p>${t('reveal.note')}</p><div class="bar">${btn(t('reveal.another'), 'another')}${go(t('reveal.exit'), 'island', 'outline', true)}${btn(t('reveal.export'), 'exportTrial', 'textlink')}</div><small>${t('reveal.csv')}</small><p role="status" id="saved"></p></section>`);
}
function delivery(yes) {
  ui.redraw = () => delivery(yes);
  render(
    `<section class="wrap focusSheet"><small class="notice">${t('label.done')}</small><h1 class="heading">${yes ? t('beach.invited') : t('label.listen')}</h1><p>${yes ? t('label.waiting') : t('label.finish')}</p><div class="bar">${yes ? go(t('label.visit'), 'lighthouse', 'solid') : ''}${go(t('label.pick'), 'beach')}${go(t('beach.island'), 'island', 'textlink')}</div></section>`,
  );
}
function receipt() {
  ui.redraw = receipt;
  render(
    `<section class="wrap focusSheet"><small class="notice">${t('reply.receipt')}</small><h1 class="heading">${t('reply.end')}</h1><p>${t('reply.journey')}</p><div class="bar">${btn(t('reply.beach'), 'seaList')}${go(t('reply.walk'), 'island', 'outline')}</div></section>`,
  );
}
function visit(next, updateURL = true) {
  if (
    ![
      'island',
      'beach',
      'lighthouse',
      'lookout',
      'write',
      'quiet',
      'round',
      'choose',
      ...destinations,
    ].includes(next)
  )
    next = 'shop';
  const old = ui.page;
  setAmbience(next, old);
  unmountWorld();
  ui.redraw = null;
  ui.page = next;
  ui.exercise = null;
  ui.draft = '';
  ui.bottle = -1;
  ui.replyDraft = '';
  ui.voice = 0;
  ui.roundTopic = 0;
  if (box.open) box.close();
  if (updateURL && location.hash !== '#' + next) location.hash = next;
  stage.replaceChildren();
  setupStation(next);
  if (next === 'island') showIsland();
  else if (next === 'lookout') lookout();
  else if (next === 'milkbox') milkbox();
  else if (next === 'table') round();
  else if (next === 'beach') beach();
  else if (next === 'lighthouse') readingLight();
  else if (next === 'shop') street();
  else if (next === 'write') {
    ui.returnTo = old === 'shop' ? 'shop' : 'island';
    writing();
  } else if (next === 'round') round();
  else if (next === 'quiet') quiet();
  else choose();
}
function quiet() {
  ui.redraw = quiet;
  render(
    `<section class="scene scene--table rest"><img class="art" alt="${t('mentor.view')}" src="${table}"><div class="shade"></div><div class="sceneText"><h1>${t('mentor.rest')}</h1><div class="bar">${go(t('mentor.window'), 'table')}${go(t('beach.island'), 'island', 'textlink')}</div></div></section>`,
  );
}
// Redraw just the active sheet. Never navigate, roll a new order, retransmit
// actions, or put drafts into a persistent store on a preference change.
locale.on('languageChanged', () => {
  if ($('islandMount')) {
    $('islandMount').setAttribute('aria-label', t('map.region'));
    if (stage.querySelector('.fallbackIsland')) showIsland();
    return;
  }
  if ($('liveSet')) $('liveSet').dataset.fallback = t('shell.island');
  if (!ui.redraw) return;
  const fields = [...stage.querySelectorAll('textarea')].map((el) => [
    el.id,
    el.value,
    el.selectionStart,
    el.selectionEnd,
  ]);
  const details = [...stage.querySelectorAll('details')].map((el) => el.open);
  const focus = document.activeElement;
  const scroll = window.scrollY;
  ui.repainting = true;
  try {
    ui.redraw();
  } finally {
    ui.repainting = false;
  }
  for (const [id, value, start, end] of fields) {
    const el = $(id);
    if (!el) continue;
    el.value = value;
    el.setSelectionRange(start, end);
    if (el.id === 'draft') el.oninput();
    if (focus?.id === id) el.focus({ preventScroll: true });
  }
  stage.querySelectorAll('details').forEach((el, i) => {
    el.open = !!details[i];
  });
  window.scrollTo(0, scroll);
});
// A clean session can cross directly to Classic. Never pass private content in
// the URL or persist it to make a transition work.
function hasPrivateState() {
  return Boolean(
    ui.draft ||
      ui.replyDraft ||
      ui.exercise ||
      [...stage.querySelectorAll('textarea')].some((el) => el.value.trim()),
  );
}
let confirmedExit = false;
$('classic').onclick = (event) => {
  if (!hasPrivateState() || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  dialog(
    t('classic.leave'),
    t('classic.warning'),
    btn(t('confirm.stay'), 'dismiss', 'outline') + btn(t('classic.enter'), 'goClassic'),
  );
};
window.addEventListener('beforeunload', (event) => {
  if (confirmedExit || !hasPrivateState()) return;
  event.preventDefault();
  event.returnValue = true;
});
function askToDiscard(next) {
  dialog(
    t('confirm.leave'),
    t(ui.page === 'milkbox' ? 'confirm.study' : 'confirm.warning'),
    btn(t('confirm.keep'), 'dismiss', 'outline') + btn(t('confirm.discard'), 'leave-' + next),
  );
}
$('info').onclick = info;
document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.page) {
    if (hasPrivateState() && !b.hasAttribute('data-discard')) {
      askToDiscard(b.dataset.page);
      return;
    }
    visit(b.dataset.page);
    return;
  }
  const a = b.dataset.action;
  if (!a) return;
  if (a === 'goClassic') {
    confirmedExit = true;
    box.close();
    location.assign($('classic').href);
    return;
  }
  if (a === 'mentorSite') {
    dialog(
      t('confirm.online'),
      t('confirm.external'),
      btn(t('confirm.stay'), 'dismiss', 'outline') +
        `<a class="solid" href="https://mentor-table.vercel.app/" target="_blank" rel="noopener noreferrer">${t('confirm.open')}</a>`,
    );
    return;
  }
  if (a.startsWith('leave-')) {
    visit(a.slice(6));
    return;
  }
  if (a === 'cleanMilk') {
    $('milkNote').value = '';
    $('milkHint').textContent = t('milk.cleared');
    return;
  }
  if (a === 'sealMilk') {
    if (!$('milkNote').value.trim()) {
      $('milkHint').textContent = t('milk.empty');
      $('milkNote').focus();
      return;
    }
    ui.draft = $('milkNote').value;
    ui.returnTo = 'island';
    intent();
    return;
  }
  if (handleShore(a)) return;
  if (a === 'dismiss') box.close();
  if (a === 'fill') {
    if (ui.draft.trim())
      return dialog(
        t('desk.replaceTitle'),
        t('desk.replaceText'),
        btn(t('desk.keep'), 'dismiss', 'outline') + btn(t('desk.replace'), 'replace'),
      );
    fill();
  }
  if (a === 'replace') {
    box.close();
    fill();
  }
  if (a === 'fold') folded();
  if (a === 'edit') {
    if (ui.page === 'milkbox') {
      milkbox();
      $('milkNote').value = ui.draft;
      ui.draft = '';
    } else writing();
  }
  if (a.startsWith('voice')) {
    ui.voice = +a.slice(-1);
    updateTable();
  }
  if (a.startsWith('topic')) {
    ui.roundTopic = +a.slice(-1);
    updateTable();
  }
  if (a.startsWith('story')) start(+a.slice(-1));
  if (a === 'advance') advance();
  if (a === 'reveal' || a === 'noComment') reveal();
  if (a === 'exportTrial') exportTrial();
  if (a === 'previous') {
    ui.exercise.index--;
    grade();
  }
  if (a === 'skip') {
    let x = ui.exercise;
    for (let i = 0; i < 5; i++)
      if (!x.scores[x.index][i]) {
        x.scores[x.index][i] = 'SKIP';
        stage.querySelector(`[name=q${i}][value=SKIP]`).checked = true;
      }
    $('error').textContent = '';
    stage.querySelector('[data-action=advance]').focus();
  }
  if (a === 'another') {
    ui.exercise = null;
    choose();
  }
});
function fill() {
  $('draft').value = t('topics.Fnote');
  $('draft').oninput();
  $('draft').focus();
}
document.addEventListener('keydown', (e) => {
  if (
    e.code === 'Escape' &&
    !box.open &&
    ['round', 'table', 'beach', 'write', 'milkbox', 'lighthouse', 'quiet', 'lookout'].includes(ui.page)
  ) {
    e.preventDefault();
    e.stopPropagation();
    if (hasPrivateState()) return askToDiscard('island');
    visit('island');
  }
});
window.addEventListener('hashchange', () => {
  const next = location.hash.slice(1) || 'island';
  if (next === ui.page) return;
  if (hasPrivateState()) {
    // Restore the active pane before asking; arbitrary fragments never enter markup.
    history.replaceState(null, '', '#' + ui.page);
    if (!box.open) askToDiscard('island');
    return;
  }
  visit(next, false);
});
window.addEventListener('pagehide', () => {
  unmountWorld();
  stage.replaceChildren();
  ui.exercise = null;
  ui.draft = '';
  ui.replyDraft = '';
});
window.addEventListener('pageshow', (e) => {
  confirmedExit = false;
  if (e.persisted) visit(location.hash.slice(1) || 'island', false);
});
visit(location.hash.slice(1) || 'island', false);
