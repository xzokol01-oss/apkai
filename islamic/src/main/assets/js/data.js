// Static reference data: cities, reciters, translation/tafsir editions, daily verse references.
(function (root) {
  'use strict';
  // [arabic, english, lat, lng, IANA time zone, suggested method]
  // All 61 wilayat of the Sultanate of Oman by governorate (approximate centre of each wilayat seat).
  const OMAN = [
    ['محافظة مسقط', [['مسقط', 'Muscat', 23.588, 58.383], ['مطرح', 'Muttrah', 23.617, 58.567], ['بوشر', 'Bawshar', 23.577, 58.399], ['السيب', 'Seeb', 23.670, 58.189], ['العامرات', 'Al Amerat', 23.519, 58.498], ['قريات', 'Quriyat', 23.264, 58.919]]],
    ['محافظة جنوب الباطنة', [['الرستاق', 'Rustaq', 23.390, 57.424], ['العوابي', 'Al Awabi', 23.310, 57.533], ['نخل', 'Nakhal', 23.395, 57.829], ['وادي المعاول', 'Wadi Al Maawil', 23.470, 57.660], ['بركاء', 'Barka', 23.679, 57.881], ['المصنعة', 'Al Musanaah', 23.749, 57.632]]],
    ['محافظة شمال الباطنة', [['صحار', 'Sohar', 24.364, 56.747], ['شناص', 'Shinas', 24.743, 56.465], ['لوى', 'Liwa', 24.530, 56.565], ['صحم', 'Saham', 24.172, 56.889], ['الخابورة', 'Al Khaburah', 23.972, 57.094], ['السويق', 'As Suwaiq', 23.849, 57.439]]],
    ['محافظة الداخلية', [['نزوى', 'Nizwa', 22.933, 57.533], ['بهلاء', 'Bahla', 22.965, 57.300], ['منح', 'Manah', 22.800, 57.600], ['الحمراء', 'Al Hamra', 23.122, 57.282], ['أدم', 'Adam', 22.381, 57.524], ['إزكي', 'Izki', 22.933, 57.767], ['سمائل', 'Samail', 23.304, 57.978], ['بدبد', 'Bidbid', 23.408, 58.127]]],
    ['محافظة الظاهرة', [['عبري', 'Ibri', 23.226, 56.516], ['ينقل', 'Yanqul', 23.586, 56.540], ['ضنك', 'Dhank', 23.553, 56.259]]],
    ['محافظة البريمي', [['البريمي', 'Al Buraimi', 24.251, 55.793], ['محضة', 'Mahdah', 24.395, 55.966], ['السنينة', 'As Sunainah', 23.630, 55.920]]],
    ['محافظة شمال الشرقية', [['إبراء', 'Ibra', 22.690, 58.533], ['المضيبي', 'Al Mudhaibi', 22.570, 58.120], ['بدية', 'Bidiyah', 22.450, 58.800], ['القابل', 'Al Qabil', 22.570, 58.690], ['وادي بني خالد', 'Wadi Bani Khalid', 22.620, 59.080], ['دماء والطائيين', 'Dima Wa Al Taiyyin', 22.980, 58.620]]],
    ['محافظة جنوب الشرقية', [['صور', 'Sur', 22.567, 59.529], ['الكامل والوافي', 'Al Kamil Wal Wafi', 22.218, 59.204], ['جعلان بني بو حسن', 'Jalan Bani Bu Hassan', 22.100, 59.270], ['جعلان بني بو علي', 'Jalan Bani Bu Ali', 22.020, 59.320], ['مصيرة', 'Masirah', 20.680, 58.870]]],
    ['محافظة الوسطى', [['هيماء', 'Haima', 19.958, 56.276], ['الدقم', 'Duqm', 19.667, 57.705], ['محوت', 'Mahout', 20.540, 58.170], ['الجازر', 'Al Jazir', 18.950, 57.350]]],
    ['محافظة ظفار', [['صلالة', 'Salalah', 17.015, 54.092], ['طاقة', 'Taqah', 17.038, 54.400], ['مرباط', 'Mirbat', 16.992, 54.692], ['رخيوت', 'Rakhyut', 16.742, 53.418], ['ثمريت', 'Thumrait', 17.666, 54.024], ['ضلكوت', 'Dhalkut', 16.705, 53.249], ['المزيونة', 'Al Mazyunah', 17.846, 52.663], ['مقشن', 'Muqshin', 19.548, 54.913], ['شليم وجزر الحلانيات', 'Shalim & Hallaniyat Islands', 18.070, 55.600], ['سدح', 'Sadah', 17.054, 55.073]]],
    ['محافظة مسندم', [['خصب', 'Khasab', 26.180, 56.248], ['بخا', 'Bukha', 26.143, 56.149], ['دبا', 'Dibba', 25.638, 56.262], ['مدحاء', 'Madha', 25.284, 56.333]]]
  ];
  const CITIES = OMAN.flatMap(([gov, list]) => list.map(([ar, en, lat, lng]) => ({ ar, en, lat, lng, tz: 'Asia/Muscat', method: 'Oman', region: gov })))
    .concat([
    ['مكة المكرمة', 'Makkah', 21.4225, 39.8262, 'Asia/Riyadh', 'UmmAlQura'], ['المدينة المنورة', 'Madinah', 24.4672, 39.6111, 'Asia/Riyadh', 'UmmAlQura'], ['الرياض', 'Riyadh', 24.7136, 46.6753, 'Asia/Riyadh', 'UmmAlQura'], ['جدة', 'Jeddah', 21.4858, 39.1925, 'Asia/Riyadh', 'UmmAlQura'], ['الدمام', 'Dammam', 26.4207, 50.0888, 'Asia/Riyadh', 'UmmAlQura'], ['دبي', 'Dubai', 25.2048, 55.2708, 'Asia/Dubai', 'Dubai'], ['أبوظبي', 'Abu Dhabi', 24.4539, 54.3773, 'Asia/Dubai', 'Dubai'], ['الشارقة', 'Sharjah', 25.3463, 55.4209, 'Asia/Dubai', 'Dubai'], ['الدوحة', 'Doha', 25.2854, 51.531, 'Asia/Qatar', 'Qatar'], ['الكويت', 'Kuwait City', 29.3759, 47.9774, 'Asia/Kuwait', 'Kuwait'], ['المنامة', 'Manama', 26.2285, 50.586, 'Asia/Bahrain', 'Gulf'], ['صنعاء', "Sana'a", 15.3694, 44.191, 'Asia/Aden', 'MWL'], ['عدن', 'Aden', 12.7855, 45.0187, 'Asia/Aden', 'MWL'], ['بغداد', 'Baghdad', 33.3152, 44.3661, 'Asia/Baghdad', 'MWL'], ['عمّان', 'Amman', 31.9454, 35.9284, 'Asia/Amman', 'MWL'], ['القدس', 'Jerusalem', 31.7683, 35.2137, 'Asia/Jerusalem', 'MWL'], ['دمشق', 'Damascus', 33.5138, 36.2765, 'Asia/Damascus', 'MWL'], ['بيروت', 'Beirut', 33.8938, 35.5018, 'Asia/Beirut', 'MWL'], ['القاهرة', 'Cairo', 30.0444, 31.2357, 'Africa/Cairo', 'Egypt'], ['الإسكندرية', 'Alexandria', 31.2001, 29.9187, 'Africa/Cairo', 'Egypt'], ['الخرطوم', 'Khartoum', 15.5007, 32.5599, 'Africa/Khartoum', 'Egypt'], ['طرابلس', 'Tripoli', 32.8872, 13.1913, 'Africa/Tripoli', 'Egypt'], ['تونس', 'Tunis', 36.8065, 10.1815, 'Africa/Tunis', 'MWL'], ['الجزائر', 'Algiers', 36.7538, 3.0588, 'Africa/Algiers', 'MWL'], ['الرباط', 'Rabat', 34.0209, -6.8416, 'Africa/Casablanca', 'MWL'], ['الدار البيضاء', 'Casablanca', 33.5731, -7.5898, 'Africa/Casablanca', 'MWL'], ['نواكشوط', 'Nouakchott', 18.0735, -15.9582, 'Africa/Nouakchott', 'MWL'], ['مقديشو', 'Mogadishu', 2.0469, 45.3182, 'Africa/Mogadishu', 'MWL'], ['إسطنبول', 'Istanbul', 41.0082, 28.9784, 'Europe/Istanbul', 'Turkey'], ['أنقرة', 'Ankara', 39.9334, 32.8597, 'Europe/Istanbul', 'Turkey'], ['طهران', 'Tehran', 35.6892, 51.389, 'Asia/Tehran', 'Tehran'], ['كراتشي', 'Karachi', 24.8607, 67.0011, 'Asia/Karachi', 'Karachi'], ['لاهور', 'Lahore', 31.5204, 74.3587, 'Asia/Karachi', 'Karachi'], ['دكا', 'Dhaka', 23.8103, 90.4125, 'Asia/Dhaka', 'Karachi'], ['دلهي', 'Delhi', 28.6139, 77.209, 'Asia/Kolkata', 'Karachi'], ['جاكرتا', 'Jakarta', -6.2088, 106.8456, 'Asia/Jakarta', 'Singapore'], ['كوالالمبور', 'Kuala Lumpur', 3.139, 101.6869, 'Asia/Kuala_Lumpur', 'Singapore'], ['سنغافورة', 'Singapore', 1.3521, 103.8198, 'Asia/Singapore', 'Singapore'], ['لندن', 'London', 51.5074, -0.1278, 'Europe/London', 'MWL'], ['باريس', 'Paris', 48.8566, 2.3522, 'Europe/Paris', 'MWL'], ['برلين', 'Berlin', 52.52, 13.405, 'Europe/Berlin', 'MWL'], ['نيويورك', 'New York', 40.7128, -74.006, 'America/New_York', 'ISNA'], ['تورونتو', 'Toronto', 43.6532, -79.3832, 'America/Toronto', 'ISNA'], ['سيدني', 'Sydney', -33.8688, 151.2093, 'Australia/Sydney', 'MWL']
  ].map(([ar, en, lat, lng, tz, method]) => ({ ar, en, lat, lng, tz, method, region: 'مدن أخرى' })));

  // Audio from the Islamic Network CDN (alquran.cloud), one file per ayah.
  const RECITERS = [
    { id: 'ar.alafasy', ar: 'مشاري راشد العفاسي', en: 'Mishary Alafasy', br: [128, 64] },
    { id: 'ar.husary', ar: 'محمود خليل الحصري', en: 'Mahmoud Khalil Al-Husary', br: [128, 64] },
    { id: 'ar.minshawi', ar: 'محمد صديق المنشاوي', en: 'Mohamed Siddiq Al-Minshawi', br: [128, 64] },
    { id: 'ar.abdulbasitmurattal', ar: 'عبد الباسط عبد الصمد (مرتل)', en: 'Abdul Basit (Murattal)', br: [192, 64] },
    { id: 'ar.mahermuaiqly', ar: 'ماهر المعيقلي', en: 'Maher Al-Muaiqly', br: [128, 64] },
    { id: 'ar.abdurrahmaansudais', ar: 'عبد الرحمن السديس', en: 'Abdurrahman As-Sudais', br: [192, 64] },
    { id: 'ar.saoodshuraym', ar: 'سعود الشريم', en: 'Saood Ash-Shuraym', br: [64] },
    { id: 'ar.shaatree', ar: 'أبو بكر الشاطري', en: 'Abu Bakr Ash-Shaatree', br: [128, 64] },
    { id: 'ar.hudhaify', ar: 'علي الحذيفي', en: 'Ali Al-Hudhaify', br: [128, 64] },
    { id: 'ar.ahmedajamy', ar: 'أحمد بن علي العجمي', en: 'Ahmed ibn Ali al-Ajamy', br: [128, 64] },
    { id: 'ar.muhammadayyoub', ar: 'محمد أيوب', en: 'Muhammad Ayyoub', br: [128, 64] },
    { id: 'ar.abdullahbasfar', ar: 'عبد الله بصفر', en: 'Abdullah Basfar', br: [192, 64] }
  ];
  const audioUrl = (reciter, global, br) => `https://cdn.islamic.network/quran/audio/${br}/${reciter}/${global}.mp3`;

  // Editions served by api.alquran.cloud
  const TAFSIR = [
    { id: 'ar.muyassar', ar: 'التفسير الميسر', en: 'Al-Muyassar (Arabic)' },
    { id: 'ar.jalalayn', ar: 'تفسير الجلالين', en: 'Al-Jalalayn (Arabic)' }
  ];
  const TRANSLATIONS = [
    { id: 'en.sahih', ar: 'الإنجليزية — صحيح إنترناشونال', en: 'English — Saheeh International' },
    { id: 'fr.hamidullah', ar: 'الفرنسية — حميد الله', en: 'French — Hamidullah' },
    { id: 'ur.jalandhry', ar: 'الأردية — جالندهري', en: 'Urdu — Jalandhry' },
    { id: 'id.indonesian', ar: 'الإندونيسية — وزارة الشؤون الدينية', en: 'Indonesian — Ministry of Religious Affairs' },
    { id: 'tr.diyanet', ar: 'التركية — ديانت', en: 'Turkish — Diyanet' },
    { id: 'bn.bengali', ar: 'البنغالية — محيي الدين خان', en: 'Bengali — Muhiuddin Khan' },
    { id: 'es.cortes', ar: 'الإسبانية — كورتيس', en: 'Spanish — Cortes' }
  ];

  // Verses of the day: references only, text comes from the bundled Tanzil copy.
  const DAILY_AYAT = [[2, 152], [2, 186], [2, 286], [3, 139], [3, 173], [8, 46], [9, 51], [11, 88], [12, 87], [13, 28], [14, 7],
    [16, 97], [16, 128], [17, 82], [18, 46], [20, 25], [20, 114], [21, 87], [24, 35], [29, 69], [33, 41], [39, 53], [40, 60],
    [42, 30], [47, 7], [49, 13], [50, 16], [51, 56], [55, 13], [57, 4], [59, 18], [65, 2], [65, 3], [93, 5], [94, 5], [94, 6], [103, 1]];

  const JUZ_START = [[1,1],[2,142],[2,253],[3,93],[4,24],[4,148],[5,82],[6,111],[7,88],[8,41],[9,93],[11,6],[12,53],[15,1],[17,1],[18,75],[21,1],[23,1],[25,21],[27,56],[29,46],[33,31],[36,28],[39,32],[41,47],[46,1],[51,31],[58,1],[67,1],[78,1]];

  root.Data = { CITIES, RECITERS, audioUrl, TAFSIR, TRANSLATIONS, DAILY_AYAT, JUZ_START };
})(this);
