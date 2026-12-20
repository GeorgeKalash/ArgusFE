import { formatTimestampToDate } from '@argus/shared-domain/src/lib/date-helper'
import edit from './edit'

const pad = n => String(n).padStart(2, '0')

const formatCustom = (value, format) => {
  const m = typeof value === 'string' ? /\/Date\((-?\d+)/.exec(value) : null
  const d = m ? new Date(Number(m[1])) : new Date(value)

  if (isNaN(d)) return ''

  return format
  .replace('yyyy', d.getUTCFullYear())
  .replace('MM', pad(d.getUTCMonth() + 1))
  .replace('dd', pad(d.getUTCDate()))
  .replace('HH', pad(d.getUTCHours()))
  .replace('mm', pad(d.getUTCMinutes()))
  .replace('ss', pad(d.getUTCSeconds()))
}

export default {
  view({ value, column }) {
    if (!value) return ''

    const format = column?.props?.format

    return format ? formatCustom(value, format) : formatTimestampToDate(value)
  },
  edit
}