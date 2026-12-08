// 개발용 더미 데이터 — 회원 · 모임 · 제보 · 댓글 · 찜 · 방문 인증 · 활동 · 알림
//
//   npm run seed:dummy
//
// 장소(places)를 쓰므로 seed:places 를 먼저 돌려야 한다.
// 더미 회원은 이메일이 @moyeobom.test 로 끝나고, 다시 돌리면 이 회원들과
// 그들이 만든 데이터를 지운 뒤 새로 넣는다. 직접 가입한 회원의 데이터는 건드리지 않는다.
// (더미 모임에 직접 가입한 회원이 단 댓글은 모임과 함께 지워진다.)
//
// 로그인: user01@moyeobom.test ~ user12@moyeobom.test / 비밀번호 test1234
//
// 매너 점수는 앱의 실제 규칙대로 활동 기록을 쌓아 계산한다:
// 모임 개설 +5 · 모임 참여 +2 · 제보 작성 +1 · 제보 추천 받음 +2 · 찜 +1 · 방문 인증 +2

require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

const fs = require('fs');
const path = require('path');
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');

const User = require('../models/User');
const Meeting = require('../models/Meeting');
const Feed = require('../models/Feed');
const Comment = require('../models/Comment');
const Favorite = require('../models/Favorite');
const VisitLog = require('../models/VisitLog');
const Activity = require('../models/Activity');
const Notification = require('../models/Notification');
const Place = require('../models/Place');

const EMAIL_DOMAIN = '@moyeobom.test';
const PASSWORD = 'test1234';
const PLACE_IMG_DIR = path.join(__dirname, '../public/images/places');
const UPLOAD_DIR = path.join(__dirname, '../public/images/upload');
const SEED_IMG_PREFIX = 'seed_'; // .gitignore 에 걸려 있다

// 실행할 때마다 같은 데이터가 나오도록 고정 시드 난수
let rngState = 20261208;
function rand() {
    rngState = (rngState * 1103515245 + 12345) % 2147483648;
    return rngState / 2147483648;
}
const randInt = (min, max) => min + Math.floor(rand() * (max - min + 1));
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
function sample(arr, n) {
    const copy = [...arr];
    const out = [];
    while (out.length < n && copy.length) out.push(copy.splice(Math.floor(rand() * copy.length), 1)[0]);
    return out;
}

const NOW = new Date();
function daysFromNow(days, hour = 12, minute = 0) {
    const d = new Date(NOW);
    d.setDate(d.getDate() + days);
    d.setHours(hour, minute, 0, 0);
    return d;
}
const before = (date, maxHours) => new Date(date.getTime() - randInt(1, maxHours) * 3600 * 1000);
const after = (date, maxHours) => new Date(Math.min(NOW.getTime(), date.getTime() + randInt(1, maxHours) * 3600 * 1000));

// ── 회원 ────────────────────────────────────────────────────────────
const USERS = [
    { nickname: '성수산책러', avatar_emoji: '🚶', city: '서울', address: '서울 성동구' },
    { nickname: '한강러너', avatar_emoji: '🏃', city: '서울', address: '서울 마포구' },
    { nickname: '연남커피', avatar_emoji: '☕', city: '서울', address: '서울 마포구' },
    { nickname: '북촌사진관', avatar_emoji: '📷', city: '서울', address: '서울 종로구' },
    { nickname: '서촌책방', avatar_emoji: '📚', city: '서울', address: '서울 종로구' },
    { nickname: '망원고양이', avatar_emoji: '🐱', city: '서울', address: '서울 마포구' },
    { nickname: '잠실야구팬', avatar_emoji: '⚾', city: '서울', address: '서울 송파구' },
    { nickname: '여의도피크닉', avatar_emoji: '🧺', city: '서울', address: '서울 영등포구' },
    { nickname: '을지로탐험가', avatar_emoji: '🧭', city: '서울', address: '서울 중구' },
    { nickname: '판교에서왔어요', avatar_emoji: '🚇', city: '경기', address: '경기 성남시' },
    { nickname: '송도주말러', avatar_emoji: '🌊', city: '인천', address: '인천 연수구' },
    { nickname: '느긋한주말', avatar_emoji: '😊', city: '서울', address: '서울 용산구' },
];

