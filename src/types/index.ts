export interface EcbRate {
  date: string;
  mro: number | null;
  dfr: number | null;
  mlf: number | null;
  timestamp?: number;
}

export interface MarketRate {
  date: string;
  estr: number | null;
  euribor1m: number | null;
  euribor3m: number | null;
  euribor6m: number | null;
  euribor9m: number | null;
  euribor12m: number | null;
  forward3m: number | null;
  type: 'history' | 'forward';
  timestamp?: number;
}

export interface MortgageRate {
  date: string;
  cost_upTo1y?: number | null;
  interest_upTo1y: number | null;
  aprc_upTo1y: number | null;
  cost_1to5y?: number | null;
  interest_1to5y: number | null;
  aprc_1to5y: number | null;
  cost_5to10y?: number | null;
  interest_5to10y: number | null;
  aprc_5to10y: number | null;
  cost_over10y?: number | null;
  interest_over10y: number | null;
  aprc_over10y: number | null;
  timestamp?: number;
}

export interface DynamicIndicator {
  indicator: string;
  date: string;
  value: number;
  timestamp?: number;
}
