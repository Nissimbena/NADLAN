import cors from "cors";
import express from "express";

const app = express();
const port = Number(process.env.PORT) || 8001;

type BuyerType = "firstHome" | "upgrader" | "investor";

type BankOffer = {
  id: string;
  name: string;
  annualInterestRatePercent: number;
  note: string;
};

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

type DealMatch = {
  deal: PropertyDeal;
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

const BANK_OFFERS: BankOffer[] = [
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

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

const round = (value: number) => Math.round(value);
const parseNumber = (value: unknown) => Number(value);

const getMaxFinancingRatio = (buyerType: BuyerType) => {
  if (buyerType === "firstHome") {
    return 0.75;
  }
  if (buyerType === "upgrader") {
    return 0.7;
  }
  return 0.5;
};

const getSelectedBankOffer = (selectedBankId?: string) =>
  BANK_OFFERS.find((bank) => bank.id === selectedBankId) ?? BANK_OFFERS[0];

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
    (loanAmount * monthlyRate * growth) / Math.max(growth - 1, Number.EPSILON);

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

const parseProfileInput = (input: unknown): FinancialProfileInput | null => {
  if (!input || typeof input !== "object") {
    return null;
  }

  const candidate = input as Record<string, unknown>;
  const buyerType = candidate.buyerType;

  if (
    buyerType !== "firstHome" &&
    buyerType !== "upgrader" &&
    buyerType !== "investor"
  ) {
    return null;
  }

  const availableEquity = parseNumber(candidate.availableEquity);
  const primaryMonthlyIncome = parseNumber(candidate.primaryMonthlyIncome);
  const spouseMonthlyIncome = parseNumber(candidate.spouseMonthlyIncome ?? 0);
  const existingMonthlyLoanRepayments = parseNumber(
    candidate.existingMonthlyLoanRepayments ?? 0,
  );
  const mortgageTermYears = parseNumber(candidate.mortgageTermYears);
  const selectedBankId = String(candidate.selectedBankId ?? "");

  if (
    !Number.isFinite(availableEquity) ||
    !Number.isFinite(primaryMonthlyIncome) ||
    !Number.isFinite(spouseMonthlyIncome) ||
    !Number.isFinite(existingMonthlyLoanRepayments) ||
    !Number.isFinite(mortgageTermYears)
  ) {
    return null;
  }

  if (
    availableEquity <= 0 ||
    primaryMonthlyIncome <= 0 ||
    spouseMonthlyIncome < 0 ||
    existingMonthlyLoanRepayments < 0 ||
    mortgageTermYears <= 0 ||
    mortgageTermYears > 30
  ) {
    return null;
  }

  return {
    buyerType,
    availableEquity,
    primaryMonthlyIncome,
    spouseMonthlyIncome,
    existingMonthlyLoanRepayments,
    mortgageTermYears,
    selectedBankId,
  };
};

const evaluateFinancialCapacity = (
  profile: FinancialProfileInput,
): FinancialCapacity => {
  const selectedBankOffer = getSelectedBankOffer(profile.selectedBankId);
  const annualInterestRatePercent = selectedBankOffer.annualInterestRatePercent;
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
    annualInterestRatePercent,
    profile.mortgageTermYears,
  );
  const maxApprovedMortgage = Math.min(maxLoanByEquity, maxLoanByIncome);
  const maxPurchaseBudget = round(
    profile.availableEquity + maxApprovedMortgage,
  );
  const estimatedMonthlyRepaymentForMaxMortgage =
    estimateMonthlyMortgagePayment(
      maxApprovedMortgage,
      annualInterestRatePercent,
      profile.mortgageTermYears,
    );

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
    annualInterestRatePercent,
    estimatedMonthlyRepaymentForMaxMortgage,
    bindingConstraint: maxLoanByEquity <= maxLoanByIncome ? "equity" : "income",
    selectedBankOffer,
  };
};