// ── 모임 ────────────────────────────────────────────────────────────
// day: 오늘 기준 며칠 뒤(음수면 지난 모임), host: USERS 인덱스, fill: 참여 인원 (주최자 포함)
const MEETINGS = [
    { day: -21, hour: 14, host: 0, area: '서울숲공원', title: '서울숲 느린 산책 모임', fill: 4, max: 4, tags: ['야외활동', '대중교통'], congestionLevel: '여유',
      content: '사람 적은 오전에 서울숲 한 바퀴 돌고 근처 카페에서 쉬어가요. 천천히 걷는 분이면 누구나 환영입니다.' },
    { day: -17, hour: 19, host: 1, area: '반포한강공원', title: '반포 달빛무지개분수 보며 5km', fill: 5, max: 6, tags: ['야외활동'], congestionLevel: '보통',
      content: '퇴근 후 가볍게 5km 같이 뛰어요. 페이스는 6분대, 끝나고 분수 보면서 스트레칭합니다.' },
    { day: -14, hour: 15, host: 2, area: '연남동', title: '연남동 로스터리 카페 투어', fill: 3, max: 4, tags: ['조용한카페', '2시간이내'], congestionLevel: '약간 붐빔',
      content: '연트럴파크 옆 골목 로스터리 세 곳을 돌아요. 원두 이야기 좋아하는 분 오세요.' },
    { day: -10, hour: 11, host: 3, area: '북촌한옥마을', title: '평일 오전 북촌 사진 산책', fill: 4, max: 5, tags: ['야외활동', '대중교통'], congestionLevel: '여유',
      content: '관광객 몰리기 전 오전에 골목 사진 찍어요. 폰카도 충분합니다. 끝나고 삼청동에서 점심.' },
    { day: -7, hour: 13, host: 4, area: '서촌', title: '서촌 독립서점 두 곳 들르기', fill: 3, max: 3, tags: ['실내위주', '조용한카페'], congestionLevel: '보통',
      content: '각자 책 한 권씩 고르고, 근처 카페에서 왜 골랐는지 얘기 나눠요.' },
    { day: -5, hour: 18, host: 6, area: '잠실종합운동장', title: '잠실 직관 같이 가실 분', fill: 6, max: 6, tags: ['대중교통', '식사포함'], congestionLevel: '혼잡',
      content: '외야 응원석으로 예매했어요. 경기 전에 근처에서 저녁 먹고 들어갑니다.' },
    { day: -3, hour: 12, host: 8, area: '광장(전통)시장', title: '광장시장 빈대떡 점심', fill: 4, max: 4, tags: ['식사포함', '2시간이내'], congestionLevel: '약간 붐빔',
      content: '점심 피크 살짝 지나서 들어가요. 빈대떡, 마약김밥, 육회 나눠 먹어요.' },
    { day: -1, hour: 10, host: 5, area: '망원한강공원', title: '반려견 산책 + 한강 피크닉', fill: 3, max: 5, tags: ['반려동물', '야외활동'], congestionLevel: '여유',
      content: '강아지 데리고 망원 한강 걸어요. 반려동물 없어도 같이 산책하실 분 환영.' },

    { day: 0, hour: 20, host: 7, area: '여의도한강공원', title: '오늘 저녁 여의도 야경 산책', fill: 2, max: 4, tags: ['야외활동', '2시간이내'], congestionLevel: '보통',
      content: '퇴근하고 한 시간 정도 걸어요. 마포대교 쪽으로 갔다가 돌아옵니다.' },
    { day: 1, hour: 11, host: 0, area: '성수카페거리', title: '성수 팝업 구경하고 브런치', fill: 3, max: 4, tags: ['실내위주', '식사포함'], congestionLevel: '약간 붐빔',
      content: '이번 주 새로 연 팝업 두 곳 보고 브런치 먹어요. 오픈 시간 맞춰 가서 줄 피합니다.' },
    { day: 2, hour: 14, host: 3, area: '창덕궁·종묘', title: '창덕궁 후원 해설 관람', fill: 4, max: 6, tags: ['야외활동', '대중교통'], congestionLevel: '여유',
      content: '후원 해설 관람 시간에 맞춰 만나요. 입장권은 각자 예매해 주세요.' },
    { day: 3, hour: 19, host: 9, area: '강남역', title: '퇴근 후 보드게임 한 판', fill: 5, max: 6, tags: ['실내위주', '대중교통'], congestionLevel: '혼잡',
      content: '강남역 보드게임 카페에서 두 시간 정도 해요. 처음이셔도 룰 설명해 드립니다.' },
    { day: 4, hour: 15, host: 11, area: '용리단길', title: '용리단길 소품샵 산책', fill: 2, max: 4, tags: ['조용한카페', '2시간이내'], congestionLevel: '보통',
      content: '삼각지역에서 만나 소품샵 몇 곳 돌고 차 한잔해요.' },
    { day: 5, hour: 10, host: 1, area: '올림픽공원', title: '올림픽공원 10km 장거리', fill: 3, max: 8, tags: ['야외활동', '주차가능'], congestionLevel: '여유',
      content: '평화의 문에서 출발해 공원 외곽을 두 바퀴 돌아요. 주차는 남2문 주차장 추천.' },
    { day: 6, hour: 13, host: 2, area: '익선동', title: '익선동 한옥 카페 디저트', fill: 4, max: 4, tags: ['조용한카페', '식사포함'], congestionLevel: '약간 붐빔',
      content: '한옥 카페에서 디저트 나눠 먹어요. 인원 다 찼어요, 다음에 또 열게요!' },
    { day: 7, hour: 16, host: 10, area: '남산공원', title: '남산 둘레길 해질녘 트레킹', fill: 3, max: 6, tags: ['야외활동', '대중교통'], congestionLevel: '보통',
      content: '북측순환로로 천천히 올라가서 해 지는 거 보고 내려와요. 편한 신발 필수.' },
    { day: 8, hour: 12, host: 8, area: '남대문시장', title: '남대문시장 갈치조림 골목', fill: 2, max: 4, tags: ['식사포함', '2시간이내'], congestionLevel: '보통',
      content: '갈치조림 골목에서 점심 먹고 시장 구경해요.' },
    { day: 9, hour: 14, host: 4, area: '국립중앙박물관·용산가족공원', title: '국립중앙박물관 상설전 같이 보기', fill: 3, max: 5, tags: ['실내위주', '대중교통'], congestionLevel: '여유',
      content: '사유의 방 위주로 천천히 봐요. 관람 후 용산가족공원 산책.' },
    { day: 10, hour: 11, host: 6, area: '잠실롯데타워·석촌호수', title: '석촌호수 한 바퀴 + 브런치', fill: 2, max: 4, tags: ['야외활동', '식사포함'], congestionLevel: '약간 붐빔',
      content: '호수 한 바퀴 걷고 송리단길에서 브런치 먹어요.' },
    { day: 12, hour: 15, host: 5, area: '서울식물원·마곡나루역', title: '서울식물원 온실 구경', fill: 1, max: 4, tags: ['실내위주', '반려동물'], congestionLevel: '여유',
      content: '추운 날엔 온실이 최고예요. 주제정원은 반려견 동반 가능 구역이 있어요.' },
    { day: 14, hour: 18, host: 9, area: 'DDP(동대문디자인플라자)', title: 'DDP 전시 보고 야시장', fill: 2, max: 5, tags: ['실내위주', '대중교통'], congestionLevel: '보통',
      content: '지금 하는 전시 보고 근처 야시장에서 간단히 먹어요.' },
];

