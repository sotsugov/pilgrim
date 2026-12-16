const CHARACTER_RULES: [RegExp, string][] = [
  [/[\u2012-\u2015]/u, "en or em dash"],
  [/[\u2018\u2019\u201C\u201D]/u, "curly quote"],
  [/\u2026/u, "ellipsis character"],
  [/\u00A0/u, "non-breaking space"],
  [/\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}]/u, "emoji or pictograph"],
];

const IZE_WORD = /\b[a-z]+iz(?:e|es|ed|er|ers|ing|ation|ations)\b/gi;
const IZE_ALLOWED =
  /^(?:re|down|over|out|under|up|mid|full)?siz|^priz|^seiz|^capsiz|^baize|^maize|^assize/i;

const AMERICAN_SPELLINGS = [
  /\b[a-z]+yz(?:e|es|ed|er|ing)\b/i,
  /\b(?:color|favor|honor|labor|rumor|odor|harbor|armor|humor|vapor|vigor|savor|flavor|endeavor|clamor|parlor|splendor|tumor)(?:s|ed|ing|ful|less|able|ite|ites|er|ers|y)?\b/i,
  /\b(?:neighbor|behavior)\w*\b/i,
  /\b(?:center|centimeter|kilometer|millimeter|fiber|theater|specter|maneuver)(?:s|ed|ing)?\b/i,
  /\b(?:somber|luster|caliber|meager|saber)\b/i,
  /\bgray(?:s|er|ish|ing)?\b/i,
  /\b(?:toward|afterward)\b/i,
  /\b(?:defense|offense|pretense)(?:s|less)?\b/i,
  /\b(?:travel|cancel|signal|label|model|level|fuel|dial)(?:ed|ing|er|ers)\b/i,
  /\bfulfill(?!ed|ing)\w*\b/i,
  /\benroll(?!ed|ing)\w*\b/i,
  /\b(?:skillful|willful|marvelous|jewelry|aluminum|gotten|pajamas|mustache|cozy|aging|sulfur)\b/i,
  /\b(?:skeptic|plow|smolder|anesthe)\w*\b/i,
  /\b(?:artifact|catalog)(?:s|ed)?\b/i,
  /\bmold(?:s|y|ed|ing)?\b/i,
  /\bhone[sd]? in\b/i,
];

const SPENT_WORDS = [
  /\bdelv(?:e|es|ed|ing)\b/i,
  /\b(?:labyrinth|journey|unravel|shard|veil|abyss)\w*\b/i,
  /\btapestr(?:y|ies)\b/i,
  /\bembark\w*\b/i,
  /\bbeckon\w*\b/i,
  /\b(?:testament|myriad|sinister|palpable|liminal|ethereal|unfathomable|kaleidoscope)\b/i,
  /\beeri(?:e|ly)\b/i,
  /\b(?:surreal|visceral)\w*\b/i,
  /\b(?:sense|feeling|mix|symphony|dance) of\b/i,
  /\bevery second counts\b/i,
  /\b(?:can't|cannot|couldn't|could not) help but\b/i,
  /\bshake the feeling\b/i,
];

const STORY_PHRASES = [
  /\b(?:seems?|almost|somehow|perhaps|slightly|cautiously|carefully|meticulously|swiftly|suddenly)\b/i,
  /\b(?:as if|both alien and familiar|foreign and intimate|time is critical|the implications are staggering|weighs heavily on)\b/i,
  /\b(?:relief washes over|frustration mounts|determination fuels)\b/i,
];

export function checkCharacters(text: string) {
  const problems: string[] = [];
  for (const [pattern, reason] of CHARACTER_RULES) {
    if (pattern.test(text)) problems.push(reason);
  }
  return problems;
}

export function checkProse(text: string, kind: "story" | "markdown") {
  const problems: string[] = [];
  if (/\.{3,}/.test(text)) {
    problems.push("ellipsis");
  }
  if (text.includes("!")) {
    problems.push("exclamation mark");
  }
  if (kind === "story") {
    for (const pattern of STORY_PHRASES) {
      const match = text.match(pattern);
      if (match) problems.push('cut "' + match[0] + '"');
    }
  }
  for (const match of text.matchAll(IZE_WORD)) {
    if (!IZE_ALLOWED.test(match[0])) {
      problems.push(`American spelling "${match[0]}"`);
    }
  }
  for (const pattern of AMERICAN_SPELLINGS) {
    const match = text.match(pattern);
    if (match) {
      problems.push(`American spelling "${match[0]}"`);
    }
  }
  for (const pattern of SPENT_WORDS) {
    const match = text.match(pattern);
    if (match) {
      problems.push(`spent word or phrase "${match[0]}"`);
    }
  }
  return problems;
}

type SceneCopy = {
  title?: string;
  description: string;
  options: { text: string; requirements: string[]; effects: string[] }[];
};

function wordCount(text: string) {
  return text.trim().split(/\s+/).length;
}

// Only the four photographs in the opening dream are memories to claim.
export function checkSceneProse(scene: SceneCopy, dream = false) {
  const problems: string[] = [];
  const { title, description, options } = scene;
  const lines = [
    title ?? "",
    description,
    ...options.map((option) => option.text),
  ];
  for (const line of lines) {
    problems.push(...checkCharacters(line), ...checkProse(line, "story"));
    if (/[*#_\x60]|\s-\s|--/.test(line)) problems.push("use plain text");
  }

  if (
    title &&
    (wordCount(title) > 4 ||
      !/^[A-Z]/.test(title) ||
      /\s[A-Z][a-z]|\b[A-Z]{2,}\b|[.!?]$/.test(title))
  ) {
    problems.push("give the title one to four words in sentence case");
  }
  const length = wordCount(description);
  if (length < 40 || length > 110) {
    problems.push("write 40 to 110 words of description");
  }
  const narration = description.replace(/(?:^|\s)'[^']*'/g, "");
  if (!/\byou(?:r|rs|rself)?\b/i.test(narration)) {
    problems.push("write in the second person");
  }
  if (narration.includes("?") || !/\.'?$/.test(description)) {
    problems.push("use statements and end on a fact");
  }
  if (/\d/.test(narration)) {
    problems.push("spell out numbers except on quoted labels and displays");
  }

  if (/\b(?:inches|yards|miles|ounces)\b/i.test(narration)) {
    problems.push("use metric units");
  }
  const choices = new Set<string>();
  for (const { text, requirements, effects } of options) {
    const count = wordCount(text);
    if (dream) {
      if (count > 40) problems.push("keep memories to 40 words");
    } else {
      if (count < 3 || count > 12 || /[.?]|[,:;]$/.test(text)) {
        problems.push(
          "give each option three to twelve words with no final punctuation",
        );
      }
      if (
        !/^[A-Z]/.test(text) ||
        /^(?:You|Your|The|A|An|I|To|As a|Decide to)\b/.test(text)
      ) {
        problems.push("start options with an imperative verb");
      }
    }
    if (choices.has(text.toLowerCase()))
      problems.push("give each option a different act");
    choices.add(text.toLowerCase());
    for (const token of [...requirements, ...effects]) {
      if (!/^[A-Z]+(?: [A-Z]+)?$/.test(token)) {
        problems.push("use one or two uppercase words for each trait or item");
      }
    }
  }
  return problems;
}
