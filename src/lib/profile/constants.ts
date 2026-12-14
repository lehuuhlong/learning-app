/** The phrase a user types to confirm account deletion. */
export const DELETE_CONFIRMATION = "XOA TAI KHOAN";

export const SPEECH_RATES = [
  { value: 0.6, label: "Chậm" },
  { value: 0.8, label: "Hơi chậm" },
  { value: 1, label: "Bình thường" },
  { value: 1.2, label: "Nhanh" },
] as const;

export const DAILY_GOALS = [10, 15, 20, 30, 45, 60] as const;

/** Time zones offered in Settings; the user's detected zone is added when missing. */
export const COMMON_TIMEZONES = [
  { value: "Asia/Ho_Chi_Minh", label: "Việt Nam (GMT+7)" },
  { value: "Asia/Tokyo", label: "Nhật Bản (GMT+9)" },
  { value: "Asia/Seoul", label: "Hàn Quốc (GMT+9)" },
  { value: "Asia/Taipei", label: "Đài Loan (GMT+8)" },
  { value: "Asia/Singapore", label: "Singapore (GMT+8)" },
  { value: "Australia/Sydney", label: "Sydney" },
  { value: "Europe/Berlin", label: "Trung Âu" },
  { value: "Europe/London", label: "London" },
  { value: "America/New_York", label: "New York" },
  { value: "America/Los_Angeles", label: "Los Angeles" },
] as const;
