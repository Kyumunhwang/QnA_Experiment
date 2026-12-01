/**
 * Google Apps Script 및 LocalStorage Fallback 하이브리드 API 서비스
 * 교사 보안 인증, 교사 명렬표 관리, 담당 교사 황규문 확인 도장 연동
 */

import { normalizeStudentName } from '../utils/format';

export const STORAGE_KEY_TEACHERS = 'science_eureka_teachers';
export const STORAGE_KEY_STUDENTS = 'science_eureka_students';
export const STORAGE_KEY_QUESTIONS = 'science_eureka_questions';
export const STORAGE_KEY_PORTFOLIOS = 'science_eureka_portfolios';
export const STORAGE_KEY_CONFIG = 'science_eureka_config';
export const STORAGE_KEY_MANUAL_SCORES = 'science_eureka_manual_scores';
export const STORAGE_KEY_API_URL = 'science_eureka_gas_api_url';

export const DEFAULT_CLASSES = ['M6', 'M7', 'M8', 'H9', 'H10', 'H11', 'H12'];

export const SCIENCE_CATEGORIES = [
  { id: 'physics', label: '물리 ⚡', color: 'bg-amber-100 text-amber-800' },
  { id: 'chem', label: '화학 🧪', color: 'bg-emerald-100 text-emerald-800' },
  { id: 'bio', label: '생명과학 🌱', color: 'bg-green-100 text-green-800' },
  { id: 'earth', label: '지구/우주 🌍', color: 'bg-blue-100 text-blue-800' },
  { id: 'general', label: '일상/융합 💡', color: 'bg-purple-100 text-purple-800' },
];

export const THEME_OPTIONS = [
  { id: 'emerald', name: '에메랄드 (기본)', bgGradient: 'from-eureka-600 via-teal-600 to-cyan-700', primaryHex: '#0d9488' },
  { id: 'blue', name: '스마트 블루', bgGradient: 'from-blue-600 via-indigo-600 to-sky-700', primaryHex: '#2563eb' },
  { id: 'purple', name: '창의 바이올렛', bgGradient: 'from-purple-600 via-violet-600 to-pink-700', primaryHex: '#9333ea' },
  { id: 'amber', name: '활력 오렌지', bgGradient: 'from-amber-600 via-orange-600 to-yellow-700', primaryHex: '#d97706' },
  { id: 'slate', name: '모던 차콜', bgGradient: 'from-slate-800 via-zinc-800 to-neutral-900', primaryHex: '#334155' },
];

export const DEFAULT_STUDENT_READ_ONLY_MESSAGE =
  '방학 기간 중 신규 질문 등록 및 탐구 일지 작성·수정이 일시 중단되었습니다. 기존 기록 조회는 정상적으로 이용할 수 있습니다.';

const INITIAL_MOCK_CONFIG = {
  banner_title: '일상의 사소한 호기심이 위대한 과학 발견이 됩니다!',
  banner_desc: '호기심 질문을 등록하면 선생님이 검토 후 탐구 과제로 승인합니다. 실패는 더 정확한 답을 찾아가는 최고의 디딤돌입니다!',
  theme_color: 'emerald',
  score_display_weeks: 2, // 점수 공개 및 교사 입력 허용 기간 (최장 2주)
  student_read_only: false,
  student_read_only_message: DEFAULT_STUDENT_READ_ONLY_MESSAGE,
};

export function isStudentReadOnlyConfig(config) {
  if (!config) return false;
  const raw = config.student_read_only;
  return raw === true || String(raw).trim().toLowerCase() === 'true';
}

// 초기 교사 명렬표 (보안: 클라이언트 코드에서 비밀번호 완전 제거)
const INITIAL_MOCK_TEACHERS = [
  {
    teacher_id: 'hwang',
    teacher_name: '황규문',
    role: 'superuser',
    created_at: '2026-09-23 09:00:00'
  }
];

// 초기 더미 학생 목록 제거 (구글 시트 로스터 연동 사용)
const INITIAL_MOCK_STUDENTS = [];

// 초기 더미 질문 목록 완전 제거 (실제 학생 질문만 사용)
const INITIAL_MOCK_QUESTIONS = [];

// 초기 더미 포트폴리오 완전 제거 (실제 학생 포트폴리오만 사용)
const INITIAL_MOCK_PORTFOLIOS = [];

export function getLocal(key, defaultVal) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : defaultVal;
  } catch {
    return defaultVal;
  }
}

export function setLocal(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch (e) {
    console.warn('LocalStorage 저장 오류:', e);
  }
}

// 기본 구글 시트 웹앱 배포 URL (Fallback)
export const DEFAULT_GAS_API_URL = 'https://script.google.com/macros/s/AKfycbxwvo6yoNchzD7xD3-hjKZqauDf1AKAzEAxsJbK44xiJ9McVHz1ixtHFnrjV-6-dnKqGw/exec';

// 기존에 저장된 더미 데이터 및 평문 비밀번호 캐시 클라이언트 정리 (보안 강화)
try {
  // 1. 학생 명렬표 로컬 캐시에서 비밀번호 필드 완전 제거 및 이름 정규화
  const existingStudents = localStorage.getItem(STORAGE_KEY_STUDENTS);
  if (existingStudents) {
    try {
      const sList = JSON.parse(existingStudents);
      if (Array.isArray(sList)) {
        const sanitizedStudents = sList.map(s => {
          const { password, ...rest } = s;
          return {
            ...rest,
            student_name: normalizeStudentName(rest.student_name)
          };
        });
        setLocal(STORAGE_KEY_STUDENTS, sanitizedStudents);
      }
    } catch {}
  }

  // 2. 교사 명렬표 로컬 캐시에서 비밀번호 필드 완전 제거
  const existingTeachers = localStorage.getItem(STORAGE_KEY_TEACHERS);
  if (existingTeachers) {
    try {
      const tList = JSON.parse(existingTeachers);
      if (Array.isArray(tList)) {
        const sanitizedTeachers = tList.map(t => {
          const { password, ...rest } = t;
          return rest;
        });
        setLocal(STORAGE_KEY_TEACHERS, sanitizedTeachers);
      }
    } catch {}
  }

  // 3. 더미 질문 정리
  const existingQuestions = localStorage.getItem(STORAGE_KEY_QUESTIONS);
  if (existingQuestions && (existingQuestions.includes('Q-SAMPLE-') || existingQuestions.includes('박하늘') || existingQuestions.includes('김우주'))) {
    try {
      const qList = JSON.parse(existingQuestions);
      if (Array.isArray(qList)) {
        const filtered = qList.filter(q => 
          !String(q.id).startsWith('Q-SAMPLE-') && 
          q.student_name !== '박하늘' && 
          q.student_name !== '김우주' && 
          q.student_name !== '이지구' && 
          q.student_name !== '최별이'
        );
        setLocal(STORAGE_KEY_QUESTIONS, filtered);
      } else {
        localStorage.removeItem(STORAGE_KEY_QUESTIONS);
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY_QUESTIONS);
    }
  }
} catch (e) {}

