export interface GamePromptItem {
  id: string;
  title: string;
  content: string;
  district: string;
  category: "map" | "lighting" | "gameplay" | "luau" | "ui" | "optimization" | "idea";
  priority: "normal" | "high" | "urgent";
  status: "todo" | "done";
  relatedImage?: string;
  createdAt: string;
  updatedAt: string;
}

export interface GalleryImageItem {
  id: string;
  src: string;
  title: string;
  caption: string;
  district: string;
  category: "north" | "coast" | "downtown" | "fixes" | "studio" | "custom";
  tag: string;
  isCustom?: boolean;
  createdAt?: string;
}

export interface DistrictSpec {
  id: string;
  name: string;
  nameFa: string;
  subtitle: string;
  spawn: string;
  bounds: string;
  highlights: string;
  accent: string;
}

export interface ProjectFileSpec {
  path: string;
  lines: string;
  size: string;
  role: string;
  group: "compiler" | "core" | "builders" | "luau";
}

export const SOL_SANTOS_OVERVIEW = {
  projectName: "Sol Santos",
  chatTag: "پروژه چت 01-",
  engine: "Roblox Studio (.rbxlx + Luau + Node.js Builder)",
  style: "نقشه جهان‌باز سه‌بعدی با الهام از GTA V (کالیفرنیا) — ایمن از نظر کپی‌رایت",
  status: "نسخه استودیویی (فاز ۶ تکمیل‌شده — 100% Audit Passed)",
  localFolder: "C:\\Users\\0731g\\.gemini\\antigravity\\scratch\\sol-santos-map",
  outputFile: "build/SolSantos_Map.rbxlx",
  lastUpdated: "2026-12-26",
  metrics: [
    { label: "تعداد کل پارت‌ها", value: "29,217", sub: "پارت معماری و محیطی" },
    { label: "حجم فایل خروجی", value: "18.53 MB", sub: "SolSantos_Map.rbxlx" },
    { label: "تعداد مناطق شهر", value: "12 منطقه", sub: "با تلپورت و دوربین سینمایی" },
    { label: "منابع نور و تابلو", value: "135 / 624", sub: "نور پویا / تابلو و SurfaceGui" },
    { label: "متریال و بهینه‌سازی", value: "6 / 13,806", sub: "MaterialVariant / CastShadow=false" },
    { label: "حجم کد پروژه", value: "~15,400 خط", sub: "Node.js + Luau ماژولار" },
  ],
  recentFixes: [
    "قفل شدن ۶ لندمارک اصلی (SUNWOOD، رصدخانه Solileo، برج Crown، چرخ‌وفلک، قله و دکل Mount Soliad) روی Persistent Streaming تا از کل شهر دیده شوند.",
    "کالیبراسیون طبیعی آفتاب کالیفرنیا (SunAngularSize=5.5، AtmoGlare=0.05، Bloom مهارشده) و خوانا شدن آسفالت خیابان‌ها در سایه.",
    "حذف کامل رمپ سفید قطری و مکعب‌های سنگی معلق در دامنه کوه و تولید Smooth Voxel Terrain با دقت ۴ استود (WriteVoxels).",
    "پاس شدن ۱۰۰٪ تست audit.js با صفر خطا (oversized=0، badPos=0، badDet=0، dupRefs=0، rampCollisions=[]).",
  ],
};

