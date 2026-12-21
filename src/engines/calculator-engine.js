/**
 * Ripitoo Calculator Engine
 * Core computational pipeline for financial, statistical, health, engineering, and construction math.
 */

export const calculatorEngine = {
  // ==========================================
  // 1. FINANCIAL & INVESTMENT MATHEMATICS
  // ==========================================

  compoundInterest({ principal, rate, timesPerYear = 12, years, monthlyContribution = 0 }) {
    const P = Number(principal) || 0;
    const r = (Number(rate) || 0) / 100;
    const n = Number(timesPerYear) || 12;
    const t = Number(years) || 1;
    const PMT = Number(monthlyContribution) || 0;

    // Principal future value
    const principalFV = P * Math.pow(1 + r / n, n * t);

    // Future value of a series of monthly deposits (compounded n times/yr)
    let contributionFV = 0;
    const totalMonths = Math.round(t * 12);
    const monthlyRate = r / 12;

    if (PMT > 0 && monthlyRate > 0) {
      contributionFV = PMT * ((Math.pow(1 + monthlyRate, totalMonths) - 1) / monthlyRate);
    } else if (PMT > 0) {
      contributionFV = PMT * totalMonths;
    }

    const futureValue = principalFV + contributionFV;
    const totalPrincipalDeposited = P + (PMT * totalMonths);
    const totalInterestEarned = Math.max(0, futureValue - totalPrincipalDeposited);

    return {
      futureValue: Number(futureValue.toFixed(2)),
      totalInvested: Number(totalPrincipalDeposited.toFixed(2)),
      totalInterest: Number(totalInterestEarned.toFixed(2)),
      interestRatio: totalPrincipalDeposited > 0 ? Number(((totalInterestEarned / totalPrincipalDeposited) * 100).toFixed(2)) : 0
    };
  },

  sip({ monthlyInvestment, annualReturnRate, years, stepUpPercent = 0 }) {
    const basePmt = Number(monthlyInvestment) || 0;
    const r = (Number(annualReturnRate) || 0) / 100;
    const i = r / 12;
    const totalYears = Number(years) || 1;
    const stepUp = (Number(stepUpPercent) || 0) / 100;

    let currentMonthlyPmt = basePmt;
    let totalInvested = 0;
    let totalWealth = 0;
    const yearlyBreakdown = [];

    for (let yr = 1; yr <= totalYears; yr++) {
      let yearlyInvested = 0;
      for (let m = 1; m <= 12; m++) {
        totalWealth = (totalWealth + currentMonthlyPmt) * (1 + i);
        totalInvested += currentMonthlyPmt;
        yearlyInvested += currentMonthlyPmt;
      }

      yearlyBreakdown.push({
        year: yr,
        monthlyPmt: Number(currentMonthlyPmt.toFixed(2)),
        yearlyInvested: Number(yearlyInvested.toFixed(2)),
        totalInvested: Number(totalInvested.toFixed(2)),
        corpusValue: Number(totalWealth.toFixed(2)),
        wealthGain: Number((totalWealth - totalInvested).toFixed(2))
      });

      if (stepUp > 0) {
        currentMonthlyPmt *= (1 + stepUp);
      }
    }

    const totalGain = Math.max(0, totalWealth - totalInvested);

    return {
      futureValue: Number(totalWealth.toFixed(2)),
      totalInvested: Number(totalInvested.toFixed(2)),
      totalGain: Number(totalGain.toFixed(2)),
      returnRatio: totalInvested > 0 ? Number(((totalGain / totalInvested) * 100).toFixed(2)) : 0,
      yearlyBreakdown
    };
  },

  loanAmortization({ principal, annualRate, tenureMonths, extraMonthlyPayment = 0 }) {
    const P = Number(principal) || 0;
    const r = (Number(annualRate) || 0) / 100 / 12;
    const n = Number(tenureMonths) || 12;
    const extra = Number(extraMonthlyPayment) || 0;

    let baseEmi = 0;
    if (r > 0) {
      baseEmi = (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
    } else {
      baseEmi = P / n;
    }

    let balance = P;
    let totalInterest = 0;
    let totalPrincipal = 0;
    let actualMonths = 0;
    const schedule = [];

    while (balance > 0.01 && actualMonths < 600) {
      actualMonths++;
      const interestPayment = r > 0 ? balance * r : 0;
      let principalPayment = (baseEmi - interestPayment) + extra;

      if (principalPayment >= balance) {
        principalPayment = balance;
        balance = 0;
      } else {
        balance -= principalPayment;
      }

      totalInterest += interestPayment;
      totalPrincipal += principalPayment;

      if (actualMonths % 12 === 0 || balance === 0) {
        schedule.push({
          month: actualMonths,
          year: Math.ceil(actualMonths / 12),
          payment: Number((principalPayment + interestPayment).toFixed(2)),
          principalPaid: Number(principalPayment.toFixed(2)),
          interestPaid: Number(interestPayment.toFixed(2)),
          remainingBalance: Number(Math.max(0, balance).toFixed(2))
        });
      }
    }

    const baselineTotalInterest = (baseEmi * n) - P;
    const interestSaved = Math.max(0, baselineTotalInterest - totalInterest);
    const monthsSaved = Math.max(0, n - actualMonths);

    return {
      monthlyEmi: Number(baseEmi.toFixed(2)),
      totalPayment: Number((totalPrincipal + totalInterest).toFixed(2)),
      totalInterest: Number(totalInterest.toFixed(2)),
      actualTenureMonths: actualMonths,
      interestSaved: Number(interestSaved.toFixed(2)),
      monthsSaved,
      schedule
    };
  },

  loanEligibility({ monthlyIncome, existingEmis = 0, maxFoirPercent = 50, interestRate = 8.5, tenureYears = 20 }) {
    const income = Number(monthlyIncome) || 0;
    const emiPaid = Number(existingEmis) || 0;
    const foir = (Number(maxFoirPercent) || 50) / 100;
    const r = (Number(interestRate) || 8.5) / 100 / 12;
    const n = (Number(tenureYears) || 20) * 12;

    const maxAllowableEmi = Math.max(0, (income * foir) - emiPaid);

    let maxLoanAmount = 0;
    if (r > 0 && maxAllowableEmi > 0) {
      maxLoanAmount = maxAllowableEmi * ((Math.pow(1 + r, n) - 1) / (r * Math.pow(1 + r, n)));
    } else if (maxAllowableEmi > 0) {
      maxLoanAmount = maxAllowableEmi * n;
    }

    const totalPayable = maxAllowableEmi * n;
    const totalInterest = Math.max(0, totalPayable - maxLoanAmount);

    return {
      maxEligibleLoan: Number(maxLoanAmount.toFixed(0)),
      maxMonthlyEmi: Number(maxAllowableEmi.toFixed(2)),
      availableDisposableIncome: Number(Math.max(0, income - emiPaid).toFixed(2)),
      totalInterestPayable: Number(totalInterest.toFixed(2)),
      foirPercentage: Number((foir * 100).toFixed(1))
    };
  },

  loanComparison(loanA, loanB, loanC = null) {
    const evaluate = (loan) => {
      const p = Number(loan.principal) || 0;
      const r = (Number(loan.annualRate) || 0) / 100 / 12;
      const n = (Number(loan.tenureYears) || 1) * 12;
      const fee = Number(loan.processingFee) || 0;

      let emi = 0;
      if (r > 0) {
        emi = (p * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
      } else {
        emi = p / n;
      }

      const totalRepayment = (emi * n) + fee;
      const totalInterest = Math.max(0, (emi * n) - p);

      return {
        name: loan.name || 'Loan',
        emi: Number(emi.toFixed(2)),
        totalInterest: Number(totalInterest.toFixed(2)),
        processingFee: Number(fee.toFixed(2)),
        totalCost: Number(totalRepayment.toFixed(2))
      };
    };

    const resA = evaluate(loanA);
    const resB = evaluate(loanB);
    const results = [resA, resB];

    if (loanC) {
      results.push(evaluate(loanC));
    }

    results.sort((a, b) => a.totalCost - b.totalCost);

    return {
      loans: results,
      bestDeal: results[0].name,
      savingsVsWorst: Number((results[results.length - 1].totalCost - results[0].totalCost).toFixed(2))
    };
  },

  cagr(beginningValue, endingValue, years) {
    const bv = Number(beginningValue);
    const ev = Number(endingValue);
    const t = Number(years);

    if (bv <= 0 || ev <= 0 || t <= 0) return 0;
    const rate = (Math.pow(ev / bv, 1 / t) - 1) * 100;
    return Number(rate.toFixed(2));
  },

  ruleOf72(annualRate) {
    const r = Number(annualRate);
    if (r <= 0) return 0;
    return Number((72 / r).toFixed(1));
  },

  // ==========================================
  // 2. STATISTICS & PROBABILITY
  // ==========================================

  statistics(data) {
    const emptyStats = {
      count: 0,
      sum: 0,
      mean: 0,
      median: 0,
      mode: [],
      variance: 0,
      stdev: 0,
      sampleVariance: 0,
      sampleStdev: 0,
      populationVariance: 0,
      populationStdev: 0,
      min: 0,
      max: 0,
      range: 0,
      q1: 0,
      q3: 0,
      iqr: 0
    };

    if (!Array.isArray(data) || data.length === 0) {
      return emptyStats;
    }

    const numbers = data.map(Number).filter(n => !isNaN(n)).sort((a, b) => a - b);
    const n = numbers.length;
    if (n === 0) return emptyStats;

    // Mean
    const sum = numbers.reduce((acc, v) => acc + v, 0);
    const mean = sum / n;

    // Median
    let median = 0;
    const mid = Math.floor(n / 2);
    if (n % 2 !== 0) {
      median = numbers[mid];
    } else {
      median = (numbers[mid - 1] + numbers[mid]) / 2;
    }

    // Mode
    const freq = {};
    let maxFreq = 0;
    numbers.forEach(num => {
      freq[num] = (freq[num] || 0) + 1;
      if (freq[num] > maxFreq) maxFreq = freq[num];
    });
    const modes = Object.keys(freq).filter(k => freq[k] === maxFreq && maxFreq > 1).map(Number);

    // Variance & StDev (sample)
    const sqDiffs = numbers.map(x => Math.pow(x - mean, 2));
    const sampleVariance = n > 1 ? sqDiffs.reduce((a, b) => a + b, 0) / (n - 1) : 0;
    const populationVariance = sqDiffs.reduce((a, b) => a + b, 0) / n;
    const sampleStdev = Math.sqrt(sampleVariance);

    // Quartiles
    const lowerHalf = numbers.slice(0, mid);
    const upperHalf = n % 2 !== 0 ? numbers.slice(mid + 1) : numbers.slice(mid);
    const getMedian = (arr) => {
      const m = Math.floor(arr.length / 2);
      return arr.length % 2 !== 0 ? arr[m] : (arr[m - 1] + arr[m]) / 2;
    };
    const q1 = lowerHalf.length > 0 ? getMedian(lowerHalf) : numbers[0];
    const q3 = upperHalf.length > 0 ? getMedian(upperHalf) : numbers[n - 1];
    const iqr = q3 - q1;

    return {
      count: n,
      sum: Number(sum.toFixed(4)),
      mean: Number(mean.toFixed(4)),
      median: Number(median.toFixed(4)),
      mode: modes,
      min: numbers[0],
      max: numbers[n - 1],
      range: numbers[n - 1] - numbers[0],
      q1: Number(q1.toFixed(4)),
      q3: Number(q3.toFixed(4)),
      iqr: Number(iqr.toFixed(4)),
      sampleVariance: Number(sampleVariance.toFixed(4)),
      sampleStdev: Number(sampleStdev.toFixed(4)),
      populationVariance: Number(populationVariance.toFixed(4)),
      populationStdev: Number(Math.sqrt(populationVariance).toFixed(4))
    };
  },

  linearRegression(pairs) {
    if (!Array.isArray(pairs) || pairs.length < 2) {
      return { slope: 0, intercept: 0, r2: 0 };
    }

    const n = pairs.length;
    let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0, sumYY = 0;

    pairs.forEach(([x, y]) => {
      sumX += x;
      sumY += y;
      sumXY += x * y;
      sumXX += x * x;
      sumYY += y * y;
    });

    const denom = (n * sumXX) - (sumX * sumX);
    if (denom === 0) return { slope: 0, intercept: 0, r2: 0 };

    const slope = ((n * sumXY) - (sumX * sumY)) / denom;
    const intercept = (sumY - (slope * sumX)) / n;

    const rDenom = Math.sqrt(((n * sumXX) - (sumX * sumX)) * ((n * sumYY) - (sumY * sumY)));
    const r = rDenom !== 0 ? ((n * sumXY) - (sumX * sumY)) / rDenom : 0;

    return {
      slope: Number(slope.toFixed(4)),
      intercept: Number(intercept.toFixed(4)),
      r2: Number((r * r).toFixed(4)),
      equation: `y = ${slope.toFixed(2)}x + ${intercept.toFixed(2)}`
    };
  },

  // ==========================================
  // 3. COMBINATORICS (BigInt Exact Precision)
  // ==========================================

  factorial(n) {
    let num = BigInt(n);
    if (num < 0n) return 0n;
    if (num === 0n || num === 1n) return 1n;
    let res = 1n;
    for (let i = 2n; i <= num; i++) {
      res *= i;
    }
    return res;
  },

  permutation(n, r) {
    const bigN = BigInt(n);
    const bigR = BigInt(r);
    if (bigR < 0n || bigR > bigN) return 0n;
    let res = 1n;
    for (let i = 0n; i < bigR; i++) {
      res *= (bigN - i);
    }
    return res;
  },

  combination(n, r) {
    const bigN = BigInt(n);
    let bigR = BigInt(r);
    if (bigR < 0n || bigR > bigN) return 0n;
    if (bigR > bigN - bigR) bigR = bigN - bigR;
    let num = 1n;
    let den = 1n;
    for (let i = 1n; i <= bigR; i++) {
      num *= (bigN - (i - 1n));
      den *= i;
    }
    return num / den;
  },

  // ==========================================
  // 4. HEALTH, FITNESS & METABOLISM
  // ==========================================

  bmi(weightKg, heightCm) {
    const w = Number(weightKg);
    const h = Number(heightCm) / 100;
    if (w <= 0 || h <= 0) return { bmi: 0, category: 'Invalid Input', healthyWeightMin: 0, healthyWeightMax: 0 };

    const val = w / (h * h);
    let category = 'Normal';
    if (val < 18.5) category = 'Underweight';
    else if (val < 25) category = 'Normal weight';
    else if (val < 30) category = 'Overweight';
    else category = 'Obese';

    const minW = 18.5 * (h * h);
    const maxW = 24.9 * (h * h);

    return {
      bmi: Number(val.toFixed(1)),
      category,
      healthyWeightMinKg: Number(minW.toFixed(1)),
      healthyWeightMaxKg: Number(maxW.toFixed(1))
    };
  },

  bmr(gender, weightKg, heightCm, ageYears) {
    const w = Number(weightKg);
    const h = Number(heightCm);
    const a = Number(ageYears);

    if (w <= 0 || h <= 0 || a <= 0) return 0;

    // Mifflin-St Jeor Equation
    let base = (10 * w) + (6.25 * h) - (5 * a);
    if (gender === 'female') {
      base -= 161;
    } else {
      base += 5;
    }

    return Math.round(Math.max(0, base));
  },

  tdee(bmrCalories, activityMultiplier = 1.2) {
    const bmr = Number(bmrCalories) || 0;
    const mult = Number(activityMultiplier) || 1.2;
    const maintenance = Math.round(bmr * mult);

    return {
      maintenanceCalories: maintenance,
      weightLossCalories: Math.round(maintenance - 500),
      extremeLossCalories: Math.round(maintenance - 1000),
      weightGainCalories: Math.round(maintenance + 500)
    };
  },

  macroSplit(totalCalories, proteinPercent = 30, carbsPercent = 40, fatsPercent = 30) {
    const cals = Number(totalCalories) || 2000;
    const pCals = cals * (proteinPercent / 100);
    const cCals = cals * (carbsPercent / 100);
    const fCals = cals * (fatsPercent / 100);

    return {
      proteinGrams: Math.round(pCals / 4),
      carbsGrams: Math.round(cCals / 4),
      fatsGrams: Math.round(fCals / 9),
      caloriesBreakdown: { protein: Math.round(pCals), carbs: Math.round(cCals), fats: Math.round(fCals) }
    };
  },

  pace({ distanceKm, timeHours = 0, timeMinutes = 0, timeSeconds = 0 }) {
    const dist = Number(distanceKm) || 0;
    const totalSecs = (Number(timeHours) * 3600) + (Number(timeMinutes) * 60) + Number(timeSeconds);

    if (dist <= 0 || totalSecs <= 0) {
      return { pacePerKm: '0:00', pacePerMile: '0:00', speedKmh: 0, speedMph: 0 };
    }

    const secPerKm = totalSecs / dist;
    const kmMin = Math.floor(secPerKm / 60);
    const kmSec = Math.round(secPerKm % 60);

    const distMiles = dist * 0.621371;
    const secPerMile = totalSecs / distMiles;
    const mileMin = Math.floor(secPerMile / 60);
    const mileSec = Math.round(secPerMile % 60);

    const speedKmh = dist / (totalSecs / 3600);
    const speedMph = distMiles / (totalSecs / 3600);

    return {
      pacePerKm: `${kmMin}:${kmSec < 10 ? '0' : ''}${kmSec}`,
      pacePerMile: `${mileMin}:${mileSec < 10 ? '0' : ''}${mileSec}`,
      speedKmh: Number(speedKmh.toFixed(2)),
      speedMph: Number(speedMph.toFixed(2))
    };
  },

  // ==========================================
  // 5. COOKING & KITCHEN FORMULAS
  // ==========================================

  scaleRecipe(ingredients, originalServings, targetServings) {
    const orig = Number(originalServings) || 1;
    const target = Number(targetServings) || 1;
    const ratio = target / orig;

    return ingredients.map(ing => ({
      name: ing.name,
      originalAmount: ing.amount,
      scaledAmount: Number((ing.amount * ratio).toFixed(2)),
      unit: ing.unit || ''
    }));
  },

  bakersPercentage(flourGrams, ingredients) {
    const flour = Number(flourGrams) || 1000;
    return ingredients.map(ing => ({
      name: ing.name,
      grams: Number(ing.grams),
      percentage: Number(((ing.grams / flour) * 100).toFixed(1))
    }));
  },

  // ==========================================
  // 6. CONSTRUCTION & REAL ESTATE
  // ==========================================

  concreteVolume({ lengthM, widthM, thicknessM, mixRatio = 'M20', wastagePercent = 5 }) {
    const l = Number(lengthM) || 0;
    const w = Number(widthM) || 0;
    const t = Number(thicknessM) || 0;
    const wastage = 1 + ((Number(wastagePercent) || 5) / 100);

    const wetVolume = l * w * t;
    const dryVolume = wetVolume * 1.54 * wastage; // Dry volume constant

    // Standard mix ratios (Cement : Sand : Aggregate)
    // M15 = 1:2:4 (Sum 7), M20 = 1:1.5:3 (Sum 5.5), M25 = 1:1:2 (Sum 4)
    let cPart = 1, sPart = 1.5, aPart = 3;
    if (mixRatio === 'M15') { cPart = 1; sPart = 2; aPart = 4; }
    else if (mixRatio === 'M25') { cPart = 1; sPart = 1; aPart = 2; }

    const totalParts = cPart + sPart + aPart;
    const cementVolume = (dryVolume * cPart) / totalParts;
    // Cement density ~ 1440 kg/m³, 50 kg per bag
    const cementBags = Math.ceil((cementVolume * 1440) / 50);

    const sandVolumeM3 = (dryVolume * sPart) / totalParts;
    const sandCuFt = sandVolumeM3 * 35.3147;
    const sandTons = sandVolumeM3 * 1.6; // Sand density ~ 1600 kg/m³

    const aggVolumeM3 = (dryVolume * aPart) / totalParts;
    const aggCuFt = aggVolumeM3 * 35.3147;
    const aggTons = aggVolumeM3 * 1.5;

    return {
      wetVolumeM3: Number(wetVolume.toFixed(2)),
      dryVolumeM3: Number(dryVolume.toFixed(2)),
      cementBags,
      sandCuFt: Number(sandCuFt.toFixed(1)),
      sandTons: Number(sandTons.toFixed(2)),
      aggregateCuFt: Number(aggCuFt.toFixed(1)),
      aggregateTons: Number(aggTons.toFixed(2))
    };
  },

  // ==========================================
  // 7. ELECTRICAL & ENGINEERING
  // ==========================================

  voltageDrop({ voltage, current, lengthMeters, wireGaugeMm2, material = 'copper', phase = 'single' }) {
    const V = Number(voltage) || 230;
    const I = Number(current) || 10;
    const L = Number(lengthMeters) || 10;
    const A = Number(wireGaugeMm2) || 2.5;

    // Resistivity: Copper ~ 0.0175 ohm·mm²/m, Aluminum ~ 0.028 ohm·mm²/m
    const rho = material === 'aluminum' ? 0.028 : 0.0175;

    // Conductor resistance R = (rho * length) / Area
    // For single phase: 2 * L (go and return wire)
    // For 3 phase: sqrt(3) * L
    const multiplier = phase === 'three' ? Math.sqrt(3) : 2;
    const dropVolts = (multiplier * rho * L * I) / A;
    const dropPercent = (dropVolts / V) * 100;
    const voltageAtLoad = Math.max(0, V - dropVolts);

    return {
      dropVolts: Number(dropVolts.toFixed(2)),
      dropPercentage: Number(dropPercent.toFixed(2)),
      voltageAtLoad: Number(voltageAtLoad.toFixed(2)),
      isCompliant: dropPercent <= 3.0 // NEC / IEC recommendation <= 3% for branch circuit
    };
  },

  // ==========================================
  // 8. ALGEBRA, CALCULUS & TRIGONOMETRY
  // ==========================================

  quadratic(a, b, c) {
    const numA = Number(a) || 0;
    const numB = Number(b) || 0;
    const numC = Number(c) || 0;
    if (numA === 0) {
      if (numB === 0) return { roots: [], discriminant: 0, vertex: { x: 0, y: 0 }, message: 'Not an equation' };
      const root = -numC / numB;
      return { roots: [Number(root.toFixed(4))], discriminant: 0, vertex: { x: 0, y: numC }, message: 'Linear equation' };
    }
    const d = (numB * numB) - (4 * numA * numC);
    const vertexX = -numB / (2 * numA);
    const vertexY = (numA * vertexX * vertexX) + (numB * vertexX) + numC;

    if (d > 0) {
      const r1 = (-numB + Math.sqrt(d)) / (2 * numA);
      const r2 = (-numB - Math.sqrt(d)) / (2 * numA);
      return {
        roots: [Number(r1.toFixed(4)), Number(r2.toFixed(4))],
        discriminant: Number(d.toFixed(4)),
        vertex: { x: Number(vertexX.toFixed(4)), y: Number(vertexY.toFixed(4)) },
        nature: 'Two distinct real roots'
      };
    } else if (d === 0) {
      const r = -numB / (2 * numA);
      return {
        roots: [Number(r.toFixed(4))],
        discriminant: 0,
        vertex: { x: Number(vertexX.toFixed(4)), y: Number(vertexY.toFixed(4)) },
        nature: 'One repeated real root'
      };
    } else {
      const real = (-numB / (2 * numA)).toFixed(4);
      const imag = (Math.sqrt(-d) / (2 * numA)).toFixed(4);
      return {
        roots: [`${real} + ${imag}i`, `${real} - ${imag}i`],
        discriminant: Number(d.toFixed(4)),
        vertex: { x: Number(vertexX.toFixed(4)), y: Number(vertexY.toFixed(4)) },
        nature: 'Two complex conjugate roots'
      };
    }
  },

  arithmeticProgression(params = {}) {
    const a = Number(params.a1 ?? params.firstTerm) || 0;
    const diff = Number(params.d ?? params.commonDifference) || 0;
    const num = Math.max(1, Math.round(Number(params.n ?? params.nTerms) || 1));
    const an = a + ((num - 1) * diff);
    const sn = (num / 2) * (2 * a + (num - 1) * diff);
    const sequence = [];
    for (let i = 0; i < Math.min(num, 10); i++) sequence.push(a + (i * diff));
    return { nthTerm: an, sum: sn, sumOfTerms: sn, sequencePreview: sequence };
  },

  geometricProgression(params = {}) {
    const a = Number(params.a1 ?? params.firstTerm) || 0;
    const ratio = Number(params.r ?? params.commonRatio) || 1;
    const num = Math.max(1, Math.round(Number(params.n ?? params.nTerms) || 1));
    const an = a * Math.pow(ratio, num - 1);
    let sn = 0;
    if (ratio === 1) sn = a * num;
    else sn = a * (1 - Math.pow(ratio, num)) / (1 - ratio);
    const sequence = [];
    for (let i = 0; i < Math.min(num, 10); i++) sequence.push(Number((a * Math.pow(ratio, i)).toFixed(4)));
    return { nthTerm: Number(an.toFixed(4)), sum: Number(sn.toFixed(4)), sumOfTerms: Number(sn.toFixed(4)), sequencePreview: sequence };
  },

  // ==========================================
  // 9. ADVANCED PROBABILITY DISTRIBUTIONS
  // ==========================================

  binomialProbability(n, k, p) {
    const numN = Number(n) || 0;
    const numK = Number(k) || 0;
    const probP = Number(p) || 0;
    if (probP < 0 || probP > 1 || numK > numN || numK < 0) return 0;
    const nCr = Number(this.combination(numN, numK));
    const prob = nCr * Math.pow(probP, numK) * Math.pow(1 - probP, numN - numK);
    return Number(prob.toFixed(6));
  },

  poissonProbability(lambda, k) {
    const l = Number(lambda) || 0;
    const numK = Number(k) || 0;
    if (l <= 0 || numK < 0) return 0;
    let kFact = 1;
    for (let i = 2; i <= numK; i++) kFact *= i;
    const prob = (Math.pow(l, numK) * Math.exp(-l)) / kFact;
    return Number(prob.toFixed(6));
  },

  // ==========================================
  // 10. PHYSICS & ASTROPHYSICS
  // ==========================================

  projectileMotion({ velocity, angleDegrees, gravity = 9.81 }) {
    const v0 = Number(velocity) || 0;
    const rad = (Number(angleDegrees) || 45) * (Math.PI / 180);
    const g = Number(gravity) || 9.81;

    const timeOfFlight = (2 * v0 * Math.sin(rad)) / g;
    const maxHeight = (v0 * v0 * Math.pow(Math.sin(rad), 2)) / (2 * g);
    const range = (v0 * v0 * Math.sin(2 * rad)) / g;

    return {
      timeOfFlightSec: Number(timeOfFlight.toFixed(2)),
      maxHeightMeters: Number(maxHeight.toFixed(2)),
      rangeMeters: Number(range.toFixed(2))
    };
  },

  snellsLaw({ n1, n2, theta1Deg }) {
    const idx1 = Number(n1) || 1;
    const idx2 = Number(n2) || 1.5;
    const t1Rad = (Number(theta1Deg) || 30) * (Math.PI / 180);

    const sinT2 = (idx1 * Math.sin(t1Rad)) / idx2;
    if (sinT2 > 1.0) {
      return { totalInternalReflection: true, theta2Deg: null, criticalAngleDeg: Number(((Math.asin(idx2 / idx1) * 180) / Math.PI).toFixed(2)) };
    }
    const t2Rad = Math.asin(sinT2);
    return {
      totalInternalReflection: false,
      theta2Deg: Number(((t2Rad * 180) / Math.PI).toFixed(2))
    };
  },

  schwarzschildRadius(massKg) {
    const M = Number(massKg) || 1.989e30; // default 1 solar mass
    const G = 6.67430e-11;
    const c = 299792458;
    const r = (2 * G * M) / (c * c);
    return {
      radiusMeters: Number(r.toFixed(2)),
      radiusKm: Number((r / 1000).toFixed(4))
    };
  },

  // ==========================================
  // 11. CHEMISTRY & LIFE SCIENCE
  // ==========================================

  dilution({ c1, v1, c2, v2 }) {
    // C1 * V1 = C2 * V2
    if (!c1 && v1 && c2 && v2) return { solvedParam: 'c1', value: Number(((c2 * v2) / v1).toFixed(4)) };
    if (c1 && !v1 && c2 && v2) return { solvedParam: 'v1', value: Number(((c2 * v2) / c1).toFixed(4)) };
    if (c1 && v1 && !c2 && v2) return { solvedParam: 'c2', value: Number(((c1 * v1) / v2).toFixed(4)) };
    if (c1 && v1 && c2 && !v2) return { solvedParam: 'v2', value: Number(((c1 * v1) / c2).toFixed(4)) };
    return { solvedParam: 'error', value: 0 };
  },

  phFromHydrogen(hConcentration) {
    const h = Number(hConcentration) || 1e-7;
    if (h <= 0) return { ph: 7, poh: 7, acidity: 'Neutral' };
    const ph = -Math.log10(h);
    const poh = 14 - ph;
    let acidity = 'Neutral';
    if (ph < 7) acidity = 'Acidic';
    else if (ph > 7) acidity = 'Basic / Alkaline';
    return { ph: Number(ph.toFixed(2)), poh: Number(poh.toFixed(2)), acidity };
  },

  // ==========================================
  // 12. SEARCH-SNIPPET EXPLANATION BUILDER
  // ==========================================

  explainFormula({ title, formula, inputs, steps, result }) {
    return {
      title,
      formula,
      inputs,
      steps,
      result
    };
  },

  // ==========================================
  // 13. CIVIL ENGINEERING & CONSTRUCTION ESTIMATORS
  // ==========================================

  brickworkEstimator({
    wallLengthM,
    wallHeightM,
    wallThicknessM = 0.23, // 9-inch wall (~0.23m) or 4.5-inch (~0.115m)
    brickLengthMm = 190,
    brickWidthMm = 90,
    brickHeightMm = 90,
    mortarJointMm = 10,
    wastagePercent = 5,
    mixRatio = '1:6'
  }) {
    const l = Math.max(0.1, Number(wallLengthM) || 5);
    const h = Math.max(0.1, Number(wallHeightM) || 3);
    const t = Math.max(0.05, Number(wallThicknessM) || 0.23);
    const wallVolume = l * h * t;

    // Nominal brick dimension with mortar: 200 x 100 x 100 mm = 0.002 m³
    const nomL = (Number(brickLengthMm) + Number(mortarJointMm)) / 1000;
    const nomW = (Number(brickWidthMm) + Number(mortarJointMm)) / 1000;
    const nomH = (Number(brickHeightMm) + Number(mortarJointMm)) / 1000;
    const nominalVolume = nomL * nomW * nomH;

    // Actual brick volume without mortar
    const actL = Number(brickLengthMm) / 1000;
    const actW = Number(brickWidthMm) / 1000;
    const actH = Number(brickHeightMm) / 1000;
    const actualBrickVolume = actL * actW * actH;

    // Number of bricks without wastage
    const baseBricks = wallVolume / nominalVolume;
    const wastage = (Number(wastagePercent) || 5) / 100;
    const totalBricks = Math.ceil(baseBricks * (1 + wastage));

    // Wet mortar volume = Wall volume - (Actual bricks * actual brick volume)
    const netBrickSolidVolume = baseBricks * actualBrickVolume;
    const wetMortarVolume = Math.max(0, wallVolume - netBrickSolidVolume);
    // Dry mortar volume factor is 1.33 (33% increase for dry mix + voids)
    const dryMortarVolume = wetMortarVolume * 1.33;

    // Parse mix ratio e.g. '1:6' (1 cement : 6 sand, sum = 7)
    const [cRatio, sRatio] = (mixRatio || '1:6').split(':').map(Number);
    const sumRatio = (cRatio || 1) + (sRatio || 6);

    const cementVolumeM3 = (dryMortarVolume * (cRatio || 1)) / sumRatio;
    // 1 bag cement (50kg) = 0.0347 m³ (density 1440 kg/m³)
    const cementBags = Math.ceil(cementVolumeM3 / 0.0347);
    const sandVolumeM3 = (dryMortarVolume * (sRatio || 6)) / sumRatio;
    const sandCft = sandVolumeM3 * 35.3147;

    return {
      wallAreaSqM: Number((l * h).toFixed(2)),
      wallVolumeM3: Number(wallVolume.toFixed(3)),
      totalBricks,
      cementBags,
      sandVolumeM3: Number(sandVolumeM3.toFixed(3)),
      sandCft: Number(sandCft.toFixed(1)),
      dryMortarVolumeM3: Number(dryMortarVolume.toFixed(3))
    };
  },

  concreteMixEstimator({
    lengthM,
    widthM,
    thicknessM,
    grade = 'M20',
    wastagePercent = 5
  }) {
    const l = Math.max(0.1, Number(lengthM) || 10);
    const w = Math.max(0.1, Number(widthM) || 5);
    const t = Math.max(0.01, Number(thicknessM) || 0.15);
    const wetVolume = l * w * t;

    // Standard mix ratios (Cement : Sand : Coarse Aggregate)
    const ratios = {
      'M10': [1, 3, 6],
      'M15': [1, 2, 4],
      'M20': [1, 1.5, 3],
      'M25': [1, 1, 2]
    };
    const [cRatio, sRatio, aRatio] = ratios[grade] || [1, 1.5, 3];
    const sumRatio = cRatio + sRatio + aRatio;

    // Dry factor for concrete is 1.54
    const dryVolume = wetVolume * 1.54;
    const wastage = 1 + ((Number(wastagePercent) || 5) / 100);
    const totalDryVolume = dryVolume * wastage;

    const cementVolumeM3 = (totalDryVolume * cRatio) / sumRatio;
    const cementBags = Math.round(cementVolumeM3 / 0.0347);
    const sandVolumeM3 = (totalDryVolume * sRatio) / sumRatio;
    const sandCft = sandVolumeM3 * 35.3147;
    const aggregateVolumeM3 = (totalDryVolume * aRatio) / sumRatio;
    const aggregateCft = aggregateVolumeM3 * 35.3147;
    // Water requirement ~ 25 to 30 liters per cement bag
    const waterLiters = cementBags * 28;

    return {
      grade,
      wetVolumeM3: Number(wetVolume.toFixed(3)),
      dryVolumeM3: Number(totalDryVolume.toFixed(3)),
      cementBags,
      sandVolumeM3: Number(sandVolumeM3.toFixed(3)),
      sandCft: Number(sandCft.toFixed(1)),
      aggregateVolumeM3: Number(aggregateVolumeM3.toFixed(3)),
      aggregateCft: Number(aggregateCft.toFixed(1)),
      waterLiters: Math.round(waterLiters)
    };
  },

  tileEstimator({
    roomLengthM,
    roomWidthM,
    tileLengthMm = 600,
    tileWidthMm = 600,
    tilesPerBox = 4,
    wastagePercent = 10,
    addSkirting = true
  }) {
    const l = Math.max(0.5, Number(roomLengthM) || 4);
    const w = Math.max(0.5, Number(roomWidthM) || 3);
    const floorAreaSqM = l * w;
    const floorAreaSqFt = floorAreaSqM * 10.7639;

    const tileL = Math.max(50, Number(tileLengthMm) || 600) / 1000;
    const tileW = Math.max(50, Number(tileWidthMm) || 600) / 1000;
    const singleTileAreaSqM = tileL * tileW;

    // Skirting: 100mm border around perimeter (2*(L+W) minus 1m door)
    let skirtingAreaSqM = 0;
    if (addSkirting) {
      const perimeter = Math.max(0, (2 * (l + w)) - 1.0);
      skirtingAreaSqM = perimeter * 0.10; // 100mm height
    }

    const netAreaSqM = floorAreaSqM + skirtingAreaSqM;
    const rawTilesCount = netAreaSqM / singleTileAreaSqM;
    const wastage = 1 + ((Number(wastagePercent) || 10) / 100);
    const totalTiles = Math.ceil(rawTilesCount * wastage);

    const perBox = Math.max(1, Number(tilesPerBox) || 4);
    const totalBoxes = Math.ceil(totalTiles / perBox);
    const totalAreaCoveredSqM = totalBoxes * perBox * singleTileAreaSqM;

    return {
      floorAreaSqM: Number(floorAreaSqM.toFixed(2)),
      floorAreaSqFt: Number(floorAreaSqFt.toFixed(1)),
      skirtingAreaSqM: Number(skirtingAreaSqM.toFixed(2)),
      totalTilesNeeded: totalTiles,
      tilesPerBox: perBox,
      totalBoxesToBuy: totalBoxes,
      purchasedAreaSqM: Number(totalAreaCoveredSqM.toFixed(2))
    };
  },

  paintEstimator({
    wallAreaSqFt,
    numCoats = 2,
    coverageSqFtPerLiter = 120,
    doorsCount = 1,
    windowsCount = 2
  }) {
    const grossArea = Math.max(10, Number(wallAreaSqFt) || 500);
    const doorsDeduction = (Number(doorsCount) || 0) * 20; // ~20 sq ft per door
    const windowsDeduction = (Number(windowsCount) || 0) * 15; // ~15 sq ft per window
    const netArea = Math.max(0, grossArea - doorsDeduction - windowsDeduction);

    const coats = Math.max(1, Math.min(4, Number(numCoats) || 2));
    const coverage = Math.max(50, Number(coverageSqFtPerLiter) || 120);

    // Total paint required = (Net Area * Coats) / Coverage
    const paintLiters = (netArea * coats) / coverage;
    // Primer is typically 1 coat covering ~140 sq ft/L
    const primerLiters = netArea / 140;

    return {
      grossAreaSqFt: grossArea,
      deductionsSqFt: doorsDeduction + windowsDeduction,
      netPaintableAreaSqFt: netArea,
      coats,
      paintLiters: Number(paintLiters.toFixed(2)),
      paintCans4L: Math.ceil(paintLiters / 4),
      primerLiters: Number(primerLiters.toFixed(2)),
      primerCans4L: Math.ceil(primerLiters / 4)
    };
  },

  plasterEstimator({
    wallAreaSqM,
    thicknessMm = 12,
    mixRatio = '1:4',
    wastagePercent = 10
  }) {
    const area = Math.max(1, Number(wallAreaSqM) || 50);
    const thk = Math.max(6, Number(thicknessMm) || 12) / 1000;
    const wetVolume = area * thk;

    // Dry factor for mortar plaster is 1.33
    const dryFactor = 1.33;
    const wastage = 1 + ((Number(wastagePercent) || 10) / 100);
    const dryVolume = wetVolume * dryFactor * wastage;

    const [cRatio, sRatio] = (mixRatio || '1:4').split(':').map(Number);
    const sum = (cRatio || 1) + (sRatio || 4);

    const cementM3 = (dryVolume * (cRatio || 1)) / sum;
    const cementBags = Math.ceil(cementM3 / 0.0347);
    const sandM3 = (dryVolume * (sRatio || 4)) / sum;
    const sandCft = sandM3 * 35.3147;

    return {
      wallAreaSqM: area,
      thicknessMm: Number(thicknessMm) || 12,
      wetVolumeM3: Number(wetVolume.toFixed(3)),
      dryVolumeM3: Number(dryVolume.toFixed(3)),
      cementBags,
      sandVolumeM3: Number(sandM3.toFixed(3)),
      sandCft: Number(sandCft.toFixed(1))
    };
  },

  steelRebarEstimator({
    diameterMm = 12,
    totalLengthM = 100,
    wastagePercent = 5
  }) {
    const d = Math.max(4, Number(diameterMm) || 12);
    const len = Math.max(1, Number(totalLengthM) || 100);
    const wastage = 1 + ((Number(wastagePercent) || 5) / 100);

    // Standard formula: W = (D^2 / 162.28) kg per meter
    const weightPerMeter = (d * d) / 162.28;
    const netWeightKg = weightPerMeter * len;
    const totalWeightKg = netWeightKg * wastage;
    const metricTonnes = totalWeightKg / 1000;

    // Standard rebar rod is 12 meters (40 feet)
    const rodsCount = Math.ceil((len * wastage) / 12);

    return {
      diameterMm: d,
      totalLengthM: len,
      weightPerMeterKg: Number(weightPerMeter.toFixed(3)),
      totalWeightKg: Number(totalWeightKg.toFixed(2)),
      metricTonnes: Number(metricTonnes.toFixed(4)),
      standard12mRodsCount: rodsCount
    };
  }
};

export default calculatorEngine;
