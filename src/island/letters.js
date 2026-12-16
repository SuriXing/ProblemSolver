// Fictional rehearsal material. The roles describe writing styles, not verified authors.
// No people were recruited. No model calls are made by the demo.
const stories = [
  {
    id: 'F',
    name: '友情',
    subtitle: '那张没有我的合照',
    text: 'My two best friends went out without me. I saw their photo and now I’m scared I’m being replaced.',
    table: [
      '一张照片让你担心的，可能是自己在这段友谊里还有没有位置。',
      '照片能说明他们一起出去过，没办法告诉我们他们为什么没叫你。',
      '如果愿意了解一下，可以先找一个人问问那天怎么约的。今天不问也可以。',
    ],
    letters: [
      'I think the worst part of seeing that picture might be wondering what the next lunch break will be like. I’d hate to have that question hanging over me. You can miss being included without wanting your friends to do absolutely everything with you. Those are different things, and I hope you don’t feel silly for caring. If you want to ask, maybe tell one of them you felt left out. There’s no need to make a decision about the whole friendship tonight.',
      'Seeing your two closest friends together without you can make your place in the friendship feel uncertain. It makes sense that the photo would stay on your mind. A picture shows one moment, but not how the outing came about or what either friend thinks of you. You don’t have to turn that uncertainty into a conclusion. If you want some clarity, you could ask one friend how the plans came together. It’s also fine to wait until you feel ready.',
      'It can really hurt to see a moment you imagined sharing with the people closest to you. Wanting to feel included doesn’t mean you’re asking too much. The photo tells you they went out. Whether they meant to leave you out is a different question, and one photo doesn’t answer it. You might want an explanation, or you might just miss spending time together. Depending on which matters more today, you could ask what happened or suggest a plan for the three of you.',
    ],
  },
  {
    id: 'P',
    name: '亲子',
    subtitle: '分数背后的努力',
    text: 'My parent saw my low grade and assumed I didn’t try. I feel hurt because I did, and I don’t know how to explain it.',
    table: [
      '考得不理想已经很难受，努力还没有被看到，就更委屈了。',
      '分数和准备时花的心思，是两件可以分开谈的事。',
      '可以挑一道反复练习过的题，等双方都愿意听的时候再聊。',
    ],
    letters: [
      'Having a bad grade is hard enough without having to defend the work you put in. I can see why that comment would stick with you. Sometimes the only thing anyone sees is a number on a page. They miss the evenings you spent trying to understand something that wouldn’t click. Maybe start with the part you most want them to hear: “I’m disappointed too. Can I show you what I tried?” You can write it down first if saying it out loud feels hard.',
      'It sounds painful to have your effort questioned when you’re already dealing with a result you didn’t want. A low grade doesn’t measure how hard you tried. You might find it easier to separate explaining your preparation from discussing what to do next. You don’t need to solve both things in the same conversation. If the timing feels right, choose one example of work you did and describe where you got stuck. You could also ask your parent to listen before offering suggestions.',
      'You wanted your parent to notice the work behind that grade. It can hurt when the conversation starts with a judgment instead of a question. Your effort and your results can tell different stories. It’s possible to have worked hard and still need a different way to study a particular topic. Would it help to start with what you need from them? You could say, “I’d like to explain what I did before we talk about my next test.” Or take a little time first.',
    ],
  },
  {
    id: 'S',
    name: '学业',
    subtitle: '那场数学考试',
    text: 'I studied hard for a math test but did poorly. Now I’m worried that even if I keep practicing, I won’t improve.',
    table: [
      '投入了那么多时间，还是看不到进步，确实会让人泄气。',
      '这次成绩告诉你当时哪些题没做对，却不能预言下一次。',
      '如果今天还有力气，选一道错题，找出卡住的第一步就好。',
    ],
    letters: [
      'It’s rough when you actually put the time in and the score still comes back low. The thought of doing all that work again might feel exhausting right now. Maybe the practice questions felt familiar, but the test asked you to use the same idea in a different way. That’s something you can check without redoing everything. If you feel up to it, take one question to a classmate and compare how you each started it. You can leave the rest for another day.',
      'You practiced hard and expected that work to show up in your grade. It’s understandable to feel discouraged when the result leaves you doubting whether practice helps. One test doesn’t establish what you can learn in the future. It might help to look at where your preparation and the questions on the test differed. When you’re ready, try reviewing one missed problem and marking the first step that felt uncertain. You could ask a teacher for a similar example to try on your own.',
      'The hardest part may be wondering whether the next hour of studying will make any difference. It makes sense to want some sign that your effort matters. A grade is one way to notice progress. Being able to explain a step that confused you yesterday is another, even if the final answer is still wrong. Instead of adding more hours straight away, you might try one unfamiliar problem after a break. See which step you can explain now and where you still want help.',
    ],
  },
];
const questions = [
  ['被理解', 'How understood did you feel?'],
  ['安慰', 'How comforting was this reply?'],
  ['真诚', 'How genuine did this reply feel?'],
  ['新视角', 'How much did this reply help you see a new perspective?'],
  ['阅读负担', 'How tiring was this reply to read?'],
];
const scales = ['Not at all', 'A little', 'Somewhat', 'Very', 'Extremely'];
const sources = ['同龄人风格样例', '单 AI 风格样例', '三角色综合回信样例'];

export { stories, questions, scales, sources };
