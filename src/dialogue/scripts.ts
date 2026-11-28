import type { CharacterId } from '../characters/characterData';
import type { LocationId } from '../world/World';
import type { Script } from './Dialogue';

// All dialogue is Egyptian Arabic. Speakers use the exact character IDs.
// NOTE: jokes only build on the premises the user gave for each friend.
// Ablenkeno's cinema incident is NEVER explained (user's call: funnier that way). He also drinks a LOT of Pepsi.

export const NPC = { sayed: 'عم سيد (القهوجي)', hamdy: 'عم حمدي (الكشك)', manager: 'مدير المخزن', ragab: 'عم رجب (عامل)', passerby: 'واحد معدّي', sgt: 'الشاويش (خيالي)' };

export const INTRO: Script = [
  { speaker: '', text: 'يوم عادي جدًا… في حياة ستة أغبيا.', auto: 1.6 },
  { speaker: '', text: 'رسالة جديدة على جروب "الشلة":', sfx: 'ring', auto: 1.2 },
  { speaker: 'Nasr', text: 'يا جماعة، النهارده على القهوة. محدش يتأخر ولا يعمل فيها مشغول.' },
  { speaker: 'bad', text: 'مش هقدر، عندي تسليم.' },
  { speaker: 'Diablo', text: 'وأنا عندي امتحان بكرة… يعني جاي طبعًا، هذاكر إيه يعني.' },
  { speaker: 'Feras', text: 'تـ… تم… تمام. (الكلمة دي خدت مني تلات دقايق على الزراير)' },
  { speaker: '7at7ot', text: 'ثانية بس، بكلمها وجاي.' },
  { speaker: 'Nasr', text: 'إنت بتقول "ثانية بس" من سنة ٢٠١٩.' },
  { speaker: 'Ablenkeno', text: 'أنا رايح السينما الأول، وهعدّي على الكشك آخد بيبسي، وراجع على طول.', expression: 'happy' },
  { speaker: 'Nasr', text: 'بيبسي تاني؟ ده إنت دمك بقى فوّار.' },
  { speaker: 'bad', text: 'السينما؟ تاني؟ بعد اللي حصل؟' },
  { speaker: 'Ablenkeno', text: '…ماتفتحش الموضوع ده.', expression: 'annoyed' },
  { speaker: '', text: 'محدش فيهم كان يعرف إن اليوم ده هيبقى أطول يوم في حياتهم.' },
  { speaker: '', text: 'المهمة: لمّ الستة على "قهوة الشلة" في نص المدينة. اضغط F عشان تبدّل بين الشخصيات.' },
];

/** Talking to a friend. `me` is whoever the player controls right now. */
export function friendTalk(me: CharacterId, them: CharacterId, met: number): Script {
  const lines: Record<CharacterId, Script[]> = {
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
  const options = lines[them];
  return options[met % options.length];
}

export function waiterTalk(me: CharacterId, flags: Set<string>): Script {
  if (flags.has('freeloader')) return [
    { speaker: NPC.sayed, text: 'إنت تاني؟ بتاع "قاعد بس"؟ الكرسي ده عليه إيجار يا حبيبي.', expression: 'annoyed' },
    { speaker: me, text: 'خلاص يا عم سيد، هات شاي.' },
    { speaker: NPC.sayed, text: 'أيوه كده. الشاي بيتحسب، والقعدة اللي فاتت كمان.' },
  ];
  const pepsi: Script = me === 'Ablenkeno' ? [
    { speaker: 'Ablenkeno', text: 'عم سيد، عندك بيبسي؟' },
    { speaker: NPC.sayed, text: 'دي قهوة يا ابني. عندنا شاي وقهوة وحلبة. البيبسي ده عند حمدي.' },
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
    { speaker: '7at7ot', text: 'عم حمدي! عندك شاحن؟ أنا على ٢٪ وهي لسه في نص الحكاية.' },
    { speaker: NPC.hamdy, text: 'عندي شاحن، بس الشاحن مش هيحل مشكلتك يا ابني.' },
  ];
  if (me === 'Ablenkeno') return [
    { speaker: 'Ablenkeno', text: 'عم حمدي، تلاتة بيبسي ساقعين.' },
    { speaker: NPC.hamdy, text: 'تلاتة؟ ده أنا بقيت أجيب الكرتونة مخصوص علشانك. خد، وسيب واحدة لباقي الحي.' },
  ];
  if (me === 'Feras') return [
    { speaker: 'Feras', text: 'عندك كارت شحن؟' },
    { speaker: NPC.hamdy, text: 'كارت شحن؟! أنا بقالي عشر سنين محدش طلب مني كارت. خد، ده آخر واحد في مصر.' },
  ];
  return [
    { speaker: me, text: 'لا شكرًا يا عم حمدي، بتفرّج بس.' },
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
  'هو انتو الستة دول ورا بعض كده على طول؟',
  'يا ابني ابعد عن الرصيف، الرصيف ده للعربيات.',
  'حد شاف قطة بيضا؟ بترد على اسم "بسبس".',
  'الجو حر… والله الجو حر.',
  'حد شاف واحد طويل كده ماسك بيبسي؟ أصل الكشك خلص من ساعة ما عدّى.',
];

export const FINALE: Script = [
  { speaker: '', text: 'أخيرًا… الستة على قهوة واحدة. حدث تاريخي.', sfx: 'success' },
  { speaker: 'Nasr', text: 'مش مصدّق إننا اتجمعنا.', expression: 'happy' },
  { speaker: 'bad', text: 'أنا نازل عشر دقايق بس. الرندر فاضل له ساعتين.' },
  { speaker: 'Diablo', text: 'حد فيكم فاكر أي حاجة من أي مادة؟ أي مادة؟' },
  { speaker: 'Feras', text: 'أنا فاكر إن الإجازة بتخلص قبل ما تبدأ.' },
  { speaker: '7at7ot', text: '(في التليفون) لا يا حبيبتي مش قاعد مع حد… (يبص للشلة) …محدش مهم.' },
  { speaker: 'Nasr', text: 'محدش مهم؟!', expression: 'shocked' },
  { speaker: 'Ablenkeno', text: 'طب أنا لازم أمشي، عندي فيلم كمان شوية… والبيبسي خلص.' },
  { speaker: 'Diablo', text: 'إنت جاي ومعاك أربعة!', expression: 'shocked' },
  { speaker: 'Ablenkeno', text: 'ما أنا قلت خلص.' },
  { speaker: 'Feras', text: 'هتكمّله للآخر المرة دي؟' },
  { speaker: 'Ablenkeno', text: '…ماتفتحش الموضوع ده.', expression: 'annoyed' },
  { speaker: '', text: '(موبايل Nasr بيرن)', sfx: 'ring', auto: 1.4 },
  { speaker: NPC.manager, text: 'يا Nasr! العميل عايز الرفوف تتركّب النهارده. قبل العصر!' },
  { speaker: 'Nasr', text: 'النهارده؟! ده أنا لسه طالب الشاي!', expression: 'shocked' },
  { speaker: NPC.manager, text: 'والشاي ده هيركّب رفوف؟ يلا!' },
  { speaker: '', text: 'وهنا… اليوم العادي بدأ يبقى مش عادي خالص.' },
  { speaker: '', text: 'نهاية البرولوج. المهمة الجاية: مخزن Nasr (المرحلة التالتة).' },
];
