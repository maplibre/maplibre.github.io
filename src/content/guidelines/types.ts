/** The shape of the design guidelines (src/content/designGuidelines.ts and src/content/guidelines/*). */
export type RuleLevel = 'must' | 'should' | 'avoid';

export interface GuideTable {
  title?: string;
  web?: boolean;
  head: string[];
  rows: string[][];
}

export interface GuideSection {
  id: string;
  /** Part of the guide this section belongs to (set from GROUPS below). */
  group?: string;
  title: string;
  summary: string;
  rules: { level: RuleLevel; text: string }[];
  table?: GuideTable;
  /** More tables; `web: false` ones appear only in the Markdown export (the page shows them visually). */
  tables?: GuideTable[];
}
