export interface DashboardProps {
  depositRatesData?: any[];
  mortgageRatesData?: any[];
  onAskAi?: (query: string) => void;
}

export default function Dashboard({
  depositRatesData = [],
  mortgageRatesData = [],
  onAskAi,
}: DashboardProps) {
  void depositRatesData;
  void mortgageRatesData;
  void onAskAi;

  return (
    <div className="le-module-container">
      <div className="le-kicker">НАЦИОНАЛЕН ПРОФИЛ</div>
      <h1 className="le-h1">Национални профили</h1>
    </div>
  );
}
