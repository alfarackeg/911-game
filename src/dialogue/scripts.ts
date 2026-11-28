import type { CharacterId } from '../characters/characterData';
import type { LocationId } from '../world/World';
import type { Script } from './Dialogue';

// All dialogue is Egyptian Arabic. Speakers use the exact character IDs.
// NOTE: jokes only build on the premises the user gave for each friend.
// Ablenkeno's cinema incident is NEVER explained (user's call: funnier that way). He also drinks a LOT of Pepsi.

export const NPC = { sayed: 'أبو ملك (صاحب القهوة)', hamdy: 'عم طارق (الكشك)', manager: 'مدير المخزن', ragab: 'عم رجب (عامل)', passerby: 'واحد معدّي', sgt: 'الشاويش (خيالي)', aleppo: 'معلم الشاورما (حلب الشهباء)', tata: 'كاشير طأطأ', dukhan: 'صاحب دخان' };

export const INTRO: Script = [
  { speaker: '', text: 'يوم عادي جدًا… في حياة ستة أغبيا.', auto: 1.6 },
  { speaker: '', text: '(هما ١١ في الحقيقة. بس محدش فيهم بيعرف يعد.)', auto: 1.8 },
  { speaker: '', text: 'رسالة جديدة على جروب "الشلة":', sfx: 'ring', auto: 1.2 },
  { speaker: 'Nasr', text: 'يا جماعة، النهارده على القهوة. محدش يتأخر ولا يعمل فيها مشغول.' },
  { speaker: 'bad', text: 'مش هقدر، عندي تسليم. ومؤمن جاي يذاكر عندي.' },
  { speaker: 'Moamen', text: 'جاي، بس زعتر عض الشاحن ومش لاقي الجزمة التانية.' },
  { speaker: 'Diablo', text: 'وأنا عندي امتحان بكرة… يعني جاي طبعًا، هذاكر إيه يعني.' },
  { speaker: 'Feras', text: 'تـ… تم… تمام. (الكلمة دي خدت مني تلات دقايق على الزراير)' },
  { speaker: '7at7ot', text: 'ثانية بس، بكلمها وجاي. أنا قاعد على دكة دخان.' },
  { speaker: 'Nasr', text: 'إنت بتقول "ثانية بس" من سنة ٢٠١٩.' },
  { speaker: 'Abbasi', text: 'أنا عندي ماتش، وبعده فيفا. لو خلصت بدري هاجي… لو ميندي سمحت.' },
  { speaker: 'AmrKhaled', text: 'جاي. وهصوّر حلقة جديدة لـ Behind the Injury.' },
  { speaker: 'Nasr', text: 'أهلًا يا مدلكاتي.' },
  { speaker: 'AmrKhaled', text: 'علاج طبيعي!', expression: 'annoyed' },
  { speaker: 'Abdo', text: 'أنا في التجمع. هاجي لو البطارية ما فصلتش.' },
  { speaker: 'Feras', text: 'هي هتفصل يا عابادو. هي دايمًا بتفصل.' },
  { speaker: 'Slavio', text: 'أنا راكب الميكروباص من طنطا!!! كله يجهز!!!', expression: 'happy' },
  { speaker: 'Diablo', text: 'يا ساتر… سلافيو جاي.', expression: 'shocked' },
  { speaker: 'Ablenkeno', text: 'أنا رايح السينما الأول، وهعدّي على الكشك آخد بيبسي، وراجع على طول.', expression: 'happy' },
  { speaker: 'bad', text: 'السينما؟ تاني؟ بعد اللي حصل؟' },
  { speaker: 'Ablenkeno', text: '…ماتفتحش الموضوع ده.', expression: 'annoyed' },
  { speaker: '', text: 'محدش فيهم كان يعرف إن اليوم ده هيبقى أطول يوم في حياتهم.' },
  { speaker: '', text: 'المهمة: لمّ الشلة كلها على "قهوة الشلة". اضغط F عشان تبدّل بين الشخصيات. (سلافيو لسه في طنطا: بدّل عليه عشان يركب الميكروباص)' },
];

