import { stories, questions, scales, sources } from './letters.js';
import { setAmbience } from './cinema.js';
import { makeOrderDeck } from './order';
import shop from './assets/shop.jpg';
import table from './assets/table.jpg';
import mail from './assets/mail.jpg';
import coast from './assets/shore.jpg';
const images = { shop, table, mail };

const $ = (id) => document.getElementById(id);
const stage = $('stage'),
  box = $('box');
const destinations = {
  shop: [
    '午夜投信',
    '店门口',
    '夜信杂货铺',
    '写信装进漂流瓶，或去海滩读一封。是否接收回信，由写信人决定。',
    'shop',
  ],
  table: [
    '窗边圆桌',
    'Mentor Table',
    '坐在窗边，听一听。',
    '选一个虚构故事，听一位、三位，或者只是安静地坐一会儿。',
    'table',
  ],
  milkbox: [
    '清晨回信',
    '研究演练',
    '一份烦恼，三封回信。',
    '在这里写一封信，或另外打开三封回信的演练。',
    'mail',
  ],
};
const ui = { page: '', returnTo: 'shop', roundTopic: 0, voice: 0, draft: '', exercise: null };
const btn = (text, action, cls = 'solid') =>
  `<button class="${cls}" data-action="${action}">${text}</button>`;
const go = (text, page, cls = 'outline') =>
  `<button class="${cls}" data-page="${page}">${text}</button>`;