export const SOL_SANTOS_DISTRICTS: DistrictSpec[] = [
  {
    id: "downtown",
    name: "DOWNTOWN SOL SANTOS",
    nameFa: "داون‌تاون و مرکز مالی",
    subtitle: "Financial Core & Crown Tower Plaza",
    spawn: "0, 6, 52",
    bounds: "X: -220..410 | Z: -260..260",
    highlights: "۲۳ آسمان‌خراش سه‌لایه، برج دایره‌ای Crown، برج‌های دوقلو با پل شیشه‌ای، پارک Legion Square و مقر پلیس ۴طرفه SSPD.",
    accent: "#FFC441",
  },
  {
    id: "sunwood_hills",
    name: "SUNWOOD HILLS",
    nameFa: "تپه‌های سان‌وود و تابلو",
    subtitle: "Luxury Hillside Villas & Iconic Sign",
    spawn: "200, 114, -785",
    bounds: "X: -480..480 | Z: -1020..-440",
    highlights: "تابلوی سه‌بعدی SUNWOOD با قاب فولادی و خط دید باز، ۱۴ ویلای لوکس استخردار با فونداسیون سنگی و جاده Mulholland.",
    accent: "#FF8255",
  },
  {
    id: "observatory",
    name: "SOLILEO OBSERVATORY",
    nameFa: "رصدخانه سولیلو",
    subtitle: "Panoramic Overlook Above Sol Santos",
    spawn: "-120, 140, -780",
    bounds: "X: -280..40 | Z: -980..-740",
    highlights: "رصدخانه با گنبدها و سکوی دید پانوراما مشرف به کل شهر، جاده کوهستانی با دیوار حائل و گاردریل فلزی.",
    accent: "#D2E6FF",
  },
  {
    id: "del_sol_pier",
    name: "DEL SOL BEACH & PIER",
    nameFa: "ساحل و اسکله دل سول",
    subtitle: "Pacific Boardwalk, Ferris Wheel & Canals",
    spawn: "-1030, 15, -40",
    bounds: "X: -1460..-860 | Z: -440..460",
    highlights: "چرخ‌وفلک متحرک با ۱۲ کابین قابل سوار شدن و موج LED، ترن هوایی، غرفه‌های کارناوال، موج‌شکن سنگی و کانال‌های ونیز.",
    accent: "#46D7FF",
  },
  {
    id: "rockford",
    name: "ROCKFORD HILLS & GOLF CLUB",
    nameFa: "راکفورد هیلز و باشگاه گلف",
    subtitle: "Designer Boutiques, Estates & Fairways",
    spawn: "-540, 6, -300",
    bounds: "X: -860..-220 | Z: -780..-100",
    highlights: "مسیرهای گلف با پرچم و تی‌باکس، برکه با پل چوبی قوسی، کلاب‌هاوس با برج ناقوس، حصار فرفورژه و بوتیک‌های لوکس.",
    accent: "#78EB82",
  },
  {
    id: "little_seoul",
    name: "LITTLE SEOUL & MIDTOWN",
    nameFa: "لیتل سئول و میدتَون",
    subtitle: "Neon Commercial Plazas & Condos",
    spawn: "-530, 6, 80",
    bounds: "X: -860..-220 | Z: -100..260",
    highlights: "طاق ورودی فرهنگی با ستون‌های دوبل و نقش‌های Dancheong، فانوس‌های ابریشمی سرخ/طلایی و تابلوهای پرچمی نئون در شب.",
    accent: "#FF5FB4",
  },
  {
    id: "palm_grove",
    name: "SOUTH SOL SANTOS — PALM GROVE",
    nameFa: "جنوب شهر و پالم گروو",
    subtitle: "Iconic Cul-de-Sac & Classic Bungalows",
    spawn: "-110, 6, 520",
    bounds: "X: -420..410 | Z: 260..680",
    highlights: "میدان بن‌بست نمادین، خانه‌های ویلایی متنوع با کرکره و حصار، تیربرق‌های چوبی با سیم‌های هوایی و زمین بسکتبال محله.",
    accent: "#50E16E",
  },
  {
    id: "la_puerta",
    name: "LA PUERTA & SOL ARENA",
    nameFa: "لا پوئرتا، استادیوم و مارینا",
    subtitle: "Marina Bay & Grand Domed Stadium",
    spawn: "-665, 6, 492",
    bounds: "X: -1320..-420 | Z: 260..680",
    highlights: "استادیوم گنبدی Sol Santos Arena با رینگ‌های نورانی و پارکینگ، و اسکله Marina Bay با ۵ یات لوکس بدون هم‌پوشانی.",
    accent: "#B96EFF",
  },
  {
    id: "mirror_park",
    name: "MIRROR PARK & EAST SOL SANTOS",
    nameFa: "میرور پارک و شرق شهر",
    subtitle: "Lakeside Suburbs & Sol Santos Canal",
    spawn: "820, 6, -180",
    bounds: "X: 410..1030 | Z: -440..260",
    highlights: "دریاچه فیروزه‌ای با نیلوفرهای آبی و جاکارانداهای بنفش، ۶ پل قوسی کانال رودخانه، لافت‌های آجری و تعمیرگاه APEX CUSTOMS.",
    accent: "#69E1C8",
  },
  {
    id: "ssia_airport",
    name: "SOL SANTOS INTL AIRPORT (SSIA)",
    nameFa: "فرودگاه بین‌المللی SSIA",
    subtitle: "Runways, Arched Terminal & Control Tower",
    spawn: "-540, 8, 860",
    bounds: "X: -1240..-180 | Z: 680..1320",
    highlights: "دو باند خط‌کشی‌شده با چراغ PAPI، ترمینال قوسی با ۸ پایلون نئون، ۳ آشیانه، ۳ هواپیما و برج مراقبت با رادار چرخان.",
    accent: "#6EBEFF",
  },
  {
    id: "terminal_port",
    name: "TERMINAL PORT & HARBOR BRIDGE",
    nameFa: "بندر کانتینری و پل معلق",
    subtitle: "Shipping Cranes, Freighters & Docks",
    spawn: "460, 8, 920",
    bounds: "X: 120..1040 | Z: 680..1340",
    highlights: "۴ جرثقیل کانتینربر با کانتینر در هوا، کشتی باری SOL PACIFIC، ۶۶ کانتینر، سیلوی سوخت و پل معلق ۴۸‌قطعه صاف بندر.",
    accent: "#FF9B41",
  },
  {
    id: "mount_soliad",
    name: "MOUNT SOLIAD SUMMIT",
    nameFa: "قله کوه مانت سولیاد",
    subtitle: "Northern Peak & California Horizon",
    spawn: "-180, 373, -1420",
    bounds: "X: -720..420 | Z: -1680..-1020",
    highlights: "بلندترین قله شمالی نقشه (ارتفاع ۳۶۰ استود) با سکوی دیدبانی، دکل مخابراتی چشمک‌زن و زمین صخره‌ای Smooth Voxel.",
    accent: "#F0C891",
  },
];

