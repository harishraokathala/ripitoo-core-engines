/**
 * Ripitoo Formula & Rules Engine
 * Version-aware statutory, taxation, CTC payroll decomposition, and GST calculation rules.
 */

export const formulaRulesEngine = {
  // ==========================================
  // 1. INDIAN INCOME TAX (FY 2026–27 / AY 2027–28)
  // ==========================================

  calculateIndiaIncomeTax({
    annualGrossIncome,
    regime = 'compare', // 'new', 'old', or 'compare'
    deduction80C = 0,
    deduction80D = 0,
    hraExemption = 0,
    homeLoanInterest = 0,
    otherDeductions = 0
  }) {
    const gross = Number(annualGrossIncome) || 0;

    // --- NEW REGIME (Section 115BAC - Default for FY 2026-27 / AY 2027-28) ---
    // Standard deduction ₹75,000
    const newStdDeduction = 75000;
    const newTaxableIncome = Math.max(0, gross - newStdDeduction);

    let newTaxBeforeCess = 0;
    const newSlabs = [
      { min: 0, max: 400000, rate: 0 },
      { min: 400000, max: 800000, rate: 0.05 },
      { min: 800000, max: 1200000, rate: 0.10 },
      { min: 1200000, max: 1600000, rate: 0.15 },
      { min: 1600000, max: 2000000, rate: 0.20 },
      { min: 2000000, max: 2400000, rate: 0.25 },
      { min: 2400000, max: Infinity, rate: 0.30 }
    ];

    const newSlabBreakdown = [];
    for (const slab of newSlabs) {
      if (newTaxableIncome > slab.min) {
        const taxableInSlab = Math.min(newTaxableIncome, slab.max) - slab.min;
        const taxInSlab = taxableInSlab * slab.rate;
        newTaxBeforeCess += taxInSlab;
        if (taxableInSlab > 0) {
          newSlabBreakdown.push({
            range: `${(slab.min / 100000).toFixed(1)}L - ${slab.max === Infinity ? 'Above' : (slab.max / 100000).toFixed(1) + 'L'}`,
            rate: `${(slab.rate * 100)}%`,
            taxableAmount: taxableInSlab,
            taxAmount: taxInSlab
          });
        }
      }
    }

    // Section 87A Rebate for New Regime (FY 2026-27): full rebate if taxable income <= 12,00,000 (tax up to ₹60,000 waived)
    let newRebate87A = 0;
    if (newTaxableIncome <= 1200000) {
      newRebate87A = Math.min(newTaxBeforeCess, 60000);
      newTaxBeforeCess = Math.max(0, newTaxBeforeCess - newRebate87A);
    }

    const newCess = newTaxBeforeCess * 0.04;
    const newTotalTax = Math.round(newTaxBeforeCess + newCess);

    // --- OLD REGIME ---
    // Standard deduction ₹50,000
    const oldStdDeduction = 50000;
    const capped80C = Math.min(150000, Number(deduction80C) || 0);
    const capped80D = Math.min(75000, Number(deduction80D) || 0);
    const cappedHomeLoan = Math.min(200000, Number(homeLoanInterest) || 0);
    const totalOldDeductions = oldStdDeduction + capped80C + capped80D + cappedHomeLoan +
      (Number(hraExemption) || 0) + (Number(otherDeductions) || 0);

    const oldTaxableIncome = Math.max(0, gross - totalOldDeductions);

    let oldTaxBeforeCess = 0;
    const oldSlabs = [
      { min: 0, max: 250000, rate: 0 },
      { min: 250000, max: 500000, rate: 0.05 },
      { min: 500000, max: 1000000, rate: 0.20 },
      { min: 1000000, max: Infinity, rate: 0.30 }
    ];

    const oldSlabBreakdown = [];
    for (const slab of oldSlabs) {
      if (oldTaxableIncome > slab.min) {
        const taxableInSlab = Math.min(oldTaxableIncome, slab.max) - slab.min;
        const taxInSlab = taxableInSlab * slab.rate;
        oldTaxBeforeCess += taxInSlab;
        if (taxableInSlab > 0) {
          oldSlabBreakdown.push({
            range: `${(slab.min / 100000).toFixed(1)}L - ${slab.max === Infinity ? 'Above' : (slab.max / 100000).toFixed(1) + 'L'}`,
            rate: `${(slab.rate * 100)}%`,
            taxableAmount: taxableInSlab,
            taxAmount: taxInSlab
          });
        }
      }
    }

    // Section 87A Rebate for Old Regime: full rebate if taxable income <= 5,00,000 (tax up to ₹12,500 waived)
    let oldRebate87A = 0;
    if (oldTaxableIncome <= 500000) {
      oldRebate87A = oldTaxBeforeCess;
      oldTaxBeforeCess = 0;
    }

    const oldCess = oldTaxBeforeCess * 0.04;
    const oldTotalTax = Math.round(oldTaxBeforeCess + oldCess);

    const recommendedRegime = newTotalTax <= oldTotalTax ? 'New Tax Regime' : 'Old Tax Regime';
    const taxSavings = Math.abs(oldTotalTax - newTotalTax);

    return {
      assessmentYear: '2027-28 (FY 2026-27)',
      grossIncome: gross,
      newRegime: {
        taxableIncome: newTaxableIncome,
        standardDeduction: newStdDeduction,
        taxBeforeCess: Math.round(newTaxBeforeCess),
        rebate87A: Math.round(newRebate87A),
        cess: Math.round(newCess),
        totalTaxPayable: newTotalTax,
        effectiveTaxRate: gross > 0 ? Number(((newTotalTax / gross) * 100).toFixed(2)) : 0,
        slabBreakdown: newSlabBreakdown
      },
      oldRegime: {
        taxableIncome: oldTaxableIncome,
        totalDeductions: totalOldDeductions,
        taxBeforeCess: Math.round(oldTaxBeforeCess),
        rebate87A: Math.round(oldRebate87A),
        cess: Math.round(oldCess),
        totalTaxPayable: oldTotalTax,
        effectiveTaxRate: gross > 0 ? Number(((oldTotalTax / gross) * 100).toFixed(2)) : 0,
        slabBreakdown: oldSlabBreakdown
      },
      recommendedRegime,
      taxSavings
    };
  },

  // ==========================================
  // 2. CTC TO IN-HAND / TAKE-HOME SALARY
  // ==========================================

  calculateCtcBreakdown({
    annualCtc,
    basicPercentage = 40,
    hraPercentage = 20,
    customMonthlyPt = 200,
    isMetroCity = true
  }) {
    const ctc = Number(annualCtc) || 0;
    const basicAnnual = ctc * ((Number(basicPercentage) || 40) / 100);
    const hraAnnual = ctc * ((Number(hraPercentage) || 20) / 100);

    // Employee EPF: 12% of basic salary
    const epfEmployeeAnnual = basicAnnual * 0.12;
    // Employer EPF: 12% of basic
    const epfEmployerAnnual = basicAnnual * 0.12;

    // Gratuity: 4.81% of basic (statutory 15/26 days per year)
    const gratuityAnnual = (basicAnnual * 15) / 26;

    // Special allowance is balancing figure
    const specialAllowanceAnnual = Math.max(0, ctc - (basicAnnual + hraAnnual + epfEmployerAnnual + gratuityAnnual));

    // Professional Tax: default ₹2,400/yr (₹200/mo)
    const professionalTaxAnnual = (Number(customMonthlyPt) || 200) * 12;

    // Gross salary before employee deductions
    const grossSalaryAnnual = basicAnnual + hraAnnual + specialAllowanceAnnual;

    // Total employee deductions
    const employeeDeductionsAnnual = epfEmployeeAnnual + professionalTaxAnnual;

    // Net take-home before income tax
    const netTakeHomeAnnual = Math.max(0, grossSalaryAnnual - employeeDeductionsAnnual);
    const netMonthlyTakeHome = netTakeHomeAnnual / 12;

    return {
      annualCtc: ctc,
      monthlyCtc: Number((ctc / 12).toFixed(2)),
      grossSalaryAnnual: Number(grossSalaryAnnual.toFixed(2)),
      grossMonthly: Number((grossSalaryAnnual / 12).toFixed(2)),
      netTakeHomeAnnual: Number(netTakeHomeAnnual.toFixed(2)),
      netMonthlyTakeHome: Number(netMonthlyTakeHome.toFixed(2)),
      breakdown: {
        basicSalary: { annual: Number(basicAnnual.toFixed(2)), monthly: Number((basicAnnual / 12).toFixed(2)) },
        hra: { annual: Number(hraAnnual.toFixed(2)), monthly: Number((hraAnnual / 12).toFixed(2)) },
        specialAllowance: { annual: Number(specialAllowanceAnnual.toFixed(2)), monthly: Number((specialAllowanceAnnual / 12).toFixed(2)) },
        employeeEpf: { annual: Number(epfEmployeeAnnual.toFixed(2)), monthly: Number((epfEmployeeAnnual / 12).toFixed(2)) },
        employerEpf: { annual: Number(epfEmployerAnnual.toFixed(2)), monthly: Number((epfEmployerAnnual / 12).toFixed(2)) },
        gratuity: { annual: Number(gratuityAnnual.toFixed(2)), monthly: Number((gratuityAnnual / 12).toFixed(2)) },
        professionalTax: { annual: professionalTaxAnnual, monthly: Number(customMonthlyPt) || 200 }
      }
    };
  },

  // ==========================================
  // 3. GST ENGINE (Inclusive, Exclusive & Reverse)
  // ==========================================

  calculateGst({ amount, rate, ratePercent = 18, mode = 'exclusive', isInterState = false }) {
    const val = Number(amount) || 0;
    const effectiveRatePercent = rate !== undefined ? Number(rate) : Number(ratePercent);
    const rateVal = (effectiveRatePercent || 18) / 100;

    let netAmount = 0;
    let gstAmount = 0;
    let grossAmount = 0;

    if (mode === 'inclusive') {
      grossAmount = val;
      netAmount = val / (1 + rateVal);
      gstAmount = grossAmount - netAmount;
    } else { // exclusive
      netAmount = val;
      gstAmount = val * rateVal;
      grossAmount = netAmount + gstAmount;
    }

    // Split
    let cgst = 0, sgst = 0, igst = 0;
    if (isInterState) {
      igst = gstAmount;
    } else {
      cgst = gstAmount / 2;
      sgst = gstAmount / 2;
    }

    const breakdown = {
      cgst: Number(cgst.toFixed(2)),
      sgst: Number(sgst.toFixed(2)),
      igst: Number(igst.toFixed(2))
    };

    return {
      netAmount: Number(netAmount.toFixed(2)),
      baseAmount: Number(netAmount.toFixed(2)),
      gstAmount: Number(gstAmount.toFixed(2)),
      grossAmount: Number(grossAmount.toFixed(2)),
      totalAmount: Number(grossAmount.toFixed(2)),
      ratePercentage: Number((rateVal * 100).toFixed(1)),
      isInterState,
      split: breakdown,
      breakdown
    };
  },

  // ==========================================
  // 4. SECTION 80C DEDUCTION ENGINE (FY 2026-27 / AY 2027-28)
  // ==========================================
  calculateSection80C({
    epf = 0,
    ppf = 0,
    elss = 0,
    lifeInsurance = 0,
    homeLoanPrincipal = 0,
    tuitionFees = 0,
    nsc = 0,
    ssy = 0,
    taxSaverFd = 0
  }) {
    const items = {
      epf: Math.max(0, Number(epf) || 0),
      ppf: Math.max(0, Number(ppf) || 0),
      elss: Math.max(0, Number(elss) || 0),
      lifeInsurance: Math.max(0, Number(lifeInsurance) || 0),
      homeLoanPrincipal: Math.max(0, Number(homeLoanPrincipal) || 0),
      tuitionFees: Math.max(0, Number(tuitionFees) || 0),
      nsc: Math.max(0, Number(nsc) || 0),
      ssy: Math.max(0, Number(ssy) || 0),
      taxSaverFd: Math.max(0, Number(taxSaverFd) || 0)
    };

    const totalClaimed = Object.values(items).reduce((acc, v) => acc + v, 0);
    const statutoryCap = 150000;
    const eligibleDeduction = Math.min(statutoryCap, totalClaimed);
    const unutilizedCap = Math.max(0, statutoryCap - eligibleDeduction);
    const excessOverCap = Math.max(0, totalClaimed - statutoryCap);

    return {
      financialYear: 'FY 2026–27 (AY 2027–28)',
      ruleSection: 'Section 80C, 80CCC, 80CCD(1) subject to overall Section 80CCE limit',
      statutoryCap,
      totalClaimed,
      eligibleDeduction,
      unutilizedCap,
      excessOverCap,
      taxSavingsAt20Percent: Math.round(eligibleDeduction * 0.208), // including 4% cess
      taxSavingsAt30Percent: Math.round(eligibleDeduction * 0.312),
      items
    };
  },

  // ==========================================
  // 5. SECTION 80D HEALTH INSURANCE ENGINE
  // ==========================================
  calculateSection80D({
    selfFamilyPremium = 0,
    isSelfSenior = false,
    parentsPremium = 0,
    isParentsSenior = false,
    preventiveCheckup = 0
  }) {
    const selfPrem = Math.max(0, Number(selfFamilyPremium) || 0);
    const parentsPrem = Math.max(0, Number(parentsPremium) || 0);
    const prevCheck = Math.max(0, Number(preventiveCheckup) || 0);

    const selfMaxCap = isSelfSenior ? 50000 : 25000;
    const parentsMaxCap = isParentsSenior ? 50000 : 25000;
    const prevCheckupCap = 5000;

    // Preventive checkup is allowed up to ₹5,000 sublimit across self or parents
    const allowedCheckup = Math.min(prevCheckupCap, prevCheck);

    // Apply checkup to self first
    const selfTotalBeforeCap = selfPrem + allowedCheckup;
    const selfEligible = Math.min(selfMaxCap, selfTotalBeforeCap);

    // If checkup wasn't fully utilized under self cap, parents can absorb residual checkup if needed
    const parentsEligible = Math.min(parentsMaxCap, parentsPrem);

    const totalDeduction = selfEligible + parentsEligible;
    const maxPossibleDeduction = selfMaxCap + parentsMaxCap;

    return {
      financialYear: 'FY 2026–27 (AY 2027–28)',
      ruleSection: 'Section 80D – Health Insurance & Preventive Health Check-Up',
      selfEligible,
      selfMaxCap,
      parentsEligible,
      parentsMaxCap,
      preventiveCheckupAllowed: allowedCheckup,
      totalDeduction,
      maxPossibleDeduction,
      taxSavingsAt30Percent: Math.round(totalDeduction * 0.312)
    };
  },

  // ==========================================
  // 6. GRATUITY ENGINE (Payment of Gratuity Act 1972)
  // ==========================================
  calculateGratuity({
    monthlyBasicSalary,
    monthlyDa = 0,
    yearsOfService
  }) {
    const basic = Math.max(0, Number(monthlyBasicSalary) || 0);
    const da = Math.max(0, Number(monthlyDa) || 0);
    const lastDrawnSalary = basic + da;
    const tenure = Math.max(0, Number(yearsOfService) || 0);

    const isEligible = tenure >= 5;
    // Formula: (15 * Last Drawn Salary * Tenure) / 26
    const statutoryAmount = isEligible ? (15 * lastDrawnSalary * tenure) / 26 : 0;
    const roundedGratuity = Math.round(statutoryAmount);
    const exemptionLimit = 2000000; // ₹20 Lakh statutory exemption cap under Section 10(10)
    const taxExemptAmount = Math.min(exemptionLimit, roundedGratuity);
    const taxableGratuity = Math.max(0, roundedGratuity - taxExemptAmount);

    return {
      ruleVersion: 'Payment of Gratuity Act, 1972 (Amended ₹20 Lakh exemption cap)',
      lastDrawnSalary,
      tenureYears: tenure,
      isEligible,
      gratuityAmount: roundedGratuity,
      taxExemptAmount,
      taxableGratuity,
      note: isEligible
        ? 'Gratuity is exempt from tax up to ₹20,00,000 under Section 10(10).'
        : 'Minimum 5 continuous years of service is required to qualify for gratuity payout.'
    };
  },

  // ==========================================
  // 7. EPF CONTRIBUTION & CORPUS ENGINE
  // ==========================================
  calculateEpfCorpus({
    monthlyBasicSalary,
    currentAge = 25,
    retirementAge = 58,
    annualSalaryIncrementPercent = 5,
    currentEpfBalance = 0,
    interestRate = 8.25
  }) {
    let basic = Math.max(0, Number(monthlyBasicSalary) || 0);
    const age = Math.max(18, Math.min(65, Number(currentAge) || 25));
    const retAge = Math.max(age + 1, Math.min(70, Number(retirementAge) || 58));
    const hike = (Number(annualSalaryIncrementPercent) || 0) / 100;
    const r = (Number(interestRate) || 8.25) / 100;
    let balance = Math.max(0, Number(currentEpfBalance) || 0);

    let totalEmployeeContr = 0;
    let totalEmployerContr = 0;
    const years = retAge - age;

    for (let y = 0; y < years; y++) {
      // Annual employee EPF = 12% of basic * 12
      const empContrYear = basic * 0.12 * 12;
      // Employer EPF = 3.67% of basic * 12 (8.33% goes to EPS capped at ₹15,000 wage ceiling)
      const epsCap = Math.min(basic, 15000);
      const epsYear = epsCap * 0.0833 * 12;
      const totalEmployer12 = basic * 0.12 * 12;
      const empyrEpfYear = Math.max(0, totalEmployer12 - epsYear);

      totalEmployeeContr += empContrYear;
      totalEmployerContr += empyrEpfYear;

      const yearDeposit = empContrYear + empyrEpfYear;
      // Compounding balance: add deposit and compute annual interest
      const interestEarned = (balance + (yearDeposit / 2)) * r;
      balance = balance + yearDeposit + interestEarned;

      // Salary hike for next year
      basic = basic * (1 + hike);
    }

    const totalDeposited = totalEmployeeContr + totalEmployerContr;
    const totalInterest = Math.max(0, balance - totalDeposited - (Number(currentEpfBalance) || 0));

    return {
      tenureYears: years,
      totalEmployeeContribution: Math.round(totalEmployeeContr),
      totalEmployerContribution: Math.round(totalEmployerContr),
      totalDeposited: Math.round(totalDeposited),
      totalInterestEarned: Math.round(totalInterest),
      finalMaturityCorpus: Math.round(balance),
      annualInterestRate: interestRate
    };
  },

  // ==========================================
  // 8. NPS (NATIONAL PENSION SYSTEM) ENGINE
  // ==========================================
  calculateNps({
    monthlyContribution,
    currentAge = 25,
    retirementAge = 60,
    expectedReturn = 10,
    annuityPercent = 40,
    annuityRate = 6
  }) {
    const monthly = Math.max(500, Number(monthlyContribution) || 5000);
    const age = Math.max(18, Math.min(65, Number(currentAge) || 25));
    const retAge = Math.max(age + 1, Math.min(75, Number(retirementAge) || 60));
    const years = retAge - age;
    const months = years * 12;
    const monthlyRate = ((Number(expectedReturn) || 10) / 100) / 12;

    // Future value of SIP annuity: P * ((1 + r)^n - 1) / r * (1 + r)
    const corpus = monthly * ((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate) * (1 + monthlyRate);
    const totalInvestment = monthly * months;
    const totalGain = Math.max(0, corpus - totalInvestment);

    const annuityRatio = Math.max(40, Math.min(100, Number(annuityPercent) || 40)) / 100;
    const annuityCorpus = corpus * annuityRatio;
    const lumpSumPayout = corpus * (1 - annuityRatio);

    const annualAnnuityReturn = annuityCorpus * ((Number(annuityRate) || 6) / 100);
    const monthlyPension = annualAnnuityReturn / 12;

    return {
      tenureYears: years,
      totalInvestment: Math.round(totalInvestment),
      totalGain: Math.round(totalGain),
      totalCorpus: Math.round(corpus),
      lumpSumPayout: Math.round(lumpSumPayout),
      lumpSumPercentage: Math.round((1 - annuityRatio) * 100),
      annuityCorpus: Math.round(annuityCorpus),
      annuityPercentage: Math.round(annuityRatio * 100),
      estimatedMonthlyPension: Math.round(monthlyPension)
    };
  },

  // ==========================================
  // 9. SOVEREIGN GOLD BOND (SGB) RETURNS ENGINE
  // ==========================================
  calculateSgb({
    goldGrams,
    issuePricePerGram = 6500,
    expectedAnnualGoldAppreciation = 8,
    holdingYears = 8
  }) {
    const grams = Math.max(1, Number(goldGrams) || 10);
    const issuePrice = Math.max(100, Number(issuePricePerGram) || 6500);
    const appreciationRate = (Number(expectedAnnualGoldAppreciation) || 8) / 100;
    const years = Math.max(1, Math.min(8, Number(holdingYears) || 8));

    const principalInvestment = grams * issuePrice;
    // SGB pays 2.50% p.a. fixed interest on issue price semi-annually
    const annualInterestPayout = principalInvestment * 0.025;
    const semiAnnualPayout = annualInterestPayout / 2;
    const totalInterestReceived = annualInterestPayout * years;

    // Projected gold price upon maturity: issuePrice * (1 + appreciationRate)^years
    const projectedGoldPrice = issuePrice * Math.pow(1 + appreciationRate, years);
    const projectedMaturityValue = grams * projectedGoldPrice;
    const capitalGains = projectedMaturityValue - principalInvestment;
    const totalReturn = projectedMaturityValue + totalInterestReceived;
    const netProfit = totalReturn - principalInvestment;

    return {
      grams,
      principalInvestment: Math.round(principalInvestment),
      semiAnnualInterest: Math.round(semiAnnualPayout),
      annualInterestPayout: Math.round(annualInterestPayout),
      totalInterestReceived: Math.round(totalInterestReceived),
      projectedGoldPricePerGram: Math.round(projectedGoldPrice),
      projectedMaturityGoldValue: Math.round(projectedMaturityValue),
      capitalGains: Math.round(capitalGains),
      totalReturn: Math.round(totalReturn),
      netProfit: Math.round(netProfit),
      isTaxExemptOnMaturity: true,
      taxNote: 'Capital gains on SGB redemption by an individual on maturity (8 years) are 100% tax-exempt under Section 47(viic).'
    };
  },

  // ==========================================
  // 10. CAPITAL GAINS TAX ENGINE (Union Budget 2024 Revised)
  // ==========================================
  calculateCapitalGains({
    assetCategory = 'equity_listed', // 'equity_listed', 'real_estate', 'debt_mutual_fund'
    buyPrice,
    sellPrice,
    quantity = 1,
    holdingPeriodMonths = 12
  }) {
    const buy = Math.max(0, Number(buyPrice) || 0);
    const sell = Math.max(0, Number(sellPrice) || 0);
    const qty = Math.max(1, Number(quantity) || 1);
    const months = Math.max(1, Number(holdingPeriodMonths) || 12);

    const totalCost = buy * qty;
    const totalProceeds = sell * qty;
    const gain = totalProceeds - totalCost;

    let isLtcg = false;
    let taxRate = 0;
    let exemptLimit = 0;
    let calculationType = '';

    if (assetCategory === 'equity_listed') {
      isLtcg = months >= 12;
      if (isLtcg) {
        calculationType = 'LTCG (Listed Equity / Equity MF)';
        taxRate = 0.125; // 12.5% post Budget 2024
        exemptLimit = 125000; // Increased exemption limit from 1 Lakh to 1.25 Lakh
      } else {
        calculationType = 'STCG (Listed Equity / Equity MF)';
        taxRate = 0.20; // 20% post Budget 2024
        exemptLimit = 0;
      }
    } else if (assetCategory === 'real_estate') {
      isLtcg = months >= 24;
      if (isLtcg) {
        calculationType = 'LTCG (Real Estate / Immovable Property)';
        taxRate = 0.125; // 12.5% without indexation post Budget 2024
        exemptLimit = 0;
      } else {
        calculationType = 'STCG (Real Estate / Short-Term)';
        taxRate = 0.30; // Taxed at income slab rate (estimated at 30%)
        exemptLimit = 0;
      }
    } else { // debt_mutual_fund
      calculationType = 'Debt Fund / Specified MF (Taxed at Slab)';
      isLtcg = false;
      taxRate = 0.30;
      exemptLimit = 0;
    }

    const taxableGain = gain > 0 ? Math.max(0, gain - exemptLimit) : 0;
    const baseTax = taxableGain * taxRate;
    const cess = baseTax * 0.04;
    const totalTaxPayable = Math.round(baseTax + cess);

    return {
      ruleVersion: 'Union Budget 2024 Revised Capital Gains Tax Framework',
      calculationType,
      isLtcg,
      totalCost: Math.round(totalCost),
      totalProceeds: Math.round(totalProceeds),
      totalGain: Math.round(gain),
      exemptLimit,
      taxableGain: Math.round(taxableGain),
      applicableTaxRate: `${(taxRate * 100).toFixed(1)}%`,
      cessAmount: Math.round(cess),
      totalTaxPayable: gain > 0 ? totalTaxPayable : 0,
      postTaxReturn: Math.round(totalProceeds - (gain > 0 ? totalTaxPayable : 0))
    };
  }
};

export default formulaRulesEngine;
