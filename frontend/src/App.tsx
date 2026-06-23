import { useEffect, useMemo, useState } from "react";

type PurchaseGoal = "residence" | "investment";
type BuyerType = "firstHome" | "upgrader" | "investor";

type BankOffer = {
  id: string;
  name: string;
  annualInterestRatePercent: number;
  note: string;
};

type FinancialProfile = {
  buyerType: BuyerType;
  availableEquity: number;
  primaryMonthlyIncome: number;
  spouseMonthlyIncome: number;
  existingMonthlyLoanRepayments: number;
  mortgageTermYears: number;
  selectedBankId: string;
};

type FinancialCapacity = {
  totalMonthlyIncome: number;
  disposableMonthlyIncome: number;
  maxMonthlyRepayment: number;
  maxFinancingRatio: number;
  maxLoanByEquity: number;
  maxLoanByIncome: number;
  maxApprovedMortgage: number;
  maxPurchaseBudget: number;
  mortgageTermYears: number;
  annualInterestRatePercent: number;
  estimatedMonthlyRepaymentForMaxMortgage: number;
  bindingConstraint: "equity" | "income";
  selectedBankOffer: BankOffer;
};

type Deal = {
  id: string;
  title: string;
  city: string;
  neighborhood: string;
  purchasePrice: number;
  expectedRent: number;
  rooms: number;
  sqm: number;
  floor: number;
  description: string;
  source: "mock" | "yad2";
};

type DealMatch = {
  deal: Deal;
  requiredLoanAmount: number;
  requiredMonthlyMortgage: number;
  monthlyCashflowNet: number;
  grossYieldPercent: number;
  matchScore: number;
  affordableByBudget: boolean;
  affordableByRepayment: boolean;
  affordableByEquity: boolean;
  relevant: boolean;
};

type EvaluateResponse = {
  profile: FinancialProfile;
  capacity: FinancialCapacity;
  bankOffers: BankOffer[];
};

type MatchesResponse = {
  profile: FinancialProfile;
  capacity: FinancialCapacity;
  bankOffers: BankOffer[];
  total: number;
  items: DealMatch[];
};

type StepKey =
  | "purchaseGoal"
  | "buyerType"
  | "hasPartner"
  | "primaryIncome"
  | "spouseIncome"
  | "availableEquity"
  | "existingLoans"
  | "mortgageTermYears"
  | "bankSelection"
  | "city";

const DEMO_BANK_OFFERS: BankOffer[] = [
  {
    id: "mizrahi-tefahot",
    name: "מזרחי טפחות",
    annualInterestRatePercent: 4.85,
    note: "ריבית תחרותית למסלולי מגורים",
  },
  {
    id: "leumi",
    name: "בנק לאומי",
    annualInterestRatePercent: 4.9,
    note: "מסלול דיגיטלי מהיר",
  },
  {
    id: "hapoalim",
    name: "בנק הפועלים",
    annualInterestRatePercent: 4.98,
    note: "הצעה מאוזנת עם פריסה רחבה",
  },
  {
    id: "discount",
    name: "בנק דיסקונט",
    annualInterestRatePercent: 5.04,
    note: "ריבית קרובה לשוק למשא ומתן",
  },
  {
    id: "beinleumi",
    name: "הבנק הבינלאומי",
    annualInterestRatePercent: 5.08,
    note: "מסלול שמרני ללקוחות יציבים",
  },
  {
    id: "jerusalem",
    name: "בנק ירושלים",
    annualInterestRatePercent: 5.12,
    note: "מתאים לעסקאות נישה",
  },
];

