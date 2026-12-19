// IEEE 754-2008 32-bit Single Precision encoder/decoder & 8-bit Two's Complement Overflow checker

export interface IEEE754Breakdown {
  input: number;
  hex: string;
  bits32: string; // 32 chars '0'/'1'
  signBit: string; // 1 bit
  expBits: string; // 8 bits
  mantissaBits: string; // 23 bits
  sign: number; // 0 or 1
  biasedExp: number; // e = E + 127
  unbiasedExp: number; // E = e - 127
  significandStr: string; // e.g. 1.101011
  formulaExpanded: string;
  isSpecial: boolean;
  specialLabel?: 'Zero' | 'Infinity' | '-Infinity' | 'NaN' | 'Subnormal';
}

export function encodeIEEE754(value: number): IEEE754Breakdown {
  const buf = new ArrayBuffer(4);
  const view = new DataView(buf);
  view.setFloat32(0, value, false); // big-endian for human bit order [31..0]
  const u32 = view.getUint32(0, false);
  const bits32 = u32.toString(2).padStart(32, '0');
  const hex = '0x' + u32.toString(16).toUpperCase().padStart(8, '0');

  const signBit = bits32.slice(0, 1);
  const expBits = bits32.slice(1, 9);
  const mantissaBits = bits32.slice(9, 32);
  const sign = Number(signBit);
  const biasedExp = parseInt(expBits, 2);
  const mantissaInt = parseInt(mantissaBits, 2);

  let isSpecial = false;
  let specialLabel: IEEE754Breakdown['specialLabel'];
  let unbiasedExp = biasedExp - 127;

  if (biasedExp === 255) {
    isSpecial = true;
    specialLabel = mantissaInt !== 0 ? 'NaN' : sign === 0 ? 'Infinity' : '-Infinity';
  } else if (biasedExp === 0 && mantissaInt === 0) {
    isSpecial = true;
    specialLabel = 'Zero';
    unbiasedExp = 0;
  } else if (biasedExp === 0) {
    isSpecial = true;
    specialLabel = 'Subnormal';
    unbiasedExp = -126;
  }

  const trimmedMantissa = mantissaBits.replace(/0+$/, '') || '0';
  const significandStr = biasedExp === 0 ? `0.${trimmedMantissa}` : `1.${trimmedMantissa}`;

  const formulaExpanded = isSpecial
    ? specialLabel === 'Zero'
      ? `${sign === 1 ? '-' : '+'}0.0`
      : specialLabel ?? ''
    : `(-1)^{${sign}} \\times ${significandStr}_2 \\times 2^{${biasedExp}-127} = ${sign === 1 ? '-' : ''}${significandStr}_2 \\times 2^{${unbiasedExp}}`;

  return {
    input: view.getFloat32(0, false),
    hex,
    bits32,
    signBit,
    expBits,
    mantissaBits,
    sign,
    biasedExp,
    unbiasedExp,
    significandStr,
    formulaExpanded,
    isSpecial,
    specialLabel,
  };
}

export interface TwosCompAddResult {
  a: number;
  b: number;
  bits: number;
  aBin: string;
  bBin: string;
  rawSum: number;
  wrappedSum: number;
  sumBin: string;
  carryOut: number;
  overflow: boolean;
  reason: string;
  minRange: number;
  maxRange: number;
}

export function addTwosComplement(a: number, b: number, bits = 8): TwosCompAddResult {
  const minRange = -(1 << (bits - 1));
  const maxRange = (1 << (bits - 1)) - 1;
  const mask = (1 << bits) - 1;

  const clampA = Math.max(minRange, Math.min(maxRange, Math.trunc(a)));
  const clampB = Math.max(minRange, Math.min(maxRange, Math.trunc(b)));

  const aU = clampA & mask;
  const bU = clampB & mask;
  const rawU = aU + bU;
  const sumU = rawU & mask;
  const carryOut = (rawU >> bits) & 1;

  const wrappedSum = sumU >= 1 << (bits - 1) ? sumU - (1 << bits) : sumU;
  const rawSum = clampA + clampB;
  const overflow =
    (clampA >= 0 && clampB >= 0 && wrappedSum < 0) ||
    (clampA < 0 && clampB < 0 && wrappedSum >= 0);

  let reason = 'Không tràn số: kết quả nằm trong dải hợp lệ.';
  if (overflow) {
    if (clampA >= 0 && clampB >= 0) {
      reason = `TRÀN SỐ (Overflow): Dương (${clampA}) + Dương (${clampB}) = ${rawSum} > ${maxRange} → kết quả ${bits}-bit bị đổi dấu thành ${wrappedSum}!`;
    } else {
      reason = `TRÀN SỐ (Overflow): Âm (${clampA}) + Âm (${clampB}) = ${rawSum} < ${minRange} → kết quả ${bits}-bit bị đổi dấu thành ${wrappedSum}!`;
    }
  } else if ((clampA >= 0 && clampB < 0) || (clampA < 0 && clampB >= 0)) {
    reason = 'Cộng 2 số trái dấu: KHÔNG BAO GIỜ xảy ra tràn số.';
  }

  return {
    a: clampA,
    b: clampB,
    bits,
    aBin: aU.toString(2).padStart(bits, '0'),
    bBin: bU.toString(2).padStart(bits, '0'),
    rawSum,
    wrappedSum,
    sumBin: sumU.toString(2).padStart(bits, '0'),
    carryOut,
    overflow,
    reason,
    minRange,
    maxRange,
  };
}