if (!localStorage.getItem(STORAGE_KEY_TEACHERS)) setLocal(STORAGE_KEY_TEACHERS, INITIAL_MOCK_TEACHERS);
if (!localStorage.getItem(STORAGE_KEY_STUDENTS)) setLocal(STORAGE_KEY_STUDENTS, INITIAL_MOCK_STUDENTS);
if (!localStorage.getItem(STORAGE_KEY_QUESTIONS)) setLocal(STORAGE_KEY_QUESTIONS, INITIAL_MOCK_QUESTIONS);
if (!localStorage.getItem(STORAGE_KEY_PORTFOLIOS)) setLocal(STORAGE_KEY_PORTFOLIOS, INITIAL_MOCK_PORTFOLIOS);
if (!localStorage.getItem(STORAGE_KEY_CONFIG)) setLocal(STORAGE_KEY_CONFIG, INITIAL_MOCK_CONFIG);

export function getGasApiUrl() {
  return localStorage.getItem(STORAGE_KEY_API_URL) || import.meta.env.VITE_GAS_API_URL || DEFAULT_GAS_API_URL;
}

export function setGasApiUrl(url) {
  if (url) {
    localStorage.setItem(STORAGE_KEY_API_URL, url.trim());
  } else {
    localStorage.removeItem(STORAGE_KEY_API_URL);
  }
}

/* ==========================================================================
   교사 보안 인증 & 교사 명렬표 (Teacher Roster) API
   ========================================================================== */

/** 1. 교사 명렬표 조회 (보안: 비밀번호 필드 제외) */
export async function getTeachers() {
  const apiUrl = getGasApiUrl();
  if (apiUrl) {
    try {
      const res = await fetch(`${apiUrl}?action=getTeachers`);
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        // 보안: 비밀번호 제거
        const sanitized = json.data.map(t => {
          const { password, ...rest } = t;
          return rest;
        });
        setLocal(STORAGE_KEY_TEACHERS, sanitized);
        return sanitized;
      }
    } catch (err) {}
  }
  return getLocal(STORAGE_KEY_TEACHERS, INITIAL_MOCK_TEACHERS);
}

/** 2. 교사 로그인 검증 (서버 검증 우선, 번들 내 평문 비밀번호 하드코딩 제거) */
export async function verifyTeacher(teacherId, password) {
  const id = String(teacherId || '').trim();
  const pw = String(password || '').trim();

  // 1. GAS 백엔드 서버 인증 검증 (Google Sheets 원본 데이터 대조)
  const apiUrl = getGasApiUrl();
  if (apiUrl) {
    try {
      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'verifyTeacher', teacher_id: id, password: pw }),
      });
      const json = await res.json();
      if (json.success && json.teacher) return json;
      if (json.error) return { success: false, error: json.error };
    } catch (err) {
      console.warn('verifyTeacher network error, falling back:', err);
    }
  }

  // 2. 환경변수 VITE_SUPERUSER_PW가 설정된 경우에만 안전 폴백 검증
  const envSuperuserPw = import.meta.env.VITE_SUPERUSER_PW;
  if (id === 'hwang' && envSuperuserPw && pw === envSuperuserPw) {
    return {
      success: true,
      teacher: { teacher_id: 'hwang', teacher_name: '황규문', role: 'superuser' }
    };
  }

  return { success: false, error: '교사 ID 또는 비밀번호가 일치하지 않습니다.' };
}

/** 3. 새 교사 등록 */
export async function addNewTeacher(teacherData) {
  const list = getLocal(STORAGE_KEY_TEACHERS, INITIAL_MOCK_TEACHERS);
  const id = String(teacherData.teacher_id || '').trim();
  if (list.some(t => t.teacher_id === id)) {
    return { success: false, error: '이미 사용 중인 교사 ID입니다.' };
  }

  const newTeacher = {
    teacher_id: id,
    password: String(teacherData.password || '1234').trim(),
    teacher_name: String(teacherData.teacher_name || '').trim(),
    role: String(teacherData.role || 'teacher').trim(),
    created_at: new Date().toISOString().replace('T', ' ').substring(0, 19),
  };

  setLocal(STORAGE_KEY_TEACHERS, [...list, newTeacher]);

  const apiUrl = getGasApiUrl();
  if (apiUrl) {
    try {
      await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'addTeacher', ...newTeacher }),
      });
    } catch (err) {}
  }

  return { success: true, message: `${newTeacher.teacher_name} 선생님이 등록되었습니다.` };
}