const DEMO_DEALS: Deal[] = [
  {
    id: "1",
    title: "דירת 3 חדרים משופצת",
    city: "תל אביב",
    neighborhood: "פלורנטין",
    purchasePrice: 3250000,
    expectedRent: 8300,
    rooms: 3,
    sqm: 72,
    floor: 2,
    description: "דירה מוארת עם מרפסת קטנה, קרובה לתחבורה ציבורית.",
    source: "mock",
  },
  {
    id: "2",
    title: "דירת 4 חדרים למשפחה",
    city: "חיפה",
    neighborhood: "כרמל",
    purchasePrice: 1980000,
    expectedRent: 5700,
    rooms: 4,
    sqm: 98,
    floor: 5,
    description: "בניין עם מעלית וחניה, אזור שקט ומבוקש.",
    source: "mock",
  },
  {
    id: "3",
    title: "פנטהאוז 5 חדרים",
    city: "ירושלים",
    neighborhood: "רחביה",
    purchasePrice: 4650000,
    expectedRent: 12800,
    rooms: 5,
    sqm: 146,
    floor: 7,
    description: "נוף פתוח, מרפסת גדולה, מטבח חדש.",
    source: "mock",
  },
  {
    id: "4",
    title: "דירת 2 חדרים להשקעה",
    city: "באר שבע",
    neighborhood: "נווה זאב",
    purchasePrice: 1090000,
    expectedRent: 3400,
    rooms: 2,
    sqm: 54,
    floor: 1,
    description: "מתאימה למשקיעים, תשואה נאה באזור סטודנטיאלי.",
    source: "mock",
  },
  {
    id: "5",
    title: "דירת 4 חדרים חדשה",
    city: "נתניה",
    neighborhood: "עיר ימים",
    purchasePrice: 2890000,
    expectedRent: 7600,
    rooms: 4,
    sqm: 104,
    floor: 10,
    description: "פרויקט חדש, קרוב לים, כולל ממ״ד ומרפסת שמש.",
    source: "mock",
  },
  {
    id: "6",
    title: "דירת 3 חדרים ליד אוניברסיטה",
    city: "באר שבע",
    neighborhood: "שכונה ד׳",
    purchasePrice: 980000,
    expectedRent: 3200,
    rooms: 3,
    sqm: 68,
    floor: 3,
    description: "מתאימה להשכרה לסטודנטים, ביקוש קבוע באזור.",
    source: "mock",
  },
  {
    id: "7",
    title: "דירת 3.5 חדרים בבניין שמור",
    city: "חדרה",
    neighborhood: "מרכז העיר",
    purchasePrice: 1420000,
    expectedRent: 4300,
    rooms: 3.5,
    sqm: 82,
    floor: 4,
    description: "בניין מטופח, קרוב לתחבורה ולמרכזי מסחר.",
    source: "mock",
  },
];

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));
const round = (value: number) => Math.round(value);

const getMaxFinancingRatio = (buyerType: BuyerType) => {
  if (buyerType === "firstHome") {
    return 0.75;
  }
  if (buyerType === "upgrader") {
    return 0.7;
  }
  return 0.5;
};

const getBankOfferById = (bankOffers: BankOffer[], bankId: string) =>
  bankOffers.find((bank) => bank.id === bankId) ?? bankOffers[0];

const estimateMonthlyMortgagePayment = (
  loanAmount: number,
  annualInterestRatePercent: number,
  mortgageTermYears: number,
) => {
  if (loanAmount <= 0) {
    return 0;
  }

  const monthlyRate = annualInterestRatePercent / 100 / 12;
  const totalMonths = mortgageTermYears * 12;

  if (monthlyRate <= 0) {
    return round(loanAmount / Math.max(totalMonths, 1));
  }

  const growth = Math.pow(1 + monthlyRate, totalMonths);
  const payment =
    (loanAmount * monthlyRate * growth) /
    Math.max(growth - 1, Number.EPSILON);

  return round(payment);
};

const estimateLoanFromMonthlyPayment = (
  monthlyPayment: number,
  annualInterestRatePercent: number,
  mortgageTermYears: number,
) => {
  if (monthlyPayment <= 0) {
    return 0;
  }

  const monthlyRate = annualInterestRatePercent / 100 / 12;
  const totalMonths = mortgageTermYears * 12;

  if (monthlyRate <= 0) {
    return round(monthlyPayment * totalMonths);
  }

  const loanAmount =
    monthlyPayment *
    ((1 - Math.pow(1 + monthlyRate, -totalMonths)) / monthlyRate);

  return round(loanAmount);
};

const evaluateFinancialCapacity = (
  profile: FinancialProfile,
  bankOffer: BankOffer,
): FinancialCapacity => {
  const totalMonthlyIncome = round(
    profile.primaryMonthlyIncome + profile.spouseMonthlyIncome,
  );
  const disposableMonthlyIncome = round(
    totalMonthlyIncome - profile.existingMonthlyLoanRepayments,
  );
  const maxMonthlyRepayment = round(Math.max(disposableMonthlyIncome, 0) * 0.4);
  const maxFinancingRatio = getMaxFinancingRatio(profile.buyerType);
  const maxLoanByEquity = round(
    profile.availableEquity * (maxFinancingRatio / (1 - maxFinancingRatio)),
  );
  const maxLoanByIncome = estimateLoanFromMonthlyPayment(
    maxMonthlyRepayment,
    bankOffer.annualInterestRatePercent,
    profile.mortgageTermYears,
  );
  const maxApprovedMortgage = Math.min(maxLoanByEquity, maxLoanByIncome);
  const maxPurchaseBudget = round(profile.availableEquity + maxApprovedMortgage);

  return {
    totalMonthlyIncome,
    disposableMonthlyIncome,
    maxMonthlyRepayment,
    maxFinancingRatio,
    maxLoanByEquity,
    maxLoanByIncome,
    maxApprovedMortgage,
    maxPurchaseBudget,
    mortgageTermYears: profile.mortgageTermYears,
    annualInterestRatePercent: bankOffer.annualInterestRatePercent,
    estimatedMonthlyRepaymentForMaxMortgage: estimateMonthlyMortgagePayment(
      maxApprovedMortgage,
      bankOffer.annualInterestRatePercent,
      profile.mortgageTermYears,
    ),
    bindingConstraint: maxLoanByEquity <= maxLoanByIncome ? "equity" : "income",
    selectedBankOffer: bankOffer,
  };
};