export const SOL_SANTOS_FILES: ProjectFileSpec[] = [
  { path: "build/SolSantos_Map.rbxlx", lines: "29,217 پارت", size: "18.53 MB", role: "فایل نهایی آماده باز کردن مستقیم در Roblox Studio (حالت Edit و Play)", group: "compiler" },
  { path: "build.js", lines: "243", size: "12.5 KB", role: "کامپایلر اصلی: تجمیع ۴ بیلدر، نورپردازی Future Lighting، ابرها، MaterialService و ۵ اسکریپت Luau", group: "compiler" },
  { path: "audit.js", lines: "178", size: "6.3 KB", role: "کنترل کیفیت خودکار: چک NaN، حد ۲۰۴۸ استود، چرخش ماتریس، لندمارک‌ها و تداخل رمپ‌ها", group: "compiler" },
  { path: "render_previews.js", lines: "845", size: "33.3 KB", role: "موتور رندر سه‌بعدی نرم‌افزاری برای تولید ۲۳ عکس پیش‌نمایش روز و شب از نقشه", group: "compiler" },
  { path: "lib/blueprint.js", lines: "366", size: "13.5 KB", role: "منبع واحد مختصات: ارتفاع کوه‌ها، خط ساحل، مسیر رودخانه، شبکه ۹×۷ خیابان، ۵ بزرگراه، ۱۲ منطقه و پالت رنگ", group: "core" },
  { path: "lib/rbxXml.js", lines: "587", size: "21.3 KB", role: "موتور ساخت XML روبلوکس، CFrame، MaterialVariant و ابزار ساخت Part/Wedge/Light/SurfaceGui", group: "core" },
  { path: "lib/props.js", lines: "2,335", size: "73.5 KB", role: "کیت معماری پرجزئیات: برج‌ها، خانه‌ها، ویلاها، نخل و درخت‌ها، چراغ راهنما، تابلوها و بیلبوردها", group: "core" },
  { path: "builders/infrastructure.js", lines: "2,218", size: "81.2 KB", role: "اقیانوس، ساحل، تپه‌ها و کوه Mount Soliad، کانال رودخانه با ۶ پل، ۵ بزرگراه مرتفع و شبکه خیابان‌ها", group: "builders" },
  { path: "builders/northAndCore.js", lines: "4,243", size: "139.1 KB", role: "داون‌تاون، برج Crown، مقر پلیس SSPD، تپه و تابلوی SUNWOOD، رصدخانه Solileo، راکفورد، لیتل سئول و میرور پارک", group: "builders" },
  { path: "builders/coastAndSouth.js", lines: "3,525", size: "152.5 KB", role: "ساحل و اسکله Del Sol با چرخ‌وفلک، کانال‌های ونیز، پالم گروو، استادیوم، مارینا، فرودگاه SSIA و بندر/پل معلق", group: "builders" },
  { path: "builders/streetDetails.js", lines: "1,132", size: "37.8 KB", role: "رفیوژ وسط بلوارها، خط ایست و فلش خیابان، تابلوهای سبز، تیربرق و سیم‌های هوایی، کافه‌ها و موج‌شکن‌ها", group: "builders" },
  { path: "luau/Server/TerrainAndLighting.server.luau", lines: "558", size: "18.2 KB", role: "۴ پروفایل نور شب/روز + AutoCycle، کنترل چراغ‌ها و پنجره‌ها، Persistent Landmarks و تلپورت سرور", group: "luau" },
  { path: "luau/Modules/TerrainSculptor.luau", lines: "412", size: "14.8 KB", role: "ساخت Smooth Voxel Terrain با دقت ۴ استود (WriteVoxels) برای اقیانوس، ساحل و کوه‌ها", group: "luau" },
  { path: "luau/Client/MapExplorer.client.luau", lines: "405", size: "15.4 KB", role: "HUD سبک GTA: پرواز Drone Cam (C)، منوی ۱۲ منطقه (M)، تغییر زمان (T) و بنر پایین‌راست منطقه", group: "luau" },
  { path: "luau/Server/AnimatedWorld.server.luau", lines: "215", size: "8.1 KB", role: "انیمیشن ۶۰ فریم چرخ‌وفلک و ۱۲ کابین عمودی، موج LED، رادار چرخان فرودگاه و چشمک بیکن‌ها", group: "luau" },
  { path: "luau/Modules/MapConfig.luau", lines: "138", size: "4.0 KB", role: "فایل خودتولید مختصات، Spawn و زاویه دوربین ۱۲ منطقه برای استفاده اسکریپت‌های Luau", group: "luau" },
];

