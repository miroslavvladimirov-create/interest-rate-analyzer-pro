import React, { useState, useEffect, useMemo } from 'react';
import { Landmark, Home, Coins, TrendingUp, Calculator, Upload, Sparkles, X, Send, Bot, User, Info, PiggyBank, Loader2, Tv, LogOut, Lock, Unlock } from 'lucide-react';
import AdminPanel from './components/AdminPanel';
import Dashboard from './components/Dashboard';
import EcbRates from './components/EcbRates';
import MarketRates from './components/MarketRates';
import MortgageRates from './components/MortgageRates';
import HouseholdDeposits from './components/HouseholdDeposits';
import QuantitativeAnalysis from './components/QuantitativeAnalysis';
import ObsPrompter from './components/ObsPrompter';
import IntroCard from './components/IntroCard';
import OutroCard from './components/OutroCard';
import { useTranslation } from 'react-i18next';
import LanguageSwitcher from './components/common/LanguageSwitcher';
import { auth } from './firebase';
import { signOut, onAuthStateChanged, signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { fetchMasterEcbData } from './services/ecbDataService';
import './index.css';

function App() {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    const seqParam = params.get('sequence');
    if (seqParam) {
      const parts = seqParam.split(',');
      if (parts[0]) return parts[0].trim();
    }
    return 'ecb';
  });
  const [isObsMode, setIsObsMode] = useState(false);
  const [isCleanPresentationMode, setIsCleanPresentationMode] = useState(false);
  const [isAiOpen, setIsAiOpen] = useState(false);
  const [showAiWelcome, setShowAiWelcome] = useState(true);
  const [chatInput, setChatInput] = useState('');
  const [isKbLoaded, setIsKbLoaded] = useState(false);
  const [isDataLoading, setIsDataLoading] = useState(() => {
    const hasEcb = !!localStorage.getItem('ecb_rates_data');
    const hasMarket = !!localStorage.getItem('market_rates_data');
    const hasMortgage = !!localStorage.getItem('mortgage_rates_data');
    const hasDeposit = !!localStorage.getItem('deposit_rates_data');
    return !(hasEcb && hasMarket && hasMortgage && hasDeposit);
  }); // Starts as true only if we don't have all cached datasets locally
  const [currentUserEmail, setCurrentUserEmail] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        setCurrentUserEmail(user.email);
      } else {
        setCurrentUserEmail(null);
      }
    });
    return () => unsubscribe();
  }, []);

  // Automatically activate OBS or Clean Presentation mode when URL parameters are present
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('obs') === 'true' || params.get('prompter') === 'true') {
      setIsObsMode(true);
      setActiveTab('prompter');
    } else if (params.get('clean') === 'true' || params.get('presentation') === 'true') {
      setIsCleanPresentationMode(true);
      const seq = params.get('sequence');
      if (seq) {
        const parts = seq.split(',');
        if (parts[0]) setActiveTab(parts[0].trim());
      }
    }
  }, []);

  const isAdmin = currentUserEmail?.toLowerCase() === 'vladimirov@ue-varna.bg';

  const handleAuth = async () => {
    if (currentUserEmail) {
      await signOut(auth);
    } else {
      const provider = new GoogleAuthProvider();
      try {
        await signInWithPopup(auth, provider);
      } catch (err) {
        console.error("Грешка при вход:", err);
      }
    }
  };

  const [ecbRatesData, setEcbRatesData] = useState<any[]>(() => {
    const localDataStr = localStorage.getItem('ecb_rates_data');
    return localDataStr ? JSON.parse(localDataStr) : [];
  });

  const [marketRatesData, setMarketRatesData] = useState<any[]>(() => {
    const localDataStr = localStorage.getItem('market_rates_data');
    return localDataStr ? JSON.parse(localDataStr) : [];
  });

  const [mortgageRatesData, setMortgageRatesData] = useState<any[]>(() => {
    const localDataStr = localStorage.getItem('mortgage_rates_data');
    return localDataStr ? JSON.parse(localDataStr) : [];
  });

  const [depositRatesData, setDepositRatesData] = useState<any[]>(() => {
    const localDataStr = localStorage.getItem('deposit_rates_data');
    return localDataStr ? JSON.parse(localDataStr) : [];
  });
  
  // Fetch from Firestore on mount using intelligent version-based caching
  useEffect(() => {
    const fetchData = async () => {
      try {
        const { ecb, market, mortgage, deposit } = await fetchMasterEcbData();

        if (ecb && ecb.length > 0) {
          setEcbRatesData(ecb);
        }
        if (market && market.length > 0) {
          setMarketRatesData(market);
        }
        if (mortgage && mortgage.length > 0) {
          setMortgageRatesData(mortgage);
        }
        if (deposit && deposit.length > 0) {
          setDepositRatesData(deposit);
        }
      } catch (error) {
        console.error("Error fetching master ECB data from Firestore:", error);
      } finally {
        setIsDataLoading(false);
      }
    };

    fetchData();
  }, []);

  // Global Copy Prevention Event Listeners (Security & IP Protection)
  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName !== 'INPUT' && target.tagName !== 'TEXTAREA') {
        e.preventDefault();
      }
    };

    const handleCopy = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName !== 'INPUT' && target.tagName !== 'TEXTAREA') {
        e.preventDefault();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
        return;
      }
      if (e.ctrlKey && ['c', 'a', 'x', 'u'].includes(e.key.toLowerCase())) {
        e.preventDefault();
      }
      if (e.key === 'F12') {
        e.preventDefault();
      }
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'i') {
        e.preventDefault();
      }
    };

    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('copy', handleCopy);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('copy', handleCopy);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleKbUpload = () => {
    setIsKbLoaded(true);
    setIsAiOpen(true);
    setShowAiWelcome(false);
    setAiMessages(prev => [...prev, {
      id: Date.now().toString(),
      sender: 'ai' as const,
      text: '📥 Успешно захраних моята База знания с качените показатели на ЕЦБ от MV Consult! Вече мога да отговарям на въпроси за основните лихви (MRO), депозитното улеснение (DFR) и Бинарния индекс спрямо качената методология.'
    }]);
  };

  const [aiMessages, setAiMessages] = useState<Array<{ id: string, sender: 'ai' | 'user', text: string }>>([
    {
      id: '1',
      sender: 'ai',
      text: 'Здравейте! Аз съм вашият финансов AI асистент, обучен и конфигуриран от MV Consult Ltd. Анализирам изключително само данни от Европейската централна банка. Мога да ви съдействам с тълкуване на показатели като „Бинарен индекс“, съпоставки на обемите или анализ на лихвените нива. С какво мога да помогна днес?'
    }
  ]);

  const getTabName = (tab: string) => {
    switch (tab) {
      case 'ecb': return t('nav.ecb');
      case 'market': return t('nav.market');
      case 'mortgages': return t('nav.mortgages');
      case 'deposits': return t('nav.deposits');
      case 'volume': return t('nav.volume');
      case 'math': return t('nav.math');
      case 'admin': return t('nav.admin');
      case 'prompter': return t('nav.prompter');
      default: return '';
    }
  };


  const handleAskAi = (query: string) => {
    setIsAiOpen(true);
    setShowAiWelcome(false);
    
    // Add user message
    const userMsgId = Date.now().toString();
    const newUserMessage = { id: userMsgId, sender: 'user' as const, text: query };
    
    setAiMessages(prev => [...prev, newUserMessage]);
    
    // Trigger simulated response
    generateMockResponse(query);
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      window.location.href = '/'; // Redirect to landing page after logout
    } catch (error) {
      console.error("Error signing out: ", error);
    }
  };

  const handleSendUserQuery = (query: string) => {
    setChatInput('');
    handleAskAi(query);
  };

  const generateMockResponse = (query: string) => {
    const queryLower = query.toLowerCase();
    let reply = "";

    const kbOriginalOrLoaded = (original: string, loadedText: string) => {
      return isKbLoaded ? loadedText : original;
    };

    if (queryLower.includes("новоотпуснати")) {
      reply = "[Методология на MV Consult & ЕЦБ]: Общият обем на новоотпуснати кредити (New Business) включва всички нови финансови договори, сключени през съответния месец. Различава се от остатъчния дълг (Outstanding Amounts), тъй като описва чистата пазарна активност на банките през периода.";
    } else if (queryLower.includes("класифицират кредитните сделки")) {
      reply = "[Методология на MV Consult & БНБ]: Кредитните сделки и договори се класифицират по сектори (Домакинства, Нефинансови предприятия) и по предназначение (жилищни, потребителски, други). Броят сделки отразява реалния брой одобрени и разписани договори.";
    } else if (queryLower.includes("средният размер")) {
      reply = "[Методология на MV Consult]: Средният размер на отпуснатия кредит е отношението на общия обем за периода към общия брой на сключените договори. Този показател е критичен за разбиране на кредитната концентрация и средната покупателна способност на кредитополучателите.";
    } else if (queryLower.includes("среднопретегления лихвен процент")) {
      reply = "[Лихвена методология AAR - ЕЦБ]: Среднопретегленият лихвен процент по кредитите се изчислява по метода на Годишния договорен лихвен процент (Annualized Agreed Rate). Лихвите се претеглят спрямо обемите на всеки договор, за да отразят реалната цена на кредитния ресурс.";
    } else if (queryLower.includes("какво е гпр") || queryLower.includes("такси и застраховки")) {
      reply = "[Методология на БНБ - ГПР / APRC]: Годишният процент на разходите (ГПР) измерва общите разходи по кредита за потребителя, изразени като годишен процент. Във формулата му се включват всички допълнителни такси за обработка, застраховки на имуществото и живота, комисиони и такси за обслужване.";
    } else if (queryLower.includes("бинарен индекс")) {
      reply = kbOriginalOrLoaded(
        "Бинарният индекс (в момента 1.42) е важен индикатор за рентабилност. Той измерва пропорцията на лихвените нива по активите спрямо пасивите. Стойност над 1.0 отразява здравословен лихвен спред.",
        "[Методология на MV Consult]: Бинарният индекс (1.42) е дефиниран в качената от вас База знания като баланс между лихвите по активи и пасиви. При стойност от 1.42 имаме стабилна възвръщаемост спрямо цената на привлечения ресурс."
      );
    } else if (queryLower.includes("основна лихва") || queryLower.includes("mro") || queryLower.includes("ецб")) {
      reply = kbOriginalOrLoaded(
        "Основният лихвен процент на ЕЦБ (MRO) определя цената на ликвидността за банките от еврозоната в размер на 4.25%.",
        "[Речник на ЕЦБ - MV Consult]: Основният лихвен процент (MRO) е лихвеният процент по основните операции по рефинансиране, предоставящи ликвидност на търговските банки. Нашата методология препоръчва следенето на спреда между MRO и ипотечните лихви в България."
      );
    } else if (queryLower.includes("депозитно улеснение") || queryLower.includes("dfr")) {
      reply = kbOriginalOrLoaded(
        "Депозитното улеснение (DFR) е лихвата, плащана от ЕЦБ за овърнайт депозити на търговските банки, която в момента е 3.75%.",
        "[Речник на ЕЦБ - MV Consult]: Депозитното улеснение (DFR) определя лихвения процент, който търговските банки получават за овърнайт депозити в ЕЦБ. Нашата методология дефинира DFR като долен праг за пазарните лихви."
      );
    } else if (queryLower.includes("общ обем")) {
      reply = "Общият обем на кредитирането възлиза на 66,820,405 € за периода от 16.10.2024 до 15.01.2026 г. Този обем се разпределя между Ипотечни кредити (51.20M €), Потребителски (6.21M €) и Бизнес кредити (1.32M €). Сделките са общо 719, което прави среден размер от 10,942 €.";
    } else if (queryLower.includes("ипотеч")) {
      reply = "Ипотечните кредити са най-големият стълб в нашето портфолио, възлизайки на 51,209,527 € (~76.6%). Това е типично за българския пазар, където потребителите предпочитат инвестиции в недвижими имоти заради стабилните лихвени проценти, предлагани от лидери като ДСК Банк.";
    } else if (queryLower.includes("потребител")) {
      reply = "Потребителските кредити са с общ обем от 6,216,729 € за разглеждания период. Те имат по-висока лихва в сравнение с ипотеките, което означава по-висок риск, но и по-добра доходност за банковия сектор.";
    } else if (queryLower.includes("бизнес")) {
      reply = "Бизнес кредитите възлизат на 1,329,897 €. Това представлява корпоративно кредитиране. В реално време, AI моделът може да анализира как лихвите на ЕЦБ влияят върху цената на ресурса за бизнеса.";
    } else if (queryLower.includes("сделки") || queryLower.includes("брой")) {
      reply = "Системата е отчела общо 719 сделки за периода. Този обем на транзакциите е разпределен главно между жилищни договори. Средният кредит от 10,942 € показва добро балансиране между дребно и едро кредитиране.";
    } else if (queryLower.includes("среден кредит")) {
      reply = "Средният размер на отпуснатите кредити е 10,942 €. Този показател се влияе силно от големия брой по-малки потребителски кредити, които балансират по-крупните ипотечни сделки на пазара.";
    } else {
      reply = `Анализирам текущия таб „${getTabName(activeTab)}“. В реална интеграция тук ще получите дълбок анализ от модела (напр. Gemini), извличащ тенденциите за лихвените проценти директно от вашата Firebase база данни. С какво друго мога да помогна?`;
    }

    // Simulate thinking delay
    setTimeout(() => {
      setAiMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        sender: 'ai' as const,
        text: reply
      }]);
    }, 600);
  };

  // Context change detector for AI Sidebar
  useEffect(() => {
    if (isAiOpen) {
      const tabName = getTabName(activeTab);
      setAiMessages(prev => [...prev, {
        id: Date.now().toString(),
        sender: 'ai' as const,
        text: `🔄 Забелязах, че превключихте на таб „${tabName}“. Синхронизирам контекста на анализатора с новите данни.`
      }]);
    }
  }, [activeTab]);

  // Format today's date for display
  const todayStr = new Date().toLocaleDateString('bg-BG', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });

  // Dynamic Real Rates & Directional Trends for the Ticker Tape
  const tickerItems = useMemo(() => {
    // 1. ECB Policy Rates
    const ecbHist = (ecbRatesData || []).filter((r: any) => r && (r.dfr != null || r.mro != null));
    const latestEcb = ecbHist[ecbHist.length - 1] || { dfr: 2.50, mro: 2.65, mlf: 2.90, date: '2026-06-17' };
    const prevEcb = ecbHist[ecbHist.length - 2] || latestEcb;

    // 2. Market Rates
    const marketHist = (marketRatesData || []).filter((r: any) => r && r.type === 'history');
    const latestMarket = marketHist[marketHist.length - 1] || {
      estr: 2.44, euribor1m: 2.414, euribor3m: 2.635, euribor6m: 2.922, euribor12m: 3.247, euribor1y: 3.247, date: '2026-10-01'
    };
    const prevMarket = marketHist[marketHist.length - 2] || latestMarket;

    const calcTrend = (cur?: number | null, prev?: number | null) => {
      if (cur == null || prev == null) {
        return {
          icon: '●',
          badgeClass: 'bg-sky-500/10 border-sky-500/20 text-sky-400',
          diff: null
        };
      }
      const diff = Number((cur - prev).toFixed(3));
      if (diff > 0.001) {
        return {
          icon: '▲',
          badgeClass: 'bg-amber-500/15 border-amber-500/30 text-amber-400',
          diff: `+${diff.toFixed(2)}%`
        };
      }
      if (diff < -0.001) {
        return {
          icon: '▼',
          badgeClass: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400',
          diff: `${diff.toFixed(2)}%`
        };
      }
      return {
        icon: '●',
        badgeClass: 'bg-sky-500/10 border-sky-500/20 text-sky-400',
        diff: '0.00%'
      };
    };

    const e12 = latestMarket.euribor12m ?? latestMarket.euribor1y;
    const prevE12 = prevMarket.euribor12m ?? prevMarket.euribor1y;

    return [
      {
        id: 'dfr',
        category: 'ЕЦБ',
        name: 'Депозитно улеснение (DFR)',
        val: latestEcb.dfr != null ? `${Number(latestEcb.dfr).toFixed(2)}%` : '--%',
        trend: calcTrend(latestEcb.dfr, prevEcb.dfr),
        icon: '🏛️'
      },
      {
        id: 'mro',
        category: 'ЕЦБ',
        name: 'Основни операции по рефинансиране (MRO)',
        val: latestEcb.mro != null ? `${Number(latestEcb.mro).toFixed(2)}%` : '--%',
        trend: calcTrend(latestEcb.mro, prevEcb.mro),
        icon: '🏛️'
      },
      {
        id: 'mlf',
        category: 'ЕЦБ',
        name: 'Пределно кредитно улеснение (MLF)',
        val: latestEcb.mlf != null ? `${Number(latestEcb.mlf).toFixed(2)}%` : '--%',
        trend: calcTrend(latestEcb.mlf, prevEcb.mlf),
        icon: '🏛️'
      },
      {
        id: 'estr',
        category: 'Пазар',
        name: '€STR (Овърнайт)',
        val: latestMarket.estr != null ? `${Number(latestMarket.estr).toFixed(2)}%` : '--%',
        trend: calcTrend(latestMarket.estr, prevMarket.estr),
        icon: '⚡'
      },
      {
        id: 'eur1m',
        category: 'EURIBOR',
        name: 'Euribor 1M',
        val: latestMarket.euribor1m != null ? `${Number(latestMarket.euribor1m).toFixed(3)}%` : '--%',
        trend: calcTrend(latestMarket.euribor1m, prevMarket.euribor1m),
        icon: '📈'
      },
      {
        id: 'eur3m',
        category: 'EURIBOR',
        name: 'Euribor 3M',
        val: latestMarket.euribor3m != null ? `${Number(latestMarket.euribor3m).toFixed(3)}%` : '--%',
        trend: calcTrend(latestMarket.euribor3m, prevMarket.euribor3m),
        icon: '📈'
      },
      {
        id: 'eur6m',
        category: 'EURIBOR',
        name: 'Euribor 6M',
        val: latestMarket.euribor6m != null ? `${Number(latestMarket.euribor6m).toFixed(3)}%` : '--%',
        trend: calcTrend(latestMarket.euribor6m, prevMarket.euribor6m),
        icon: '📈'
      },
      {
        id: 'eur12m',
        category: 'EURIBOR',
        name: 'Euribor 12M',
        val: e12 != null ? `${Number(e12).toFixed(3)}%` : '--%',
        trend: calcTrend(e12, prevE12),
        icon: '📈'
      },
    ];
  }, [ecbRatesData, marketRatesData]);

  if (isObsMode) {
    return (
      <ObsPrompter 
        isObsMode={isObsMode}
        setIsObsMode={setIsObsMode}
        isCleanPresentationMode={isCleanPresentationMode}
        setIsCleanPresentationMode={setIsCleanPresentationMode}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        ecbData={ecbRatesData}
        marketData={marketRatesData}
        mortgageData={mortgageRatesData}
        depositData={depositRatesData}
      />
    );
  }

  if (isCleanPresentationMode) {
    return (
      <div className="fixed inset-0 bg-black z-[999] flex flex-col h-screen w-screen overflow-hidden p-4">
        <div className="flex-1 w-full h-full relative">
          {activeTab === 'intro' ? (
            <IntroCard />
          ) : activeTab === 'ecb' ? (
            <EcbRates ratesData={ecbRatesData} setRatesData={setEcbRatesData} onAskAi={handleAskAi} />
          ) : activeTab === 'market' ? (
            <MarketRates ratesData={marketRatesData} setRatesData={setMarketRatesData} onAskAi={handleAskAi} ecbRatesData={ecbRatesData} />
          ) : activeTab === 'mortgages' ? (
            <MortgageRates ratesData={mortgageRatesData} setRatesData={setMortgageRatesData} onAskAi={handleAskAi} />
          ) : activeTab === 'deposits' ? (
            <HouseholdDeposits ratesData={depositRatesData} setRatesData={setDepositRatesData} onAskAi={handleAskAi} />
          ) : activeTab === 'volume' ? (
            <Dashboard onAskAi={handleAskAi} />
          ) : activeTab === 'math' ? (
            <QuantitativeAnalysis depositRatesData={depositRatesData} mortgageRatesData={mortgageRatesData} />
          ) : activeTab === 'outro' ? (
            <OutroCard />
          ) : (
            <div className="glass-panel min-h-[400px] flex items-center justify-center text-white">Непознат таб</div>
          )}
        </div>
        {!new URLSearchParams(window.location.search).has('clean') && !new URLSearchParams(window.location.search).has('presentation') && (
          <div className="absolute top-4 right-4 z-[9999] opacity-20 hover:opacity-100 transition-opacity">
            <button 
              onClick={() => setIsCleanPresentationMode(false)}
              className="px-2 py-1 bg-red-500/20 text-red-500 hover:bg-red-500 hover:text-white rounded border border-red-500/30 text-[10px] font-bold cursor-pointer"
            >
              Изход от Clean Mode
            </button>
          </div>
        )}
        {/* Render ObsPrompter hidden to keep presentation steps keydown listeners and PiP active */}
        <div style={{ display: 'none' }}>
          <ObsPrompter 
            isObsMode={isObsMode}
            setIsObsMode={setIsObsMode}
            isCleanPresentationMode={isCleanPresentationMode}
            setIsCleanPresentationMode={setIsCleanPresentationMode}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            ecbData={ecbRatesData}
            marketData={marketRatesData}
            mortgageData={mortgageRatesData}
            depositData={depositRatesData}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-[var(--bg-dark)] font-sans w-full max-w-full">
      <div className="app-content-wrapper flex flex-col flex-1 w-full min-w-0">
        {activeTab === 'math' ? (
        /* Premium Paid Pro Workspace Header - Standard Header Style with Left Exit Button */
        <header className="app-header flex-shrink-0 relative">
          {/* Left Corner: Back to free button */}
          <div className="absolute left-4 md:left-8 top-1/2 -translate-y-1/2 z-50">
            <button 
              onClick={() => setActiveTab('volume')}
              className="px-3 py-1.5 md:px-4 md:py-2 text-[10px] md:text-xs font-bold uppercase tracking-wider rounded-lg border border-[#f43f5e]/30 bg-[#f43f5e]/10 text-[#f43f5e] hover:bg-[#f43f5e] hover:text-white transition-all shadow-[0_0_10px_rgba(244,63,94,0.1)] active:scale-95 cursor-pointer"
              style={{ transition: 'var(--transition-normal)' }}
            >
              Назад към основния панел
            </button>
          </div>

          <div className="header-center-area">
            <h1 className="brand-name">
              {t('app.title')}
            </h1>
            <div className="logo-subtext">
              Количествени изследвания и моделиране
            </div>
          </div>

          {/* Right Corner: Language switcher */}
          <div className="absolute right-4 md:right-8 top-1/2 -translate-y-1/2 z-50">
            <LanguageSwitcher />
          </div>
        </header>
      ) : (
        <>
          {/* Main Header (Premium Dark Glassmorphism) */}
          <header className="app-header flex-shrink-0 relative">
            {/* Left Corner: Logout button */}
            <div className="absolute left-4 md:left-8 top-1/2 -translate-y-1/2 z-50">
              <button 
                onClick={handleLogout}
                className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] md:text-xs font-bold uppercase tracking-wider rounded-lg border border-[#f43f5e]/30 bg-[#f43f5e]/10 text-[#f43f5e] hover:bg-[#f43f5e] hover:text-white transition-all shadow-[0_0_10px_rgba(244,63,94,0.1)] active:scale-95 cursor-pointer"
                title="Изход от профила"
              >
                <LogOut size={14} />
                <span>Изход</span>
              </button>
            </div>

            <div className="header-center-area">
              <h1 className="brand-name">
                {t('app.title')}
              </h1>
              <div className="logo-subtext">
                {t('app.developed_by')} <a href="https://mvconsult.bg/" target="_blank" rel="noopener noreferrer">MV Consult Ltd</a>
              </div>
            </div>
            <div className="absolute right-4 md:right-8 top-1/2 -translate-y-1/2">
              <LanguageSwitcher />
            </div>
          </header>

          {/* Seamless Real Rates & Benchmarks Ticker Tape */}
          <div className="ticker-wrap flex-shrink-0 z-20 relative px-4" title="Пауза при посочване с мишката">
            <div className="ticker-content py-2">
              {[1, 2].map((group) => (
                <React.Fragment key={group}>
                  {tickerItems.map((item: any) => (
                    <span className="ticker-item cursor-default" key={`${group}-${item.id}`}>
                      <span className="text-xs select-none">{item.icon}</span>
                      <span className="text-[9px] font-bold uppercase tracking-wider text-purple-300/80 bg-purple-500/10 px-1.5 py-0.5 rounded border border-purple-500/20">
                        {item.category}
                      </span>
                      <span className="text-xs font-semibold text-gray-200">
                        {item.name}:
                      </span>
                      <span className="ticker-value text-xs font-extrabold text-[var(--primary)]">
                        {item.val}
                      </span>
                      <span className={`inline-flex items-center gap-0.5 text-[9px] font-bold px-1.5 py-0.5 rounded border ${item.trend.badgeClass}`}>
                        <span>{item.trend.icon}</span>
                        {item.trend.diff && <span>{item.trend.diff}</span>}
                      </span>
                      <span className="text-white/20 select-none ml-1">│</span>
                    </span>
                  ))}
                  <span className="ticker-item cursor-default" key={`${group}-update`}>
                    <span className="text-xs select-none">📢</span>
                    <span className="text-[9px] font-bold uppercase tracking-wider text-sky-300/80 bg-sky-500/10 px-1.5 py-0.5 rounded border border-sky-500/20">
                      Синхронизация
                    </span>
                    <span className="text-xs font-semibold text-gray-300">
                      Последна актуализация:
                    </span>
                    <span className="ticker-value text-xs font-bold text-sky-400">
                      {todayStr}
                    </span>
                    <span className="text-white/20 select-none ml-1">│</span>
                  </span>
                </React.Fragment>
              ))}
            </div>
          </div>

          {/* Top Navigation Tabs (Adhering to Glassmorphism specifications) */}
          <div className="px-4 md:px-8 mb-6 md:mb-8 flex-shrink-0">
            <div className="w-full">
              <nav className="premium-nav-bar justify-start md:justify-center overflow-x-auto max-w-full custom-scrollbar flex-nowrap md:flex-wrap">
                <TopNavItem 
                  icon={<Landmark size={18} />} 
                  label={t('nav.ecb')} 
                  isActive={activeTab === 'ecb'} 
                  onClick={() => setActiveTab('ecb')} 
                />
                <TopNavItem 
                  icon={<TrendingUp size={18} />} 
                  label={t('nav.market')} 
                  isActive={activeTab === 'market'} 
                  onClick={() => setActiveTab('market')} 
                />
                <TopNavItem 
                  icon={<Home size={18} />} 
                  label={t('nav.mortgages')} 
                  isActive={activeTab === 'mortgages'} 
                  onClick={() => setActiveTab('mortgages')} 
                />
                <TopNavItem 
                  icon={<PiggyBank size={18} />} 
                  label={t('nav.deposits')} 
                  isActive={activeTab === 'deposits'} 
                  onClick={() => setActiveTab('deposits')} 
                />
                <TopNavItem 
                  icon={<Coins size={18} />} 
                  label={t('nav.volume')} 
                  isActive={activeTab === 'volume'} 
                  onClick={() => setActiveTab('volume')} 
                />
                <TopNavItem 
                  icon={<Calculator size={18} />} 
                  label={t('nav.math')} 
                  isActive={activeTab === 'math'} 
                  onClick={() => setActiveTab('math')} 
                />
              </nav>
            </div>
          </div>
        </>
      )}

      {/* Main Content Area */}
      <main className="flex-1 px-4 py-6 md:px-8 md:py-8 relative min-w-0 w-full max-w-full box-border">
        <div className="w-full min-w-0 max-w-full box-border">
          {isDataLoading ? (
            <div className="glass-panel min-h-[400px] flex items-center justify-center flex-col gap-4 text-center">
              <div className="p-4 bg-white/5 rounded-full mb-2">
                <Loader2 size={48} className="text-[var(--primary)] animate-spin" />
              </div>
              <h3 className="text-xl font-medium text-white">Изтегляне на данни...</h3>
              <p className="text-[var(--text-muted)] max-w-md">
                Синхронизиране с базата данни (Firestore). Моля изчакайте секунда...
              </p>
            </div>
          ) : activeTab === 'admin' && isAdmin ? (
            <AdminPanel 
              onKnowledgeBaseUpload={handleKbUpload} 
              onEcbRatesUpload={(data) => setEcbRatesData(data)} 
              onMarketRatesUpload={(data) => setMarketRatesData(data)}
              onMortgageRatesUpload={(data) => setMortgageRatesData(data)}
              onDepositRatesUpload={(data) => setDepositRatesData(data)}
            />
          ) : activeTab === 'volume' ? (
            <Dashboard onAskAi={handleAskAi} />
          ) : activeTab === 'ecb' ? (
            <EcbRates ratesData={ecbRatesData} setRatesData={setEcbRatesData} onAskAi={handleAskAi} />
          ) : activeTab === 'market' ? (
            <MarketRates 
              ratesData={marketRatesData} 
              setRatesData={setMarketRatesData} 
              onAskAi={handleAskAi} 
              ecbRatesData={ecbRatesData} 
            />
          ) : activeTab === 'mortgages' ? (
            <MortgageRates 
              ratesData={mortgageRatesData} 
              setRatesData={setMortgageRatesData} 
              onAskAi={handleAskAi} 
            />
          ) : activeTab === 'deposits' ? (
            <HouseholdDeposits 
              ratesData={depositRatesData} 
              setRatesData={setDepositRatesData} 
              onAskAi={handleAskAi} 
            />
          ) : activeTab === 'math' ? (
            <QuantitativeAnalysis 
              depositRatesData={depositRatesData} 
              mortgageRatesData={mortgageRatesData} 
            />
          ) : activeTab === 'intro' ? (
            <IntroCard />
          ) : activeTab === 'outro' ? (
            <OutroCard />
          ) : activeTab === 'prompter' && isAdmin ? (
            <ObsPrompter 
              isObsMode={isObsMode}
              setIsObsMode={setIsObsMode}
              isCleanPresentationMode={isCleanPresentationMode}
              setIsCleanPresentationMode={setIsCleanPresentationMode}
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              ecbData={ecbRatesData}
              marketData={marketRatesData}
              mortgageData={mortgageRatesData}
              depositData={depositRatesData}
            />
          ) : (
            <div className="glass-panel min-h-[400px] flex items-center justify-center flex-col gap-4 text-center">
              <h3 className="text-xl font-medium text-white">Непознат таб</h3>
            </div>
          )}
        </div>
      </main>
      </div>

      {/* AI Collapsible Sidebar */}
      <div className={`ai-sidebar ${isAiOpen ? 'open' : ''}`}>
        {/* Sidebar Header */}
        <div className="flex items-center justify-between p-4 border-b border-[var(--border-color)] bg-white/5">
          <div className="flex items-center gap-2 text-[var(--primary)] font-bold text-xs uppercase tracking-wider">
            <Sparkles size={16} className="animate-pulse" />
            <span>{t('ai.title')}</span>
          </div>
          <button 
            onClick={() => setIsAiOpen(false)}
            className="text-gray-400 hover:text-white p-1 rounded-lg hover:bg-white/5 cursor-pointer transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Active Context Banner */}
        <div className="px-4 py-2 bg-[rgba(0,240,255,0.04)] border-b border-[var(--border-color)] flex items-center gap-2 text-[10px] font-semibold">
          <div className="w-1.5 h-1.5 rounded-full bg-[var(--success)] animate-pulse"></div>
          <span className="text-[var(--text-muted)]">{t('ai.context')}</span>
          <span className="text-[var(--primary)]">{getTabName(activeTab)}</span>
        </div>

        {/* Chat History Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs scrollbar-thin">
          {aiMessages.map((msg) => (
            <div 
              key={msg.id} 
              className={`flex gap-3 max-w-[85%] ${msg.sender === 'user' ? 'ml-auto flex-row-reverse' : 'mr-auto'}`}
            >
              {/* Icon */}
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 border ${
                msg.sender === 'user' ? 'chat-icon-user' : 'chat-icon-ai'
              }`}>
                {msg.sender === 'user' ? <User size={14} /> : <Bot size={14} />}
              </div>

              {/* Bubble */}
              <div className={`p-3 rounded-xl leading-relaxed text-xs border ${
                msg.sender === 'user' ? 'chat-bubble-user' : 'chat-bubble-ai'
              }`}>
                {msg.text}
              </div>
            </div>
          ))}
        </div>

        {/* Chat Input Bar & Disclaimer */}
        <div className="p-3 border-t border-[var(--border-color)] bg-white/2 space-y-2 flex-shrink-0">
          <form 
            onSubmit={(e) => {
              e.preventDefault();
              if (chatInput.trim()) {
                handleSendUserQuery(chatInput);
              }
            }}
            className="flex gap-2"
          >
            <input 
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Задайте въпрос за лихвите..."
              className="flex-1 text-xs focus:outline-none"
            />
            <button 
              type="submit"
              className="p-2 rounded-lg bg-[var(--primary)] text-white hover:brightness-110 hover:scale-105 active:scale-95 transition-all flex items-center justify-center cursor-pointer"
            >
              <Send size={14} />
            </button>
          </form>
          <div className="text-[10px] text-[var(--text-muted)] text-center leading-relaxed font-medium">
            Този AI модел анализира изключително само данни от Европейската централна банка и е обучен и конфигуриран от <span className="text-[var(--primary)]">MV Consult Ltd</span>.
          </div>
        </div>
      </div>

      {/* Floating AI Bubble Hint (Auto-collapsible welcome notification) */}
      {showAiWelcome && (
        <div className="ai-welcome-bubble flex flex-col gap-1.5">
          <div className="flex items-center justify-between border-b border-white/5 pb-0.5">
            <span className="font-bold text-[10px] text-[var(--primary)] uppercase tracking-wider flex items-center gap-1">
              <Sparkles size={10} />
              AI Асистент
            </span>
            <button 
              onClick={() => setShowAiWelcome(false)}
              className="text-gray-500 hover:text-white"
            >
              <X size={10} />
            </button>
          </div>
          <p className="text-[11px] leading-relaxed text-gray-300">
            Имате въпроси за тези данни? Кликнете върху някоя икона <span className="inline-flex"><Info size={9} /></span> за бързо обяснение и попитайте AI!
          </p>
        </div>
      )}

      {/* Floating AI Sparkle Button */}
      <button 
        onClick={() => {
          setIsAiOpen(!isAiOpen);
          setShowAiWelcome(false);
        }}
        className="floating-ai-btn"
        title="AI Анализатор"
      >
        {isAiOpen ? <X size={24} /> : <Sparkles size={24} />}
      </button>
      
      {/* Global Footer */}
      <footer className="bg-[var(--bg-dark)] border-t border-[var(--border-color)] mt-8 flex-shrink-0 w-full z-10 relative flex flex-col items-center">
        <div className="w-full px-6 py-10 flex flex-col items-center gap-8">
          
          {/* Section 1: Social Media */}
          <div className="flex flex-col items-center gap-4">
            <h4 className="text-[10px] font-bold tracking-[0.2em] uppercase" style={{ color: '#ffffff' }}>Последвайте ни в социалните мрежи</h4>
            <div className="flex items-center gap-4">
              <a href="#" className="p-3 bg-[var(--bg-card)] rounded-full text-gray-400 hover:text-white hover:bg-[var(--primary)] hover:shadow-[0_0_15px_var(--primary-glow)] transition-all cursor-pointer border border-[var(--border-color)]" title="Facebook">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>
              </a>
              <a href="#" className="p-3 bg-[var(--bg-card)] rounded-full text-gray-400 hover:text-white hover:bg-[var(--primary)] hover:shadow-[0_0_15px_var(--primary-glow)] transition-all cursor-pointer border border-[var(--border-color)]" title="LinkedIn">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/></svg>
              </a>
              <a href="#" className="p-3 bg-[var(--bg-card)] rounded-full text-gray-400 hover:text-white hover:bg-[var(--primary)] hover:shadow-[0_0_15px_var(--primary-glow)] transition-all cursor-pointer border border-[var(--border-color)]" title="Instagram">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>
              </a>
              <a href="#" className="p-3 bg-[var(--bg-card)] rounded-full text-gray-400 hover:text-white hover:bg-[var(--primary)] hover:shadow-[0_0_15px_var(--primary-glow)] transition-all cursor-pointer border border-[var(--border-color)]" title="YouTube">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z"/><polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02"/></svg>
              </a>
            </div>
          </div>

          <div className="w-full h-px bg-gradient-to-r from-transparent via-[var(--border-color)] to-transparent opacity-50"></div>

          {/* Section 2: Disclaimer */}
          <div className="max-w-4xl text-center space-y-1">
            <p className="text-[11px] text-[#94a3b8] leading-relaxed">
              Предоставените данни, изчисления и аналитични модели са с информационна цел и не представляват индивидуална кредитна, финансова или инвестиционна препоръка.
            </p>
            <p className="text-[11px] text-[#94a3b8] leading-relaxed">
              Източник на данните: <strong className="text-white font-medium">Европейска централна банка (ECB Data Portal)</strong>. Обработка, изчисления, визуализация и анализ: <strong className="text-[var(--primary)] font-medium">MV Consult</strong>.
            </p>
          </div>

          {/* Section 3: Copyright & Links */}
          <div className="flex flex-col md:flex-row items-center gap-3 md:gap-4 text-[11px] md:text-xs font-medium text-[var(--text-muted)]">
            <span>Лихвен Анализатор Про &copy; {new Date().getFullYear()}</span>
            <span className="hidden md:inline text-[var(--border-color)]">|</span>
            <span className="text-white font-bold">MV Consult Ltd</span>
            <span className="hidden md:inline text-[var(--border-color)]">|</span>
            <a href="#" className="text-[var(--primary)] hover:text-white transition-colors cursor-pointer border-b border-transparent hover:border-[var(--primary)]">Заяви кредитна консултация</a>
            {isAdmin && (
              <>
                <span className="hidden md:inline text-[var(--border-color)]">|</span>
                <button onClick={() => setActiveTab('prompter')} className={`hover:text-white transition-colors cursor-pointer flex items-center gap-1 ${activeTab === 'prompter' ? 'text-[var(--primary)] font-bold' : 'text-[var(--text-muted)]'}`}>
                  <Tv size={12} />
                  {t('nav.prompter')}
                </button>
                <span className="hidden md:inline text-[var(--border-color)]">|</span>
                <button onClick={() => setActiveTab('admin')} className={`hover:text-white transition-colors cursor-pointer flex items-center gap-1 ${activeTab === 'admin' ? 'text-[var(--primary)] font-bold' : 'text-[var(--text-muted)]'}`}>
                  <Upload size={12} />
                  {t('nav.admin')}
                </button>
              </>
            )}
            <span className="hidden md:inline text-[var(--border-color)]">|</span>
            <button onClick={handleAuth} className="text-[var(--text-muted)] hover:text-white transition-colors cursor-pointer flex items-center gap-1" title={currentUserEmail ? `Вписан като ${currentUserEmail} (Изход)` : "Вход"}>
              {currentUserEmail ? <Unlock size={12} /> : <Lock size={12} />}
            </button>
          </div>

        </div>

        {/* Section 4: Marquee */}
        <div className="w-full border-t border-[var(--border-color)] bg-[rgba(13,19,31,0.6)] py-3 overflow-hidden flex items-center relative">
          <div className="ticker-content" style={{ animationDuration: '40s' }}>
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex items-center gap-6 mr-6 text-[11px] md:text-xs text-[var(--text-muted)]">
                <span className="whitespace-nowrap"><strong className="text-white">W. Edwards Deming:</strong> <span className="text-[var(--primary)] italic">"In God we trust; all others must bring data."</span></span>
                <span className="text-[var(--border-color)] text-[8px] opacity-50">⬤</span>
                <span className="whitespace-nowrap font-bold text-white tracking-wide">MV Consult Ltd <span className="font-normal text-[var(--text-muted)]">— Полезни сме с това което знаем</span></span>
                <span className="text-[var(--border-color)] text-[8px] opacity-50">⬤</span>
                <span className="whitespace-nowrap"><strong className="text-white">У. Едуардс Деминг:</strong> <span className="text-[var(--primary)] italic">"На Бог вярваме; всички останали трябва да носят данни."</span></span>
                <span className="text-[var(--border-color)] text-[8px] opacity-50">⬤</span>
              </div>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}

function TopNavItem({ icon, label, isActive, onClick }: { icon: React.ReactNode, label: string, isActive: boolean, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={`nav-item ${isActive ? 'active' : ''} whitespace-nowrap flex-shrink-0`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}

export default App;

