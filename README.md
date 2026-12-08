# 모여봄 (MoyeoBom) — 서울 모임 플랫폼

> 실시간 혼잡도 기반으로 서울의 여유로운 동네에서 모임을 만들고 찾을 수 있는 위치 기반 플랫폼

---

## 🛠️ 기술 스택

| 분류 | 사용 기술 |
|------|-----------|
| Backend | Node.js, Express.js |
| Database | MongoDB (Mongoose) |
| View Engine | EJS, Bootstrap 5.3.3 |
| Authentication | Passport.js (Local, Google OAuth 2.0, Naver OAuth 2.0), bcrypt, express-session |
| Real-Time | Socket.IO |
| Scheduler | node-cron (10분 주기 혼잡도 갱신) |
| File Upload | Multer (프로필 5MB / 게시글 20MB, MIME 검증) |
| External API | axios — 카카오 로컬, 서울시 실시간 도시데이터, wttr.in 날씨 |
| Validation | express-validator |

---

## 🚀 실행 방법

백엔드(루트)와 프론트엔드(`frontend/`)는 서로 다른 서버라 **둘 다 띄워야 합니다.**

| 서버 | 위치 | 포트 | 역할 |
|------|------|------|------|
| 백엔드 | 루트 | `3000` | Express JSON API (`/api/*`), Socket.IO, 업로드 이미지 |
| 프론트엔드 | `frontend/` | `5173` | React (Vite) 화면 |

브라우저로는 **http://localhost:5173** 에 접속합니다.
`localhost:3000`에도 화면이 뜨지만, React 마이그레이션 이전의 EJS 화면입니다.

### 1. 패키지 설치

```bash
npm install
cd frontend && npm install
```

### 2. 환경 변수

**루트 `.env`** — `.env_sample`을 복사해 값을 채웁니다.

| 키 | 설명 |
|----|------|
| `MONGODB_URI` | MongoDB 연결 문자열. 경로에 **DB 이름**을 꼭 넣습니다 (예: `...mongodb.net/soldesk_moyeobom?...`). 빠지면 `test` DB에 붙습니다 |
| `SESSION_SECRET` | 세션 암호화 키 (아무 문자열) |
| `KAKAO_MAP_API`, `KAKAO_REST_API` | 카카오 JavaScript 키 / REST API 키 |
| `SEOUL_RTD_API` | 서울 열린데이터광장 실시간 도시데이터 인증키 (혼잡도 · 시드) |
| `GOOGLE_*`, `NAVER_*` | 소셜 로그인 Client ID / Secret |
| `EXCEL_PATH` | 장소 목록 엑셀 파일 경로 (`seed:places` 전용, 아래 참고) |
| `FRONTEND_URL` | `http://localhost:5173` — CORS, 소켓, 소셜 로그인 후 이동 주소 |

**`frontend/.env`** — `frontend/.env_example`을 복사합니다.

| 키 | 설명 |
|----|------|
| `VITE_API_BASE_URL` | 백엔드 주소. 기본 `http://localhost:3000` |
| `VITE_KAKAO_MAP_API` | 카카오 지도 JavaScript 키 |

> 하나의 Atlas 클러스터를 다른 프로젝트와 같이 쓴다면 **DB 이름만 다르게** 주면 됩니다.
> 대소문자만 다른 이름(`moyeobom` / `MoyeoBom`)은 Atlas가 허용하지 않으니 아예 다른 이름을 쓰세요.

### 3. 시드 데이터 (처음 한 번)

DB가 비어 있으면 메인 지도 · 장소 목록 · 혼잡도가 비어 나옵니다. **이 순서대로** 실행합니다.

```bash
npm run seed:parking   # 1) 주차장 현황 — 서울 API
npm run seed:places    # 2) 장소 121곳 + 좌표 — 엑셀 + 서울 API (주차장이 먼저 있어야 연결됨)
npm run seed:dummy     # 3) 개발용 더미 데이터 (선택)
```