/** Talking to a friend. `me` is whoever the player controls right now. */
export function friendTalk(me: CharacterId, them: CharacterId, met: number): Script {
  const lines = {
    Nasr: [[
      { speaker: me, text: 'إنت لسه راجع من المخزن؟' },
      { speaker: 'Nasr', text: 'راجع؟ أنا لسه شايل الحديد في دماغي. كل رف أركّبه، المدير يقولّي: "ابعده سنتي".' },
      { speaker: 'Nasr', text: 'سنتي واحد يا جدع! أنا بقيت عايش عشان السنتي ده.', expression: 'annoyed' },
    ], [
      { speaker: me, text: 'معاك متر؟' },
      { speaker: 'Nasr', text: 'معايا متر، ومفتاح ١٣، وصداع. عايز أنهي واحد؟' },
    ]],
    '7at7ot': [[
      { speaker: me, text: 'إنت بتكلم مين؟' },
      { speaker: '7at7ot', text: '(بيوطّي صوته) ثانية يا حبيبتي… إيه؟' },
      { speaker: me, text: 'بقولك بتكلم مين؟' },
      { speaker: '7at7ot', text: 'لا يا حبيبتي ده واحد صاحبي… لا مش مهم… لا والله مش مهم خالص.' },
      { speaker: me, text: 'مش مهم؟ ماشي يا عم.', expression: 'annoyed' },
    ], [
      { speaker: me, text: 'اقفل السكة دقيقة واحدة بس.' },
      { speaker: '7at7ot', text: '(يبصلك كأنك طلبت منه يتبرّع بكلية)', expression: 'shocked' },
    ]],
    Diablo: [[
      { speaker: me, text: 'عامل إيه في الامتحانات؟' },
      { speaker: 'Diablo', text: 'امتحانات إيه؟ أنا لسه بدوّر على المحاضرة الأولى.' },
      { speaker: 'Diablo', text: 'الدكتور قال الامتحان من أول المنهج لآخره. سألته المنهج فين، قالّي "ده سؤالك؟"', expression: 'annoyed' },
    ], [
      { speaker: me, text: 'ذاكرت؟' },
      { speaker: 'Diablo', text: 'ذاكرت نفسية. المادة نفسها لسه.' },
    ]],
    Feras: [[
      { speaker: me, text: 'إيه يا دفعة، نازل إجازة؟' },
      { speaker: 'Feras', text: 'نازل إجازة، بس حاسس إن حد هيزعّق لي في أي لحظة.' },
      { speaker: me, text: 'ابعتلي على الواتساب.' },
      { speaker: 'Feras', text: 'واتساب؟ أنا معايا موبايل بزراير. أبعتلك "تمام" النهارده، توصلك بكرة الصبح.', expression: 'annoyed' },
    ], [
      { speaker: me, text: 'وريني الموبايل.' },
      { speaker: 'Feras', text: 'ده مش موبايل، ده سلاح. وقع من الدور التالت وهو اللي كسر الأرض.' },
    ]],
    bad: [[
      { speaker: me, text: 'انزل يا عم، الشلة كلها نازلة.' },
      { speaker: 'bad', text: 'مش هقدر، عندي رندر فاضل له تلات دقايق.' },
      { speaker: me, text: 'من إمتى؟' },
      { speaker: 'bad', text: 'من إمبارح.', expression: 'annoyed' },
    ], [
      { speaker: me, text: 'العميل عايز إيه المرة دي؟' },
      { speaker: 'bad', text: 'عايز اللوجو أكبر… وأصغر في نفس الوقت. وعايزه "يفرقع".' },
    ]],
    Ablenkeno: [[
      { speaker: me, text: 'رايح السينما تاني؟' },
      { speaker: 'Ablenkeno', text: 'آه. والمرة دي هتفرج على الفيلم للآخر إن شاء الله.' },
      { speaker: me, text: 'ليه، المرة اللي فاتت حصل إيه؟' },
      { speaker: 'Ablenkeno', text: '…', expression: 'annoyed', auto: 1.2 },
      { speaker: 'Ablenkeno', text: 'ماتفتحش الموضوع ده.' },
    ], [
      { speaker: me, text: 'هتروح لوحدك؟' },
      { speaker: 'Ablenkeno', text: 'لا مش لوحدي.', expression: 'happy' },
      { speaker: me, text: 'آه… فهمت. ربنا يستر على السينما.' },
    ], [
      { speaker: me, text: 'إنت شارب كام بيبسي النهارده؟' },
      { speaker: 'Ablenkeno', text: 'النهارده؟ أنا لسه بادئ. دي التالتة… ولا الخامسة.' },
      { speaker: me, text: 'إنت لو اتعورت هيطلع منك بيبسي.' },
      { speaker: 'Ablenkeno', text: 'متقولش كده… أنا كده عطشت.', expression: 'happy' },
    ]],
  };
  const all = { ...lines, ...NEW_FRIEND_TALK(me) } as Record<CharacterId, Script[]>;
  const options = all[them];
  return options[met % options.length];
}

