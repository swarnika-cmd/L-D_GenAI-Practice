import { tool } from "langchain";
import { z } from "zod";

const products = [
  { id: 1, name: "Lenovo IdeaPad", category: "laptop", price: 45000, stock: 8, ram: "8GB" },
  { id: 2, name: "ASUS Vivobook", category: "laptop", price: 55000, stock: 5, ram: "16GB" },
  { id: 3, name: "MacBook Air", category: "laptop", price: 90000, stock: 3, ram: "16GB" },
  { id: 4, name: "Dell Inspiron", category: "laptop", price: 60000, stock: 0, ram: "16GB" },
  { id: 5, name: "Logitech Mouse", category: "accessories", price: 1500, stock: 20 },
  { id: 6, name: "Mechanical Keyboard", category: "accessories", price: 3500, stock: 12 },
];

function parseRamGB(ramString) {
  if (typeof ramString !== "string") return null;
  const match = ramString.match(/(\d+)\s*GB/i);
  return match ? Number(match[1]) : null;
}

function findProductByName(productName) {
  const query = productName.trim().toLowerCase();
  const exact = products.find((p) => p.name.toLowerCase() === query);
  if (exact) return exact;
  return products.find((p) => p.name.toLowerCase().includes(query)) ?? null;
}

export const searchProductTool = tool(
  async ({ productName }) => {
    console.log(`[TOOL] search_product called with productName="${productName}"`);
    const product = findProductByName(productName);
    if (!product) {
      return JSON.stringify({
        found: false,
        message: `Product "${productName}" was not found in the store catalogue.`,
      });
    }
    return JSON.stringify({
      found: true,
      currency: "INR",
      product: {
        ...product,
        inStock: product.stock > 0,
      },
    });
  },
  {
    name: "search_product",
    description: "Retrieves internal store details (price, category, RAM, stock) for a specific product by name.",
    schema: z.object({
      productName: z.string().min(1).describe("Name of the product to search for in the store catalogue."),
    }),
  }
);

export const filterProductsTool = tool(
  async ({ category, maxPrice, minRamGB }) => {
    console.log(
      `[TOOL] filter_products called with category="${category}", maxPrice=${maxPrice}, minRamGB=${minRamGB}`
    );
    const normalizedCategory = category.trim().toLowerCase();

    const matches = products
      .filter((p) => p.category.toLowerCase() === normalizedCategory)
      .filter((p) => (maxPrice !== undefined ? p.price <= maxPrice : true))
      .filter((p) => {
        if (minRamGB === undefined) return true;
        const ramGB = parseRamGB(p.ram);
        return ramGB !== null && ramGB >= minRamGB;
      })
      .map((p) => ({
        ...p,
        inStock: p.stock > 0,
      }));

    return JSON.stringify({
      currency: "INR",
      count: matches.length,
      products: matches,
    });
  },
  {
    name: "filter_products",
    description:
      "Filters internal store products by category (e.g., laptop, accessories), optional inclusive maxPrice in INR, and optional minRamGB. Returns matching products including stock counts.",
    schema: z.object({
      category: z.string().min(1).describe("Product category such as 'laptop' or 'accessories'."),
      maxPrice: z
        .number()
        .finite()
        .nonnegative()
        .optional()
        .describe("Optional inclusive maximum price in INR."),
      minRamGB: z
        .number()
        .finite()
        .positive()
        .optional()
        .describe("Optional minimum RAM capacity in GB (e.g., 16)."),
    }),
  }
);

export const checkStockTool = tool(
  async ({ productName }) => {
    console.log(`[TOOL] check_stock called with productName="${productName}"`);
    const product = findProductByName(productName);
    if (!product) {
      return JSON.stringify({
        found: false,
        message: `Product "${productName}" was not found in the store catalogue.`,
      });
    }
    return JSON.stringify({
      found: true,
      name: product.name,
      stock: product.stock,
      inStock: product.stock > 0,
      status: product.stock > 0 ? "In stock" : "Out of stock",
    });
  },
  {
    name: "check_stock",
    description: "Checks internal store availability and stock count for a specific product.",
    schema: z.object({
      productName: z.string().min(1).describe("Name of the product to check availability for."),
    }),
  }
);

export const calculateBundleCostTool = tool(
  async ({ items, budget }) => {
    console.log(`[TOOL] calculate_bundle_cost called with ${items.length} item(s)`);
    const resolvedItems = [];
    let totalCost = 0;

    for (const item of items) {
      const product = findProductByName(item.productName);
      if (!product) {
        return JSON.stringify({
          valid: false,
          error: `Product "${item.productName}" not found in the store catalogue.`,
        });
      }
      const lineTotal = product.price * item.quantity;
      totalCost += lineTotal;
      resolvedItems.push({
        name: product.name,
        unitPrice: product.price,
        quantity: item.quantity,
        lineTotal,
        inStock: product.stock >= item.quantity,
        availableStock: product.stock,
      });
    }

    const result = {
      valid: true,
      currency: "INR",
      items: resolvedItems,
      totalCost,
      allInStock: resolvedItems.every((i) => i.inStock),
    };

    if (budget !== undefined) {
      result.budget = budget;
      result.withinBudget = totalCost <= budget;
      result.difference = budget - totalCost;
    }

    return JSON.stringify(result);
  },
  {
    name: "calculate_bundle_cost",
    description:
      "Calculates the combined INR cost of multiple store products and optionally checks whether the bundle fits within a budget.",
    schema: z.object({
      items: z
        .array(
          z.object({
            productName: z.string().min(1),
            quantity: z.number().int().positive().default(1),
          })
        )
        .min(1),
      budget: z.number().finite().nonnegative().optional(),
    }),
  }
);

export const customShoppingTools = [
  searchProductTool,
  filterProductsTool,
  checkStockTool,
  calculateBundleCostTool,
];