- **`seed:places`** 는 서울시 주요 121장소 목록 엑셀 파일이 필요합니다. 라이선스 조건상 레포에 포함하지 않았으니
  직접 받아 `.env`의 `EXCEL_PATH`에 경로를 적어주세요 (예: `EXCEL_PATH=C:/Users/me/Downloads/서울시 주요 121장소 목록.xlsx`).
  서울 API가 좌표를 주지 않는 일부 장소(서울대공원, 홍제폭포)는 실패로 건너뜁니다.
- **`seed:dummy`** 는 회원 12명 · 모임 21개 · 실시간 제보 26개와 댓글 · 찜 · 방문 인증 · 활동 · 알림을 채웁니다.
  - 로그인: `user01@moyeobom.test` ~ `user12@moyeobom.test` / 비밀번호 `test1234`
  - 모임 날짜는 **실행한 날 기준**(지난 3주 ~ 앞으로 2주)이라, 시간이 지나 예정 모임이 줄면 다시 돌리면 됩니다.
  - 다시 돌리면 `@moyeobom.test` 회원과 그들이 만든 데이터만 지우고 새로 넣습니다. 직접 가입한 회원은 그대로 남습니다.
  - 모임 · 제보 사진은 `public/images/places`의 장소 사진을 `public/images/upload/seed_*.jpg`로 복사해 씁니다 (git 제외).
- 혼잡도(`Congestion`)는 시드가 아니라 백엔드가 켜져 있는 동안 스케줄러가 10분마다 채웁니다.

### 4. 서버 실행

터미널 두 개를 씁니다.

```bash
# 터미널 1 — 루트
npm run dev        # nodemon → http://localhost:3000

# 터미널 2
cd frontend
npm run dev        # Vite → http://localhost:5173
```

백엔드 터미널에 `MongoDB 연결 성공`이 찍히면 준비 완료입니다.

### 자주 막히는 지점

| 증상 | 확인할 것 |
|------|-----------|
| 화면은 뜨는데 "서버에 연결할 수 없습니다" | 백엔드(3000)가 꺼져 있거나 DB 연결 실패로 종료됨. 백엔드 터미널 확인 |
| `buffering timed out after 10000ms` | MongoDB 연결 안 됨. `MONGODB_URI` 주소가 맞는지, Atlas **Network Access**에 내 IP가 있는지 확인 |
| `querySrv ECONNREFUSED` | 네트워크가 SRV 조회를 막음. Atlas Connect → Drivers에서 `mongodb://` 로 시작하는 긴 형식 주소를 받아 사용 |
| Vite가 5174 등 다른 포트로 뜸 | 5173을 다른 프로세스가 쓰는 중. 그대로 쓰면 CORS·로그인이 막히니 기존 프로세스를 끄고 다시 실행 |
| 다른 프로젝트 화면이 보임 | 5173을 다른 프로젝트의 Vite가 잡고 있거나, 다른 브랜치가 체크아웃되어 있음 (`git branch`로 확인) |
| `.env` 수정이 반영 안 됨 | nodemon은 `.env` 변경을 감지하지 않음 → 터미널에 `rs` 입력. 프론트 `.env`는 Vite 재시작 필요 |
| `seed:places`에서 `"path" argument ... Received undefined` | 루트 `.env`에 `EXCEL_PATH`가 없음 |

---

## 📁 디렉터리 구조

```text
모여봄/
├── app.js               # Express 진입점, Socket.IO 바인딩
├── config/              # DB 연결, Multer, Passport 설정
├── controllers/         # 라우트별 비즈니스 로직
├── middlewares/         # 인증, 에러 처리, 유효성 검사
├── models/              # Mongoose 스키마 (12개)
├── routes/              # 라우터 정의
├── schedulers/          # 혼잡도 자동 갱신 (node-cron)
├── scripts/             # 초기 시딩용 수동 실행 스크립트 (장소, 주차장, 더미 데이터)
├── services/            # 외부 API 통신 및 DB 쿼리 로직
└── views/
    ├── error/           # 400, 404, 500
    ├── feed/            # 제보 (목록, 작성, 상세, 수정)
    ├── meeting/         # 모임 (목록, 개설, 상세, 수정)
    ├── member/          # 회원 (로그인, 가입, 마이페이지, 찜/알림, 탈퇴)
    ├── place/           # 장소 (검색 결과, 상세)
    ├── partials/        # 공통 헤더, 푸터
    └── index.ejs        # 메인 (지도, 랭킹)
```

