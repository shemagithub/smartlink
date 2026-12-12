export type RwandaPhone = {
  cnumber: string;
  msisdn: string;
};

/** Normalize Rwanda mobile numbers for XentriPay (cnumber + msisdn). */
export function normalizeRwandaPhone(input: string): RwandaPhone {
  const digits = String(input || "").replace(/\D/g, "");
  let local = digits;

  if (digits.startsWith("250") && digits.length === 12) {
    local = `0${digits.slice(3)}`;
  } else if (digits.length === 9 && digits.startsWith("7")) {
    local = `0${digits}`;
  } else if (digits.startsWith("0") && digits.length === 10) {
    local = digits;
  }

  if (!/^07\d{8}$/.test(local)) {
    throw new Error("Enter a valid Rwanda mobile number (e.g. 0781234567).");
  }

  return {
    cnumber: local,
    msisdn: `250${local.slice(1)}`,
  };
}
