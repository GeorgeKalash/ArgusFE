const service = 'PY.asmx/'

export const PayrollRepository = {
  Payroll: {
    qry: service + 'qryHE',
    page: service + 'pageHE',
    get: service + 'getHE',
    set: service + 'setHE',
    del: service + 'delHE',
    close: service + 'closeHE',
    reopen: service + 'reopenHE',
    post: service + 'postHE',
    unpost: service + 'unpostHE',
    snapshot: service + 'snapshotHE'
  },
  BankTransferFilters: {
    qry: service + 'qrySB',
    page: service + 'pageSB',
    get: service + 'getSB',
    set: service + 'setSB',
    del: service + 'delSB'
  },
  Paycode: {
    page: service + 'pagePC',
    qry: service + 'qryPC',
    set: service + 'setPC',
    del: service + 'delPC',
    get: service + 'getPC'
  },
  SecuritySchedule: {
    qry: service + 'qrySS'
  },
  IndemnitySchedule: {
    page: service + 'pageIS',
    qry: service + 'qryIS',
    get: service + 'getIS',
    set: service + 'setIS',
    del: service + 'delIS'
  },
  LedgerGroup: {
    page: service + 'pageGLG',
    qry: service + 'qryGLG',
    get: service + 'getGLG',
    set: service + 'setGLG',
    del: service + 'delGLG'
  },
  Arguments: {
    page: service + 'pageAR'
  },
  SalaryBatch: {
    page: service + 'pageBAT',
    get: service + 'getBAT',
    set: service + 'setBAT',
    del: service + 'delBAT'
  },
  TimeCodes: {
    page: service + 'pageTC',
    qry: service + 'qryTC',
    get: service + 'getTC',
    set: service + 'setTC',
    del: service + 'delTC'
  },
  FinalSettlement: {
    page: service + 'pageFS',
    get: service + 'getFS',
    set: service + 'setFS',
    del: service + 'delFS',
    snapshot: service + 'snapshotFS'
  },

  IndemnityCompany: {
    qry: service + 'qryID',
    set2: service + 'set2ID'
  },
  IndemnityResignation: {
    qry: service + 'qryIR',
    set2: service + 'set2IR'
  },
  PenaltyType: {
    page: service + 'pagePT',
    qry: service + 'qryPT',
    get: service + 'getPT',
    set: service + 'setPT',
    del: service + 'delPT'
  },
  PenaltyDetail: {
    qry: service + 'qryPD',
    set2: service + 'set2PD'
  },
  GeneratePayroll: {
    gen: service + 'genEM',
    page: service + 'pageEM',
    qry2: service + 'qryEM2',
    del: service + 'delEM',
    mail: service + 'mailEM',
  },
  PayrollDetails: {
    qry: service + 'qryED',
    set2: service + 'set2ED'
  },
  SocialSecurity: {
    qry: service + 'qryES'
  },
  FiscalYear: {
    page: service + 'pageYE',
    qry: service + 'qryYE',
    set: service + 'setYE',
    del: service + 'delYE'
  },
  Period: {
    qry: service + 'qryPE',
    get: service + 'getPE',
    set: service + 'setPE'
  },
  PayrollConstant: {
    set: service + 'setCON',
    del: service + 'delCON',
    get: service + 'getCON',
    page: service + 'pageCON'
  },
  Formula: {
    qry: service + 'qryFLA',
    page: service + 'pageFLA',
    get: service + 'getFLA',
    getPack: service + 'getPackFLA',
    set: service + 'setFLA',
    del: service + 'delFLA'
  },
  LeavePayment: {
    page: service + 'pageLP',
    get: service + 'getLP',
    set: service + 'setLP',
    del: service + 'delLP',
    snapshot: service + 'snapshotLP',
    post: service + 'postLP',
    unpost: service + 'unpostLP'
  },
  PayrollFunction: {
    set: service + 'setFUN',
    del: service + 'delFUN',
    get: service + 'getFUN',
    page: service + 'pageFUN'
  },
  FormulaVariables: {
    qry: service + 'qryFLV'
  }
}
