import CustomDatePicker from '@argus/shared-ui/src/components/Inputs/CustomDatePicker'
import { formatDateFromApi, formatDateToApi } from '@argus/shared-domain/src/lib/date-helper'
import { Grid } from '@mui/material'
import { useContext, useEffect, useRef, useState } from 'react'
import * as yup from 'yup'
import FormShell from '@argus/shared-ui/src/components/Shared/FormShell'
import toast from 'react-hot-toast'
import { RequestsContext } from '@argus/shared-providers/src/providers/RequestsContext'
import { useInvalidate } from '@argus/shared-hooks/src/hooks/resource'
import { ResourceIds } from '@argus/shared-domain/src/resources/ResourceIds'
import CustomTextField from '@argus/shared-ui/src/components/Inputs/CustomTextField'
import CustomTextArea from '@argus/shared-ui/src/components/Inputs/CustomTextArea'
import ResourceComboBox from '@argus/shared-ui/src/components/Shared/ResourceComboBox'
import { SystemRepository } from '@argus/repositories/src/repositories/SystemRepository'
import { InventoryRepository } from '@argus/repositories/src/repositories/InventoryRepository'
import { SystemFunction } from '@argus/shared-domain/src/resources/SystemFunction'
import { ResourceLookup } from '@argus/shared-ui/src/components/Shared/ResourceLookup'
import { Grow } from '@argus/shared-ui/src/components/Layouts/Grow'
import { DataGrid } from '@argus/shared-ui/src/components/Shared/DataGrid'
import { VertLayout } from '@argus/shared-ui/src/components/Layouts/VertLayout'
import { Fixed } from '@argus/shared-ui/src/components/Layouts/Fixed'
import CustomNumberField from '@argus/shared-ui/src/components/Inputs/CustomNumberField'
import { SaleRepository } from '@argus/repositories/src/repositories/SaleRepository'
import { useForm } from '@argus/shared-hooks/src/hooks/form'
import { useWindow } from '@argus/shared-providers/src/providers/windows'
import { ControlContext } from '@argus/shared-providers/src/providers/ControlContext'
import {
  getIPR,
  DIRTYFIELD_QTY,
  DIRTYFIELD_BASE_PRICE,
  DIRTYFIELD_UNIT_PRICE,
  DIRTYFIELD_MDAMOUNT,
  DIRTYFIELD_UPO,
  DIRTYFIELD_EXTENDED_PRICE,
  MDTYPE_PCT,
  MDTYPE_AMOUNT
} from '@argus/shared-utils/src/utils/ItemPriceCalculator'
import { getVatCalc } from '@argus/shared-utils/src/utils/VatCalculator'
import { getDiscValues, getFooterTotals, getSubtotal } from '@argus/shared-utils/src/utils/FooterCalculator'
import AddressFilterForm from '@argus/shared-ui/src/components/Shared/AddressFilterForm'
import { useError } from '@argus/shared-providers/src/providers/error'
import { useDocumentType } from '@argus/shared-hooks/src/hooks/documentReferenceBehaviors'
import SalesTrxForm from '@argus/shared-ui/src/components/Shared/SalesTrxForm'
import CustomCheckBox from '@argus/shared-ui/src/components/Inputs/CustomCheckBox'
import TaxDetails from '@argus/shared-ui/src/components/Shared/TaxDetails'
import { createConditionalSchema } from '@argus/shared-domain/src/lib/validation'
import useResourceParams from '@argus/shared-hooks/src/hooks/useResourceParams'
import useSetWindow from '@argus/shared-hooks/src/hooks/useSetWindow'
import AddressForm from '@argus/shared-ui/src/components/Shared/AddressForm'
import { ManufacturingRepository } from '@argus/repositories/src/repositories/ManufacturingRepository'
import ProductionOrderForm from '@argus/shared-ui/src/components/Shared/Forms/ProductionOrderForm'
import { DefaultsContext } from '@argus/shared-providers/src/providers/DefaultsContext'
import SaleTransactionForm from '@argus/shared-ui/src/components/Shared/Forms/SaleTransactionForm'
import { roundTo } from '@argus/shared-domain/src/lib/numberField-helper'
import dayjs from 'dayjs'
import CustomTimePicker from '@argus/shared-ui/src/components/Inputs/CustomTimePicker'
import { FinancialRepository } from '@argus/repositories/src/repositories/FinancialRepository'
import { useComboStore } from '@argus/shared-hooks/src/hooks/useComboStore'

