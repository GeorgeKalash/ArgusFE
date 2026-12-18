const service = 'SA.asmx/'

export const SaleRepository = {
  PriceLevel: {
    qry: service + 'qryPL',
    get: service + 'getPL',
    set: service + 'setPL',
    del: service + 'delPL',
    page: service + 'pagePL'
  },
  CommissionSchedule: {
    qry: service + 'qryCSC',
    page: service + 'pageCSC',
    get: service + 'getCSC',
    set: service + 'setCSC',
    del: service + 'delCSC',
    set2: service + 'set2CSC'
  },
  CommissionScheduleBracket: {
    qry: service + 'qryCSB'
  },
  SalesPerson: {
    qry: service + 'qrySP',
    get: service + 'getSP',
    set: service + 'setSP',
    del: service + 'delSP',
    page: service + 'pageSP',
    snapshot: service + 'snapshotSP',
    snapshot2: service + 'snapshotSP2'
  },
  SalesZone: {
    qry: service + 'qrySZ',
    get: service + 'getSZ',
    set: service + 'setSZ',
    del: service + 'delSZ',
    page: service + 'pageSZ',
    snapshot: service + 'snapshotSZ'
  },
  SalesTeam: {
    page: service + 'pageSPT',
    qry: service + 'qrySPT',
    get: service + 'getSPT',
    set: service + 'setSPT',
    del: service + 'delSPT'
  },
  Target: {
    qry: service + 'qryTGT',
    set2: service + 'set2TGT',
    get: service + 'getTGT'
  },
  TargetMonth: {
    qry: service + 'qryTGM',
    set2: service + 'set2TGM'
  },
  Client: {
    get: service + 'getCL',
    snapshot: service + 'snapshotCL',
    page: service + 'pageCL',
    set: service + 'setCL',
    del: service + 'delCL',
    preview: service + 'getCLQV',
    pack: service + 'getPackCL'
  },
  WorkFlow: {
    graph: service + 'graph'
  },
  Sales: {
    qry: service + 'qryPR',
    get: service + 'getPR',
    set: service + 'setPR',
    del: service + 'delPR',
    set2: service + 'set2PR'
  },
  ReturnReasons: {
    qry: service + 'qryRR',
    page: service + 'pageRR',
    get: service + 'getRR',
    set: service + 'setRR',
    del: service + 'delRR'
  },
  ClientGroups: {
    qry: service + 'qryCG',
    get: service + 'getCG',
    set: service + 'setCG',
    del: service + 'delCG',
    page: service + 'pageCG'
  },
  ReturnPolicy: {
    page: service + 'pageRPO',
    qry: service + 'qryRPO',
    get: service + 'getRPO',
    set: service + 'setRPO',
    del: service + 'delRPO'
  },
  PriceGroups: {
    page: service + 'pagePG',
    qry: service + 'qryPG',
    get: service + 'getPG',
    set: service + 'setPG',
    del: service + 'delPG'
  },
  PaymentTerms: {
    qry: service + 'qryPT',
    get: service + 'getPT',
    set: service + 'setPT',
    del: service + 'delPT',
    page: service + 'pagePT'
  },
  DocumentTypeDefault: {
    qry: service + 'qryDTD',
    get: service + 'getDTD',
    set: service + 'setDTD',
    del: service + 'delDTD',
    page: service + 'pageDTD',
    snapshot: service + 'snapshotDTD'
  },
  DocumentType: {
    qry: service + 'qryDT'
  },
  ConsignmentSites: {
    qry: service + 'qryCCS',
    get: service + 'getCCS',
    set: service + 'setCCS',
    del: service + 'delCCS',
    page: service + 'pageCCS'
  },
  SalesOrderSource: {
    qry: service + 'qryORS',
    get: service + 'getORS',
    set: service + 'setORS',
    del: service + 'delORS',
    page: service + 'pageORS'
  },
  Price: {
    qry: service + 'qryCC',
    get: service + 'getCC',
    set: service + 'setCC',
    del: service + 'delCC',
    page: service + 'pageCC'
  },
  SaleZoneLevel: {
    qry: service + 'qryZOL',
    set2: service + 'set2ZOL',
    get: service + 'getZOL'
  },
  SaleTransaction: {
    qry: service + 'qryTR',
    get: service + 'getTR',
    set: service + 'setTR',
    del: service + 'delTR',
    post: service + 'postTR',
    unpost: service + 'unpostTRX',
    snapshot: service + 'snapshotTR',
    pack: service + 'getPackTR'
  },
  SalesOrder: {
    page: service + 'pageORD',
    set: service + 'setORD',
    set2: service + 'set2ORD',
    del: service + 'delORD',
    close: service + 'closeORD',
    reopen: service + 'reopenORD',
    cancel: service + 'terminateORD',
    postToInvoice: service + 'transfer2ORD',
    snapshot: service + 'snapshotORD',
    summaryORD: service + 'summaryORD',
    pack: service + 'getPackORD',
    get2: service + 'get2ORD',
    generate: service + 'generateORD',
  },
  SalesOrderItem: {
    qry: service + 'qryORI'
  },
  ItemConvertPrice: {
    get: service + 'getICP',
    get2: service + 'getICP2'
  },
  Address: {
    qry: service + 'qryAD',
    set: service + 'setAD',
    del: service + 'delAD',
    page: service + 'pageAD',
    get: service + 'getAD'
  },
  FilterAddress: {
    snapshot: service + 'snapshotADD'
  },
  FinancialIntegrators: {
    qry: service + 'qryFII',
    set: service + 'setFII'
  },
  SATrx: {
    qry: service + 'qryTRX',
    qry2: service + 'qryTRX2',
    page: service + 'pageTRX',
    sync: service + 'syncTRX'
  },
  SalesTransaction: {
    page: service + 'pageTR',
    qry: service + 'qryTR',
    snapshot: service + 'snapshotTRX',
    get: service + 'getTR',
    get2: service + 'get2TR',
    set2: service + 'set2TRX',
    del: service + 'delTR',
    verify: service + 'verifyTRX'
  },
  SalesTransactionItems: {
    qry: service + 'qryIT'
  },
  Contact: {
    contact: service + 'qryContact'
  },
  FlagTR: service + 'flagTR',
  PrintedSA: {
    printed: service + 'flagORD'
  },
  SalesInquiries: {
    page: service + 'pageII',
    qry: service + 'qryII'
  },
  DraftInvoice: {
    qry: service + 'qryDFT',
    page: service + 'pageDFT',
    page2: service + 'page2DFT',
    snapshot: service + 'snapshotDFT',
    set2: service + 'set2DFT',
    del: service + 'delDFT',
    close: service + 'closeDFT',
    post: service + 'postDFT',
    reopen: service + 'reopenDFT',
    pack: service + 'getPackDFT',
    get2: service + 'get2DFT',
  },

  DraftInvoiceSerial: {
    get: service + 'get2DFS',
    batch: service + 'batchDFS',
    append: service + 'appendDFS',
    del: service + 'delDFS'
  },
  SalesQuotations: {
    page: service + 'pageQTN',
    qry: service + 'qryQTN',
    snapshot: service + 'snapshotQTN',
    get: service + 'getQTN',
    set2: service + 'set2QTN',
    del: service + 'delQTN',
    postQuotTrx: service + 'transfer1QTN',
    postToInvTrx: service + 'transfer2QTN',
    postToCons: service + 'transfer3QTN',
    close: service + 'closeQTN',
    reopen: service + 'reopenQTN',
  },
  QuotationItem: {
    qry: service + 'qryQTI'
  },
  DraftReturn: {
    page: service + 'pageDRE',
    page2: service + 'page2DRE',
    snapshot: service + 'snapshotDRE',
    get2: service + 'get2DRE',
    set2: service + 'set2DRE',
    del: service + 'delDRE',
    close: service + 'closeDRE',
    reopen: service + 'reopenDRE',
    post: service + 'postDRE',
    pack: service + 'getPackDRE'
  },
  DraftReturnSerial: {
    qry: service + 'qryDRS',
    batch: service + 'batchDRS',
    append: service + 'appendDRS',
    del: service + 'delDRS'
  },
  LastSerialInvoice: {
    get: service + 'lastSRL',
    import: service + 'importSRL',
    qry: service + 'qrySRL'
  },
  VerifyIntegrity: {
    check: service + 'checkTRX'
  },
  ClientPriceList: {
    page: service + 'pagePRC',
    get: service + 'getPRC',
    set: service + 'setPRC',
    del: service + 'delPRC'
  },
  PriceListUpdate: {
    page: service + 'pagePLU',
    get: service + 'getPLU',
    set: service + 'setPLU',
    del: service + 'delPLU',
    post: service + 'postPLU',
    unpost: service + 'unpostPLU',
    generate: service + 'generatePLU'
  },
  PriceListItem: {
    qry: service + 'qryPLI',
    snapshot: service + 'snapshotPLI'
  },
  CategoryPriceGroup: {
    get: service + 'getPGC',
    set: service + 'setPGC',
    del: service + 'delPGC',
    page: service + 'pagePGC'
  },
  ReturnOnInvoice: {
    snapshot: service + 'snapshotRET',
    page: service + 'pageRET',
    set2: service + 'set2RET',
    get2: service + 'get2RET',
    del: service + 'delRET',
    verify: service + 'verifyRET',
    post: service + 'postRET',
    unpost: service + 'unpostRET',
    balance: service + 'balanceRET'
  },
  ReturnItem: {
    qry: service + 'qryREI',
    balance: service + 'balanceREI'
  },
  ReturnSerial: {
    qry: service + 'qryRES'
  },
  SalesBasket: {
    get2: service + 'get2BSK',
    set2: service + 'set2BSK'
  },
  DimensionalTarget: {
    set: service + 'setDTGT',
    del: service + 'delDTGT',
    page: service + 'pageDTGT',
    get: service + 'getDTGT'
  },
  ItemSellingHistory: {
   qry: service + 'qrySIH',
  }
}
