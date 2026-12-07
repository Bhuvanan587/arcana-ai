import type { LanguageId } from '../types';

/**
 * Curated sample snippets — one per supported language.
 * Each snippet is a small, realistic calculation function so the
 * workspace feels alive the moment it loads.
 */
export const SAMPLE_CODE: Record<LanguageId, string> = {
  python: `"""Order total helpers."""


def calculate_total(prices: list[float], tax_rate: float = 0.08) -> float:
    """Return the total price, including tax, for a list of item prices."""
    if not prices:
        raise ValueError("prices must not be empty")

    subtotal = sum(prices)
    return round(subtotal * (1 + tax_rate), 2)


if __name__ == "__main__":
    items = [19.99, 5.50, 12.25]
    print(f"Total: \${calculate_total(items):.2f}")
`,
  javascript: `function calculateTotal(prices, taxRate = 0.08) {
  if (!Array.isArray(prices) || prices.length === 0) {
    throw new Error("prices must be a non-empty array");
  }

  const subtotal = prices.reduce((sum, price) => sum + price, 0);
  return Math.round(subtotal * (1 + taxRate) * 100) / 100;
}

const items = [19.99, 5.5, 12.25];
console.log(\`Total: $\${calculateTotal(items).toFixed(2)}\`);
`,
  typescript: `interface LineItem {
  name: string;
  price: number;
}

function calculateTotal(items: LineItem[], taxRate = 0.08): number {
  if (items.length === 0) {
    throw new Error("At least one line item is required");
  }

  const subtotal = items.reduce((sum, item) => sum + item.price, 0);
  return Math.round(subtotal * (1 + taxRate) * 100) / 100;
}

const cart: LineItem[] = [
  { name: "Keyboard", price: 129.0 },
  { name: "Mouse", price: 49.5 },
];

console.log(\`Total: $\${calculateTotal(cart).toFixed(2)}\`);
`,
  java: `import java.util.List;

public final class Calculator {
    private static final double DEFAULT_TAX_RATE = 0.08;

    public static double calculateTotal(List<Double> prices) {
        if (prices == null || prices.isEmpty()) {
            throw new IllegalArgumentException("prices must not be empty");
        }

        double subtotal = prices.stream().mapToDouble(Double::doubleValue).sum();
        return Math.round(subtotal * (1 + DEFAULT_TAX_RATE) * 100.0) / 100.0;
    }

    public static void main(String[] args) {
        List<Double> items = List.of(19.99, 5.50, 12.25);
        System.out.printf("Total: $%.2f%n", calculateTotal(items));
    }
}
`,
  cpp: `#include <cmath>
#include <iostream>
#include <numeric>
#include <stdexcept>
#include <vector>

double calculate_total(const std::vector<double>& prices, double tax_rate = 0.08) {
    if (prices.empty()) {
        throw std::invalid_argument("prices must not be empty");
    }

    const double subtotal = std::accumulate(prices.begin(), prices.end(), 0.0);
    return std::round(subtotal * (1 + tax_rate) * 100.0) / 100.0;
}

int main() {
    const std::vector<double> items{19.99, 5.50, 12.25};
    std::cout << "Total: $" << calculate_total(items) << '\\n';
    return 0;
}
`,
  go: `package main

import (
\t"errors"
\t"fmt"
\t"math"
)

const defaultTaxRate = 0.08

func calculateTotal(prices []float64, taxRate float64) (float64, error) {
\tif len(prices) == 0 {
\t\treturn 0, errors.New("prices must not be empty")
\t}

\tsubtotal := 0.0
\tfor _, price := range prices {
\t\tsubtotal += price
\t}
\treturn math.Round(subtotal*(1+taxRate)*100) / 100, nil
}

func main() {
\ttotal, err := calculateTotal([]float64{19.99, 5.5, 12.25}, defaultTaxRate)
\tif err != nil {
\t\tpanic(err)
\t}
\tfmt.Printf("Total: $%.2f\\n", total)
}
`,
};
