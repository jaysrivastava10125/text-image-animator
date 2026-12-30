import { LANGUAGES } from "./languages.js";

const RTL_LANGS = new Set(["Arabic", "Persian", "Urdu", "Hebrew"]);

export function isRtlLang(lang) {
  return RTL_LANGS.has(lang);
}

// Diverse curated single-line multilingual sets (verified translations across 24-60 languages).
export const POETIC_LINE_SETS = Object.freeze([
  {
    id: "love",
    topic: "Love",
    english: "I love you",
    translations: LANGUAGES,
  },
  {
    id: "hope",
    topic: "Hope",
    english: "Tomorrow holds new light",
    translations: Object.freeze([
      { lang: "English", text: "Tomorrow holds new light" },
      { lang: "Spanish", text: "El mañana trae nueva luz" },
      { lang: "French", text: "Demain porte une lumière nouvelle" },
      { lang: "Italian", text: "Il domani porta nuova luce" },
      { lang: "Portuguese", text: "O amanhã traz nova luz" },
      { lang: "German", text: "Morgen bringt neues Licht" },
      { lang: "Dutch", text: "Morgen brengt nieuw licht" },
      { lang: "Polish", text: "Jutro niesie nowe światło" },
      { lang: "Romanian", text: "Mâine aduce o lumină nouă" },
      { lang: "Swedish", text: "Morgondagen bär nytt ljus" },
      { lang: "Norwegian", text: "Morgendagen bærer nytt lys" },
      { lang: "Danish", text: "I morgen bringer nyt lys" },
      { lang: "Finnish", text: "Huominen tuo uutta valoa" },
      { lang: "Turkish", text: "Yarın yeni bir ışık taşır" },
      { lang: "Russian", text: "Завтра принесёт новый свет" },
      { lang: "Ukrainian", text: "Завтра принесе нове світло" },
      { lang: "Greek", text: "Το αύριο φέρνει νέο φως" },
      { lang: "Arabic", text: "غداً يحمل نوراً جديداً" },
      { lang: "Persian", text: "فردا نوری تازه دارد" },
      { lang: "Hindi", text: "कल नई रोशनी लाएगा" },
      { lang: "Bengali", text: "আগামীকাল নতুন আলো নিয়ে আসে" },
      { lang: "Indonesian", text: "Esok membawa cahaya baru" },
      { lang: "Japanese", text: "明日は新しい光を運ぶ" },
      { lang: "Korean", text: "내일은 새로운 빛을 품어" },
      { lang: "Chinese", text: "明天怀着新的光芒" },
    ]),
  },
  {
    id: "night-sky",
    topic: "Night Sky",
    english: "Even in darkness, stars shine",
    translations: Object.freeze([
      { lang: "English", text: "Even in darkness, stars shine" },
      { lang: "Spanish", text: "Incluso en la oscuridad, brillan las estrellas" },
      { lang: "French", text: "Même dans la nuit, les étoiles brillent" },
      { lang: "Italian", text: "Anche nel buio, brillano le stelle" },
      { lang: "Portuguese", text: "Mesmo no escuro, as estrelas brilham" },
      { lang: "German", text: "Selbst im Dunkeln leuchten die Sterne" },
      { lang: "Dutch", text: "Zelfs in het donker schijnen de sterren" },
      { lang: "Polish", text: "Nawet w ciemności świecą gwiazdy" },
      { lang: "Romanian", text: "Chiar și în întuneric, stelele strălucesc" },
      { lang: "Swedish", text: "Även i mörkret lyser stjärnorna" },
      { lang: "Norwegian", text: "Selv i mørket skinner stjernene" },
      { lang: "Danish", text: "Selv i mørket skinner stjernerne" },
      { lang: "Finnish", text: "Pimeässäkin tähdet loistavat" },
      { lang: "Turkish", text: "Karanlıkta bile yıldızlar parlar" },
      { lang: "Russian", text: "Даже во тьме сияют звёзды" },
      { lang: "Ukrainian", text: "Навіть у темряві сяють зорі" },
      { lang: "Greek", text: "Ακόμα και στο σκοτάδι λάμπουν τα αστέρια" },
      { lang: "Arabic", text: "حتى في الظلام تلمع النجوم" },
      { lang: "Persian", text: "حتی در تاریکی ستاره‌ها می‌درخشند" },
      { lang: "Hindi", text: "अँधेरे में भी तारे चमकते हैं" },
      { lang: "Bengali", text: "অন্ধকারেও তারা জ্বলে" },
      { lang: "Indonesian", text: "Bahkan dalam gelap, bintang bersinar" },
      { lang: "Filipino", text: "Kahit sa dilim, kumikislap ang mga bituin" },
      { lang: "Japanese", text: "暗闇の中でも星は輝く" },
      { lang: "Korean", text: "어둠 속에서도 별은 빛나" },
      { lang: "Chinese", text: "即使在黑暗中，星辰依然闪耀" },
    ]),
  },
  {
    id: "peace",
    topic: "Peace",
    english: "Still water mirrors the sky",
    translations: Object.freeze([
      { lang: "English", text: "Still water mirrors the sky" },
      { lang: "Spanish", text: "El agua tranquila refleja el cielo" },
      { lang: "French", text: "L'eau calme reflète le ciel" },
      { lang: "Italian", text: "L'acqua calma riflette il cielo" },
      { lang: "Portuguese", text: "A água calma espelha o céu" },
      { lang: "German", text: "Stilles Wasser spiegelt den Himmel" },
      { lang: "Dutch", text: "Stil water spiegelt de hemel" },
      { lang: "Polish", text: "Spokojna woda odbija niebo" },
      { lang: "Swedish", text: "Stilla vatten speglar himlen" },
      { lang: "Norwegian", text: "Stille vann speiler himmelen" },
      { lang: "Danish", text: "Stille vand spejler himlen" },
      { lang: "Finnish", text: "Tyyni vesi heijastaa taivaan" },
      { lang: "Turkish", text: "Durgun su gökyüzünü yansıtır" },
      { lang: "Russian", text: "Тихая вода отражает небо" },
      { lang: "Ukrainian", text: "Тиха вода віддзеркалює небо" },
      { lang: "Greek", text: "Το ήρεμο νερό καθρεφτίζει τον ουρανό" },
      { lang: "Arabic", text: "الماء الساكن يعكس السماء" },
      { lang: "Persian", text: "آب آرام آسمان را بازتاب می‌دهد" },
      { lang: "Hindi", text: "शांत पानी आकाश को दर्शाता है" },
      { lang: "Bengali", text: "শান্ত জল আকাশকে প্রতিফলিত করে" },
      { lang: "Indonesian", text: "Air tenang memantulkan langit" },
      { lang: "Japanese", text: "静かな水は空を映す" },
      { lang: "Korean", text: "고요한 물은 하늘을 비춰" },
      { lang: "Chinese", text: "静水映照天空" },
    ]),
  },
  {
    id: "dreams",
    topic: "Dreams",
    english: "Every dream begins with courage",
    translations: Object.freeze([
      { lang: "English", text: "Every dream begins with courage" },
      { lang: "Spanish", text: "Todo sueño comienza con valor" },
      { lang: "French", text: "Chaque rêve commence par du courage" },
      { lang: "Italian", text: "Ogni sogno inizia con coraggio" },
      { lang: "Portuguese", text: "Todo sonho começa com coragem" },
      { lang: "German", text: "Jeder Traum beginnt mit Mut" },
      { lang: "Dutch", text: "Elke droom begint met moed" },
      { lang: "Polish", text: "Każdy sen zaczyna się od odwagi" },
      { lang: "Romanian", text: "Orice vis începe cu curaj" },
      { lang: "Swedish", text: "Varje dröm börjar med mod" },
      { lang: "Norwegian", text: "Hver drøm begynner med mot" },
      { lang: "Danish", text: "Enhver drøm begynder med mod" },
      { lang: "Finnish", text: "Jokainen unelma alkaa rohkeudesta" },
      { lang: "Turkish", text: "Her rüya cesaretle başlar" },
      { lang: "Russian", text: "Каждая мечта начинается со смелости" },
      { lang: "Ukrainian", text: "Кожна мрія починається зі сміливості" },
      { lang: "Greek", text: "Κάθε όνειρο αρχίζει με θάρρος" },
      { lang: "Arabic", text: "كل حلم يبدأ بالشجاعة" },
      { lang: "Persian", text: "هر رؤیایی با شجاعت آغاز می‌شود" },
      { lang: "Hindi", text: "हर सपना साहस से शुरू होता है" },
      { lang: "Bengali", text: "প্রতিটি স্বপ্ন সাহস দিয়ে শুরু হয়" },
      { lang: "Indonesian", text: "Setiap mimpi dimulai dengan keberanian" },
      { lang: "Japanese", text: "すべての夢は勇気から始まる" },
      { lang: "Korean", text: "모든 꿈은 용기에서 시작돼" },
      { lang: "Chinese", text: "每个梦想都始于勇气" },
    ]),
  },
  {
    id: "nature",
    topic: "Nature",
    english: "Where wildflowers bloom, peace stays",
    translations: Object.freeze([
      { lang: "English", text: "Where wildflowers bloom, peace stays" },
      { lang: "Spanish", text: "Donde crecen flores silvestres, queda la paz" },
      { lang: "French", text: "Là où fleurissent les fleurs sauvages, la paix demeure" },
      { lang: "Italian", text: "Dove sbocciano fiori selvatici, resta la pace" },
      { lang: "Portuguese", text: "Onde brotam flores silvestres, a paz fica" },
      { lang: "German", text: "Wo Wildblumen blühen, bleibt der Frieden" },
      { lang: "Dutch", text: "Waar wilde bloemen bloeien, blijft vrede" },
      { lang: "Polish", text: "Tam gdzie kwitną dzikie kwiaty, trwa pokój" },
      { lang: "Swedish", text: "Där vilda blommor växer stannar friden" },
      { lang: "Norwegian", text: "Der ville blomster blomstrer, blir freden" },
      { lang: "Danish", text: "Hvor vilde blomster blomstrer, bliver freden" },
      { lang: "Finnish", text: "Missä villikukat kukkivat, siellä rauha pysyy" },
      { lang: "Turkish", text: "Yabani çiçeklerin açtığı yerde huzur kalır" },
      { lang: "Russian", text: "Там, где цветут полевые цветы, живёт покой" },
      { lang: "Ukrainian", text: "Там, де цвітуть польові квіти, живе спокій" },
      { lang: "Greek", text: "Εκεί που ανθίζουν αγριολούλουδα μένει η γαλήνη" },
      { lang: "Arabic", text: "حيث تزهر الزهور البرية، يبقى السلام" },
      { lang: "Persian", text: "جایی که گل‌های وحشی می‌شکفند، آرامش می‌ماند" },
      { lang: "Hindi", text: "जहाँ जंगली फूल खिलते हैं, वहाँ शांति रहती है" },
      { lang: "Bengali", text: "যেখানে বুনো ফুল ফোটে, সেখানে শান্তি থাকে" },
      { lang: "Indonesian", text: "Di mana bunga liar mekar, damai tinggal" },
      { lang: "Japanese", text: "野の花が咲くところに安らぎがある" },
      { lang: "Korean", text: "들꽃이 피는 곳에 평화가 머물러" },
      { lang: "Chinese", text: "野花盛开之处，宁静长存" },
    ]),
  },
  {
    id: "time",
    topic: "Time",
    english: "Moments fade, yet memories glow",
    translations: Object.freeze([
      { lang: "English", text: "Moments fade, yet memories glow" },
      { lang: "Spanish", text: "Los momentos pasan, los recuerdos brillan" },
      { lang: "French", text: "Les instants passent, les souvenirs brillent" },
      { lang: "Italian", text: "Gli attimi svaniscono, i ricordi splendono" },
      { lang: "Portuguese", text: "Momentos passam, mas lembranças brilham" },
      { lang: "German", text: "Momente vergehen, Erinnerungen leuchten" },
      { lang: "Dutch", text: "Momenten vervagen, herinneringen stralen" },
      { lang: "Polish", text: "Chwile mijają, wspomnienia świecą" },
      { lang: "Swedish", text: "Stunder bleknar, men minnen lyser" },
      { lang: "Norwegian", text: "Øyeblikk blekner, men minner skinner" },
      { lang: "Danish", text: "Øjeblikke blegner, men minder lyser" },
      { lang: "Finnish", text: "Hetket hiipuvat, muistot loistavat" },
      { lang: "Turkish", text: "Anlar solar, anılar parlar" },
      { lang: "Russian", text: "Мгновения тают, но память сияет" },
      { lang: "Ukrainian", text: "Миті минають, та спогади сяють" },
      { lang: "Greek", text: "Οι στιγμές σβήνουν, οι μνήμες λάμπουν" },
      { lang: "Arabic", text: "تتلاشى اللحظات وتبقى الذكريات مضيئة" },
      { lang: "Persian", text: "لحظه‌ها می‌گذرند، اما خاطرات می‌درخشند" },
      { lang: "Hindi", text: "पल ढलते हैं, पर यादें चमकती हैं" },
      { lang: "Bengali", text: "মুহূর্ত মিলিয়ে যায়, তবু স্মৃতি উজ্জ্বল থাকে" },
      { lang: "Indonesian", text: "Saat memudar, kenangan tetap bersinar" },
      { lang: "Japanese", text: "瞬間は過ぎても記憶は輝く" },
      { lang: "Korean", text: "순간은 흐려져도 기억은 빛나" },
      { lang: "Chinese", text: "时光消散，记忆依然发光" },
    ]),
  },
  {
    id: "strength",
    topic: "Strength",
    english: "Quiet roots survive the storm",
    translations: Object.freeze([
      { lang: "English", text: "Quiet roots survive the storm" },
      { lang: "Spanish", text: "Las raíces quietas vencen la tormenta" },
      { lang: "French", text: "Les racines calmes survivent à la tempête" },
      { lang: "Italian", text: "Le radici calme resistono alla tempesta" },
      { lang: "Portuguese", text: "Raízes calmas resistem à tempestade" },
      { lang: "German", text: "Stille Wurzeln überstehen den Sturm" },
      { lang: "Dutch", text: "Stille wortels doorstaan de storm" },
      { lang: "Polish", text: "Ciche korzenie przetrwają burzę" },
      { lang: "Swedish", text: "Stilla rötter överlever stormen" },
      { lang: "Norwegian", text: "Stille røtter overlever stormen" },
      { lang: "Danish", text: "Stille rødder overlever stormen" },
      { lang: "Finnish", text: "Hiljaiset juuret kestävät myrskyn" },
      { lang: "Turkish", text: "Sessiz kökler fırtınaya dayanır" },
      { lang: "Russian", text: "Тихие корни переживают бурю" },
      { lang: "Ukrainian", text: "Тихі корені переживають бурю" },
      { lang: "Greek", text: "Οι ήρεμες ρίζες αντέχουν στην καταιγίδα" },
      { lang: "Arabic", text: "الجذور الهادئة تنجو من العاصفة" },
      { lang: "Persian", text: "ریشه‌های آرام از طوفان می‌گذرند" },
      { lang: "Hindi", text: "शांत जड़ें तूफ़ान में भी टिकी रहती हैं" },
      { lang: "Bengali", text: "শান্ত শিকড় ঝড়েও টিকে থাকে" },
      { lang: "Indonesian", text: "Akar tenang bertahan dalam badai" },
      { lang: "Japanese", text: "静かな根は嵐を耐え抜く" },
      { lang: "Korean", text: "고요한 뿌리는 폭풍을 견뎌내" },
      { lang: "Chinese", text: "沉静的根能经受风雨" },
    ]),
  },
  {
    id: "wonder",
    topic: "Wonder",
    english: "Silence speaks in golden echoes",
    translations: Object.freeze([
      { lang: "English", text: "Silence speaks in golden echoes" },
      { lang: "Spanish", text: "El silencio habla en ecos dorados" },
      { lang: "French", text: "Le silence parle en échos dorés" },
      { lang: "Italian", text: "Il silenzio parla con echi dorati" },
      { lang: "Portuguese", text: "O silêncio fala em ecos dourados" },
      { lang: "German", text: "Stille spricht in goldenem Echo" },
      { lang: "Dutch", text: "Stilte spreekt in gouden echo's" },
      { lang: "Polish", text: "Cisza mówi złotym echem" },
      { lang: "Swedish", text: "Tystnad talar i gyllene ekon" },
      { lang: "Norwegian", text: "Stillhet taler i gylne ekko" },
      { lang: "Danish", text: "Stilhed taler i gyldne ekkoer" },
      { lang: "Finnish", text: "Hiljaisuus puhuu kultaisina kaikuina" },
      { lang: "Turkish", text: "Sessizlik altın yankılarla konuşur" },
      { lang: "Russian", text: "Тишина говорит золотым эхом" },
      { lang: "Ukrainian", text: "Тиша говорить золотим відлунням" },
      { lang: "Greek", text: "Η σιωπή μιλά με χρυσή ηχώ" },
      { lang: "Arabic", text: "الصمت يتحدث بأصداء ذهبية" },
      { lang: "Persian", text: "سکوت با پژواک طلایی سخن می‌گوید" },
      { lang: "Hindi", text: "खामोशी सुनहरी गूँज में बोलती है" },
      { lang: "Bengali", text: "নীরবতা সোনালী প্রতিধ্বনিতে কথা বলে" },
      { lang: "Indonesian", text: "Hening berbicara dalam gema emas" },
      { lang: "Japanese", text: "静寂は金色の響きで語る" },
      { lang: "Korean", text: "침묵은 황금빛 메아리로 말해" },
      { lang: "Chinese", text: "寂静以金色回声低语" },
    ]),
  },
  {
    id: "kindness",
    topic: "Kindness",
    english: "Kind souls light every path",
    translations: Object.freeze([
      { lang: "English", text: "Kind souls light every path" },
      { lang: "Spanish", text: "Las almas nobles iluminan todo camino" },
      { lang: "French", text: "Les âmes douces éclairent chaque chemin" },
      { lang: "Italian", text: "Le anime gentili illuminano ogni via" },
      { lang: "Portuguese", text: "Almas gentis iluminam cada caminho" },
      { lang: "German", text: "Gütige Seelen erhellen jeden Weg" },
      { lang: "Dutch", text: "Zachte zielen verlichten elk pad" },
      { lang: "Polish", text: "Dobre dusze rozświetlają każdą drogę" },
      { lang: "Swedish", text: "Goda själar lyser upp varje väg" },
      { lang: "Norwegian", text: "Gode sjeler lyser opp hver vei" },
      { lang: "Danish", text: "Gode sjæle oplyser enhver vej" },
      { lang: "Finnish", text: "Lempeät sielut valaisevat jokaisen polun" },
      { lang: "Turkish", text: "İyi kalpler her yolu aydınlatır" },
      { lang: "Russian", text: "Добрые души освещают каждый путь" },
      { lang: "Ukrainian", text: "Добрі душі освітлюють кожен шлях" },
      { lang: "Greek", text: "Οι καλές ψυχές φωτίζουν κάθε δρόμο" },
      { lang: "Arabic", text: "الأرواح الطيبة تنير كل طريق" },
      { lang: "Persian", text: "روح‌های مهربان هر راهی را روشن می‌کنند" },
      { lang: "Hindi", text: "नेक दिल हर राह को रोशन करते हैं" },
      { lang: "Bengali", text: "দয়ালু মন প্রতিটি পথ আলোকিত করে" },
      { lang: "Indonesian", text: "Jiwa yang baik menerangi setiap jalan" },
      { lang: "Japanese", text: "優しい魂はすべての道を照らす" },
      { lang: "Korean", text: "따뜻한 마음은 모든 길을 밝혀" },
      { lang: "Chinese", text: "善良的灵魂照亮每一条路" },
    ]),
  },
]);