const rehearsal = '离线演练 · 模拟回信，非研究数据';
const note = (i) => `<p class="scenario" lang="en">${stories[i].text}</p>`;
const letter = (text) => `<div class="letter" lang="en"><p>${text}</p></div>`;
function render(html, moveFocus = true) {
  const surface = document.getElementById('stationPanel') || stage;
  surface.innerHTML = html;
  surface.scrollTop = 0;
  document.querySelector('nav [data-page=island]').textContent =
    lastWorld?.inside && ui.page !== 'island' ? '回店内' : '夜信岛';
  $('night').setAttribute(
    'aria-pressed',
    !['classic', 'island', 'beach', 'lighthouse', 'lookout'].includes(ui.page),
  );
  document
    .querySelector('nav [data-page=island]')
    .setAttribute('aria-pressed', ['island', 'beach', 'lighthouse', 'lookout'].includes(ui.page));

  if (moveFocus) {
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
  dialog(
    '一间离线的小店',
    '在夜信岛上轻点地标，或用方向键行走、E 互动。进入杂货铺后可以在室内走动，按 Esc 或选出口离开。声音可随时关闭；盲评期间始终静音。<br><br>这里的故事、回信和圆桌台词都是预写的虚构样例。没有真人通信、实时 AI 或研究采集，也不是心理咨询。请不要填写真实隐私。<br><br>草稿和评分仅在本页暂存。离开流程清空；主动下载的演练分数留在设备上。写信是把信放入瓶中，拾瓶是读别人留下的信。只有标明愿收回信的瓶子可以试回一次，灯塔预览回信，牛奶箱可以写信，也可另外进入独立的研究演练。海边长椅可以坐下看海。经典咖啡馆是独立的 2D 版本。',
    btn('我知道了', 'dismiss'),
  );
}
function street(page) {
  const data = destinations[page];
  const actions = {
    shop:
      go('走进小岛', 'island', 'solid') +
      go('写信投瓶', 'write') +
      go('海滩拾瓶', 'beach') +
      go('Mentor Table', 'round', 'textlink') +
      go('看海', 'lookout', 'textlink') +
      go('牛奶箱盲评', 'milkbox', 'textlink'),
    table: go('听一场圆桌', 'round', 'solid') + go('安静坐一会儿', 'quiet'),
    milkbox: go('打开牛奶箱', 'choose', 'solid') + go('回到店门口', 'shop'),
  }[page];
  render(`<section class="scene scene--${data[4]}">
    <img class="art" src="${images[data[4]]}" alt="${['海边旧店亮着灯，身穿黄色雨衣的孩子站在红色投信口前。', '一盏台灯照着木桌上的信纸和一只萤火虫。', '后巷的牛奶箱里有一封系着蓝花的信。'][Object.keys(destinations).indexOf(page)]}"><div class="shade"></div>
    <div class="sceneText"><p class="kicker" lang="en">${{ shop: 'Letters after midnight', table: 'Mentor Table', milkbox: 'Three Letters, One Worry' }[page]}</p><h1>${data[2]}</h1><p>${data[3]}</p>
    <div class="coverActions">${actions}</div></div>
    <div class="stageFoot">${Object.entries(destinations)
      .map(
        ([id, t]) =>
          `<button data-page="${id}" class="sceneLink" ${page === id ? 'aria-current="page"' : ''}><img src="${images[t[4]]}" alt=""><span><small>${t[1]}</small>${t[0]}</span></button>`,
      )
      .join('')}
    <div class="fine">本地模拟 · 不连真人 <br>草稿不上传 · 评分可自选导出</div></div>
  </section>`);
}
function writing(mode) {
  const helping = mode === 'help';
  render(`<section class="wrap"><div class="between">${go('‹ 返回', '' + ui.returnTo, 'textlink')}<span class="notice">本地草稿 · 不保存、不发送</span></div><h1 class="heading">${helping ? '试着回一封信' : '写一封漂流瓶来信'}</h1>
    <div class="write"><div><img class="postcard" src="${helping ? mail : table}" alt="">${helping ? '<small>虚构来信 / 友情</small>' + note(0) : '<h3>先写信，再选瓶签。</h3><p>投瓶时可以选「只读」或「愿收一封回信」。也可以不投，直接清空。</p>'}<p class="fine">请使用虚构情境，不输入姓名、学校、账号或私人经历。文字不会交给圆桌，也不会进入研究演练。</p></div>
    <div><div class="paper"><label for="draft">${helping ? '给这位同学：' : '给深夜还亮着灯的小店：'}</label><textarea id="draft" maxlength="600" rows="6" autocomplete="off" spellcheck="false" autocorrect="off" placeholder="在这里试写，或放进一段示例……"></textarea><div class="between">${btn('放入示例', 'fill', 'textlink')}<small id="count"></small></div></div>
    <div class="bar">${btn('折起信纸', 'fold')}${go('不发，清空离开', ui.returnTo, 'outline')}</div><p id="hint" class="status" role="status"></p></div></div></section>`);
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
    $('hint').textContent = '可以写一句，或者选「不发，清空离开」。';
    $('draft').focus();
    return;
  }
  render(
    `<section class="wrap"><p class="notice">只有预览 · 不会寄出</p><h1 class="heading">看一眼，再决定。</h1><div class="paper folded"><p id="copy"></p></div><div class="bar">${btn('继续改写', 'edit', 'outline')}${go('不发，清空离开', ui.returnTo, 'outline')}${ui.page === 'help' ? btn('模拟投递', 'release') : btn('选择瓶签', 'intent')}</div><p class="fine rule">确认模拟投递或离开后会清空正文。没有人会收到这封信。</p></section>`,
  );
  $('copy').textContent = ui.draft;
}
function round() {
  render(`<section class="stationSheet"><div class="between">${go(lastWorld?.inside ? '‹ 回到店内' : '‹ 回到岛上', 'island', 'textlink')}<small>模拟 AI · 不读取草稿</small></div>
    <h1>Mentor Table</h1><p>坐下来，选一封虚构来信。你想听几个角度？</p>
    <div class="strip" id="topics">${stories.map((a, i) => btn(a.name, 'topic' + i, '')).join('')}</div>
    <p id="roundStory" lang="en" class="scenario"></p>
    <div class="strip" id="voices">${['听一位', '听三位'].map((n, i) => btn(n, 'voice' + i, '')).join('')}</div>
    <div id="responses" aria-live="polite"></div><div class="bar">${go('安静坐一会儿', 'quiet')}${go('去写信', 'write', 'textlink')}${btn('打开 Mentor Table 原站 ↗', 'mentorSite', 'textlink')}</div></section>`);
  updateTable();
}
function updateTable() {
  for (const [parent, active] of [
    ['topics', ui.roundTopic],
    ['voices', ui.voice],
  ])
    Array.from($(parent).children).forEach((b, i) => b.setAttribute('aria-pressed', i === active));
  const story = stories[ui.roundTopic];
  $('roundStory').textContent = story.text;
  $('responses').innerHTML = story.table
    .slice(0, ui.voice ? 3 : 1)
    .map((t, j) => `<p><small>${['倾听者', '分析者', '提问者'][j]} / 模拟 AI</small><br>${t}</p>`)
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
  stage.innerHTML = `<div class="station" data-kind="${kind}"><div id="liveSet" aria-hidden="true"></div><div id="stationPanel"></div></div>`;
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
  render(`<section class="stationSheet"><div class="between">${go('‹ 回到岛上', 'island', 'textlink')}<small>牛奶箱 · 本机草稿</small></div>
 <h1>写给夜信杂货铺</h1><p>今晚想留下什么？可以只写给自己。</p>
 <label for="milkNote" class="srOnly">信纸正文</label><textarea spellcheck="false" autocomplete="off" id="milkNote" rows="5" maxlength="600" placeholder="亲爱的店主，"></textarea>
 <small>离线试写，离开即清空。请勿写真实隐私。</small>
 <div class="bar">${btn('折好，选择瓶签', 'sealMilk')}${btn('清空信纸', 'cleanMilk', 'textlink')}</div><p id="milkHint" role="status"></p>
 <div class="labDoor"><strong>三封回信，一份烦恼</strong><p>另选一道虚构题，不会使用上面的文字。</p>${go('打开牛奶箱盲评', 'choose', 'outline')}</div></section>`);
}
function readingLight() {
  render(
    `<section class="stationSheet"><div class="between">${go('‹ 回到岛上', 'island', 'textlink')}<small>灯塔信箱 · 模拟体验</small></div><h1>灯亮着，慢慢等。</h1><p>选择「愿收一封回信」后，可以在这里取信。这里不连接真人。</p><div class="beacon"><div class="strip">${btn('等信', 'empty', '')}${btn('拆开示例信', 'received', '')}</div><div class="paper" id="beaconState" aria-live="polite"></div></div><div class="bar">${go('去海边看海', 'lookout')}${go('去拾瓶', 'beach', 'textlink')}</div></section>`,
  );
  beacon(false);
}
function lookout() {
  render(
    `<section class="lookoutControls"><h1>看海</h1>${go('起身回岛', 'island', 'outline')}</section>`,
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
  render('<section id="islandMount" aria-label="夜信岛，选择目的地或走近建筑"></section>');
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
  mount.innerHTML = `<div class="fallbackIsland"><div><h1>夜信岛</h1><p>立体场景暂不可用，仍可以直接前往各个地点。</p><div class="bar">${go('夜信杂货铺', 'shop')}${go('Mentor Table', 'round') + go('看海', 'lookout')}${go('牛奶箱', 'milkbox')}${go('漂流瓶海滩', 'beach')}${go('灯塔', 'lighthouse')}</div></div></div>`;
}
const bottles = [
  {
    accept: true,
    title: '一张合照之外',
    tag: '友情',
    body: '我把合照放大了三次，想从她们的表情里找出我是不是多余的。后来我收起手机，才想明白：我其实是想念我们三个一起走回家的那段路。',
    words: /朋友|友谊|合照|落单|疏远|孤独|忽略|friend|photo|left out|replace|lonely|invite/i,
  },
  {
    accept: false,
    title: '没被看见的草稿',
    tag: '亲子',
    body: '爸爸只看了一眼分数，就说我没有用心。我把揉皱的三页草稿慢慢抹平。那晚我没想和他争论，只想告诉他，我也很想考好。',
    words: /妈妈|爸爸|家长|家里|父母|误解|亲子|parent|mom|dad|mother|father|family/i,
  },
  {
    accept: true,
    title: '练习本最后一页',
    tag: '学业',
    body: '我又做错了同一道题。我本来以为这周白练了。翻到第一天的草稿，才发现那天连第一步都写不出来。今天的我，至少知道要问哪一步了。',
    words: /考试|学业|成绩|分数|努力|学习|数学|作业|test|grade|study|math|exam|school|homework/i,
  },
];
function themeOf(txt) {
  return [1, 0, 2].find((i) => bottles[i].words.test(txt)) ?? -1;
}
const returned = new Set(); // Only simulated bottle IDs for this visit; never store the text.
const bottleLabel = (i) =>
  !bottles[i].accept ? '只读，不收回信' : returned.has(i) ? '已试回，旅程结束' : '愿收一封回信';
function beach(i = -1) {
  const b = bottles[i];
  ui.bottle = i;
  ui.replyDraft = '';
  const intro = '写信的人把信装进漂流瓶，你在这里捡起它。瓶签写着对方是否愿意收一封回信。';
  const body = b
    ? `<p>${b.body}</p><div class="bottleLabel"><strong>${bottleLabel(i)}</strong><small>${!b.accept ? '读到这里就好，写信人没有邀请回信。' : returned.has(i) ? '这只瓶子本次已试回过，不能继续聊天。' : '可自愿回一次，写信人会在灯塔取信。也可以只读。'}</small></div>`
    : `<p>${intro}</p>`;
  const options = b
    ? ''
    : `<div class="seaList">${bottles.map((v, j) => `<button data-action="bottle${j}"><strong>${v.tag} · ${v.title}</strong><small>${bottleLabel(j)}</small></button>`).join('')}</div>`;
  render(
    `<section class="scene shore"><img class="art" src="${coast}" alt="码头边装着信的玻璃瓶"><div class="shade"></div><div class="shoreCard"><small>海滩拾瓶 / 虚构信件 · 不会真的寄出</small><h1>${b ? b.title : '读一封海上的信'}</h1>${body}${options}<div class="bar">${b?.accept && !returned.has(i) ? btn('试回一封', 'bottleReply') : ''}${b ? btn('放回海边', 'seaList', 'outline') : btn('随手捡一封', 'drift')}${go(lastWorld?.inside ? '回店内' : '回岛上', 'island', 'textlink')}${go('我也想投瓶', 'write', 'textlink')}</div></div></section>`,
  );
}
function respondBottle(preview = false) {
  const i = ui.bottle,
    b = bottles[i];
  if (!b?.accept || returned.has(i)) return;
  render(
    `<section class="wrap focusSheet"><small class="notice">${b.tag} · 愿收一封回信 / 离线演练</small><h1 class="heading">${preview ? '把回信放回原瓶？' : '回给这封信的作者'}</h1><div class="paper"><small>${b.title}</small><p>${b.body}</p></div><p class="answerHint">${preview ? '模拟回信后会清空文字，不能继续聊天。' : '只用虚构内容，不留姓名或联系方式。对方没有义务再回信。'}</p>${preview ? '<div class="paper folded" id="replyCopy"></div>' : '<label for="replyText">你的回信（只在此页面预览）</label><textarea id="replyText" maxlength="500" autocomplete="off" placeholder="读到你写的那句话时……"></textarea>'}<div class="bar">${preview ? btn('模拟送回原瓶', 'bottleSend') + btn('继续改写', 'bottleReply', 'outline') : btn('预览回信', 'bottlePreview')}${btn('清空并返回', 'bottleCancel', 'textlink')}</div><p class="notice" id="replyWarning" role="status"></p></section>`,
  );
  if (preview) $('replyCopy').textContent = ui.replyDraft;
  else {
    $('replyText').value = ui.replyDraft;
    $('replyText').focus();
  }
}
function beacon(show) {
  $('beaconState').textContent = show
    ? '虚构回信示例：我记得你说过，放学后最喜欢走那条路。愿你下次不必先想好要说什么，也能和她们一起走。'
    : '此处是等待状态预览。没有回信，不代表你的事不重要。你随时可以离开。';
  stage
    .querySelectorAll('.beacon .strip button')
    .forEach((b, j) => b.setAttribute('aria-pressed', j === Number(show)));
}
function intent() {
  render(
    `<section class="wrap focusSheet"><small class="notice">写信投瓶 / 离线模拟，不传给任何人</small><h1 class="heading">想让捡到瓶子的人怎么做？</h1><p>两种瓶签都允许别人读信。区别只在能不能回信。</p><div class="options">${[
      ['read', '只想被听见', '捡到的人只能读。不会收到回信。'],
      ['wait', '愿收一封回信', '捡到的人可以匿名回一次。到灯塔取信，不交换联系方式，也不保证有人回。'],
    ]
      .map(
        ([k, t, d]) =>
          `<button class="option" data-action="tag-${k}"><strong>${t}</strong><span>${d}</span></button>`,
      )
      .join(
        '',
      )}</div><div class="bar">${btn('继续改写', 'edit', 'outline')}${go('不投，清空离开', ui.returnTo, 'textlink')}</div><details><summary>不投瓶，只想找故事或看看圆桌</summary><p>仅在本机按关键词选取虚构示例。点击后清空草稿。</p><div class="bar">${btn('找一封相似的信', 'send-bottle', 'outline')}${btn('听圆桌示例', 'send-invite', 'outline')}</div></details></section>`,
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
      yes ? '愿意接收一封回信' : '只读，不收回信',
      yes
        ? '捡瓶人可以读信并回一次。这里仅演示流程，不会真的发送或收到回复。确认后清空正文。'
        : '捡瓶人只读，不能回信。此处仅为模拟，确认后清空正文。',
      btn('重新选', 'dismiss', 'outline') + btn('确认模拟投瓶', yes ? 'send-wait' : 'send-read'),
    );
    return true;
  }
  if (a === 'send-read' || a === 'send-wait') {
    const yes = a === 'send-wait';
    box.close();
    ui.draft = '';
    render(
      `<section class="wrap focusSheet"><small class="notice">投瓶演示完成 · 正文已清空，没有发出</small><h1 class="heading">${yes ? '愿收一封回信' : '只想被听见'}</h1><p>${yes ? '捡到这只瓶子的人可以回一封信。去灯塔看看取信的样子，或继续散步。' : '写信到这里就结束了。捡瓶人只能阅读，不会给你回信。'}</p><div class="bar">${yes ? go('去灯塔看示例', 'lighthouse', 'solid') : ''}${go('去捡一只瓶子', 'beach')}${go('回岛上', 'island', 'textlink')}</div></section>`,
    );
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
      $('replyWarning').textContent = '请先写一句话，或直接返回。';
      return true;
    }
    respondBottle(true);
    return true;
  }
  if (a === 'bottleSend') {
    if (!bottles[ui.bottle]?.accept || returned.has(ui.bottle) || !ui.replyDraft) return true;
    returned.add(ui.bottle);
    ui.replyDraft = '';
    render(
      `<section class="wrap focusSheet"><small class="notice">模拟结束 · 回信已清空，没有真实收件人</small><h1 class="heading">一封回信，到这里就好。</h1><p>回信沿原路回到写信人的灯塔信箱。这只瓶子不再接收回信，也不会开启私聊。</p><div class="bar">${btn('回到海滩', 'seaList')}${go('继续散步', 'island', 'outline')}</div></section>`,
    );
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
    } else $('roundStory').textContent = '没有匹配到主题。请任选一个虚构情境；下方默认展示友情示例。';
    return true;
  }
  return false;
}