/** 4. 교사 정보 수정 */
export async function updateTeacher(teacherData) {
  const list = getLocal(STORAGE_KEY_TEACHERS, INITIAL_MOCK_TEACHERS);
  const id = String(teacherData.teacher_id || '').trim();
  const target = list.find(t => t.teacher_id === id);
  if (!target) return { success: false, error: '교사 정보를 찾을 수 없습니다.' };

  if (teacherData.password) target.password = String(teacherData.password).trim();
  if (teacherData.teacher_name) target.teacher_name = String(teacherData.teacher_name).trim();
  if (teacherData.role && id !== 'hwang') target.role = String(teacherData.role).trim();

  setLocal(STORAGE_KEY_TEACHERS, [...list]);

  const apiUrl = getGasApiUrl();
  if (apiUrl) {
    try {
      await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'updateTeacher', ...target, requester_id: teacherData.requester_id }),
      });
    } catch (err) {}
  }

  return { success: true, message: '교사 정보가 성공적으로 수정되었습니다.' };
}

/** 5. 교사 삭제 (hwang 제외 및 본인 계정 삭제 차단) */
export async function deleteTeacher(teacherId, requesterId) {
  if (teacherId === 'hwang') {
    return { success: false, error: '최고 관리자(hwang) 계정은 삭제할 수 없습니다.' };
  }

  if (requesterId && requesterId === teacherId) {
    return { success: false, error: '본인 계정은 직접 삭제할 수 없습니다.' };
  }

  const list = getLocal(STORAGE_KEY_TEACHERS, INITIAL_MOCK_TEACHERS);
  const filtered = list.filter(t => t.teacher_id !== teacherId);
  setLocal(STORAGE_KEY_TEACHERS, filtered);

  const apiUrl = getGasApiUrl();
  if (apiUrl) {
    try {
      await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'deleteTeacher', teacher_id: teacherId, requester_id: requesterId }),
      });
    } catch (err) {}
  }

  return { success: true, message: '교사 계정이 삭제되었습니다.' };
}

/* ==========================================================================
   학생 명렬표 (Student Roster) API
   ========================================================================== */

/** 학생 명렬표 조회 (보안: 비밀번호 필드는 클라이언트 로컬 캐시에서 완전 제외) */
export async function getStudents(forceNetwork = false) {
  const localStudents = getLocal(STORAGE_KEY_STUDENTS, INITIAL_MOCK_STUDENTS);

  const apiUrl = getGasApiUrl();
  if (apiUrl) {
    const fetchPromise = (async () => {
      try {
        const cacheBuster = forceNetwork ? `&_t=${Date.now()}` : '';
        const res = await fetch(`${apiUrl}?action=getStudents${cacheBuster}`);
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          // 보안: 비밀번호 제외 및 학생 이름 오타 정규화
          const sanitized = json.data.map(s => {
            const { password, ...rest } = s;
            return {
              ...rest,
              student_name: normalizeStudentName(rest.student_name)
            };
          });
          setLocal(STORAGE_KEY_STUDENTS, sanitized);
          return { students: sanitized, classes: json.classes || DEFAULT_CLASSES };
        }
      } catch (err) {
        console.warn('GAS getStudents failed, falling back to local storage:', err);
      }
      return null;
    })();

    // 캐시가 비어있거나 강제 네트워크 갱신 요청일 때는 네트워크를 기다림
    if (forceNetwork || !localStudents || localStudents.length === 0) {
      const netResult = await fetchPromise;
      if (netResult) return netResult;
    }
  }

  return {
    students: (localStudents || []).map(s => {
      const { password, ...rest } = s;
      return {
        ...rest,
        student_name: normalizeStudentName(rest.student_name)
      };
    }),
    classes: DEFAULT_CLASSES,
  };
}

/** 학생 로그인 비밀번호 검증 (서버 검증 우선, 클라이언트 평문 비밀번호 노출 방지) */
export async function verifyStudent(gradeClass, studentName, password) {
  const normName = normalizeStudentName(studentName);
  const inputPw = String(password || '').trim();

  // 1. GAS 백엔드 서버에서 안전 대조 검증
  const apiUrl = getGasApiUrl();
  if (apiUrl) {
    try {
      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ 
          action: 'verifyStudent', 
          grade_class: gradeClass, 
          student_name: normName, 
          password: inputPw 
        }),
      });
      const json = await res.json();
      if (json && json.success) return { success: true };
      if (json && json.error) return { success: false, error: json.error };
    } catch (err) {
      console.warn('verifyStudent network error, falling back:', err);
    }
  }

  // 2. 오프라인 폴백 (기본 1234 허용)
  if (inputPw === '1234') {
    return { success: true };
  }
  return { success: false, error: '비밀번호가 일치하지 않습니다.' };
}

/** 학생 비밀번호 변경 */
export async function changeStudentPassword(gradeClass, studentName, newPassword) {
  if (!/^\d{4}$/.test(newPassword)) return { success: false, error: '4자리 숫자여야 합니다.' };
  const apiUrl = getGasApiUrl();
  const list = getLocal(STORAGE_KEY_STUDENTS, INITIAL_MOCK_STUDENTS);
  const target = list.find(s => s.grade_class === gradeClass && s.student_name === studentName);
  if (target) {
    target.password = newPassword;
    target.updated_at = new Date().toISOString();
    setLocal(STORAGE_KEY_STUDENTS, [...list]);
  }
  if (apiUrl) {
    try {
      await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'changePassword', grade_class: gradeClass, student_name: studentName, new_password: newPassword }),
      });
      await getStudents(true);
    } catch (err) {}
  }
  return { success: true, message: '비밀번호가 성공적으로 변경되었습니다.' };
}

/** 교사의 학생 비밀번호 1234 리셋 */
export async function resetStudentPassword(gradeClass, studentName) {
  const apiUrl = getGasApiUrl();
  const list = getLocal(STORAGE_KEY_STUDENTS, INITIAL_MOCK_STUDENTS);
  const target = list.find(s => s.grade_class === gradeClass && s.student_name === studentName);
  if (target) {
    target.password = '1234';
    target.updated_at = new Date().toISOString();
    setLocal(STORAGE_KEY_STUDENTS, [...list]);
  }
  if (apiUrl) {
    try {
      await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'resetPassword', grade_class: gradeClass, student_name: studentName }),
      });
      await getStudents(true);
    } catch (err) {}
  }
  return { success: true, message: `${studentName} 학생 비밀번호가 1234로 초기화되었습니다.` };
}

