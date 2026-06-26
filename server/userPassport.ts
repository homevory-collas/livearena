import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dir = dirname(fileURLToPath(import.meta.url));
const USERS_DIR = join(__dir, '..', 'database', 'users');

type PassportStatus = 'ACTIVE' | 'EXPIRED' | 'LOST' | 'CANCELLED' | 'REPLACED';

interface PassportRecord {
  // 一、基础识别信息
  passport_id: string;
  passport_no: string;
  passport_type: string;
  issuing_country: string;
  issuing_authority: string;
  // 二、持有人信息
  holder_id: string;
  full_name: string;
  native_name: string;
  gender: string;
  birth_date: string;
  nationality: string;
  // 三、证件有效期信息
  issue_date: string;
  expiry_date: string;
  valid_from: string;
  valid_to: string;
  // 四、机器可读区 MRZ
  mrz_line1: string;
  mrz_line2: string;
  mrz_line3: string;
  // 五、生物信息
  photo_url: string;
  fingerprint_hash: string;
  face_template: string;
  biometric_version: string;
  // 六、状态信息
  status: PassportStatus;
  lost_reported_at: string;
  cancel_reason: string;
  // 七、版本/换发管理
  version: number;
  replaced_by_passport_id: string;
  previous_passport_id: string;
  // 八、安全与校验字段
  chip_id: string;
  digital_signature: string;
  security_features: Record<string, unknown>;
  verification_level: string;
  // 九、审计字段
  created_at: string;
  updated_at: string;
  created_by: string;
  updated_by: string;
  source_system: string;
}

function genPassportId(): string {
  const now = new Date();
  const off = -now.getTimezoneOffset();
  const sign = off >= 0 ? '+' : '-';
  const p2 = (n: number) => String(n).padStart(2, '0');
  const p3 = (n: number) => String(n).padStart(3, '0');
  const ah = Math.floor(Math.abs(off) / 60);
  const am = Math.abs(off) % 60;
  return `${now.getFullYear()}${p2(now.getMonth() + 1)}${p2(now.getDate())}_${p2(now.getHours())}${p2(now.getMinutes())}${p2(now.getSeconds())}_${p3(now.getMilliseconds())}${sign}${p2(ah)}${p2(am)}`;
}

export function createPassportRecord(email: string): void {
  mkdirSync(USERS_DIR, { recursive: true });
  const now = new Date().toISOString();
  const record: PassportRecord = {
    passport_id: genPassportId(),
    passport_no: email,
    passport_type: '',
    issuing_country: '',
    issuing_authority: '',
    holder_id: '',
    full_name: '',
    native_name: '',
    gender: '',
    birth_date: '',
    nationality: '',
    issue_date: '',
    expiry_date: '',
    valid_from: '',
    valid_to: '',
    mrz_line1: '',
    mrz_line2: '',
    mrz_line3: '',
    photo_url: '',
    fingerprint_hash: '',
    face_template: '',
    biometric_version: '',
    status: 'ACTIVE',
    lost_reported_at: '',
    cancel_reason: '',
    version: 1,
    replaced_by_passport_id: '',
    previous_passport_id: '',
    chip_id: '',
    digital_signature: '',
    security_features: {},
    verification_level: '',
    created_at: now,
    updated_at: now,
    created_by: 'system',
    updated_by: 'system',
    source_system: '用户注册',
  };
  writeFileSync(join(USERS_DIR, `${email}.json`), JSON.stringify(record, null, 2), 'utf8');
}
