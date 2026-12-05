// Verified error-code tables, copied from official manufacturer pages.
// Add a brand only from an official source; never fill codes from memory.
export const ERROR_CODE_TABLES = [
  {
    brand: "Sharp",
    source: "https://global.sharp/smartapp/air/support/airconerror/",
    firstAid:
      "Sharp's advice: unplug the unit, check the air filter and the air inlet and outlet for blockages, wait over 1 minute, then restart. If the error code returns, contact Sharp customer service.",
    codes: {
      "1-0": "Heat exchanger thermistor short circuit error",
      "1-1": "Outdoor temperature thermistor short circuit error",
      "1-2": "Suction thermistor short circuit error",
      "1-3": "2-way valve thermistor short circuit error",
      "1-4": "Heat sink thermistor short circuit error",
      "2-0": "Compressor high temperature error",
      "2-1": "Compressor discharge overheat",
      "2-2": "Outdoor unit heat exchanger overheat",
      "2-3": "Indoor unit heat exchanger overheat",
      "2-4": "IPM high temperature error",
      "2-5": "IPM high temperature error",
      "5-0": "Heat exchanger thermistor open circuit error",
      "5-1": "Outdoor temperature thermistor open circuit error",
      "5-2": "Suction thermistor open circuit error",
      "5-3": "2-way valve thermistor open circuit error",
      "5-4": "Discharge thermistor open circuit error",
      "5-5": "Heat sink thermistor open circuit error",
      "6-0": "DC over current error",
      "6-1": "IPM pin level error",
      "7-0": "AC over current error",
      "7-1": "AC current error when OFF",
      "7-2": "AC maximum current error",
      "7-3": "AC current deficiency error",
      "9-0": "Thermistor installation error or 4-way valve error",
      "9-3": "Compressor torque control error",
      "9-4": "4 way valve error or Gas leak error",
      "9-5": "2-way valve and 3-way valve close error",
      "10-0": "EEPROM (Outdoor) data error",
      "10-1": "EEPROM (Outdoor) data error",
      "10-2": "CPU (Outdoor) RAM data error",
      "11-0": "Outdoor unit DC fan rotation error",
      "11-1": "Outdoor unit DC fan driver IC error",
      "11-2": "Outdoor unit DC fan lock error",
      "13-0": "Compressor startup error",
      "13-1": "Compressor rotation error (At 120°energizing)",
      "13-2": "Compressor rotation error (At 180°energizing)",
      "13-3": "Detection error of inverter current",
      "17-0": "Serial open-circuit",
      "18-0": "Serial short-circuit",
      "19-0": "Indoor unit fan error",
      "19-1": "Indoor unit fan error - Low rotation"
    }
  },
  {
    brand: "Daikin",
    source: "https://www.daikin.com/products/ac/services/",
    firstAid:
      "Daikin remote check: hold CANCEL for 5 seconds until '00' appears, then tap CANCEL repeatedly until you hear a long beep. For U0, U4, or L5, switch off at the isolator and contact Daikin service.",
    codes: {
      "U0": "Refrigerant shortage / possible gas leak",
      "U4": "Indoor-to-outdoor communication failure",
      "A6": "Indoor fan motor fault or lock",
      "E7": "Outdoor fan motor fault",
      "L5": "Inverter overcurrent / compressor lock protection",
      "C4": "Indoor heat exchanger thermistor sensor fault",
      "C9": "Indoor suction air thermistor sensor fault"
    }
  }
];

function normCode(c) {
  return String(c || "").trim().toUpperCase().replace(/\s+/g, "").replace(/[–—_.]/g, "-");
}

// Returns { status: "verified" | "unknown" | "none", ... }
export function lookupErrorCode(brand, code) {
  const c = normCode(code);
  if (!c) return { status: "none" };
  const b = String(brand || "").toLowerCase();
  const tables = ERROR_CODE_TABLES.filter((t) => !b || b.includes(t.brand.toLowerCase()));
  for (const t of tables) {
    if (t.codes[c]) return { status: "verified", brand: t.brand, code: c, meaning: t.codes[c], source: t.source, firstAid: t.firstAid };
  }
  const hasBrand = ERROR_CODE_TABLES.some((t) => b.includes(t.brand.toLowerCase()));
  return { status: "unknown", code: c, brandCovered: hasBrand };
}