// 10 strictly grammatical topic stanza banks (5 x 5 x 5 = 125 each -> 1,250 unique combinations).
// Deterministic generation yields 1,000+ crisp poetic lines including "I love you" & all 60 translations!
const TOPIC_BANKS = Object.freeze([
  {
    topic: "Love",
    subjects: ["Your smile", "Your voice", "Your laughter", "Holding your hand", "The thought of you"],
    verbs: [
      "turns quiet nights into",
      "wraps my restless heart in",
      "fills an ordinary room with",
      "softens every heavy hour into",
      "leads every heartbeat toward",
    ],
    endings: [
      "amber light that never fades",
      "a calm my soul already knows",
      "warmth worth keeping forever",
      "poetry no ink could finish",
      "the sweetest kind of home",
    ],
  },
  {
    topic: "Hope",
    subjects: ["Every sunrise", "A patient heart", "Even a faint spark", "Quiet belief", "Tomorrow's promise"],
    verbs: [
      "lifts heavy shadows toward",
      "opens unseen doors into",
      "guides weary footsteps toward",
      "turns long winters into",
      "whispers gently of",
    ],
    endings: [
      "brighter mornings waiting ahead",
      "golden light beyond the fog",
      "a sky cleared after rain",
      "new beginnings softly blooming",
      "grace stronger than the dark",
    ],
  },
  {
    topic: "Night Sky",
    subjects: ["The silver moon", "Every distant star", "Midnight silence", "Velvet darkness", "A lone constellation"],
    verbs: [
      "writes secret hymns across",
      "scatters quiet embers over",
      "watches softly over",
      "paints silver ripples across",
      "keeps gentle company with",
    ],
    endings: [
      "the sleeping edge of earth",
      "every window still lit warm",
      "dreams drifting past the clouds",
      "the calm horizon below",
      "hearts awake and wondering",
    ],
  },
  {
    topic: "Peace",
    subjects: ["Still water", "Morning stillness", "A gentle breath", "Soft twilight", "An unhurried pause"],
    verbs: [
      "settles every storm into",
      "mirrors the quiet grace of",
      "folds noisy worries into",
      "restores tired minds to",
      "carries the quiet spirit toward",
    ],
    endings: [
      "a meadow free of hurry",
      "warm stillness deep within",
      "the hush before first light",
      "clarity clear as glass",
      "a calm no rush can break",
    ],
  },
  {
    topic: "Dreams",
    subjects: ["Every bold wish", "A waking dream", "Quiet imagination", "Hope left unspoken", "Daring wonder"],
    verbs: [
      "builds golden bridges toward",
      "traces quiet maps across",
      "plants fearless seeds inside",
      "awakens sleeping wings for",
      "keeps stretching higher toward",
    ],
    endings: [
      "horizons no map has drawn",
      "the life waiting past fear",
      "skies brighter than memory",
      "constellations yet unnamed",
      "a future shaped by courage",
    ],
  },
  {
    topic: "Nature",
    subjects: ["Warm autumn rain", "A wildflower meadow", "Ancient pine wind", "Golden pollen light", "Gentle ocean tide"],
    verbs: [
      "sings ancient lullabies through",
      "scatters quiet blessings over",
      "reminds hurried souls of",
      "stitches emerald wonder across",
      "breathes soft renewal into",
    ],
    endings: [
      "the quiet pulse of earth",
      "sunlit leaves after dusk",
      "mossy paths forgotten long",
      "seasons turning without haste",
      "beauty asking nothing back",
    ],
  },
  {
    topic: "Time",
    subjects: ["A passing second", "Fading photographs", "Golden afternoon light", "Every autumn leaf", "Quiet memory"],
    verbs: [
      "folds fleeting beauty into",
      "teaches grateful hearts to hold",
      "keeps gentle echoes of",
      "carves luminous stories across",
      "turns ordinary years into",
    ],
    endings: [
      "moments shining past their hour",
      "keepsakes safe inside the chest",
      "warmth untouched by distance",
      "chapters written softly true",
      "amber glow that stays alive",
    ],
  },
  {
    topic: "Strength",
    subjects: ["Quiet resilience", "A steady spirit", "Deep-rooted grace", "Courage born softly", "Patience under rain"],
    verbs: [
      "holds unbroken poise inside",
      "turns fierce winds into",
      "carries quiet dignity through",
      "forges steady peace beyond",
      "keeps standing tall against",
    ],
    endings: [
      "the loudest winter storm",
      "nights that tested every seam",
      "valleys steep with shadow",
      "waves that rise and fall",
      "every doubt along the road",
    ],
  },
  {
    topic: "Wonder",
    subjects: ["Golden silence", "A sudden spark", "Music in the distance", "Light through stained glass", "Quiet awe"],
    verbs: [
      "opens hidden magic inside",
      "fills ordinary air with",
      "awakens gentle reverence for",
      "spills soft luminescence over",
      "draws curious eyes toward",
    ],
    endings: [
      "tiny miracles unseen before",
      "echoes ringing warm and clear",
      "the beauty hiding right here",
      "stories waiting in the hush",
      "sparkling dust of dusk",
    ],
  },
  {
    topic: "Kindness",
    subjects: ["A gentle word", "Unseen generosity", "Warm compassion", "A listening heart", "Quiet mercy"],
    verbs: [
      "mends fragile corners with",
      "lights lonely lanterns along",
      "turns cold strangers into",
      "leaves soft footprints across",
      "answers quiet sorrow with",
    ],
    endings: [
      "the warmth of being known",
      "paths softened for another",
      "grace that echoes twice as far",
      "shelter from the passing chill",
      "light remembered long after",
    ],
  },
]);

