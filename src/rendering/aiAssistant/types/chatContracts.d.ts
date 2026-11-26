export type ChatMode = "normal_chat" | "deep_research";
export type DeepResearchEngine = "fundamental" | "macro" | "technical";
export type AnalysisPeriod = "short_term" | "mid_term" | "long_term";
export type DRTimeframe = "M1" | "M5" | "M15" | "M30" | "H1" | "H4" | "D1";
export type DRInstrument =
  | "XAU/USD"
  | "EUR/USD"
  | "GBP/USD"
  | "GBP/JPY"
  | "EUR/JPY"
  | "USD/CAD";

export interface AnalysisOptionsResponse {
  instruments: DRInstrument[];
  analysis_periods: Array<{ value: AnalysisPeriod; label: string }>;
  timeframes: DRTimeframe[];
  engines: {
    fundamental: { requires: ["pair", "analysis_period"] };
    macro: { requires: ["pair", "analysis_period"]; supports_all_pairs: true };
    technical: { requires: ["pair", "timeframe"] };
  };
}

export interface ChatRequestPayload {
  message: string;
  id?: string | null;
  chat_mode?: ChatMode;
  stream?: boolean;
  pair?: string;
  timeframe?: string;
  deep_research_type?: DeepResearchEngine;
  analysis_period?: AnalysisPeriod;
  image_base64?: string | null;
  image_url?: string | null;
  response_format?: string | null;
  format?: string | null;
  analysis_type?: string | null;
  is_deep_analysis?: boolean;
}

export interface ChatResponsePayload {
  status: "success";
  user_id: string;
  id: string;
  available_credits: number | null;
  credits_used: number | null;
  created_at?: string;
  time?: string;
  response: {
    text: string;
    short_response: null;
    full_report: null;
    chat_mode: ChatMode;
    query_type?: string;
    response_format?: string;
    symbols?: string[];
    follow_up_questions?: string[];
    cta_buttons?: Array<{ label: string; value: string }>;
    dynamic_options?: Array<{ label: string; value: string }>;
    llm_usage?: Record<string, unknown>;
    time?: string;
    created_at?: string;
    available_credits?: number | null;
    credits_used?: number | null;
    deep_research_type?: DeepResearchEngine;
    analysis_period?: AnalysisPeriod | null;
    timeframe?: DRTimeframe | null;
    instrument?: string;
    intent_category?: string;
    model_id?: string;
    thinking_level?: string;
    data_freshness?: string;
    data_conflicts?: unknown[];
    missing_fields?: unknown[];
    detected_pair?: string | null;
    detected_timeframe?: string | null;
    user_selected_timeframe?: string | null;
    widgets?: Record<string, unknown>;
    is_valid_chart?: boolean;
    image_warning?: string;
  };
}