// ── 실시간 제보 ─────────────────────────────────────────────────────
// hoursAgo: 몇 시간 전, author: USERS 인덱스, image: 장소 사진을 붙일지
const FEEDS = [
    { hoursAgo: 1, author: 1, place: '반포한강공원', image: true, content: '지금 반포 한강 산책로 한산해요. 바람이 좀 차니까 겉옷 챙기세요.' },
    { hoursAgo: 2, author: 0, place: '성수카페거리', image: false, content: '성수 연무장길 팝업 앞 대기 줄 20명 정도예요. 오후 되면 더 늘 것 같아요.' },
    { hoursAgo: 3, author: 6, place: '잠실역', image: false, content: '잠실역 8번 출구 쪽 퇴근길 인파 시작됐어요. 환승은 여유 있게 가세요.' },
    { hoursAgo: 4, author: 3, place: '북촌한옥마을', image: true, content: '북촌 골목 아직 조용해요. 사진 찍기 딱 좋은 시간입니다.' },
    { hoursAgo: 5, author: 8, place: '광장(전통)시장', image: false, content: '광장시장 먹자골목 자리 거의 다 찼어요. 육회 골목은 10분 대기.' },
    { hoursAgo: 6, author: 2, place: '연남동', image: true, content: '연트럴파크 잔디밭에 사람 꽤 있지만 걷기에는 괜찮아요.' },
    { hoursAgo: 8, author: 7, place: '여의도한강공원', image: false, content: '여의도 한강공원 주차장 거의 만차입니다. 대중교통 추천해요.' },
    { hoursAgo: 9, author: 11, place: '이태원역', image: false, content: '이태원역 1번 출구 앞 공사 중이라 통행이 좀 불편해요.' },
    { hoursAgo: 11, author: 4, place: '서촌', image: true, content: '서촌 통인시장 도시락 카페 오늘 줄 없어요!' },
    { hoursAgo: 13, author: 5, place: '망원한강공원', image: false, content: '망원 한강에 반려견 산책 나온 분들 많아요. 분위기 좋습니다.' },
    { hoursAgo: 16, author: 9, place: '강남역', image: false, content: '강남역 11번 출구 버스정류장 줄이 길어요. 신논현 쪽에서 타는 게 빨라요.' },
    { hoursAgo: 20, author: 10, place: '남산공원', image: true, content: '남산 북측순환로 단풍 끝물이지만 아직 예뻐요. 사람도 적당해요.' },
    { hoursAgo: 23, author: 0, place: '서울숲공원', image: false, content: '서울숲 사슴 방사장 앞만 붐비고 나머지는 한적해요.' },
    { hoursAgo: 26, author: 3, place: '경복궁', image: true, content: '경복궁 수문장 교대식 끝나고 나니 사람 확 빠졌어요.' },
    { hoursAgo: 30, author: 6, place: '잠실종합운동장', image: false, content: '경기 끝나고 종합운동장역 개찰구 15분 대기 중이에요. 한 정거장 걸어가는 게 나아요.' },
    { hoursAgo: 34, author: 1, place: '뚝섬한강공원', image: false, content: '뚝섬 자벌레 앞 러닝 크루 모여서 좀 북적여요.' },
    { hoursAgo: 40, author: 8, place: '명동 관광특구', image: false, content: '명동 거리 노점 시작해서 메인 거리는 꽤 붐벼요.' },
    { hoursAgo: 45, author: 2, place: '익선동', image: true, content: '익선동 골목 카페들 웨이팅 30분 이상이에요. 평일에 오세요.' },
    { hoursAgo: 52, author: 7, place: '여의도', image: false, content: '여의도 더현대 주말 주차 대기 1시간이래요. 지하철 타세요.' },
    { hoursAgo: 60, author: 11, place: '해방촌·경리단길', image: false, content: '해방촌 오르막 카페들 한산해요. 뷰 좋은 자리 바로 앉았어요.' },
    { hoursAgo: 70, author: 4, place: '인사동', image: false, content: '인사동 쌈지길 안쪽은 조용한 편이에요.' },
    { hoursAgo: 80, author: 5, place: '서울식물원·마곡나루역', image: true, content: '서울식물원 온실 따뜻하고 사람 적어요. 추운 날 강추.' },
    { hoursAgo: 96, author: 9, place: '홍대입구역(2호선)', image: false, content: '홍대입구역 9번 출구 버스킹 때문에 사람 많이 모였어요.' },
    { hoursAgo: 110, author: 10, place: '노들섬', image: true, content: '노들섬 잔디마당에서 노을 보기 좋아요. 사람도 많지 않아요.' },
    { hoursAgo: 130, author: 6, place: '잠실롯데타워·석촌호수', image: false, content: '석촌호수 산책로 평소보다 한산해요.' },
    { hoursAgo: 150, author: 3, place: '창덕궁·종묘', image: false, content: '창덕궁 후원 해설 관람 오후 회차 아직 자리 있어요.' },
];