const SalesOrderForm = ({ recordId, currency, window }) => {
  const { getRequest, postRequest } = useContext(RequestsContext)
  const { stack } = useWindow()
  const { stack: stackError } = useError()
  const { platformLabels } = useContext(ControlContext)
  const { systemDefaults, userDefaults } = useContext(DefaultsContext)
  const [cycleButtonState, setCycleButtonState] = useState({ text: '%', value: 2 })
  const [address, setAddress] = useState({})
  const muStoreByRowRef = useRef({})
  const [measurements, setMeasurements] = useState([])
  const [reCal, setReCal] = useState(false)
  const [defaults, setDefaults] = useState({ userDefaultsList: {}, systemDefaultsList: {} })
  const taxDetailsCacheRef = useRef({})
  const { combosStore } = useComboStore(SaleRepository.SalesOrder.pack)

  const { labels, access } = useResourceParams({
    datasetId: ResourceIds.SalesOrder,
    editMode: !!recordId
  })

  useSetWindow({ title: labels.salesOrder, window })

  const allowNoLines = systemDefaults?.list?.find(({ key }) => key === 'allowSalesNoLinesTrx')?.value == 'true'

  const { documentType, maxAccess, changeDT } = useDocumentType({
    functionId: SystemFunction.SalesOrder,
    access: access,
    enabled: !recordId
  })

  async function validateSalesPerson(spId) {
    if (!spId) return null

    const res = await getRequest({
      extension: SaleRepository.SalesPerson.get,
      parameters: `_recordId=${spId}`
    })

    const salesperson = res?.record

    if (!salesperson || salesperson.isInactive) {
      return null
    }

    return spId
  }

  const initialValues = {
    recordId: recordId,
    dtId: null,
    reference: '',
    date: new Date(),
    time: dayjs(),
    dueDate: new Date(),
    expectedDeliveryDate: null,
    plantId: null,
    clientId: '',
    currencyId: parseInt(currency),
    szId: '',
    spId: null,
    siteId: null,
    description: '',
    status: 1,
    releaseStatus: '',
    wip: 1,
    deliveryStatus: 1,
    isVattable: false,
    exWorks: false,
    taxId: '',
    shipAddress: '',
    billAddress: '',
    subtotal: 0,
    miscAmount: 0,
    amount: 0,
    vatAmount: 0,
    tdAmount: 0,
    overdraft: false,
    plId: '',
    ptId: '',
    billToAddressId: '',
    shipToAddressId: '',
    maxDiscount: '',
    currentDiscount: '',
    exRate: 1,
    rateCalcMethod: '',
    tdType: 2,
    tdPct: 0,
    initialTdPct: 0,
    baseAmount: 0,
    volume: 0,
    pieces: 0,
    weight: 0,
    qty: 0,
    serializedAddress: '',
    sourceId: null,
    sourceNo: '',
    items: [
      {
        id: 1,
        orderId: recordId || 0,
        itemId: '',
        sku: '',
        itemName: '',
        seqNo: '',
        siteId: '',
        muId: '',
        qty: 0,
        volume: 0,
        weight: 1,
        msId: 0,
        muQty: 0,
        baseQty: 0,
        mdType: 1,
        basePrice: 0,
        mdValue: 0,
        unitPrice: 0,
        unitCost: 0,
        overheadId: '',
        vatAmount: 0,
        mdAmount: 0,
        onHand: 0,
        upo: 0,
        extendedPrice: 0,
        mdAmountPct: null,
        priceType: 1,
        applyVat: false,
        taxId: '',
        taxDetails: null,
        notes: ''
      }
    ]
  }

  const invalidate = useInvalidate({
    endpointId: SaleRepository.SalesOrder.page
  })

  const conditions = {
    sku: row => row?.sku,
    itemName: row => row?.itemName,
    qty: row => row?.qty > 0
  }

  const { schema, requiredFields } = createConditionalSchema(conditions, allowNoLines, maxAccess, 'items')

  const { formik } = useForm({
    maxAccess,
    behavior: { key: 'dtId', value: documentType?.dtId, fieldBehavior: documentType?.reference },
    conditionSchema: ['items'],
    initialValues,
    validateOnChange: true,
    validationSchema: yup.object({
      date: yup.string().required(),
      currencyId: yup.string().required(),
      clientId: yup.string().required(),
       sourceNo: yup.string().nullable().test( function (value) {
        const { sourceId } = this.parent
        return !(sourceId && !value)
        }
      ),
      items: yup.array().of(schema)
    }),
    onSubmit: async obj => {
      const { items, ...header } = obj

      const payload = {
        header: {
          ...header,
          date: formatDateToApi(header.date),
          time: header.time ? dayjs(header.time).format('HH:mm') : null,
          dueDate: formatDateToApi(header.dueDate),
          expectedDeliveryDate: header.expectedDeliveryDate ? formatDateToApi(header.expectedDeliveryDate) : null,
          miscAmount: header.miscAmount || 0
        },
        items: items
          .filter(row => Object.values(requiredFields)?.every(fn => fn(row)))
          .map(({ physicalProperty, ...row }, index) => ({
            ...row,
            seqNo: index + 1,
            siteId: obj.siteId,
            applyVat: obj.isVattable
          }))
      }

      if (!obj.rateCalcMethod) delete payload.header.rateCalcMethod

      if (obj.serializedAddress) {
        const addressRes = await postRequest({
          extension: SaleRepository.Address.set,
          record: JSON.stringify({ clientId: obj.clientId, address })
        })
        payload.header.shipToAddressId = addressRes.recordId
      }

      const soRes = await postRequest({
        extension: SaleRepository.SalesOrder.set2,
        record: JSON.stringify(payload)
      })

      toast.success(editMode ? platformLabels.Edited : platformLabels.Added)
      await refetchForm(soRes.recordId)

      invalidate()
    }
  })

  const editMode = !!formik.values.recordId
  const isClosed = formik.values.wip === 2
  const isReleased = formik.values.status == 4

  function getFilteredMU(msId) {
    if (!msId) return []

    return measurements?.filter(item => item.msId === msId) || []
  }

  const iconKey = ({ value, data }) => {
    const mdType = value?.mdType || data?.mdType

    return mdType === MDTYPE_PCT ? '%' : '123'
  }

  function checkMinMaxAmount(amount, type, modType) {
    let currentAmount = amount || 0

    if (type === modType) {
      if (currentAmount < 0 || currentAmount > 100) currentAmount = 0
    } else {
      if (currentAmount < 0) currentAmount = 0
    }

    return currentAmount
  }

  const onCondition = row => {
    if (row.itemId && row.taxId) {
      return {
        imgSrc: '/images/buttonsIcons/tax-icon.png',
        hidden: false
      }
    } else {
      return {
        imgSrc: '',
        hidden: true
      }
    }
  }

  const saTrxCondition = row => {
    return {
      disabled: !row.itemId
    }
  }

  async function getOnHand(rowValues) {
    if (!rowValues?.itemId || !rowValues.siteId) return 0

    const res = await getRequest({
      extension: InventoryRepository.Availability.get,
      parameters: `_itemId=${rowValues.itemId}&_seqNo=0&_siteId=${rowValues.siteId}`
    })
    
    return res?.record?.onhand || 0
  }

  async function getMeasurementObject(msId) {
    const res = await getRequest({
      extension: InventoryRepository.Measurement.get,
      parameters: `_recordId=${msId}`
    })

    return res?.record
  }

  const columns = [
    {
      component: 'resourcelookup',
      label: labels.sku,
      name: 'sku',
      flex: 2,
      props: {
        endpointId: InventoryRepository.Item.snapshot6,
        parameters: { _categoryId: 0, _msId: 0, _startAt: 0, _size: 1000 },
        displayField: 'sku',
        valueField: 'sku',
        mapping: [
          { from: 'recordId', to: 'itemId' },
          { from: 'sku', to: 'sku' },
          { from: 'name', to: 'itemName' },
          { from: 'msId', to: 'msId' },
          { from: 'isInactive', to: 'isInactive' }
        ],
        columnsInDropDown: [
          { key: 'sku', value: 'SKU' },
          { key: 'name', value: 'Item Name' }
        ],
        displayFieldWidth: 5
      },
      async onChange({ row: { update, newRow } }) {
        delete muStoreByRowRef.current[newRow.id]

        if (!newRow.itemId) {
          return
        }
        if (newRow.isInactive) {
          update({
            ...initialValues.items[0],
            id: newRow.id
          })

          stackError({
            message: labels.inactiveItem
          })

          return
        }
        const itemPhysProp = await getItemPhysProp(newRow.itemId)
        const itemInfo = await getItem(newRow.itemId)
        const defaultMu = measurements?.filter(item => item.recordId === itemInfo?.defSaleMUId)?.[0]
        const measurementSchedule = await getMeasurementObject(itemInfo?.msId)

        const ItemConvertPrice = await getItemConvertPrice(newRow.itemId, update, defaultMu?.recordId || 0)
        let rowTax = null
        let rowTaxDetails = null

        if (!formik.values.taxId) {
          if (itemInfo.taxId) {
            const taxDetailsResponse = await getTaxDetails(itemInfo.taxId)

            const details = taxDetailsResponse.map(item => ({
              taxId: itemInfo.taxId,
              taxCodeId: item.taxCodeId,
              taxBase: item.taxBase,
              amount: item.amount
            }))
            rowTax = itemInfo.taxId
            rowTaxDetails = details
          }
        } else {
          const taxDetailsResponse = await getTaxDetails(formik.values.taxId)

          const details = taxDetailsResponse.map(item => ({
            taxId: formik.values.taxId,
            taxCodeId: item.taxCodeId,
            taxBase: item.taxBase,
            amount: item.amount
          }))
          rowTax = formik.values.taxId
          rowTaxDetails = details
        }
        update({
          volume: itemPhysProp?.volume || 0,
          weight: itemPhysProp?.weight || 0,
          vatAmount: itemInfo?.vatPct || 0,
          basePrice: ItemConvertPrice?.basePrice || 0,
          unitPrice: ItemConvertPrice?.unitPrice || 0,
          upo: ItemConvertPrice?.upo || 0,
          priceType: ItemConvertPrice?.priceType || 1,
          mdAmount: formik.values.initialTdPct || 0,
          qty: 0,
          msId: itemInfo?.msId,
          muRef: defaultMu?.reference || '',
          muId: defaultMu?.recordId || null,
          muQty: defaultMu?.qty || 0,
          decimals: measurementSchedule?.decimals,
          extendedPrice: 0,
          mdValue: 0,
          taxId: rowTax,
          taxDetails: rowTaxDetails || null,
          mdType: 1,
          onHand: await getOnHand({ itemId: newRow?.itemId, siteId: formik?.values?.siteId }),
          siteId: formik?.values?.siteId,
          siteRef: await getSiteRef(formik?.values?.siteId)
        })
      }
    },
    {
      component: 'textfield',
      label: labels.itemName,
      name: 'itemName',
      flex: 3,
      props: {
        readOnly: true
      }
    },
    {
      component: 'resourcecombobox',
      label: labels.site,
      name: 'siteRef',
      props: {
        endpointId: InventoryRepository.Site.qry,
        displayField: 'reference',
        valueField: 'recordId',
        mapping: [
          { from: 'recordId', to: 'siteId' },
          { from: 'reference', to: 'siteRef' },
          { from: 'name', to: 'siteName' }
        ],
        columnsInDropDown: [
          { key: 'reference', value: 'Reference' },
          { key: 'name', value: 'Name' }
        ],
        displayFieldWidth: 3
      },
      async onChange({ row: { update, newRow } }) {
        if (!newRow.siteId) {
          update({ onHand: 0 })

          return
        }
        const currentOnHand = await getOnHand(newRow)
        update({ onHand: currentOnHand })
      }
    },
    {
      component: 'resourcecombobox',
      label: labels.measurementUnit,
      name: 'muRef',
      props: {
        displayField: 'reference',
        valueField: 'recordId',
        mapping: [
          { from: 'reference', to: 'muRef' },
          { from: 'qty', to: 'muQty' },
          { from: 'recordId', to: 'muId' }
        ]
      },
      async onChange({ row: { update, newRow } }) {
        if (!newRow?.muId) {
          update({ baseQty: 0 })
        }

        const muList = muStoreByRowRef.current[newRow.id] ?? getFilteredMU(newRow?.msId)
        const filteredItems = muList.find(item => item.recordId === newRow?.muId)
        const muQty = newRow?.muQty ?? filteredItems?.qty
        const ItemConvertPrice = await getItemConvertPrice(newRow?.itemId, '', newRow?.muId)

        const data = getItemPriceRow(
          {
            ...newRow,
            baseQty: newRow?.qty * muQty || 0,
            basePrice: ItemConvertPrice?.basePrice || 0,
            unitPrice: ItemConvertPrice?.unitPrice || 0,
            upo: ItemConvertPrice?.upo || 0,
            priceType: ItemConvertPrice?.priceType || 1
          },
          DIRTYFIELD_QTY
        )
        update(data)
      },
      propsReducer({ row, props }) {
        return {
          ...props,
          store: muStoreByRowRef.current[row.id] ?? getFilteredMU(row?.msId),
          onRefreshed: list => {
            muStoreByRowRef.current[row.id] = list
          },
          ...(row?.msId && {
            endpointId: InventoryRepository.MeasurementUnit.qry,
            parameters: `_msId=${row.msId}`
          })
        }
      }
    },
    {
      component: 'numberfield',
      label: labels.onHand,
      name: 'onHand',
      props: {
        decimalScale: 2,
        readOnly: true
      }
    },
    {
      component: 'numberfield',
      label: labels.quantity,
      name: 'qty',
      updateOn: 'blur',
      props: {
        onCondition: row => {
          return {
            decimalScale: row?.decimals
          }
        }
      },
      async onChange({ row: { update, newRow } }) {
        const muList = muStoreByRowRef.current[newRow.id] ?? getFilteredMU(newRow?.msId)
        const filteredItems = muList.find(item => item.recordId === newRow?.muId)
        const muQty = newRow?.muQty ?? filteredItems?.qty

        const data = getItemPriceRow(newRow, DIRTYFIELD_QTY)
        update({ ...data, baseQty: newRow?.qty * muQty })
      }
    },
    {
      component: 'numberfield',
      label: labels.pcs,
      name: 'pieces',
      props: {
        decimalScale: 2,
        readOnly: true
      }
    },
    {
      component: 'numberfield',
      label: labels.volume,
      name: 'volume',
      props: {
        decimalScale: 3,
        readOnly: true
      }
    },
    {
      component: 'numberfield',
      label: labels.weight,
      name: 'weight',
      props: {
        decimalScale: 2,
        readOnly: true
      }
    },
    {
      component: 'numberfield',
      label: labels.baseprice,
      name: 'basePrice',
      updateOn: 'blur',
      props: {
        decimalScale: 5
      },
      async onChange({ row: { update, newRow } }) {
        const data = getItemPriceRow(newRow, DIRTYFIELD_BASE_PRICE)
        update(data)
      }
    },
    {
      component: 'numberfield',
      label: labels.unitPrice,
      name: 'unitPrice',
      updateOn: 'blur',
      props: {
        decimalScale: 5
      },
      async onChange({ row: { update, newRow } }) {
        const data = getItemPriceRow(newRow, DIRTYFIELD_UNIT_PRICE)
        update(data)
      }
    },
    {
      component: 'numberfield',
      label: labels.upo,
      name: 'upo',
      updateOn: 'blur',
      props: {
        decimalScale: 2
      },
      async onChange({ row: { update, newRow } }) {
        const data = getItemPriceRow(newRow, DIRTYFIELD_UPO)
        update(data)
      }
    },
    {
      component: 'numberfield',
      label: labels.VAT,
      name: 'vatAmount',
      props: {
        decimalScale: 2,
        readOnly: true
      }
    },
    {
      component: 'button',
      name: 'taxDetailsButton',
      props: {
        onCondition
      },
      label: labels.tax,
      onClick: (e, row) => {
        stack({
          Component: TaxDetails,
          props: {
            taxId: row?.taxId,
            obj: row
          }
        })
      }
    },
    {
      component: 'numberfield',
      label: labels.markdown,
      name: 'mdAmount',
      updateOn: 'blur',
      flex: 2,
      props: {
        decimalScale: 2,
        ShowDiscountIcons: true,
        iconsClicked: handleIconClick,
        type: 'numeric',
        iconKey
      },
      async onChange({ row: { update, newRow } }) {
        const data = getItemPriceRow(newRow, DIRTYFIELD_MDAMOUNT)
        update(data)

        checkMdAmountPct(newRow, update)
      }
    },
    {
      component: 'button',
      name: 'saTrx',
      label: labels.salesTrx,
      props: {
        onCondition: saTrxCondition
      },
      onClick: (e, row, update, newRow) => {
        stack({
          Component: SalesTrxForm,
          props: {
            recordId: 0,
            functionId: SystemFunction.SalesInvoice,
            itemId: row?.itemId,
            clientId: formik?.values?.clientId
          }
        })
      }
    },
    {
      component: 'numberfield',
      label: labels.extendedprice,
      name: 'extendedPrice',
      updateOn: 'blur',
      props: {
        decimalScale: 2
      },
      async onChange({ row: { update, newRow } }) {
        const data = getItemPriceRow(newRow, DIRTYFIELD_EXTENDED_PRICE)
        update(data)
      }
    },
    {
      component: 'textfield',
      label: labels.notes,
      name: 'notes',
      flex: 2
    }
  ]

  async function handleIconClick({ updateRow, value, data }) {
    const mdt = value?.mdType || data?.mdType

    let mdType = mdt === MDTYPE_PCT ? MDTYPE_AMOUNT : MDTYPE_PCT

    const currentMdAmount = checkMinMaxAmount(value?.mdAmount, mdType, MDTYPE_PCT)

    const newRow = {
      mdAmount: currentMdAmount,
      mdAmountPct: mdType,
      mdType: mdType
    }

    updateRow({ id: data.id, changes: newRow, commitOnBlur: true })
  }

  async function onClose() {
    const { items, ...header } = formik.values
    
    const res = await postRequest({
      extension: SaleRepository.SalesOrder.close,
      record: JSON.stringify({
        ...header,
        time: header.time ? dayjs(header.time).format('HH:mm') : null,
        date: formatDateToApi(header.date),
        dueDate: header.dueDate ? formatDateToApi(header.dueDate) : null,
        expectedDeliveryDate: header.expectedDeliveryDate
          ? formatDateToApi(header.expectedDeliveryDate)
          : null
      })
    })
    toast.success(platformLabels.Closed)
    invalidate()
    await refetchForm(res.recordId)
  }

  async function onReopen() {
    const { items, ...header } = formik.values

    const res = await postRequest({
      extension: SaleRepository.SalesOrder.reopen,
      record: JSON.stringify({
        ...header,
        time: header.time ? dayjs(header.time).format('HH:mm') : null,
        date: formatDateToApi(header.date),
        dueDate: header.dueDate ? formatDateToApi(header.dueDate) : null,
        expectedDeliveryDate: header.expectedDeliveryDate
          ? formatDateToApi(header.expectedDeliveryDate)
          : null
      })
    })

    toast.success(platformLabels.Reopened)
    invalidate()
    await refetchForm(res.recordId)
  }

  async function onCancel() {
    const { items, ...header } = formik.values
    
    const res = await postRequest({
      extension: SaleRepository.SalesOrder.cancel,
      record: JSON.stringify({
        ...header,
        time: header.time ? dayjs(header.time).format('HH:mm') : null,
        date: formatDateToApi(header.date),
        dueDate: header.dueDate ? formatDateToApi(header.dueDate) : null,
        expectedDeliveryDate: header.expectedDeliveryDate
          ? formatDateToApi(header.expectedDeliveryDate)
          : null
      })
    })

    toast.success(platformLabels.Cancel)
    invalidate()
    await refetchForm(res.recordId)
  }

  async function toInvoice() {
    const { items, ...header } = formik.values

    const res = await postRequest({
      extension: SaleRepository.SalesOrder.postToInvoice,
      record: JSON.stringify({
        ...header,
        time: header.time ? dayjs(header.time).format('HH:mm') : null,
        date: formatDateToApi(header.date),
        dueDate: header.dueDate ? formatDateToApi(header.dueDate) : null,
        expectedDeliveryDate: header.expectedDeliveryDate
          ? formatDateToApi(header.expectedDeliveryDate)
          : null
      })
    })

    toast.success(platformLabels.Invoice)
    invalidate()
    window.close()

    stack({
      Component: SaleTransactionForm,
      props: {
        recordId: res.recordId,
        functionId: SystemFunction.SalesInvoice,
        getResourceId: () => ResourceIds.SalesInvoice
      }
    })
  }


  async function generateProdOrder() {
    const res = await postRequest({
      extension: ManufacturingRepository.ProductionOrderFromSaleOrder.gen,
      record: JSON.stringify({ soId: formik.values.recordId })
    })

    stack({
      Component: ProductionOrderForm,
      props: {
        recordId: res.recordId
      }
    })
    toast.success(platformLabels.Generated)
  }

  const actions = [
    {
      key: 'RecordRemarks',
      condition: true,
      onClick: 'onRecordRemarks',
      disabled: !editMode
    },
    {
      key: 'Approval',
      condition: true,
      onClick: 'onApproval',
      disabled: !isClosed
    },
    {
      key: 'Close',
      condition: !isClosed,
      onClick: onClose,
      disabled: isClosed || !editMode
    },
    {
      key: 'Reopen',
      condition: isClosed,
      onClick: onReopen,
      disabled: !(isClosed && (formik.values.deliveryStatus == 1 || formik.values.deliveryStatus == 5))
    },
    {
      key: 'Terminate',
      condition: true,
      onClick: onCancel,
      disabled: !((formik.values.deliveryStatus == 2 || formik.values.deliveryStatus == 1) && formik.values.status == 4)
    },
    {
      key: 'Invoice',
      condition: true,
      onClick: toInvoice,
      disabled: !isReleased
    },
    {
      key: 'generateProdOrder',
      condition: true,
      onClick: generateProdOrder,
      disabled: !(formik.values.deliveryStatus === 1 && formik.values.status !== 3 && isClosed)
    }
  ]

  async function refetchForm(soId) {
    if (!soId) return

    muStoreByRowRef.current = {}
    const { header, items } = await getSalesOrder(soId)
    const client = await getClient(header?.clientId)
    const shipAdd = await getAddress(header?.shipToAddressId)
    const billAdd = await getAddress(header?.billToAddressId)

    header?.tdType == 1 || header?.tdType == null
      ? setCycleButtonState({ text: '123', value: 1 })
      : setCycleButtonState({ text: '%', value: 2 })

    const taxDetailsMap = header?.isVattable
      ? taxDetailsCacheRef.current
      : {}
    const modifiedList =
      items?.length != 0
        ? await Promise.all(
            items?.map(async (item, index) => {
              const itemInfo = await getItem(item?.itemId)

              return {
                ...item,
                id: index + 1,
                basePrice: item.basePrice,
                unitPrice: item.unitPrice,
                upo: item.upo,
                vatAmount: item.vatAmount,
                extendedPrice: item.extendedPrice,
                msId: itemInfo?.msId || item.msId,
                taxDetails: taxDetailsMap?.[item?.taxId] || null
              }
            })
          )
        : initialValues.items

    formik.resetForm({
      values: {
        ...header,
        time: header?.time ? dayjs(header.time, 'HH:mm') : null,
        currentDiscount:
          header?.tdType == 1 || header?.tdType == null
            ? header?.tdAmount
            : header?.tdPct,
        amount: Number(header?.amount),
        shipAddress: shipAdd,
        billAddress: billAdd,
        tdPct: header?.tdPct || 0,
        initialTdPct: client?.record?.tdPct || 0,
        items: modifiedList
      }
    })
  }

  async function getSalesOrder(soId) {
    const res = await getRequest({
      extension: SaleRepository.SalesOrder.get2,
      parameters: `_recordId=${soId}`
    })

    res.record.header.date = formatDateFromApi(res?.record?.header?.date)
    res.record.header.expectedDeliveryDate = formatDateFromApi(res?.record?.header?.expectedDeliveryDate)

    return res.record
  }

  async function getAddress(addressId) {
    if (!addressId) return

    const res = await getRequest({
      extension: SystemRepository.Address.format,
      parameters: `_addressId=${addressId}`
    })
    return res?.record?.formattedAddress.replace(/(\r\n|\r|\n)+/g, '\r\n')
  }

  const getClient = async clientId => {
    if (!clientId) return

    return await getRequest({
      extension: SaleRepository.Client.get,
      parameters: `_recordId=${clientId}`
    })
  }
  async function fillClientData(clientId) {
    if (!clientId) return

    const res = await getClient(clientId)
    formik.setFieldValue('currencyId', res?.record?.currencyId)
    const validSpId = await validateSalesPerson(res?.record?.spId || formik.values.spId)
    formik.setFieldValue('spId', validSpId)

    formik.setFieldValue('ptId', res?.record?.ptId)
    formik.setFieldValue('plId', res?.record?.plId || defaults.systemDefaultsList.plId || 0)
    formik.setFieldValue('szId', res?.record?.szId)
    formik.setFieldValue('shipToAddressId', res?.record?.shipAddressId || null)
    formik.setFieldValue('billToAddressId', res?.record?.billAddressId || null)
    const shipAdd = await getAddress(res?.record?.shipAddressId)
    const billAdd = await getAddress(res?.record?.billAddressId)
    formik.setFieldValue('shipAddress', shipAdd || '')
    formik.setFieldValue('billAddress', billAdd || '')
  }
  async function getItemPhysProp(itemId) {
    const res = await getRequest({
      extension: InventoryRepository.ItemPhysProp.get,
      parameters: `_itemId=${itemId}`
    })

    return res?.record
  }

  async function getItem(itemId) {
    const res = await getRequest({
      extension: InventoryRepository.Item.get,
      parameters: `_recordId=${itemId}`
    })

    return res?.record
  }

  async function getTaxDetails(taxId) {
    if (!taxId) return []

    if (taxDetailsCacheRef.current[taxId]) {
      return taxDetailsCacheRef.current[taxId]
    }

    return []
  }

  async function getItemConvertPrice(itemId, update, muId) {
    if (!formik.values.currencyId) {
      update({
        itemId: null,
        itemName: null,
        sku: null
      })

      stackError({
        message: labels.noCurrency
      })

      return
    }

    const res = await getRequest({
      extension: SaleRepository.ItemConvertPrice.get,
      parameters: `_itemId=${itemId}&_clientId=${formik.values.clientId}&_currencyId=${
        formik.values.currencyId
      }&_plId=${formik.values.plId}&_muId=${muId || 0}`
    })

    return res?.record
  }

  const handleButtonClick = () => {
    setReCal(true)
    let currentTdAmount
    let currentPctAmount
    let currentDiscountAmount
    if (cycleButtonState.value == 1) {
      currentPctAmount =
        formik.values.currentDiscount < 0 || formik.values.currentDiscount > 100 ? 0 : formik.values.currentDiscount
      currentTdAmount = (currentPctAmount * subtotal) / 100
      currentDiscountAmount = currentPctAmount

      formik.setFieldValue('tdAmount', currentTdAmount)
      formik.setFieldValue('tdPct', currentPctAmount)
      formik.setFieldValue('currentDiscount', currentPctAmount)
    } else {
      currentTdAmount =
        formik.values.currentDiscount < 0 || subtotal < formik.values.currentDiscount
          ? 0
          : formik.values.currentDiscount
      currentPctAmount = (currentTdAmount / subtotal) * 100
      currentDiscountAmount = currentTdAmount
      formik.setFieldValue('tdPct', currentPctAmount)
      formik.setFieldValue('tdAmount', currentTdAmount)
      formik.setFieldValue('currentDiscount', currentTdAmount)
    }
    setCycleButtonState(prevState => {
      const newState = prevState.text === '%' ? { text: '123', value: 1 } : { text: '%', value: 2 }
      formik.setFieldValue('tdType', newState.value)
      recalcGridVat(newState.value, currentPctAmount, currentTdAmount, currentDiscountAmount)

      return newState
    })
  }
  function getItemPriceRow(newRow, dirtyField, iconClicked) {
    !reCal && setReCal(true)

    const mdAmount = checkMinMaxAmount(newRow?.mdAmount, newRow?.mdType, MDTYPE_PCT)

    const itemPriceRow = getIPR({
      priceType: newRow?.priceType || 0,
      basePrice: newRow?.basePrice || 0,
      volume: newRow?.volume || 0,
      weight: newRow?.weight,
      unitPrice: newRow?.unitPrice || 0,
      upo: newRow?.upo || 0,
      qty: newRow?.qty,
      extendedPrice: newRow?.extendedPrice,
      mdAmount: mdAmount,
      mdType: newRow?.mdType,
      baseLaborPrice: 0,
      totalWeightPerG: 0,
      mdValue: newRow?.mdValue,
      tdPct: formik?.values?.tdPct || 0,
      dirtyField: dirtyField
    })

    const vatCalcRow = getVatCalc({
      priceType: itemPriceRow?.priceType,
      basePrice: itemPriceRow?.basePrice,
      qty: itemPriceRow?.qty,
      weight: itemPriceRow?.weight,
      extendedPrice: itemPriceRow?.extendedPrice,
      baseLaborPrice: itemPriceRow?.baseLaborPrice,
      vatAmount: itemPriceRow?.vatAmount || 0,
      tdPct: formik?.values?.tdPct || 0,
      taxDetails: formik.values.isVattable ? newRow.taxDetails : null
    })

    let commonData = {
      ...newRow,
      id: newRow?.id,
      qty: itemPriceRow?.qty,
      volume: itemPriceRow?.volume,
      weight: itemPriceRow?.weight,
      basePrice: itemPriceRow?.basePrice,
      unitPrice: itemPriceRow?.unitPrice,
      extendedPrice: itemPriceRow?.extendedPrice,
      upo: itemPriceRow?.upo,
      mdValue: roundTo(itemPriceRow?.mdValue || 0, 3), 
      mdType: itemPriceRow?.mdType,
      mdAmount: roundTo(itemPriceRow?.mdAmount || 0),
      vatAmount: vatCalcRow?.vatAmount
    }

    return iconClicked ? { changes: commonData } : commonData
  }

  const parsedItemsArray = formik.values.items
    ?.filter(item => item.itemId !== undefined)
    .map(item => ({
      ...item,
      basePrice: item.basePrice || 0,
      unitPrice: item.unitPrice || 0,
      upo: item.upo || 0,
      vatAmount: item.vatAmount || 0,
      weight: item.weight || 0,
      volume: item.volume || 0,
      extendedPrice: item.extendedPrice || 0
    }))

  const subTotal = getSubtotal(parsedItemsArray)

  const miscValue = formik.values.miscAmount == 0 ? 0 : formik.values.miscAmount

  const _footerSummary = getFooterTotals(parsedItemsArray, {
    totalQty: 0,
    totalWeight: 0,
    totalVolume: 0,
    totalUpo: 0,
    sumVat: 0,
    sumExtended: subTotal,
    tdAmount: formik.values.tdAmount,
    net: 0,
    miscAmount: miscValue
  })

  const totalQty = reCal ? _footerSummary?.totalQty : formik.values?.qty || 0
  const amount = reCal ? _footerSummary?.net : formik.values?.amount || 0
  const totalVolume = reCal ? _footerSummary?.totalVolume : formik.values?.volume || 0
  const totalWeight = reCal ? _footerSummary?.totalWeight : formik.values?.weight || 0
  const subtotal = reCal ? subTotal : formik.values?.subtotal || 0
  const vatAmount = reCal ? _footerSummary?.sumVat : formik.values?.vatAmount || 0

  function checkDiscount(typeChange, tdPct, tdAmount, currentDiscount) {
    const _discountObj = getDiscValues({
      tdAmount: currentDiscount,
      tdPlain: typeChange == 1,
      tdPct: typeChange == 2,
      tdType: typeChange,
      subtotal: subtotal,
      currentDiscount: currentDiscount,
      hiddenTdPct: tdPct,
      hiddenTdAmount: tdAmount,
      typeChange: typeChange
    })

    formik.setFieldValue('tdAmount', _discountObj?.hiddenTdAmount ? _discountObj?.hiddenTdAmount : 0)
    formik.setFieldValue('tdType', _discountObj?.tdType)
    formik.setFieldValue('currentDiscount', _discountObj?.currentDiscount || 0)
    formik.setFieldValue('tdPct', _discountObj?.hiddenTdPct || 0)

    return _discountObj?.hiddenTdPct || 0
  }

  function recalcNewVat(tdPct) {
    formik.values.items.map((item, index) => {
      const vatCalcRow = getVatCalc({
        priceType: item?.priceType,
        basePrice: item?.basePrice,
        qty: item?.qty,
        weight: item?.weight,
        extendedPrice: item?.extendedPrice,
        baseLaborPrice: item?.baseLaborPrice,
        vatAmount: item?.vatAmount,
        tdPct: tdPct,
        taxDetails: formik.values.isVattable ? item.taxDetails : null
      })
      formik.setFieldValue(`items[${index}].vatAmount`, vatCalcRow?.vatAmount)
    })
  }

  function recalcGridVat(typeChange, tdPct, tdAmount, currentDiscount) {
    const currentHiddenTdPct = checkDiscount(typeChange, tdPct, tdAmount, currentDiscount)
    recalcNewVat(currentHiddenTdPct)
  }

  function ShowMdValueErrorMessage(clientMaxDiscount, rowData, update) {
    if (rowData.mdAmount > clientMaxDiscount) {
      formik.setFieldValue('mdAmount', clientMaxDiscount)
      rowData.mdAmount = clientMaxDiscount
      const data = getItemPriceRow(rowData, DIRTYFIELD_MDAMOUNT)
      update(data)

      stackError({
        message: labels.clientMaxPctDiscount + ' ' + clientMaxDiscount + '%'
      })
    }
  }

  function ShowMdAmountErrorMessage(actualDiscountAmount, clientMaxDiscountValue, rowData, update) {
    if (actualDiscountAmount > clientMaxDiscountValue) {
      formik.setFieldValue('mdType', 2)
      formik.setFieldValue('mdAmount', clientMaxDiscountValue)
      rowData.mdType = 2
      rowData.mdAmount = clientMaxDiscountValue
      const data = getItemPriceRow(rowData, DIRTYFIELD_MDAMOUNT)
      update(data)
      stackError({
        message: labels.clientMaxDiscount + ' ' + clientMaxDiscountValue
      })
    }
  }

  function checkMdAmountPct(rowData, update) {
    const maxClientAmountDiscount = Number(rowData.unitPrice) * (formik.values.maxDiscount / 100)
    if (!formik.values.maxDiscount) return
    if (rowData.mdType == 1) {
      if (rowData.mdAmount > formik.values.maxDiscount) {
        ShowMdValueErrorMessage(formik.values.maxDiscount, rowData, update)

        return false
      }
    } else {
      if (rowData.mdAmount > maxClientAmountDiscount) {
        ShowMdAmountErrorMessage(rowData.mdAmount, maxClientAmountDiscount, rowData, update)

        return false
      }
    }
  }

  function setAddressValues(obj) {
    Object.entries(obj).forEach(([key, value]) => {
      formik.setFieldValue(key, value)
    })
  }
  function openAddressFilterForm(clickShip, clickBill) {
    stack({
      Component: AddressFilterForm,
      props: {
        maxAccess,
        labels,
        shipment: clickShip,
        bill: clickBill,
        checkedAddressId: clickShip ? formik.values?.shipToAddressId : formik.values?.billToAddressId,
        form: formik.values,
        handleAddressValues: setAddressValues
      }
    })
  }
  function openAddressForm() {
    stack({
      Component: AddressForm,
      props: {
        address: address,
        setAddress: setAddress,
        isCleared: false,
        datasetId: ResourceIds.ADDSalesOrder
      }
    })
  }

  const fillTaxAndMeasurements = async () => {
    const res = await getRequest({
      extension: SaleRepository.SalesOrder.pack,
      parameters: ``
    })

    const taxMap = (res?.record?.taxDetails || []).reduce((acc, td) => {
      if (!acc[td.taxId]) acc[td.taxId] = []
      acc[td.taxId].push(td)
      return acc
    }, {})

    taxDetailsCacheRef.current = taxMap 

    return res?.record?.measurementUnits || []
  }

  async function getSiteRef(siteId) {
    if (!siteId) return

    const res = await getRequest({
      extension: InventoryRepository.Site.get,
      parameters: `_recordId=${siteId}`
    })

    return res?.record?.reference
  }
  async function getDefaultData() {
    const systemKeys = ['siteId', 'salesTD', 'plId']
    const userKeys = ['plantId', 'siteId', 'spId']

    const systemObject = (systemDefaults?.list || []).reduce((acc, { key, value }) => {
      if (systemKeys.includes(key)) {
        acc[key] = value === 'True' || value === 'False' ? value : value ? parseInt(value) : null
      }

      return acc
    }, {})

    const userObject = (userDefaults?.list || []).reduce((acc, { key, value }) => {
      if (userKeys.includes(key)) {
        acc[key] = value ? parseInt(value) : null
      }

      return acc
    }, {})
    setDefaults(prevDefaults => ({
      ...prevDefaults,
      userDefaultsList: userObject,
      systemDefaultsList: systemObject
    }))

    return { userDefaultsList: userObject, systemDefaultsList: systemObject }
  }

  async function onChangeDT(dtId) {
    if (!dtId) return

    const res = await getRequest({
      extension: SaleRepository.DocumentTypeDefault.get,
      parameters: `_dtId=${dtId}`
    })

    const validSpId = await validateSalesPerson(res?.record?.spId || defaults.userDefaultsList.spId)
    formik.setFieldValue('spId', validSpId)

    formik.setFieldValue('plantId', res?.record?.plantId || defaults.userDefaultsList.plantId || null)
  }
  useEffect(() => {
    let shipAdd = ''
    const { name, street1, street2, city, phone, phone2, email1 } = address
    if (name || street1 || street2 || city || phone || phone2 || email1) {
      shipAdd = `${name || ''}\n${street1 || ''}\n${street2 || ''}\n${city || ''}\n${phone || ''}\n${phone2 || ''}\n${
        email1 || ''
      }`
    }
    formik.setFieldValue('shipAddress', shipAdd)
    formik.setFieldValue('serializedAddress', shipAdd)
  }, [address])

  useEffect(() => {
    formik.setFieldValue('qty', Number(totalQty))
    formik.setFieldValue('amount', Number(amount))
    formik.setFieldValue('volume', roundTo(totalVolume, 3))
    formik.setFieldValue('weight', roundTo(totalWeight))
    formik.setFieldValue('subtotal', Number(subtotal))
    formik.setFieldValue('vatAmount', Number(vatAmount))
  }, [totalQty, amount, totalVolume, totalWeight, subtotal, vatAmount])

  useEffect(() => {
    if (reCal) {
      let currentTdAmount = (formik.values.tdPct * subtotal) / 100
      recalcGridVat(formik.values.tdType, formik.values.tdPct, currentTdAmount, formik.values.currentDiscount)
    }
  }, [subtotal])

  useEffect(() => {
    if (formik.values?.dtId & !recordId) onChangeDT(formik.values?.dtId)
  }, [formik.values?.dtId])

  useEffect(() => {
    ;(async function () {
      const muList = await fillTaxAndMeasurements()
      setMeasurements(muList)
      const defaultValues = await getDefaultData()
      if (recordId) {
        refetchForm(recordId)
      } else {
        const defaultSalesTD = defaultValues.systemDefaultsList.salesTD
        if (defaultSalesTD) {
          setCycleButtonState({ text: '%', value: 2 })
          formik.setFieldValue('tdType', 2)
        } else {
          setCycleButtonState({ text: '123', value: 1 })
          formik.setFieldValue('tdType', 1)
        }
        const userDefaultSite = defaultValues.userDefaultsList.siteId
        const userDefaultSASite = defaultValues.systemDefaultsList.siteId
        const siteId = userDefaultSite ? userDefaultSite : userDefaultSASite
        const plant = defaultValues.userDefaultsList.plantId
        const salesPerson = defaultValues.userDefaultsList.spId
        const validSpId = await validateSalesPerson(parseInt(salesPerson))
        formik.setFieldValue('siteId', siteId)
        formik.setFieldValue('spId', validSpId)
        formik.setFieldValue('plantId', parseInt(plant))
      }
    })()
  }, [])

  async function previewBtnClicked() {
    const data = { printStatus: 2, recordId: formik.values.recordId }

    await postRequest({
      extension: SaleRepository.PrintedSA.printed,
      record: JSON.stringify(data)
    })

    invalidate()
  }

  return (
    <FormShell
      resourceId={ResourceIds.SalesOrder}
      functionId={SystemFunction.SalesOrder}
      form={formik}
      maxAccess={maxAccess}
      previewReport={editMode}
      previewBtnClicked={previewBtnClicked}
      isClosed={isClosed}
      actions={actions}
      editMode={editMode}
      disabledSubmit={isClosed && !editMode}
      disabledSavedClear={isClosed && !editMode}
      isWorkFlow={true}
    >
      <VertLayout>
        <Fixed>
          <Grid container spacing={2}>
            <Grid item xs={8}>
              <Grid container spacing={2}>
                <Grid item xs={4}>
                  <ResourceComboBox
                    endpointId={SystemRepository.DocumentType.qry}
                    parameters={`_dgId=${SystemFunction.SalesOrder}&_startAt=0&_pageSize=1000`}
                    filter={!editMode ? item => item.activeStatus === 1 : undefined}
                    store={combosStore?.documentTypes}
                    name='dtId'
                    label={labels.documentType}
                    columnsInDropDown={[
                      { key: 'reference', value: 'Reference' },
                      { key: 'name', value: 'Name' }
                    ]}
                    readOnly={editMode}
                    valueField='recordId'
                    displayField={['reference', 'name']}
                    values={formik.values}
                    maxAccess={maxAccess}
                    onChange={(_, newValue) => {
                      changeDT(newValue)
                      formik.setFieldValue('dtId', newValue?.recordId || null)
                    }}
                    error={formik.touched.dtId && Boolean(formik.errors.dtId)}
                  />
                </Grid>
                <Grid item xs={5}>
                  <ResourceComboBox
                    endpointId={SaleRepository.SalesPerson.qry}
                    filter={!editMode ? item => !item.isInactive : undefined}
                    store={combosStore?.salesPeople}
                    name='spId'
                    label={labels.salesPerson}
                    columnsInDropDown={[
                      { key: 'spRef', value: 'Reference' },
                      { key: 'name', value: 'Name' }
                    ]}
                    readOnly={isClosed}
                    valueField='recordId'
                    displayField='name'
                    values={formik.values}
                    displayFieldWidth={1.5}
                    maxAccess={maxAccess}
                    onChange={(_, newValue) => {
                      formik.setFieldValue('spId', newValue ? newValue.recordId : null)
                    }}
                    error={formik.touched.spId && Boolean(formik.errors.spId)}
                  />
                </Grid>
                <Grid item xs={3}>
                  <ResourceComboBox
                    endpointId={SystemRepository.Currency.qry}
                    store={combosStore?.currencies}
                    name='currencyId'
                    label={labels.currency}
                    valueField='recordId'
                    displayField={['reference', 'name']}
                    columnsInDropDown={[
                      { key: 'reference', value: 'Reference' },
                      { key: 'name', value: 'Name' }
                    ]}
                    required
                    readOnly={isClosed}
                    values={formik.values}
                    maxAccess={maxAccess}
                    onChange={(_, newValue) => {
                      muStoreByRowRef.current = {}
                      formik.setFieldValue('currencyId', newValue?.recordId || null)
                      formik.setFieldValue('items', [{ id: 1 }])
                    }}
                    error={formik.touched.currencyId && Boolean(formik.errors.currencyId)}
                  />
                </Grid>
                <Grid item xs={4}>
                  <CustomTextField
                    name='reference'
                    label={labels.reference}
                    value={formik?.values?.reference}
                    maxAccess={!editMode && maxAccess}
                    readOnly={editMode}
                    onChange={formik.handleChange}
                    onClear={() => formik.setFieldValue('reference', '')}
                    error={formik.touched.reference && Boolean(formik.errors.reference)}
                  />
                </Grid>
                <Grid item xs={3}>
                  <CustomDatePicker
                    name='date'
                    required
                    label={labels.date}
                    value={formik?.values?.date}
                    onChange={formik.setFieldValue}
                    editMode={editMode}
                    readOnly={isClosed}
                    maxAccess={maxAccess}
                    onClear={() => formik.setFieldValue('date', '')}
                    error={formik.touched.date && Boolean(formik.errors.date)}
                  />
                </Grid>
                <Grid item xs={2}>
                  <CustomTimePicker
                    label={labels.time}
                    name='time'
                    value={formik.values.time}
                    onChange={formik.setFieldValue}
                    onClear={() => formik.setFieldValue('time', null)}
                    use24Hour
                    readOnly={isClosed}
                    maxAccess={maxAccess}
                    error={formik.touched.time && Boolean(formik.errors.time)}
                  />
                </Grid>
                <Grid item xs={3}>
                  <ResourceComboBox
                    endpointId={SystemRepository.Plant.qry}
                    store={combosStore?.plants}
                    name='plantId'
                    label={labels.plant}
                    readOnly={isClosed}
                    columnsInDropDown={[
                      { key: 'reference', value: 'Reference' },
                      { key: 'name', value: 'Name' }
                    ]}
                    values={formik.values}
                    valueField='recordId'
                    displayField={['reference', 'name']}
                    maxAccess={maxAccess}
                    onChange={(_, newValue) => {
                      formik.setFieldValue('plantId', newValue ? newValue.recordId : null)
                    }}
                    displayFieldWidth={2}
                    error={formik.touched.plantId && Boolean(formik.errors.plantId)}
                  />
                </Grid>
              </Grid>
            </Grid>
            <Grid item xs={4}>
              <Grid container spacing={2}>
                <Grid item xs={6}>
                  <CustomTextArea
                    name='shipAddress'
                    label={labels.shipTo}
                    value={formik.values.shipAddress}
                    rows={2.5}
                    maxLength='100'
                    readOnly
                    disabled={formik.values.exWorks}
                    maxAccess={maxAccess}
                    viewDropDown={formik.values.clientId}
                    viewAdd={formik.values.clientId && !editMode}
                    onChange={e => formik.setFieldValue('shipAddress', e.target.value)}
                    onClear={() => formik.setFieldValue('shipAddress', '')}
                    onDropDown={() => openAddressFilterForm(true, false)}
                    handleAddAction={() => openAddressForm()}
                  />
                </Grid>
                <Grid item xs={6}>
                  <CustomTextArea
                    name='billAddress'
                    label={labels.billTo}
                    value={formik.values.billAddress}
                    rows={2.5}
                    maxLength='100'
                    readOnly={isClosed}
                    maxAccess={maxAccess}
                    viewDropDown={formik.values.clientId}
                    onChange={e => formik.setFieldValue('BillAddress', e.target.value)}
                    onClear={() => formik.setFieldValue('BillAddress', '')}
                    onDropDown={() => openAddressFilterForm(false, true)}
                  />
                </Grid>
              </Grid>
            </Grid>
            <Grid item xs={3}>
              <ResourceLookup
                endpointId={SaleRepository.Client.snapshot}
                valueField='reference'
                displayField='name'
                secondFieldLabel={labels.name}
                name='clientId'
                label={labels.client}
                form={formik}
                required
                readOnly={isClosed}
                displayFieldWidth={6}
                valueShow='clientRef'
                secondValueShow='clientName'
                maxAccess={maxAccess}
                editMode={editMode}
                columnsInDropDown={[
                  { key: 'reference', value: 'Reference' },
                  { key: 'name', value: 'Name' },
                  { key: 'szName', value: 'Sales Zone' }
                ]}
                onChange={async (_, newValue) => {
                  formik.setFieldValue('clientId', newValue?.recordId)
                  formik.setFieldValue('clientName', newValue?.name)
                  formik.setFieldValue('clientRef', newValue?.reference)
                  formik.setFieldValue('isVattable', newValue?.isSubjectToVAT || false)
                  formik.setFieldValue('maxDiscount', newValue?.maxDiscount)
                  formik.setFieldValue('tdPct', newValue?.tdPct)
                  formik.setFieldValue('initialTdPct', newValue?.tdPct)
                  formik.setFieldValue('taxId', newValue?.taxId)
                  setAddress({})
                  fillClientData(newValue?.recordId)
                }}
                errorCheck={'clientId'}
              />
            </Grid>
            <Grid item xs={1}>
              <CustomCheckBox
                name='isVattable'
                value={formik.values?.isVattable}
                onChange={event => formik.setFieldValue('isVattable', event.target.checked)}
                label={labels.VAT}
                disabled={formik.values.items[0]?.itemId}
                maxAccess={maxAccess}
              />
            </Grid>
            <Grid item xs={2}>
              <ResourceComboBox
                endpointId={FinancialRepository.TaxSchedules.qry}
                store={combosStore?.taxSchedules}
                name='taxId'
                label={labels.tax}
                valueField='recordId'
                displayField={['reference', 'name']}
                columnsInDropDown={[
                  { key: 'reference', value: 'Reference' },
                  { key: 'name', value: 'Name' }
                ]}
                readOnly
                values={formik.values}
                onChange={(_, newValue) => {
                  formik.setFieldValue('taxId', newValue ? newValue.recordId : '')
                }}
                error={formik.touched.taxId && Boolean(formik.errors.taxId)}
                maxAccess={maxAccess}
              />
            </Grid>
            <Grid item xs={2}>
              <ResourceComboBox
                endpointId={InventoryRepository.Site.qry}
                store={combosStore?.sites}
                name='siteId'
                readOnly={isClosed}
                label={labels.site}
                columnsInDropDown={[
                  { key: 'reference', value: 'Reference' },
                  { key: 'name', value: 'Name' }
                ]}
                values={formik.values}
                valueField='recordId'
                displayField={['reference', 'name']}
                maxAccess={maxAccess}
                displayFieldWidth={2}
                onChange={(_, newValue) => {
                  formik.setFieldValue('siteId', newValue ? newValue.recordId : null)
                  formik.setFieldValue('siteRef', newValue ? newValue.reference : null)
                  formik.setFieldValue('siteName', newValue ? newValue.name : null)
                }}
                error={formik.touched.siteId && Boolean(formik.errors.siteId)}
              />
            </Grid>
            <Grid item xs={2}>
              <ResourceComboBox
                endpointId={SaleRepository.SalesZone.qry}
                parameters={`_startAt=0&_pageSize=1000&_sortField=recordId&_filter=`}
                store={combosStore?.saleZones}
                name='szId'
                label={labels.saleZone}
                valueField='recordId'
                displayField='name'
                readOnly={isClosed}
                values={formik.values}
                displayFieldWidth={1.5}
                maxAccess={maxAccess}
                onChange={(_, newValue) => {
                  formik.setFieldValue('szId', newValue ? newValue.recordId : null)
                }}
                error={formik.touched.szId && Boolean(formik.errors.szId)}
              />
            </Grid>
            <Grid item xs={2}>
              <CustomCheckBox
                name='exWorks'
                value={formik.values?.exWorks}
                onChange={event => {
                  const { name, checked } = event.target
                  formik.setFieldValue(name, checked)
                  if (checked) {
                    formik.setFieldValue('shipAddress', '')
                  }
                }}
                label={labels.exWorks}
                maxAccess={maxAccess}
                disabled={isClosed}
              />
            </Grid>
          </Grid>
        </Fixed>
        <Grow>
          <DataGrid
            onChange={(value, action) => {
              formik.setFieldValue('items', value)
              action === 'delete' && setReCal(true)
            }}
            value={formik.values.items}
            error={formik.errors.items}
            initialValues={initialValues?.items?.[0]}
            columns={columns}
            name='items'
            maxAccess={maxAccess}
            disabled={isClosed || !formik.values.clientId}
            allowDelete={!isClosed}
          />
        </Grow>
        <Fixed>
          <Grid container spacing={2} sx={{ pt: 2 }}>
            <Grid item xs={6}>
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <CustomTextArea
                    name='description'
                    label={labels.description}
                    value={formik.values.description}
                    rows={3}
                    editMode={editMode}
                    readOnly={isClosed}
                    maxAccess={maxAccess}
                    onChange={e => formik.setFieldValue('description', e.target.value)}
                    onClear={() => formik.setFieldValue('description', '')}
                    error={formik.touched.description && Boolean(formik.errors.description)}
                  />
                </Grid>
                <Grid item xs={6}>
                  <CustomCheckBox
                    name='overdraft'
                    value={formik.values?.overdraft}
                    onChange={event => formik.setFieldValue('overdraft', event.target.checked)}
                    readOnly
                    label={labels.overdraft}
                    maxAccess={access}
                  />
                </Grid>
                <Grid item xs={6}>
                  <CustomDatePicker
                    name='expectedDeliveryDate'
                    label={labels.expectedDeliveryDate}
                    value={formik?.values?.expectedDeliveryDate}
                    onChange={formik.setFieldValue}
                    editMode={editMode}
                    readOnly={isClosed}
                    maxAccess={maxAccess}
                    onClear={() => formik.setFieldValue('expectedDeliveryDate', null)}
                    error={formik.touched.expectedDeliveryDate && Boolean(formik.errors.expectedDeliveryDate)}
                  />
                </Grid>
                <Grid item container spacing={2}>
                  <Grid item xs={6}>
                    <ResourceComboBox
                      endpointId={SaleRepository.SalesOrderSource.qry}
                      store={combosStore?.sources}
                      name='sourceId'
                      label={labels.source}
                      valueField='recordId'
                      displayField={['reference', 'name']}
                      readOnly={isClosed}
                      columnsInDropDown={[
                        { key: 'reference', value: 'Reference' },
                        { key: 'name', value: 'Name' }
                      ]}
                      value={formik.values.sourceId}
                      values={formik.values}
                      displayFieldWidth={1.5}
                      maxAccess={maxAccess}
                      onChange={(_, newValue) => {
                        formik.setFieldValue('sourceNo', null)
                        formik.setFieldValue('sourceId', newValue?.recordId || null)
                      }}
                      error={formik.touched.sourceId && Boolean(formik.errors.sourceId)}
                    />
                  </Grid>
                  <Grid item xs={6}>
                    <CustomTextField
                      name='sourceNo'
                      label={labels.sourceNo}
                      value={formik.values.sourceNo}
                      maxLength={20}
                      onChange={formik.handleChange}
                      readOnly={!formik.values.sourceId || isClosed}
                      required={formik.values.sourceId}
                      maxAccess={maxAccess}
                      error={formik.touched.sourceNo && Boolean(formik.errors.sourceNo)}
                    />
                  </Grid>
                </Grid>
              </Grid>
            </Grid>
            <Grid item xs={3}>
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <CustomNumberField name='totalQTY' label={labels.totQty} value={totalQty} readOnly maxAccess={maxAccess} decimalScale={5}/>
                </Grid>
                <Grid item xs={12}>
                  <CustomNumberField
                    name='totalVolume'
                    maxAccess={maxAccess}
                    label={labels.totVolume}
                    value={totalVolume}
                    decimalScale={3}
                    readOnly
                  />
                </Grid>
                <Grid item xs={12}>
                  <CustomNumberField
                    name='totalWeight'
                    maxAccess={maxAccess}
                    label={labels.totWeight}
                    value={totalWeight}
                    readOnly
                  />
                </Grid>
              </Grid>
            </Grid>
            <Grid item xs={3}>
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <CustomNumberField
                    name='subTotal'
                    maxAccess={maxAccess}
                    label={labels.subtotal}
                    value={subtotal}
                    readOnly
                  />
                </Grid>
                <Grid item xs={12}>
                  <CustomNumberField
                    name='discount'
                    maxAccess={maxAccess}
                    label={labels.discount}
                    value={formik.values.currentDiscount}
                    displayCycleButton={true}
                    readOnly={isClosed}
                    iconKey={cycleButtonState.text}
                    cycleButtonLabel={cycleButtonState.text}
                    decimalScale={2}
                    handleButtonClick={handleButtonClick}
                    ShowDiscountIcons={true}
                    onChange={e => {
                      let discount = e.target.value
                      if (formik.values.tdType == 1) {
                        if (discount < 0 || subtotal < discount) {
                          discount = 0
                        }
                        formik.setFieldValue('tdAmount', discount)
                      } else {
                        if (discount < 0 || discount > 100) discount = 0
                        formik.setFieldValue('tdPct', discount)
                      }
                      formik.setFieldValue('currentDiscount', discount)
                    }}
                    onBlur={async e => {
                      setReCal(true)
                      let discountAmount = e.target.value
                      let tdPct = e.target.value
                      let tdAmount = e.target.value
                      if (formik.values.tdType == 1) {
                        tdPct = (discountAmount / subtotal) * 100
                        formik.setFieldValue('tdPct', roundTo(tdPct || 0))
                      }

                      if (formik.values.tdType == 2) {
                        tdAmount = (discountAmount * subtotal) / 100
                        formik.setFieldValue('tdAmount', roundTo(tdAmount || 0))
                      }

                      recalcGridVat(formik.values.tdType, tdPct, tdAmount, discountAmount)
                    }}
                    onClear={() => {
                      formik.setFieldValue('tdAmount', 0)
                      formik.setFieldValue('tdPct', 0)
                      recalcGridVat(formik.values.tdType, 0, 0, 0)
                    }}
                  />
                </Grid>
                <Grid item xs={12}>
                  <CustomNumberField
                    name='miscAmount'
                    maxAccess={maxAccess}
                    label={labels.misc}
                    value={formik.values.miscAmount || 0}
                    decimalScale={2}
                    readOnly={isClosed}
                    onChange={e => formik.setFieldValue('miscAmount', e.target.value)}
                    onBlur={async () => {
                      setReCal(true)
                    }}
                    onClear={() => {
                      formik.setFieldValue('miscAmount', 0)
                    }}
                  />
                </Grid>
                <Grid item xs={12}>
                  <CustomNumberField
                    name='vatAmount'
                    maxAccess={maxAccess}
                    label={labels.VAT}
                    value={vatAmount}
                    readOnly
                  />
                </Grid>
                <Grid item xs={12}>
                  <CustomNumberField name='amount' maxAccess={maxAccess} label={labels.net} value={amount} readOnly />
                </Grid>
              </Grid>
            </Grid>
          </Grid>
        </Fixed>
      </VertLayout>
    </FormShell>
  )
}

SalesOrderForm.width = 1300
SalesOrderForm.height = 750

export default SalesOrderForm