/** 새 학생 추가 */
export async function addNewStudent(gradeClass, studentName) {
  const list = getLocal(STORAGE_KEY_STUDENTS, INITIAL_MOCK_STUDENTS);
  if (list.some(s => s.grade_class === gradeClass && s.student_name === studentName)) {
    return { success: false, error: '이미 존재하는 학생입니다.' };
  }
  const newRecord = { grade_class: gradeClass, student_name: studentName, password: '1234', updated_at: new Date().toISOString() };
  setLocal(STORAGE_KEY_STUDENTS, [...list, newRecord]);

  const apiUrl = getGasApiUrl();
  if (apiUrl) {
    try {
      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'addStudent', grade_class: gradeClass, student_name: studentName }),
      });
      const json = await res.json();
      await getStudents(true);
      return { success: true, message: json.message || `${studentName} 학생이 명렬표에 추가되었습니다.` };
    } catch (err) {
      console.warn('addStudent GAS error:', err);
    }
  }
  return { success: true, message: `${studentName} 학생이 명렬표에 추가되었습니다.` };
}

/** 학생 정보 수정 */
export async function updateStudent(oldClass, oldName, newClass, newName) {
  const list = getLocal(STORAGE_KEY_STUDENTS, INITIAL_MOCK_STUDENTS);
  const target = list.find(s => s.grade_class === oldClass && s.student_name === oldName);
  if (!target) return { success: false, error: '학생을 찾을 수 없습니다.' };

  target.grade_class = newClass;
  target.student_name = newName;
  target.updated_at = new Date().toISOString();
  setLocal(STORAGE_KEY_STUDENTS, [...list]);

  const apiUrl = getGasApiUrl();
  if (apiUrl) {
    try {
      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'updateStudent', old_grade_class: oldClass, old_student_name: oldName, new_grade_class: newClass, new_student_name: newName }),
      });
      const json = await res.json();
      await getStudents(true);
      return { success: true, message: json.message || '학생 정보가 수정되었습니다.' };
    } catch (err) {
      console.warn('updateStudent GAS error:', err);
    }
  }
  return { success: true, message: '학생 정보가 수정되었습니다.' };
}

/** 학생 삭제 */
export async function deleteStudent(gradeClass, studentName) {
  const list = getLocal(STORAGE_KEY_STUDENTS, INITIAL_MOCK_STUDENTS);
  const filtered = list.filter(s => !(s.grade_class === gradeClass && s.student_name === studentName));
  setLocal(STORAGE_KEY_STUDENTS, filtered);

  const apiUrl = getGasApiUrl();
  if (apiUrl) {
    try {
      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'deleteStudent', grade_class: gradeClass, student_name: studentName }),
      });
      const json = await res.json();
      await getStudents(true);
      return { success: true, message: json.message || `${studentName} 학생이 삭제되었습니다.` };
    } catch (err) {
      console.warn('deleteStudent GAS error:', err);
    }
  }
  return { success: true, message: `${studentName} 학생이 삭제되었습니다.` };
}

/** 1년 주기 학년 일괄 진급 (M6->M7, M7->M8, M8->H9, H9->H10, H10->H11, H11->H12, H12는 alumni 졸업생 클래스 보관) */
export async function promoteStudents() {
  const GRADE_MAP = {
    'M6': 'M7',
    'M7': 'M8',
    'M8': 'H9',
    'H9': 'H10',
    'H10': 'H11',
    'H11': 'H12',
    'H12': 'alumni'
  };

  const apiUrl = getGasApiUrl();
  if (apiUrl) {
    try {
      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'promoteStudents' }),
      });
      const json = await res.json();
      if (json.success) {
        await getStudents(true);
        return {
          success: true,
          message: json.message || '학년 진급 처리가 완료되었습니다.',
          promotedCount: json.promotedCount,
          graduatedCount: json.graduatedCount,
        };
      }
    } catch (err) {
      console.warn('GAS promoteStudents error, executing local fallback:', err);
    }
  }

  // 로컬 Fallback 실행
  const list = getLocal(STORAGE_KEY_STUDENTS, INITIAL_MOCK_STUDENTS);
  let promotedCount = 0;
  let graduatedCount = 0;

  const updatedList = [];
  for (const s of list) {
    const curClass = String(s.grade_class || '').trim();
    if (curClass === 'alumni') {
      // 이미 졸업생인 학생은 그대로 alumni 유지
      updatedList.push(s);
      continue;
    }
    if (curClass === 'H12') {
      graduatedCount++;
      updatedList.push({
        ...s,
        grade_class: 'alumni',
        updated_at: new Date().toISOString(),
      });
      continue;
    }
    const nextClass = GRADE_MAP[curClass] || curClass;
    if (nextClass !== curClass) {
      promotedCount++;
    }
    updatedList.push({
      ...s,
      grade_class: nextClass,
      updated_at: new Date().toISOString(),
    });
  }

  setLocal(STORAGE_KEY_STUDENTS, updatedList);

  return {
    success: true,
    message: `총 ${promotedCount}명 진급 완료, ${graduatedCount}명(H12)이 졸업생(alumni) 클래스로 안전하게 보관되었습니다.`,
    promotedCount,
    graduatedCount,
  };
}

/* ==========================================================================
   질문 & 포트폴리오 & 홈 설정 API
   ========================================================================== */

/** 질문 목록 조회 (Stale-While-Revalidate: 로컬 캐시 즉각 반환 0.01초 + 백그라운드 갱신) */
export async function getQuestions(forceNetwork = false) {
  const localData = getLocal(STORAGE_KEY_QUESTIONS, []);

  const apiUrl = getGasApiUrl();
  if (apiUrl) {
    const fetchPromise = (async () => {
      try {
        const res = await fetch(`${apiUrl}?action=getQuestions`, { method: 'GET' });
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          setLocal(STORAGE_KEY_QUESTIONS, json.data);
          return json.data;
        }
      } catch (err) {}
      return null;
    })();

    // 캐시가 비어있거나 강제 네트워크 요청인 경우 네트워크 응답을 대기
    if (forceNetwork || !localData || localData.length === 0) {
      const netData = await fetchPromise;
      if (netData) return netData;
    }
  }

  return localData;
}

