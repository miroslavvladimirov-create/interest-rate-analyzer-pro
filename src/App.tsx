import { useState, useEffect, useMemo } from 'react';
import { Upload, Sparkles, X, Send, Bot, User, Info, Loader2, Tv, Lock, Unlock } from 'lucide-react';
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
import EditorialHeader from './components/editorial/EditorialHeader';
import { formatDateDdMmYyyy } from './utils/formatDisplay';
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

  void tickerItems;

  const isLightModule =
    activeTab === 'ecb' ||
    activeTab === 'market' ||
    activeTab === 'mortgages' ||
    activeTab === 'deposits' ||
    activeTab === 'volume';

  const dataFreshnessText = useMemo(() => {
    const getLatestDate = (arr: any[], filterHistory = false) => {
      if (!Array.isArray(arr) || arr.length === 0) return null;
      const filtered = filterHistory
        ? arr.filter((r: any) => r && r.type === 'history' && r.date)
        : arr.filter((r: any) => r && r.date);
      if (filtered.length === 0) return null;
      return filtered[filtered.length - 1]?.date as string;
    };

    if (activeTab === 'market') {
      const d = getLatestDate(marketRatesData, true);
      return `Данни: ЕЦБ / EMMI, актуализация ${d ? formatDateDdMmYyyy(d) : todayStr}`;
    }
    if (activeTab === 'mortgages') {
      const d = getLatestDate(mortgageRatesData);
      return `Данни: БНБ / ЕЦБ, към ${d ? formatDateDdMmYyyy(d) : todayStr}`;
    }
    if (activeTab === 'deposits') {
      const d = getLatestDate(depositRatesData);
      return `Данни: БНБ / ЕЦБ, към ${d ? formatDateDdMmYyyy(d) : todayStr}`;
    }
    if (activeTab === 'volume') {
      const d = getLatestDate(depositRatesData) || getLatestDate(mortgageRatesData);
      return `Данни: Master ECB, към ${d ? formatDateDdMmYyyy(d) : todayStr}`;
    }
    const ecbDate = getLatestDate(ecbRatesData) || '2026-06-17';
    return `Данни: ECB Data Portal, към ${formatDateDdMmYyyy(ecbDate)}`;
  }, [activeTab, ecbRatesData, marketRatesData, mortgageRatesData, depositRatesData, todayStr]);

  const relatedModules = useMemo(() => {
    if (activeTab === 'ecb') {
      return [
        { id: 'market', label: 'Пазарни лихви' },
        { id: 'mortgages', label: 'Ипотечен пазар' },
        { id: 'math', label: 'Количествени модели' },
      ];
    }
    if (activeTab === 'market') {
      return [
        { id: 'ecb', label: 'ЕЦБ лихви' },
        { id: 'mortgages', label: 'Ипотечен пазар' },
        { id: 'math', label: 'Количествени модели' },
      ];
    }
    if (activeTab === 'mortgages') {
      return [
        { id: 'ecb', label: 'ЕЦБ лихви' },
        { id: 'deposits', label: 'Депозитен пазар' },
        { id: 'math', label: 'Количествени модели' },
      ];
    }
    if (activeTab === 'deposits') {
      return [
        { id: 'ecb', label: 'ЕЦБ лихви' },
        { id: 'mortgages', label: 'Ипотечен пазар' },
        { id: 'math', label: 'Количествени модели' },
      ];
    }
    if (activeTab === 'volume') {
      return [
        { id: 'mortgages', label: 'Ипотечен пазар' },
        { id: 'deposits', label: 'Депозитен пазар' },
      ];
    }
    return [
      { id: 'ecb', label: 'ЕЦБ лихви' },
      { id: 'market', label: 'Пазарни лихви' },
      { id: 'mortgages', label: 'Ипотечен пазар' },
    ];
  }, [activeTab]);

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
            <MarketRates
              ratesData={marketRatesData}
              setRatesData={setMarketRatesData}
              onAskAi={handleAskAi}
              ecbRatesData={ecbRatesData}
              onNavigateTab={setActiveTab}
            />
          ) : activeTab === 'mortgages' ? (
            <MortgageRates
              ratesData={mortgageRatesData}
              setRatesData={setMortgageRatesData}
              onAskAi={handleAskAi}
              ecbRatesData={ecbRatesData}
              onNavigateTab={setActiveTab}
            />
          ) : activeTab === 'deposits' ? (
            <HouseholdDeposits ratesData={depositRatesData} setRatesData={setDepositRatesData} onAskAi={handleAskAi} />
          ) : activeTab === 'volume' ? (
            <Dashboard
              depositRatesData={depositRatesData}
              mortgageRatesData={mortgageRatesData}
              onAskAi={handleAskAi}
            />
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
    <div
      className={`flex flex-col min-h-screen w-full max-w-full ${isLightModule ? 'theme-light' : 'font-sans'}`}
      style={{
        background: isLightModule ? 'var(--le-bg-paper)' : 'var(--bg-dark)',
      }}
    >
      <div className={`${isLightModule ? '' : 'app-content-wrapper'} flex flex-col flex-1 w-full min-w-0`}>
        {activeTab === 'math' ? (
        /* Premium Paid Pro Workspace Header - Standard Header Style with Left Exit Button */
        <header className="app-header flex-shrink-0 relative">
          {/* Left Corner: Back to free button */}
          <div className="absolute left-4 md:left-8 top-1/2 -translate-y-1/2 z-50">
            <button 
              onClick={() => setActiveTab('volume')}
              className="px-3 py-1.5 md:px-4 md:py-2 text-[10px] md:text-xs font-bold uppercase tracking-wider rounded-lg border border-[var(--accent-danger)]/30 bg-[var(--accent-danger)]/10 text-[var(--accent-danger)] hover:bg-[var(--accent-danger)] hover:text-white transition-all active:scale-95 cursor-pointer"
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
        <EditorialHeader
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          dataFreshnessText={dataFreshnessText}
          isAiOpen={isAiOpen}
          onToggleAi={() => {
            setIsAiOpen(!isAiOpen);
            setShowAiWelcome(false);
          }}
          onLogout={handleLogout}
        />
      )}

      {/* Main Content Area */}
      <main
        className={
          isLightModule
            ? 'le-main-light flex-1 relative min-w-0 w-full max-w-full box-border'
            : 'flex-1 px-4 py-6 md:px-8 md:py-8 relative min-w-0 w-full max-w-full box-border'
        }
      >
        <div className="w-full min-w-0 max-w-full box-border">
          {isDataLoading ? (
            isLightModule ? (
              <div className="le-module-container">
                <div
                  style={{
                    minHeight: '320px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '12px',
                    background: 'var(--le-bg-panel)',
                    border: '1px solid var(--le-rule-soft)',
                    borderRadius: '4px',
                    padding: '32px',
                    textAlign: 'center',
                  }}
                >
                  <Loader2 size={32} className="animate-spin" style={{ color: 'var(--le-accent)' }} />
                  <h3 style={{ margin: 0, fontSize: '20px', fontWeight: 600 }}>Изтегляне на данни…</h3>
                  <p style={{ margin: 0, fontSize: '14px', color: 'var(--le-text-muted)', maxWidth: '420px' }}>
                    Синхронизиране с базата данни (Firestore). Моля изчакайте секунда…
                  </p>
                </div>
              </div>
            ) : (
              <div className="glass-panel min-h-[400px] flex items-center justify-center flex-col gap-4 text-center">
                <div className="p-4 bg-white/5 rounded-full mb-2">
                  <Loader2 size={48} className="text-[var(--primary)] animate-spin" />
                </div>
                <h3 className="text-xl font-medium text-white">Изтегляне на данни...</h3>
                <p className="text-[var(--text-muted)] max-w-md">
                  Синхронизиране с базата данни (Firestore). Моля изчакайте секунда...
                </p>
              </div>
            )
          ) : activeTab === 'admin' && isAdmin ? (
            <AdminPanel 
              onKnowledgeBaseUpload={handleKbUpload} 
              onEcbRatesUpload={(data) => setEcbRatesData(data)} 
              onMarketRatesUpload={(data) => setMarketRatesData(data)}
              onMortgageRatesUpload={(data) => setMortgageRatesData(data)}
              onDepositRatesUpload={(data) => setDepositRatesData(data)}
            />
          ) : activeTab === 'volume' ? (
            <Dashboard
              depositRatesData={depositRatesData}
              mortgageRatesData={mortgageRatesData}
              onAskAi={handleAskAi}
            />
          ) : activeTab === 'ecb' ? (
            <EcbRates ratesData={ecbRatesData} setRatesData={setEcbRatesData} onAskAi={handleAskAi} />
          ) : activeTab === 'market' ? (
            <MarketRates 
              ratesData={marketRatesData} 
              setRatesData={setMarketRatesData} 
              onAskAi={handleAskAi} 
              ecbRatesData={ecbRatesData}
              onNavigateTab={setActiveTab}
            />
          ) : activeTab === 'mortgages' ? (
            <MortgageRates 
              ratesData={mortgageRatesData} 
              setRatesData={setMortgageRatesData} 
              onAskAi={handleAskAi} 
              ecbRatesData={ecbRatesData}
              onNavigateTab={setActiveTab}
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

      {/* AI Collapsible Sidebar — Restyled in Light Editorial */}
      <div className={`ai-sidebar theme-light ${isAiOpen ? 'open' : ''}`}>
        {/* Sidebar Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '16px 20px',
            borderBottom: '1px solid var(--le-rule)',
            background: 'var(--le-bg-paper)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              color: 'var(--le-accent)',
              fontWeight: 700,
              fontSize: '12px',
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
            }}
          >
            <Sparkles size={16} />
            <span>{t('ai.title')}</span>
          </div>
          <button
            type="button"
            onClick={() => setIsAiOpen(false)}
            aria-label="Затвори AI асистента"
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '8px',
              border: '1px solid var(--le-control-border)',
              background: 'transparent',
              color: 'var(--le-ink)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Active Context Banner */}
        <div
          style={{
            padding: '10px 20px',
            background: 'var(--le-bg-sunken)',
            borderBottom: '1px solid var(--le-rule)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '12px',
          }}
        >
          <span
            aria-hidden="true"
            style={{
              width: '7px',
              height: '7px',
              borderRadius: '999px',
              background: 'var(--le-accent)',
              flexShrink: 0,
            }}
          />
          <span style={{ color: 'var(--le-text-muted)' }}>{t('ai.context')}</span>
          <span style={{ color: 'var(--le-ink)', fontWeight: 600 }}>{getTabName(activeTab)}</span>
        </div>

        {/* Chat History Area */}
        <div
          className="flex-1 overflow-y-auto scrollbar-thin"
          style={{
            padding: '20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
            background: 'var(--le-bg-paper)',
          }}
        >
          {aiMessages.map((msg) => (
            <div
              key={msg.id}
              style={{
                display: 'flex',
                gap: '10px',
                maxWidth: '90%',
                marginLeft: msg.sender === 'user' ? 'auto' : undefined,
                marginRight: msg.sender === 'ai' ? 'auto' : undefined,
                flexDirection: msg.sender === 'user' ? 'row-reverse' : 'row',
              }}
            >
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  background: msg.sender === 'user' ? 'var(--le-accent)' : 'var(--le-bg-sunken)',
                  color: msg.sender === 'user' ? 'var(--le-bg-raised)' : 'var(--le-ink)',
                  border: msg.sender === 'user' ? 'none' : '1px solid var(--le-rule)',
                }}
              >
                {msg.sender === 'user' ? <User size={14} /> : <Bot size={14} />}
              </div>

              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: '8px',
                  lineHeight: 1.55,
                  fontSize: '13px',
                  background: msg.sender === 'user' ? 'var(--le-bg-sunken)' : 'var(--le-bg-raised)',
                  color: 'var(--le-ink-body)',
                  border:
                    msg.sender === 'user'
                      ? '1px solid var(--le-control-border)'
                      : '1px solid var(--le-rule-soft)',
                }}
              >
                {msg.text}
              </div>
            </div>
          ))}
        </div>

        {/* Chat Input Bar & Disclaimer */}
        <div
          style={{
            padding: '14px 20px 16px',
            borderTop: '1px solid var(--le-rule)',
            background: 'var(--le-bg-paper)',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (chatInput.trim()) {
                handleSendUserQuery(chatInput);
              }
            }}
            style={{ display: 'flex', gap: '8px' }}
          >
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Задайте въпрос за лихвите..."
              style={{
                flex: 1,
                height: '40px',
                fontSize: '13px',
                padding: '0 12px',
              }}
            />
            <button
              type="submit"
              aria-label="Изпрати въпроса"
              style={{
                width: '44px',
                height: '40px',
                borderRadius: '8px',
                border: 0,
                background: 'var(--le-accent)',
                color: 'var(--le-bg-raised)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <Send size={15} />
            </button>
          </form>
          <div
            style={{
              fontSize: '11px',
              color: 'var(--le-text-muted)',
              lineHeight: 1.45,
              textAlign: 'center',
            }}
          >
            Този AI модел анализира данни от Европейската централна банка и е конфигуриран от{' '}
            <strong style={{ color: 'var(--le-ink)', fontWeight: 600 }}>MV Consult Ltd</strong>.
          </div>
        </div>
      </div>

      {/* Floating AI trigger kept only when on 'math' tab (which still renders its standalone header) */}
      {activeTab === 'math' && showAiWelcome && (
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

      {activeTab === 'math' && (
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
      )}

      {/* Editorial Footer (§3.6 — no marquee) */}
      <footer
        className="theme-light w-full flex-shrink-0"
        style={{
          background: 'var(--le-bg-paper)',
          color: 'var(--le-text-muted)',
          fontFamily: 'var(--le-font-sans)',
        }}
      >
        <div className="le-footer-inner">
          <div
            style={{
              borderTop: '1px solid var(--le-rule)',
              paddingTop: '20px',
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '12px',
              fontSize: '12px',
              color: 'var(--le-text-muted)',
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px' }}>
              <span>© MV Consult Ltd · Лихвен анализатор Pro</span>
              {isAdmin && (
                <>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('prompter')}
                    style={{
                      background: 'transparent',
                      border: 0,
                      padding: '4px 6px',
                      cursor: 'pointer',
                      color: activeTab === 'prompter' ? 'var(--le-accent)' : 'var(--le-text-muted)',
                      fontWeight: activeTab === 'prompter' ? 600 : 400,
                      fontSize: '12px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <Tv size={12} />
                    <span>{t('nav.prompter')}</span>
                  </button>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('admin')}
                    style={{
                      background: 'transparent',
                      border: 0,
                      padding: '4px 6px',
                      cursor: 'pointer',
                      color: activeTab === 'admin' ? 'var(--le-accent)' : 'var(--le-text-muted)',
                      fontWeight: activeTab === 'admin' ? 600 : 400,
                      fontSize: '12px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <Upload size={12} />
                    <span>{t('nav.admin')}</span>
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={handleAuth}
                aria-label={currentUserEmail ? `Вписан като ${currentUserEmail} (Изход)` : 'Вход за администратор'}
                title={currentUserEmail ? `Вписан като ${currentUserEmail} (Изход)` : 'Вход'}
                style={{
                  background: 'transparent',
                  border: 0,
                  padding: '4px',
                  cursor: 'pointer',
                  color: 'var(--le-text-muted)',
                  display: 'inline-flex',
                  alignItems: 'center',
                }}
              >
                {currentUserEmail ? <Unlock size={12} /> : <Lock size={12} />}
              </button>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px' }}>
              <span>Свързани:</span>
              {relatedModules.map((mod, idx) => (
                <span key={mod.id} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  {idx > 0 && <span aria-hidden="true">·</span>}
                  <button
                    type="button"
                    onClick={() => setActiveTab(mod.id)}
                    style={{
                      background: 'transparent',
                      border: 0,
                      padding: 0,
                      cursor: 'pointer',
                      color: 'var(--le-accent)',
                      fontSize: '12px',
                      textDecoration: 'underline',
                      textUnderlineOffset: '2px',
                    }}
                  >
                    {mod.label}
                  </button>
                </span>
              ))}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;