const MEETING_COMMENTS = [
    '저 참여했어요! 그날 뵐게요 😊', '혹시 늦게 합류해도 괜찮을까요?', '주차 가능한 곳 있을까요?',
    '처음인데 편하게 가도 되죠?', '날씨 좋으면 좋겠네요!', '만나는 장소 정확히 어디인가요?',
    '지난번에 너무 좋았어요. 또 열어주세요.', '준비물 따로 있나요?', '저도 갈게요!',
];
const PAST_MEETING_COMMENTS = [
    '오늘 즐거웠어요! 다음에 또 봬요.', '덕분에 좋은 곳 알게 됐어요 👍', '사진 단톡에 올려두었어요.',
    '다음 모임도 기대할게요.', '시간 가는 줄 몰랐네요 ㅎㅎ',
];
const FEED_COMMENTS = [
    '제보 감사해요! 덕분에 시간 조정했어요.', '지금도 그런가요?', '오 다행이다, 지금 출발합니다.',
    '정보 고마워요 🙏', '사진 보니까 가고 싶네요.', '저도 방금 지나왔는데 맞아요.',
];
const FAVORITE_REASONS = ['산책하기 좋아서', '주말마다 가는 곳', '사진 찍기 좋은 곳', '조용해서 좋아요', '맛집이 많아요', ''];

