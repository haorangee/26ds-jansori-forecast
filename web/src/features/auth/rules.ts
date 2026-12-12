// 아이디·비밀번호 규칙 (화면과 서버가 같이 쓴다)
export const LOGIN_ID_RULE = /^[a-z0-9_]{4,20}$/;
export const PASSWORD_MIN = 8;

export function normalizeLoginId(v: string): string {
  return v.trim().toLowerCase();
}

export const NAME_MAX = 10;

export function normalizeName(v: string): string {
  return v.replace(/\s+/g, ' ').trim();
}

export function checkName(name: string): string | null {
  if (!name) return '이름을 적어 주세요';
  if (name.length > NAME_MAX) return `이름은 ${NAME_MAX}자까지 쓸 수 있어요`;
  if (/[<>{}\\/]/.test(name)) return '이름에 쓸 수 없는 글자가 있어요';
  return null;
}

export function checkLoginId(id: string): string | null {
  return LOGIN_ID_RULE.test(id) ? null : '아이디는 영문 소문자·숫자·밑줄(_)로 4~20자예요';
}

export function checkPassword(pw: string): string | null {
  if (pw.length < PASSWORD_MIN) return `비밀번호는 ${PASSWORD_MIN}자 이상이에요`;
  if (pw.length > 72) return '비밀번호가 너무 길어요';
  if (!/[a-zA-Z]/.test(pw) || !/\d/.test(pw)) return '비밀번호에 영문과 숫자를 함께 넣어 주세요';
  return null;
}
