import CustomDatePicker from '@argus/shared-ui/src/components/Inputs/CustomDatePicker'
import { formatDateFromApi, formatDateToApi, formatDateForGetApI } from '@argus/shared-domain/src/lib/date-helper'
import { Grid } from '@mui/material'
import { useContext, useEffect, useRef, useState } from 'react'
import * as yup from 'yup'
import FormShell from '@argus/shared-ui/src/components/Shared/FormShell'
import toast from 'react-hot-toast'
import { RequestsContext } from '@argus/shared-providers/src/providers/RequestsContext'
import { useInvalidate } from '@argus/shared-hooks/src/hooks/resource'
import CustomTextField from '@argus/shared-ui/src/components/Inputs/CustomTextField'
import CustomTextArea from '@argus/shared-ui/src/components/Inputs/CustomTextArea'
import ResourceComboBox from '@argus/shared-ui/src/components/Shared/ResourceComboBox'
import { InventoryRepository } from '@argus/repositories/src/repositories/InventoryRepository'
import { ResourceLookup } from '@argus/shared-ui/src/components/Shared/ResourceLookup'
import { Grow } from '@argus/shared-ui/src/components/Layouts/Grow'
import { DataGrid } from '@argus/shared-ui/src/components/Shared/DataGrid'
import { VertLayout } from '@argus/shared-ui/src/components/Layouts/VertLayout'
import { Fixed } from '@argus/shared-ui/src/components/Layouts/Fixed'
import CustomNumberField from '@argus/shared-ui/src/components/Inputs/CustomNumberField'
import { SaleRepository } from '@argus/repositories/src/repositories/SaleRepository'
import { FinancialRepository } from '@argus/repositories/src/repositories/FinancialRepository'
import { useForm } from '@argus/shared-hooks/src/hooks/form'
import SalesTrxForm from '@argus/shared-ui/src/components/Shared/SalesTrxForm'
import { useWindow } from '@argus/shared-providers/src/providers/windows'
import { ControlContext } from '@argus/shared-providers/src/providers/ControlContext'
import {
  getIPR,
  DIRTYFIELD_QTY,
  DIRTYFIELD_BASE_PRICE,
  DIRTYFIELD_BASE_LABOR_PRICE,
  DIRTYFIELD_TWPG,
  DIRTYFIELD_UNIT_PRICE,
  DIRTYFIELD_MDAMOUNT,
  DIRTYFIELD_UPO,
  DIRTYFIELD_EXTENDED_PRICE,
  MDTYPE_PCT,
  MDTYPE_AMOUNT
} from '@argus/shared-utils/src/utils/ItemPriceCalculator'
import { calcVatAmountPerTaxDetail, getVatCalc } from '@argus/shared-utils/src/utils/VatCalculator'
import {
  getDiscValues,
  getFooterTotals,
  getSubtotal,
  DIRTYFIELD_TDPLAIN,
  DIRTYFIELD_TDPCT
} from '@argus/shared-utils/src/utils/FooterCalculator'
import AddressFilterForm from '@argus/shared-ui/src/components/Shared/AddressFilterForm'
import { MultiCurrencyRepository } from '@argus/repositories/src/repositories/MultiCurrencyRepository'
import { RateDivision } from '@argus/shared-domain/src/resources/RateDivision'
import { useError } from '@argus/shared-providers/src/providers/error'
import { useDocumentType } from '@argus/shared-hooks/src/hooks/documentReferenceBehaviors'
import CustomCheckBox from '@argus/shared-ui/src/components/Inputs/CustomCheckBox'
import { ResourceIds } from '@argus/shared-domain/src/resources/ResourceIds'
import MultiCurrencyRateForm from '@argus/shared-ui/src/components/Shared/MultiCurrencyRateForm'
import { DIRTYFIELD_RATE, getRate } from '@argus/shared-utils/src/utils/RateCalculator'
import TaxDetails from '@argus/shared-ui/src/components/Shared/TaxDetails'
import { SerialsForm } from '@argus/shared-ui/src/components/Shared/SerialsForm'
import AccountSummary from '@argus/shared-ui/src/components/Shared/AccountSummary'
import AddressForm from '@argus/shared-ui/src/components/Shared/AddressForm'
import { createConditionalSchema } from '@argus/shared-domain/src/lib/validation'
import { SystemFunction } from '@argus/shared-domain/src/resources/SystemFunction'
import CustomButton from '@argus/shared-ui/src/components/Inputs/CustomButton'
import ChangeClient from '@argus/shared-ui/src/components/Shared/ChangeClient'
import { DefaultsContext } from '@argus/shared-providers/src/providers/DefaultsContext'
import useResourceParams from '@argus/shared-hooks/src/hooks/useResourceParams'
import useSetWindow from '@argus/shared-hooks/src/hooks/useSetWindow'
import { roundTo } from '@argus/shared-domain/src/lib/numberField-helper'
import CommissionDetailsForm from '@argus/module-sales/src/pages/sa-trx/[functionId]/Forms/CommissionDetailsForm'
import FIReceiptVoucherForm from './FIReceiptVoucherForm'
import { useStackValueLink } from '@argus/shared-hooks/src/hooks/useStackValueLink'
import { useRecordLock } from '@argus/shared-hooks/src/hooks/useRecordLock'
import BarcodesTable from '@argus/shared-ui/src/components/Shared/BarcodesTable'
import ItemSellingHistory from '@argus/shared-ui/src/components/Shared/ItemSellingHistory'
import ItemWindow from '@argus/shared-ui/src/components/Shared/ItemWindow'
import MultiCurrencyVoucherForm from '../MultiCurrencyVoucherForm'
import { SystemChecks } from '@argus/shared-domain/src/resources/SystemChecks'