export const SOL_SANTOS_CONTROLS = [
  { key: "C", title: "Drone Cam (پرواز آزاد)", desc: "ورود/خروج از دوربین پروازی (WASD حرکت، E/Q بالا و پایین، راست‌کلیک + درگ چرخش، Shift سرعت توربو، Ctrl آهسته)." },
  { key: "M", title: "Districts Menu (۱۲ منطقه)", desc: "لیست کامل ۱۲ منطقه با دکمه WALK (تلپورت کاراکتر) و دکمه VIEW (نمای دوربین سینمایی روی منطقه)." },
  { key: "T", title: "Time of Day (ساعت روز)", desc: "جابه‌جایی زنده بین Golden Hour، California Noon، Pacific Sunset، Midnight City (روشن شدن خودکار شهر) و Auto Cycle." },
  { key: "F5", title: "Play Mode (اجرای زنده)", desc: "فعال‌سازی چرخ‌وفلک متحرک، رادار فرودگاه، Smooth Voxel Terrain واقعی و نورپردازی Future Lighting." },
];

export const SOL_SANTOS_COMMANDS = [
  {
    id: "cd-project",
    label: "ورود به پوشه پروژه در PowerShell",
    env: "PowerShell",
    command: "cd C:\\Users\\0731g\\.gemini\\antigravity\\scratch\\sol-santos-map",
  },
  {
    id: "build-map",
    label: "بیلد مجدد فایل نقشه SolSantos_Map.rbxlx (زیر ۱ ثانیه)",
    env: "PowerShell",
    command: "node build.js",
  },
  {
    id: "audit-map",
    label: "تست کامل سلامت XML، ابعاد پارت‌ها و صفر تداخل",
    env: "PowerShell",
    command: "node audit.js",
  },
  {
    id: "render-previews",
    label: "رندر مجدد عکس‌های پیش‌نمایش سه‌بعدی نقشه",
    env: "PowerShell",
    command: "node render_previews.js",
  },
  {
    id: "bake-terrain",
    label: "پخت دائمی Smooth Voxel Terrain در Edit Mode (بعدش Ctrl+S بزن)",
    env: "Roblox Command Bar",
    command: "require(game.ReplicatedStorage.Modules.TerrainSculptor).BakeSmoothTerrain()",
  },
];