/** 질문 등록 (Optimistic Update: 로컬 즉시 반영 0.05초, GAS 백그라운드 비동기 동기화) */
export async function addQuestion(questionData) {
  const currentConfig = getLocal(STORAGE_KEY_CONFIG, INITIAL_MOCK_CONFIG);
  if (!questionData?.is_teacher_action && isStudentReadOnlyConfig(currentConfig)) {
    throw new Error(currentConfig.student_read_only_message || DEFAULT_STUDENT_READ_ONLY_MESSAGE);
  }

  const newQuestion = {
    id: 'Q-' + Date.now(),
    grade_class: questionData.grade_class || '',
    student_name: questionData.student_name || '익명 학생',
    category: questionData.category || '일상/융합 💡',
    ui_type: questionData.ui_type || 'A',
    content: typeof questionData.content === 'object' ? JSON.stringify(questionData.content) : String(questionData.content),
    created_at: new Date().toISOString().replace('T', ' ').substring(0, 19),
    is_selected: false,
    status: 'pending',
    teacher_feedback: '',
  };

  const currentList = getLocal(STORAGE_KEY_QUESTIONS, []);
  setLocal(STORAGE_KEY_QUESTIONS, [newQuestion, ...currentList]);

  const apiUrl = getGasApiUrl();
  if (apiUrl) {
    // GAS 웹앱에는 백그라운드로 비동기 전송하여 사용자 UI 블로킹 해제
    fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'addQuestion', ...newQuestion }),
    }).catch(err => {
      console.warn('GAS addQuestion background sync failed:', err);
    });
  }
  return newQuestion;
}

/** 질문 승인/반려 상태 및 피드백 갱신 */
export async function updateQuestionStatus(questionId, status, teacherFeedback) {
  const list = getLocal(STORAGE_KEY_QUESTIONS, []);
  const target = list.find(q => q.id === questionId);
  const isSelected = status === 'approved';

  if (target) {
    target.status = status;
    target.is_selected = isSelected;
    target.teacher_feedback = teacherFeedback !== undefined ? teacherFeedback : target.teacher_feedback;
    setLocal(STORAGE_KEY_QUESTIONS, [...list]);
  }

  const apiUrl = getGasApiUrl();
  if (apiUrl) {
    try {
      await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'updateQuestionStatus', question_id: questionId, status, teacher_feedback: teacherFeedback }),
      });
    } catch (err) {}
  }
  return target;
}

/** 학생 이름 매칭 (괄호 영문명 등 포용 매칭: '이주호(Juho)' vs '이주호') */
export function matchesStudentName(nameA, nameB) {
  if (!nameA || !nameB) return false;
  const sA = normalizeStudentName(String(nameA).trim());
  const sB = normalizeStudentName(String(nameB).trim());
  if (sA === sB) return true;
  const baseA = sA.replace(/\(.*?\)/g, '').trim();
  const baseB = sB.replace(/\(.*?\)/g, '').trim();
  return baseA === baseB || sA.includes(baseB) || sB.includes(baseA);
}

/** 포트폴리오 데이터 정규화 및 피드백 JSON 브릿지 파싱 */
function normalizePortfolioRecord(p) {
  if (!p) return p;
  const item = { ...p };

  // teacher_comment 필드에 단계별 피드백 JSON이 직렬화되어 있는 경우 자동 파싱
  if (typeof item.teacher_comment === 'string' && item.teacher_comment.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(item.teacher_comment);
      if (parsed && typeof parsed === 'object') {
        if (parsed.step1_status && (!item.step1_status || item.step1_status === 'writing')) item.step1_status = parsed.step1_status;
        if (parsed.step1_feedback && !item.step1_feedback) item.step1_feedback = parsed.step1_feedback;
        if (parsed.step2_status && (!item.step2_status || item.step2_status === 'writing')) item.step2_status = parsed.step2_status;
        if (parsed.step2_feedback && !item.step2_feedback) item.step2_feedback = parsed.step2_feedback;
        if (parsed.step3_status && (!item.step3_status || item.step3_status === 'writing')) item.step3_status = parsed.step3_status;
        if (parsed.step3_feedback && !item.step3_feedback) item.step3_feedback = parsed.step3_feedback;
        if (parsed.step4_status && (!item.step4_status || item.step4_status === 'writing')) item.step4_status = parsed.step4_status;
        if (parsed.step4_feedback && !item.step4_feedback) item.step4_feedback = parsed.step4_feedback;
        if (parsed.final_comment !== undefined) item.teacher_comment = parsed.final_comment;
      }
    } catch (e) {}
  }

  return item;
}