const HANDCRAFTED_EXTRAS = Object.freeze([
  { lang: "Love", text: "I love you" },
  { lang: "Love", text: "Forever yours, always" },
  { lang: "Love", text: "You are my quiet home" },
  { lang: "Love", text: "Every silence feels gentler with you" },
  { lang: "Love", text: "Between two heartbeats, I choose you" },
  { lang: "Hope", text: "Tomorrow holds new light" },
  { lang: "Night Sky", text: "Even in darkness, stars shine" },
  { lang: "Peace", text: "Still water mirrors the sky" },
  { lang: "Dreams", text: "Every dream begins with courage" },
  { lang: "Nature", text: "Where wildflowers bloom, peace stays" },
  { lang: "Time", text: "Moments fade, yet memories glow" },
  { lang: "Strength", text: "Quiet roots survive the storm" },
  { lang: "Wonder", text: "Silence speaks in golden echoes" },
  { lang: "Kindness", text: "Kind souls light every path" },
]);

function buildThousandLines() {
  const seen = new Set();
  const lines = [];

  const pushUnique = (lang, text) => {
    const key = text.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    lines.push({ lang, text });
  };

  for (const item of HANDCRAFTED_EXTRAS) {
    pushUnique(item.lang, item.text);
  }

  // Generate balanced round-robin lines across all 10 topics until reaching exactly 1,000 unique English poetic lines!
  const targetCount = 1000;
  let round = 0;
  while (lines.length < targetCount && round < 125) {
    const sIdx = round % 5;
    const vIdx = Math.floor(round / 5) % 5;
    const eIdx = Math.floor(round / 25) % 5;
    for (const bank of TOPIC_BANKS) {
      if (lines.length >= targetCount) break;
      const line = `${bank.subjects[sIdx]} ${bank.verbs[vIdx]} ${bank.endings[eIdx]}`;
      pushUnique(bank.topic, line);
    }
    round++;
  }
  return Object.freeze(lines);
}