export const SOL_SANTOS_GALLERY: GalleryImageItem[] = [
  // 1. نقشه و شمال شهر
  {
    id: "img-01",
    src: "/game-hub/sol-santos/01_satellite_map.png",
    title: "نقشه ماهواره‌ای کامل جزیره Sol Santos",
    caption: "نمای کلی هر ۱۲ منطقه، شبکه خیابان‌ها، ۵ بزرگراه، کانال رودخانه، فرودگاه SSIA، بندر و کوهستان شمال.",
    district: "کل نقشه",
    category: "north",
    tag: "ماهواره‌ای",
  },
  {
    id: "img-03",
    src: "/game-hub/sol-santos/03_rockford_golf_club.png",
    title: "Rockford Hills و باشگاه گلف Sol Santos",
    caption: "مسیرهای ماسه‌ای گلف، پرچم‌ها، برکه با پل چوبی قوسی، کلاب‌هاوس با برج ناقوس و حصار سنگی-فرفورژه.",
    district: "Rockford Hills",
    category: "north",
    tag: "شمال غرب",
  },
  {
    id: "img-04",
    src: "/game-hub/sol-santos/04_little_seoul_plaza.png",
    title: "طاق ورودی فرهنگی Little Seoul (روز)",
    caption: "ستون‌های دوبل، شبکه‌های سنتی Dancheong، فانوس‌های ابریشمی آویز و تابلوهای پرچمی عمق‌دار.",
    district: "Little Seoul",
    category: "north",
    tag: "مرکز غرب",
  },
  {
    id: "img-05",
    src: "/game-hub/sol-santos/05_sunwood_hills_observatory.png",
    title: "Sunwood Hills، رصدخانه Solileo و قله Mount Soliad",
    caption: "تابلوی SUNWOOD، رصدخانه، صخره‌های لایه‌لایه، دیوار حائل جاده کوهستانی و گاردریل فلزی.",
    district: "Sunwood Hills",
    category: "north",
    tag: "شمال",
  },
  {
    id: "img-18",
    src: "/game-hub/sol-santos/18_mirror_park_lake_closeup.png",
    title: "دریاچه فیروزه‌ای Mirror Park",
    caption: "نیلوفرهای آبی، اسکله چوبی ماهیگیری، پل عابر چوبی قوسی با فانوس و درختان جاکاراندا بنفش.",
    district: "Mirror Park",
    category: "north",
    tag: "شرق شهر",
  },
  {
    id: "img-06",
    src: "/game-hub/sol-santos/06_mirror_park_canal.png",
    title: "پل قوسی کانال بتنی و تعمیرگاه APEX CUSTOMS",
    caption: "شرق شهر، پل قوسی با ستون‌های زیرطاقی و فانوس آرت‌دکو، لافت‌های آجری ۴طرفه و گاراژ APEX CUSTOMS.",
    district: "Mirror Park",
    category: "north",
    tag: "کانال شرق",
  },

  // 2. ساحل، جنوب، فرودگاه و بندر
  {
    id: "img-07",
    src: "/game-hub/sol-santos/07_del_sol_pier_beach.png",
    title: "ساحل و اسکله Del Sol Pier",
    caption: "چرخ‌وفلک متحرک و قابل سوار شدن، ترن هوایی، غرفه‌های کارناوال، موج‌شکن سنگی طبیعی و ساحل شنی.",
    district: "Del Sol Pier",
    category: "coast",
    tag: "ساحل غرب",
  },
  {
    id: "img-17",
    src: "/game-hub/sol-santos/17_marina_bay_yachts.png",
    title: "باشگاه قایق‌رانی Marina Bay",
    caption: "۵ یات لوکس در ۵ جایگاه مجزا بدون هم‌پوشانی، طناب‌های پهلوگیری، کلاب‌هاوس و چشم‌انداز داون‌تاون.",
    district: "La Puerta & Arena",
    category: "coast",
    tag: "مارینا",
  },
  {
    id: "img-08",
    src: "/game-hub/sol-santos/08_venice_canals_closeup.png",
    title: "کانال‌های ونیزی ساحل",
    caption: "آب سه‌لایه عمق‌دار، دیواره‌های سنگی، قایق‌ها، پل‌های عابر سفید و خانه‌های ساحلی پاستلی.",
    district: "Del Sol Pier",
    category: "coast",
    tag: "کانال ونیز",
  },
  {
    id: "img-09",
    src: "/game-hub/sol-santos/09_palm_grove_south.png",
    title: "جنوب شهر و Palm Grove Cul-de-Sac",
    caption: "میدان بن‌بست با تنوع رنگ/کرکره/حصار خانه‌ها، تیربرق‌های چوبی، سیم‌های هوایی و زمین بسکتبال.",
    district: "Palm Grove",
    category: "coast",
    tag: "جنوب شهر",
  },
  {
    id: "img-10",
    src: "/game-hub/sol-santos/10_arena_marina_bay.png",
    title: "استادیوم Sol Santos Arena",
    caption: "۴ سایه‌بان ورودی، رینگ‌های نورانی بنفش-طلایی، پرچم‌های قهرمانی و پارکینگ اختصاصی هواداران.",
    district: "La Puerta & Arena",
    category: "coast",
    tag: "استادیوم",
  },
  {
    id: "img-11",
    src: "/game-hub/sol-santos/11_ssia_airport.png",
    title: "فرودگاه بین‌المللی SSIA",
    caption: "دو باند خط‌کشی‌شده، چراغ‌های PAPI، ترمینال قوسی، ۸ پایلون نئون، ۳ آشیانه، برج مراقبت و ۳ هواپیما.",
    district: "SSIA Airport",
    category: "coast",
    tag: "فرودگاه",
  },
  {
    id: "img-12",
    src: "/game-hub/sol-santos/12_terminal_port_bridge.png",
    title: "بندر Terminal Port و پل معلق بندر",
    caption: "۴ جرثقیل کانتینربر، کشتی SOL PACIFIC با دماغه حبابی، ۶۶ کانتینر، سیلوی سوخت و پل معلق صاف.",
    district: "Terminal Port",
    category: "coast",
    tag: "بندر",
  },

  // 3. داون‌تاون و نماهای شب
  {
    id: "img-02",
    src: "/game-hub/sol-santos/02_downtown_skyline.png",
    title: "افق داون‌تاون Sol Santos (روز)",
    caption: "شیشه‌کاری سه‌لایه طبقه‌بندی‌شده (همکف تجاری، میانی اداری، پنت‌هاوس شفاف‌تر) و تاج‌های مکانیکی برج‌ها.",
    district: "Downtown",
    category: "downtown",
    tag: "افق روز",
  },
  {
    id: "img-13",
    src: "/game-hub/sol-santos/13_street_level_boulevard.png",
    title: "نمای سطح خیابان Alta St و Vespucci Blvd",
    caption: "رمپ‌های ADA هم‌تراز جدول، فلش‌های خطوط خیابان، چراغ عابر پیاده، دریچه‌های آب‌رو و رفیوژهای نخل.",
    district: "Downtown",
    category: "downtown",
    tag: "سطح خیابان",
  },
  {
    id: "img-14",
    src: "/game-hub/sol-santos/14_downtown_night.png",
    title: "داون‌تاون Sol Santos در شب",
    caption: "درخشش لایه داخلی پنجره‌های اداری و پنت‌هاوس از پشت شیشه و مولیون تیره بدون سوختگی نور.",
    district: "Downtown",
    category: "downtown",
    tag: "نمای شب",
  },
  {
    id: "img-15",
    src: "/game-hub/sol-santos/15_del_sol_pier_night.png",
    title: "اسکله Del Sol Pier و چرخ‌وفلک در شب",
    caption: "ریسه‌های نورانی، چراغ‌های کروی، بیکن‌های دریایی، موج LED چرخ‌وفلک و افق روشن داون‌تاون.",
    district: "Del Sol Pier",
    category: "downtown",
    tag: "شب ساحل",
  },
  {
    id: "img-16",
    src: "/game-hub/sol-santos/16_little_seoul_night.png",
    title: "طاق ورودی Little Seoul در شب",
    caption: "تابلوهای پرچمی نئون در شب با نورپردازی زیرطاق، ستون‌ها و فانوس‌های سرخ و طلایی.",
    district: "Little Seoul",
    category: "downtown",
    tag: "شب نئون",
  },

  // 4. رندرهای اصلاحات نهایی استودیو
  {
    id: "img-19",
    src: "/game-hub/sol-santos/19_street_looking_mountains.png",
    title: "خیابان Downtown رو به رصدخانه و Mount Soliad",
    caption: "آسفالت خوانا با رنگ کالیبره‌شده و افق تمیز به سمت رصدخانه Solileo و قله کوه شمالی.",
    district: "Downtown",
    category: "fixes",
    tag: "اصلاح نور",
  },
  {
    id: "img-20",
    src: "/game-hub/sol-santos/20_rockford_looking_sun.png",
    title: "خیابان Rockford رو به خورشید طبیعی",
    caption: "قرص طبیعی خورشید (SunAngularSize=5.5)، ابرهای لایه‌ای کالیفرنیا و آسفالت بدون سوختگی یا سیاه‌شدن.",
    district: "Rockford Hills",
    category: "fixes",
    tag: "اصلاح خورشید",
  },
  {
    id: "img-21",
    src: "/game-hub/sol-santos/21_rockford_looking_observatory.png",
    title: "Rockford رو به رصدخانه (پس از حذف رمپ و مکعب‌ها)",
    caption: "حذف کامل رمپ سفید قطری و مکعب‌های سنگی معلق + دید شفاف تابلوی SUNWOOD با قاب کنتراست تیره.",
    district: "Solileo Observatory",
    category: "fixes",
    tag: "اصلاح کوهستان",
  },
  {
    id: "img-22",
    src: "/game-hub/sol-santos/22_sunwood_sign_closeup.png",
    title: "نمای مستقیم تابلوی SUNWOOD",
    caption: "هر ۷ حرف سه‌بعدی با قاب فولادی تیره و خط دید کاملاً باز بدون تداخل درخت یا صخره.",
    district: "Sunwood Hills",
    category: "fixes",
    tag: "تابلو SUNWOOD",
  },
  {
    id: "img-23",
    src: "/game-hub/sol-santos/23_sunwood_from_downtown.png",
    title: "دید هم‌زمان SUNWOOD و کوه از Alta St داون‌تاون",
    caption: "نمایش هم‌زمان Mount Soliad، رصدخانه Solileo و تابلوی Persistent سه‌بعدی SUNWOOD از مرکز شهر.",
    district: "Downtown",
    category: "fixes",
    tag: "دید Persistent",
  },

  // 5. اسکرین‌شات‌های واقعی داخل Roblox Studio
  {
    id: "studio-01",
    src: "/game-hub/sol-santos/studio_01_downtown_street.jpg",
    title: "اسکرین‌شات داخل Roblox Studio — Downtown Sol Santos",
    caption: "تست زنده داخل موتور روبلوکس در خیابان Downtown با چراغ راهنما، نخل، تابلوهای خیابان و نمای رصدخانه در دور.",
    district: "Downtown",
    category: "studio",
    tag: "Roblox Studio",
  },
  {
    id: "studio-02",
    src: "/game-hub/sol-santos/studio_02_rockford_boulevard.jpg",
    title: "اسکرین‌شات داخل Roblox Studio — Rockford Boulevard",
    caption: "تست نورپردازی Golden Hour و نوار ابزار بالا (Drone Cam / Districts / Time) در بلوار راکفورد.",
    district: "Rockford Hills",
    category: "studio",
    tag: "Roblox Studio",
  },
  {
    id: "studio-03",
    src: "/game-hub/sol-santos/studio_03_rockford_observatory.jpg",
    title: "اسکرین‌شات داخل Roblox Studio — دید ویلاها و کوهستان",
    caption: "نمای زنده ویلاهای مدرن راکفورد و کوهستان رصدخانه قبل از آخرین اصلاح رمپ و دامنه‌ی کوه.",
    district: "Rockford Hills",
    category: "studio",
    tag: "Roblox Studio",
  },
  {
    id: "studio-04",
    src: "/game-hub/sol-santos/studio_04_sunwood_sky.jpg",
    title: "اسکرین‌شات داخل Roblox Studio — آسمان و Sunwood Hills",
    caption: "تست آسمان و ابرهای حجمی کالیفرنیا به همراه بنر منطقه Sunwood Hills در گوشه پایین راست.",
    district: "Sunwood Hills",
    category: "studio",
    tag: "Roblox Studio",
  },
];

