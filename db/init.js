const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const dbPath = process.env.DB_PATH || path.join(__dirname, 'jimbae.db');
const db = new Database(dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// ── 테이블 생성 ──
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT,
    phone TEXT UNIQUE,
    email TEXT,
    password TEXT,
    kakao_id TEXT,
    role TEXT DEFAULT 'client',
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS consultations (
    id TEXT PRIMARY KEY,
    user_id TEXT REFERENCES users(id),
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT,
    property_type TEXT,
    property_address TEXT,
    description TEXT,
    status TEXT DEFAULT '미확인',
    admin_memo TEXT,
    source TEXT DEFAULT 'web',
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS attorneys (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    title TEXT,
    education TEXT,
    career TEXT,
    photo_url TEXT,
    sort_order INTEGER DEFAULT 0,
    is_active INTEGER DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS cases (
    id TEXT PRIMARY KEY,
    user_id TEXT REFERENCES users(id),
    consultation_id TEXT REFERENCES consultations(id),
    attorney_id TEXT REFERENCES attorneys(id),
    case_number TEXT,
    court TEXT,
    property_type TEXT,
    property_address TEXT,
    tenant_name TEXT,
    monthly_rent INTEGER,
    deposit INTEGER,
    overdue_months INTEGER,
    status TEXT DEFAULT '상담',
    fee_amount INTEGER DEFAULT 2200000,
    fee_paid INTEGER DEFAULT 0,
    started_at TEXT,
    completed_at TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS case_timeline (
    id TEXT PRIMARY KEY,
    case_id TEXT NOT NULL REFERENCES cases(id),
    stage TEXT,
    title TEXT NOT NULL,
    description TEXT,
    date TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS case_documents (
    id TEXT PRIMARY KEY,
    case_id TEXT NOT NULL REFERENCES cases(id),
    doc_type TEXT,
    file_name TEXT,
    file_url TEXT,
    file_size INTEGER,
    uploaded_by TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS services (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    targets TEXT,
    sort_order INTEGER DEFAULT 0,
    is_active INTEGER DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS success_cases (
    id TEXT PRIMARY KEY,
    category TEXT,
    title TEXT NOT NULL,
    description TEXT,
    region TEXT,
    duration_days INTEGER,
    strategy TEXT,
    is_published INTEGER DEFAULT 1,
    published_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS faqs (
    id TEXT PRIMARY KEY,
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    sort_order INTEGER DEFAULT 0,
    is_active INTEGER DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS pricing (
    id TEXT PRIMARY KEY,
    plan_name TEXT NOT NULL,
    price INTEGER,
    includes TEXT,
    note TEXT,
    is_active INTEGER DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS site_settings (
    key TEXT PRIMARY KEY,
    value TEXT,
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS hero_settings (
    id TEXT PRIMARY KEY,
    main_copy TEXT,
    sub_copy TEXT,
    description TEXT,
    cta_text TEXT,
    bg_image_url TEXT,
    is_active INTEGER DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS payments (
    id TEXT PRIMARY KEY,
    case_id TEXT REFERENCES cases(id),
    user_id TEXT REFERENCES users(id),
    amount INTEGER,
    method TEXT,
    status TEXT DEFAULT '대기',
    paid_at TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS process_steps (
    id TEXT PRIMARY KEY,
    step_number INTEGER,
    title TEXT NOT NULL,
    description TEXT,
    legal_basis TEXT,
    sort_order INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    user_id TEXT REFERENCES users(id),
    case_id TEXT REFERENCES cases(id),
    type TEXT,
    title TEXT,
    content TEXT,
    is_sent INTEGER DEFAULT 0,
    sent_at TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );
`);

// ── 시드 데이터 ──
const uid = () => crypto.randomUUID();

// admin
const adminId = uid();
const adminPwHash = bcrypt.hashSync('admin1234', 10);
db.prepare(`INSERT OR IGNORE INTO users (id, name, phone, email, password, role) VALUES (?, ?, ?, ?, ?, ?)`)
  .run(adminId, '관리자', '010-0000-0000', 'admin@jimbae.co.kr', adminPwHash, 'admin');

// 변호사
const att1Id = uid();
const att2Id = uid();
db.prepare(`INSERT OR IGNORE INTO attorneys (id, name, title, education, career, sort_order) VALUES (?, ?, ?, ?, ?, ?)`)
  .run(att1Id, '신동운', '대표변호사', '서울대학교 법학전문대학원', '前 법무법인 율촌\n대한변호사협회 부동산법 분과위원\n임대차분쟁 전문 10년+', 1);
db.prepare(`INSERT OR IGNORE INTO attorneys (id, name, title, education, career, sort_order) VALUES (?, ?, ?, ?, ?, ?)`)
  .run(att2Id, '김치현', '파트너변호사', 'KAIST 경영공학 / 고려대 법학전문대학원', '前 삼성전자 법무팀\n부동산 데이터 분석 전문\nLegalTech 자문위원', 2);

// 서비스
const svcData = [
  [uid(), '주택임대차 명도소송', '주거용 부동산(아파트, 빌라, 오피스텔 등)의 임차인 명도 전문', '개인 임대인, 다가구 소유주, 부동산 투자자', 1],
  [uid(), '상가임대차 명도소송', '상가, 사무실 등 상업용 부동산 명도 및 권리금 분쟁 해결', '상가 건물주, 프랜차이즈 본사, 상업시설 운영자', 2],
  [uid(), '토지 명도소송', '토지 불법점유, 무단사용 토지의 인도 청구', '토지 소유자, 농지 소유자, 개발사업자', 3],
  [uid(), '특수 명도소송', '경매 낙찰 후 명도, 불법 전대차, 점유이전금지 등 특수 사안', '경매 투자자, 법인 소유주, 재개발 조합', 4],
];
const svcStmt = db.prepare(`INSERT OR IGNORE INTO services (id, title, description, targets, sort_order) VALUES (?, ?, ?, ?, ?)`);
svcData.forEach(s => svcStmt.run(...s));

// FAQ
const faqData = [
  [uid(), '명도소송은 얼마나 걸리나요?', '일반적으로 3~6개월 소요됩니다. 사안의 복잡도, 상대방 대응 여부에 따라 달라질 수 있으며, 조정/화해 시 더 빠르게 해결되기도 합니다.', 1],
  [uid(), '소송 비용은 어떻게 되나요?', '기본 수임료 220만원이며, 인지대·송달료 등 실비가 별도 발생합니다. 상담 시 정확한 견적을 안내드립니다.', 2],
  [uid(), '임차인이 연락이 안 되는데 소송이 가능한가요?', '가능합니다. 공시송달 제도를 통해 임차인 소재 불명 시에도 소송 진행이 가능합니다.', 3],
  [uid(), '내용증명을 먼저 보내야 하나요?', '법적 필수는 아니지만, 소송 전 내용증명 발송이 유리한 경우가 많습니다. 무료 상담 시 필요 여부를 판단해드립니다.', 4],
  [uid(), '상담은 무료인가요?', '네, 초기 상담은 무료입니다. 전화, 카카오톡, 방문 상담 모두 가능하며, 사건 분석 후 최적의 전략을 안내드립니다.', 5],
];
const faqStmt = db.prepare(`INSERT OR IGNORE INTO faqs (id, question, answer, sort_order) VALUES (?, ?, ?, ?)`);
faqData.forEach(f => faqStmt.run(...f));

// 성공사례
const caseData = [
  [uid(), '주택', '강남 아파트 체납 임차인 명도 성공', '월세 12개월 체납 임차인 대상 명도소송 제기, 조정 통해 2개월 내 퇴거 합의', '서울 강남구', 45, '조기 조정 전략으로 비용 절감'],
  [uid(), '주택', '빌라 불법 전대차 명도 완료', '임차인이 무단으로 제3자에게 전대, 계약해지 통보 후 명도소송으로 원상복구', '경기 수원시', 90, '계약 해지 사유 입증 + 점유이전금지 가처분'],
  [uid(), '상가', '상가 권리금 분쟁 해결', '임대차 기간 만료 후 상가 명도 + 권리금 분쟁 동시 해결', '서울 마포구', 120, '권리금 감정평가 활용, 합리적 합의 도출'],
  [uid(), '상가', '프랜차이즈 매장 명도', '가맹계약 해지 후 점포 반환 거부한 가맹점 대상 명도 완료', '부산 해운대구', 60, '가맹계약 해지 적법성 입증'],
  [uid(), '토지', '무단 점유 토지 인도 청구', '20년간 무단 점유된 농지 인도 청구 소송 승소', '충남 천안시', 150, '점유 취득시효 항변 반박'],
  [uid(), '특수', '경매 낙찰 후 기존 임차인 명도', '경매 낙찰 부동산의 대항력 없는 임차인 명도 완료', '서울 송파구', 30, '대항력 분석 + 인도명령 신청'],
];
const caseStmt = db.prepare(`INSERT OR IGNORE INTO success_cases (id, category, title, description, region, duration_days, strategy) VALUES (?, ?, ?, ?, ?, ?, ?)`);
caseData.forEach(c => caseStmt.run(...c));

// 요금
db.prepare(`INSERT OR IGNORE INTO pricing (id, plan_name, price, includes, note) VALUES (?, ?, ?, ?, ?)`)
  .run(uid(), '명도소송 기본', 2200000, '사건 분석, 내용증명 발송, 소장 작성, 법정 출석(3회), 판결문 수령, 강제집행 신청', '인지대·송달료 등 실비 별도');

// 진행절차
const stepData = [
  [uid(), 1, '무료 상담', '전화·카카오톡·방문 상담을 통해 사건을 분석하고 최적의 전략을 수립합니다.', '민사소송법 제248조', 1],
  [uid(), 2, '내용증명 발송', '임차인에게 계약해지 및 퇴거를 요구하는 내용증명을 발송합니다.', '민법 제544조(이행지체와 해제)', 2],
  [uid(), 3, '소송 진행', '소장 접수 후 법원 심리를 거쳐 판결을 받습니다. 평균 3~6개월 소요.', '민사소송법 제249조', 3],
  [uid(), 4, '강제집행', '판결 확정 후 집행관을 통해 명도를 완료합니다.', '민사집행법 제258조', 4],
];
const stepStmt = db.prepare(`INSERT OR IGNORE INTO process_steps (id, step_number, title, description, legal_basis, sort_order) VALUES (?, ?, ?, ?, ?, ?)`);
stepData.forEach(s => stepStmt.run(...s));

// 히어로 설정
db.prepare(`INSERT OR IGNORE INTO hero_settings (id, main_copy, sub_copy, description, cta_text) VALUES (?, ?, ?, ?, ?)`)
  .run(uid(), '상담은 길게, 소송은 짧게', '명도소송 전문 법률사무소', '체납 임차인 문제, 더 이상 혼자 고민하지 마세요. 10년 경력의 명도소송 전문 변호사가 신속하고 확실하게 해결해드립니다.', '무료 상담 신청');

// 사이트 설정
const settingsData = [
  ['company_name', '법무법인 짐빼'],
  ['phone', '02-1234-5678'],
  ['address', '서울특별시 강남구 테헤란로 123, 짐빼빌딩 5층'],
  ['email', 'contact@jimbae.co.kr'],
  ['kakao_channel', '@jimbae'],
  ['business_hours', '평일 09:00 - 18:00'],
];
const setStmt = db.prepare(`INSERT OR REPLACE INTO site_settings (key, value, updated_at) VALUES (?, ?, datetime('now'))`);
settingsData.forEach(s => setStmt.run(...s));

// 상담문의 가상 5건
const consultData = [
  [uid(), null, '김철수', '010-1111-2222', 'kim@example.com', '아파트', '서울 강남구 역삼동 123-45', '월세 6개월 체납 중입니다. 연락도 안 받습니다.', '미확인'],
  [uid(), null, '이영희', '010-2222-3333', 'lee@example.com', '빌라', '경기 성남시 분당구 정자동 67-8', '임차인이 계약 만료 후에도 퇴거하지 않고 있습니다.', '확인'],
  [uid(), null, '박민수', '010-3333-4444', 'park@example.com', '상가', '서울 마포구 홍대입구 34-5', '상가 임차인이 월세를 3개월째 안 내고 있습니다.', '상담완료'],
  [uid(), null, '최지영', '010-4444-5555', 'choi@example.com', '오피스텔', '서울 송파구 잠실동 89-1', '오피스텔 임차인이 불법 전대를 하고 있어요.', '미확인'],
  [uid(), null, '정현우', '010-5555-6666', 'jung@example.com', '토지', '충남 천안시 동남구 신부동 56', '20년 넘게 무단 점유된 땅을 되찾고 싶습니다.', '미확인'],
];
const conStmt = db.prepare(`INSERT OR IGNORE INTO consultations (id, user_id, name, phone, email, property_type, property_address, description, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`);
consultData.forEach(c => conStmt.run(...c));

console.log('✅ 데이터베이스 초기화 완료!');
console.log(`   DB 경로: ${dbPath}`);
db.close();
