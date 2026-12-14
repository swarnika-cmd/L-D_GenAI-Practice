import { tool } from "langchain";
import { z } from "zod";

const expenses = [
  { id: 1, category: "food", amount: 450 },
  { id: 2, category: "travel", amount: 1200 },
  { id: 3, category: "shopping", amount: 2500 },
  { id: 4, category: "food", amount: 800 },
  { id: 5, category: "entertainment", amount: 1500 },
  { id: 6, category: "travel", amount: 600 },
  { id: 7, category: "food", amount: 950 },
  { id: 8, category: "shopping", amount: 3000 },
  { id: 9, category: "utilities", amount: 1800 },
  { id: 10, category: "entertainment", amount: 700 },
];

const monthlyBudget = 20000;

function calculateTotalExpenses() {
  return expenses.reduce((sum, item) => sum + item.amount, 0);
}

function calculateCategoryExpenses(category) {
  const normalized = category.trim().toLowerCase();
  const matching = expenses.filter(
    (item) => item.category.toLowerCase() === normalized
  );

  if (matching.length === 0) {
    return {
      found: false,
      category: normalized,
      total: 0,
      currency: "INR",
      message: `No recorded expenses found for category "${normalized}".`,
    };
  }

  const total = matching.reduce((sum, item) => sum + item.amount, 0);
  return {
    found: true,
    category: normalized,
    total,
    currency: "INR",
    transactionCount: matching.length,
  };
}

function calculateExpenseBreakdown() {
  const byCategory = expenses.reduce((acc, item) => {
    const key = item.category.toLowerCase();
    acc[key] = (acc[key] || 0) + item.amount;
    return acc;
  }, {});

  const sortedCategories = Object.entries(byCategory).sort((a, b) => b[1] - a[1]);
  const highestCategory = sortedCategories[0]
    ? { category: sortedCategories[0][0], amount: sortedCategories[0][1] }
    : null;

  return {
    currency: "INR",
    breakdown: byCategory,
    highestCategory,
    total: calculateTotalExpenses(),
  };
}

function calculateBudgetStatus(proposedAmount) {
  const totalSpent = calculateTotalExpenses();
  const remainingBudget = monthlyBudget - totalSpent;

  const status = {
    currency: "INR",
    monthlyBudget,
    totalSpent,
    remainingBudget,
  };

  if (proposedAmount !== undefined) {
    const difference = remainingBudget - proposedAmount;
    status.proposedAmount = proposedAmount;
    status.canAfford = difference >= 0;
    status.exceedsBy = difference < 0 ? Math.abs(difference) : 0;
    status.remainingAfterPurchase = difference >= 0 ? difference : 0;
  }

  return status;
}

export const getTotalExpensesTool = tool(
  async () => {
    console.log("[TOOL] get_total_expenses called");
    return JSON.stringify({
      currency: "INR",
      totalSpent: calculateTotalExpenses(),
    });
  },
  {
    name: "get_total_expenses",
    description: "Returns the total expenditure across all recorded expenses in INR.",
    schema: z.object({}),
  }
);

export const getCategoryExpensesTool = tool(
  async ({ category }) => {
    console.log(`[TOOL] get_category_expenses called with category="${category}"`);
    return JSON.stringify(calculateCategoryExpenses(category));
  },
  {
    name: "get_category_expenses",
    description:
      "Returns total expenditure in INR for a specific expense category, or a not-found result if no expenses exist for that category.",
    schema: z.object({
      category: z
        .string()
        .min(1)
        .describe("The expense category to look up (e.g., food, travel, shopping, entertainment, utilities)."),
    }),
  }
);

export const getExpenseBreakdownTool = tool(
  async () => {
    console.log("[TOOL] get_expense_breakdown called");
    return JSON.stringify(calculateExpenseBreakdown());
  },
  {
    name: "get_expense_breakdown",
    description:
      "Returns spending grouped by category in INR, including the highest spending category and overall total.",
    schema: z.object({}),
  }
);

export const getBudgetStatusTool = tool(
  async ({ proposedAmount }) => {
    console.log(
      `[TOOL] get_budget_status called${proposedAmount !== undefined ? ` with proposedAmount=${proposedAmount}` : ""}`
    );
    return JSON.stringify(calculateBudgetStatus(proposedAmount));
  },
  {
    name: "get_budget_status",
    description:
      "Returns the monthly budget, total spent, and remaining balance in INR. Optionally accepts a proposedAmount to check whether a planned purchase fits within the remaining budget.",
    schema: z.object({
      proposedAmount: z
        .number()
        .finite()
        .positive()
        .optional()
        .describe("Optional planned purchase amount in INR to check against the remaining budget."),
    }),
  }
);

export const expenseTools = [
  getTotalExpensesTool,
  getCategoryExpensesTool,
  getExpenseBreakdownTool,
  getBudgetStatusTool,
];
