import type { Script } from './Dialogue';
import { NPC } from './scripts';

// Stage 5: the end of the "normal day". Everyone meets at the ahwa at night; each friend's
// mission outcome (saved as flags) changes what gets said.
export const EPILOGUE = (f: Set<string>): Script => [
  { speaker: '', text: 'بليل. الشلة كلها اتلمّت على القهوة أخيرًا. ١١ واحد شكلهم راجعين من حرب.', auto: 2.2 },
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
  // the newer five
  { speaker: 'Slavio', text: f.has('slavio_danced') ? 'وأنا رقصت للكمين والأمين ضحك! بقينا صحاب!' : 'وأنا رقصت للكمين… والأمين سألني لو أنا كويس.', expression: 'happy' },
  { speaker: 'Diablo', text: 'إنت رقصت قدام البوليس؟! تاني؟!', expression: 'shocked' },
  { speaker: 'Slavio', text: f.has('slavio_greeted_all') ? 'وسلّمت على كل الناس في الطريق. كلهم.' : 'وسلّمت على نص الناس بس. السواق كان بيقفل الشباك.' },
  { speaker: 'Abdo', text: f.has('abdo_pushed') ? 'أنا زقّيت الموتوسيكل نص التجمع. أنا قلتلكم البطارية هتفصل.' : 'البطارية ما فصلتش ولا مرة النهارده. أنا خايف. ده هدوء ما قبل العاصفة.' },
  { speaker: 'Feras', text: 'هي هتفصل يا عابادو. وإنت قاعد هنا. على الكرسي.' },
  { speaker: 'Abbasi', text: f.has('abbasi_hattrick') ? 'أنا جبت هاتريك في الماتش!' : 'الماتش كان صعب… كنت سرحان.', expression: f.has('abbasi_hattrick') ? 'happy' : 'annoyed' },
  { speaker: 'AmrKhaled', text: 'سرحان في إيه؟' },
  { speaker: 'Abbasi', text: 'في ميندي.', expression: 'happy' },
  { speaker: 'Nasr', text: 'دي شخصية في GTA يا عباسي.' },
  { speaker: 'Abbasi', text: 'وإنت مالك؟', expression: 'annoyed' },
  { speaker: 'AmrKhaled', text: f.has('amr_viral') ? 'على فكرة، حلقة نصر جابت مشاهدات كتير. "علاج. طبيعي!!!" بقت تريند.' : 'حلقة نصر نزلت… وأول كومنت كان "مدلكاتي".', expression: f.has('amr_viral') ? 'happy' : 'annoyed' },
  { speaker: 'Nasr', text: 'وضهري بقى أحسن. شكرًا يا مدلكاتي.' },
  { speaker: 'AmrKhaled', text: 'يا جدعان… علاج. طبيعي.', expression: 'annoyed' },
  { speaker: 'Moamen', text: f.has('moamen_studied') ? 'وباد ذاكرلي برمجة وفهمت. تقريبًا.' : 'وباد ذاكرلي برمجة… وهنعيد بكرة.' },
  { speaker: 'bad', text: 'بشرط زعتر ميجيش.' },
  { speaker: 'Moamen', text: 'زعتر النهارده كسر كوباية، وقعد على الكيبورد، وهرب في الشارع، وعض شاحنك.' },
  { speaker: 'bad', text: 'أيوه… وده شاحني اللي في بقه في الصورة دي؟', expression: 'shocked' },
  { speaker: 'Moamen', text: '…ماتفتحش الموضوع ده.' },
  { speaker: 'Ablenkeno', text: 'دي جملتي!!', expression: 'shocked' },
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
  { speaker: '', text: '(الـ١١ بيبصوا لبعض… وبعدين كلهم بيبصوا لـ Ablenkeno.)', auto: 2 },
  { speaker: 'Ablenkeno', text: 'أنا؟! ليه أنا؟!', expression: 'shocked' },
  { speaker: 'Nasr', text: 'عشان مش هنسألك عن السينما.' },
  { speaker: 'Ablenkeno', text: '…حاضر.' },
  { speaker: '', text: 'وهكذا خلص يوم عادي جدًا… في حياة ستة أغبيا. (اللي هما ١١.)' },
  { speaker: '', text: 'بكرة؟ يوم عادي تاني. نفس القهوة، نفس الشلة، ونفس الـ ٩٩٪. شكرًا إنك لعبت 🎉' },
];
