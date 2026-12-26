export type PrintOptions = {
  color: "bw" | "color";
  paperSize: "A4" | "A3";
  sides: "single" | "double";
  copies: number;
  pages: number;
  binding: boolean;
  lamination: boolean;
};

export type ShopPrices = {
  bw_per_page: number;
  color_per_page: number;
  a3_multiplier: number;
  double_sided_discount: number;
  binding_price: number;
  lamination_price: number;
};

export function calculatePrice(
  options: PrintOptions,
  prices: ShopPrices,
  platformFeeRate = 0.03
) {
  const perPage =
    (options.color === "color" ? prices.color_per_page : prices.bw_per_page) *
    (options.paperSize === "A3" ? prices.a3_multiplier : 1) *
    (options.sides === "double" ? 1 - prices.double_sided_discount : 1);
  const printing = Math.round(perPage * options.pages * options.copies * 100) / 100;
  const finishing =
    (options.binding ? prices.binding_price : 0) +
    (options.lamination ? prices.lamination_price : 0);
  const platformFee = Math.round((printing + finishing) * platformFeeRate * 100) / 100;
  return {
    printing,
    finishing,
    platformFee,
    total: Math.round((printing + finishing + platformFee) * 100) / 100
  };
}

export function countSelectedPages(pageRange: string, pageCount: number) {
  if (!pageRange.trim()) return pageCount;
  const selected = new Set<number>();
  for (const part of pageRange.split(",")) {
    const [startText, endText] = part.trim().split("-");
    const start = Number(startText);
    const end = endText === undefined ? start : Number(endText);
    if (!Number.isInteger(start) || !Number.isInteger(end) || start < 1 || end < start || end > pageCount) {
      return null;
    }
    for (let page = start; page <= end; page++) selected.add(page);
  }
  return selected.size || null;
}