function copyPlaceImage(place) {
    const src = path.join(PLACE_IMG_DIR, `${place.name}.jpg`);
    if (!fs.existsSync(src)) return undefined;
    const fileName = `${SEED_IMG_PREFIX}${place.area_cd}.jpg`;
    fs.copyFileSync(src, path.join(UPLOAD_DIR, fileName));
    return fileName;
}

async function clearPreviousDummy() {
    const dummyUsers = await User.find({ email: { $regex: `${EMAIL_DOMAIN.replace('.', '\\.')}$` } }, '_id');
    const ids = dummyUsers.map((u) => u._id);
    if (!ids.length) return 0;

    const meetingIds = (await Meeting.find({ author: { $in: ids } }, '_id')).map((m) => m._id);
    const feedIds = (await Feed.find({ author: { $in: ids } }, '_id')).map((f) => f._id);

    await Comment.deleteMany({ $or: [{ author: { $in: ids } }, { board: { $in: [...meetingIds, ...feedIds] } }] });
    await Meeting.deleteMany({ _id: { $in: meetingIds } });
    await Feed.deleteMany({ _id: { $in: feedIds } });
    // 직접 가입한 회원이 더미 모임/제보에 남긴 참여·추천 흔적도 같이 사라진다
    await Meeting.updateMany({}, { $pull: { participants: { $in: ids } } });
    await Feed.updateMany({ likedBy: { $in: ids } }, { $pull: { likedBy: { $in: ids } } });
    await Favorite.deleteMany({ user: { $in: ids } });
    await VisitLog.deleteMany({ userId: { $in: ids } });
    await Activity.deleteMany({ user: { $in: ids } });
    await Notification.deleteMany({ user: { $in: ids } });
    await User.deleteMany({ _id: { $in: ids } });
    return ids.length;
}

