const SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "2026-11" to "Nov". */
export const monthLabel = (key: string) => SHORT[Number(key.slice(5, 7)) - 1]

/** "2026-11" to "Nov 2026". */
export const monthLong = (key: string) => `${monthLabel(key)} ${key.slice(0, 4)}`