export const DEFAULT_GAME_PROMPTS: GamePromptItem[] = [
  {
    id: "seed-prompt-1",
    title: "تست نهایی نورپردازی و دامنه‌ی کوه در Roblox Studio",
    content:
      "فایل جدید SolSantos_Map.rbxlx (نسخه ۲۹,۲۱۷ پارت) را در Roblox Studio باز کن، F5 بزن و از ۳ زاویه (Downtown رو به SUNWOOD، Rockford رو به خورشید، و ساحل Del Sol در حالت Midnight) اسکرین‌شات بگیر و بررسی کن.",
    district: "کل نقشه",
    category: "lighting",
    priority: "high",
    status: "todo",
    createdAt: "2026-12-26T15:10:00.000Z",
    updatedAt: "2026-12-26T15:10:00.000Z",
  },
  {
    id: "seed-prompt-2",
    title: "اضافه کردن سیستم رانندگی (ماشین‌های پارک‌شده و قابل سوار شدن)",
    content:
      "در پروژه Sol Santos یک سیستم ماشین‌سواری سبک و بهینه (VehicleSeat + فیزیک نرم و چراغ‌های جلو/عقب) اضافه کن و چند خودروی اسپرت و شهری در پارکینگ Downtown، Del Sol Pier و Palm Grove قرار بده بدون اینکه FPS پایین بیاید.",
    district: "Downtown",
    category: "gameplay",
    priority: "normal",
    status: "todo",
    createdAt: "2026-12-26T15:12:00.000Z",
    updatedAt: "2026-12-26T15:12:00.000Z",
  },
  {
    id: "seed-prompt-3",
    title: "پخت دائمی Smooth Voxel Terrain برای Edit Mode",
    content:
      "در Roblox Studio منوی View -> Command Bar را باز کن و دستور require(game.ReplicatedStorage.Modules.TerrainSculptor).BakeSmoothTerrain() را اجرا کن و سپس Ctrl+S بزن تا اقیانوس و کوه‌ها همیشه در Edit Mode ذخیره شوند.",
    district: "Mount Soliad",
    category: "luau",
    priority: "normal",
    status: "todo",
    createdAt: "2026-12-26T15:15:00.000Z",
    updatedAt: "2026-12-26T15:15:00.000Z",
  },
];