/** 포트폴리오 목록 조회 (Stale-While-Revalidate: 로컬 캐시 즉시 반환 0.01초 + 백그라운드 갱신) */
export async function getPortfolios(studentName, questionId, forceNetwork = false) {
  const localList = getLocal(STORAGE_KEY_PORTFOLIOS, INITIAL_MOCK_PORTFOLIOS).map(normalizePortfolioRecord);
  let mergedList = [...localList];

  const apiUrl = getGasApiUrl();
  if (apiUrl) {
    const fetchPromise = (async () => {
      try {
        const query = questionId
          ? `${apiUrl}?action=getPortfolios&question_id=${encodeURIComponent(questionId)}`
          : `${apiUrl}?action=getPortfolios`;
        const res = await fetch(query);
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          const gasData = json.data.map(normalizePortfolioRecord);
          // GAS 데이터와 로컬 데이터 안전 병합 (로컬의 최신 피드백 보존)
          gasData.forEach((gasItem) => {
            const localIdx = mergedList.findIndex((p) => p.id === gasItem.id || (p.question_id === gasItem.question_id && matchesStudentName(p.student_name, gasItem.student_name)));
            if (localIdx >= 0) {
              const localItem = mergedList[localIdx];
              mergedList[localIdx] = {
                ...gasItem,
                step1_status: gasItem.step1_status || localItem.step1_status || 'writing',
                step1_feedback: gasItem.step1_feedback || localItem.step1_feedback || '',
                step2_status: gasItem.step2_status || localItem.step2_status || 'writing',
                step2_feedback: gasItem.step2_feedback || localItem.step2_feedback || '',
                step3_status: gasItem.step3_status || localItem.step3_status || 'writing',
                step3_feedback: gasItem.step3_feedback || localItem.step3_feedback || '',
                step4_status: gasItem.step4_status || localItem.step4_status || 'writing',
                step4_feedback: gasItem.step4_feedback || localItem.step4_feedback || '',
                step1_research: gasItem.step1_research || localItem.step1_research || '',
                step2_experiment: gasItem.step2_experiment || localItem.step2_experiment || '',
                step3_failure_lesson: gasItem.step3_failure_lesson || localItem.step3_failure_lesson || '',
                step3_revised_hypothesis: gasItem.step3_revised_hypothesis || localItem.step3_revised_hypothesis || '',
                step4_conclusion: gasItem.step4_conclusion || localItem.step4_conclusion || '',
              };
            } else {
              mergedList.push(gasItem);
            }
          });
          setLocal(STORAGE_KEY_PORTFOLIOS, mergedList);
          return mergedList;
        }
      } catch (err) {}
      return null;
    })();

    // 캐시가 비어있거나 강제 네트워크 갱신 요청일 때는 네트워크를 기다림
    if (forceNetwork || !localList || localList.length === 0) {
      const netResult = await fetchPromise;
      if (netResult) mergedList = netResult;
    }
  }

  return mergedList.filter(item => {
    let match = true;
    if (studentName && !matchesStudentName(item.student_name, studentName)) match = false;
    if (questionId && String(item.question_id).trim() !== String(questionId).trim()) match = false;
    return match;
  });
}

/** 포트폴리오 저장 */
export async function savePortfolio(portfolioData) {
  const currentConfig = getLocal(STORAGE_KEY_CONFIG, INITIAL_MOCK_CONFIG);
  if (!portfolioData?.is_teacher_action && isStudentReadOnlyConfig(currentConfig)) {
    throw new Error(currentConfig.student_read_only_message || DEFAULT_STUDENT_READ_ONLY_MESSAGE);
  }

  const list = getLocal(STORAGE_KEY_PORTFOLIOS, []).map(normalizePortfolioRecord);
  const now = new Date().toISOString().replace('T', ' ').substring(0, 19);

  let targetId = portfolioData.id;
  let existingIndex = -1;

  if (targetId) {
    existingIndex = list.findIndex(p => p.id === targetId);
  } else if (portfolioData.question_id && portfolioData.student_name) {
    existingIndex = list.findIndex(
      p => String(p.question_id).trim() === String(portfolioData.question_id).trim() && matchesStudentName(p.student_name, portfolioData.student_name)
    );
  }

  const existing = existingIndex >= 0 ? list[existingIndex] : {};

  // 학생의 기존 작성 내용이 빈 문자열("")로 우발적 삭제되지 않도록 보존 (Never overwrite with blank)
  const safeStep1Research = (portfolioData.step1_research && portfolioData.step1_research.trim() !== '')
    ? portfolioData.step1_research
    : (existing.step1_research || '');
  const safeStep2Experiment = (portfolioData.step2_experiment && portfolioData.step2_experiment.trim() !== '')
    ? portfolioData.step2_experiment
    : (existing.step2_experiment || '');
  const safeStep3Lesson = (portfolioData.step3_failure_lesson && portfolioData.step3_failure_lesson.trim() !== '')
    ? portfolioData.step3_failure_lesson
    : (existing.step3_failure_lesson || '');
  const safeStep3Revised = (portfolioData.step3_revised_hypothesis && portfolioData.step3_revised_hypothesis.trim() !== '')
    ? portfolioData.step3_revised_hypothesis
    : (existing.step3_revised_hypothesis || '');
  const safeStep4Conclusion = (portfolioData.step4_conclusion && portfolioData.step4_conclusion.trim() !== '')
    ? portfolioData.step4_conclusion
    : (existing.step4_conclusion || '');

  // 교사 피드백 코멘트도 우발적 삭제 방지
  const safeStep1Feedback = (portfolioData.step1_feedback && portfolioData.step1_feedback.trim() !== '')
    ? portfolioData.step1_feedback
    : (existing.step1_feedback || '');
  const safeStep2Feedback = (portfolioData.step2_feedback && portfolioData.step2_feedback.trim() !== '')
    ? portfolioData.step2_feedback
    : (existing.step2_feedback || '');
  const safeStep3Feedback = (portfolioData.step3_feedback && portfolioData.step3_feedback.trim() !== '')
    ? portfolioData.step3_feedback
    : (existing.step3_feedback || '');
  const safeStep4Feedback = (portfolioData.step4_feedback && portfolioData.step4_feedback.trim() !== '')
    ? portfolioData.step4_feedback
    : (existing.step4_feedback || '');

  const savedRecord = {
    id: existing.id || (targetId || ('PF-' + Date.now())),
    question_id: portfolioData.question_id || existing.question_id || '',
    student_name: portfolioData.student_name || existing.student_name || '',
    grade_class: portfolioData.grade_class || existing.grade_class || '',
    step1_research: safeStep1Research,
    step2_experiment: safeStep2Experiment,
    step3_failure_lesson: safeStep3Lesson,
    step3_revised_hypothesis: safeStep3Revised,
    step4_conclusion: safeStep4Conclusion,
    
    // 단계별 교사 승인 및 피드백 상태
    step1_status: portfolioData.step1_status !== undefined ? portfolioData.step1_status : (existing.step1_status || 'writing'),
    step1_feedback: safeStep1Feedback,
    step2_status: portfolioData.step2_status !== undefined ? portfolioData.step2_status : (existing.step2_status || 'writing'),
    step2_feedback: safeStep2Feedback,
    step3_status: portfolioData.step3_status !== undefined ? portfolioData.step3_status : (existing.step3_status || 'writing'),
    step3_feedback: safeStep3Feedback,
    step4_status: portfolioData.step4_status !== undefined ? portfolioData.step4_status : (existing.step4_status || 'writing'),
    step4_feedback: safeStep4Feedback,

    last_updated: now,
    is_reviewed: existing.is_reviewed !== undefined ? existing.is_reviewed : false,
    teacher_comment: existing.teacher_comment || '',
    reviewed_by: existing.reviewed_by || '황규문',
  };

  if (existingIndex >= 0) list[existingIndex] = savedRecord;
  else list.unshift(savedRecord);
  setLocal(STORAGE_KEY_PORTFOLIOS, list);

  const apiUrl = getGasApiUrl();
  if (apiUrl) {
    try {
      await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'savePortfolio', ...savedRecord }),
      });
    } catch (err) {}
  }
  return savedRecord;
}

