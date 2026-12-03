import { ArticleCategory, HeroSlot, PrismaClient, Role, SportType, UserStatus } from "@prisma/client";
import bcrypt from "bcryptjs";
import { env } from "../src/app/config/env";

const prisma = new PrismaClient();

const ADMIN_EMAIL = env.ADMIN_EMAIL.trim().toLowerCase();
const ADMIN_USERNAME = env.ADMIN_USERNAME.trim().toLowerCase();
const ADMIN_PASSWORD = env.ADMIN_PASSWORD;
const ADMIN_NAME = env.ADMIN_NAME.trim();

const INITIAL_HERO_IMAGES: Array<{
    slot: HeroSlot;
    imageUrl: string;
    alt: string;
    order: number;
}> = [
    {
        slot: HeroSlot.left,
        imageUrl: "https://images.unsplash.com/photo-1522778119026-d647f0596c20?fm=jpg&q=80&w=1600&auto=format&fit=crop",
        alt: "Football stadium",
        order: 0,
    },
    {
        slot: HeroSlot.left,
        imageUrl: "https://images.unsplash.com/photo-1489944440615-453fc2b6a9a9?fm=jpg&q=80&w=1600&auto=format&fit=crop",
        alt: "Night football stadium",
        order: 1,
    },
    {
        slot: HeroSlot.left,
        imageUrl: "https://images.unsplash.com/photo-1570498839593-e565b39455fc?fm=jpg&q=80&w=1600&auto=format&fit=crop",
        alt: "Football pitch",
        order: 2,
    },
    {
        slot: HeroSlot.topRight,
        imageUrl: "https://images.unsplash.com/photo-1780087585348-681c2bee2634?fm=jpg&q=80&w=1400&auto=format&fit=crop",
        alt: "Clay court tennis stadium at night",
        order: 0,
    },
    {
        slot: HeroSlot.topRight,
        imageUrl: "https://images.unsplash.com/photo-1554068865-24cecd4e34b8?fm=jpg&q=80&w=1400&auto=format&fit=crop",
        alt: "Tennis player serving on clay court",
        order: 1,
    },
    {
        slot: HeroSlot.topRight,
        imageUrl: "https://images.unsplash.com/photo-1787445126412-154e0ba1dca7?fm=jpg&q=80&w=1400&auto=format&fit=crop",
        alt: "Tennis player serving on blue court",
        order: 2,
    },
    {
        slot: HeroSlot.bottomLeft,
        imageUrl: "https://images.unsplash.com/photo-1546519638-68e109498ffc?fm=jpg&q=80&w=1200&auto=format&fit=crop",
        alt: "Basketball",
        order: 0,
    },
    {
        slot: HeroSlot.bottomLeft,
        imageUrl: "https://images.unsplash.com/photo-1765924705648-9a0731ac5202?fm=jpg&q=80&w=1200&auto=format&fit=crop",
        alt: "Indoor basketball arena",
        order: 1,
    },
    {
        slot: HeroSlot.bottomLeft,
        imageUrl: "https://images.unsplash.com/photo-1628779238951-be2c9f2a59f4?fm=jpg&q=80&w=1200&auto=format&fit=crop",
        alt: "Basketball hoop",
        order: 2,
    },
    {
        slot: HeroSlot.bottomRight,
        imageUrl: "https://images.unsplash.com/photo-1502904550040-7534597429ae?fm=jpg&q=80&w=1200&auto=format&fit=crop",
        alt: "Track sprinters",
        order: 0,
    },
    {
        slot: HeroSlot.bottomRight,
        imageUrl: "https://images.unsplash.com/photo-1474546652694-a33dd8161d66?fm=jpg&q=80&w=1200&auto=format&fit=crop",
        alt: "Running track lanes",
        order: 1,
    },
    {
        slot: HeroSlot.bottomRight,
        imageUrl: "https://images.unsplash.com/photo-1549896869-ca27eeffe4fb?fm=jpg&q=80&w=1200&auto=format&fit=crop",
        alt: "Athletics track markings",
        order: 2,
    },
];

async function seedAdmin() {
    const existingAdmin = await prisma.user.findFirst({
        where: {
            OR: [{ email: ADMIN_EMAIL }, { username: ADMIN_USERNAME }],
        },
    });

    const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, 12);

    if (existingAdmin) {
        const updated = await prisma.user.update({
            where: { id: existingAdmin.id },
            data: {
                role: Role.admin,
                status: UserStatus.ACTIVE,
                isDeleted: false,
            },
        });
        console.log(`Admin ready (${updated.email}).`);
        return updated;
    }

    const admin = await prisma.user.create({
        data: {
            name: ADMIN_NAME,
            username: ADMIN_USERNAME,
            email: ADMIN_EMAIL,
            password: hashedPassword,
            role: Role.admin,
            status: UserStatus.ACTIVE,
        },
    });

    console.log(`Seeded admin user (${admin.email}).`);
    return admin;
}

