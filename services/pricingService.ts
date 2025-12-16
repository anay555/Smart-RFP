import { MatchResult, PricingBreakdown, PricingConfig, Product, CustomPricingItem } from "../types";

export const calculatePricing = (
  product: Product,
  quantity: number,
  config: PricingConfig,
  marginPct: number = 15,
  rfpSpecs?: any,
  customItems: CustomPricingItem[] = []
): PricingBreakdown => {
  
  const materialCost = product.unit_price * quantity;
  
  // Determine test costs based on simple heuristics from specs
  // If specs mention "Type test", add it.
  let testCost = config.routineTestPrice;
  const specString = JSON.stringify(rfpSpecs || "").toLowerCase();
  
  if (specString.includes("type test")) {
    testCost += config.typeTestPrice;
  }

  const freightCost = materialCost * (config.freightPct / 100);
  
  // Calculate Custom Items total
  const customItemsTotal = customItems.reduce((sum, item) => sum + item.value, 0);

  // Overhead is on top of direct costs (Material + Test + Freight + Custom Items)
  // Usually overhead applies to operational costs, here simplified as % of direct base
  const baseDirectCost = materialCost + testCost + freightCost + customItemsTotal;
  const overheadCost = baseDirectCost * (config.overheadPct / 100);
  
  const subTotal = baseDirectCost + overheadCost;
  
  // Tax
  const tax = subTotal * (config.gstPct / 100);
  const totalCost = subTotal + tax;
  
  // Final Price with Margin
  // Margin is usually calculated as % of sell price or mark up on cost. 
  // Let's assume Markup on Cost for simplicity here.
  const finalPrice = totalCost * (1 + marginPct / 100);

  return {
    materialCost,
    testCost,
    freightCost,
    overheadCost,
    tax,
    customItemsTotal,
    totalCost,
    marginPct,
    finalPrice,
    customLineItems: customItems
  };
};