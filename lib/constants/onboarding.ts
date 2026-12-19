export const INU_COLLEGES = [
  "인문대학",
  "자연과학대학",
  "사회과학대학",
  "글로벌정경대학",
  "공과대학",
  "정보기술대학",
  "경영대학",
  "예술체육대학",
  "사범대학",
  "도시과학대학",
  "생명과학기술대학",
  "융합자유전공대학",
  "법학부",
] as const;

export type InuCollege = (typeof INU_COLLEGES)[number];

export type PostitColorKey = "yellow" | "pink" | "mint" | "lavender" | "sky";

export interface PostitColorOption {
  key: PostitColorKey;
  label: string;
  mood: string;
  collegesLabel: string;
  bg: string;
  border: string;
  text: string;
  badgeBg: string;
}

/** 단과대학별 고유 포스트잇 색상 매핑 */
export const COLLEGE_POSTIT_COLOR_MAP: Record<string, PostitColorKey> = {
  경영대학: "yellow",
  글로벌정경대학: "yellow",
  예술체육대학: "yellow",
  인문대학: "pink",
  사범대학: "pink",
  융합자유전공대학: "pink",
  자연과학대학: "mint",
  생명과학기술대학: "mint",
  도시과학대학: "mint",
  사회과학대학: "lavender",
  법학부: "lavender",
  공과대학: "sky",
  정보기술대학: "sky",
};

export function getPostitColorByCollege(college: string): PostitColorKey {
  return COLLEGE_POSTIT_COLOR_MAP[college] ?? "yellow";
}

/** 인천대 단과대학 약칭 (앞 두 글자 + '대' 통일) */
const SHORT_COLLEGE_NAME_MAP: Record<string, string> = {
  인문대학: "인문대",
  자연과학대학: "자연대",
  사회과학대학: "사회대",
  글로벌정경대학: "글정대",
  공과대학: "공과대",
  정보기술대학: "정보대",
  경영대학: "경영대",
  예술체육대학: "예체대",
  사범대학: "사범대",
  도시과학대학: "도시대",
  생명과학기술대학: "생명대",
  융합자유전공대학: "융합대",
  법학부: "법학대",
};

export function formatShortCollegeName(college: string): string {
  if (!college) return "인천대";
  if (SHORT_COLLEGE_NAME_MAP[college]) {
    return SHORT_COLLEGE_NAME_MAP[college];
  }
  const clean = college.replace(/(대학|학부|대)$/, "");
  return `${clean.slice(0, 2)}대`;
}

export const POSTIT_COLORS: PostitColorOption[] = [
  {
    key: "yellow",
    label: "옐로우",
    mood: "경영·글정·예체",
    collegesLabel: "경영대 · 글정대 · 예체대",
    bg: "#FFF3B0",
    border: "#F3DF7A",
    text: "#5C4700",
    badgeBg: "rgba(92, 71, 0, 0.1)",
  },
  {
    key: "pink",
    label: "핑크",
    mood: "인문·사범·융합",
    collegesLabel: "인문대 · 사범대 · 융합대",
    bg: "#FFD6E0",
    border: "#F7B6C7",
    text: "#7A1C3A",
    badgeBg: "rgba(122, 28, 58, 0.1)",
  },
  {
    key: "mint",
    label: "민트",
    mood: "자연·생명·도시",
    collegesLabel: "자연대 · 생명대 · 도시대",
    bg: "#D4F5E9",
    border: "#AEE5D1",
    text: "#0F5132",
    badgeBg: "rgba(15, 81, 50, 0.1)",
  },
  {
    key: "lavender",
    label: "라벤더",
    mood: "사회·법학",
    collegesLabel: "사회대 · 법학대",
    bg: "#E9DDFF",
    border: "#D2BEFA",
    text: "#4C1D95",
    badgeBg: "rgba(76, 29, 149, 0.1)",
  },
  {
    key: "sky",
    label: "스카이",
    mood: "공과·정보",
    collegesLabel: "공과대 · 정보대",
    bg: "#D6ECFF",
    border: "#B3D8FA",
    text: "#0C4A6E",
    badgeBg: "rgba(12, 74, 110, 0.1)",
  },
];

/** 상위 카테고리 중심 취향 태그 (직접 입력도 가능) */
export const PERSONALITY_TAGS = [
  "#운동",
  "#카페",
  "#영화",
  "#산책",
  "#맛집",
  "#음악",
  "#전시회",
  "#여행",
  "#독서",
  "#게임",
  "#사진",
  "#요리",
] as const;

export const ONE_LINE_BIO_PLACEHOLDER =
  "ex) 키 178 / 학점 4.1 / 다정한 성격 / 밴드 동아리 활동중!";

export const QNA_PROMPTS = [
  {
    key: "q1",
    label: "Q1. 공강/주말 등 여가시간에 내가 주로 하는 것은?",
    placeholder: "예) 공강에 송도 카페 가거나 주말에 운동·산책하며 힐링하기",
  },
  {
    key: "q2",
    label: "Q2. 요즘 푹 빠져있는 취미나 플레이리스트는?",
    placeholder: "예) 저녁 러닝하면서 인디 밴드 노래 듣기",
  },
  {
    key: "q3",
    label: "Q3. 캠퍼스/송도에서 같이 해보고 싶은 데이트는?",
    placeholder: "예) 센트럴파크 야경 보면서 산책하고 맛있는 저녁 먹기",
  },
] as const;

export const STUDENT_YEARS = [
  "26학번",
  "25학번",
  "24학번",
  "23학번",
  "22학번",
  "21학번",
  "20학번",
  "19학번 이전",
] as const;
