import { useState, useMemo } from "react";
import { Layout } from "@/components/layout";
import { Button, Input } from "@/components/ui-elements";
import { DollarSign, Calculator, TrendingUp } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { formatCurrency } from "@/lib/utils";

export function Finance() {
  const [loanAmount, setLoanAmount] = useState("75000");
  const [downPayment, setDownPayment] = useState("15000");
  const [interestRate, setInterestRate] = useState("6.5");
  const [loanTerm, setLoanTerm] = useState("180");

  const result = useMemo(() => {
    const principal = Math.max(0, Number(loanAmount) - Number(downPayment));
    const rate = Number(interestRate) / 100 / 12;
    const months = Number(loanTerm);
    if (principal <= 0 || rate <= 0 || months <= 0) return null;

    const monthlyPayment = (principal * rate * Math.pow(1 + rate, months)) / (Math.pow(1 + rate, months) - 1);
    const totalCost = monthlyPayment * months;
    const totalInterest = totalCost - principal;

    const chartData = [];
    let remaining = principal;
    const yearCount = Math.ceil(months / 12);
    for (let y = 1; y <= yearCount; y++) {
      const monthsInYear = Math.min(12, months - (y - 1) * 12);
      let yearPrincipal = 0;
      let yearInterest = 0;
      for (let m = 0; m < monthsInYear; m++) {
        const interestPmt = remaining * rate;
        const principalPmt = monthlyPayment - interestPmt;
        yearInterest += interestPmt;
        yearPrincipal += principalPmt;
        remaining -= principalPmt;
      }
      chartData.push({
        year: `Year ${y}`,
        principal: Math.round(yearPrincipal),
        interest: Math.round(yearInterest),
      });
    }

    return { monthlyPayment, totalCost, totalInterest, principal, chartData };
  }, [loanAmount, downPayment, interestRate, loanTerm]);

  return (
    <Layout>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10 mb-4">
            <Calculator className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-4xl font-display font-bold mb-3">RV Payment Calculator</h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Estimate your monthly payments and total cost of ownership. Adjust the numbers below to fit your budget.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          <div className="bg-card border border-border rounded-2xl p-6 space-y-5">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-primary" /> Loan Details
            </h2>
            <div>
              <label className="text-sm font-medium text-muted-foreground mb-1 block">RV Price</label>
              <Input type="number" value={loanAmount} onChange={(e) => setLoanAmount(e.target.value)} />
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground mb-1 block">Down Payment</label>
              <Input type="number" value={downPayment} onChange={(e) => setDownPayment(e.target.value)} />
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground mb-1 block">Interest Rate (%)</label>
              <Input type="number" step="0.1" value={interestRate} onChange={(e) => setInterestRate(e.target.value)} />
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground mb-1 block">Loan Term</label>
              <select
                className="h-11 w-full rounded-lg border-2 border-border bg-background px-4 text-sm font-medium outline-none focus:border-primary"
                value={loanTerm}
                onChange={(e) => setLoanTerm(e.target.value)}
              >
                <option value="60">5 Years (60 months)</option>
                <option value="120">10 Years (120 months)</option>
                <option value="180">15 Years (180 months)</option>
                <option value="240">20 Years (240 months)</option>
              </select>
            </div>
          </div>

          <div className="space-y-6">
            {result && (
              <>
                <div className="bg-primary text-primary-foreground rounded-2xl p-6 text-center">
                  <p className="text-sm opacity-80 mb-1">Estimated Monthly Payment</p>
                  <p className="text-5xl font-display font-bold">{formatCurrency(result.monthlyPayment)}</p>
                  <p className="text-sm opacity-70 mt-2">per month for {Number(loanTerm) / 12} years</p>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-card border border-border rounded-xl p-4 text-center">
                    <p className="text-xs text-muted-foreground mb-1">Loan Amount</p>
                    <p className="text-lg font-bold">{formatCurrency(result.principal)}</p>
                  </div>
                  <div className="bg-card border border-border rounded-xl p-4 text-center">
                    <p className="text-xs text-muted-foreground mb-1">Total Interest</p>
                    <p className="text-lg font-bold text-orange-600">{formatCurrency(result.totalInterest)}</p>
                  </div>
                  <div className="bg-card border border-border rounded-xl p-4 text-center">
                    <p className="text-xs text-muted-foreground mb-1">Total Cost</p>
                    <p className="text-lg font-bold">{formatCurrency(result.totalCost)}</p>
                  </div>
                </div>
                <div className="bg-card border border-border rounded-2xl p-6">
                  <h3 className="text-sm font-semibold mb-4 flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-primary" /> Payment Breakdown by Year
                  </h3>
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={result.chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="year" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                      <Tooltip
                        formatter={(value: number) => formatCurrency(value)}
                        contentStyle={{ borderRadius: 12, border: "1px solid hsl(var(--border))" }}
                      />
                      <Bar dataKey="principal" stackId="a" name="Principal" fill="hsl(var(--primary))" radius={[0, 0, 0, 0]} />
                      <Bar dataKey="interest" stackId="a" name="Interest" fill="hsl(var(--accent))" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
