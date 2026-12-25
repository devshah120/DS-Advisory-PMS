import { apiClient } from './api';
import type { SubjectKind } from './reportSubject';

/**
 * Client for the Automated Client Review Pack backend — spec §66-67.
 *
 * All figures on a ReviewPack come from the app's own PerformanceEngine and
 * analysis; this module only moves that data and the AI/template-generated
 * prose to and from the API, exactly as every other `*.api.ts` module in this
 * codebase does for its own feature.
 */

export type CommentaryStatus = 'DRAFT' | 'GENERATED' | 'EDITED' | 'APPROVED' | 'FAILED';

export type MacroFormat = 'bullets' | 'paragraph';
export type MacroSentiment = 'positive' | 'negative' | 'neutral';

/** One point of the Market & Macro section: a bold lead-in and its text. */
export interface MacroHighlight {
  title: string;
  body: string;
  sentiment: MacroSentiment;
}

/** The part of the section an advisor edits. */
export interface MacroEdit {
  format: MacroFormat;
  highlights: MacroHighlight[];
}

/** The section as a pack stores it. */
export interface PackMacro extends MacroEdit {
  /** The calendar period it covers, YYYY-MM-DD. */
  from: string;
  to: string;
  source: 'curated' | 'auto_drafted';
}

/** What the editor opens on: a saved note for the period, else a draft from its market closes. */
export interface MacroPreview extends PackMacro {
  periodLabel: string;
  note: {
    /** False when the note was written for another period, so its figures need checking. */
    exact: boolean;
    periodLabel: string;
    from: string;
    to: string;
    updatedAt: string;
  } | null;
  /** The draft for exactly this period, to go back to. */
  draft: MacroHighlight[];
  snapshot: {
    from: string;
    to: string;
    moves: Array<{ code: string; label: string; start: number; end: number; source: string }>;
    /** Indicators no feed could measure. */
    missing: string[];
  };
  headlines: Array<{ title: string; publisher: string; publishedAt: string }>;
}

export interface ReviewPack {
  id: string;
  subjectType: 'CLIENT' | 'FAMILY';
  subjectId: string;
  market: string;
  periodCode: string;
  periodStart: string;
  periodEnd: string;

  benchmarkCode?: string | null;
  portfolioValue?: number | null;
  portfolioReturn?: number | null;
  benchmarkReturn?: number | null;
  difference?: number | null;

  headline?: string | null;
  portfolioCommentary?: string | null;
  /** `macro` as plain text, or all there is on a pack written before it existed. */
  macroCommentary?: string | null;
  macro?: PackMacro | null;
  positioningCommentary?: string | null;
  keyPoints: string[];

  /** Written before the figures and wording were corrected; it needs regenerating. */
  outdated?: boolean;

  dataQuality: 'HIGH' | 'MEDIUM' | 'LOW';
  warnings: string[];

  status: CommentaryStatus;
  aiProvider?: string | null;
  aiModel?: string | null;

  generatedAt?: string | null;
  approvedAt?: string | null;
  approvedBy?: string | null;
}

function subjectTypeParam(kind: SubjectKind): 'client' | 'family' {
  return kind;
}

/** Which pack: whose, and over what window. `range` (YYYY-MM-DD) goes with periodCode CUSTOM. */
export interface PackSelection {
  kind: SubjectKind;
  subjectId: string;
  periodCode: string;
  range?: { from: string; to: string };
}

const selectionParams = ({ kind, subjectId, periodCode, range }: PackSelection) => ({
  subjectType: subjectTypeParam(kind),
  subjectId,
  periodCode,
  ...range,
});

export const reviewPackApi = {
  /** Returns the stored pack when there is one; `macro` is then ignored, and has to be edited in. */
  async generate(selection: PackSelection, macro?: MacroEdit): Promise<ReviewPack> {
    const res = await apiClient
      .getClient()
      .post<ReviewPack>('/review-packs/generate', { ...selectionParams(selection), macro });
    return res.data;
  },

  async getMacro(selection: PackSelection): Promise<MacroPreview> {
    const res = await apiClient
      .getClient()
      .get<MacroPreview>('/review-packs/macro', { params: selectionParams(selection) });
    return res.data;
  },

  /** Saves the section for every pack of the period in the same book. */
  async saveMacro(selection: PackSelection, macro: MacroEdit): Promise<MacroPreview> {
    const res = await apiClient
      .getClient()
      .put<MacroPreview>('/review-packs/macro', { ...selectionParams(selection), ...macro });
    return res.data;
  },

  async get(id: string): Promise<ReviewPack> {
    const res = await apiClient.getClient().get<ReviewPack>(`/review-packs/${id}`);
    return res.data;
  },

  async editCommentary(
    id: string,
    edits: { portfolioCommentary?: string; positioningCommentary?: string; macro?: MacroEdit },
  ): Promise<ReviewPack> {
    const res = await apiClient.getClient().patch<ReviewPack>(`/review-packs/${id}/commentary`, edits);
    return res.data;
  },

  async approve(id: string): Promise<ReviewPack> {
    const res = await apiClient.getClient().post<ReviewPack>(`/review-packs/${id}/approve`);
    return res.data;
  },

  async regenerate(id: string, macro?: MacroEdit): Promise<ReviewPack> {
    const res = await apiClient.getClient().post<ReviewPack>(`/review-packs/${id}/regenerate`, { macro });
    return res.data;
  },

  /** Downloads the approved (or draft) PDF and triggers a browser save. */
  async downloadPdf(id: string, filename: string): Promise<void> {
    const res = await apiClient.getClient().get(`/review-packs/${id}/pdf`, { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};
