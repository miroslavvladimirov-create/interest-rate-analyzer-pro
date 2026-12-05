import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { 
  Play, Pause, RotateCcw, AlignLeft, AlignCenter, 
  Tv, Settings, Plus, Trash2, ArrowUp, ArrowDown, 
  X, Sparkles, Layout, Eye, EyeOff, Info
} from 'lucide-react';

// Historical Fallback Data (matching database schemas)
const fallbackEcb = [
  { date: '2024-12-18', dfr: 3.00, mro: 3.15, mlf: 3.40 },
  { date: '2025-02-05', dfr: 2.75, mro: 2.90, mlf: 3.15 },
  { date: '2025-03-12', dfr: 2.50, mro: 2.65, mlf: 2.90 },
  { date: '2025-04-23', dfr: 2.25, mro: 2.40, mlf: 2.65 },
  { date: '2025-06-11', dfr: 2.00, mro: 2.15, mlf: 2.40 },
  { date: '2026-06-17', dfr: 2.25, mro: 2.40, mlf: 2.65 },
];

const fallbackDeposits = [
  { date: '2025-12-01', composite_U2: 2.30, composite_BG: 1.28 },
];

const fallbackMortgages = [
  { date: '2025-04-15', interest_upTo1y_BG: 2.47, aprc_upTo1y_BG: 2.73 },
];

interface PresentationStep {
  id: string;
  title: string;
  script: string;
  targetTab: string;
}

const getTabLabel = (tab: string) => {
  switch (tab) {
    case 'intro': return '🎬 Старт';
    case 'ecb': return '🇪🇺 ЕЦБ лихви';
    case 'market': return '📈 Пазарни лихви';
    case 'mortgages': return '🏠 Ипотечни лихви';
    case 'deposits': return '🐷 Депозити';
    case 'volume': return '📊 Кредитни обеми';
    case 'math': return '🧮 Модел';
    case 'outro': return '🎬 Край';
    default: return tab;
  }
};

const getTabColorClass = (tab: string) => {
  switch (tab) {
    case 'intro': return 'bg-slate-500/10 border-slate-500/30 text-slate-400';
    case 'ecb': return 'bg-blue-500/10 border-blue-500/30 text-blue-400';
    case 'market': return 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400';
    case 'mortgages': return 'bg-amber-500/10 border-amber-500/30 text-amber-400';
    case 'deposits': return 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400';
    case 'volume': return 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400';
    case 'math': return 'bg-purple-500/10 border-purple-500/30 text-purple-400';
    case 'outro': return 'bg-pink-500/10 border-pink-500/30 text-pink-400';
    default: return 'bg-gray-500/10 border-gray-500/30 text-gray-400';
  }
};

interface ObsPrompterProps {
  isObsMode: boolean;
  setIsObsMode: (val: boolean) => void;
  isCleanPresentationMode: boolean;
  setIsCleanPresentationMode: (val: boolean) => void;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  ecbData: any[];
  marketData: any[];
  mortgageData: any[];
  depositData: any[];
}

