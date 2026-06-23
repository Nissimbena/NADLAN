import cors from "cors";
import express from "express";

const app = express();
const port = Number(process.env.PORT) || 8001;

type PropertyDeal = {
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

type FinancialProfileInput = {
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

type DealMatch = {
  deal: PropertyDeal;
  estimatedLoanAmount: number;
  estimatedMonthlyMortgage: number;
  monthlyCashflowNet: number;
  grossYieldPercent: number;
  matchScore: number;
  affordableByRepayment: boolean;
  affordableByBudget: boolean;
};

const deals: PropertyDeal[] = [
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

const parseProfileInput = (input: unknown): FinancialProfileInput | null => {
  if (!input || typeof input !== "object") {
    return null;
  }

  const candidate = input as Record<string, unknown>;
  const availableEquity = Number(candidate.availableEquity);
  const monthlyNetIncome = Number(candidate.monthlyNetIncome);
  const targetMonthlyRepayment = Number(candidate.targetMonthlyRepayment);

  if (
    !Number.isFinite(availableEquity) ||
    !Number.isFinite(monthlyNetIncome) ||
    !Number.isFinite(targetMonthlyRepayment)
  ) {
    return null;
  }

  if (
    availableEquity <= 0 ||
    monthlyNetIncome <= 0 ||
    targetMonthlyRepayment <= 0
  ) {
    return null;
  }

  return {
    availableEquity,
    monthlyNetIncome,
    targetMonthlyRepayment,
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

const evaluateFinancialCapacity = (
  profile: FinancialProfileInput,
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

const buildDealMatch = (
  deal: PropertyDeal,
  profile: FinancialProfileInput,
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

app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "nadlan-backend",
    timestamp: new Date().toISOString(),
  });
});

app.get("/api", (_req, res) => {
  res.json({
    message:
      "NADLAN backend is running. Financial matching MVP uses in-memory mock deals.",
  });
});

app.post("/api/profiles/evaluate", (req, res) => {
  const profile = parseProfileInput(req.body);

  if (!profile) {
    res.status(400).json({
      message:
        "Invalid input. expected: availableEquity, monthlyNetIncome, targetMonthlyRepayment as positive numbers.",
    });
    return;
  }

  const capacity = evaluateFinancialCapacity(profile);

  res.json({
    profile,
    capacity,
  });
});

app.get("/api/deals/matches", (req, res) => {
  const profile = parseProfileInput({
    availableEquity: req.query.availableEquity,
    monthlyNetIncome: req.query.monthlyNetIncome,
    targetMonthlyRepayment: req.query.targetMonthlyRepayment,
  });

  if (!profile) {
    res.status(400).json({
      message:
        "Missing required query params: availableEquity, monthlyNetIncome, targetMonthlyRepayment",
    });
    return;
  }

  const city = typeof req.query.city === "string" ? req.query.city.trim() : "";
  const maxPrice = Number(req.query.maxPrice);
  const minScore = Number(req.query.minScore);

  const capacity = evaluateFinancialCapacity(profile);

  let filteredDeals = deals.filter((deal) => {
    const cityMatch = city
      ? deal.city.toLowerCase().includes(city.toLowerCase())
      : true;
    const priceMatch = Number.isFinite(maxPrice)
      ? deal.purchasePrice <= maxPrice
      : true;
    return cityMatch && priceMatch;
  });

  const matches = filteredDeals
    .map((deal) => buildDealMatch(deal, profile, capacity))
    .filter((match) =>
      Number.isFinite(minScore) ? match.matchScore >= minScore : true,
    )
    .sort((a, b) => b.matchScore - a.matchScore);

  res.json({
    profile,
    capacity,
    total: matches.length,
    items: matches,
  });
});

app.get("/api/deals/:id", (req, res) => {
  const deal = deals.find((item) => item.id === req.params.id);

  if (!deal) {
    res.status(404).json({ message: "Deal not found" });
    return;
  }

  const profile = parseProfileInput({
    availableEquity: req.query.availableEquity,
    monthlyNetIncome: req.query.monthlyNetIncome,
    targetMonthlyRepayment: req.query.targetMonthlyRepayment,
  });

  if (!profile) {
    res.json({
      deal,
      assumptions: {
        annualInterestRate: ANNUAL_INTEREST_RATE,
        mortgageTermYears: MORTGAGE_TERM_YEARS,
      },
    });
    return;
  }

  const capacity = evaluateFinancialCapacity(profile);
  const match = buildDealMatch(deal, profile, capacity);

  res.json({
    profile,
    capacity,
    match,
    assumptions: {
      annualInterestRate: ANNUAL_INTEREST_RATE,
      mortgageTermYears: MORTGAGE_TERM_YEARS,
    },
  });
});

app.get("/api/listings", (_req, res) => {
  res.json({
    message:
      "Legacy prototype endpoint. use /api/profiles/evaluate and /api/deals/matches for financial matching flow.",
  });
});

app.get("/api/listings/:id", (_req, res) => {
  res.status(410).json({
    message: "Listing endpoint replaced by /api/deals/:id",
  });
});

app.listen(port, () => {
  console.log(`NADLAN backend listening on http://localhost:${port}`);
});
