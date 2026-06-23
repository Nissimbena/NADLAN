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

function App() {
  const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL as string | undefined)
    ?.trim()
    .replace(/\/$/, "");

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
      .catch((err: Error) => {
        setError(err.message);
        setMatches([]);
        setTotal(0);
        setCapacity(null);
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