export default function ObsPrompter({
  isObsMode,
  setIsObsMode,
  isCleanPresentationMode,
  setIsCleanPresentationMode,
  activeTab,
  setActiveTab,
  ecbData,
  marketData,
  mortgageData,
  depositData
}: ObsPrompterProps) {
  
  // ----------------------------------------------------
  // DATA EXTRACTION & TEMPLATE PRE-POPULATION
  // ----------------------------------------------------
  const currentEcb = useMemo(() => {
    const data = ecbData.length > 0 ? ecbData : fallbackEcb;
    return data[data.length - 1] || { mro: 2.40, dfr: 2.25 };
  }, [ecbData]);

  const currentDeposit = useMemo(() => {
    const data = depositData.length > 0 ? depositData : fallbackDeposits;
    return data[data.length - 1] || { composite_BG: 1.28, composite_U2: 2.30 };
  }, [depositData]);

  const currentMortgage = useMemo(() => {
    const data = mortgageData.length > 0 ? mortgageData : fallbackMortgages;
    return data[data.length - 1] || { interest_upTo1y_BG: 2.47, aprc_upTo1y_BG: 2.73 };
  }, [mortgageData]);

  const currentMarket = useMemo(() => {
    const data = marketData && marketData.length > 0 ? marketData : [];
    const historicalData = data.filter((item: any) => item.type === 'history');
    return historicalData[historicalData.length - 1] || {
      estr: 2.41, euribor3m: 2.52, euribor6m: 2.50
    };
  }, [marketData]);

  const defaultSteps: PresentationStep[] = useMemo(() => [
    {
      id: 'step-intro',
      title: '1. Начало (Заставка)',
      targetTab: 'intro',
      script: `Приветствам Ви в този нов епизод! Днес ще направим подробен лихвен анализ на пазара у нас и в Еврозоната. Моля, настанете се удобно. Започваме веднага!`
    },
    {
      id: 'step-1',
      title: '2. Лихвена политика на ЕЦБ (MRO & DFR)',
      targetTab: 'ecb',
      script: `Здравейте! Днес ще направим бърз преглед на лихвените нива на Европейската централна банка.

Основната лихва по операциите по рефинансиране (MRO) в момента е на ниво от ${currentEcb.mro.toFixed(2)}%, а лихвата по депозитното улеснение (DFR) е ${currentEcb.dfr.toFixed(2)}%.

Тези референтни лихви задават темпото за целия финансов сектор в Еврозоната и оказват непряко влияние и върху лихвите у нас. Както се вижда на интерактивната графика, лихвите на ЕЦБ се стабилизират, давайки ни по-голяма предвидимост за следващите месеци.`
    },
    {
      id: 'step-2',
      title: '3. Сравнение на лихвите по Депозити',
      targetTab: 'deposits',
      script: `Преминаваме към лихвите по депозитите за домакинствата. Този показател е изключително интересен, тъй като очертава сериозен спред между България и Еврозоната.

У нас среднопретеглената лихва по депозитите е около ${currentDeposit.composite_BG.toFixed(2)}%, докато средното ниво за Еврозоната възлиза на ${currentDeposit.composite_U2.toFixed(2)}%.

Тази висока ликвидност в българските банки им позволява да държат цената на спестяванията ниска, което в последствие се отразява и на изключително евтиното финансиране при кредитите.`
    },
    {
      id: 'step-3',
      title: '4. Ипотечен пазар и Обеми',
      targetTab: 'mortgages',
      script: `Накрая, нека обърнем поглед към най-горещата тема – българския ипотечен пазар.

Средната договорена лихва по жилищните кредити у нас остава рекордно ниска – около ${typeof currentMortgage.interest_upTo1y_BG === 'number' ? currentMortgage.interest_upTo1y_BG.toFixed(2) : '—'}%, а средният Годишен процент на разходите (ГПР) се движи около ${typeof currentMortgage.aprc_upTo1y_BG === 'number' ? currentMortgage.aprc_upTo1y_BG.toFixed(2) : '—'}%.

Общият ипотечен обем в нашата база данни възлиза на над 51 милиона евро от общо 66 милиона обем на кредитите. Това съставлява лъвския дял от над 76 процента, поддържайки силен темп на купувачите на недвижими имоти.`
    },
    {
      id: 'step-outro',
      title: '5. Край (Заставка)',
      targetTab: 'outro',
      script: `Това беше всичко за днешния епизод! Благодарим Ви за вниманието. Посетете www.mvconsult.bg за безплатна консултация с нашите експерти и се абонирайте за канала. До нови срещи!`
    }
  ], [currentEcb, currentDeposit, currentMortgage]);

  // ----------------------------------------------------
  // STATES & REF
  // ----------------------------------------------------
  const [steps, setSteps] = useState<PresentationStep[]>(() => {
    const saved = localStorage.getItem('obs_presentation_steps');
    return saved ? JSON.parse(saved) : defaultSteps;
  });

  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [scrollSpeed, setScrollSpeed] = useState(3); // 1 to 10
  const [fontSize, setFontSize] = useState(36); // px
  const [columnWidth, setColumnWidth] = useState<'narrow' | 'medium' | 'wide'>('medium');
  const [isMirrored, setIsMirrored] = useState(false);
  const [alignment, setAlignment] = useState<'left' | 'center'>('left');
  const [theme, setTheme] = useState<'black-green' | 'black-white' | 'black-yellow'>('black-green');
  const [showMarker, setShowMarker] = useState(true);
  const [isEditorOpen, setIsEditorOpen] = useState(true);
  const [isCopied, setIsCopied] = useState(false);
  const [editorMode, setEditorMode] = useState<'lego' | 'text'>('lego');

  // References for scrolling
  const scrollRef = useRef<HTMLDivElement>(null);
  const pipScrollRef = useRef<HTMLDivElement>(null);

  // Document Picture-in-Picture window reference
  const [pipWindow, setPipWindow] = useState<Window | null>(null);
  const [pipContainer, setPipContainer] = useState<HTMLDivElement | null>(null);

  const activeStep = steps[currentStepIndex] || steps[0] || { title: '', script: '', targetTab: 'ecb' };

  // Set values from URL query parameters (speed, size, sequence steps) on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    
    // Parse scroll speed
    const speedParam = params.get('speed');
    if (speedParam) {
      const parsedSpeed = parseInt(speedParam, 10);
      if (!isNaN(parsedSpeed) && parsedSpeed >= 1 && parsedSpeed <= 10) {
        setScrollSpeed(parsedSpeed);
      }
    }
    
    // Parse font size
    const sizeParam = params.get('size');
    if (sizeParam) {
      const parsedSize = parseInt(sizeParam, 10);
      if (!isNaN(parsedSize) && parsedSize >= 10 && parsedSize <= 100) {
        setFontSize(parsedSize);
      }
    }

    // Parse sequence steps
    const isClean = params.get('clean') === 'true' || params.get('presentation') === 'true' || params.get('obs') === 'true';
    const seqParam = params.get('sequence');
    if (isClean && seqParam) {
      const tabs = seqParam.split(',').map(s => s.trim());
      const normalizedSteps = tabs.map((tab, idx) => {
        let targetTab = tab;
        if (targetTab === 'mortages') targetTab = 'mortgages'; // Normalize spelling typo

        const existing = defaultSteps.find(s => s.targetTab === targetTab);
        return {
          id: "url-step-" + idx + "-" + targetTab,
          title: existing ? existing.title : "Сцена: " + getTabLabel(targetTab),
          targetTab: targetTab,
          script: existing ? existing.script : "Сценарий за " + getTabLabel(targetTab)
        };
      });
      if (normalizedSteps.length > 0) {
        setSteps(normalizedSteps);
      }
    }
  }, [defaultSteps]);

  // Sync steps changes to local storage
  useEffect(() => {
    localStorage.setItem('obs_presentation_steps', JSON.stringify(steps));
  }, [steps]);

  // Generated URL for OBS Browser Source
  const generatedObsLink = useMemo(() => {
    const tabSequence = steps.map(s => s.targetTab).join(',');
    const baseUrl = window.location.origin + "/app/";
    const params = new URLSearchParams();
    params.set('clean', 'true');
    params.set('sequence', tabSequence);
    params.set('speed', String(scrollSpeed));
    params.set('size', String(fontSize));
    return baseUrl + "?" + params.toString();
  }, [steps, scrollSpeed, fontSize]);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(generatedObsLink);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  // Auto-switch main app tab when active step changes (only in presentation or OBS mode, and not when editing)
  useEffect(() => {
    if (!isObsMode && !isCleanPresentationMode) return;
    if (activeTab === 'prompter') return;
    if (activeStep && activeStep.targetTab && activeTab !== activeStep.targetTab) {
      setActiveTab(activeStep.targetTab);
    }
  }, [currentStepIndex, activeStep, activeTab, setActiveTab, isObsMode, isCleanPresentationMode]);

  // ----------------------------------------------------
  // AUTO SCROLL LOGIC
  // ----------------------------------------------------
  useEffect(() => {
    if (!isPlaying) return;
    
    let animationFrameId: number;
    
    const scrollLoop = () => {
      // Scroll both containers if they exist (main UI preview and floating PiP window)
      const mainContainer = scrollRef.current;
      const pipContainerEl = pipScrollRef.current;
      
      const speedFactor = scrollSpeed * 0.25; // Speed modifier

      if (mainContainer) {
        mainContainer.scrollTop += speedFactor;
        if (mainContainer.scrollTop >= mainContainer.scrollHeight - mainContainer.clientHeight - 2) {
          setIsPlaying(false);
        }
      }
      
      if (pipContainerEl) {
        pipContainerEl.scrollTop += speedFactor;
        if (pipContainerEl.scrollTop >= pipContainerEl.scrollHeight - pipContainerEl.clientHeight - 2) {
          setIsPlaying(false);
        }
      }

      animationFrameId = requestAnimationFrame(scrollLoop);
    };

    animationFrameId = requestAnimationFrame(scrollLoop);
    return () => cancelAnimationFrame(animationFrameId);
  }, [isPlaying, scrollSpeed]);

  // Reset scroll position on active step change
  useEffect(() => {
    setIsPlaying(false);
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
    if (pipScrollRef.current) pipScrollRef.current.scrollTop = 0;
  }, [currentStepIndex]);

  // ----------------------------------------------------
  // KEYBOARD SHORTCUTS HANDLER
  // ----------------------------------------------------
  const handleKeyDown = (e: KeyboardEvent) => {
    // Avoid triggering when editing text fields in the builder
    const target = e.target as HTMLElement;
    if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
      return;
    }

    if (e.code === 'Space') {
      e.preventDefault();
      setIsPlaying(prev => !prev);
    } else if (e.code === 'ArrowRight' || e.code === 'PageDown') {
      e.preventDefault();
      goToNextStep();
    } else if (e.code === 'ArrowLeft' || e.code === 'PageUp') {
      e.preventDefault();
      goToPrevStep();
    } else if (e.code === 'ArrowUp') {
      e.preventDefault();
      setScrollSpeed(prev => Math.min(prev + 1, 10));
    } else if (e.code === 'ArrowDown') {
      e.preventDefault();
      setScrollSpeed(prev => Math.max(prev - 1, 1));
    } else if (e.key.toLowerCase() === 'r') {
      e.preventDefault();
      resetScroll();
    } else if (e.code === 'Escape') {
      e.preventDefault();
      setIsObsMode(false);
      if (pipWindow) {
        pipWindow.close();
      }
    }
  };

  useEffect(() => {
    // Attach listener to main window
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [currentStepIndex, steps, isPlaying, scrollSpeed, pipWindow]);

  // Handle PiP keydown forwarding
  useEffect(() => {
    if (pipWindow) {
      pipWindow.addEventListener('keydown', handleKeyDown);
      return () => {
        pipWindow.removeEventListener('keydown', handleKeyDown);
      };
    }
  }, [pipWindow, currentStepIndex, steps, isPlaying, scrollSpeed]);

  // ----------------------------------------------------
  // NAVIGATION ACTIONS
  // ----------------------------------------------------
  const goToNextStep = () => {
    setCurrentStepIndex(prev => (prev + 1) % steps.length);
  };

  const goToPrevStep = () => {
    setCurrentStepIndex(prev => (prev - 1 + steps.length) % steps.length);
  };

  const resetScroll = () => {
    setIsPlaying(false);
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
    if (pipScrollRef.current) pipScrollRef.current.scrollTop = 0;
  };

  // ----------------------------------------------------
  // DOCUMENT PICTURE IN PICTURE (PiP)
  // ----------------------------------------------------
  const togglePiP = async () => {
    if (pipWindow) {
      pipWindow.close();
      return;
    }

    if (!('documentPictureInPicture' in window)) {
      alert('Вашият браузър не поддържа Document Picture-in-Picture API. Моля, използвайте Google Chrome или Microsoft Edge за тази функция.');
      return;
    }

    try {
      const pipW = await (window as any).documentPictureInPicture.requestWindow({
        width: 600,
        height: 450,
      });

      const d = pipW.document;
      d.title = `Телепромптер - Стъпка ${currentStepIndex + 1}`;

      // Set styles on the PiP body
      d.body.style.backgroundColor = '#000000';
      d.body.style.margin = '0';
      d.body.style.padding = '0';
      d.body.style.overflow = 'hidden';
      d.body.style.height = '100vh';
      d.body.style.display = 'flex';
      d.body.style.flexDirection = 'column';

      // 1. Inject fonts and baseline styles
      const fontLink = d.createElement('link');
      fontLink.rel = 'stylesheet';
      fontLink.href = 'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700&display=swap';
      d.head.appendChild(fontLink);

      // 2. Clone all application style sheets
      Array.from(document.styleSheets).forEach((sheet) => {
        try {
          const style = d.createElement('style');
          let css = '';
          for (let i = 0; i < sheet.cssRules.length; i++) {
            css += sheet.cssRules[i].cssText;
          }
          style.appendChild(d.createTextNode(css));
          d.head.appendChild(style);
        } catch (e) {
          if (sheet.href) {
            const link = d.createElement('link');
            link.rel = 'stylesheet';
            link.href = sheet.href;
            d.head.appendChild(link);
          }
        }
      });

      // Create React portal target container
      const container = d.createElement('div');
      container.id = 'pip-teleprompter-root';
      container.className = 'w-full h-full flex flex-col';
      d.body.appendChild(container);

      // Listen for window close
      pipW.addEventListener('pagehide', () => {
        setPipWindow(null);
        setPipContainer(null);
      });

      setPipWindow(pipW);
      setPipContainer(container);
    } catch (err) {
      console.error('Failed to open PiP window:', err);
    }
  };

  // Close PiP on component unmount
  useEffect(() => {
    return () => {
      if (pipWindow) {
        pipWindow.close();
      }
    };
  }, [pipWindow]);

  // Update PiP window title on step change
  useEffect(() => {
    if (pipWindow) {
      pipWindow.document.title = `Телепромптер - Стъпка ${currentStepIndex + 1}: ${activeStep.title}`;
    }
  }, [currentStepIndex, activeStep, pipWindow]);

  // ----------------------------------------------------
  // STEP BUILDER / SEQUENCE EDITOR ACTIONS
  // ----------------------------------------------------
  const handleAddStep = () => {
    const newId = `step-${Date.now()}`;
    const newStep: PresentationStep = {
      id: newId,
      title: `Нова стъпка ${steps.length + 1}`,
      script: 'Напишете сценария за четене тук...',
      targetTab: 'volume'
    };
    setSteps([...steps, newStep]);
    setCurrentStepIndex(steps.length);
  };

  const handleDeleteStep = (indexToDelete: number) => {
    if (steps.length <= 1) {
      alert('Трябва да имате поне една стъпка в презентацията!');
      return;
    }
    const newSteps = steps.filter((_, idx) => idx !== indexToDelete);
    setSteps(newSteps);
    if (currentStepIndex >= newSteps.length) {
      setCurrentStepIndex(newSteps.length - 1);
    }
  };

  const handleMoveStep = (index: number, direction: 'up' | 'down') => {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === steps.length - 1) return;

    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    const newSteps = [...steps];
    
    // Swap items
    const temp = newSteps[index];
    newSteps[index] = newSteps[targetIndex];
    newSteps[targetIndex] = temp;
    
    setSteps(newSteps);
    setCurrentStepIndex(targetIndex);
  };

  const handleUpdateStepField = (index: number, field: keyof PresentationStep, value: string) => {
    const newSteps = [...steps];
    newSteps[index] = {
      ...newSteps[index],
      [field]: value
    };
    setSteps(newSteps);
  };

  const handleResetToDefault = () => {
    if (window.confirm('Сигурни ли сте, че искате да нулирате презентацията до фабричната схема (ЕЦБ -> Депозити -> Ипотеки)?')) {
      setSteps(defaultSteps);
      setCurrentStepIndex(0);
    }
  };

  // ----------------------------------------------------
  // RENDERING HELPERS & CLASS BINDERS
  // ----------------------------------------------------
  const getThemeClasses = () => {
    switch (theme) {
      case 'black-green': return 'bg-black text-[var(--accent-green)]';
      case 'black-white': return 'bg-black text-white';
      case 'black-yellow': return 'bg-black text-[#ffea00]';
      default: return 'bg-black text-[var(--accent-green)]';
    }
  };

  const getWidthClass = () => {
    switch (columnWidth) {
      case 'narrow': return 'max-w-[450px]';
      case 'medium': return 'max-w-[700px]';
      case 'wide': return 'max-w-[950px]';
      default: return 'max-w-[700px]';
    }
  };

  const getAlignmentClass = () => {
    return alignment === 'center' ? 'text-center' : 'text-left';
  };

  // ----------------------------------------------------
  // INTERNAL PROMPTER LAYOUT (REUSABLE PORTAL COMPONENT)
  // ----------------------------------------------------
  const renderPrompterTextOnly = (refObj: React.RefObject<HTMLDivElement | null>) => {
    return (
      <div className={`relative flex-1 flex flex-col overflow-hidden w-full h-full ${getThemeClasses()}`}>
        {/* Floating Reading Marker Guide Line */}
        {showMarker && (
          <div className="absolute top-[35%] left-0 right-0 h-0.5 border-t-2 border-dashed border-red-500 opacity-60 z-30 pointer-events-none flex justify-between px-2 items-center">
            <span className="text-[10px] text-red-500 font-bold bg-black px-1.5 rounded -translate-y-1.5 uppercase select-none">Поглед тук ◀</span>
            <span className="text-[10px] text-red-500 font-bold bg-black px-1.5 rounded -translate-y-1.5 uppercase select-none">▶ Поглед тук</span>
          </div>
        )}

        {/* Scrollable Container */}
        <div 
          ref={refObj}
          className="flex-1 overflow-y-auto px-6 py-[35vh] scroll-smooth select-none scrollbar-none"
          style={{ 
            fontSize: `${fontSize}px`, 
            lineHeight: '1.6',
            transform: isMirrored ? 'scaleX(-1)' : 'none'
          }}
        >
          <div className={`mx-auto font-bold tracking-wide transition-all ${getWidthClass()} ${getAlignmentClass()}`}>
            {activeStep.script.split('\n\n').map((para, idx) => (
              <p key={idx} className="mb-8 whitespace-pre-wrap">
                {para}
              </p>
            ))}
          </div>
        </div>
      </div>
    );
  };

  // Render control buttons in PiP or fullscreen layout for quick access
  const renderFloatingControls = () => {
    return (
      <div className="flex flex-wrap items-center justify-center gap-4 py-3 px-6 bg-[#0c121e] border-t border-[var(--border-color)] text-xs z-50">
        <div className="flex items-center gap-2">
          <button 
            onClick={goToPrevStep}
            className="p-2 rounded bg-white/5 border border-white/10 hover:bg-white/15 text-white active:scale-95 transition-all"
            title="Предишна сцена (Стрелка Наляво)"
          >
            ◀ Предишна
          </button>
          
          <div className="px-3 py-1.5 rounded bg-white/10 text-white font-bold">
            {currentStepIndex + 1} / {steps.length}
          </div>

          <button 
            onClick={goToNextStep}
            className="p-2 rounded bg-white/5 border border-white/10 hover:bg-white/15 text-white active:scale-95 transition-all"
            title="Следваща сцена (Стрелка Надясно)"
          >
            Следваща ▶
          </button>
        </div>

        <div className="w-px h-6 bg-white/10 hidden md:block"></div>

        <div className="flex items-center gap-2">
          <button 
            onClick={() => setIsPlaying(!isPlaying)}
            className={`p-2 rounded-full flex items-center justify-center font-bold text-black ${isPlaying ? 'bg-amber-400 hover:bg-amber-300' : 'bg-[var(--primary)] hover:brightness-110'} active:scale-95 transition-all`}
            style={{ width: '36px', height: '36px' }}
            title="Старт/Пауза (Интервал)"
          >
            {isPlaying ? <Pause size={16} fill="black" /> : <Play size={16} fill="black" className="ml-0.5" />}
          </button>
          
          <button 
            onClick={resetScroll}
            className="p-2 rounded bg-white/5 border border-white/10 hover:bg-white/15 text-white active:scale-95 transition-all"
            title="Рестарт (Бутон R)"
          >
            <RotateCcw size={14} />
          </button>
        </div>

        <div className="w-px h-6 bg-white/10 hidden md:block"></div>

        {/* Speed indicator */}
        <div className="flex items-center gap-2 text-[var(--text-muted)]">
          <span>Скорост:</span>
          <span className="font-bold text-white text-xs px-2 py-0.5 rounded bg-black/40 border border-white/5">
            {scrollSpeed}
          </span>
          <input 
            type="range"
            min="1"
            max="10"
            value={scrollSpeed}
            onChange={(e) => setScrollSpeed(Number(e.target.value))}
            className="w-20 accent-[var(--primary)] h-1 rounded"
          />
        </div>

        {/* Font size */}
        <div className="flex items-center gap-2 text-[var(--text-muted)]">
          <span>Шрифт:</span>
          <button 
            onClick={() => setFontSize(prev => Math.max(prev - 4, 16))}
            className="w-6 h-6 rounded bg-white/5 border border-white/10 hover:bg-white/10 text-white font-bold flex items-center justify-center"
          >
            -
          </button>
          <span className="font-bold text-white text-xs w-6 text-center">{fontSize}</span>
          <button 
            onClick={() => setFontSize(prev => Math.min(prev + 4, 80))}
            className="w-6 h-6 rounded bg-white/5 border border-white/10 hover:bg-white/10 text-white font-bold flex items-center justify-center"
          >
            +
          </button>
        </div>
      </div>
    );
  };

  // ----------------------------------------------------
  // DYNAMIC STAT CARDS FOR PIP SIDEBAR
  // ----------------------------------------------------
  const renderPipDataCards = () => {
    const tab = activeStep.targetTab;
    const mro = currentEcb.mro;
    const dfr = currentEcb.dfr;
    const depBg = currentDeposit.composite_BG;
    const depEu = currentDeposit.composite_U2;
    const mortInt = currentMortgage.interest_upTo1y_BG;
    const mortApr = currentMortgage.aprc_upTo1y_BG;
    const estr = currentMarket.estr;
    const eur3m = currentMarket.euribor3m;

    switch (tab) {
      case 'ecb':
        return (
          <div className="flex flex-col gap-2">
            <div className="p-2.5 rounded-lg bg-blue-500/10 border border-blue-500/25 flex flex-col gap-0.5">
              <span className="text-[9px] text-blue-400 font-semibold uppercase tracking-wider">MRO (Основна)</span>
              <span className="text-sm font-extrabold text-white">{mro.toFixed(2)}%</span>
            </div>
            <div className="p-2.5 rounded-lg bg-blue-500/10 border border-blue-500/25 flex flex-col gap-0.5">
              <span className="text-[9px] text-blue-400 font-semibold uppercase tracking-wider">DFR (Депозитна)</span>
              <span className="text-sm font-extrabold text-white">{dfr.toFixed(2)}%</span>
            </div>
          </div>
        );
      case 'deposits':
        return (
          <div className="flex flex-col gap-2">
            <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25 flex flex-col gap-0.5">
              <span className="text-[9px] text-emerald-400 font-semibold uppercase tracking-wider">Депозити БГ</span>
              <span className="text-sm font-extrabold text-white">{depBg.toFixed(2)}%</span>
            </div>
            <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25 flex flex-col gap-0.5">
              <span className="text-[9px] text-emerald-400 font-semibold uppercase tracking-wider">Депозити ЕЗ</span>
              <span className="text-sm font-extrabold text-white">{depEu.toFixed(2)}%</span>
            </div>
            <div className="p-2 rounded-lg bg-white/5 border border-white/10 flex flex-col gap-0.5">
              <span className="text-[9px] text-gray-400 font-semibold uppercase tracking-wider">Спред (ЕЗ - БГ)</span>
              <span className="text-xs font-bold text-white">{(depEu - depBg).toFixed(2)}%</span>
            </div>
          </div>
        );
      case 'mortgages':
        return (
          <div className="flex flex-col gap-2">
            <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/25 flex flex-col gap-0.5">
              <span className="text-[9px] text-amber-400 font-semibold uppercase tracking-wider">Ипотечна Лихва</span>
              <span className="text-sm font-extrabold text-white">{typeof mortInt === 'number' ? `${mortInt.toFixed(2)}%` : '—'}</span>
            </div>
            <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/25 flex flex-col gap-0.5">
              <span className="text-[9px] text-amber-400 font-semibold uppercase tracking-wider">ГПР (APRC)</span>
              <span className="text-sm font-extrabold text-white">{typeof mortApr === 'number' ? `${mortApr.toFixed(2)}%` : '—'}</span>
            </div>
          </div>
        );
      case 'volume':
        return (
          <div className="flex flex-col gap-2">
            <div className="p-2.5 rounded-lg bg-cyan-500/10 border border-cyan-500/25 flex flex-col gap-0.5">
              <span className="text-[9px] text-cyan-400 font-semibold uppercase tracking-wider">Общ Обем</span>
              <span className="text-sm font-extrabold text-white">66.82M €</span>
            </div>
            <div className="p-2.5 rounded-lg bg-cyan-500/10 border border-cyan-500/25 flex flex-col gap-0.5">
              <span className="text-[9px] text-cyan-400 font-semibold uppercase tracking-wider">Ипотечен дял</span>
              <span className="text-sm font-extrabold text-white">76.6%</span>
            </div>
            <div className="p-2 rounded-lg bg-white/5 border border-white/10 flex flex-col gap-0.5">
              <span className="text-[9px] text-gray-400 font-semibold uppercase tracking-wider">Брой сделки</span>
              <span className="text-xs font-bold text-white">719</span>
            </div>
          </div>
        );
      case 'market':
        return (
          <div className="flex flex-col gap-2">
            <div className="p-2.5 rounded-lg bg-indigo-500/10 border border-indigo-500/25 flex flex-col gap-0.5">
              <span className="text-[9px] text-indigo-400 font-semibold uppercase tracking-wider">€STR Overnight</span>
              <span className="text-sm font-extrabold text-white">{estr.toFixed(2)}%</span>
            </div>
            <div className="p-2.5 rounded-lg bg-indigo-500/10 border border-indigo-500/25 flex flex-col gap-0.5">
              <span className="text-[9px] text-indigo-400 font-semibold uppercase tracking-wider">Euribor 3M</span>
              <span className="text-sm font-extrabold text-white">{eur3m.toFixed(3)}%</span>
            </div>
          </div>
        );
      case 'math':
        return (
          <div className="flex flex-col gap-2">
            <div className="p-2.5 rounded-lg bg-purple-500/10 border border-purple-500/25 flex flex-col gap-0.5">
              <span className="text-[9px] text-purple-400 font-semibold uppercase tracking-wider">Бинарен Индекс</span>
              <span className="text-sm font-extrabold text-white">1.42</span>
            </div>
            <div className="p-2 rounded-lg bg-white/5 border border-white/10 flex flex-col gap-0.5">
              <span className="text-[9px] text-gray-400 font-semibold uppercase tracking-wider">Спред спрямо ЕЦБ</span>
              <span className="text-xs font-bold text-white">Стабилен</span>
            </div>
          </div>
        );
      default:
        return (
          <div className="text-[10px] text-gray-500 text-center italic py-4">
            Няма конкретни данни за тази сцена
          </div>
        );
    }
  };

  // ----------------------------------------------------
  // FULL SCREEN OBS OVERLAY RENDER MODE
  // ----------------------------------------------------
  if (isObsMode) {
    return (
      <div className="fixed inset-0 bg-black z-[9999] flex flex-col h-screen w-screen overflow-hidden">
        {/* Fullscreen Teleprompter */}
        {renderPrompterTextOnly(scrollRef)}
        
        {/* Floating Exit and Settings trigger in top right corner */}
        <div className="absolute top-4 right-4 flex items-center gap-2 z-50">
          <div className="bg-black/60 backdrop-blur border border-white/10 rounded-lg p-1.5 text-[10px] text-white flex items-center gap-1.5 opacity-40 hover:opacity-100 transition-opacity">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse"></span>
            <span>OBS РЕЖИМ (Цял Екран)</span>
            <span className="text-[var(--text-muted)] border-l border-white/10 pl-1.5">Стрелка Л/Д за сцени</span>
          </div>
          
          <button 
            onClick={() => setIsObsMode(false)}
            className="px-3 py-1.5 bg-red-500/20 text-red-500 hover:bg-red-500 hover:text-white rounded-lg border border-red-500/30 text-xs font-bold transition-all active:scale-95 flex items-center gap-1"
          >
            <X size={14} />
            <span>Изход (Esc)</span>
          </button>
        </div>

        {/* Floating Marker Switcher on left corner */}
        <div className="absolute top-4 left-4 flex items-center gap-1 z-50">
          <button 
            onClick={() => setShowMarker(!showMarker)}
            className={`p-1.5 rounded border text-[10px] font-semibold transition-all ${
              showMarker 
                ? 'bg-amber-500/10 border-amber-500/30 text-amber-500' 
                : 'bg-white/5 border-white/10 text-gray-400'
            }`}
          >
            Маркер: {showMarker ? 'ВКЛ' : 'ИЗКЛ'}
          </button>
          
          <button 
            onClick={() => setIsMirrored(!isMirrored)}
            className={`p-1.5 rounded border text-[10px] font-semibold transition-all ${
              isMirrored 
                ? 'bg-purple-500/10 border-purple-500/30 text-purple-400' 
                : 'bg-white/5 border-white/10 text-gray-400'
            }`}
            title="Хоризонтално огледално обръщане на текста"
          >
            Огледален: {isMirrored ? 'ДА' : 'НЕ'}
          </button>
        </div>

        {/* Static controls at bottom */}
        {renderFloatingControls()}
      </div>
    );
  }

  // ----------------------------------------------------
  // STANDARD TAB VIEW LAYOUT (DASHBOARD PREVIEW & EDITOR)
  // ----------------------------------------------------
  return (
    <div className="flex flex-col gap-6 w-full">
      {/* Tab Header Header */}
      <div className="glass-panel flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl md:text-2xl font-bold text-white flex items-center gap-2">
            <Tv className="text-[var(--primary)]" />
            OBS Телепромптер и Презентационен Режим
          </h2>
          <p className="text-[var(--text-muted)] text-sm mt-1">
            Синхронизирайте сценария за четене на Elgato Prompter с автоматично превключване на графиките на ЕЦБ, депозитите и ипотеките.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
          {/* Mode Selector Toggle */}
          <div className="flex bg-white/5 border border-white/10 p-0.5 rounded-lg flex-shrink-0 mr-2">
            <button 
              onClick={() => setEditorMode('lego')}
              className={editorMode === 'lego' ? 'px-3 py-1.5 rounded-md text-xs font-bold bg-[var(--primary)] text-black flex items-center gap-1.5 transition-all cursor-pointer' : 'px-3 py-1.5 rounded-md text-xs font-semibold text-gray-400 hover:text-white flex items-center gap-1.5 transition-all cursor-pointer'}
            >
              <Layout size={12} />
              <span>🧱 Лего Схема</span>
            </button>
            <button 
              onClick={() => setEditorMode('text')}
              className={editorMode === 'text' ? 'px-3 py-1.5 rounded-md text-xs font-bold bg-[var(--primary)] text-black flex items-center gap-1.5 transition-all cursor-pointer' : 'px-3 py-1.5 rounded-md text-xs font-semibold text-gray-400 hover:text-white flex items-center gap-1.5 transition-all cursor-pointer'}
            >
              <Sparkles size={12} />
              <span>📝 Текстов Промптер</span>
            </button>
          </div>

          {/* Picture in Picture */}
          <button 
            onClick={togglePiP}
            className={`btn border flex items-center gap-2 font-semibold ${
              pipWindow 
                ? 'bg-amber-500/10 border-amber-500 text-amber-500 font-bold' 
                : 'bg-white/5 border-white/10 text-white hover:bg-white/10'
            }`}
          >
            <Layout size={16} />
            <span>{pipWindow ? 'Затвори Картина в Картина' : 'Плаващ Промптер (PiP)'}</span>
          </button>

          {/* Clean Stream Mode */}
          <button 
            onClick={() => setIsCleanPresentationMode(!isCleanPresentationMode)}
            className={`btn border flex items-center gap-2 font-semibold ${
              isCleanPresentationMode 
                ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400 font-bold' 
                : 'bg-white/5 border-white/10 text-white hover:bg-white/10'
            }`}
            title="Скрива всички бутони и менюта от зрителния екран за чист запис в OBS"
          >
            {isCleanPresentationMode ? <EyeOff size={16} /> : <Eye size={16} />}
            <span>{isCleanPresentationMode ? 'Чист запис: ВКЛ' : 'Чист запис: ИЗКЛ'}</span>
          </button>

          {/* OBS Fullscreen */}
          <button 
            onClick={() => setIsObsMode(true)}
            className="btn btn-primary flex items-center gap-2"
          >
            <Tv size={16} />
            <span>Стартирай OBS Режим (Цял Екран)</span>
          </button>
        </div>
      </div>

      {editorMode === 'lego' ? (
        <div className="flex flex-col gap-6 w-full animate-fadeIn">
          {/* Lego Sequence Builder Board */}
          <div className="glass-panel border-white/10 p-6 rounded-xl border flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-white/5 pb-4 gap-4">
              <div>
                <h3 className="text-sm font-bold uppercase text-white tracking-wider flex items-center gap-2">
                  <Layout size={16} className="text-[var(--primary)]" />
                  Сглоби Своята Презентация (Лего блокчета)
                </h3>
                <p className="text-xs text-[var(--text-muted)] mt-1">
                  Подредете Вашите кубчета/графики в последователността, която искате да покажете в OBS. Всяка промяна обновява линка долу в реално време!
                </p>
              </div>
              
              <div className="flex gap-2 flex-shrink-0">
                <button 
                  onClick={handleResetToDefault}
                  className="px-3 py-1.5 text-xs font-semibold bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/20 rounded-lg active:scale-95 transition-all cursor-pointer"
                >
                  Нулиране
                </button>
                <button 
                  onClick={handleAddStep}
                  className="px-3 py-1.5 text-xs font-semibold bg-[var(--primary)]/10 text-[var(--primary)] hover:bg-[var(--primary)]/20 border border-[var(--primary)]/20 rounded-lg active:scale-95 transition-all flex items-center gap-1 cursor-pointer"
                >
                  <Plus size={12} />
                  <span>Добави кубче (Графика)</span>
                </button>
              </div>
            </div>

            {/* Lego Chain Display */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 py-2">
              {steps.map((step, idx) => {
                const isActive = idx === currentStepIndex;
                return (
                  <div 
                    key={step.id}
                    onClick={() => setCurrentStepIndex(idx)}
                    className={"relative p-4 rounded-xl border flex flex-col justify-between gap-3 transition-all cursor-pointer select-none bg-black/40 " + getTabColorClass(step.targetTab) + " " + (
                      isActive 
                        ? 'ring-2 ring-[var(--primary)] ring-offset-2 ring-offset-black scale-102 shadow-lg border-[var(--primary)]/50' 
                        : 'border-white/5 hover:border-white/20'
                    )}
                    style={{ minHeight: '140px' }}
                  >
                    {/* Lego Studs Graphic */}
                    <div className="flex gap-1.5 justify-center -mt-2.5 mb-1 opacity-40">
                      <span className="w-2.5 h-1.5 rounded-t bg-current"></span>
                      <span className="w-2.5 h-1.5 rounded-t bg-current"></span>
                      <span className="w-2.5 h-1.5 rounded-t bg-current"></span>
                    </div>

                    <div className="flex flex-col gap-1 overflow-hidden">
                      <span className="text-[9px] opacity-60 font-bold uppercase tracking-wider">Кубче " + (idx + 1) + "</span>
                      <input 
                        type="text"
                        value={step.title}
                        onChange={(e) => handleUpdateStepField(idx, 'title', e.target.value)}
                        onClick={(e) => e.stopPropagation()}
                        className="font-bold text-xs bg-transparent border-b border-transparent hover:border-white/20 focus:border-[var(--primary)] focus:outline-none text-white w-full py-0.5 truncate"
                        placeholder="Заглавие..."
                      />
                      
                      {/* Target Selector Dropdown inside the Lego block */}
                      <select 
                        value={step.targetTab}
                        onChange={(e: any) => handleUpdateStepField(idx, 'targetTab', e.target.value)}
                        onClick={(e) => e.stopPropagation()}
                        className="mt-1.5 text-[10px] py-1 px-1.5 bg-black/60 text-white border border-white/10 rounded focus:outline-none w-full cursor-pointer"
                      >
                        <option value="intro">🎬 Старт (Intro)</option>
                        <option value="ecb">🇪🇺 Лихви ЕЦБ</option>
                        <option value="market">📈 Пазарни лихви</option>
                        <option value="mortgages">🏠 Ипотеки</option>
                        <option value="deposits">🐷 Депозити</option>
                        <option value="volume">📊 Обеми</option>
                        <option value="math">🧮 Модел</option>
                        <option value="outro">🎬 Край (Outro)</option>
                      </select>
                    </div>

                    {/* Lego Block Controls */}
                    <div className="flex items-center justify-between border-t border-white/5 pt-2 mt-1">
                      <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                        <button 
                          disabled={idx === 0}
                          onClick={() => handleMoveStep(idx, 'up')} // moves left
                          className="p-1 rounded hover:bg-white/10 disabled:opacity-20 text-white disabled:pointer-events-none transition-colors cursor-pointer"
                          title="Премести наляво"
                        >
                          ◀
                        </button>
                        <button 
                          disabled={idx === steps.length - 1}
                          onClick={() => handleMoveStep(idx, 'down')} // moves right
                          className="p-1 rounded hover:bg-white/10 disabled:opacity-20 text-white disabled:pointer-events-none transition-colors cursor-pointer"
                          title="Премести надясно"
                        >
                          ▶
                        </button>
                      </div>
                      <button 
                        disabled={steps.length <= 1}
                        onClick={(e) => { e.stopPropagation(); handleDeleteStep(idx); }}
                        className="p-1 rounded hover:bg-red-500/20 text-red-400 disabled:opacity-20 disabled:pointer-events-none transition-colors cursor-pointer"
                        title="Изтрий блокче"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                );
              })}

              {/* Add Lego Block Card */}
              <div 
                onClick={handleAddStep}
                className="p-4 rounded-xl border border-dashed border-white/25 hover:border-[var(--primary)] hover:bg-[var(--primary)]/5 flex flex-col items-center justify-center gap-2 cursor-pointer transition-all min-h-[140px] text-gray-400 hover:text-white"
              >
                <Plus size={24} />
                <span className="text-[10px] font-bold uppercase tracking-wider">Добави блокче</span>
              </div>
            </div>
          </div>

          {/* OBS Link Generator details */}
          <div className="glass-panel flex flex-col gap-4">
            <div className="border-b border-white/5 pb-3">
              <h3 className="text-sm font-bold uppercase text-white tracking-wider flex items-center gap-2">
                <Sparkles size={16} className="text-[var(--primary)]" />
                Линк за Browser Source в OBS Studio
              </h3>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex gap-2">
                <input 
                  type="text"
                  readOnly
                  value={generatedObsLink}
                  className="flex-1 text-xs py-2.5 px-3 bg-black/50 border border-white/10 rounded-lg text-gray-300 font-mono focus:outline-none"
                  onClick={(e) => (e.target as HTMLInputElement).select()}
                />
                <button 
                  onClick={handleCopyLink}
                  className={isCopied ? 'px-4 py-2 rounded-lg text-xs font-bold bg-emerald-500 text-black shadow-[0_0_15px_rgba(16,185,129,0.3)] transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer whitespace-nowrap' : 'px-4 py-2 rounded-lg text-xs font-bold bg-[var(--primary)] text-black hover:brightness-110 transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer whitespace-nowrap'}
                >
                  {isCopied ? 'Копирано!' : 'Копирай'}
                </button>
              </div>
              
              <div className="p-3 rounded-lg bg-emerald-500/5 border border-emerald-500/10 flex items-start gap-2.5 text-[11px] leading-relaxed text-[var(--accent-green)] mt-2">
                <Info size={14} className="flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">Инструкция за OBS:</span> Копирайте горния линк и го добавете като <strong>Browser Source</strong> във Вашата сцена в OBS Studio с ширина <strong>1920</strong> и височина <strong>1080</strong>. Върху екрана в OBS ще се показват единствено чистите графики, точно в реда, в който сте сглобили Лего блокчетата по-горе. За да сменяте графиките по време на запис, натискайте <strong>Стрелка надясно / наляво</strong> на клавиатурата (след като маркирате източника в OBS и натиснете бутона <i>Interact</i>).
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
      // Main Grid: Teleprompter Preview on left, Step Sequence & Editor on right
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* LEFT COLUMN: TELEPROMPTER VIEWPORT PREVIEW (Pure black preview) */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="glass-panel border-white/10 p-0 overflow-hidden flex flex-col aspect-video bg-black rounded-xl relative border">
            {/* Overlay Indicator */}
            <div className="absolute top-3 left-3 bg-black/80 border border-white/15 px-2.5 py-1 rounded text-[10px] font-bold text-white flex items-center gap-1.5 z-20">
              <span className="w-2 h-2 rounded-full bg-[var(--primary)] animate-ping"></span>
              <span>ПРЕГЛЕД НА ПРОМПТЕРА</span>
            </div>

            {/* Render scrolling text container */}
            {renderPrompterTextOnly(scrollRef)}

            {/* Custom Control overlay inside standard view */}
            {renderFloatingControls()}
          </div>

          {/* Quick Teleprompter Settings Panel */}
          <div className="glass-panel grid grid-cols-2 sm:grid-cols-4 gap-4">
            {/* Mirror Toggle */}
            <div className="flex flex-col gap-1">
              <label className="text-[10px] text-[var(--text-muted)] font-bold uppercase tracking-wider">Огледален Ефект</label>
              <button 
                onClick={() => setIsMirrored(!isMirrored)}
                className={`px-3 py-2 text-xs font-semibold rounded-lg border transition-all ${
                  isMirrored 
                    ? 'bg-purple-500/10 border-purple-500/30 text-purple-400' 
                    : 'bg-white/5 border-white/10 text-white hover:bg-white/8'
                }`}
              >
                {isMirrored ? 'Огледален (Вкл)' : 'Нормален (Изкл)'}
              </button>
            </div>

            {/* Alignment */}
            <div className="flex flex-col gap-1">
              <label className="text-[10px] text-[var(--text-muted)] font-bold uppercase tracking-wider">Подравняване</label>
              <div className="flex bg-white/5 border border-white/10 p-0.5 rounded-lg">
                <button 
                  onClick={() => setAlignment('left')}
                  className={`flex-1 py-1 rounded-md flex items-center justify-center transition-all ${
                    alignment === 'left' ? 'bg-white/10 text-white font-semibold' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  <AlignLeft size={14} />
                </button>
                <button 
                  onClick={() => setAlignment('center')}
                  className={`flex-1 py-1 rounded-md flex items-center justify-center transition-all ${
                    alignment === 'center' ? 'bg-white/10 text-white font-semibold' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  <AlignCenter size={14} />
                </button>
              </div>
            </div>

            {/* Column Width */}
            <div className="flex flex-col gap-1">
              <label className="text-[10px] text-[var(--text-muted)] font-bold uppercase tracking-wider">Ширина на четене</label>
              <select 
                value={columnWidth}
                onChange={(e: any) => setColumnWidth(e.target.value)}
                className="w-full text-xs py-1.5 focus:outline-none bg-black/40"
              >
                <option value="narrow">Тясна (450px)</option>
                <option value="medium">Средна (700px)</option>
                <option value="wide">Широка (950px)</option>
              </select>
            </div>

            {/* Theme */}
            <div className="flex flex-col gap-1">
              <label className="text-[10px] text-[var(--text-muted)] font-bold uppercase tracking-wider">Цветова схема</label>
              <select 
                value={theme}
                onChange={(e: any) => setTheme(e.target.value)}
                className="w-full text-xs py-1.5 focus:outline-none bg-black/40"
              >
                <option value="black-green">Зелено на Черно</option>
                <option value="black-white">Бяло на Черно</option>
                <option value="black-yellow">Жълто на Черно</option>
              </select>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: PRESENTATION BUILDER & STEP EDITOR */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          
          {/* Step Sequence Playlist panel */}
          <div className="glass-panel flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-white/5 pb-3">
              <h3 className="text-sm font-bold uppercase text-white tracking-wider flex items-center gap-2">
                <Layout size={16} className="text-[var(--primary)]" />
                Сцени и Последователност
              </h3>
              <div className="flex gap-2">
                <button 
                  onClick={handleResetToDefault}
                  className="px-2 py-1 text-[10px] font-bold bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/20 rounded active:scale-95 transition-all"
                  title="Нулирай сценария до фабричния шаблон"
                >
                  Нулиране
                </button>
                <button 
                  onClick={handleAddStep}
                  className="px-2.5 py-1 text-[10px] font-bold bg-[var(--primary)]/10 text-[var(--primary)] hover:bg-[var(--primary)]/20 border border-[var(--primary)]/20 rounded active:scale-95 transition-all flex items-center gap-1"
                >
                  <Plus size={10} />
                  <span>Добави Сцена</span>
                </button>
              </div>
            </div>

            {/* Steps List */}
            <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
              {steps.map((step, idx) => {
                const isActive = idx === currentStepIndex;
                return (
                  <div 
                    key={step.id}
                    onClick={() => setCurrentStepIndex(idx)}
                    className={`p-3 rounded-lg border cursor-pointer transition-all flex items-center justify-between ${
                      isActive 
                        ? 'bg-[var(--primary)]/10 border-[var(--primary)]/40 text-white' 
                        : 'bg-white/2 border-white/5 text-[var(--text-muted)] hover:bg-white/5 hover:border-white/10 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-3 overflow-hidden">
                      <div className={`w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center ${isActive ? 'bg-[var(--primary)] text-black' : 'bg-white/10 text-gray-400'}`}>
                        {idx + 1}
                      </div>
                      <span className="font-semibold text-xs truncate">{step.title}</span>
                    </div>

                    <div className="flex items-center gap-1.5" onClick={e => e.stopPropagation()}>
                      {/* Move Up */}
                      <button 
                        disabled={idx === 0}
                        onClick={() => handleMoveStep(idx, 'up')}
                        className="p-1 rounded hover:bg-white/10 disabled:opacity-20 text-white disabled:pointer-events-none transition-colors"
                        title="Нагоре"
                      >
                        <ArrowUp size={12} />
                      </button>
                      
                      {/* Move Down */}
                      <button 
                        disabled={idx === steps.length - 1}
                        onClick={() => handleMoveStep(idx, 'down')}
                        className="p-1 rounded hover:bg-white/10 disabled:opacity-20 text-white disabled:pointer-events-none transition-colors"
                        title="Надолу"
                      >
                        <ArrowDown size={12} />
                      </button>

                      {/* Delete */}
                      <button 
                        disabled={steps.length <= 1}
                        onClick={() => handleDeleteStep(idx)}
                        className="p-1 rounded hover:bg-red-500/20 text-red-400 disabled:opacity-20 disabled:pointer-events-none transition-colors"
                        title="Изтрий сцена"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* ACTIVE STEP EDITOR PANEL */}
          <div className="glass-panel flex flex-col gap-4 relative">
            <div className="flex items-center justify-between border-b border-white/5 pb-3">
              <h3 className="text-sm font-bold uppercase text-white tracking-wider flex items-center gap-2">
                <Settings size={16} className="text-[var(--primary)]" />
                Настройки на Сцена {currentStepIndex + 1}
              </h3>
              <button 
                onClick={() => setIsEditorOpen(!isEditorOpen)}
                className="text-xs text-[var(--primary)] hover:text-white transition-colors"
              >
                {isEditorOpen ? 'Скрий полета' : 'Редактирай стъпката'}
              </button>
            </div>

            {isEditorOpen && (
              <div className="space-y-4">
                {/* Scene Title Input */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-[var(--text-muted)] font-bold uppercase tracking-wider">Заглавие на стъпката</label>
                  <input 
                    type="text"
                    value={activeStep.title}
                    onChange={(e) => handleUpdateStepField(currentStepIndex, 'title', e.target.value)}
                    className="w-full text-xs py-2 focus:outline-none"
                    placeholder="Например: 1. Въведение"
                  />
                </div>

                {/* Target App Tab Selector */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-[var(--text-muted)] font-bold uppercase tracking-wider">Свързан раздел (автоматично отваряне за зрителя)</label>
                  <select 
                    value={activeStep.targetTab}
                    onChange={(e: any) => handleUpdateStepField(currentStepIndex, 'targetTab', e.target.value)}
                    className="w-full text-xs py-2 focus:outline-none bg-black/40"
                  >
                    <option value="intro">Начална заставка (IntroCard)</option>
                    <option value="ecb">ЕЦБ лихви (EcbRates)</option>
                    <option value="deposits">Депозити (HouseholdDeposits)</option>
                    <option value="mortgages">Ипотечни лихви (MortgageRates)</option>
                    <option value="volume">Национални профили / Общ обем (Dashboard)</option>
                    <option value="market">Пазарни лихвени проценти (MarketRates)</option>
                    <option value="math">Количествени модели и анализи (QuantitativeAnalysis)</option>
                    <option value="outro">Крайна заставка (OutroCard)</option>
                  </select>
                </div>

                {/* Scene Script Input */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-[var(--text-muted)] font-bold uppercase tracking-wider">Сценарий за четене (Teleprompter script)</label>
                  <textarea 
                    value={activeStep.script}
                    onChange={(e) => handleUpdateStepField(currentStepIndex, 'script', e.target.value)}
                    rows={8}
                    className="w-full text-xs p-3 bg-black/40 border border-white/10 rounded-lg text-white font-sans focus:outline-none focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary-glow)]"
                    placeholder="Напишете сценария за четене по тази тема..."
                  />
                </div>

                {/* Info Text about live replacement */}
                <div className="p-3 rounded-lg bg-blue-500/5 border border-blue-500/10 flex items-start gap-2.5 text-[10px] leading-relaxed text-[#93c5fd]">
                  <Sparkles size={14} className="flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">Препоръка:</span> Можете лесно да копирате и поставите данни или да съчините собствен сценарий. Използвайте бутона <strong>"Плаващ Промптер (PiP)"</strong> най-отгоре, за да четете сценария винаги най-отгоре над останалите си софтуери.
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>


      )}
      
      {/* RENDER DOCKED PORTAL INSIDE FLOATING PICTURE IN PICTURE (PiP) WINDOW */}
      {pipContainer && createPortal(
        <div className="w-full h-full flex flex-col justify-between overflow-hidden bg-black text-xs font-sans">
          
          {/* Header metadata bar */}
          <div className="px-4 py-2 border-b border-white/10 bg-white/5 text-[10px] text-gray-400 font-bold uppercase tracking-wider flex items-center justify-between font-sans">
            <span className="truncate flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--primary)] animate-pulse"></span>
              {activeStep.title}
            </span>
            <span>СТЪПКА {currentStepIndex + 1}/{steps.length}</span>
          </div>

          {/* Main content: text on left, side data cards on right */}
          <div className="flex-1 flex overflow-hidden w-full h-full">
            {/* Prompter scroll viewport inside PiP */}
            <div className="flex-1 h-full overflow-hidden relative">
              {renderPrompterTextOnly(pipScrollRef)}
            </div>

            {/* Sidebar with Data Cards in PiP mode */}
            <div className="w-[170px] bg-[#0c121e] border-l border-white/10 p-3 overflow-y-auto flex flex-col gap-3 flex-shrink-0 font-sans">
              <div className="text-[9px] font-bold text-gray-400 uppercase tracking-wider border-b border-white/5 pb-1 mb-1">
                Данни за сцената
              </div>
              {renderPipDataCards()}
            </div>
          </div>

          {/* Controls docked in PiP viewport */}
          {renderFloatingControls()}
        </div>,
        pipContainer
      )}
    </div>
  );
}