const nextOrder = makeOrderDeck(stories.length);
function choose() {
  render(`<section class="wrap"><div class="between">${go('‹ 返回后巷', 'milkbox', 'textlink')}<span class="notice">${rehearsal}</span></div><h1 class="heading" lang="en">Three Letters, One Worry</h1>
 <p>选一个容易代入的情境，不必说原因。读三封信，每封按五项打分。可跳过或退出，锁分后再揭晓。</p>
 <p class="fine">同龄人、单个助手、三角色综合各有一种模拟风格。没有真人作者，也不实时调用 AI。每个情境在本页内独立轮换六种顺序；刷新重置。</p>
 <div class="options">${stories.map((t, i) => `<button class="option" data-action="story${i}"><strong>${t.name} / ${t.subtitle}</strong><span lang="en">${t.text}</span></button>`).join('')}</div></section>`);
}
function start(topic) {
  ui.exercise = { topic, order: nextOrder(topic), scores: [[], [], []], index: 0, phase: 'reading' };
  grade();
}
function grade() {
  const x = ui.exercise;
  if (!x || x.phase !== 'reading') return;
  const { topic, order, scores, index } = x;
  render(`<section class="wrap study"><div class="between"><span class="notice">${rehearsal}</span>${go('退出并清空', 'milkbox', 'textlink')}</div>
 <div class="stepper" lang="en">Three Letters, One Worry / ${index + 1} of 3</div><h1>Letter ${index + 1}</h1>${note(topic)}
 <div class="columns"><div class="paper">${letter(stories[topic].letters[order[index]])}</div>
 <div class="rating"><h2 lang="en">Imagine you’re the student.</h2><span class="anchor">${scales.map((t, i) => `<span lang="en">${i + 1} ${t}</span>`).join(' ')}<br>1 完全没有，5 非常强。阅读负担分数越高，表示越累。</span>
 ${questions.map(([zh, en], q) => `<fieldset class="grade"><legend><strong>${zh}</strong><span lang="en">${en}</span></legend><div class="scores">${[1, 2, 3, 4, 5, '跳过'].map((v, j) => `<label><input type="radio" name="q${q}" value="${v}" ${v === scores[index][q] ? 'checked' : ''} aria-label="${v}${j === 5 ? '' : ' ' + scales[j]}"><span>${v}</span></label>`).join('')}</div></fieldset>`).join('')}
 <div class="bar">${index ? btn('上一封', 'previous', 'outline') : ''}${btn(index < 2 ? '下一封' : '锁定评分', 'advance')}${btn('跳过余项', 'skip', 'textlink')}</div><p class="status" id="error" role="status"></p></div></div></section>`);
  for (const input of stage.querySelectorAll('input'))
    input.onchange = () => {
      scores[index][+input.name.slice(1)] = input.value === '跳过' ? '跳过' : +input.value;
      $('error').textContent = '';
    };
}
function advance() {
  const x = ui.exercise;
  if (!x || x.phase !== 'reading') return;
  for (let i = 0; i < questions.length; i++)
    if (!x.scores[x.index][i]) {
      $('error').textContent = '还有「' + questions[i][0] + '」未选。也可以跳过。';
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
  render(
    `<section class="wrap focusSheet"><div class="between"><small class="notice">评分已锁定 · 来源仍隐藏</small>${go('退出并清空', 'milkbox', 'textlink')}</div><h1 class="heading">哪一句留在你心里？</h1><p lang="en">Was there a line that stood out to you, positively or negatively? Why?</p><p>只评价回信本身。没有也可以，不必讲自己的经历。</p><details><summary>再看一次三封信</summary>${x.order.map((r, j) => `<h3>Letter ${j + 1}</h3>${letter(stories[x.topic].letters[r])}`).join('')}</details><label for="feedback">演练留言（选填，最多 240 字）</label><textarea id="feedback" rows="3" maxlength="240" spellcheck="false" autocomplete="off" placeholder="第几封、哪句话、为什么……"></textarea><small>留言只供演练，揭晓时清空，不写入 CSV。</small><div class="bar">${btn('揭晓模拟来源', 'reveal')}${btn('跳过并揭晓', 'noComment', 'outline')}</div></section>`,
  );
}
function reveal() {
  const x = ui.exercise;
  if (!x || x.phase !== 'locked') return;
  const { topic, order, scores } = x;
  x.phase = 'revealed';
  $('feedback').value = '';
  render(`<section class="wrap"><p class="notice">${rehearsal}</p><h1 class="heading">三封信的模拟来源</h1><p>点击展开重读。五项分别看，不合计。阅读负担越高表示越累。</p>
 <div class="summary">${order.map((role, j) => `<details><summary><b>Letter ${j + 1}</b> ${sources[role]}<small>${questions.map(([label], q) => label + ' ' + scores[j][q]).join(' ')}</small></summary><div class="paper">${letter(stories[topic].letters[role])}</div></details>`).join('')}</div>
 <p>这里只演示三种写法，并非已收集的真人信件或实测 AI 输出。正式计划中，单助手拟稿后自修，三角色分别思考，再由综合助手写成一封信。</p><div class="bar">${btn('换个情境', 'another')}${go('清空并回店', 'shop', 'outline')}${btn('导出演练 CSV', 'exportTrial', 'textlink')}</div><small>仅导出当前三封信的模拟顺序与分数。无姓名、无留言，不上传。文件带 SIMULATION 标记，不可用于论文结果。</small><p role="status" id="saved"></p></section>`);
}
function exportTrial() {
  const x = ui.exercise;
  if (x?.phase !== 'revealed') return;
  const key = ['H', 'S', 'M'],
    id = stories[x.topic].id,
    seq = x.order.map((i) => key[i]).join('');
  const rows = x.order.map((r, i) =>
    [
      'SIMULATION_ONLY',
      id,
      seq,
      i + 1,
      key[r],
      ...x.scores[i].map((v) => (v === '跳过' ? 'SKIP' : v)),
    ].join(','),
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
  $('saved').textContent = '已请求下载演练记录。退出后页面清空，下载副本仍在设备上。';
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
      ...Object.keys(destinations),
    ].includes(next)
  )
    next = 'shop';
  const old = ui.page;
  setAmbience(next, old);
  unmountWorld();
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
  else if (Object.hasOwn(destinations, next)) street(next);
  else if (next === 'write' || next === 'help') {
    ui.returnTo =
      old === 'classic' || next === 'help' ? 'classic' : old === 'island' ? 'island' : 'shop';
    writing(next);
  } else if (next === 'round') round();
  else if (next === 'quiet')
    render(
      `<section class="scene scene--table rest"><img class="art" alt="窗边安静的木桌，窗外海面映着月光" src="${table}"><div class="shade"></div><div class="sceneText"><h1>可以什么都不说。</h1><div class="bar">${go('回到窗边', 'table')}${go('回店门口', 'shop', 'textlink')}</div></div></section>`,
    );
  else choose();
}
$('info').onclick = info;
document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.page) {
    if (ui.page === 'milkbox' && $('milkNote')?.value.trim()) {
      dialog(
        '离开这张信纸？',
        '未投出的文字会清空，不会出现在盲评中。',
        btn('继续写', 'dismiss', 'outline') + btn('清空并离开', 'leave-' + b.dataset.page),
      );
      return;
    }
    visit(b.dataset.page);
    return;
  }
  const a = b.dataset.action;
  if (!a) return;
  if (a === 'mentorSite') {
    dialog(
      '离开夜信岛？',
      '原站是独立的在线服务。本站不会传递你的草稿或评分。',
      btn('留在这里', 'dismiss', 'outline') +
        '<a class="solid" href="https://mentor-table.vercel.app/" target="_blank" rel="noopener noreferrer">前往原站 ↗</a>',
    );
    return;
  }
  if (a.startsWith('leave-')) {
    visit(a.slice(6));
    return;
  }
  if (a === 'cleanMilk') {
    $('milkNote').value = '';
    $('milkHint').textContent = '信纸已清空。';
    return;
  }
  if (a === 'sealMilk') {
    if (!$('milkNote').value.trim()) {
      $('milkHint').textContent = '先写一句，或直接离开。';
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
        '替换草稿？',
        '当前演示里的文字会被示例替换。',
        btn('保留草稿', 'dismiss', 'outline') + btn('替换', 'replace'),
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
    } else writing(ui.page);
  }
  if (a === 'release') {
    ui.draft = '';
    render(
      `<section class="wrap"><p class="notice">演示完成 · 正文已清空</p><h1 class="heading">让这封信停在这里。</h1><p>没有人收到这封信。牛奶箱里的练习回信与刚才的草稿无关。</p><div class="bar">${go('返回', ui.returnTo, 'solid')}${go('试读模拟回信', 'milkbox')}</div></section>`,
    );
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
        x.scores[x.index][i] = '跳过';
        stage.querySelector(`[name=q${i}][value=跳过]`).checked = true;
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
  $('draft').value =
    ui.page === 'help'
      ? '你很在意这段友谊，看到合照觉得难受很正常。照片没有告诉我们所有的事。'
      : stories[0].text;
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
    if ($('milkNote')?.value.trim() || ui.draft || $('replyText')?.value.trim() || ui.replyDraft) {
      dialog(
        '离开这张信纸？',
        '离开后文字会清空。',
        btn('继续写', 'dismiss', 'outline') + btn('清空并离开', 'leave-island'),
      );
      return;
    }
    visit('island');
  }
});
window.addEventListener('hashchange', () => {
  if ((location.hash.slice(1) || 'island') !== ui.page) visit(location.hash.slice(1) || 'island', false);
});
window.addEventListener('pagehide', () => {
  unmountWorld();
  stage.replaceChildren();
  ui.exercise = null;
  ui.draft = '';
  ui.replyDraft = '';
});
window.addEventListener('pageshow', (e) => {
  if (e.persisted) visit(location.hash.slice(1) || 'island', false);
});
visit(location.hash.slice(1) || 'island', false);
