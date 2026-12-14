// import moment from 'moment';
import { format } from 'date-fns'
import dayjs from 'dayjs'

/**
 * @deprecated this was removed because we need to send same date time even if different that asp
 */
function timeStamptoDate(timestamp) {
  const timezoneOffset = -new Date().getTimezoneOffset()
  const sign = timezoneOffset >= 0 ? '+' : '-'

  const timeZoneHours = Math.floor(Math.abs(timezoneOffset) / 60)
    .toString()
    .padStart(2, '0')
  const timeZoneMin = (Math.abs(timezoneOffset) % 60).toString().padStart(2, '0')
  const isoTimeZone = `${sign}${timeZoneHours}:${timeZoneMin}`
  const timestampWithTimezone = `${new Date(timestamp).toUTCString()}${isoTimeZone}`
  const dateWithTimezone = new Date(timestampWithTimezone)

  return dateWithTimezone
}

/**
 * @deprecated this was removed because we need to send same date time even if different that asp
 */
function dateToTimeStamp(date) {
  let timezoneOffset = new Date().getTimezoneOffset()

  const sign = timezoneOffset >= 0 ? '+' : '-'

  const timeZoneHours = Math.floor(Math.abs(timezoneOffset) / 60)
    .toString()
    .padStart(2, '0')
  const timeZoneMin = (Math.abs(timezoneOffset) % 60).toString().padStart(2, '0')
  const isoTimeZone = `${sign}${timeZoneHours}:${timeZoneMin}`

  const timestampWithTimezone = `${date.toUTCString()}${isoTimeZone}`
  const dateWithTimezone = new Date(timestampWithTimezone)

  return dateWithTimezone
}

const formatDateFromApi = date => {
  const timestamp = date && parseInt(date.match(/-?\d+/)[0], 10)

  //return timestamp ? timeStamptoDate(timestamp) : null
  return timestamp ? new Date(timestamp) : null
}

/**
 * @deprecated this was removed because inline component is removed
 */
const formatDateFromApiInline = date => {
  const [day, month, year] = date.split('/')
  const parsedDate = new Date(year, month - 1, day)
  const timestamp = parsedDate.getTime()

  return timestamp
}

const formatDateToApi = date => {
  //const timestamp = date && dateToTimeStamp(new Date(date)).valueOf()
  const timestamp = date && date.valueOf()

  return `/Date(${timestamp})/`
}

function formatDateForGetApI(dateString) {
  return dayjs(dateString).format('YYYY-MM-DD')
}

function formatDateTimeForGetAPI(dateString) {
  return dayjs(dateString).format('YYYY-MM-DD HH:mm')
}

function formatDateDefault(date) {
  return formatDateandTime(date);
}

function formatDateTimeDefault(date, timeFormat = 'hh:mm a', showDate = true, useUTC = false) {
  return formatDateandTime(date, timeFormat, showDate, useUTC);
}

