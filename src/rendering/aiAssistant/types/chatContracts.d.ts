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
  instruments: SupportedInstrument[];
  analysis_domains?: AnalysisDomain[];
  analysis_periods: Array<{ value: AnalysisPeriod; label: string }>;
  timeframes: DRTimeframe[];
  default_timeframe?: string;
  engines: {
    fundamental: { requires: ["pair", "analysis_period"] };
    macro: { requires: ["pair", "analysis_period"]; supports_all_pairs: true };
    technical: { requires: ["pair", "timeframe"] };
  };
}

export interface PendingClarification {
  original_question?: string;
  missing_slots?: string[];
  known_context?: {
    active_pair?: string;
    requested_pairs?: string[];
    instrument?: string;
    requested_timeframes?: string[];
    timeframes?: string[];
    [key: string]: unknown;
  };
}

export interface ChatRequestPayload {
  message: string;
  id?: string | null;
  chat_mode?: ChatMode;
  stream?: boolean;
  pair?: string;
  timeframe?: UIInputTimeframe; // Only include when user explicitly selected one (omit on "Auto")
  deep_research_type?: DeepResearchEngine;
  analysis_period?: AnalysisPeriod;
  analysis_periods?: AnalysisPeriod[];
  ui_timeframe_explicit?: boolean | null;
  ui_period_explicit?: boolean | null;
  include_mtf?: boolean | null;
  think_mode?: boolean;
  image_base64?: string | null;
  image_url?: string | null;
  response_format?: string | null;
  format?: string | null;
  analysis_type?: string | null;
  is_deep_analysis?: boolean;
}

export interface ChatResponsePayload {
  status: "success" | "error";
  error_code?: string;
  retryable?: boolean;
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
    pending_clarification?: PendingClarification | null;
    clarification?: {
      is_clarification: boolean;
      missing_slots?: string[];
      known_context?: PendingClarification["known_context"];
      selection_mode?: "single" | "single_or_multi" | "multi";
      default_timeframe?: string;
      supports_custom_timeframe?: boolean;
      supports_multi_timeframe?: boolean;
      supported_timeframes?: DRTimeframe[];
      max_mtf_timeframes?: number;
      options?: Array<{
        label: string;
        value: string;
        domain?: string;
        timeframe?: string;
        period?: string;
        pair?: string;
        action?: "select_default" | "enable_mtf" | "open_custom_timeframe_selector" | string;
        is_default?: boolean;
        is_mtf?: boolean;
        is_custom_trigger?: boolean;
      }>;
    } | null;
    anchor_timeframe?: string | null;
    analyzed_timeframes?: string[] | null;
    user_role_labels?: Record<string, string> | null;
    analysis_periods?: AnalysisPeriod[] | null;
    timeframe_source?: string | null;
    requested_domains?: string[] | null;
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
    think_mode?: boolean;
    thinking_summary?: string | null;
    thinking_duration_s?: number | null;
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