export function waiterTalk(me: CharacterId, flags: Set<string>): Script {
  if (flags.has('freeloader')) return [
    { speaker: NPC.sayed, text: 'إنت تاني؟ بتاع "قاعد بس"؟ الكرسي ده عليه إيجار يا حبيبي.', expression: 'annoyed' },
    { speaker: me, text: 'خلاص يا أبو ملك، هات شاي.' },
    { speaker: NPC.sayed, text: 'أيوه كده. الشاي بيتحسب، والقعدة اللي فاتت كمان.' },
  ];
  const pepsi: Script = me === 'Ablenkeno' ? [
    { speaker: 'Ablenkeno', text: 'أبو ملك، عندك بيبسي؟' },
    { speaker: NPC.sayed, text: 'دي قهوة يا ابني. عندنا شاي وقهوة وحلبة. البيبسي ده عند طارق.' },
    { speaker: 'Ablenkeno', text: 'خلاص… هات أي حاجة، وأنا هشربها وأنا متخيلها بيبسي.' },
  ] : [];
  return [
    ...pepsi,
    { speaker: NPC.sayed, text: 'أهلًا يا باشا! تشرب إيه؟' },
    { choices: [
      { text: 'شاي، سكر زيادة', flag: 'tea', then: [
        { speaker: NPC.sayed, text: 'شاي بسكر زيادة؟ ولا سكر بشاي؟ ماشي يا عسل.' },
      ] },
      { text: 'قهوة مظبوط', flag: 'coffee', then: [
        { speaker: NPC.sayed, text: 'قهوة مظبوط… لواحد مش مظبوط خالص. حاضر.' },
      ] },
      { text: 'ولا حاجة، أنا قاعد بس', flag: 'freeloader', then: [
        { speaker: NPC.sayed, text: 'قاعد بس؟ دي قهوة يا حبيبي مش جمعية خيرية.', expression: 'annoyed' },
        { speaker: NPC.sayed, text: 'ماشي… أنا هفتكرلك دي.' },
      ] },
    ] },
  ];
}

export function kioskTalk(me: CharacterId): Script {
  if (me === '7at7ot') return [
    { speaker: '7at7ot', text: 'عم طارق! عندك شاحن؟ أنا على ٢٪ وهي لسه في نص الحكاية.' },
    { speaker: NPC.hamdy, text: 'عندي شاحن، بس الشاحن مش هيحل مشكلتك يا ابني.' },
  ];
  if (me === 'Ablenkeno') return [
    { speaker: 'Ablenkeno', text: 'عم طارق، تلاتة بيبسي ساقعين.' },
    { speaker: NPC.hamdy, text: 'تلاتة؟ ده أنا بقيت أجيب الكرتونة مخصوص علشانك. خد، وسيب واحدة لباقي الحي.' },
  ];
  if (me === 'Feras') return [
    { speaker: 'Feras', text: 'عندك كارت شحن؟' },
    { speaker: NPC.hamdy, text: 'كارت شحن؟! أنا بقالي عشر سنين محدش طلب مني كارت. خد، ده آخر واحد في مصر.' },
  ];
  return [
    { speaker: me, text: 'لا شكرًا يا عم طارق، بتفرّج بس.' },
    { speaker: NPC.hamdy, text: 'الفرجة بفلوس على فكرة.' },
  ];
}