function formatDateandTime(date, recFormat = '', showDate = true, useUTC = false) {
  if (!date) return '';

  const defaultSettings = JSON.parse(window.localStorage.getItem('default') || '{}');
  const dateFormat = defaultSettings.dateFormat || 'dd/MM/yyyy';

  let formatString;

  if (showDate && recFormat) {
    formatString = `${dateFormat} ${recFormat}`;
  } else if (showDate) {
    formatString = dateFormat;
  } else {
    formatString = recFormat;
  }

  const timestamp =
    date instanceof Date
      ? date.getTime()
      : typeof date === 'string'
        ? Number(date.match(/\/Date\((-?\d+)(?:[+-]\d{4})?\)\//)?.[1])
        : Number(date);

  if (!Number.isFinite(timestamp)) return '';

  const parsedDate = new Date(timestamp);

  if (isNaN(parsedDate.getTime())) return '';

  const dateToFormat = useUTC
    ? new Date(timestamp + parsedDate.getTimezoneOffset() * 60000)
    : parsedDate;

  return format(dateToFormat, formatString);
}

//Omar
function formatTimestampToDate(timestamp) {
  if (!timestamp) return

  const formats = JSON.parse(window.localStorage.getItem('default') && window.localStorage.getItem('default'))[
    'dateFormat'
  ]
  const formattedDate = format(new Date(timestamp), formats)

  return formattedDate
}

function getTimeInTimeZone(dateString, type = '') {
  const timestamp = parseInt(dateString?.match(/\/Date\((\d+)\)\//)[1], 10)
  const date = new Date(timestamp)
  let hours = ''
  let minutes = ''
  let seconds = ''

  if (type === 'utc') {
    hours = date.getHours()
    minutes = date.getMinutes()
    seconds = date.getSeconds()
  } else {
    hours = date.getUTCHours()
    minutes = date.getUTCMinutes()
    seconds = date.getUTCSeconds()
  }

  hours = hours < 10 ? '0' + hours : hours
  minutes = minutes < 10 ? '0' + minutes : minutes
  seconds = seconds < 10 ? '0' + seconds : seconds

  return `${hours}:${minutes}:${seconds}`
}

//Omar
const formatDate = dateString => {
  const date = new Date(dateString)
  const timestamp = date.getTime()

  return `/Date(${timestamp})/`
}

const formatDateFromISO = (timestamp) => {
  if (!timestamp) return null
  const match = /Date\((\d+)\)/.exec(timestamp)
  if (!match) return null
  const date = new Date(Number(match[1]))

  return  new Date(date.getTime() + date.getTimezoneOffset() * 60000)
}

//Used for cases that we use Json.Stringify with no initial value in fields
const formatDateToISO = date => {
  // Adjust date to keep the local time
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000)

  //format
  return localDate.toISOString().slice(0, 19) + '.000Z'
}

// Format date as MM/dd/yyyy
export function formatDateMDY(date) {
  if (!date) return null
  const d = new Date(date)
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  const year = d.getFullYear()

  return `${month}/${day}/${year}`
}

// from yyyymmdd to Day, Month dd, yyyy
const formatDayId = dayId => {
  if (!dayId || dayId.length !== 8) return dayId
  const year = dayId.slice(0, 4)
  const month = dayId.slice(4, 6)
  const day = dayId.slice(6, 8)
  const date = new Date(`${year}-${month}-${day}`)

  return date.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
}

// from yyyymmdd to a string formatted per defaultSettings.dateFormat
const formatDayIdToDefault = dayId => {
  if (!dayId || dayId.length !== 8) return dayId

  const year = dayId.slice(0, 4)
  const month = dayId.slice(4, 6)
  const day = dayId.slice(6, 8)
  const date = new Date(Number(year), Number(month) - 1, Number(day))

  const defaultSettings = JSON.parse(window.localStorage.getItem('default') || '{}')
  const dateFormat = defaultSettings.dateFormat || 'dd/MM/yyyy'

  return format(date, dateFormat)
}

const formatTimeToApi = time => {
  return new Date(time).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  })
}

// Format date as 'yyyymmdd'
const formatDateToYYYYMMDD = date => {
  if (!date) return null

  const d = new Date(date)

  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')

  return `${year}${month}${day}`
}

// Format date as 'yyyy/mm/dd'
const formatDateToSlashDate = dateStr => {
  if (!dateStr) return null

  const value = String(dateStr)

  return `${value.substring(0, 4)}/${value.substring(4, 6)}/${value.substring(6, 8)}`
}

// Format date of this structure YYYY-MM-DD HH:MM:SS
const formatDateTimeFromApi = dateString => {
  if (!dateString) return null
  const parsed = dayjs(dateString)

  return parsed.isValid() ? parsed.toDate() : null
}

const dayKey = (d, utc = false) =>
  utc
    ? d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate()
    : d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()

const findPeriod = (periods, date) => {
  const key = dayKey(new Date(date))
  return periods.find(p => {
    const start = dayKey(formatDateFromApi(p.startDate), true)
    const end = dayKey(formatDateFromApi(p.endDate), true)
    return key >= start && key <= end
  })
}

export {
  formatDateFromApi,
  formatDateToApi,
  formatDateForGetApI,
  formatDateDefault,
  formatTimestampToDate,
  formatDateFromApiInline,
  getTimeInTimeZone,
  formatDate,
  formatDateToYYYYMMDD,
  formatDateToSlashDate,
  formatDateTimeDefault,
  formatDateFromISO,
  formatDateToISO,
  formatDateTimeForGetAPI,
  formatDayId,
  formatTimeToApi,
  formatDateTimeFromApi,
  formatDayIdToDefault,
  findPeriod
}