const buildDealMatch = (
  deal: Deal,
  profile: FinancialProfile,
  capacity: FinancialCapacity,
): DealMatch => {
  const minRequiredEquity = round(
    deal.purchasePrice * (1 - capacity.maxFinancingRatio),
  );
  const requiredLoanAmount = Math.max(
    0,
    round(deal.purchasePrice - profile.availableEquity),
  );
  const requiredMonthlyMortgage = estimateMonthlyMortgagePayment(
    requiredLoanAmount,
    capacity.annualInterestRatePercent,
    profile.mortgageTermYears,
  );
  const monthlyCashflowNet = round(deal.expectedRent - requiredMonthlyMortgage);
  const grossYieldPercent = Number(
    ((deal.expectedRent * 12 * 100) / deal.purchasePrice).toFixed(2),
  );

  const repaymentRatio =
    capacity.maxMonthlyRepayment > 0
      ? requiredMonthlyMortgage / capacity.maxMonthlyRepayment
      : 999;
  const repaymentScore = clamp(
    round(100 - Math.max(0, repaymentRatio - 1) * 140),
    0,
    100,
  );
  const cashflowScore = clamp(round((monthlyCashflowNet + 2000) / 40), 0, 100);
  const yieldScore = clamp(round((grossYieldPercent / 8) * 100), 0, 100);
  const budgetSafetyRatio =
    capacity.maxPurchaseBudget > 0
      ? (capacity.maxPurchaseBudget - deal.purchasePrice) / capacity.maxPurchaseBudget
      : -1;
  const safetyScore = clamp(round((budgetSafetyRatio + 0.2) * 100), 0, 100);

  const affordableByEquity = profile.availableEquity >= minRequiredEquity;
  const affordableByBudget =
    requiredLoanAmount <= capacity.maxApprovedMortgage &&
    deal.purchasePrice <= capacity.maxPurchaseBudget;
  const affordableByRepayment =
    requiredMonthlyMortgage <= capacity.maxMonthlyRepayment;
  const relevant = affordableByEquity && affordableByBudget && affordableByRepayment;

  return {
    deal,
    requiredLoanAmount,
    requiredMonthlyMortgage,
    monthlyCashflowNet,
    grossYieldPercent,
    matchScore: round(
      repaymentScore * 0.4 +
        cashflowScore * 0.25 +
        yieldScore * 0.15 +
        safetyScore * 0.2,
    ),
    affordableByBudget,
    affordableByRepayment,
    affordableByEquity,
    relevant,
  };
};