async function seedHeroImages() {
    const existingCount = await prisma.heroImage.count();
    if (existingCount > 0) {
        console.log(`Hero images already seeded (${existingCount} items).`);
        return;
    }

    await prisma.heroImage.createMany({
        data: INITIAL_HERO_IMAGES,
    });
    console.log(`Seeded ${INITIAL_HERO_IMAGES.length} hero images.`);
}

async function seedJournalContent(authorId: string) {
    const articleCount = await prisma.article.count();
    if (articleCount === 0) {
        await prisma.article.createMany({
            data: [
                {
                    slug: "midfield-press-under-the-floodlights",
                    title: "How a Narrow Midfield Press Decides Nights Under the Floodlights",
                    titleRu: "Как узкий прессинг в центре поля решает исход вечерних матчей",
                    summary: "Inside the 20-minute tactical shift after half-time that closed every vertical passing lane through the middle third.",
                    summaryRu: "Разбор двадцатиминутной перестройки после перерыва, перекрывшей все вертикальные передачи через центр.",
                    content:
                        "From pitch level behind the technical area, the turning point was audible before it showed on the scoreboard. At 52 minutes, the touchline instructions shifted the double pivot five yards higher, pinning the opposing full-backs wide.\n\nInstead of chasing the ball toward the corner flag, the two central midfielders formed a compact screen across the D. Every recycled pass back to the centre-backs triggered a curved run that forced long diagonals into touch.\n\nOver the closing half-hour, possession barely exceeded 44 percent, yet expected threat dropped to near zero while counter-attacks found space behind a stretched back four.",
                    contentRu:
                        "У самой бровки за технической зоной переломный момент был слышен ещё до изменения счёта на табло. На 52-й минуте подсказки со скамейки подняли пару опорников на пять метров выше, прижав крайних защитников соперника к флангам.\n\nВместо погони за мячом к угловому флажку центральные полузащитники выстроили плотный заслон перед штрафной. Каждый пас назад вынуждал центральных защитников переходить на длинные диагонали в аут.\n\nВ заключительные полчаса владение не превышало 44 процентов, но острота у ворот исчезла, а быстрые выходы в атаку регулярно вскрывали растянутую четвёрку обороны.",
                    coverImage: "https://images.unsplash.com/photo-1489944440615-453fc2b6a9a9?fm=jpg&q=80&w=1600&auto=format&fit=crop",
                    sport: SportType.FOOTBALL,
                    category: ArticleCategory.TACTICAL,
                    readMinutes: 5,
                    dateline: "Matchday 18 • Floodlight report",
                    featured: true,
                    authorId,
                },
                {
                    slug: "patience-on-red-clay-under-evening-lights",
                    title: "Patience on Red Clay: Waiting Out the Three-Hour Baseline Duel",
                    titleRu: "Терпение на красном грунте: три часа позиционной дуэли на задней линии",
                    summary: "High-bouncing topspin, shifting wind across the court, and why footwork won the deciding tiebreak.",
                    summaryRu: "Высокий отскок кручёных ударов, порывы ветра над кортом и решающая роль работы ног на тай-брейке.",
                    content:
                        "Night sessions on red clay demand a different rhythm from afternoon heat. As moisture settles into the surface, heavy topspin kicks slightly lower and rewards players willing to step inside the baseline.\n\nAcross three hours of baseline exchanges, neither returner surrendered cheap errors on second serves. The decisive margin arrived in the third-set tiebreak, where two bold inside-out forehands broke open a pattern built on patience.",
                    contentRu:
                        "Вечерние матчи на красном грунте требуют совсем иного ритма, чем дневная жара. С появлением вечерней влаги тяжёлое верхнее вращение отскакивает чуть ниже, вознаграждая тех, кто готов входить в корт.\n\nНа протяжении трёх часов обмена ударами ни один из принимающих не дарил простых ошибок на второй подаче. Решающее преимущество пришло на тай-брейке третьего сета после двух смелых переводов справа по линии.",
                    coverImage: "https://images.unsplash.com/photo-1780087585348-681c2bee2634?fm=jpg&q=80&w=1400&auto=format&fit=crop",
                    sport: SportType.TENNIS,
                    category: ArticleCategory.MATCH_REPORT,
                    readMinutes: 4,
                    dateline: "Clay Series • Quarterfinal",
                    featured: false,
                    authorId,
                },
                {
                    slug: "final-possession-spacing-on-hardwood",
                    title: "One Timeout, Four Shooters: Reading the Final Possession on Hardwood",
                    titleRu: "Один тайм-аут, четыре снайпера: разбор последнего владения на паркете",
                    summary: "Why clearing the weak-side corner created an uncontested baseline cut with four seconds on the clock.",
                    summaryRu: "Как освобождение слабого угла открыло свободный вход под кольцо за четыре секунды до сирены.",
                    content:
                        "With 6.4 seconds left and one timeout remaining, the chalkboard drawing focused on decoy motion rather than the ball handler. Setting the screen two steps higher dragged the help defender away from the rim.\n\nAs both perimeter defenders chased the shooter off the flare screen, the weak-side cut arrived unmarked for a clean finish at the horn.",
                    contentRu:
                        "За 6,4 секунды до конца и при одном оставшемся тайм-ауте комбинация на доске строилась вокруг отвлекающего движения без мяча. Заслон на два шага выше вытянул подстраховку из трёхсекундной зоны.\n\nПока оба защитника периметра преследовали снайпера, рывок со слабой стороны остался без опеки и принёс решающие очки под сирену.",
                    coverImage: "https://images.unsplash.com/photo-1765924705648-9a0731ac5202?fm=jpg&q=80&w=1200&auto=format&fit=crop",
                    sport: SportType.BASKETBALL,
                    category: ArticleCategory.TACTICAL,
                    readMinutes: 3,
                    dateline: "Arena Court • Game 5",
                    featured: false,
                    authorId,
                },
                {
                    slug: "lane-four-drive-phase-in-the-400m",
                    title: "Inside Lane Four: Holding Form Through the Final Curve of the 400m",
                    titleRu: "Четвёртая дорожка: как удержать технику на последнем вираже 400 метров",
                    summary: "Trackside timing splits reveal how stride frequency held steady over the final 80 meters.",
                    summaryRu: "Посекторный хронометраж показывает, как сохранилась частота шага на заключительных 80 метрах.",
                    content:
                        "From the first-turn camera platform, the 400 meters looks deceptively measured until the back straight opens up. Reaching 200 meters in 21.8 seconds left enough composure to attack the stagger.\n\nEven as lactic fatigue tightened shoulders down the home straight, relaxed wrists and upright posture carried the runner cleanly through the tape.",
                    contentRu:
                        "С платформы на первом вираже дистанция 400 метров кажется обманчиво спокойной до выхода на противоположную прямую. Отметка 200 метров за 21,8 секунды позволила сохранить запас сил для атаки в последнем повороте.\n\nДаже когда усталость сковала плечи на финишной прямой, свободные кисти и высокий корпус помогли уверенно пересечь линию.",
                    coverImage: "https://images.unsplash.com/photo-1502904550040-7534597429ae?fm=jpg&q=80&w=1200&auto=format&fit=crop",
                    sport: SportType.ATHLETICS,
                    category: ArticleCategory.PROFILE,
                    readMinutes: 4,
                    dateline: "Track Meet • 400m Final",
                    featured: false,
                    authorId,
                },
            ],
        });
        console.log("Seeded 4 editorial articles.");
    }

    const photoCount = await prisma.photoEssay.count();
    if (photoCount === 0) {
        await prisma.photoEssay.createMany({
            data: [
                {
                    title: "Kickoff Under North Stand Lights",
                    titleRu: "Начало матча под прожекторами северной трибуны",
                    caption: "Forty thousand supporters rise as the central circle clears moments before the opening whistle.",
                    captionRu: "Сорок тысяч болельщиков поднимаются с мест за секунды до стартового свистка.",
                    imageUrl: "https://images.unsplash.com/photo-1522778119026-d647f0596c20?fm=jpg&q=80&w=1600&auto=format&fit=crop",
                    sport: SportType.FOOTBALL,
                    venue: "National Stadium",
                    takenAt: "Nov 2026",
                    credit: "Touchline Press",
                },
                {
                    title: "First Serve Into Late Shadow",
                    titleRu: "Первая подача на границе вечерней тени",
                    caption: "Diagonal sunlight cuts across the red clay seconds before the fourth-set break point.",
                    captionRu: "Косой вечерний свет делит грунтовый корт перед брейк-пойнтом в четвёртом сете.",
                    imageUrl: "https://images.unsplash.com/photo-1554068865-24cecd4e34b8?fm=jpg&q=80&w=1400&auto=format&fit=crop",
                    sport: SportType.TENNIS,
                    venue: "Court Suzanne",
                    takenAt: "Oct 2026",
                    credit: "Touchline Press",
                },
                {
                    title: "Above the Rim at Dusk",
                    titleRu: "Над кольцом в вечерних сумерках",
                    caption: "Outdoor pickup intensity meets clean rim geometry in the closing minute of a tied game.",
                    captionRu: "Борьба на открытой площадке на последней минуте при равном счёте.",
                    imageUrl: "https://images.unsplash.com/photo-1628779238951-be2c9f2a59f4?fm=jpg&q=80&w=1200&auto=format&fit=crop",
                    sport: SportType.BASKETBALL,
                    venue: "Harbor Court",
                    takenAt: "Nov 2026",
                    credit: "Touchline Press",
                },
                {
                    title: "Lane Markings Before Gun",
                    titleRu: "Разметка дорожек перед стартовым выстрелом",
                    caption: "Freshly painted red tartan lanes waiting for the 4x100m relay finalists.",
                    captionRu: "Свежая разметка беговых дорожек перед финалом эстафеты 4x100 метров.",
                    imageUrl: "https://images.unsplash.com/photo-1474546652694-a33dd8161d66?fm=jpg&q=80&w=1200&auto=format&fit=crop",
                    sport: SportType.ATHLETICS,
                    venue: "Olympic Oval",
                    takenAt: "Sep 2026",
                    credit: "Touchline Press",
                },
            ],
        });
        console.log("Seeded 4 photo essays.");
    }

    const videoCount = await prisma.videoDispatch.count();
    if (videoCount === 0) {
        await prisma.videoDispatch.createMany({
            data: [
                {
                    title: "Sideline View: Late Penalty Box Surge",
                    titleRu: "С бровки: решающая атака в штрафной площади",
                    summary: "Touchline reel capturing the final build-up and strike from pitch level.",
                    summaryRu: "Кадры с кромки поля: финальный розыгрыш и удар по воротам.",
                    videoUrl: "https://assets.mixkit.co/videos/43499/43499-720.mp4",
                    thumbnailUrl: "https://assets.mixkit.co/videos/43499/43499-thumb-720-0.jpg",
                    sport: SportType.FOOTBALL,
                    duration: "00:18",
                    venue: "City Pitch",
                },
                {
                    title: "Court-Level Footwork & Ball Handling",
                    titleRu: "У паркета: дриблинг и смена ритма в атаке",
                    summary: "Close-angle hardwood clip tracking separation dribble mechanics.",
                    summaryRu: "Крупный план работы с мячом и ухода от опеки на площадке.",
                    videoUrl: "https://assets.mixkit.co/videos/744/744-720.mp4",
                    thumbnailUrl: "https://assets.mixkit.co/videos/744/744-thumb-720-1.jpg",
                    sport: SportType.BASKETBALL,
                    duration: "00:15",
                    venue: "Practice Hall",
                },
            ],
        });
        console.log("Seeded 2 video dispatches.");
    }

    const bioCount = await prisma.journalistBio.count();
    if (bioCount === 0) {
        await prisma.journalistBio.create({
            data: {
                name: ADMIN_NAME,
                nameRu: "Главный редактор",
                roleTitle: "Sports Correspondent & Photojournalist",
                roleTitleRu: "Спортивный корреспондент и фотожурналист",
                bio: "Independent sports reporter covering match tactics, field photography, and locker-room dispatches across football, tennis, basketball, and track.",
                bioRu: "Независимый спортивный журналист: тактические разборы, репортажная фотография и видеохроника с арен футбола, тенниса, баскетбола и лёгкой атлетики.",
                beats: ["Football", "Tennis", "Basketball", "Athletics"],
                credentials: [
                    "National League Press Pass",
                    "Continental Cup Media Desk",
                    "Track & Field Grand Prix",
                ],
                email: ADMIN_EMAIL,
                portraitUrl: "https://images.unsplash.com/photo-1570498839593-e565b39455fc?fm=jpg&q=80&w=1000&auto=format&fit=crop",
                introVideoUrl: "https://assets.mixkit.co/videos/43499/43499-720.mp4",
            },
        });
        console.log("Seeded journalist bio.");
    }
}

async function main() {
    const admin = await seedAdmin();
    await seedHeroImages();
    await seedJournalContent(admin.id);
}

main()
    .catch((error) => {
        console.error("Failed to seed database:", error);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
