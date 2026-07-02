/**
 * @type: util
 * @description: 旧版时间格式化工具
 * @deprecated: 请使用 ./new-format 替代
 */
export function formatDate(d: Date) {
    return d.toISOString();
}
