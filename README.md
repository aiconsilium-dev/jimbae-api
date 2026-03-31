# 짐빼 백엔드 API

명도소송 전문 법률서비스 백엔드 API 서버

## 기술 스택

- Node.js + Express
- SQLite3 (better-sqlite3)
- JWT 인증
- CORS 허용

## 설치 및 실행

```bash
npm install
cp .env.example .env
# .env 파일에서 JWT_SECRET 변경
node db/init.js
node server.js
```

서버가 `http://localhost:3000`에서 시작됩니다.

## API 엔드포인트

### Public (인증 불필요)

| Method | URL | 설명 |
|--------|-----|------|
| POST | /api/consultations | 상담문의 접수 |
| GET | /api/content/services | 서비스 목록 |
| GET | /api/content/faqs | FAQ 목록 |
| GET | /api/content/cases | 성공사례 목록 |
| GET | /api/content/attorneys | 변호사 목록 |
| GET | /api/content/pricing | 요금 |
| GET | /api/content/hero | 히어로 설정 |
| GET | /api/content/process | 진행절차 |
| GET | /api/settings | 사이트 설정 |

### User (JWT 필요)

| Method | URL | 설명 |
|--------|-----|------|
| GET | /api/my/cases | 내 사건 목록 |
| GET | /api/my/cases/:id | 사건 상세 |
| GET | /api/my/cases/:id/timeline | 타임라인 |
| GET | /api/my/cases/:id/documents | 서류 |

### Admin (JWT + role=admin)

| Method | URL | 설명 |
|--------|-----|------|
| POST | /api/auth/login | 로그인 |
| GET | /api/admin/dashboard | 대시보드 KPI |
| GET | /api/admin/consultations | 상담문의 리스트 |
| PUT | /api/admin/consultations/:id | 상태 변경/메모 |
| GET | /api/admin/cases | 수임 사건 리스트 |
| POST | /api/admin/cases | 수임 등록 |
| PUT | /api/admin/cases/:id | 사건 수정 |
| POST | /api/admin/cases/:id/timeline | 타임라인 추가 |
| POST | /api/admin/cases/:id/documents | 서류 업로드 |
| PUT | /api/admin/content/:type/:id | 콘텐츠 수정 |
| POST | /api/admin/content/:type | 콘텐츠 추가 |
| DELETE | /api/admin/content/:type/:id | 콘텐츠 삭제 |
| PUT | /api/admin/hero | 히어로 수정 |
| PUT | /api/admin/settings | 사이트 설정 수정 |

## 관리자 로그인

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"phone": "010-0000-0000", "password": "admin1234"}'
```

응답에서 받은 JWT 토큰을 `Authorization: Bearer <token>` 헤더에 포함하여 인증 API 호출.

## 시드 데이터

- 관리자: 010-0000-0000 / admin1234
- 변호사 2명, 서비스 4종, FAQ 5개, 성공사례 6건
- 요금 1건, 진행절차 4단계, 히어로/사이트 설정
- 가상 상담문의 5건
