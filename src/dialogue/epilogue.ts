import type { Script } from './Dialogue';
import { NPC } from './scripts';

// Stage 5: the end of the "normal day". Everyone back at the ahwa; each friend's
// mission outcome (saved as flags) changes what gets said.
export const EPILOGUE = (f: Set<string>): Script => [
  { speaker: '', text: 'آخر اليوم. الستة على نفس القهوة تاني. أشكالهم كأنهم راجعين من حرب.', auto: 2.2 },
  { speaker: NPC.sayed, text: 'تشربوا إيه؟' },
  { speaker: 'Nasr', text: 'أي حاجة يا أبو ملك. بس مش عايز أسمع كلمة "سنتي" تاني النهارده.', expression: 'annoyed' },
  ...(f.has('wh_faked') ? [{ speaker: 'Nasr', text: 'المدير قعد يشكر في فرق ماحصلش أصلًا. أنا عبقري.', expression: 'happy' as const }] : []),
  ...(f.has('feras_sent')
    ? [{ speaker: 'Feras', text: 'على فكرة أنا بعتلكم tamam الصبح.' }, { speaker: 'Nasr', text: 'وصلت الساعة ٤ العصر يا Feras. إحنا كنا خلاص نسينا سألنا على إيه.' }]
    : [{ speaker: 'Feras', text: 'أنا كنت هبعت tamam… بس الشاويش خد "الكشاف".' }, { speaker: 'Diablo', text: 'الكشاف؟' }, { speaker: 'Feras', text: 'متسألش.' }]),
  ...(f.has('diablo_pass')
    ? [{ speaker: 'Diablo', text: 'أنا نجحت النهارده!', expression: 'happy' as const }, { speaker: 'bad', text: 'بجد؟ في إيه؟' }, { speaker: 'Diablo', text: 'في مادة مش بتاعتي.', expression: 'annoyed' as const }]
    : [{ speaker: 'Diablo', text: 'أنا هشوفكم الترم الجاي… في نفس المادة.' }, { speaker: 'Nasr', text: 'متقلقش، المادة مش هتهرب.' }]),
  { speaker: 'bad', text: f.has('bad_logo_both') ? 'أنا عملت اللوجو أكبر وأصغر في نفس الوقت. العميل عيط من الفرحة.' : 'سلمت الإعلان. وجالي ٢٧ ملحوظة صوت.' },
  { speaker: 'bad', text: 'والرندر الجديد واقف على ٩٩٪ من ساعتين. أنا نازل عشر دقايق بس.' },
  { speaker: '7at7ot', text: 'الطلبات وصلت كلها. والبيبسي بتاع Ablenkeno أهو.' },
  ...(f.has('7at7ot_hungup') ? [{ speaker: 'Feras', text: 'وهي قفلت في وشك كام مرة؟' }, { speaker: '7at7ot', text: '(في التليفون) لا يا حبيبتي ده Feras… لا مش مهم.' }, { speaker: 'Feras', text: 'مش مهم؟!', expression: 'shocked' as const }]
    : [{ speaker: '7at7ot', text: '(في التليفون) لا يا حبيبتي، ده مش حد… دول الشلة.' }, { speaker: 'Nasr', text: 'إحنا اترقينا من "محدش مهم" لـ "الشلة". يوم تاريخي.' }]),
  { speaker: 'Ablenkeno', text: '(بيفتح البيبسي) شكرًا يا 7at7ot.' },
  { speaker: 'Nasr', text: 'وإنت يا Ablenkeno؟ الفيلم كان حلو؟' },
  { speaker: 'Ablenkeno', text: 'كان حلو جدًا… لحد الآخر تقريبًا.' },
  { speaker: 'Diablo', text: 'تقريبًا؟ اتطردت تاني؟', expression: 'shocked' },
  { speaker: 'bad', text: 'طب عملت إيه المرة دي؟' },
  { speaker: 'Ablenkeno', text: '…', expression: 'annoyed', auto: 1.4 },
  { speaker: 'Ablenkeno', text: 'ماتفتحوش الموضوع ده.' },
  { speaker: '', text: '(صمت محرج طويل. حتى أبو ملك بطّل يمسح الترابيزة.)', auto: 2.2 },
  { speaker: NPC.sayed, text: 'الحساب يا شباب.' },
  { speaker: 'Nasr', text: 'مين اللي هيدفع؟' },
  { speaker: '', text: '(الستة بيبصوا لبعض… وبعدين كلهم بيبصوا لـ Ablenkeno.)', auto: 2 },
  { speaker: 'Ablenkeno', text: 'أنا؟! ليه أنا؟!', expression: 'shocked' },
  { speaker: 'Nasr', text: 'عشان مش هنسألك عن السينما.' },
  { speaker: 'Ablenkeno', text: '…حاضر.' },
  { speaker: '', text: 'وهكذا خلص يوم عادي جدًا… في حياة ستة أغبيا.' },
  { speaker: '', text: 'بكرة؟ يوم عادي تاني. نفس القهوة، نفس الشلة، ونفس الـ ٩٩٪. شكرًا إنك لعبت 🎉' },
];