/** 탐구 일지 각 단계별 교사 승인 또는 보류 처리 */
export async function savePortfolioStepApproval(portfolioId, stepNum, status, feedback = '') {
  const list = getLocal(STORAGE_KEY_PORTFOLIOS, []).map(normalizePortfolioRecord);
  const target = list.find(p => p.id === portfolioId);
  if (target) {
    target[`step${stepNum}_status`] = status; // 'approved' | 'held' | 'submitted' | 'writing'
    if (feedback !== undefined && feedback !== null) {
      target[`step${stepNum}_feedback`] = feedback;
    }
    target.last_updated = new Date().toISOString().replace('T', ' ').substring(0, 19);
    setLocal(STORAGE_KEY_PORTFOLIOS, [...list]);
  }

  const apiUrl = getGasApiUrl();
  if (apiUrl && target) {
    try {
      // 1. 신규 GAS 단계 승인 전용 액션 시도
      await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'savePortfolioStepApproval',
          id: portfolioId,
          step_num: stepNum,
          status,
          feedback: target[`step${stepNum}_feedback`] || feedback,
        }),
      });

      // 2. 현재 배포된 GAS와의 100% 즉시 클라우드 호환을 위해 teacher_comment에 JSON 백업 동기화
      const commentPayload = {
        step1_status: target.step1_status,
        step1_feedback: target.step1_feedback,
        step2_status: target.step2_status,
        step2_feedback: target.step2_feedback,
        step3_status: target.step3_status,
        step3_feedback: target.step3_feedback,
        step4_status: target.step4_status,
        step4_feedback: target.step4_feedback,
        final_comment: target.final_teacher_comment || (typeof target.teacher_comment === 'string' && !target.teacher_comment.startsWith('{') ? target.teacher_comment : ''),
      };

      await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'reviewPortfolio',
          id: portfolioId,
          is_reviewed: Boolean(target.is_reviewed),
          teacher_comment: JSON.stringify(commentPayload),
          reviewed_by: target.reviewed_by || '황규문',
        }),
      });

      // 3. GAS 호환 보장을 위해 savePortfolio 전체 갱신도 전송
      await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'savePortfolio', ...target, is_teacher_action: true }),
      });
    } catch (err) {
      console.warn('savePortfolioStepApproval GAS error:', err);
    }
  }
  return target;
}

/** 교사 확인 도장 및 코멘트 부여 (기본 담당 교사: 황규문) */
export async function reviewPortfolio(portfolioId, isReviewed, teacherComment, reviewedBy = '황규문') {
  const list = getLocal(STORAGE_KEY_PORTFOLIOS, []);
  const target = list.find(p => p.id === portfolioId);
  if (target) {
    target.is_reviewed = isReviewed;
    target.teacher_comment = teacherComment || '';
    target.reviewed_by = reviewedBy;
    setLocal(STORAGE_KEY_PORTFOLIOS, [...list]);
  }

  const apiUrl = getGasApiUrl();
  if (apiUrl) {
    try {
      await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'reviewPortfolio',
          id: portfolioId,
          is_reviewed: isReviewed,
          teacher_comment: teacherComment,
          reviewed_by: reviewedBy
        }),
      });
    } catch (err) {}
  }
  return target;
}

/** 홈 설정 조회 및 저장 (구버전 GAS 호환 + 저장 직후 레이스 컨디션 방지) */
let configSaveSeq = 0;
let lastConfigSavedAt = 0;
let isConfigSaving = false;

function normalizeLocalConfig(rawConfig) {
  const merged = {
    ...INITIAL_MOCK_CONFIG,
    ...(rawConfig || {}),
  };
  const rawTheme = String(merged.theme_color || 'emerald');
  const hasThemeMarker = /__ro$/.test(rawTheme);
  merged.theme_color = rawTheme.replace(/__ro$/, '') || 'emerald';
  const hasExplicit =
    rawConfig &&
    Object.prototype.hasOwnProperty.call(rawConfig, 'student_read_only') &&
    rawConfig.student_read_only !== '' &&
    rawConfig.student_read_only !== undefined;
  merged.student_read_only = hasExplicit
    ? isStudentReadOnlyConfig(rawConfig)
    : hasThemeMarker;
  if (!merged.student_read_only_message) {
    merged.student_read_only_message = DEFAULT_STUDENT_READ_ONLY_MESSAGE;
  }
  return merged;
}