---

## 🗂️ 흐름도 ↔ 파일 매핑

| 화면 흐름 | 담당 파일 |
|-----------|-----------|
| 메인 지도 (혼잡도 랭킹, 모임 마커) | `views/index.ejs` |
| 장소 검색 결과 / 전체 장소 / 한산한 명소 | `views/place/search_result.ejs` |
| 장소 상세 (혼잡도, 주차, 화장실, 날씨, 모임) | `views/place/place_info.ejs` |
| 모임 목록 / 모임 개설 | `views/meeting/list.ejs`, `write.ejs` |
| 모임 상세 / 참여 신청 | `views/meeting/info.ejs` |
| 제보 목록 / 제보 작성 / 제보 상세 | `views/feed/list.ejs`, `write.ejs`, `info.ejs` |
| 마이페이지 (활동 내역, 매너 점수, 뱃지) | `views/member/info.ejs` |
| 찜한 장소 / 알림 설정 | `views/member/favorites.ejs` |
| 로그인 / 회원가입 / 소셜 가입 | `views/member/login.ejs`, `join.ejs`, `social_join.ejs` |
| 회원정보 수정 / 탈퇴 | `views/member/modify.ejs`, `delete.ejs` |

---

## 🗄️ DB 컬렉션 (Models)

| Model | 용도 |
|-------|------|
| User | 계정, 프로필, 지역, 매너 점수, 알림 수신 설정 |
| Activity | 사용자 활동 이력 및 매너 점수 변동 기록 |
| Meeting | 모임 정보, 모집 상태(recruit/full/completed), 참여자 목록 |
| Feed | 실시간 지역 제보, 이미지, 추천(Like) |
| Comment | 범용 댓글 — 다형성 참조(`onModel`: Meeting/Feed/Board) |
| Board | 자유게시판 |
| Favorite | 장소 찜하기 (user + place_id 복합 유니크 인덱스) |
| VisitLog | 방문 인증 기록 (1일 1회 제한) |
| Notification | 알림 내역 (like/comment/badge/system), 읽음 여부 |
| Place | 관리 대상 장소, 좌표, 날씨 캐싱 |
| Congestion | 실시간 혼잡도, 예측 인구, 급증률(surge_pct) |
| ParkingInfo | 주차장 현황 |

---

## 📌 라우트 매핑

### 화면 렌더링 (GET)

| 경로 | 설명 | 인증 |
|------|------|------|
| `GET /` | 메인 페이지 | - |
| `GET /api/congestion` | 혼잡도 JSON API | - |
| `GET /place` | 전체 장소 리스트 | - |
| `GET /place/quiet` | 한산한 명소만 | - |
| `GET /place/search?keyword=` | 장소 검색 | - |
| `GET /place/:area_cd` | 장소 상세 | - |
| `GET /meeting/list` | 모임 목록 (필터링 지원) | - |
| `GET /meeting/write` | 모임 개설 폼 | ✓ |
| `GET /meeting/info/:id` | 모임 상세 | - |
| `GET /meeting/modify/:id` | 모임 수정 폼 | ✓ |
| `GET /feed/list` | 제보 목록 | - |
| `GET /feed/write` | 제보 작성 폼 | ✓ |
| `GET /feed/info/:id` | 제보 상세 | - |
| `GET /feed/modify/:id` | 제보 수정 폼 | ✓ |
| `GET /member/join` | 회원가입 | - |
| `GET /member/login` | 로그인 | - |
| `GET /member/social-join` | 소셜 추가 정보 입력 | - |
| `GET /member/info` | 마이페이지 | ✓ |
| `GET /member/favorites` | 찜 목록 / 알림 | ✓ |
| `GET /member/modify` | 회원정보 수정 | ✓ |
| `GET /member/delete` | 탈퇴 확인 | ✓ |
| `GET /member/check-email` | 이메일 중복 체크 API | - |
| `GET /member/logout` | 로그아웃 | - |
| `GET /auth/google` | 구글 로그인 | - |
| `GET /auth/naver` | 네이버 로그인 | - |

