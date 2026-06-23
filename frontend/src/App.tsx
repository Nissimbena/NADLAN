import { useEffect, useState } from "react";

type FinancialProfile = {
  availableEquity: number;
  monthlyNetIncome: number;
  targetMonthlyRepayment: number;
};

type FinancialCapacity = {
  maxRepaymentByIncome: number;
  effectiveMonthlyRepayment: number;
  estimatedMaxLoanAmount: number;
  estimatedMaxPurchasePriceByEquity: number;
  estimatedMaxPurchasePriceByRepayment: number;
  recommendedMaxPurchasePrice: number;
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
  estimatedLoanAmount: number;
  estimatedMonthlyMortgage: number;
  monthlyCashflowNet: number;
  grossYieldPercent: number;
  matchScore: number;
  affordableByRepayment: boolean;
  affordableByBudget: boolean;
};

type EvaluateResponse = {
  profile: FinancialProfile;
  capacity: FinancialCapacity;
};

type MatchesResponse = {
  profile: FinancialProfile;
  capacity: FinancialCapacity;
  total: number;
  items: DealMatch[];
};

type PurchaseGoal = "residence" | "investment";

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

const ANNUAL_INTEREST_RATE = 0.047;
const MORTGAGE_TERM_YEARS = 30;

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

const round = (value: number) => Math.round(value);

const evaluateFinancialCapacity = (
  profile: FinancialProfile,
): FinancialCapacity => {
  const maxRepaymentByIncome = round(profile.monthlyNetIncome * 0.35);
  const effectiveMonthlyRepayment = Math.min(
    profile.targetMonthlyRepayment,
    maxRepaymentByIncome,
  );

  const estimatedMaxLoanAmount = round(effectiveMonthlyRepayment * 200);
  const estimatedMaxPurchasePriceByEquity = round(
    profile.availableEquity / 0.3,
  );
  const estimatedMaxPurchasePriceByRepayment = round(
    profile.availableEquity + estimatedMaxLoanAmount,
  );
  const recommendedMaxPurchasePrice = Math.min(
    estimatedMaxPurchasePriceByEquity,
    estimatedMaxPurchasePriceByRepayment,
  );

  return {
    maxRepaymentByIncome,
    effectiveMonthlyRepayment,
    estimatedMaxLoanAmount,
    estimatedMaxPurchasePriceByEquity,
    estimatedMaxPurchasePriceByRepayment,
    recommendedMaxPurchasePrice,
  };
};

const estimateMonthlyMortgagePayment = (loanAmount: number) => {
  if (loanAmount <= 0) {
    return 0;
  }

  const monthlyRate = ANNUAL_INTEREST_RATE / 12;
  const totalMonths = MORTGAGE_TERM_YEARS * 12;
  const growth = Math.pow(1 + monthlyRate, totalMonths);
  const payment =
    (loanAmount * monthlyRate * growth) / Math.max(growth - 1, Number.EPSILON);

  return round(payment);
};

const buildDealMatch = (
  deal: Deal,
  profile: FinancialProfile,
  capacity: FinancialCapacity,
): DealMatch => {
  const estimatedLoanAmount = Math.max(
    0,
    round(deal.purchasePrice - profile.availableEquity),
  );
  const estimatedMonthlyMortgage =
    estimateMonthlyMortgagePayment(estimatedLoanAmount);
  const monthlyCashflowNet = round(
    deal.expectedRent - estimatedMonthlyMortgage,
  );
  const grossYieldPercent = Number(
    ((deal.expectedRent * 12 * 100) / deal.purchasePrice).toFixed(2),
  );

  const repaymentRatio =
    capacity.effectiveMonthlyRepayment > 0
      ? estimatedMonthlyMortgage / capacity.effectiveMonthlyRepayment
      : 999;
  const repaymentScore = clamp(
    round(100 - Math.max(0, repaymentRatio - 1) * 140),
    0,
    100,
  );
  const cashflowScore = clamp(round((monthlyCashflowNet + 2000) / 40), 0, 100);
  const yieldScore = clamp(round((grossYieldPercent / 8) * 100), 0, 100);

  const budgetSafetyRatio =
    capacity.recommendedMaxPurchasePrice > 0
      ? (capacity.recommendedMaxPurchasePrice - deal.purchasePrice) /
        capacity.recommendedMaxPurchasePrice
      : -1;
  const safetyScore = clamp(round((budgetSafetyRatio + 0.2) * 100), 0, 100);

  const matchScore = round(
    repaymentScore * 0.4 +
      cashflowScore * 0.3 +
      yieldScore * 0.2 +
      safetyScore * 0.1,
  );

  return {
    deal,
    estimatedLoanAmount,
    estimatedMonthlyMortgage,
    monthlyCashflowNet,
    grossYieldPercent,
    matchScore,
    affordableByRepayment:
      estimatedMonthlyMortgage <= capacity.effectiveMonthlyRepayment,
    affordableByBudget:
      deal.purchasePrice <= capacity.recommendedMaxPurchasePrice,
  };
};