const OWNERS: Partial<Record<LocationId, CharacterId>> = {
  warehouse: 'Nasr', base: 'Feras', university: 'Diablo', cinema: 'Ablenkeno', badHome: 'bad',
};

export function doorTalk(me: CharacterId, loc: LocationId): Script {
  const mine = OWNERS[loc] === me;
  const own: Partial<Record<LocationId, string>> = {
    warehouse: 'المخزن… لسه فيه أربعين رف مستنيّيني. الرفوف مش هتهرب، القهوة ممكن تخلص.',
    base: 'لأ لأ، أنا لسه خارج. لو دخلت تاني مش هعرف أطلع.',
    university: 'الجامعة… مكان جميل جدًا، لولا الامتحانات والدكاترة والطلبة والمباني.',
    cinema: '(بيبص للباب بقلق) …خلينا بعدين.',
    badHome: 'البيت. الماك جوه بيعمل رندر من إمبارح، محدش يقرّب منه ولا يتنفّس جنبه.',
  };
  const other: Partial<Record<LocationId, string>> = {
    warehouse: 'ده مخزن Nasr. لو دخلت هيدّيني مفتاح ١٣ ويقولّي "امسك ده" لحد بالليل.',
    base: 'ممنوع الاقتراب والتصوير… ومن غير ما حد يقول، أنا ماشي.',
    university: 'أدخل الجامعة؟ ربنا يكون في عون Diablo.',
    cinema: 'سينما؟ لو عايز تعرف حكاية السينما اسأل Ablenkeno… بس من بعيد.',
    badHome: 'بيت bad. لو خبطت هيرد من جوه: "مش فاضي، بعمل رندر".',
  };
  return [
    { speaker: me, text: (mine ? own[loc] : other[loc]) ?? '…' },
    { speaker: '', text: '(المكان ده هيتفتح في المراحل الجاية من اللعبة)', auto: 1.8 },
  ];
}

export const PASSERBY_BARKS = [
  'هو انتو الشلة دي عددكم كام بالظبط؟ كل شوية بيطلع واحد جديد.',
  'فيه واحد طالع من شباك ميكروباص بيسلّم على الناس… ده طبيعي؟',
  'شفت قطة اسمها زعتر بتجري ورا واحد معاه موتوسيكل كهربا.',
  'يا ابني ابعد عن الرصيف، الرصيف ده للعربيات.',
  'حد شاف قطة بيضا؟ بترد على اسم "بسبس".',
  'الجو حر… والله الجو حر.',
  'حد شاف واحد طويل كده ماسك بيبسي؟ أصل الكشك خلص من ساعة ما عدّى.',
];

export const FINALE: Script = [
  { speaker: '', text: 'أخيرًا… الشلة كلها على قهوة واحدة. ١١ واحد. حدث تاريخي.', sfx: 'success' },
  { speaker: NPC.sayed, text: '١١ واحد على ٣ ترابيزات؟ ومين فيكم هيطلب؟' },
  { speaker: 'Nasr', text: 'مش مصدّق إننا اتجمعنا.', expression: 'happy' },
  { speaker: 'Slavio', text: 'أنا سلّمت على ٤٠ واحد في الطريق!', expression: 'happy' },
  { speaker: 'bad', text: 'أنا نازل عشر دقايق بس. الرندر فاضل له ساعتين. ومؤمن لسه ما فهمش الـ for loop.' },
  { speaker: 'Moamen', text: 'فهمتها… بس زعتر قعد على الكيبورد ومسحها.' },
  { speaker: 'Diablo', text: 'حد فيكم فاكر أي حاجة من أي مادة؟ أي مادة؟' },
  { speaker: 'Feras', text: 'أنا فاكر إن الإجازة بتخلص قبل ما تبدأ.' },
  { speaker: 'Abdo', text: 'أنا لازم أمشي بدري. البطارية هتفصل.' },
  { speaker: 'Abbasi', text: 'وأنا عندي ماتش… وبعده ماتش فيفا… وبعده ميندي.', expression: 'happy' },
  { speaker: 'AmrKhaled', text: 'وأنا عايز حد يقعد معايا أصوّر عليه الحلقة. أي متطوع؟' },
  { speaker: 'Nasr', text: 'مساج ببلاش؟ أنا.' },
  { speaker: 'AmrKhaled', text: 'علاج. طبيعي.', expression: 'annoyed' },
  { speaker: '7at7ot', text: '(في التليفون) لا يا حبيبتي مش قاعد مع حد… (يبص للشلة) …محدش مهم.' },
  { speaker: 'Nasr', text: 'محدش مهم؟! ١١ واحد ومحدش مهم؟!', expression: 'shocked' },
  { speaker: 'Ablenkeno', text: 'طب أنا لازم أمشي، عندي فيلم كمان شوية… والبيبسي خلص.' },
  { speaker: 'Feras', text: 'هتكمّله للآخر المرة دي؟' },
  { speaker: 'Ablenkeno', text: '…ماتفتحش الموضوع ده.', expression: 'annoyed' },
  { speaker: '', text: '(موبايل Nasr بيرن)', sfx: 'ring', auto: 1.4 },
  { speaker: NPC.manager, text: 'يا Nasr! العميل عايز الرفوف تتركّب النهارده. قبل العصر!' },
  { speaker: 'Nasr', text: 'النهارده؟! ده أنا لسه طالب الشاي!', expression: 'shocked' },
  { speaker: '', text: 'وهنا… كل واحد اتشد ليومه. واليوم العادي بدأ يبقى مش عادي خالص.' },
  { speaker: '', text: 'دلوقتي: كل واحد عنده مهمته. بدّل بينهم بـ F، وآخر اليوم اتجمعوا تاني على القهوة.' },
];

