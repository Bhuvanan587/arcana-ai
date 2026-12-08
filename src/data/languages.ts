import type { LanguageId, LanguageOption } from '../types';

/**
 * Centralized language configuration — the single source of truth for
 * display names, Monaco identifiers, file extensions, starter snippets and
 * the test frameworks that make sense for each language.
 *
 * Order is intentional: it drives every selector in the workspace.
 */
export const LANGUAGES: readonly LanguageOption[] = [
  {
    id: 'python',
    label: 'Python',
    monacoLanguage: 'python',
    extension: 'py',
    fileName: 'calculator.py',
    testFrameworks: ['pytest', 'unittest'],
    defaultTestFramework: 'pytest',
    sampleCode: `"""Order total helpers."""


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
  },
  {
    id: 'javascript',
    label: 'JavaScript',
    monacoLanguage: 'javascript',
    extension: 'js',
    fileName: 'calculator.js',
    testFrameworks: ['jest', 'vitest'],
    defaultTestFramework: 'jest',
    sampleCode: `function calculateTotal(prices, taxRate = 0.08) {
  if (!Array.isArray(prices) || prices.length === 0) {
    throw new Error("prices must be a non-empty array");
  }

  const subtotal = prices.reduce((sum, price) => sum + price, 0);
  return Math.round(subtotal * (1 + taxRate) * 100) / 100;
}

const items = [19.99, 5.5, 12.25];
console.log(\`Total: \$\${calculateTotal(items).toFixed(2)}\`);
`,
  },
  {
    id: 'typescript',
    label: 'TypeScript',
    monacoLanguage: 'typescript',
    extension: 'ts',
    fileName: 'calculator.ts',
    testFrameworks: ['vitest', 'jest'],
    defaultTestFramework: 'vitest',
    sampleCode: `interface LineItem {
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

console.log(\`Total: \$\${calculateTotal(cart).toFixed(2)}\`);
`,
  },
  {
    id: 'java',
    label: 'Java',
    monacoLanguage: 'java',
    extension: 'java',
    fileName: 'Calculator.java',
    testFrameworks: ['junit'],
    defaultTestFramework: 'junit',
    sampleCode: `import java.util.List;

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
  },
  {
    id: 'cpp',
    label: 'C++',
    monacoLanguage: 'cpp',
    extension: 'cpp',
    fileName: 'calculator.cpp',
    testFrameworks: ['googletest', 'catch2'],
    defaultTestFramework: 'googletest',
    sampleCode: `#include <cmath>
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
  },
  {
    id: 'go',
    label: 'Go',
    monacoLanguage: 'go',
    extension: 'go',
    fileName: 'main.go',
    testFrameworks: ['go-test'],
    defaultTestFramework: 'go-test',
    sampleCode: `package main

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
  },
];

export function getLanguage(id: LanguageId): LanguageOption {
  const language = LANGUAGES.find((option) => option.id === id);
  if (!language) {
    throw new Error(`Unsupported language id: ${id}`);
  }
  return language;
}

/** Returns the first supported language that differs from `excluded`. */
export function pickAlternativeLanguage(excluded: LanguageId): LanguageId {
  const alternative = LANGUAGES.find((option) => option.id !== excluded);
  return alternative ? alternative.id : 'javascript';
}

/** True when the language's starter snippet is still untouched. */
export function isPristineSample(code: string, languageId: LanguageId): boolean {
  return code === getLanguage(languageId).sampleCode;
}