export default function SaleTransactionForm({
  recordId,
  functionId,
  window,
  getResourceId
}) {
  const { getRequest, postRequest } = useContext(RequestsContext)
  const { stack: stackError } = useError()
  const { stack } = useWindow()
  const { platformLabels } = useContext(ControlContext)
  const { systemDefaults, userDefaults, systemChecks } = useContext(DefaultsContext)
  const [cycleButtonState, setCycleButtonState] = useState({ text: '%', value: DIRTYFIELD_TDPCT })
  const [measurements, setMeasurements] = useState([])
  const [address, setAddress] = useState({})
  const [metalPriceVisibility, setmetalPriceVisibility] = useState(false)
  const [defaultsDataState, setDefaultsDataState] = useState(null)
  const [userDefaultsDataState, setUserDefaultsDataState] = useState(null)
  const [reCal, setReCal] = useState(false)
  const filteredMeasurements = useRef([])
  const lastBarcodeSearch = useRef('')
  const [taxDetails, setTaxDetails] = useState([])
  const popExtendedPriceWarning = systemChecks?.find(item => item.checkId === SystemChecks.POP_EXTENDEDPRICE_WARNING)?.value

  const { labels, access } = useResourceParams({
    datasetId: ResourceIds.SalesInvoice,
    DatasetIdAccess: getResourceId(parseInt(functionId)),
    editMode: !!recordId
  })

  const getCorrectLabel = functionId => {
    const fn = Number(functionId)
    if (fn === SystemFunction.SalesInvoice) {
      return labels.salesInvoice
    } else if (fn === SystemFunction.SalesReturn) {
      return labels.salesReturn
    } else if (fn === SystemFunction.ConsignmentIn) {
      return labels.consignmentIn
    } else if (fn === SystemFunction.ConsignmentOut) {
      return labels.consignmentOut
    } else {
      return null
    }
  }
  
  useSetWindow({ title: getCorrectLabel(functionId), window })
  
  const getGLResource = functionId => {
    const fn = Number(functionId)
    switch (fn) {
      case SystemFunction.SalesInvoice:
        return ResourceIds.GLSalesInvoice
      case SystemFunction.SalesReturn:
        return ResourceIds.GLSalesReturn
      default:
        return null
    }
  }


  const { documentType, maxAccess, changeDT } = useDocumentType({
    functionId,
    access,
    enabled: !recordId,
    objectName: 'header'
  })

  const invalidate = useInvalidate({
    endpointId: SaleRepository.SalesTransaction.page
  })

  const allowNoLines = systemDefaults?.list?.find(({ key }) => key === 'allowSalesNoLinesTrx')?.value == 'true'

  const conditions = {
    sku: row => row?.sku,
    itemName: row => row?.itemName,
    qty: row => row?.qty > 0
  }

  const { schema, requiredFields } = createConditionalSchema(conditions, allowNoLines)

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

  const initialValues =  {
      recordId: recordId || null,
      header: {
        dgId: functionId,
        recordId: null,
        dtId: null,
        reference: '',
        date: new Date(),
        dueDate: new Date(),
        plantId: null,
        clientId: null,
        clientName: '',
        clientRef: '',
        currencyId: null,
        currencyName: '',
        szId: null,
        spId: null,
        siteId: null,
        description: '',
        status: 1,
        isVattable: false,
        taxId: null,
        subtotal: 0,
        miscAmount: 0,
        amount: 0,
        vatAmount: 0,
        tdAmount: 0,
        plId: null,
        ptId: null,
        billAddressId: null,
        billAddress: '',
        maxDiscount: '',
        vatNumber: '',
        currentDiscount: 0,
        exRate: 1,
        rateCalcMethod: 1,
        tdType: DIRTYFIELD_TDPCT,
        tdPct: 0,
        baseAmount: 0,
        volume: 0,
        weight: 0,
        qty: 0,
        isVerified: false,
        contactId: null,
        commitItems: false,
        postMetalToFinancials: false,
        metalPrice: 0,
        KGmetalPrice: 0,
        balance: 0,
        accountId: 0
      },
      items: [
        {
          id: 1,
          orderId: recordId || 0,
          barcode: '',
          itemId: '',
          sku: '',
          itemName: '',
          seqNo: 1,
          siteId: null,
          posFlags: null,
          muId: null,
          qty: 0,
          defaultQty: null,
          volume: 0,
          weight: 0,
          isMetal: false,
          metalId: null,
          metalPurity: 0,
          msId: 0,
          muRef: '',
          muQty: 0,
          minPrice: 0,
          baseQty: 0,
          mdType: MDTYPE_PCT,
          basePrice: 0,
          baseLaborPrice: 0,
          totalWeightPerG: 0,
          mdValue: 0,
          unitPrice: 0,
          unitCost: 0,
          overheadId: '',
          vatAmount: 0,
          mdAmount: 0,
          upo: 0,
          extendedPrice: 0,
          priceType: 0,
          applyVat: false,
          taxId: null,
          taxDetails: null,
          notes: '',
          totalWeight: 0
        }
      ],
      serials: [],
      lots: [],
      taxes: []
    }

  const { formik } = useForm({
    maxAccess,
    behavior: { key: 'header.dtId', value: documentType?.dtId, fieldBehavior: documentType?.reference },
    initialValues,
    validateOnChange: true,
    validationSchema: yup.object({
      header: yup.object({
        date: yup.string().required(),
        currencyId: yup.string().required(),
        clientId: yup.string().required(),
        siteId: yup
          .string()
          .nullable()
          .test(function (value) {
            const { dtId, commitItems } = this.parent
            if (!dtId) {
              return !!value
            }
            if (dtId && commitItems) {
              return !!value
            }

            return true
          })
      }),
      items: yup.array().of(schema)
    }),
    onSubmit: async obj => {
      if (obj.header.serializedAddress) {
        const addressData = {
          clientId: obj.header.clientId,
          address: address
        }

        const addressRes = await postRequest({
          extension: SaleRepository.Address.set,
          record: JSON.stringify(addressData)
        })

        obj.header.billAddressId = addressRes.recordId
      }

      let serialsValues = []

      const updatedRows = obj.items
        .filter(row => Object.values(requiredFields)?.every(fn => fn(row)))
        .map(({ id, isVattable, taxDetails, ...rest }) => {
          const { serials, ...restDetails } = rest

          if (serials) {
            const updatedSerials = serials.map((serialDetail, idx) => ({
              ...serialDetail,
              srlSeqNo: 0,
              id: idx,
              componentSeqNo: 0,
              trxId: formik.values.recordId || 0,
              itemId: rest?.itemId,
              seqNo: id
            }))

            serialsValues = [...serialsValues, ...updatedSerials]
          }

          return {
            ...restDetails,
            seqNo: id,
            applyVat: isVattable
          }
        })

      const payload = {
        header: {
          ...obj.header,
          date: formatDateToApi(obj.header.date),
          dueDate: formatDateToApi(obj.header.dueDate)
        },
        items: updatedRows,
        serials: serialsValues,
        taxes: obj?.items.reduce((acc, item) => {
          if (item.taxDetails?.length) {
            item.taxDetails.forEach(td => {
              const { seqNo, ...rest } = td

              acc.push({
                seqNo: item.id,
                taxSeqNo: seqNo,
                ...rest
              })
            })
          }

          return acc
        }, []),
        ...(({ header, items, taxes, serials, ...rest }) => rest)(obj)
      }

      const saTrxRes = await postRequest({
        extension: SaleRepository.SalesTransaction.set2,
        record: JSON.stringify(payload)
      })
      const actionMessage = editMode ? platformLabels.Edited : platformLabels.Added
      toast.success(actionMessage)
      await refetchForm(saTrxRes.recordId)
      invalidate()
    }
  })
  
  const itemsUpdate = useRef(formik?.values?.items)

  const getResourceMCR = functionId => {
    const fn = Number(functionId)
    switch (fn) {
      case SystemFunction.SalesInvoice:
        return ResourceIds.MCRSalesInvoice
      case SystemFunction.SalesReturn:
        return ResourceIds.MCRSalesReturn
      case SystemFunction.ConsignmentIn:
        return ResourceIds.MCRClientGOCIn
      case SystemFunction.ConsignmentOut:
        return ResourceIds.MCRClientGOCOut
      default:
        return null
    }
  }

  const { openStack } = useStackValueLink({ linkOpen: { resourceId: getResourceMCR(functionId) } })
    
  async function openMCRForm(data) {
    const hasOpened = await openStack()
    if (!hasOpened) {
      stack({
        Component: MultiCurrencyRateForm,
        props: {
          DatasetIdAccess: getResourceMCR(functionId),
          data,
          onOk: childFormikValues => {
            formik.setFieldValue('header', {
              ...formik.values.header,
              ...childFormikValues
            })
          }
        }
      })
    }
  }

  const isPosted = formik.values.header.status === 3
  const editMode = !!formik.values.header.recordId

  const { releaseLock } = useRecordLock({
    recordId,
    reference: formik?.values?.header?.reference,
    resourceId: getResourceId(parseInt(functionId)),
    enabled: !!recordId && !isPosted
  })

  function buildCalculatedTaxDetails(row, taxDetailsList = []) {
    return (taxDetailsList || []).map(td => {
      const calculatedAmount = calcVatAmountPerTaxDetail(
        {
          priceType: row?.priceType,
          basePrice: row?.basePrice || 0,
          unitPrice: row?.unitPrice || 0,
          qty: row?.qty || 0,
          weight: row?.weight || 0,
          extendedPrice: row?.extendedPrice || 0,
          baseLaborPrice: row?.baseLaborPrice || 0,
          vatAmount: row?.vatAmount || 0,
          tdPct: formik.values?.header?.tdPct || 0,
          taxDetails: td
        },
        td
      )

      return {
        ...td,
        invoiceId: formik.values?.header?.recordId || 0,
        taxSeqNo: td.seqNo,
        taxScheduleAmount: td.amount || 0,
        amount: calculatedAmount || 0
      }
    })
  }

  async function handleBarcode(update, newRow, selectedMuId, saleDescription) {
    if (!newRow?.barcode) return

    const ItemConvertPrice = await getItemConvertPrice2(newRow)

    if (!ItemConvertPrice) {
      update({ barcode: null })

      return
    }

    const itemPhysProp = await getItemPhysProp(ItemConvertPrice?.itemId)
    const itemInfo = await getItem(ItemConvertPrice?.itemId)
    getFilteredMU(itemInfo?.itemId, itemInfo?.msId)

    const muId = selectedMuId ?? ItemConvertPrice?.muId ?? itemInfo?.defSaleMUId
    const defaultMu = measurements?.find(item => item.recordId === muId)

    await barcodeSkuSelection(
      update,
      newRow,
      ItemConvertPrice,
      itemPhysProp,
      itemInfo,
      true,
      defaultMu,
      saleDescription
    )
  }

  async function barcodeSkuSelection(update, newRow, ItemConvertPrice, itemPhysProp, itemInfo, setItemInfo, defaultMu, saleDescription) {
    let result = {}
    const weight = itemPhysProp?.weight || 0
    const metalPurity = itemPhysProp?.metalPurity ?? 0
    const isMetal = itemPhysProp?.isMetal ?? false
    const metalId = itemPhysProp?.metalId ?? null
    const baseLaborPrice = ItemConvertPrice?.baseLaborPrice ?? 0
    const measurementSchedule = await getMeasurementObject(itemInfo?.msId ?? newRow?.msId)
    const postMetalToFinancials = formik?.values?.header?.postMetalToFinancials ?? false
    const metalPrice = formik?.values?.header?.KGmetalPrice ?? 0
    const basePrice = (metalPrice * metalPurity) / 1000
    const basePriceValue = postMetalToFinancials === false ? basePrice : 0
    const totalWeightPerG = basePriceValue + baseLaborPrice
    const unitPrice = ItemConvertPrice?.priceType === 3 ? weight * totalWeightPerG : ItemConvertPrice?.unitPrice || 0

    const minPrice = roundTo(ItemConvertPrice?.minPrice || 0, 3)
    let rowTax
    let rowTaxDetails

    const effectiveTaxId = !formik.values.header.isVattable
      ? null
      : formik.values.header.taxId
      ? itemInfo?.taxId
        ? formik.values.header.taxId
        : null
      : itemInfo?.taxId ?? null


    if (parseFloat(unitPrice) < parseFloat(minPrice)) {
      ShowMinPriceValueErrorMessage(minPrice, unitPrice)
    }

    if (setItemInfo) {
      result = {
        ...result,
        sku: ItemConvertPrice?.sku,
        barcode: ItemConvertPrice?.barcode || newRow?.barcode || '',
        itemName: saleDescription || ItemConvertPrice?.itemName,
        itemId: ItemConvertPrice?.itemId,
        trackBy: itemInfo?.trackBy
      }
    }
    let categoryName
    if (itemInfo?.categoryId) {
      const category = await getRequest({
        extension: InventoryRepository.Category.get,
        parameters: `_recordId=${itemInfo?.categoryId}`
      })
      categoryName = category?.record?.name
    }

    formik.setFieldValue(
      'header.mdAmount',
      formik.values.header.currentDiscount ? formik.values.header.currentDiscount : 0
    )

    result = {
      ...result,
      qty: ItemConvertPrice?.qty ?? newRow?.defaultQty ?? 0,
      posFlags: ItemConvertPrice?.posFlags ?? null,
      decimals: measurementSchedule?.decimals,
      isMetal,
      metalId,
      metalPurity,
      metalRef: itemPhysProp?.metalRef || '',
      volume: roundTo(itemPhysProp?.volume, 3) || 0,
      weight,
      basePrice: isMetal === false ? ItemConvertPrice?.basePrice || 0 : metalPurity > 0 ? basePriceValue : 0,
      baseLaborPrice,
      totalWeightPerG,
      unitPrice,
      upo: ItemConvertPrice?.upo || 0,
      priceType: ItemConvertPrice?.priceType || 1,
      msId: itemInfo?.msId,
      categoryId: itemInfo?.categoryId,
      categoryName,
      muRef: defaultMu?.reference || '',
      muId: defaultMu?.recordId || null,
      muQty: defaultMu?.qty,
      mdAmount: formik.values.header.maxDiscount ? formik.values.header.maxDiscount : 0,
      mdType: MDTYPE_PCT,
      extendedPrice: 0,
      mdValue: 0,
      taxId: effectiveTaxId,
      minPrice,
      siteId: formik.values?.header?.siteId || null,
      siteRef: formik.values?.header?.siteRef || null,
      taxDetails: null,
      taxDetailsButton: true
    }

    let data = getItemPriceRow({ ...result, id: newRow?.id }, DIRTYFIELD_QTY)

    const dirtyField = isValidPrice(result.basePrice)
      ? DIRTYFIELD_BASE_PRICE
      : isValidPrice(result.unitPrice)
      ? DIRTYFIELD_UNIT_PRICE
      : null
    if (dirtyField) data = getItemPriceRow(data, dirtyField)

    if (effectiveTaxId) {
      const taxDetailsResponse = await getTaxDetails(effectiveTaxId)
      rowTax = effectiveTaxId
      rowTaxDetails = buildCalculatedTaxDetails(data, taxDetailsResponse)
    }

    data = {
      ...data,
      taxId: rowTax,
      taxDetails: rowTaxDetails
    }

    update({ ...data, priceWithVAT: calculatePrice(data, rowTaxDetails?.[0], DIRTYFIELD_BASE_PRICE) })
  }

  async function getMultiCurrencyFormData(currencyId, date, rateType, amount) {
    if (currencyId && date && rateType) {
      const res = await getRequest({
        extension: MultiCurrencyRepository.Currency.get,
        parameters: `_currencyId=${currencyId}&_date=${formatDateForGetApI(date)}&_rateDivision=${rateType}`
      })

      const updatedRateRow = getRate({
        amount: amount === 0 ? 0 : amount ?? formik.values.header.amount,
        exRate: res.record?.exRate,
        baseAmount: 0,
        rateCalcMethod: res.record?.rateCalcMethod,
        dirtyField: DIRTYFIELD_RATE
      })

      formik.setFieldValue('header.baseAmount', roundTo(updatedRateRow?.baseAmount) || 0)
      formik.setFieldValue('header.exRate', res.record?.exRate)
      formik.setFieldValue('header.rateCalcMethod', res.record?.rateCalcMethod)
      formik.setFieldValue('header.rateCalcMethodName', res.record?.rateCalcMethodName)
      formik.setFieldValue('header.rateTypeName', res.record?.rateTypeName)
      formik.setFieldValue('header.exchangeId', res.record?.exchangeId)
      formik.setFieldValue('header.exchangeName', res.record?.exchangeName)
    }
  }

  const onCondition = row => {
    if (row.trackBy === 1) {
      return {
        imgSrc: '/images/TableIcons/imgSerials.png',
        hidden: false
      }
    } else {
      return {
        imgSrc: '',
        hidden: true
      }
    }
  }

  const iconKey = ({ value, data }) => {
    const mdType = value?.mdType || data?.mdType

    return mdType === MDTYPE_PCT ? '%' : '123'
  }

  function isValidPrice(value) {
    return value != null && value != '' && !isNaN(value) && value != 0
  }

  const columns = [
    {
      component: 'button',
      name: 'barcodeLookup',
      label: ' ',
      props: {
        imgSrc: '/images/buttonsIcons/popup-black.png',
        onCondition: row => {
          return {
            disabled: !formik.values.header.clientId
          }
        }
      },
      onClick: (e, row, update, updateRow) => {
        stack({
          Component: BarcodesTable,
          props: {
            labels,
            maxAccess,
            initialSearch: lastBarcodeSearch.current,
            onSearchChange: term => {
              lastBarcodeSearch.current = term || ''
            },
            onSelect: selected => {
              if (!selected?.barcode) return

              if (selected.isInactive) {
                stackError({ message: labels.inactiveItem })

                return
              }

              handleBarcode(
                changes => updateRow({ id: row.id, changes, focusField: 'qty' }),
                { ...row, barcode: selected.barcode },
                selected.muId,
                selected.scaleDescription
              )
            }
          }
        })
      }
    },
    {
      component: 'textfield',
      label: labels.barcode,
      name: 'barcode',
      updateOn: 'blur',
      async onChange({ row: { update, newRow } }) {
        await handleBarcode(update, newRow)
      }
    },
    {
      component: 'resourcelookup',
      label: labels.sku,
      name: 'sku',
      flex: 2,
      props: {
        endpointId: InventoryRepository.Item.snapshot,
        parameters: { _categoryId: 0, _msId: 0, _startAt: 0, _size: 1000 },
        displayField: 'sku',
        valueField: 'sku',
        mapping: [
          { from: 'recordId', to: 'itemId' },
          { from: 'sku', to: 'sku' },
          { from: 'name', to: 'itemName' },
          { from: 'trackBy', to: 'trackBy' },
          { from: 'msId', to: 'msId' }
        ],
        columnsInDropDown: [
          { key: 'sku', value: 'SKU' },
          { key: 'name', value: 'Item Name' }
        ],
        displayFieldWidth: 5
      },
      link: {
        enabled: true,
        popup: row =>
          stack({
            Component: ItemWindow,
            props: {
              obj: {
                recordId: row.itemId
              }
            },
            nextToTitle: row?.sku
          })
      },
      async onChange({ row: { update, newRow } }) {
        if (!newRow.itemId) return
        const itemPhysProp = await getItemPhysProp(newRow.itemId)
        const itemInfo = await getItem(newRow.itemId)
        getFilteredMU(newRow?.itemId, newRow?.msId)

        const defaultMu = measurements?.filter(item => item.recordId === itemInfo?.defSaleMUId)?.[0]

        const ItemConvertPrice = await getItemConvertPrice(newRow.itemId, defaultMu?.recordId)
        await barcodeSkuSelection(update, newRow, ItemConvertPrice, itemPhysProp, itemInfo, false, defaultMu)
      },
      propsReducer({ row, props }) {
        return { ...props, imgSrc: onCondition(row) }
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
      label: labels.category,
      name: 'categoryName',
      flex: 3,
      props: {
        endpointId: InventoryRepository.Category.qry,
        displayField: 'name',
        valueField: 'recordId',
        mapping: [
          { from: 'recordId', to: 'categoryId' },
          { from: 'name', to: 'categoryName' }
        ],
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
      }
    },
    {
      component: 'resourcecombobox',
      label: labels.measurementUnit,
      name: 'muRef',
      props: {
        store: filteredMeasurements?.current,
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

        const ItemConvertPrice = await getItemConvertPrice(newRow?.itemId, newRow?.muId)
        const filteredItems = filteredMeasurements?.current.filter(item => item.recordId === newRow?.muId)
        const qtyInBase = newRow?.qty * filteredItems?.muQty

        const unitPrice =
          ItemConvertPrice?.priceType === 3
            ? (newRow?.weight || 0) *
              ((formik?.values?.header?.postMetalToFinancials ? 0 : ItemConvertPrice?.basePrice) +
                (ItemConvertPrice?.baseLaborPrice || 0))
            : ItemConvertPrice?.unitPrice || 0

        const postMetalToFinancials = formik?.values?.header?.postMetalToFinancials ?? false
        const basePrice = ((formik?.values?.header?.KGmetalPrice || 0) * (newRow?.metalPurity || 0)) / 1000
        const basePriceValue = postMetalToFinancials === false ? basePrice : 0

        const data = getItemPriceRow(
          {
            ...newRow,
            qtyInBase,
            muQty: newRow?.muQty,
            unitPrice,
            minPrice: ItemConvertPrice?.minPrice || 0,
            upo: ItemConvertPrice?.upo || 0,
            priceType: ItemConvertPrice?.priceType || 1,
            basePrice:
              newRow?.isMetal === false
                ? ItemConvertPrice?.basePrice || 0
                : newRow?.metalPurity > 0
                ? basePriceValue
                : 0
          },
          DIRTYFIELD_QTY
        )
        update(data)
      },
      propsReducer({ row, props }) {
        return { ...props, store: filteredMeasurements?.current }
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
            decimalScale: row?.decimals,
            readOnly: !row?.itemId
          }
        }
      },
      async onChange({ row: { update, newRow } }) {
        const data = getItemPriceRow(newRow, DIRTYFIELD_QTY)
        update({
          ...data,
          totalWeight: (data.weight || 0) * (newRow.qty || 0)
        })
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
      label: labels.totalWeight,
      name: 'totalWeight',
      props: {
        readOnly: true
      }
    },
    {
      component: 'textfield',
      label: labels.metal,
      name: 'metalRef',
      props: {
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
      label: labels.baseLaborPrice,
      name: 'baseLaborPrice',
      updateOn: 'blur',
      async onChange({ row: { update, newRow } }) {
        const data = getItemPriceRow(newRow, DIRTYFIELD_BASE_LABOR_PRICE)
        update(data)
      }
    },
    {
      component: 'numberfield',
      label: labels.totalPPG,
      name: 'totalWeightPerG',
      updateOn: 'blur',
      async onChange({ row: { update, newRow } }) {
        const data = getItemPriceRow(newRow, DIRTYFIELD_TWPG)
        update(data)
      }
    },
    {
      component: 'numberfield',
      label: labels.unitPrice,
      name: 'unitPrice',
      updateOn: 'blur',
      props: {
        decimalScale: 3
      },
      async onChange({ row: { update, oldRow, newRow } }) {
        const unitPrice = roundTo(newRow.unitPrice || 0, 3)
        const minPrice = roundTo(oldRow?.minPrice || 0, 3)

        if (parseFloat(minPrice) > 0 && parseFloat(unitPrice) < parseFloat(minPrice)) {
          ShowMinPriceValueErrorMessage(minPrice, unitPrice)
        }
        const data = getItemPriceRow(newRow, DIRTYFIELD_UNIT_PRICE)
        update(data)
      }
    },
    {
      component: 'numberfield',
      label: labels.priceWithVAT,
      name: 'priceWithVAT'
    },
    {
      component: 'button',
      name: 'sellingHistory',
      props: {
        imgSrc: '/images/buttonsIcons/popup-black.png',
        onCondition: row => {
          return {
            disabled: !row?.itemId
          }
        }
      },
      label: labels.itemSellingHistory,
      onClick: (e, row) => {
        stack({
          Component: ItemSellingHistory,
          props: {
            itemId: row?.itemId,
            clientId: formik?.values?.header?.clientId
          }
        })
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
      name: 'taxDetails',
      props: {
        onCondition: row => {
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
      },
      label: labels.tax,
      onClick: (e, row) => {
        stack({
          Component: TaxDetails,
          props: {
            taxId: row?.taxId,
            obj: row,
            taxes: editMode ? row?.taxDetails : []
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
      props: {
        imgSrc:  '/images/buttonsIcons/popup-black.png',
        onCondition: row => {
          return {
            disabled: !row.itemId
          }
        }
      },
      label: labels.salesTrx,
      onClick: (e, row, update, newRow) => {
        stack({
          Component: SalesTrxForm,
          props: {
            recordId: 0,
            functionId: functionId,
            itemId: row?.itemId,
            clientId: formik?.values?.header?.clientId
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
      name: 'notes'
    },
    {
      component: 'button',
      name: 'serials',
      label: platformLabels.serials,
      props: {
        onCondition
      },
      onClick: (e, row, update, updateRow) => {
        if (row?.trackBy === 1) {
          stack({
            Component: SerialsForm,
            props: {
              labels,
              row,
              disabled: isPosted,
              siteId: formik?.values?.header.siteId,
              maxAccess,
              checkForSiteId: true,
              updateRow
            }
          })
        }
      }
    }
  ]

  function checkMinMaxAmount(amount, type, modType) {
    let currentAmount = amount || 0

    if (type === modType) {
      if (currentAmount < 0 || currentAmount > 100) currentAmount = 0
    } else {
      if (currentAmount < 0) currentAmount = 0
    }

    return currentAmount
  }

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


  const onPost = async () => {
    await postRequest({
      extension: SaleRepository.SaleTransaction.post,
      record: JSON.stringify(formik.values.header)
    })

    toast.success(platformLabels.Posted)
    invalidate()
    await releaseLock()
    window.close()
  }

  const onUnpost = async () => {
    await postRequest({
      extension: SaleRepository.SaleTransaction.unpost,
      record: JSON.stringify(formik.values.header)
    }).then(res => {
      toast.success(platformLabels.Posted)
      refetchForm(res.recordId)
      invalidate()
    })
  }

  const handleMetalClick = async () => {
    const metalItemsList = itemsUpdate?.current
      ?.filter(item => item.metalId)
      .map(item => ({
        qty: item.qty,
        metalRef: '',
        metalId: item.metalId,
        metalPurity: item.metalPurity,
        weight: item.weight,
        priceType: item.priceType
      }))

    return metalItemsList || []
  }

  async function verifyRecord() {
    const copy = { ...formik.values.header, isVerified: !formik.values.header.isVerified }
    delete copy.items
    await postRequest({
      extension: SaleRepository.SalesTransaction.verify,
      record: JSON.stringify(copy)
    })

    toast.success(!formik.values.header.isVerified ? platformLabels.Verified : platformLabels.Unverfied)
    refetchForm(formik.values.header.recordId)
    invalidate()
  }

  const onCommissionClick = () => {
    stack({
      Component: CommissionDetailsForm,
      props: {
        header: formik.values.header,
        labels,
        maxAccess
      },
      width: 500,
      height: 350,
      title: labels.CommissionDetails
    })
  }

  const onReceiptVoucher = () => {
    stack({
      Component: FIReceiptVoucherForm,
      props: {
        header: formik.values.header
      }
    })
  }
  
  const getClientAccount = async () => {
    const clientId = formik.values?.header?.clientId

    if (!clientId) return null

    const { record } = await getRequest({
      extension: SaleRepository.Client.get,
      parameters: `_recordId=${clientId}`
    })

    return record
  }

  const MultiCurrencyVoucher = async () => {
    const account = await getClientAccount()
    const header = formik.values?.header ?? {}

    stack({
      Component: MultiCurrencyVoucherForm,
      props: {
        recordId: null,
        functionId: SystemFunction.MultiCurrencyVoucherReceipt,
        headerValues: {
          ...header,
          clientAccount: account?.accountId,
          clientAccRef: account?.accountRef,
          clientAccName: account?.accountName
        }
      }
    })
  }

  const actions = [
    {
      key: 'RecordRemarks',
      condition: true,
      onClick: 'onRecordRemarks',
      disabled: !editMode
    },
    {
      key: 'FI Trx',
      condition: true,
      onClick: 'onClickIT',
      disabled: !editMode
    },
    {
      key: 'SA Trx',
      condition: true,
      onClick: 'onClickSATRX',
      disabled: !editMode
    },
    {
      key: 'Aging',
      condition: true,
      onClick: 'onClickAging',
      disabled: !editMode
    },
    {
      key: 'GL',
      condition: true,
      onClick: 'onClickGL',
      valuesPath: { ...formik.values.header, notes: formik.values.header.description },
      datasetId: getGLResource(functionId),
      disabled: !editMode
    },
    {
      key: 'Metals',
      condition: true,
      onClick: 'onClickMetal',
      handleMetalClick
    },
    {
      key: 'Locked',
      condition: isPosted,
      onClick: 'onUnpostConfirmation',
      onSuccess: onUnpost,
      disabled: !isPosted || formik.values.header.isVerified
    },
    {
      key: 'Unlocked',
      condition: !isPosted,
      onClick: onPost,
      disabled: !editMode
    },
    {
      key: 'ClientSalesTransaction',
      condition: true,
      onClick: 'onClientSalesTransaction',
      disabled: !formik.values.header?.clientId
    },
    {
      key: 'AccountSummary',
      condition: true,
      onClick: () => {
        stack({
          Component: AccountSummary,
          props: {
            accountId: parseInt(formik.values.header.accountId),
            date: formik?.values?.header?.date
          }
        })
      },
      disabled: !formik.values.header.clientId || !formik.values.header.date
    },
    {
      key: 'Verify',
      condition: !formik.values.header.isVerified,
      onClick: verifyRecord,
      disabled: formik.values.header.isVerified || !editMode || !isPosted
    },
    {
      key: 'Unverify',
      condition: formik.values.header.isVerified,
      onClick: verifyRecord,
      disabled: !formik.values.header.isVerified
    },
    {
      key: 'Commission',
      condition: true,
      onClick: onCommissionClick,
      disabled: !isPosted
    },
    {
      key: 'RV',
      condition: true,
      onClick: onReceiptVoucher,
      disabled: !isPosted
    },
    {
      key: 'MultiCurrencyVoucher',
      condition: true,
      onClick: MultiCurrencyVoucher,
      disabled: !editMode || isPosted
    }
  ]

  async function getMeasurementObject(msId) {
    const res = await getRequest({
      extension: InventoryRepository.Measurement.get,
      parameters: `_recordId=${msId}`
    })

    return res?.record
  }

  async function fillForm(saTrxPack, dtInfo) {
    const saTrxHeader = saTrxPack?.header
    const saTrxItems = saTrxPack?.items
    const saTrxTaxes = saTrxPack?.taxes || []
    const balance = saTrxPack?.accountBalance?.balance
    const creditLimit = saTrxPack?.accountLimit?.limit
    const accountId = saTrxPack?.client?.accountId
    const maxDiscount = saTrxPack?.client?.maxDiscount
    const billAdd = saTrxPack?.formattedAddress

    saTrxHeader?.tdType === 1 || saTrxHeader?.tdType == null
      ? setCycleButtonState({ text: '123', value: 1 })
      : setCycleButtonState({ text: '%', value: 2 })


    const modifiedList = await Promise.all(
      (saTrxItems || []).map(async (item, index) => {
        const taxDetails = saTrxTaxes.filter(tax => tax.seqNo === item.seqNo) || []

        return {
          ...item,
          id: index + 1,
          basePrice: item.basePrice,
          unitPrice: item.unitPrice,
          upo: item.upo,
          vatAmount: roundTo(item.vatAmount || 0, 2),
          extendedPrice: item.extendedPrice,
          totalWeight: (item.weight || 0) * (item.qty || 0),
          serials: saTrxPack?.serials
            ?.filter(row => row.seqNo == item.seqNo)
            .map((serialDetail, index) => {
              return {
                ...serialDetail,
                id: index
              }
            }),
          priceWithVAT: calculatePrice(item, taxDetails?.[0], DIRTYFIELD_BASE_PRICE),
          totalWeightPerG: getTotPricePerG(saTrxHeader, item, DIRTYFIELD_BASE_PRICE),
          taxDetails
        }
      })
    )

    itemsUpdate.current = modifiedList
    formik.resetForm({
      values: {
        ...formik.values,
        recordId: saTrxHeader.recordId || null,
        header: {
          ...formik.values.header,
          ...saTrxHeader,
          amount: roundTo(saTrxHeader?.amount) ?? 0,
          vatAmount: roundTo(saTrxHeader?.vatAmount || 0),
          baseAmount: roundTo(saTrxHeader?.baseAmount || 0),
          billAddress: billAdd,
          currentDiscount:
            saTrxHeader?.tdType == 1 || saTrxHeader?.tdType == null
              ? roundTo(saTrxHeader?.tdAmount || 0, 5)
              : roundTo(saTrxHeader?.tdPct || 0, 5),
          tdAmount: roundTo(saTrxHeader?.tdAmount || 0, 5),
          tdPct: roundTo(saTrxHeader?.tdPct || 0, 5),
          KGmetalPrice: saTrxHeader?.metalPrice * 1000,
          subtotal: roundTo(saTrxHeader?.subtotal),
          accountId,
          commitItems: dtInfo?.record?.commitItems,
          postMetalToFinancials: dtInfo?.record?.postMetalToFinancials,
          maxDiscount: maxDiscount || 0,
          serializedAddress: '',
          balance,
          creditLimit
        },
        items: modifiedList,
        taxes: saTrxTaxes
      }
    })
  }

  async function getSalesTransactionPack(transactionId) {
    const res = await getRequest({
      extension: SaleRepository.SalesTransaction.get2,
      parameters: `_recordId=${transactionId}`
    })

    res.record.header.date = formatDateFromApi(res?.record?.header?.date)
    res.record.header.dueDate = formatDateFromApi(res?.record?.header?.dueDate)

    return res.record
  }

  const getPackData = async () => {
    const res = await getRequest({
      extension: SaleRepository.SaleTransaction.pack,
      parameters: `_functionId=${functionId}`
    })

    return res?.record
  }


  async function fillMetalPrice(baseMetalCuId) {
    if (baseMetalCuId) {
      const res = await getRequest({
        extension: MultiCurrencyRepository.Currency.get,
        parameters: `_currencyId=${baseMetalCuId}&_date=${formatDateForGetApI(
          formik.values.header.date
        )}&_rateDivision=${RateDivision.SALES}`
      })

      return res.record?.exRate * 1000
    }
  }

  async function setMetalPriceOperations() {
    const defaultMCbaseCU = systemDefaults?.list?.find(({ key }) => key === 'baseMetalCuId')
    const MCbaseCU = defaultMCbaseCU?.value ? parseInt(defaultMCbaseCU.value) : null
    if (MCbaseCU != null) {
      const kgMetalPriceValue = await fillMetalPrice(MCbaseCU)
      if (kgMetalPriceValue != null) {
        formik.setFieldValue('header.KGmetalPrice', kgMetalPriceValue)
        formik.setFieldValue('header.metalPrice', kgMetalPriceValue / 1000)
      } else {
        formik.setFieldValue('header.KGmetalPrice', 0)
        formik.setFieldValue('header.metalPrice', 0)
      }
    }
  }

  async function getAccountLimit(currencyId, accountId) {
    const res = await getRequest({
      extension: FinancialRepository.AccountCreditLimit.get,
      parameters: `_accountId=${accountId}&_currencyId=${currencyId}`
    })

    return res?.record
  }

  async function fillClientData(clientObject) {
    const clientId = clientObject?.recordId
    if (!clientId) {
      formik.setFieldValue('header.contactId', null)
      formik.setFieldValue('header.clientId', null)
      formik.setFieldValue('header.clientName', null)
      formik.setFieldValue('header.clientRef', null)
      formik.setFieldValue('header.vatNumber', '')

      return
    }

    const validSpId = await validateSalesPerson(clientObject.spId)
    const accountId = clientObject.accountId
    const currencyId = clientObject.currencyId ?? formik.values.header.currencyId ?? null
    if (!currencyId) {
      stackError({ message: labels.NoCurrencyAvailable })

      return
    }
    const accountLimit = await getAccountLimit(currencyId, accountId)
    const res = await getClientInfo(clientObject?.accountId, formik.values.header.currencyId, clientObject.billAddressId)

    formik.setValues({
      ...formik.values,
      header: {
        ...formik.values.header,
        clientId: clientObject?.recordId,
        clientName: clientObject?.name,
        clientRef: clientObject?.reference,
        isVattable: clientObject?.isSubjectToVAT || false,
        maxDiscount: clientObject?.maxDiscount,
        taxId: clientObject?.taxId,
        currencyId: currencyId,
        spId: validSpId,
        ptId: clientObject.ptId ?? defaultsDataState.ptId,
        plId: clientObject.plId ?? defaultsDataState.plId,
        szId: clientObject.szId,
        billAddressId: clientObject.billAddressId,
        billAddress: res?.address,
        creditLimit: accountLimit?.limit ?? 0,
        accountId: clientObject?.accountId,
        balance: res?.accountBalance?.balance,
        contactId: null,
        vatNumber: clientObject?.vatNumber || ''
      }
    })

  }

  async function getClientInfo(accountId, currencyId, addressId) {
    const res = await getRequest({
      extension: SaleRepository.Client.pack,
      parameters: `_accountId=${accountId}&_currencyId=${currencyId}&_addressId=${addressId || 0}`
    })

    return res?.record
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
    if (!taxId) return taxDetails

    return taxDetails.filter(t => t.taxId === taxId)
  }


  async function getItemConvertPrice(itemId, muId) {
    const res = await getRequest({
      extension: SaleRepository.ItemConvertPrice.get,
      parameters: `_itemId=${itemId}&_clientId=${formik.values.header.clientId}&_currencyId=${
        formik.values.header.currencyId
      }&_plId=${formik.values.header.plId || 0}&_muId=${muId || 0}`
    })

    return res?.record
  }

  async function getItemConvertPrice2(row) {
    const res = await getRequest({
      extension: SaleRepository.ItemConvertPrice.get2,
      parameters: `_barcode=${row?.barcode}&_clientId=${formik.values.header.clientId}&_currencyId=${formik.values.header.currencyId}&_plId=${formik.values.header.plId || 0}&_exRate=${formik.values.header.exRate}&_rateCalcMethod=${formik.values.header.rateCalcMethod}`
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
        formik.values.header.currentDiscount < 0 || formik.values.header.currentDiscount > 100
          ? 0
          : formik.values.header.currentDiscount
      currentTdAmount = (currentPctAmount * formik.values.header.subtotal) / 100
      currentDiscountAmount = currentPctAmount

      formik.setFieldValue('header.tdAmount', currentTdAmount)
      formik.setFieldValue('header.tdPct', currentPctAmount)
      formik.setFieldValue('header.currentDiscount', currentPctAmount)
    } else {
      currentTdAmount =
        formik.values.header.currentDiscount < 0 || formik.values.header.subtotal < formik.values.header.currentDiscount
          ? 0
          : formik.values.header.currentDiscount
      currentPctAmount = (currentTdAmount / formik.values.header.subtotal) * 100
      currentDiscountAmount = currentTdAmount

      formik.setFieldValue('header.tdPct', currentPctAmount)
      formik.setFieldValue('header.tdAmount', currentTdAmount)
      formik.setFieldValue('currentDiscount', currentTdAmount)
    }
    setCycleButtonState(prevState => {
      const newState = prevState.text === '%' ? { text: '123', value: 1 } : { text: '%', value: 2 }

      formik.setFieldValue('header.tdType', newState.value)
      recalcGridVat(newState.value, currentPctAmount, currentTdAmount, currentDiscountAmount)

      return newState
    })
  }

  function getItemPriceRow(newRow, dirtyField, iconClicked) {
    !reCal && setReCal(true)

    const mdAmount = checkMinMaxAmount(newRow?.mdAmount, newRow?.mdType, MDTYPE_PCT)

    const itemPriceRow = getIPR({
      priceType: newRow?.priceType,
      basePrice: newRow?.basePrice || 0,
      volume: newRow?.volume || 0,
      weight: newRow?.weight,
      unitPrice: newRow?.unitPrice || 0,
      upo: newRow?.upo || 0,
      qty: newRow?.qty || 0,
      extendedPrice: newRow?.extendedPrice,
      mdAmount,
      mdType: newRow?.mdType,
      mdValue: newRow?.mdValue,
      baseLaborPrice: newRow?.baseLaborPrice || 0,
      totalWeightPerG: newRow?.totalWeightPerG || 0,
      tdPct: formik?.values?.header?.tdPct || 0,
      dirtyField: dirtyField
    })

    const taxDetails = formik.values.header.isVattable === true && newRow.taxDetails
      ? newRow.taxDetails.map(td => ({
          ...td,
          amount: td.taxScheduleAmount
        }))
      : null

    const calculatedRow = {
      priceType: itemPriceRow?.priceType,
      basePrice: itemPriceRow?.basePrice || 0,
      unitPrice: itemPriceRow?.unitPrice || 0,
      qty: itemPriceRow?.qty || 0,
      weight: itemPriceRow?.weight || 0,
      extendedPrice: itemPriceRow?.extendedPrice || 0,
      baseLaborPrice: itemPriceRow?.baseLaborPrice || 0
    }

    const vatCalcRow = getVatCalc({
      ...calculatedRow,
      vatAmount: itemPriceRow?.vatAmount || 0,
      tdPct: formik?.values?.header?.tdPct || 0,
      taxDetails
    })

    let commonData = {
      ...newRow,
      id: newRow?.id,
      qty: itemPriceRow?.qty ? itemPriceRow?.qty : 0,
      volume: itemPriceRow?.volume ? itemPriceRow.volume : 0,
      weight: itemPriceRow?.weight ? itemPriceRow.weight : 0,
      basePrice: itemPriceRow?.basePrice ? itemPriceRow.basePrice : 0,
      unitPrice: itemPriceRow?.unitPrice ? itemPriceRow.unitPrice : 0,
      extendedPrice: itemPriceRow?.extendedPrice ? roundTo(itemPriceRow?.extendedPrice || 0, 5) : 0,
      upo: itemPriceRow?.upo,
      mdValue: itemPriceRow?.mdValue,
      mdType: itemPriceRow?.mdType,
      baseLaborPrice: itemPriceRow?.baseLaborPrice ? roundTo(itemPriceRow.baseLaborPrice) : 0,
      totalWeightPerG: itemPriceRow?.totalWeightPerG ? roundTo(itemPriceRow.totalWeightPerG) : 0,
      mdAmount: itemPriceRow?.mdAmount ? itemPriceRow.mdAmount : 0,
      vatAmount: vatCalcRow?.vatAmount ? vatCalcRow.vatAmount : 0,
      priceWithVAT: calculatePrice(newRow, taxDetails?.[0], DIRTYFIELD_BASE_PRICE),
      taxDetails: buildCalculatedTaxDetails({ ...calculatedRow, vatAmount: vatCalcRow?.vatAmount || 0 }, taxDetails)
    }

    return iconClicked ? { changes: commonData } : commonData
  }

  function calculatePrice(item = {}, taxDetails = null, dirtyField) {
    const unitPrice = item?.unitPrice ?? 0
    const priceWithVAT = item?.priceWithVAT ?? 0

    if (!taxDetails) {
      const price = priceWithVAT ? Math.abs(priceWithVAT - unitPrice) : unitPrice

      return roundTo(price)
    }

    const { amount = 0, taxBase } = taxDetails

    switch (dirtyField) {
      case DIRTYFIELD_BASE_PRICE:
        return roundTo(unitPrice * (1 + amount / 100))

      case DIRTYFIELD_UNIT_PRICE:
        if (taxBase == 1) return roundTo(priceWithVAT / (1 + amount / 100))

        if (taxBase == 2) return roundTo(priceWithVAT)

        return roundTo(priceWithVAT - unitPrice)

      default:
        return
    }
  }
  function getTotPricePerG(header, item, dirtyField) {
    const itemPriceRow = getIPR({
      priceType: item?.priceType,
      basePrice: item?.basePrice || 0,
      volume: item?.volume || 0,
      weight: item?.weight,
      unitPrice: item?.unitPrice || 0,
      upo: 0,
      qty: item?.qty || 0,
      extendedPrice: item?.extendedPrice,
      mdAmount: header?.mdAmount || 0,
      mdType: item?.mdType || 1,
      baseLaborPrice: item?.baseLaborPrice || 0,
      totalWeightPerG: item?.TotPricePerG,
      mdValue: item?.mdValue,
      tdPct: 0,
      dirtyField
    })

    return itemPriceRow?.totalWeightPerG ? roundTo(itemPriceRow.totalWeightPerG) : 0
  }

  async function getFilteredMU(itemId, msId) {
    if (!itemId) return

    const arrayMU = measurements?.filter(item => item.msId === msId) || []
    filteredMeasurements.current = arrayMU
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
      volume: roundTo(item.volume, 3) || 0,
      extendedPrice: item.extendedPrice || 0
    }))

  const subTotal = getSubtotal(parsedItemsArray)

  const miscValue = formik.values.miscAmount == 0 ? 0 : formik.values.header.miscAmount || 0

  const _footerSummary = getFooterTotals(parsedItemsArray, {
    totalQty: 0,
    totalWeight: 0,
    totalVolume: 0,
    totalUpo: 0,
    sumVat: 0,
    sumExtended: subTotal,
    tdAmount: formik.values.header.tdAmount,
    net: 0,
    miscAmount: miscValue || 0
  })

  const totalQty = reCal ? _footerSummary?.totalQty : formik.values?.header?.qty || 0
  const amount = reCal ? _footerSummary?.net : formik.values?.header.amount || 0
  const totalVolume = reCal ? _footerSummary?.totalVolume : formik.values?.header.volume || 0
  const totalWeight = reCal ? _footerSummary?.totalWeight : formik.values?.header.weight || 0
  const subtotal = reCal ? roundTo(subTotal) : formik.values?.header.subtotal || 0
  const vatAmount = reCal ? _footerSummary?.sumVat : formik.values?.header.vatAmount || 0

  function checkDiscount(typeChange, tdPct, tdAmount, currentDiscount) {
    const _discountObj = getDiscValues({
      tdAmount: currentDiscount || 0,
      tdPlain: typeChange == 1,
      tdPct: typeChange == 2,
      tdType: typeChange,
      subtotal: subtotal,
      currentDiscount: currentDiscount,
      hiddenTdPct: tdPct || 0,
      hiddenTdAmount: tdAmount || 0,
      typeChange: typeChange
    })
    formik.setFieldValue('header.tdAmount', roundTo(_discountObj?.hiddenTdAmount || 0, 5))
    formik.setFieldValue('header.tdType', _discountObj?.tdType)
    formik.setFieldValue('header.currentDiscount', roundTo(_discountObj?.currentDiscount || 0, 5))
    formik.setFieldValue('header.tdPct', roundTo(_discountObj?.hiddenTdPct || 0, 5))

    return _discountObj?.hiddenTdPct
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
        taxDetails: formik.values.header.isVattable === true && item?.taxDetails
          ? item.taxDetails.map(td => ({
              ...td,
              amount: td.taxScheduleAmount
            }))
          : null
      })
      formik.setFieldValue(`items[${index}].vatAmount`, roundTo(vatCalcRow?.vatAmount || 0, 5))
    })
  }

  async function recalcGridVat(typeChange, tdPct, tdAmount, currentDiscount) {
    const currentTdPct = checkDiscount(typeChange, tdPct, tdAmount, currentDiscount)
    recalcNewVat(currentTdPct)
  }

  function ShowMdAmountErrorMessage(actualDiscount, clientMaxDiscount, rowData, update) {
    if (actualDiscount > clientMaxDiscount) {
      formik.setFieldValue('header.mdAmount', clientMaxDiscount)
      rowData.mdAmount = clientMaxDiscount
      const data = getItemPriceRow(rowData, DIRTYFIELD_MDAMOUNT)
      update(data)
      stackError({
        message: labels.clientMaxPctDiscount + ' ' + clientMaxDiscount + '%'
      })
    }
  }

  function ShowMdValueErrorMessage(actualDiscountAmount, clientMaxDiscountValue, rowData, update) {
    if (actualDiscountAmount > clientMaxDiscountValue) {
      formik.setFieldValue('header.mdType', 2)
      formik.setFieldValue('header.mdAmount', clientMaxDiscountValue)
      rowData.mdType = 2
      rowData.mdAmount = clientMaxDiscountValue
      const data = getItemPriceRow(rowData, DIRTYFIELD_MDAMOUNT)
      update(data)
      stackError({
        message: labels.clientMaxDiscount + ' ' + clientMaxDiscountValue
      })
    }
  }

  function ShowMinPriceValueErrorMessage(minPrice, unitPrice) {
    if (parseFloat(minPrice) > 0 && parseFloat(unitPrice) < parseFloat(minPrice)) {
      stackError({
        message: `${labels.minPriceError}: ${minPrice}`
      })
    }
  }

  function checkMdAmountPct(rowData, update) {
    const maxClientAmountDiscount = rowData.unitPrice * (formik.values.header.maxDiscount / 100)
    if (!formik.values.header.maxDiscount) return
    if (rowData.mdType == MDTYPE_PCT) {
      if (rowData.mdAmount > formik.values.header.maxDiscount) {
        ShowMdValueErrorMessage(formik.values.header.maxDiscount, rowData, update)

        return false
      }
    } else {
      if (rowData.mdAmount > maxClientAmountDiscount) {
        ShowMdAmountErrorMessage(rowData.mdAmount, maxClientAmountDiscount, rowData, update)

        return false
      }
    }
  }

  async function refetchForm(recordId, callDt) {
    let dtInfo = {}
    const saTrxpack = await getSalesTransactionPack(recordId)
    if (callDt) dtInfo = await getDTD(saTrxpack.header.dtId)
    await fillForm(saTrxpack, dtInfo)
  }

  function setAddressValues(obj) {
    Object.entries(obj).forEach(([key, value]) => {
      formik.setFieldValue(`header.${key}`, value)
    })
  }

  function openAddressFilterForm() {
    stack({
      Component: AddressFilterForm,
      props: {
        maxAccess,
        labels,
        bill: true,
        form: formik.values.header,
        checkedAddressId: formik.values?.header?.billAddressId,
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
        datasetId: ResourceIds.ADDSalesTransaction
      }
    })
  }

  useEffect(() => {
    let billAdd = ''
    const { name, street1, street2, city, phone, phone2, email1 } = address
    if (name || street1 || street2 || city || phone || phone2 || email1) {
      billAdd = `${name || ''}\n${street1 || ''}\n${street2 || ''}\n${city || ''}\n${phone || ''}\n${phone2 || ''}\n${
        email1 || ''
      }`
    }

    formik.setFieldValue('header.billAddress', billAdd)
    formik.setFieldValue('header.serializedAddress', billAdd)
  }, [address])

  function getDTD(dtId) {
    if (!dtId) return

    const res = getRequest({
      extension: SaleRepository.DocumentTypeDefault.get,
      parameters: `_dtId=${dtId}`
    })

    return res
  }

  async function getSiteInfo(siteId) {
    if (!siteId) return

    const res = await getRequest({
      extension: InventoryRepository.Site.get,
      parameters: `_recordId=${siteId}`
    })

    return res?.record?.reference
  }

  async function onChangeDT(recordId) {
    const dtd = await getDTD(recordId)
    if (dtd?.record != null) {
      setMetalPriceOperations()
      setmetalPriceVisibility(true)
    } else {
      formik.setFieldValue('header.metalPrice', 0)
      formik.setFieldValue('header.KGmetalPrice', 0)
      setmetalPriceVisibility(false)
    }
    const currentSiteId = dtd?.record?.siteId || userDefaultsDataState?.siteId || null
    const siteRef = await getSiteInfo(currentSiteId)
    formik.setFieldValue('header.postMetalToFinancials', dtd?.record?.postMetalToFinancials)
    formik.setFieldValue('header.plantId', dtd?.record?.plantId || userDefaultsDataState?.plantId || null)
    const validSpId = await validateSalesPerson(dtd?.record?.spId || userDefaultsDataState?.spId)
    formik.setFieldValue('header.spId', validSpId)
    formik.setFieldValue('header.siteId', currentSiteId)
    formik.setFieldValue('header.siteRef', siteRef || '')
    formik.setFieldValue('header.commitItems', dtd?.record?.commitItems)
    fillMetalPrice()
    if (dtd?.record?.commitItems == false) {
      formik.setFieldValue('header.siteId', null)
      formik.setFieldValue('header.siteRef', '')
    }
  }

  useEffect(() => {
    formik.setFieldValue('header.qty', roundTo(totalQty))
    formik.setFieldValue('header.weight', roundTo(totalWeight, 3))
    formik.setFieldValue('header.volume', roundTo(totalVolume, 5))
    formik.setFieldValue('header.amount', roundTo(amount))

    const updatedRateRow = getRate({
      amount: amount ?? 0,
      exRate: formik.values?.header?.exRate,
      baseAmount: 0,
      rateCalcMethod: formik.values?.header?.rateCalcMethod,
      dirtyField: DIRTYFIELD_RATE
    })

    formik.setFieldValue('header.baseAmount', roundTo(updatedRateRow?.baseAmount) || 0)
    formik.setFieldValue('header.subtotal', roundTo(subtotal))
    formik.setFieldValue('header.vatAmount', roundTo(vatAmount))
  }, [totalQty, amount, totalVolume, totalWeight, subtotal, vatAmount])

  useEffect(() => {
    if (reCal) {
      let currentTdAmount = (formik.values?.header?.tdPct || 0 * subtotal) / 100
      recalcGridVat(
        formik.values.header.tdType,
        formik.values.header.tdPct,
        currentTdAmount,
        formik.values.header.currentDiscount
      )
    }
  }, [subtotal])

  useEffect(() => {
    ;(async function () {
      const res = await getPackData()
      setTaxDetails(res?.taxDetails || [])
      setMeasurements(res?.measurementUnits)
      !recordId && setMetalPriceOperations()
      !recordId && getUserDefaultsData()
      if (!recordId) {
        const defaultObj = await getDefaultsData()
        if (defaultObj.salesTD == 'True') {
          setCycleButtonState({ text: '%', value: DIRTYFIELD_TDPCT })
          formik.setFieldValue('header.tdType', 2)
        } else {
          setCycleButtonState({ text: '123', value: 1 })
          formik.setFieldValue('header.tdType', 1)
        }
      } else if (res?.measurementUnits) await refetchForm(recordId, true)
    })()
  }, [])

  useEffect(() => {
    if (formik.values?.header.dtId && !recordId) onChangeDT(formik.values?.header.dtId)
  }, [formik.values?.header.dtId])

  useEffect(() => {
    defaultsDataState && setDefaultFields()
  }, [defaultsDataState])

  async function getDefaultsData() {
    const myObject = {}

    const filteredList = systemDefaults?.list?.filter(obj => {
      return (
        obj.key === 'baseMetalCuId' ||
        obj.key === 'mc_defaultRTSA' ||
        obj.key === 'plId' ||
        obj.key === 'ptId' ||
        obj.key === 'allowSalesNoLinesTrx' ||
        obj.key === 'salesTD' ||
        obj.key === 'sdpClientName' ||
        obj.key === 'sdpItemName' ||
        obj.key === 'currencyId'
      )
    })
    filteredList.forEach(obj => {
      myObject[obj.key] =
        obj.value === 'True' || obj.value === 'False' ? obj.value : obj.value ? parseInt(obj.value) : null
    })
    setDefaultsDataState(myObject)

    return myObject
  }

  async function getUserDefaultsData() {
    const myObject = {}

    const filteredList = userDefaults?.list?.filter(obj => {
      return obj.key === 'plantId' || obj.key === 'siteId' || obj.key === 'spId'
    })
    filteredList.forEach(obj => (myObject[obj.key] = obj.value ? parseInt(obj.value) : null))
    setUserDefaultsDataState(myObject)

    return myObject
  }

  const setDefaultFields = async () => {
    if (!editMode) formik.setFieldValue('header.currencyId', defaultsDataState?.currencyId || null)
    formik.setFieldValue('header.plantId', userDefaultsDataState?.plantId || null)
    const validSpId = await validateSalesPerson(userDefaultsDataState?.spId)
    formik.setFieldValue('header.spId', validSpId)
    const currentSiteId = userDefaultsDataState?.siteId || null
    formik.setFieldValue('header.siteId', currentSiteId)
  }

  async function previewBtnClicked() {
    const data = { printStatus: 2, recordId: formik.values.header.recordId }

    await postRequest({
      extension: SaleRepository.FlagTR,
      record: JSON.stringify(data)
    })

    invalidate()
  }

  async function updateValues(fields) {
    Object.entries(fields).forEach(([key, val]) => {
      formik.setFieldValue(`header.${key}`, val)
    })
  }


  return (
    <FormShell
      resourceId={getResourceId(parseInt(functionId))}
      form={formik}
      functionId={functionId}
      maxAccess={maxAccess}
      previewReport={editMode}
      previewBtnClicked={previewBtnClicked}
      actions={actions}
      editMode={editMode}
      disabledSubmit={isPosted}
      isWorkFlow={true}
    >
      <VertLayout>
        <Fixed>
          <Grid container spacing={2}>
            <Grid item xs={3}>
              <ResourceComboBox
                endpointId={SaleRepository.SaleTransaction.pack}
                parameters={`_functionId=${functionId}`}
                reducer={response => response?.record?.documentTypes}
                filter={!editMode ? item => item.activeStatus === 1 : undefined}
                name='header.dtId'
                readOnly={editMode || formik.values.items?.some(item => item.sku)}
                label={labels.documentType}
                columnsInDropDown={[
                  { key: 'reference', value: 'Reference' },
                  { key: 'name', value: 'Name' }
                ]}
                valueField='recordId'
                displayField={['reference', 'name']}
                values={formik.values.header}
                maxAccess={maxAccess}
                onChange={async (_, newValue) => {
                  await changeDT(newValue)
                  const recordId = newValue ? newValue.recordId : null
                  await formik.setFieldValue('header.dtId', recordId)
                  if (!newValue) {
                    formik.setFieldValue('header.dtId', null)
                    formik.setFieldValue('header.siteId', null)
                    formik.setFieldValue('header.metalPrice', 0)
                    formik.setFieldValue('header.KGmetalPrice', 0)
                    setmetalPriceVisibility(false)
                  }
                }}
                error={formik?.touched?.header?.dtId && Boolean(formik?.errors?.header?.dtId)}
              />
            </Grid>
            <Grid item xs={3}>
              <ResourceComboBox
                endpointId={SaleRepository.SaleTransaction.pack}
                parameters={`_functionId=${functionId}`}
                reducer={response => response?.record?.salesPeople}
                name='header.spId'
                readOnly={isPosted}
                label={labels.salesPerson}
                filter={!editMode ? item => !item.isInactive : undefined}
                columnsInDropDown={[
                  { key: 'spRef', value: 'Reference' },
                  { key: 'name', value: 'Name' }
                ]}
                valueField='recordId'
                displayField='name'
                values={formik.values.header}
                maxAccess={maxAccess}
                displayFieldWidth={1.5}
                onChange={(_, newValue) => {
                  formik.setFieldValue('header.spId', newValue ? newValue.recordId : null)
                }}
                error={formik?.touched?.header?.spId && Boolean(formik?.errors?.header?.spId)}
              />
            </Grid>
            <Grid item xs={3}>
              <ResourceComboBox
                endpointId={SaleRepository.SaleTransaction.pack}
                parameters={`_functionId=${functionId}`}
                reducer={response => response?.record?.plants}
                name='header.plantId'
                label={labels.plant}
                columnsInDropDown={[
                  { key: 'reference', value: 'Reference' },
                  { key: 'name', value: 'Name' }
                ]}
                readOnly={isPosted}
                values={formik.values.header}
                valueField='recordId'
                displayField={['reference', 'name']}
                maxAccess={maxAccess}
                onChange={(_, newValue) => {
                  formik.setFieldValue('header.plantId', newValue ? newValue.recordId : null)
                }}
                displayFieldWidth={2}
                error={formik?.touched?.header?.plantId && Boolean(formik?.errors?.header?.plantId)}
              />
            </Grid>
            <Grid item xs={2}>
              <ResourceComboBox
                endpointId={SaleRepository.SaleTransaction.pack}
                parameters={`_functionId=${functionId}`}
                reducer={response => response?.record?.currencies}
                name='header.currencyId'
                label={labels.currency}
                filter={item => item.currencyType == 1}
                valueField='recordId'
                displayField={['reference', 'name']}
                readOnly={isPosted}
                columnsInDropDown={[
                  { key: 'reference', value: 'Reference' },
                  { key: 'name', value: 'Name' }
                ]}
                required
                values={formik.values.header}
                maxAccess={maxAccess}
                onChange={async (_, newValue) => {
                  await getMultiCurrencyFormData(
                    newValue?.recordId,
                    formik.values.header?.date,
                    RateDivision.FINANCIALS
                  )
                  formik.setFieldValue('header.currencyId', newValue?.recordId || null)
                  formik.setFieldValue('header.currencyName', newValue?.name)
                }}
                error={formik.touched?.header?.currencyId && Boolean(formik.errors?.header?.currencyId)}
              />
            </Grid>
            <Grid item xs={1}>
              <CustomButton
                image='popup.png'
                tooltipText={platformLabels.add}
                onClick={() => openMCRForm(formik.values.header)}
                disabled={
                  formik.values.header.currencyId === defaultsDataState?.currencyId
                }
              />
            </Grid>
            <Grid item xs={2}>
              <CustomTextField
                name='header.reference'
                label={labels.reference}
                value={formik?.values?.header?.reference}
                maxAccess={!editMode && maxAccess}
                readOnly={editMode}
                onChange={formik.handleChange}
                onClear={() => formik.setFieldValue('header.reference', '')}
                error={formik?.touched?.header?.reference && Boolean(formik?.errors?.header?.reference)}
              />
            </Grid>
            <Grid item xs={2}>
              <CustomDatePicker
                name='header.date'
                required
                label={labels.date}
                readOnly={isPosted}
                value={formik?.values?.header?.date}
                onChange={async (e, newValue) => {
                  formik.setFieldValue('header.date', newValue)
                  await getMultiCurrencyFormData(formik.values.header.currencyId, newValue, RateDivision.FINANCIALS)
                }}
                editMode={editMode}
                maxAccess={maxAccess}
                onClear={() => formik.setFieldValue('header.date', null)}
                error={formik.touched?.header?.date && Boolean(formik.errors?.header?.date)}
              />
            </Grid>
            <Grid item xs={4}>
              <ResourceComboBox
                endpointId={SaleRepository.SaleTransaction.pack}
                parameters={`_functionId=${functionId}`}
                triggerOnDefault={formik.values.header.siteId && !formik.values.header.siteRef}
                reducer={response => response?.record?.sites}
                name='header.siteId'
                label={labels.site}
                columnsInDropDown={[
                  { key: 'reference', value: 'Reference' },
                  { key: 'name', value: 'Name' }
                ]}
                values={formik.values.header}
                valueField='recordId'
                displayField={['reference', 'name']}
                maxAccess={maxAccess}
                readOnly={
                  isPosted ||
                  formik.values.items?.some(item => item.sku) ||
                  (formik?.values?.header?.dtId && !formik?.values?.header?.commitItems)
                }
                required={
                  !formik?.values?.header.dtId ||
                  (formik?.values?.header.dtId && formik?.values?.header.commitItems == true)
                }
                onChange={(_, newValue) => {
                  formik.setFieldValue('header.siteId', newValue ? newValue.recordId : null)
                  formik.setFieldValue('header.siteRef', newValue ? newValue.reference : null)
                  formik.setFieldValue('header.siteName', newValue ? newValue.name : null)
                }}
                error={formik?.touched?.header?.siteId && Boolean(formik.errors?.header?.siteId)}
              />
            </Grid>
            <Grid item xs={2}>
              <CustomNumberField
                name='header.creditLimit'
                maxAccess={maxAccess}
                label={labels.creditLimit}
                value={formik.values.header.creditLimit}
                readOnly
              />
            </Grid>
            <Grid item xs={2}>
              <ResourceComboBox
                endpointId={SaleRepository.SaleTransaction.pack}
                parameters={`_functionId=${functionId}`}
                reducer={response => response?.record?.saleZones}
                name='header.szId'
                label={labels.saleZone}
                readOnly={isPosted}
                columnsInDropDown={[{ key: 'name', value: 'Name' }]}
                valueField='recordId'
                displayField='name'
                values={formik.values.header}
                maxAccess={maxAccess}
                onChange={(_, newValue) => {
                  formik.setFieldValue('header.szId', newValue ? newValue.recordId : null)
                }}
                error={formik?.touched?.header?.szId && Boolean(formik?.errors?.header?.szId)}
              />
            </Grid>
            <Grid item xs={4}>
              <ResourceLookup
                endpointId={SaleRepository.Client.snapshot}
                name='header.clientId'
                label={labels.client}
                valueField='reference'
                displayField='name'
                valueShow='clientRef'
                secondValueShow='clientName'
                formObject={formik.values.header}
                form={formik}
                firstFieldWidth={4}
                columnsInDropDown={[
                  { key: 'reference', value: 'Reference' },
                  { key: 'name', value: 'Name', grid: 8 },
                  { key: 'szName', value: 'Sales Zone' },
                  { key: 'keywords', value: 'Keywords' },
                  { key: 'cgName', value: 'Client Group' }
                ]}
                onChange={(_, newValue) => {
                  fillClientData(newValue)
                }}
                secondField={{
                  name: 'header.clientName',
                  editable: true,
                  onChange: (name, value) => {
                    formik.setFieldValue('header.clientName', value)
                  }
                }}
                maxAccess={maxAccess}
                required
                autoSelectFistValue={!formik.values.clientId}
                readOnly={formik.values.items.length > 0 && formik.values.items[0].sku}
                displayFieldWidth={5}
                editMode={editMode}
                error={formik.touched?.header?.clientId && Boolean(formik.errors?.header?.clientId)}
              />
            </Grid>
            <Grid item xs={1}>
              <CustomButton
                onClick={() => {
                  stack({
                    Component: ChangeClient,
                    props: {
                      formValues: formik.values.header,
                      onSubmit: fields => updateValues(fields)
                    }
                  })
                }}
                image='popup.png'
                disabled={
                  !(
                    (editMode && !isPosted && formik.values.header.clientId) ||
                    (!editMode &&
                      formik.values.header.clientId &&
                      formik.values.items?.length > 0 &&
                      formik.values.items?.some(item => item?.itemId))
                  )
                }
                tooltipText={platformLabels.editClient}
              />
            </Grid>
            <Grid item xs={1}>
              <CustomCheckBox
                name='header.isVattable'
                value={formik.values?.header?.isVattable}
                onChange={event => formik.setFieldValue('header.isVattable', event.target.checked)}
                label={labels.VAT}
                maxAccess={maxAccess}
                disabled={formik?.values?.items && formik?.values?.items[0]?.itemId}
              />
            </Grid>
            <Grid item xs={2}>
              <ResourceComboBox
                endpointId={SaleRepository.SaleTransaction.pack}
                parameters={`_functionId=${functionId}`}
                reducer={response => response?.record?.taxSchedules}
                name='header.taxId'
                label={labels.tax}
                valueField='recordId'
                displayField={['name']}
                readOnly
                values={formik.values.header}
                error={formik?.touched?.header?.taxId && Boolean(formik?.errors?.header?.taxId)}
                maxAccess={maxAccess}
              />
            </Grid>
            <Grid item xs={2}>
              <ResourceComboBox
                endpointId={formik?.values?.header?.clientId && SaleRepository.Contact.contact}
                parameters={`_clientId=${formik?.values?.header?.clientId}`}
                name='header.contactId'
                label={labels.contact}
                valueField='recordId'
                readOnly={isPosted}
                displayField={['reference', 'name']}
                displayFieldWidth={2}
                columnsInDropDown={[
                  { key: 'reference', value: 'Reference' },
                  { key: 'name', value: 'Name' }
                ]}
                values={formik.values.header}
                maxAccess={maxAccess}
                onChange={(_, newValue) => {
                  formik.setFieldValue('header.contactId', newValue?.recordId || null)
                }}
                error={formik?.touched?.header?.contactId && Boolean(formik?.errors?.header?.contactId)}
              />
            </Grid>
            <Grid item xs={2}>
              <CustomTextField
                name='header.vatNumber'
                label={labels.vatNo}
                maxLength={30}
                value={formik.values.header.vatNumber}
                readOnly={isPosted}
                maxAccess={maxAccess}
                onChange={formik.handleChange}
                onClear={() => formik.setFieldValue('header.vatNumber', '')}
                error={formik?.touched?.header?.vatNumber && Boolean(formik?.errors?.header?.vatNumber)}
              />
            </Grid>
            <Grid item xs={3}>
              {metalPriceVisibility && (
                <CustomNumberField
                  name='header.KGmetalPrice'
                  label={labels.metalPrice}
                  value={formik.values.header.KGmetalPrice}
                  maxAccess={maxAccess}
                  readOnly
                />
              )}
            </Grid>
          </Grid>
        </Fixed>
        <Grow>
          <DataGrid
            onChange={(value, action, row) => {
              formik.setFieldValue('items', value)
              itemsUpdate.current = value
              if (action === 'delete') {
                const filteredItems = formik.values.items.filter(item => item.id !== row.id)

                formik.setFieldValue('items', filteredItems)
                setReCal(true)
              }
            }}
            enableFilters
            value={formik.values.items}
            error={formik.errors.items}
            initialValues={initialValues?.items[0]}
            onSelectionChange={(row, update, field) => {
              if (field == 'muRef') getFilteredMU(row?.itemId, row?.msId)
            }}
            onRowLeave={row => {
              if (popExtendedPriceWarning && row?.itemId && Number(row.extendedPrice) == 0) stackError({ message: labels.itemNotPriced })
            }}
            name='items'
            showCounterColumn={true}
            columns={columns.filter(col => !(col.name === 'barcodeLookup' && isPosted))}
            maxAccess={maxAccess}
            allowDelete={!isPosted}
            allowAddNewLine={!isPosted}
            disabled={
              isPosted ||
              !formik.values?.header?.currencyId ||
              !formik.values?.header?.clientId ||
              (!(formik.values?.header?.dtId && !formik.values?.header?.commitItems) && !formik.values?.header?.siteId)
            }
          />
        </Grow>
        <Fixed>
          <Grid container spacing={2} sx={{ pt: 2 }}>
            <Grid item xs={4}>
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <CustomTextArea
                    name='header.billAddress'
                    label={labels.billTo}
                    value={formik.values.header.billAddress}
                    rows={3}
                    maxLength='100'
                    readOnly={!formik.values.header.clientId || isPosted}
                    maxAccess={maxAccess}
                    viewDropDown={formik.values.header.clientId}
                    viewAdd={formik.values.header.clientId && !editMode}
                    onChange={e => formik.setFieldValue('header.billAddress', e.target.value)}
                    onClear={() => formik.setFieldValue('header.billAddress', '')}
                    onDropDown={() => openAddressFilterForm()}
                    handleAddAction={() => openAddressForm()}
                    error={formik?.touched?.header?.billAddress && Boolean(formik?.errors?.header?.billAddress)}
                  />
                </Grid>
                <Grid item xs={12}>
                  <CustomTextArea
                    name='header.description'
                    label={labels.description}
                    value={formik.values.header.description}
                    rows={3}
                    readOnly={isPosted}
                    maxAccess={maxAccess}
                    onChange={e => formik.setFieldValue('header.description', e.target.value)}
                    onClear={() => formik.setFieldValue('header.description', '')}
                    error={formik?.touched?.header?.description && Boolean(formik?.errors?.header?.description)}
                  />
                </Grid>
              </Grid>
            </Grid>
            <Grid item xs={2}></Grid>
            <Grid item xs={3}>
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <CustomNumberField
                    name='header.qty'
                    maxAccess={maxAccess}
                    label={labels.totQty}
                    value={totalQty}
                    readOnly
                  />
                </Grid>
                <Grid item xs={12}>
                  <CustomNumberField
                    name='header.volume'
                    maxAccess={maxAccess}
                    label={labels.totVolume}
                    value={totalVolume}
                    decimalScale={5}
                    readOnly
                  />
                </Grid>
                <Grid item xs={12}>
                  <CustomNumberField
                    name='header.weight'
                    maxAccess={maxAccess}
                    label={labels.totWeight}
                    value={totalWeight}
                    decimalScale={3}
                    readOnly
                  />
                </Grid>
                <Grid item xs={12}>
                  <CustomNumberField
                    name='header.balance'
                    maxAccess={maxAccess}
                    label={labels.balance}
                    value={formik.values.header.balance}
                    readOnly
                  />
                </Grid>
              </Grid>
            </Grid>
            <Grid item xs={3}>
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <CustomNumberField
                    name='header.subTotal'
                    maxAccess={maxAccess}
                    label={labels.subtotal}
                    value={subtotal}
                    readOnly
                  />
                </Grid>
                <Grid item xs={12}>
                  <CustomNumberField
                    name='header.discount'
                    maxAccess={maxAccess}
                    label={labels.discount}
                    value={formik.values.header.currentDiscount}
                    displayCycleButton={true}
                    cycleButtonLabel={cycleButtonState.text}
                    decimalScale={2}
                    readOnly={isPosted}
                    handleButtonClick={handleButtonClick}
                    iconKey={cycleButtonState.text}
                    ShowDiscountIcons={true}
                    onChange={e => {
                      let discount = e.target.value
                      if (formik.values.header.tdType == DIRTYFIELD_TDPCT) {
                        if (discount < 0 || discount > 100) discount = 0
                        formik.setFieldValue('header.tdPct', discount)
                      } else {
                        if (discount < 0 || formik.values.header.subtotal < discount) discount = 0
                        formik.setFieldValue('header.tdAmount', discount)
                      }
                      formik.setFieldValue('header.currentDiscount', discount)
                    }}
                    onBlur={async e => {
                      let discountAmount = e.target.value
                      let tdPct = e.target.value
                      let tdAmount = e.target.value

                      if (formik.values.header.tdType == DIRTYFIELD_TDPLAIN) {
                        tdPct = (discountAmount / subtotal) * 100
                        formik.setFieldValue('header.tdPct', tdPct)
                      }

                      if (formik.values.header.tdType == DIRTYFIELD_TDPCT) {
                        tdAmount = (discountAmount * subtotal) / 100
                        formik.setFieldValue('header.tdAmount', tdAmount)
                      }
                      setReCal(true)
                      await recalcGridVat(formik.values.header.tdType, tdPct, tdAmount, discountAmount)
                    }}
                    onClear={() => {
                      formik.setFieldValue('header.tdAmount', 0)
                      formik.setFieldValue('header.tdPct', 0)
                      recalcGridVat(formik.values.header.tdType, 0, 0, 0)
                    }}
                  />
                </Grid>
                <Grid item xs={12}>
                  <CustomNumberField
                    name='header.miscAmount'
                    maxAccess={maxAccess}
                    label={labels.misc}
                    value={formik.values.header.miscAmount}
                    decimalScale={2}
                    readOnly={isPosted}
                    onChange={e => {
                      formik.setFieldValue('header.miscAmount', e.target.value)

                      const updatedRateRow = getRate({
                        amount: e.target.value ?? 0,
                        exRate: formik.values?.exRate,
                        baseAmount: 0,
                        rateCalcMethod: formik.values?.rateCalcMethod,
                        dirtyField: DIRTYFIELD_RATE
                      })
                      formik.setFieldValue('header.baseAmount', roundTo(updatedRateRow?.baseAmount) || 0)
                    }}
                    onBlur={async () => {
                      setReCal(true)
                    }}
                    onClear={() => formik.setFieldValue('header.miscAmount', 0)}
                    error={formik?.touched?.header?.miscAmount && Boolean(formik?.errors?.header?.miscAmount)}
                  />
                </Grid>
                <Grid item xs={12}>
                  <CustomNumberField
                    name='header.vatAmount'
                    maxAccess={maxAccess}
                    label={labels.VAT}
                    value={vatAmount}
                    readOnly
                  />
                </Grid>
                <Grid item xs={12}>
                  <CustomNumberField
                    name='header.amount'
                    maxAccess={maxAccess}
                    label={labels.net}
                    value={amount}
                    readOnly
                  />
                </Grid>
              </Grid>
            </Grid>
          </Grid>
        </Fixed>
      </VertLayout>
    </FormShell>
  )
}
SaleTransactionForm.width = 1330
SaleTransactionForm.height = 720