function App() {
  const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL as string | undefined)
    ?.trim()
    .replace(/\/$/, "");

  const useMockMode =
    String(import.meta.env.VITE_USE_MOCK || "false") === "true";

  const apiUrl = (path: string) => {
    if (apiBaseUrl) {
      return `${apiBaseUrl}${path}`;
    }
    return path;
  };

  const [purchaseGoal, setPurchaseGoal] = useState<PurchaseGoal | null>(null);
  const [availableEquity, setAvailableEquity] = useState("600000");
  const [monthlyNetIncome, setMonthlyNetIncome] = useState("18000");
  const [targetMonthlyRepayment, setTargetMonthlyRepayment] = useState("5500");
  const [city, setCity] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [minScore, setMinScore] = useState("40");

  const [currentStep, setCurrentStep] = useState(0);
  const [hasSubmitted, setHasSubmitted] = useState(false);

  const [capacity, setCapacity] = useState<FinancialCapacity | null>(null);
  const [matches, setMatches] = useState<DealMatch[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(
    useMockMode ? "מצב דמו פעיל (ללא שרת חיצוני)." : null,
  );

  const totalSteps = 7;
  const progressPercent = ((currentStep + 1) / totalSteps) * 100;

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat("he-IL", {
      style: "currency",
      currency: "ILS",
      maximumFractionDigits: 0,
    }).format(value);

  const formatPercent = (value: number) => `${value.toFixed(2)}%`;

  const getGoalLabel = (goal: PurchaseGoal | null) => {
    if (goal === "residence") {
      return "דירה למגורים";
    }
    if (goal === "investment") {
      return "דירה להשקעה";
    }
    return "לא הוגדר";
  };

  const isPositiveNumber = (value: string) =>
    Number.isFinite(Number(value)) && Number(value) > 0;

  const isMinScoreValid = (value: string) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed >= 0 && parsed <= 100;
  };

  const getStepValidationError = (step: number) => {
    if (step === 0 && !purchaseGoal) {
      return "בחר מטרה: דירה למגורים או דירה להשקעה.";
    }
    if (step === 1 && !isPositiveNumber(availableEquity)) {
      return "הזן הון עצמי תקין (מספר חיובי).";
    }
    if (step === 2 && !isPositiveNumber(monthlyNetIncome)) {
      return "הזן הכנסה חודשית תקינה (מספר חיובי).";
    }
    if (step === 3 && !isPositiveNumber(targetMonthlyRepayment)) {
      return "הזן החזר חודשי תקין (מספר חיובי).";
    }
    if (step === 5 && maxPrice.trim() && !isPositiveNumber(maxPrice)) {
      return "מחיר מקסימלי חייב להיות מספר חיובי או ריק.";
    }
    if (step === 6 && !isMinScoreValid(minScore)) {
      return "ציון התאמה חייב להיות בין 0 ל-100.";
    }
    return null;
  };

  const runMatchingLocal = (profile: FinancialProfile) => {
    const calculatedCapacity = evaluateFinancialCapacity(profile);
    const parsedMinScore = Number(minScore);
    const parsedMaxPrice = Number(maxPrice);

    const items = DEMO_DEALS.filter((deal) => {
      const cityMatch = city.trim()
        ? deal.city.toLowerCase().includes(city.trim().toLowerCase())
        : true;
      const priceMatch = Number.isFinite(parsedMaxPrice)
        ? deal.purchasePrice <= parsedMaxPrice
        : true;

      return cityMatch && priceMatch;
    })
      .map((deal) => buildDealMatch(deal, profile, calculatedCapacity))
      .filter((match) =>
        Number.isFinite(parsedMinScore)
          ? match.matchScore >= parsedMinScore
          : true,
      )
      .sort((a, b) => b.matchScore - a.matchScore);

    setCapacity(calculatedCapacity);
    setMatches(items);
    setTotal(items.length);
  };

  const runMatching = () => {
    const profilePayload = {
      availableEquity: Number(availableEquity),
      monthlyNetIncome: Number(monthlyNetIncome),
      targetMonthlyRepayment: Number(targetMonthlyRepayment),
    };

    if (
      !Number.isFinite(profilePayload.availableEquity) ||
      !Number.isFinite(profilePayload.monthlyNetIncome) ||
      !Number.isFinite(profilePayload.targetMonthlyRepayment) ||
      profilePayload.availableEquity <= 0 ||
      profilePayload.monthlyNetIncome <= 0 ||
      profilePayload.targetMonthlyRepayment <= 0
    ) {
      setError("נא להזין פרופיל פיננסי תקין (מספרים חיוביים).");
      return;
    }

    setLoading(true);
    setError(null);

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
          throw new Error("נכשלנו בחישוב פרופיל פיננסי");
        }
        return (await res.json()) as EvaluateResponse;
      })
      .then((evaluation) => {
        setCapacity(evaluation.capacity);

        const params = new URLSearchParams();
        params.set("availableEquity", String(profilePayload.availableEquity));
        params.set("monthlyNetIncome", String(profilePayload.monthlyNetIncome));
        params.set(
          "targetMonthlyRepayment",
          String(profilePayload.targetMonthlyRepayment),
        );
        if (city.trim()) {
          params.set("city", city.trim());
        }
        if (maxPrice.trim()) {
          params.set("maxPrice", maxPrice.trim());
        }
        if (minScore.trim()) {
          params.set("minScore", minScore.trim());
        }

        return fetch(apiUrl(`/api/deals/matches?${params.toString()}`));
      })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error("נכשלנו באיתור עסקאות מתאימות");
        }

        return (await res.json()) as MatchesResponse;
      })
      .then((matchesData) => {
        setMatches(matchesData.items);
        setTotal(matchesData.total);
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
    const validationError = getStepValidationError(currentStep);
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

  useEffect(() => {
    setCapacity(null);
    setMatches([]);
    setTotal(0);
    setHasSubmitted(false);
  }, [
    purchaseGoal,
    availableEquity,
    monthlyNetIncome,
    targetMonthlyRepayment,
    city,
    maxPrice,
    minScore,
  ]);

  const renderCurrentQuestion = () => {
    if (currentStep === 0) {
      return (
        <div className="question-block">
          <h2>מה מטרת הרכישה שלך?</h2>
          <p>נתאים את השלבים והלוגיקה בהמשך לפי הבחירה שלך.</p>
          <div className="goal-grid">
            <button
              type="button"
              className={`goal-button ${
                purchaseGoal === "residence" ? "goal-button-active" : ""
              }`}
              onClick={() => setPurchaseGoal("residence")}
            >
              דירה למגורים
            </button>
            <button
              type="button"
              className={`goal-button ${
                purchaseGoal === "investment" ? "goal-button-active" : ""
              }`}
              onClick={() => setPurchaseGoal("investment")}
            >
              דירה להשקעה
            </button>
          </div>
        </div>
      );
    }

    if (currentStep === 1) {
      return (
        <div className="question-block">
          <h2>מה ההון העצמי הפנוי שלך?</h2>
          <p>לדוגמה: 600000</p>
          <input
            type="number"
            min={0}
            value={availableEquity}
            onChange={(event) => setAvailableEquity(event.target.value)}
            placeholder="הון עצמי בש״ח"
          />
        </div>
      );
    }

    if (currentStep === 2) {
      return (
        <div className="question-block">
          <h2>מה ההכנסה נטו החודשית שלך?</h2>
          <p>לדוגמה: 18000</p>
          <input
            type="number"
            min={0}
            value={monthlyNetIncome}
            onChange={(event) => setMonthlyNetIncome(event.target.value)}
            placeholder="הכנסה חודשית נטו בש״ח"
          />
        </div>
      );
    }

    if (currentStep === 3) {
      return (
        <div className="question-block">
          <h2>מה ההחזר החודשי הנוח מבחינתך?</h2>
          <p>לדוגמה: 5500</p>
          <input
            type="number"
            min={0}
            value={targetMonthlyRepayment}
            onChange={(event) => setTargetMonthlyRepayment(event.target.value)}
            placeholder="החזר חודשי רצוי בש״ח"
          />
        </div>
      );
    }

    if (currentStep === 4) {
      return (
        <div className="question-block">
          <h2>באיזו עיר היית רוצה להתמקד? (אופציונלי)</h2>
          <p>אפשר להשאיר ריק כדי לקבל תוצאות מכל הארץ.</p>
          <input
            value={city}
            onChange={(event) => setCity(event.target.value)}
            placeholder="למשל תל אביב"
          />
        </div>
      );
    }

    if (currentStep === 5) {
      return (
        <div className="question-block">
          <h2>מה המחיר המקסימלי לרכישה? (אופציונלי)</h2>
          <p>אפשר להשאיר ריק אם אין מגבלה קשיחה.</p>
          <input
            type="number"
            min={0}
            value={maxPrice}
            onChange={(event) => setMaxPrice(event.target.value)}
            placeholder="למשל 3000000"
          />
        </div>
      );
    }

    return (
      <div className="question-block">
        <h2>מה ציון ההתאמה המינימלי שתרצה לראות?</h2>
        <p>ערך בין 0 ל-100. ערך מומלץ להתחלה: 40.</p>
        <input
          type="number"
          min={0}
          max={100}
          value={minScore}
          onChange={(event) => setMinScore(event.target.value)}
          placeholder="למשל 40"
        />
      </div>
    );
  };

  return (
    <main className="app-shell">
      <section className="hero-card">
        <p className="hero-kicker">NADLAN</p>
        <h1>התאמת נדל״ן חכמה לפי הפרופיל האישי שלך</h1>
        <p>
          תענה על כמה שאלות קצרות, שאלה אחת בכל פעם, ובסוף נציג לך עסקאות
          שמתאימות ליכולת שלך.
        </p>
      </section>

      <section className="wizard-card">
        <div className="wizard-top">
          <p>
            שלב {currentStep + 1} מתוך {totalSteps}
          </p>
          <div className="progress-track">
            <div
              className="progress-fill"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {renderCurrentQuestion()}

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
            {currentStep === totalSteps - 1 ? "הצג אפשרויות" : "המשך"}
          </button>
        </div>
      </section>

      <section className="summary-strip">
        <article className="summary-chip">
          מטרה: {getGoalLabel(purchaseGoal)}
        </article>
        <article className="summary-chip">
          הון עצמי: {availableEquity || "-"}
        </article>
        <article className="summary-chip">
          הכנסה: {monthlyNetIncome || "-"}
        </article>
      </section>

      {hasSubmitted && capacity && (
        <section className="card">
          <h2>תמונת יכולת פיננסית</h2>
          <div className="summary-grid">
            <article className="summary-item">
              <h3>החזר לפי הכנסה</h3>
              <p>{formatCurrency(capacity.maxRepaymentByIncome)}</p>
            </article>
            <article className="summary-item">
              <h3>החזר אפקטיבי לחישוב</h3>
              <p>{formatCurrency(capacity.effectiveMonthlyRepayment)}</p>
            </article>
            <article className="summary-item">
              <h3>הלוואה מוערכת מקסימלית</h3>
              <p>{formatCurrency(capacity.estimatedMaxLoanAmount)}</p>
            </article>
            <article className="summary-item">
              <h3>תקציב רכישה מומלץ</h3>
              <p>{formatCurrency(capacity.recommendedMaxPurchasePrice)}</p>
            </article>
          </div>
        </section>
      )}

      {hasSubmitted && (
        <section className="card">
          <h2>
            האופציות שלך ({total}){" "}
            {purchaseGoal ? `• ${getGoalLabel(purchaseGoal)}` : ""}
          </h2>
          {loading && <p>מחשב התאמות...</p>}
          {!loading && !error && matches.length === 0 && (
            <p>לא נמצאו עסקאות מתאימות לפילטרים שהוגדרו.</p>
          )}
          {!loading && !error && matches.length > 0 && (
            <div className="listings-grid">
              {matches.map((match) => (
                <article key={match.deal.id} className="listing-card">
                  <h3>{match.deal.title}</h3>
                  <p className="score-pill">
                    ציון התאמה: {match.matchScore}/100
                  </p>
                  <p>
                    {match.deal.city} • {match.deal.neighborhood}
                  </p>
                  <p>מחיר רכישה: {formatCurrency(match.deal.purchasePrice)}</p>
                  <p>שכירות צפויה: {formatCurrency(match.deal.expectedRent)}</p>
                  <p>
                    החזר משכנתא משוער:{" "}
                    {formatCurrency(match.estimatedMonthlyMortgage)}
                  </p>
                  <p>
                    תזרים נטו: {formatCurrency(match.monthlyCashflowNet)} •
                    תשואה ברוטו: {formatPercent(match.grossYieldPercent)}
                  </p>
                  <p>
                    {match.deal.rooms} חדרים • {match.deal.sqm} מ"ר • קומה{" "}
                    {match.deal.floor}
                  </p>
                  <p>{match.deal.description}</p>
                  <p>
                    התאמת החזר: {match.affordableByRepayment ? "כן" : "לא"} •
                    התאמת תקציב: {match.affordableByBudget ? "כן" : "לא"}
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