/**
 * Exactly 1,000 unique poetic lines across 10 topics—guaranteed to include "I love you".
 */
export const THOUSAND_POETIC_LINES = buildThousandLines();

/**
 * Flagship combined pool: all 1,000 unique poetic lines + "I love you" in all 60 languages!
 * Hovering an English line shows its poetry topic; hovering a translation shows its language.
 */
export const THOUSAND_PLUS_LOVE_SET = Object.freeze({
  id: "thousand-lines",
  topic: "1,000 Lines + Love",
  english: "I love you",
  isLibrary: true,
  translations: Object.freeze([
    ...LANGUAGES, // Ensures "I love you" appears in all 60 languages (English + 59 others)
    ...THOUSAND_POETIC_LINES.filter((x) => x.text.toLowerCase() !== "i love you"),
  ]),
});

/**
 * Deterministic seeded PRNG for reproducible layout per seed.
 */
export function createSeededRng(seed = Date.now()) {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/**
 * Randomly picks diverse single-line multilingual poetry topics without repeating back-to-back.
 */
export function createTopicPicker(rngFn = Math.random) {
  let currentIdx = Math.floor(rngFn() * POETIC_LINE_SETS.length) % POETIC_LINE_SETS.length;
  return {
    current() {
      return POETIC_LINE_SETS[currentIdx];
    },
    pickRandom() {
      if (POETIC_LINE_SETS.length <= 1) return POETIC_LINE_SETS[0];
      let nextIdx = currentIdx;
      for (let attempt = 0; attempt < 8 && nextIdx === currentIdx; attempt++) {
        nextIdx = Math.floor(rngFn() * POETIC_LINE_SETS.length) % POETIC_LINE_SETS.length;
      }
      if (nextIdx === currentIdx) {
        nextIdx = (currentIdx + 1) % POETIC_LINE_SETS.length;
      }
      currentIdx = nextIdx;
      return POETIC_LINE_SETS[currentIdx];
    },
  };
}

/**
 * Randomly picks ONE quote from the hidden backend pool without repeating back-to-back.
 * Automatically upgrades any quote matching a curated multilingual set (e.g. "I love you")
 * to its full verified multi-language translations!
 */
export function createRandomQuotePicker(rngFn = Math.random) {
  let currentIdx = Math.floor(rngFn() * THOUSAND_POETIC_LINES.length) % THOUSAND_POETIC_LINES.length;

  const toLineSet = (idx) => {
    const entry = THOUSAND_POETIC_LINES[idx];
    const lower = entry.text.toLowerCase();
    const matched = POETIC_LINE_SETS.find((s) => s.english.toLowerCase() === lower);
    if (matched) return matched;
    return {
      id: "quote",
      topic: entry.lang,
      english: entry.text,
      isSingleQuote: true,
      translations: Object.freeze([{ lang: entry.lang, text: entry.text }]),
    };
  };

  return {
    current() {
      return toLineSet(currentIdx);
    },
    pickRandom() {
      if (THOUSAND_POETIC_LINES.length <= 1) return toLineSet(0);
      let nextIdx = currentIdx;
      for (let attempt = 0; attempt < 8 && nextIdx === currentIdx; attempt++) {
        nextIdx = Math.floor(rngFn() * THOUSAND_POETIC_LINES.length) % THOUSAND_POETIC_LINES.length;
      }
      if (nextIdx === currentIdx) {
        nextIdx = (currentIdx + 1) % THOUSAND_POETIC_LINES.length;
      }
      currentIdx = nextIdx;
      return toLineSet(currentIdx);
    },
  };
}

/**
 * Build a line set from a user-entered custom quote.
 * If it matches one of the curated multilingual lines (case-insensitive), automatically
 * upgrades to all verified translations; otherwise repeats the user's exact quote.
 */
export function buildCustomLineSet(rawText) {
  const cleaned = String(rawText ?? "").replace(/\s+/g, " ").trim().slice(0, 120);
  if (!cleaned) return null;

  const lower = cleaned.toLowerCase();
  const matched = POETIC_LINE_SETS.find((s) => s.english.toLowerCase() === lower);
  if (matched) return matched;

  return {
    id: "custom",
    topic: "Custom Quote",
    english: cleaned,
    isCustom: true,
    translations: Object.freeze([{ lang: "Custom Quote", text: cleaned }]),
  };
}