const buildDealMatch = (
  deal: PropertyDeal,
  profile: FinancialProfileInput,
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
      ? (capacity.maxPurchaseBudget - deal.purchasePrice) /
        capacity.maxPurchaseBudget
      : -1;
  const safetyScore = clamp(round((budgetSafetyRatio + 0.2) * 100), 0, 100);

  const affordableByEquity = profile.availableEquity >= minRequiredEquity;
  const affordableByBudget =
    requiredLoanAmount <= capacity.maxApprovedMortgage &&
    deal.purchasePrice <= capacity.maxPurchaseBudget;
  const affordableByRepayment =
    requiredMonthlyMortgage <= capacity.maxMonthlyRepayment;
  const relevant =
    affordableByEquity && affordableByBudget && affordableByRepayment;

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
      "NADLAN backend is running. Mortgage matching MVP uses in-memory mock deals and bank offers.",
  });
});

app.get("/api/banks", (_req, res) => {
  res.json({
    items: BANK_OFFERS,
    defaultBankId: BANK_OFFERS[0].id,
  });
});

app.post("/api/profiles/evaluate", (req, res) => {
  const profile = parseProfileInput(req.body);

  if (!profile) {
    res.status(400).json({
      message:
        "Invalid input. expected: buyerType, availableEquity, primaryMonthlyIncome, spouseMonthlyIncome, existingMonthlyLoanRepayments, mortgageTermYears, selectedBankId.",
    });
    return;
  }

  const capacity = evaluateFinancialCapacity(profile);

  res.json({
    profile,
    capacity,
    bankOffers: BANK_OFFERS,
  });
});

app.get("/api/deals/matches", (req, res) => {
  const profile = parseProfileInput({
    buyerType: req.query.buyerType,
    availableEquity: req.query.availableEquity,
    primaryMonthlyIncome: req.query.primaryMonthlyIncome,
    spouseMonthlyIncome: req.query.spouseMonthlyIncome,
    existingMonthlyLoanRepayments: req.query.existingMonthlyLoanRepayments,
    mortgageTermYears: req.query.mortgageTermYears,
    selectedBankId: req.query.selectedBankId,
  });

  if (!profile) {
    res.status(400).json({
      message:
        "Missing required query params: buyerType, availableEquity, primaryMonthlyIncome, spouseMonthlyIncome, existingMonthlyLoanRepayments, mortgageTermYears, selectedBankId",
    });
    return;
  }

  const city = typeof req.query.city === "string" ? req.query.city.trim() : "";
  const capacity = evaluateFinancialCapacity(profile);

  const matches = deals
    .filter((deal) =>
      city ? deal.city.toLowerCase().includes(city.toLowerCase()) : true,
    )
    .map((deal) => buildDealMatch(deal, profile, capacity))
    .filter((match) => match.relevant)
    .sort((a, b) => b.matchScore - a.matchScore);

  res.json({
    profile,
    capacity,
    bankOffers: BANK_OFFERS,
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
    buyerType: req.query.buyerType,
    availableEquity: req.query.availableEquity,
    primaryMonthlyIncome: req.query.primaryMonthlyIncome,
    spouseMonthlyIncome: req.query.spouseMonthlyIncome,
    existingMonthlyLoanRepayments: req.query.existingMonthlyLoanRepayments,
    mortgageTermYears: req.query.mortgageTermYears,
    selectedBankId: req.query.selectedBankId,
  });

  if (!profile) {
    res.json({
      deal,
      bankOffers: BANK_OFFERS,
    });
    return;
  }

  const capacity = evaluateFinancialCapacity(profile);
  const match = buildDealMatch(deal, profile, capacity);

  res.json({
    profile,
    capacity,
    bankOffers: BANK_OFFERS,
    match,
  });
});

app.listen(port, () => {
  console.log(`NADLAN backend listening on http://localhost:${port}`);
});