/** Chats with the five newer friends. */
function NEW_FRIEND_TALK(me: CharacterId): Record<'Abbasi' | 'AmrKhaled' | 'Slavio' | 'Abdo' | 'Moamen', Script[]> {
  return {
    Abbasi: [[
      { speaker: me, text: 'نازل الماتش النهارده؟' },
      { speaker: 'Abbasi', text: 'نازل. وبعد الماتش على البيت على طول، عندي ماتش فيفا… وبعدين GTA 6.' },
      { speaker: me, text: 'وبعدين؟' },
      { speaker: 'Abbasi', text: 'وبعدين ميندي.', expression: 'happy' },
    ], [
      { speaker: me, text: 'يا عباسي، ميندي دي شخصية في لعبة.' },
      { speaker: 'Abbasi', text: 'وإنت مالك؟ كل واحد وذوقه.', expression: 'annoyed' },
    ]],
    AmrKhaled: [[
      { speaker: me, text: 'إزيك يا مدلكاتي.' },
      { speaker: 'AmrKhaled', text: 'علاج طبيعي. علاج. طبيعي. بقالي ٣ سنين بقولكم.', expression: 'annoyed' },
      { speaker: me, text: 'طب ضهري واجعني، هتعمل مساج ولا لأ؟' },
      { speaker: 'AmrKhaled', text: '…ادخل الأوضة.' },
    ], [
      { speaker: me, text: 'القناة عاملة إيه؟' },
      { speaker: 'AmrKhaled', text: '"Behind the Injury". الحلقة الجاية عن الركبة. اعمل لايك.' },
      { speaker: me, text: 'لو الحلقة عن مساج الرجلين هعمل شير.' },
      { speaker: 'AmrKhaled', text: 'إنتوا ليه كده؟', expression: 'annoyed' },
    ]],
    Slavio: [[
      { speaker: me, text: 'إنت جيت من طنطا إزاي؟' },
      { speaker: 'Slavio', text: 'ميكروباص. وطول الطريق مطلّع نص جسمي من الشباك بسلّم على الناس.', expression: 'happy' },
      { speaker: me, text: 'والسواق؟' },
      { speaker: 'Slavio', text: 'السواق بقى صاحبي. هو والعربية البوليس اللي رقصتلها.' },
    ], [
      { speaker: me, text: 'يا سلافيو اهدى شوية.' },
      { speaker: 'Slavio', text: 'أهدى؟ أنا هادي. ده أنا في وضع الهدوء دلوقتي.', expression: 'shocked' },
    ]],
    Abdo: [[
      { speaker: me, text: 'يا عابادو! وصّلني مشوار بالموتوسيكل.' },
      { speaker: 'Abdo', text: 'مقدرش، البطارية هتفصل.' },
      { speaker: me, text: 'دي لسه ٤١٪!' },
      { speaker: 'Abdo', text: 'ما هي دي البداية. الموتوسيكل ده بيفصل وهو مليان.', expression: 'annoyed' },
    ], [
      { speaker: me, text: 'شغلك في التجمع عامل إيه؟' },
      { speaker: 'Abdo', text: 'رايح التجمع ببطارية، وراجع ماشي جنب الموتوسيكل. الحمد لله.' },
    ]],
    Moamen: [[
      { speaker: me, text: 'زعتر عامل إيه؟' },
      { speaker: 'Moamen', text: 'زعتر النهارده كسر كوباية، وقعد على الكيبورد، وبعت إيميل للمدير.', expression: 'annoyed' },
      { speaker: me, text: 'بعت إيه؟' },
      { speaker: 'Moamen', text: '"ججججججججججج". والمدير رد "تمام".' },
    ], [
      { speaker: me, text: 'رايح لباد؟' },
      { speaker: 'Moamen', text: 'آه، يذاكرلي برمجة. هو بيشرح، وأنا بهز راسي، وزعتر بيقطع السلك.' },
    ]],
  };
}

