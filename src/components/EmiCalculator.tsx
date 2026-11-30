"use client";

import React, { useMemo, useState } from "react";
import { Calculator, Info } from "lucide-react";

function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function EmiCalculator() {
  const [principalLakhs, setPrincipalLakhs] = useState(120); // ₹1.2 Cr default
  const [annualRate, setAnnualRate] = useState(8.65);
  const [tenureYears, setTenureYears] = useState(20);

  const calc = useMemo(() => {
    const P = principalLakhs * 100000;
    const r = annualRate / 12 / 100;
    const n = tenureYears * 12;
    if (r === 0) {
      const emi = P / n;
      return { emi, totalRepayment: P, totalInterest: 0, principalPct: 100 };
    }
    const factor = Math.pow(1 + r, n);
    const emi = (P * r * factor) / (factor - 1);
    const totalRepayment = emi * n;
    const totalInterest = totalRepayment - P;
    const principalPct = Math.round((P / totalRepayment) * 100);
    return { emi, totalRepayment, totalInterest, principalPct };
  }, [principalLakhs, annualRate, tenureYears]);

  return (
    <div className="bg-white border border-[#E6DFD3] rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#121216] text-[#C8A46B] flex items-center justify-center">
          <Calculator className="w-5 h-5" />
        </div>
        <div>
          <h3 className="font-display text-2xl font-semibold text-[#141418]">
            Home Loan EMI Planner
          </h3>
          <p className="text-xs text-[#6E685F]">
            Estimate monthly instalments before scheduling your project booking.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
        {/* Controls */}
        <div className="space-y-5">
          <div>
            <div className="flex justify-between text-sm font-medium mb-1.5">
              <span>Loan Amount</span>
              <span className="font-semibold text-[#121216]">
                {principalLakhs >= 100
                  ? `₹${(principalLakhs / 100).toFixed(2)} Cr`
                  : `₹${principalLakhs} Lakhs`}
              </span>
            </div>
            <input
              type="range"
              min={15}
              max={1000}
              step={5}
              value={principalLakhs}
              onChange={(e) => setPrincipalLakhs(Number(e.target.value))}
              className="w-full accent-[#C8A46B]"
            />
            <div className="flex justify-between text-[11px] text-[#8A8377] mt-1">
              <span>₹15 Lakhs</span>
              <span>₹10 Cr</span>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-sm font-medium mb-1.5">
              <span>Indicative Interest Rate (% p.a.)</span>
              <span className="font-semibold text-[#121216]">{annualRate.toFixed(2)}%</span>
            </div>
            <input
              type="range"
              min={6.5}
              max={12.5}
              step={0.05}
              value={annualRate}
              onChange={(e) => setAnnualRate(Number(e.target.value))}
              className="w-full accent-[#C8A46B]"
            />
            <div className="flex justify-between text-[11px] text-[#8A8377] mt-1">
              <span>6.5%</span>
              <span>12.5%</span>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-sm font-medium mb-1.5">
              <span>Loan Tenure</span>
              <span className="font-semibold text-[#121216]">{tenureYears} Years</span>
            </div>
            <input
              type="range"
              min={5}
              max={30}
              step={1}
              value={tenureYears}
              onChange={(e) => setTenureYears(Number(e.target.value))}
              className="w-full accent-[#C8A46B]"
            />
            <div className="flex justify-between text-[11px] text-[#8A8377] mt-1">
              <span>5 Yrs</span>
              <span>30 Yrs</span>
            </div>
          </div>
        </div>

        {/* Summary Output */}
        <div className="bg-[#121216] text-[#FAF8F5] rounded-2xl p-6 space-y-5">
          <div>
            <p className="text-xs uppercase tracking-widest text-[#C8A46B] font-semibold">
              Estimated Monthly EMI
            </p>
            <p className="font-display text-4xl font-semibold mt-1 text-white">
              {formatINR(calc.emi)}
              <span className="text-sm font-sans font-normal text-[#B7B0A4]"> / month</span>
            </p>
          </div>

          {/* Visual Ratio Bar */}
          <div>
            <div className="h-2.5 rounded-full bg-[#2C2C35] overflow-hidden flex">
              <div
                className="bg-[#C8A46B] h-full"
                style={{ width: `${calc.principalPct}%` }}
              />
              <div
                className="bg-[#B78478] h-full"
                style={{ width: `${100 - calc.principalPct}%` }}
              />
            </div>
            <div className="flex justify-between text-[11px] text-[#CFC9BE] mt-2">
              <span>Principal ({calc.principalPct}%)</span>
              <span>Interest ({100 - calc.principalPct}%)</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-3 border-t border-[#2A2A32] text-sm">
            <div>
              <span className="text-xs text-[#9E978B] block">Total Interest</span>
              <span className="font-semibold text-[#E7CFA4]">
                {formatINR(calc.totalInterest)}
              </span>
            </div>
            <div>
              <span className="text-xs text-[#9E978B] block">Total Repayment</span>
              <span className="font-semibold text-white">
                {formatINR(calc.totalRepayment)}
              </span>
            </div>
          </div>
        </div>
      </div>

      <p className="flex items-start gap-2 text-[11px] text-[#6E685F] bg-[#FAF8F5] border border-[#E6DFD3] rounded-xl p-3">
        <Info className="w-4 h-4 text-[#C8A46B] shrink-0 mt-0.5" />
        <span>
          Disclaimer: EMI figures above are indicative estimates for planning only. Final interest rates, processing fees, eligibility, and sanction terms depend solely on the lending bank or housing finance company.
        </span>
      </p>
    </div>
  );
}
