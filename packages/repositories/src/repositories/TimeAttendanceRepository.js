const service = 'TA.asmx/'

export const TimeAttendanceRepository = {
  ProcessedShiftPunches: {
    retry: service + 'retryPSP'
  },
  OvertimeProfiles: {
    page: service + 'pageOTP',
    set: service + 'setOTP',
    get: service + 'getOTP',
    del: service + 'delOTP',
    qry: service + 'qryOTP'
  },
  PendingPunches: {
    page2: service + 'pagePP2',
    page: service + 'pagePP',
    del: service + 'delPP',
    qry: service + 'qryPP'
  },
  BiometricDevices: {
    page: service + 'pageBM',
    qry: service + 'qryBM',
    del: service + 'delBM',
    set: service + 'setBM',
    get: service + 'getBM'
  },
  DSLReasons: {
    page: service + 'pageLR',
    set: service + 'setLR',
    get: service + 'getLR',
    del: service + 'delLR'
  },
  TimeVariation: {
    reset: service + 'resetTV',
    qry: service + 'qryTV',
    qry2: service + 'qryTV2',
    snapshot: service + 'snapshotTV',
    page: service + 'pageTV',
    get: service + 'getTV',
    set: service + 'setTV',
    del: service + 'delTV',
    gen: service + 'genTV',
    close: service + 'closeTV',
    reopen: service + 'reopenTV',
    cancel: service + 'cancelTV',
    override: service + 'overrideTV'
  },
  ShitLeave: {
    page: service + 'pageLQ',
    set: service + 'setLQ',
    get: service + 'getLQ',
    del: service + 'delLQ',
    close: service + 'closeLQ',
    reopen: service + 'reopenLQ'
  },
  FlatSchedule: {
    qry: service + 'qryFS',
    qry2: service + 'qryFS2',
    copyRange: service + 'copyRangeFS',
    range: service + 'rangeFS',
    del: service + 'delRangeFS'
  },
  DSLReason: {
    qry: service + 'qryLR'
  },
  Calendar: {
    qry: service + 'qryCA',
    page: service + 'pageCA',
    set: service + 'setCA',
    get: service + 'getCA',
    del: service + 'delCA',
  },
  DayTypes: {
    page: service + 'pageDT',
    qry: service + 'qryDT',
    set: service + 'setDT',
    get: service + 'getDT',
    del: service + 'delDT'
  },
  AttendanceDay: {
    page: service + 'pageAD',
    qry: service + 'qryAD'
  },
  Schedule: {
    page: service + 'pageSC',
    qry: service + 'qrySC',
    get: service + 'getSC',
    set: service + 'setSC',
    del: service + 'delSC',
  },
  ScheduleDay: {
    qry: service + 'qrySD',
    get: service + 'getSD',
    set: service + 'setSD'
  },
  AttendanceBreakPack: {
    qry: service + 'qrySB',
    set2: service + 'set2SB'
  },
  FlatPunch: {
    qry: service + 'qryFP'
  },
  CalendarDay: {
    qry3: service + 'qryCD3',
    set2: service + 'set2CD'
  },
  batchCloseTV: {
    batch: service + 'batchCloseTV',
  },
  Variable: {
    page: service + 'pageVAR',
    qry: service + 'qryVAR',
    get: service + 'getVAR',
    set: service + 'setVAR',
    del: service + 'delVAR',
    snapshot: service + 'snapshotVAR'
  },
  AttendancePeriod: {
    page: service + 'pageFPE',
    get: service + 'getFPE',
    set: service + 'setFPE',
    del: service + 'delFPE',
    post: service + 'postFPE',
  },
  AttendancePeriodEmployee: {
    qry: service + 'qryFPEMV',
    set2: service + 'set2FPEMV',
  }
}