/** Restaurants and the vape shop. */
export function aleppoTalk(me: CharacterId): Script {
  if (me === 'Ablenkeno') return [
    { speaker: 'Ablenkeno', text: 'شاورما فراخ… وبيبسي.' },
    { speaker: NPC.aleppo, text: 'البيبسي خلص من ساعة ما شفناك جاي من أول الشارع.' },
  ];
  if (me === 'Abbasi') return [
    { speaker: NPC.aleppo, text: 'يا كابتن! عملتلك ساندوتش الماتش زي كل مرة.' },
    { speaker: 'Abbasi', text: 'تسلم. هاكله بعد الماتش… وبعد الفيفا… وبعد ميندي.' },
  ];
  return [
    { speaker: NPC.aleppo, text: 'أهلا وسهلا! شاورما؟ فتة؟ ولا الاتنين؟' },
    { choices: [
      { text: 'شاورما سوري، دبل ثومية', then: [{ speaker: NPC.aleppo, text: 'دبل ثومية؟ يبقى محدش هيكلمك النهارده. صحتين.' }] },
      { text: 'فتة', then: [{ speaker: NPC.aleppo, text: 'فتة على أصولها. ده حلب الشهباء يا باشا، مش أي حتة.' }] },
      { text: 'ولا حاجة، بشم الريحة بس', then: [{ speaker: NPC.aleppo, text: 'الشم ببلاش… لحد دلوقتي.', expression: 'annoyed' }] },
    ] },
  ];
}

export function tataTalk(me: CharacterId): Script {
  if (me === 'Abdo') return [
    { speaker: NPC.tata, text: 'هتاخد إيه يا عابادو؟' },
    { speaker: 'Abdo', text: 'بسرعة بس، البطارية هتفصل وأنا لسه هرجع التجمع.' },
    { speaker: NPC.tata, text: 'هو إنت مش بتقول كده من سنة؟' },
  ];
  return [
    { speaker: NPC.tata, text: 'أهلًا بيك في طأطأ! تطلب إيه؟' },
    { speaker: me, text: 'أي حاجة بسرعة، الشلة مستنياني.' },
    { speaker: NPC.tata, text: 'كلمة "بسرعة" هنا معناها ربع ساعة. اقعد.' },
  ];
}

export function dukhanTalk(me: CharacterId): Script {
  if (me === '7at7ot') return [
    { speaker: NPC.dukhan, text: 'حتحوت! مكانك محجوز على الدكة زي كل يوم.' },
    { speaker: '7at7ot', text: '(في التليفون) لا يا حبيبتي أنا مش في دخان… (يقعد على الدكة)' },
    { speaker: NPC.dukhan, text: 'إنت بتقضي هنا وقت أكتر مني على فكرة.' },
  ];
  return [
    { speaker: NPC.dukhan, text: 'أهلًا! بتدوّر على حتحوت؟ هتلاقيه على الدكة، دايمًا على الدكة.' },
  ];
}