function App() {
  const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL as string | undefined)
    ?.trim()
    .replace(/\/$/, "");
  const useMockMode =
    String(import.meta.env.VITE_USE_MOCK || "false") === "true";

  const apiUrl = (path: string) => (apiBaseUrl ? `${apiBaseUrl}${path}` : path);

  const [purchaseGoal, setPurchaseGoal] = useState<PurchaseGoal | null>(null);
  const [buyerType, setBuyerType] = useState<BuyerType | null>(null);
  const [hasPartner, setHasPartner] = useState<boolean | null>(null);
  const [primaryMonthlyIncome, setPrimaryMonthlyIncome] = useState("");
  const [spouseMonthlyIncome, setSpouseMonthlyIncome] = useState("");
  const [availableEquity, setAvailableEquity] = useState("");
  const [existingMonthlyLoanRepayments, setExistingMonthlyLoanRepayments] =
    useState("");
  const [mortgageTermYears, setMortgageTermYears] = useState("30");
  const [selectedBankId, setSelectedBankId] = useState(DEMO_BANK_OFFERS[0].id);
  const [city, setCity] = useState("");

  const [bankOffers, setBankOffers] = useState<BankOffer[]>(DEMO_BANK_OFFERS);
  const [currentStep, setCurrentStep] = useState(0);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [capacity, setCapacity] = useState<FinancialCapacity | null>(null);
  const [matches, setMatches] = useState<DealMatch[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(
    useMockMode ? "מצב דמו פעיל (ללא שרת חיצוני)." : null,
  );

  const effectiveBuyerType =
    purchaseGoal === "investment" ? "investor" : buyerType;

  const selectedBankOffer = getBankOfferById(bankOffers, selectedBankId);

  const steps = useMemo<StepKey[]>(() => {
    const list: StepKey[] = ["purchaseGoal"];
    if (purchaseGoal === "residence") {
      list.push("buyerType");
    }
    list.push("hasPartner");
    list.push("primaryIncome");
    if (hasPartner) {
      list.push("spouseIncome");
    }
    list.push("availableEquity");
    list.push("existingLoans");
    list.push("mortgageTermYears");
    list.push("bankSelection");
    list.push("city");
    return list;
  }, [hasPartner, purchaseGoal]);

  const totalSteps = steps.length;
  const currentStepKey = steps[currentStep];
  const progressPercent = ((currentStep + 1) / totalSteps) * 100;

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat("he-IL", {
      style: "currency",
      currency: "ILS",
      maximumFractionDigits: 0,
    }).format(value);

  const formatPercent = (value: number) => `${(value * 100).toFixed(0)}%`;
  const formatRate = (value: number) => `${value.toFixed(2)}%`;

  const getGoalLabel = (goal: PurchaseGoal | null) => {
    if (goal === "residence") {
      return "דירה למגורים";
    }
    if (goal === "investment") {
      return "דירה להשקעה";
    }
    return "לא הוגדר";
  };

  const getBuyerTypeLabel = (value: BuyerType | null) => {
    if (value === "firstHome") {
      return "דירה ראשונה";
    }
    if (value === "upgrader") {
      return "משפר דיור";
    }
    if (value === "investor") {
      return "משקיע";
    }
    return "לא הוגדר";
  };

  const getPartnerLabel = (value: boolean | null) => {
    if (value === true) {
      return "יש בן/בת זוג";
    }
    if (value === false) {
      return "ללא בן/בת זוג";
    }
    return "טרם נבחר";
  };

  const isPositiveNumber = (value: string) =>
    Number.isFinite(Number(value)) && Number(value) > 0;

  const isNonNegativeNumber = (value: string) =>
    Number.isFinite(Number(value)) && Number(value) >= 0;

  const getValidationError = (step: StepKey) => {
    if (step === "purchaseGoal" && !purchaseGoal) {
      return "בחר מה אתה מחפש: דירה למגורים או דירה להשקעה.";
    }
    if (step === "buyerType" && purchaseGoal === "residence" && !buyerType) {
      return "בחר סטטוס רכישה: דירה ראשונה או משפר דיור.";
    }
    if (step === "hasPartner" && hasPartner === null) {
      return "בחר אם קיימת הכנסה נוספת של בן/בת זוג.";
    }
    if (step === "primaryIncome" && !isPositiveNumber(primaryMonthlyIncome)) {
      return "הזן הכנסה ראשית תקינה (מספר חיובי).";
    }
    if (step === "spouseIncome" && !isNonNegativeNumber(spouseMonthlyIncome)) {
      return "הזן הכנסה של בן/בת זוג כמספר 0 או יותר.";
    }
    if (step === "availableEquity" && !isPositiveNumber(availableEquity)) {
      return "הזן הון עצמי תקין (מספר חיובי).";
    }
    if (
      step === "existingLoans" &&
      !isNonNegativeNumber(existingMonthlyLoanRepayments)
    ) {
      return "הזן החזרי הלוואות כמספר 0 או יותר.";
    }
    if (
      step === "mortgageTermYears" &&
      (!isPositiveNumber(mortgageTermYears) || Number(mortgageTermYears) > 30)
    ) {
      return "מספר שנות ההחזר חייב להיות בין 1 ל-30.";
    }
    if (step === "bankSelection" && !selectedBankId) {
      return "בחר בנק לחישוב המשכנתא.";
    }
    return null;
  };

  const createProfilePayload = (): FinancialProfile | null => {
    if (!effectiveBuyerType) {
      return null;
    }

    const payload: FinancialProfile = {
      buyerType: effectiveBuyerType,
      availableEquity: Number(availableEquity),
      primaryMonthlyIncome: Number(primaryMonthlyIncome),
      spouseMonthlyIncome: hasPartner ? Number(spouseMonthlyIncome) : 0,
      existingMonthlyLoanRepayments: Number(existingMonthlyLoanRepayments || 0),
      mortgageTermYears: Number(mortgageTermYears),
      selectedBankId,
    };

    if (
      !Number.isFinite(payload.availableEquity) ||
      !Number.isFinite(payload.primaryMonthlyIncome) ||
      !Number.isFinite(payload.spouseMonthlyIncome) ||
      !Number.isFinite(payload.existingMonthlyLoanRepayments) ||
      !Number.isFinite(payload.mortgageTermYears)
    ) {
      return null;
    }

    return payload;
  };

  const runMatchingLocal = (profile: FinancialProfile) => {
    const selectedBank = getBankOfferById(bankOffers, profile.selectedBankId);
    const calculatedCapacity = evaluateFinancialCapacity(profile, selectedBank);
    const items = DEMO_DEALS.filter((deal) =>
      city.trim() ? deal.city.toLowerCase().includes(city.trim().toLowerCase()) : true,
    )
      .map((deal) => buildDealMatch(deal, profile, calculatedCapacity))
      .filter((match) => match.relevant)
      .sort((a, b) => b.matchScore - a.matchScore);

    setCapacity(calculatedCapacity);
    setMatches(items);
  };

  const loadBankOffers = () => {
    if (useMockMode) {
      setBankOffers(DEMO_BANK_OFFERS);
      return;
    }

    fetch(apiUrl("/api/banks"))
      .then(async (res) => {
        if (!res.ok) {
          throw new Error();
        }
        return (await res.json()) as { items: BankOffer[]; defaultBankId: string };
      })
      .then((data) => {
        setBankOffers(data.items);
        setSelectedBankId(data.defaultBankId);
      })
      .catch(() => {
        setBankOffers(DEMO_BANK_OFFERS);
        setSelectedBankId(DEMO_BANK_OFFERS[0].id);
        setNotice("רשימת בנקים מוצגת במצב דמו.");
      });
  };

  const runMatching = () => {
    const profilePayload = createProfilePayload();

    if (!profilePayload) {
      setError("חסרים נתונים תקינים לחישוב משכנתא.");
      return;
    }

    setLoading(true);
    setError(null);
    setNotice(useMockMode ? "מצב דמו פעיל (ללא שרת חיצוני)." : null);

    if (useMockMode) {
      runMatchingLocal(profilePayload);
      setLoading(false);
      return;
    }

    fetch(apiUrl("/api/profiles/evaluate"), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(profilePayload),
    })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error("נכשלנו בחישוב המשכנתא.");
        }
        return (await res.json()) as EvaluateResponse;
      })
      .then((evaluation) => {
        setCapacity(evaluation.capacity);
        setBankOffers(evaluation.bankOffers);

        const params = new URLSearchParams({
          buyerType: profilePayload.buyerType,
          availableEquity: String(profilePayload.availableEquity),
          primaryMonthlyIncome: String(profilePayload.primaryMonthlyIncome),
          spouseMonthlyIncome: String(profilePayload.spouseMonthlyIncome),
          existingMonthlyLoanRepayments: String(
            profilePayload.existingMonthlyLoanRepayments,
          ),
          mortgageTermYears: String(profilePayload.mortgageTermYears),
          selectedBankId: String(profilePayload.selectedBankId),
        });

        if (city.trim()) {
          params.set("city", city.trim());
        }

        return fetch(apiUrl(`/api/deals/matches?${params.toString()}`));
      })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error("נכשלנו באיתור הדירות הרלוונטיות.");
        }
        return (await res.json()) as MatchesResponse;
      })
      .then((matchesData) => {
        setCapacity(matchesData.capacity);
        setBankOffers(matchesData.bankOffers);
        setMatches(matchesData.items);
      })
      .catch(() => {
        runMatchingLocal(profilePayload);
        setNotice("שרת לא זמין כרגע — מוצגים נתוני דמו.");
      })
      .finally(() => {
        setLoading(false);
      });
  };

  const goToNextStep = () => {
    const validationError = getValidationError(currentStepKey);
    if (validationError) {
      setError(validationError);
      return;
    }

    setError(null);

    if (currentStep === totalSteps - 1) {
      setHasSubmitted(true);
      runMatching();
      return;
    }

    setCurrentStep((prev) => Math.min(prev + 1, totalSteps - 1));
  };

  const goToPreviousStep = () => {
    setError(null);
    setCurrentStep((prev) => Math.max(prev - 1, 0));
  };

  const chooseBank = (bankId: string) => {
    setSelectedBankId(bankId);
  };

  useEffect(() => {
    loadBankOffers();
  }, []);

  useEffect(() => {
    if (purchaseGoal === "investment") {
      setBuyerType("investor");
    }
    if (purchaseGoal === "residence" && buyerType === "investor") {
      setBuyerType(null);
    }
  }, [buyerType, purchaseGoal]);

  useEffect(() => {
    setCapacity(null);
    setMatches([]);
    setHasSubmitted(false);
  }, [
    purchaseGoal,
    buyerType,
    hasPartner,
    primaryMonthlyIncome,
    spouseMonthlyIncome,
    availableEquity,
    existingMonthlyLoanRepayments,
    mortgageTermYears,
    city,
  ]);

  useEffect(() => {
    if (hasSubmitted) {
      runMatching();
    }
  }, [selectedBankId]);

  const renderQuestion = () => {
    if (currentStepKey === "purchaseGoal") {
      return (
        <div className="question-block">
          <h2>מה אתה מחפש?</h2>
          <p>השלב הראשון קובע את מסלול החישוב שנבנה עליו בהמשך.</p>
          <div className="goal-grid">
            <button
              type="button"
              className={`goal-button ${purchaseGoal === "residence" ? "goal-button-active" : ""}`}
              onClick={() => setPurchaseGoal("residence")}
            >
              דירה למגורים
            </button>
            <button
              type="button"
              className={`goal-button ${purchaseGoal === "investment" ? "goal-button-active" : ""}`}
              onClick={() => setPurchaseGoal("investment")}
            >
              דירה להשקעה
            </button>
          </div>
        </div>
      );
    }

    if (currentStepKey === "buyerType") {
      return (
        <div className="question-block">
          <h2>איזה סוג רוכש אתה?</h2>
          <p>זה משפיע על אחוז המימון המקסימלי שהבנק יכול לאשר.</p>
          <div className="goal-grid">
            <button
              type="button"
              className={`goal-button ${buyerType === "firstHome" ? "goal-button-active" : ""}`}
              onClick={() => setBuyerType("firstHome")}
            >
              דירה ראשונה (עד 75% מימון)
            </button>
            <button
              type="button"
              className={`goal-button ${buyerType === "upgrader" ? "goal-button-active" : ""}`}
              onClick={() => setBuyerType("upgrader")}
            >
              משפר דיור (עד 70% מימון)
            </button>
          </div>
        </div>
      );
    }

    if (currentStepKey === "hasPartner") {
      return (
        <div className="question-block">
          <h2>האם יש הכנסה נוספת של בן/בת זוג?</h2>
          <p>אם כן, נכניס גם אותה לחישוב כושר ההחזר.</p>
          <div className="goal-grid">
            <button
              type="button"
              className={`goal-button ${hasPartner === true ? "goal-button-active" : ""}`}
              onClick={() => setHasPartner(true)}
            >
              כן, יש שתי הכנסות
            </button>
            <button
              type="button"
              className={`goal-button ${hasPartner === false ? "goal-button-active" : ""}`}
              onClick={() => {
                setHasPartner(false);
                setSpouseMonthlyIncome("0");
              }}
            >
              לא, הכנסה אחת בלבד
            </button>
          </div>
        </div>
      );
    }

    if (currentStepKey === "primaryIncome") {
      return (
        <div className="question-block">
          <h2>מה ההכנסה החודשית נטו הראשית?</h2>
          <p>הזן הכנסה נטו של המבקש הראשי.</p>
          <input
            type="number"
            min={0}
            value={primaryMonthlyIncome}
            onChange={(event) => setPrimaryMonthlyIncome(event.target.value)}
            placeholder="למשל 18000"
          />
        </div>
      );
    }

    if (currentStepKey === "spouseIncome") {
      return (
        <div className="question-block">
          <h2>מה ההכנסה החודשית נטו של בן/בת הזוג?</h2>
          <p>אם יש שתי הכנסות, נחשב אותן יחד.</p>
          <input
            type="number"
            min={0}
            value={spouseMonthlyIncome}
            onChange={(event) => setSpouseMonthlyIncome(event.target.value)}
            placeholder="למשל 12000"
          />
        </div>
      );
    }

    if (currentStepKey === "availableEquity") {
      return (
        <div className="question-block">
          <h2>מה ההון העצמי הפנוי שלך?</h2>
          <p>זהו הסכום שתוכל להביא מהבית לרכישה.</p>
          <input
            type="number"
            min={0}
            value={availableEquity}
            onChange={(event) => setAvailableEquity(event.target.value)}
            placeholder="למשל 600000"
          />
        </div>
      );
    }

    if (currentStepKey === "existingLoans") {
      return (
        <div className="question-block">
          <h2>מה סך ההחזרים החודשיים של הלוואות קיימות?</h2>
          <p>רק הלוואות שנשארו להן יותר מ-18 חודשים.</p>
          <input
            type="number"
            min={0}
            value={existingMonthlyLoanRepayments}
            onChange={(event) => setExistingMonthlyLoanRepayments(event.target.value)}
            placeholder="למשל 1500"
          />
        </div>
      );
    }

    if (currentStepKey === "mortgageTermYears") {
      return (
        <div className="question-block">
          <h2>לכמה שנים תרצה לפרוס את המשכנתא?</h2>
          <p>מקסימום 30 שנה.</p>
          <input
            type="number"
            min={1}
            max={30}
            value={mortgageTermYears}
            onChange={(event) => setMortgageTermYears(event.target.value)}
            placeholder="למשל 30"
          />
        </div>
      );
    }

    if (currentStepKey === "bankSelection") {
      return (
        <div className="question-block">
          <h2>איזה בנק תרצה לבחור להשוואה?</h2>
          <p>
            כרגע אלו ריביות דמה. בהמשך המערכת תבצע סקר שוק אמיתי ומשא ומתן מול
            הבנקים.
          </p>
          <div className="bank-grid">
            {bankOffers.map((bank) => (
              <button
                key={bank.id}
                type="button"
                className={`bank-card ${selectedBankId === bank.id ? "bank-card-active" : ""}`}
                onClick={() => chooseBank(bank.id)}
              >
                <span className="bank-name">{bank.name}</span>
                <span className="bank-rate">{formatRate(bank.annualInterestRatePercent)}</span>
                <span className="bank-note">{bank.note}</span>
              </button>
            ))}
          </div>
        </div>
      );
    }

    return (
      <div className="question-block">
        <h2>יש עיר שחשובה לך? (אופציונלי)</h2>
        <p>אפשר להשאיר ריק ולקבל דירות רלוונטיות מכל הארץ.</p>
        <input
          value={city}
          onChange={(event) => setCity(event.target.value)}
          placeholder="למשל תל אביב"
        />
      </div>
    );
  };

  return (
    <main className="app-shell">
      <section className="hero-card">
        <p className="hero-kicker">NADLAN</p>
        <h1>בדיקת משכנתא חכמה + השוואת בנקים + התאמת דירות</h1>
        <p>
          לא שואלים אותך על ריבית. אנחנו מניחים הצעות ריבית של בנקים שונים,
          מחשבים לפי הבנק שבחרת, ואז מציגים רק את הדירות הרלוונטיות לך.
        </p>
      </section>

      <section className="wizard-card">
        <div className="wizard-top">
          <p>שלב {currentStep + 1} מתוך {totalSteps}</p>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${progressPercent}%` }} />
          </div>
        </div>

        {renderQuestion()}

        {notice && <p className="notice">{notice}</p>}
        {error && <p className="error">{error}</p>}

        <div className="wizard-actions">
          <button
            type="button"
            className="ghost-button"
            onClick={goToPreviousStep}
            disabled={currentStep === 0 || loading}
          >
            חזרה
          </button>
          <button type="button" onClick={goToNextStep} disabled={loading}>
            {currentStep === totalSteps - 1 ? "חשב והצג דירות" : "המשך"}
          </button>
        </div>
      </section>

      <section className="summary-strip summary-strip-wide">
        <article className="summary-chip">מטרה: {getGoalLabel(purchaseGoal)}</article>
        <article className="summary-chip">סטטוס רוכש: {getBuyerTypeLabel(effectiveBuyerType)}</article>
        <article className="summary-chip">בן/בת זוג: {getPartnerLabel(hasPartner)}</article>
        <article className="summary-chip">הכנסה ראשית: {primaryMonthlyIncome || "טרם הוזן"}</article>
        <article className="summary-chip">הון עצמי: {availableEquity || "טרם הוזן"}</article>
        <article className="summary-chip">בנק נבחר: {selectedBankOffer?.name || "טרם נבחר"}</article>
        <article className="summary-chip">ריבית נבחרת: {selectedBankOffer ? formatRate(selectedBankOffer.annualInterestRatePercent) : "טרם נבחר"}</article>
        <article className="summary-chip">עיר מועדפת: {city || "כל הארץ"}</article>
      </section>

      {hasSubmitted && capacity && (
        <section className="card">
          <h2>תוצאת חישוב משכנתא לפי {capacity.selectedBankOffer.name}</h2>
          <div className="summary-grid summary-grid-large">
            <article className="summary-item">
              <h3>הכנסה חודשית כוללת</h3>
              <p>{formatCurrency(capacity.totalMonthlyIncome)}</p>
            </article>
            <article className="summary-item">
              <h3>הכנסה פנויה אחרי הלוואות</h3>
              <p>{formatCurrency(capacity.disposableMonthlyIncome)}</p>
            </article>
            <article className="summary-item">
              <h3>החזר חודשי מקסימלי</h3>
              <p>{formatCurrency(capacity.maxMonthlyRepayment)}</p>
            </article>
            <article className="summary-item">
              <h3>ריבית הבנק</h3>
              <p>{formatRate(capacity.annualInterestRatePercent)}</p>
            </article>
            <article className="summary-item">
              <h3>אחוז מימון מקסימלי</h3>
              <p>{formatPercent(capacity.maxFinancingRatio)}</p>
            </article>
            <article className="summary-item">
              <h3>תקרת משכנתא לפי הון עצמי</h3>
              <p>{formatCurrency(capacity.maxLoanByEquity)}</p>
            </article>
            <article className="summary-item">
              <h3>תקרת משכנתא לפי הכנסה</h3>
              <p>{formatCurrency(capacity.maxLoanByIncome)}</p>
            </article>
            <article className="summary-item highlight-item">
              <h3>גובה משכנתא מקסימלי</h3>
              <p>{formatCurrency(capacity.maxApprovedMortgage)}</p>
            </article>
            <article className="summary-item highlight-item">
              <h3>תקציב רכישה כולל</h3>
              <p>{formatCurrency(capacity.maxPurchaseBudget)}</p>
            </article>
            <article className="summary-item">
              <h3>החזר חודשי עבור המשכנתא המקסימלית</h3>
              <p>{formatCurrency(capacity.estimatedMonthlyRepaymentForMaxMortgage)}</p>
            </article>
          </div>
        </section>
      )}

      {hasSubmitted && (
        <section className="card">
          <h2>השוואת בנקים</h2>
          <div className="bank-grid compact-bank-grid">
            {bankOffers.map((bank) => (
              <button
                key={bank.id}
                type="button"
                className={`bank-card ${selectedBankId === bank.id ? "bank-card-active" : ""}`}
                onClick={() => {
                  chooseBank(bank.id);
                  setHasSubmitted(true);
                }}
              >
                <span className="bank-name">{bank.name}</span>
                <span className="bank-rate">{formatRate(bank.annualInterestRatePercent)}</span>
                <span className="bank-note">{bank.note}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {hasSubmitted && (
        <section className="card">
          <h2>הדירות הרלוונטיות עבורך ({matches.length})</h2>
          {loading && <p>מחשב תוצאות...</p>}
          {!loading && !error && matches.length === 0 && (
            <p>לא נמצאו כרגע דירות שמתאימות לתקרת הרכישה שחושבה.</p>
          )}
          {!loading && !error && matches.length > 0 && (
            <div className="listings-grid">
              {matches.map((match) => (
                <article key={match.deal.id} className="listing-card">
                  <h3>{match.deal.title}</h3>
                  <p className="score-pill">ציון התאמה: {match.matchScore}/100</p>
                  <p>
                    {match.deal.city} • {match.deal.neighborhood}
                  </p>
                  <p>מחיר רכישה: {formatCurrency(match.deal.purchasePrice)}</p>
                  <p>גובה משכנתא דרוש: {formatCurrency(match.requiredLoanAmount)}</p>
                  <p>החזר חודשי משוער: {formatCurrency(match.requiredMonthlyMortgage)}</p>
                  <p>
                    שכירות צפויה: {formatCurrency(match.deal.expectedRent)} • תזרים נטו: {formatCurrency(match.monthlyCashflowNet)}
                  </p>
                  <p>תשואה ברוטו: {match.grossYieldPercent.toFixed(2)}%</p>
                  <p>
                    {match.deal.rooms} חדרים • {match.deal.sqm} מ״ר • קומה {match.deal.floor}
                  </p>
                  <p>{match.deal.description}</p>
                  <p>
                    הון עצמי מספיק: {match.affordableByEquity ? "כן" : "לא"} • החזר מתאים: {match.affordableByRepayment ? "כן" : "לא"}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </main>
  );
}

export default App;