### 데이터 처리 (POST / PATCH / DELETE)

| 경로 | 설명 | 인증 | 비고 |
|------|------|------|------|
| `POST /member/join` | 회원가입 처리 | - | Multer (프로필) |
| `POST /member/login` | 로그인 처리 | - | Passport Local |
| `POST /member/social-join` | 소셜 가입 처리 | - | Multer (프로필) |
| `POST /member/modify` | 회원정보 수정 | ✓ | Multer (프로필) |
| `POST /member/delete` | 회원 탈퇴 | ✓ | 비밀번호 확인 |
| `POST /member/notify-settings` | 알림 설정 변경 | ✓ | |
| `PATCH /member/notifications/read` | 알림 읽음 처리 | ✓ | |
| `DELETE /member/notifications` | 알림 삭제 | ✓ | |
| `DELETE /member/notifications/read` | 읽은 알림 삭제 | ✓ | |
| `POST /meeting/write` | 모임 생성 | ✓ | Multer (이미지), Socket.IO 브로드캐스트 |
| `POST /meeting/modify/:id` | 모임 수정 | ✓ | 작성자만 |
| `POST /meeting/delete/:id` | 모임 삭제 | ✓ | 작성자만 |
| `POST /meeting/join/:id` | 모임 참가/취소 토글 | ✓ | |
| `POST /feed/write` | 제보 작성 | ✓ | Multer, Socket.IO + Notification |
| `POST /feed/modify/:id` | 제보 수정 | ✓ | 작성자만 |
| `POST /feed/delete/:id` | 제보 삭제 | ✓ | |
| `POST /feed/like/:id` | 제보 추천 | ✓ | 중복/본인 불가, Notification |
| `POST /comment/write` | 댓글 작성 | ✓ | Notification |
| `POST /comment/delete` | 댓글 삭제 | ✓ | |
| `POST /favorite/add` | 장소 찜하기 | ✓ | 중복 확인 |
| `POST /favorite/delete` | 찜 해제 | ✓ | |
| `POST /visit/verify` | 방문 인증 | ✓ | 1일 1회, 매너 점수 100점 상한 |

---

## 🎯 매너 점수 시스템

기본 50점에서 시작, 최대 100점. 모든 변동은 `Activity`에 기록됩니다.

| 점수 | 행동 |
|------|------|
| +5 | 모임 개설 |
| +2 | 모임 참가, 방문 인증, 추천 받음 |
| +1 | 제보 작성, 장소 찜하기 |
| +0.5 | 댓글 작성 |

---

## ⚡ 실시간 처리 (Socket.IO)

| 이벤트 | 발생 조건 | 대상 |
|--------|-----------|------|
| `newMeetingAlert` | 모임 생성 (현재 시간 ±1~2시간 이내) | 같은 동네 룸(`district`) |
| `newReportInDistrict` | 제보 작성 | 같은 동네 룸 |
| `newFeedAlert` | 제보 작성 | 동네 모임 참가자 + 알림 설정 켠 주민 개인 룸(`user:{id}`) |

---

## 🔄 백그라운드 스케줄러

| 스케줄러 | 주기 | 동작 |
|----------|------|------|
| `congestionScheduler.js` | 10분 (`*/10 * * * *`) | 서울시 실시간 도시데이터 API 호출 → `Congestion`, `Place` 컬렉션 갱신 |