async function seed() {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log(`DB 연결 성공 (${mongoose.connection.db.databaseName})`);

    const places = await Place.find({}, 'area_cd name').lean();
    if (!places.length) throw new Error('places 가 비어 있습니다. npm run seed:places 를 먼저 실행하세요.');
    const placeByName = new Map(places.map((p) => [p.name, p]));
    const placeOf = (name) => {
        const p = placeByName.get(name);
        if (!p) throw new Error(`places 에 "${name}" 이 없습니다`);
        return p;
    };

    const removed = await clearPreviousDummy();
    if (removed) console.log(`이전 더미 회원 ${removed}명과 관련 데이터 삭제`);

    fs.mkdirSync(UPLOAD_DIR, { recursive: true });

    // 1. 회원
    const hashed = await bcrypt.hash(PASSWORD, 10);
    const userDocs = USERS.map((u, i) => {
        const joined = daysFromNow(-60 + i * 2, 10 + (i % 8));
        return {
            ...u,
            email: `user${String(i + 1).padStart(2, '0')}${EMAIL_DOMAIN}`,
            password: hashed,
            provider: 'local',
            manner_score: 50,
            createdAt: joined,
            updatedAt: joined,
        };
    });
    const users = await User.insertMany(userDocs, { timestamps: false });
    const uid = (i) => users[i]._id;

    const activities = [];
    const notifications = [];
    const score = new Map(users.map((u) => [String(u._id), 50]));
    const addActivity = (userId, type, message, change, relatedLink, createdAt) => {
        const key = String(userId);
        const old = score.get(key);
        const next = Math.min(100, Math.max(0, old + change));
        score.set(key, next);
        activities.push({ user: userId, type, message, scoreChange: next - old, relatedLink, createdAt });
    };

    // 2. 모임
    const meetingDocs = MEETINGS.map((m) => {
        const place = placeOf(m.area);
        const meetingDate = daysFromNow(m.day, m.hour);
        const createdAt = new Date(Math.min(NOW.getTime() - 3600 * 1000, meetingDate.getTime() - randInt(2, 6) * 86400 * 1000));
        const others = sample(users.map((_, i) => i).filter((i) => i !== m.host), m.fill - 1);
        const participants = [uid(m.host), ...others.map(uid)];
        let status = 'recruit';
        if (meetingDate < NOW) status = 'completed';
        else if (participants.length >= m.max) status = 'full';
        return {
            doc: {
                title: m.title, content: m.content, author: uid(m.host), area: m.area, meetingDate,
                maxParticipants: m.max, participants, status, tags: m.tags, congestionLevel: m.congestionLevel,
                imageUrl: copyPlaceImage(place), createdAt, updatedAt: createdAt,
            },
            others,
        };
    });
    const meetings = await Meeting.insertMany(meetingDocs.map((m) => m.doc), { timestamps: false });

    const comments = [];
    meetings.forEach((meeting, idx) => {
        const { others } = meetingDocs[idx];
        const link = `/meeting/info/${meeting._id}`;
        addActivity(meeting.author, 'meeting_create', `"${meeting.title}" 모임 개설`, 5, link, meeting.createdAt);
        others.forEach((i) => {
            const joinedAt = after(meeting.createdAt, 30);
            addActivity(uid(i), 'meeting_join', `"${meeting.title}" 모임 가입`, 2, link, joinedAt);
        });

        const isPast = meeting.meetingDate < NOW;
        const commenters = sample(meeting.participants, Math.min(meeting.participants.length, randInt(1, 3)));
        commenters.forEach((author) => {
            const createdAt = isPast ? after(meeting.meetingDate, 20) : after(meeting.createdAt, 40);
            comments.push({ content: pick(isPast ? PAST_MEETING_COMMENTS : MEETING_COMMENTS), author, board: meeting._id, onModel: 'Meeting', createdAt, updatedAt: createdAt });
            if (String(author) !== String(meeting.author)) {
                addActivity(author, 'comment_write', '댓글 작성', 0, link, createdAt);
                notifications.push({ user: meeting.author, type: 'comment', message: `[${meeting.title}]에 새로운 댓글이 달렸어요.`, relatedLink: link, isRead: createdAt < daysFromNow(-2), createdAt });
            }
        });
    });

    // 3. 실시간 제보
    const feedDocs = FEEDS.map((f) => {
        const place = placeOf(f.place);
        const createdAt = new Date(NOW.getTime() - f.hoursAgo * 3600 * 1000);
        const likedBy = sample(users.map((_, i) => i).filter((i) => i !== f.author), randInt(0, 3)).map(uid);
        return {
            content: f.content, author: uid(f.author), locationTag: f.place,
            image: f.image ? copyPlaceImage(place) : undefined,
            reactions: { like: likedBy.length, thanks: randInt(0, 4) }, likedBy, createdAt, updatedAt: createdAt,
        };
    });
    const feeds = await Feed.insertMany(feedDocs, { timestamps: false });

    feeds.forEach((feed) => {
        const link = `/feed/info/${feed._id}`;
        addActivity(feed.author, 'feed_write', '실시간 제보 작성', 1, link, feed.createdAt);
        feed.likedBy.forEach(() => {
            const at = after(feed.createdAt, 6);
            addActivity(feed.author, 'like_received', '제보 추천 받음', 2, link, at);
            notifications.push({ user: feed.author, type: 'like', message: '실시간 제보에 추천을 받아 매너점수가 2.0점이 올랐어요.', relatedLink: link, isRead: at < daysFromNow(-1), createdAt: at });
        });
        sample(users.map((_, i) => i), randInt(0, 3)).forEach((i) => {
            if (String(uid(i)) === String(feed.author)) return;
            const createdAt = after(feed.createdAt, 5);
            comments.push({ content: pick(FEED_COMMENTS), author: uid(i), board: feed._id, onModel: 'Feed', createdAt, updatedAt: createdAt });
            addActivity(uid(i), 'comment_write', '댓글 작성', 0, link, createdAt);
            notifications.push({ user: feed.author, type: 'comment', message: `[${feed.locationTag}]에 새로운 댓글이 달렸어요.`, relatedLink: link, isRead: createdAt < daysFromNow(-1), createdAt });
        });
    });
    await Comment.insertMany(comments, { timestamps: false });

    // 4. 찜 · 방문 인증
    const favorites = [];
    const visits = [];
    users.forEach((user, i) => {
        sample(places, randInt(2, 5)).forEach((place) => {
            const createdAt = daysFromNow(-randInt(1, 40), randInt(9, 22));
            favorites.push({ user: user._id, place_id: place.area_cd, reason: pick(FAVORITE_REASONS), createdAt });
            addActivity(user._id, 'favorite_add', '장소 찜하기 추가', 1, `/place/${place.area_cd}`, createdAt);
        });
        sample(places, randInt(0, 4)).forEach((place) => {
            const createdAt = daysFromNow(-randInt(0, 30), randInt(9, 21));
            const old = score.get(String(user._id));
            addActivity(user._id, 'visit_verify', `${place.name} 방문 인증`, 2, `/place/${place.area_cd}`, createdAt);
            visits.push({ userId: user._id, placeId: place.area_cd, placeName: place.name, pointsEarned: score.get(String(user._id)) - old, createdAt, updatedAt: createdAt });
        });
        // 가입 환영 알림
        notifications.push({ user: user._id, type: 'system', message: '모여봄에 오신 걸 환영해요! 관심 장소를 찜하고 첫 모임에 참여해 보세요.', relatedLink: '/', isRead: true, createdAt: user.createdAt });
    });
    await Favorite.insertMany(favorites);
    await VisitLog.insertMany(visits, { timestamps: false });
    await Activity.insertMany(activities);
    await Notification.insertMany(notifications);

    // 5. 매너 점수 반영
    await User.bulkWrite(users.map((u) => ({
        updateOne: { filter: { _id: u._id }, update: { $set: { manner_score: score.get(String(u._id)) } } },
    })));

    console.log(`회원 ${users.length} · 모임 ${meetings.length} · 제보 ${feeds.length} · 댓글 ${comments.length}`);
    console.log(`찜 ${favorites.length} · 방문 인증 ${visits.length} · 활동 ${activities.length} · 알림 ${notifications.length}`);
    console.log(`\n로그인: user01${EMAIL_DOMAIN} ~ user${String(users.length).padStart(2, '0')}${EMAIL_DOMAIN} / ${PASSWORD}`);
    await mongoose.disconnect();
}

seed().catch(async (err) => {
    console.error('더미 시드 오류:', err);
    await mongoose.disconnect();
    process.exit(1);
});
