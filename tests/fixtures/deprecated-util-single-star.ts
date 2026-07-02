/*
 * @type: util
 * @description: legacy formatter (single-star header)
 * @deprecated: use ./new-format instead
 */
export function formatDate(d: Date) {
    return d.toISOString();
}