export async function getAppConfig() {
  const prevLocal = normalizeLocalConfig(getLocal(STORAGE_KEY_CONFIG, INITIAL_MOCK_CONFIG));

  // 저장 직후(5초 이내) 또는 저장 진행 중에는 이전 GAS 캐시 응답으로 덮어쓰지 않음
  if (isConfigSaving || Date.now() - lastConfigSavedAt < 5000) {
    return prevLocal;
  }

  const apiUrl = getGasApiUrl();
  const seqBeforeFetch = configSaveSeq;
  if (apiUrl) {
    try {
      const res = await fetch(`${apiUrl}?action=getConfig`);
      const json = await res.json();
      // 네트워크 요청 중 새 저장이 발생했다면 오래된 응답 무시
      if (seqBeforeFetch !== configSaveSeq || isConfigSaving) {
        return normalizeLocalConfig(getLocal(STORAGE_KEY_CONFIG, INITIAL_MOCK_CONFIG));
      }
      if (json.success && json.data) {
        const remote = json.data;
        const rawTheme = String(remote.theme_color || prevLocal.theme_color || 'emerald');
        const hasThemeMarker = /__ro$/.test(rawTheme);
        const cleanTheme = rawTheme.replace(/__ro$/, '') || 'emerald';
        const hasExplicitReadOnly =
          Object.prototype.hasOwnProperty.call(remote, 'student_read_only') &&
          remote.student_read_only !== '' &&
          remote.student_read_only !== undefined;

        let resolvedReadOnly = prevLocal.student_read_only;
        if (hasExplicitReadOnly) {
          resolvedReadOnly = isStudentReadOnlyConfig(remote);
        } else if (remote.theme_color !== undefined && remote.theme_color !== '') {
          // 구버전 GAS(theme_color만 저장) 환경에서도 theme_color 마커(__ro)로 상태 동기화
          resolvedReadOnly = hasThemeMarker;
        }

        const merged = {
          ...INITIAL_MOCK_CONFIG,
          ...prevLocal,
          ...remote,
          theme_color: cleanTheme,
          student_read_only: resolvedReadOnly,
        };
        if (!merged.student_read_only_message) {
          merged.student_read_only_message = DEFAULT_STUDENT_READ_ONLY_MESSAGE;
        }
        setLocal(STORAGE_KEY_CONFIG, merged);
        return merged;
      }
    } catch (err) {}
  }
  return prevLocal;
}

export async function saveAppConfig(newConfig) {
  configSaveSeq += 1;
  lastConfigSavedAt = Date.now();
  isConfigSaving = true;

  const prev = normalizeLocalConfig(getLocal(STORAGE_KEY_CONFIG, INITIAL_MOCK_CONFIG));
  const merged = normalizeLocalConfig({
    ...prev,
    ...newConfig,
    student_read_only:
      newConfig.student_read_only !== undefined
        ? isStudentReadOnlyConfig(newConfig)
        : prev.student_read_only,
  });
  setLocal(STORAGE_KEY_CONFIG, merged);

  const apiUrl = getGasApiUrl();
  if (apiUrl) {
    try {
      const wireTheme = merged.student_read_only
        ? `${merged.theme_color}__ro`
        : merged.theme_color;
      await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'saveConfig',
          ...merged,
          theme_color: wireTheme,
          student_read_only: merged.student_read_only ? 'true' : 'false',
        }),
      });
    } catch (err) {
      console.warn('saveAppConfig GAS sync error:', err);
    } finally {
      lastConfigSavedAt = Date.now();
      isConfigSaving = false;
    }
  } else {
    isConfigSaving = false;
  }
  return merged;
}

/** 질문 승인 토글 (기존 호환) */
export async function toggleSelectQuestion(questionId, isSelected) {
  const list = getLocal(STORAGE_KEY_QUESTIONS, []);
  const target = list.find(q => q.id === questionId);
  const nextStatus = isSelected !== undefined ? (isSelected ? 'approved' : 'pending') : (target?.is_selected ? 'pending' : 'approved');
  return await updateQuestionStatus(questionId, nextStatus);
}

/* ==========================================================================
   교사 수동 점수 수정 (Manual Score Override) API
   ========================================================================== */

/** 교사가 수정한 점수 목록 조회 */
export async function getManualScores() {
  const apiUrl = getGasApiUrl();
  if (apiUrl) {
    try {
      const res = await fetch(`${apiUrl}?action=getManualScores`);
      const json = await res.json();
      if (json.success && json.data) {
        setLocal(STORAGE_KEY_MANUAL_SCORES, json.data);
        return json.data;
      }
    } catch (err) {}
  }
  return getLocal(STORAGE_KEY_MANUAL_SCORES, {});
}

/** 교사의 학생 주간 점수 수정 및 저장 */
export async function saveManualScore({ studentName, weekKey, score, memo = '', teacherName = '교사' }) {
  const currentScores = getLocal(STORAGE_KEY_MANUAL_SCORES, {});
  const scoreKey = `${studentName}_${weekKey}`;

  const updatedRecord = {
    student_name: studentName,
    week_key: weekKey,
    score: Number(score),
    memo: memo.trim(),
    updated_at: new Date().toISOString().replace('T', ' ').substring(0, 19),
    updated_by: teacherName,
  };

  const newScores = {
    ...currentScores,
    [scoreKey]: updatedRecord,
  };

  setLocal(STORAGE_KEY_MANUAL_SCORES, newScores);

  const apiUrl = getGasApiUrl();
  if (apiUrl) {
    try {
      await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'saveManualScore', ...updatedRecord }),
      });
    } catch (err) {}
  }

  return { success: true, record: updatedRecord, allScores: newScores };
}

/** 교사의 수동 점수 수정 취소 (시스템 자동 계산 점수로 복원) */
export async function deleteManualScore(studentName, weekKey) {
  const currentScores = getLocal(STORAGE_KEY_MANUAL_SCORES, {});
  const scoreKey = `${studentName}_${weekKey}`;

  if (currentScores[scoreKey]) {
    delete currentScores[scoreKey];
    setLocal(STORAGE_KEY_MANUAL_SCORES, { ...currentScores });
  }

  const apiUrl = getGasApiUrl();
  if (apiUrl) {
    try {
      await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'deleteManualScore', student_name: studentName, week_key: weekKey }),
      });
    } catch (err) {}
  }

  return { success: true, allScores: currentScores };
}
