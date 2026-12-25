/** Same rule as the API: 05, 06, 07 or +212. */
export const isPhone = (phone: string) =>
  /^(0|\+212)[567]\d{8}$/.test(phone.replace(/[\s.\-()]+/g, ''))
