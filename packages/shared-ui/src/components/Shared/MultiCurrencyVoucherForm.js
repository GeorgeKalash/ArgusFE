import { Grid } from '@mui/material'
import { useContext, useEffect } from 'react'
import * as yup from 'yup'
import toast from 'react-hot-toast'
import FormShell from '@argus/shared-ui/src/components/Shared/FormShell'
import { DataGrid } from '@argus/shared-ui/src/components/Shared/DataGrid'
import ResourceComboBox from '@argus/shared-ui/src/components/Shared/ResourceComboBox'
import { ResourceLookup } from '@argus/shared-ui/src/components/Shared/ResourceLookup'
import CustomTextField from '@argus/shared-ui/src/components/Inputs/CustomTextField'
import CustomTextArea from '@argus/shared-ui/src/components/Inputs/CustomTextArea'
import CustomDatePicker from '@argus/shared-ui/src/components/Inputs/CustomDatePicker'
import CustomNumberField from '@argus/shared-ui/src/components/Inputs/CustomNumberField'
import { VertLayout } from '@argus/shared-ui/src/components/Layouts/VertLayout'
import { Fixed } from '@argus/shared-ui/src/components/Layouts/Fixed'
import { Grow } from '@argus/shared-ui/src/components/Layouts/Grow'
import { RequestsContext } from '@argus/shared-providers/src/providers/RequestsContext'
import { ControlContext } from '@argus/shared-providers/src/providers/ControlContext'
import { DefaultsContext } from '@argus/shared-providers/src/providers/DefaultsContext'
import { useInvalidate } from '@argus/shared-hooks/src/hooks/resource'
import { useForm } from '@argus/shared-hooks/src/hooks/form'
import { useDocumentType } from '@argus/shared-hooks/src/hooks/documentReferenceBehaviors'
import useResourceParams from '@argus/shared-hooks/src/hooks/useResourceParams'
import useSetWindow from '@argus/shared-hooks/src/hooks/useSetWindow'
import { useRecordLock } from '@argus/shared-hooks/src/hooks/useRecordLock'
import { ResourceIds } from '@argus/shared-domain/src/resources/ResourceIds'
import { SystemFunction } from '@argus/shared-domain/src/resources/SystemFunction'
import { RateDivision } from '@argus/shared-domain/src/resources/RateDivision'
import { createConditionalSchema } from '@argus/shared-domain/src/lib/validation'
import { formatDateForGetApI, formatDateFromApi, formatDateToApi } from '@argus/shared-domain/src/lib/date-helper'
import { roundTo } from '@argus/shared-domain/src/lib/numberField-helper'
import { DIRTYFIELD_RATE, getRate } from '@argus/shared-utils/src/utils/RateCalculator'
import { FinancialRepository } from '@argus/repositories/src/repositories/FinancialRepository'
import { MultiCurrencyRepository } from '@argus/repositories/src/repositories/MultiCurrencyRepository'

export default function MultiCurrencyVoucherForm({ recordId, functionId, window }) {
  const { getRequest, postRequest } = useContext(RequestsContext)
  const { platformLabels } = useContext(ControlContext)
  const { systemDefaults, userDefaults } = useContext(DefaultsContext)

  const { labels, access } = useResourceParams({
    datasetId: ResourceIds.MultiCurrencyRV,
    DatasetIdAccess: functionId == SystemFunction.MultiCurrencyVoucherReceipt ? ResourceIds.MultiCurrencyRV : ResourceIds.MultiCurrencyPV,
    editMode: !!recordId
  })

  const config = {
    [SystemFunction.MultiCurrencyVoucherReceipt]: {
      resourceId: ResourceIds.MultiCurrencyRV,
      glResourceId: ResourceIds.GLMultiCurrencyRV,
      endpoints: FinancialRepository.MultiCurrencyReceiptVoucher,
      titleKey: labels.multicurrencyRV
    },
    [SystemFunction.MultiCurrencyVoucherPayment]: {
      resourceId: ResourceIds.MultiCurrencyPV,
      glResourceId: ResourceIds.GLMultiCurrencyPV,
      endpoints: FinancialRepository.MultiCurrencyPaymentVoucher,
      titleKey: labels.multicurrencyPV
    }
  }

  const { resourceId, glResourceId, endpoints, titleKey } = config[Number(functionId)]

  const plantId = parseInt(userDefaults?.list?.find(obj => obj.key === 'plantId')?.value) || null
  const rateTypeId = parseInt(systemDefaults?.list?.find(obj => obj.key === 'mc_defaultRTFI')?.value) || null
  const baseCurrencyId = parseInt(systemDefaults?.list?.find(obj => obj.key === 'baseCurrencyId')?.value) || null


  useSetWindow({ title: titleKey, window })

  const { documentType, maxAccess, changeDT } = useDocumentType({
    functionId,
    access,
    enabled: !recordId,
    objectName: 'header'
  })

  const invalidate = useInvalidate({ endpointId: endpoints.page })

  const conditions = {
    paymentMethod: row => row?.paymentMethod,
    cashAccountId: row => row?.cashAccountId,
    currencyId: row => row?.currencyId,
    amount: row => row?.amount,
    exRate: row => row?.exRate
  }

  const { schema, requiredFields } = createConditionalSchema(conditions, true, maxAccess, 'items')

  const initialValues = {
    recordId: recordId || null,
    header: {
      recordId: recordId || null,
      functionId: Number(functionId),
      dtId: null,
      reference: '',
      date: new Date(),
      status: 1,
      plantId,
      accountId: null,
      collectorId: null,
      currencyId: null,
      amount: null,
      exRate: 1,
      rateCalcMethod: 1,
      baseAmount: 0
    },
    items: [
      {
        id: 1,
        trxId: recordId || 0,
        seqNo: 1,
        paymentMethod: null,
        cashAccountId: null,
        currencyId: null,
        amount: null,
        exRate: null,
        rateCalcMethod: 1,
        accountCurrencyAmount: 0,
        notes: ''
      }
    ]
  }

  const { formik } = useForm({
    behavior: { key: 'header.dtId', value: documentType?.dtId, fieldBehavior: documentType?.reference },
    initialValues,
    maxAccess,
    validationSchema: yup.object({
      header: yup.object({
        date: yup.date().required(),
        accountId: yup.number().required(),
        currencyId: yup.number().required()
      }),
      items: yup.array().of(schema)
    }),
    conditionSchema: ['items'],
    onSubmit: async obj => {
      const response = await postRequest({
        extension: endpoints.set2,
        record: JSON.stringify(getPayload(obj))
      })

      toast.success(obj?.header?.recordId ? platformLabels.Edited : platformLabels.Added)
      await refetchForm(response?.recordId)
      invalidate()
    }
  })

  const editMode = !!formik.values?.header?.recordId
  const isPosted = formik.values.header.status == 3

  const convertAmount = ({ amount, exRate, rateCalcMethod }, decimals) => {
    if (!amount || !exRate || !rateCalcMethod) return 0

    const result = getRate({
      amount,
      exRate,
      baseAmount: 0,
      rateCalcMethod,
      dirtyField: DIRTYFIELD_RATE
    })

    return roundTo(result?.baseAmount, decimals) || 0
  }

  const headerDecimals = formik?.values?.header?.currencyDecimals

  const total =
    roundTo(
      (formik.values.items || []).reduce(
        (sum, row) => sum + (Number(row.accountCurrencyAmount) || 0),
        0
      ),
      headerDecimals
    ) || 0
    
  const getPayload = obj => ({
    header: {
      ...obj.header,
      date: formatDateToApi(obj.header.date),
      amount: total,
      baseAmount: convertAmount({
        amount: total,
        exRate: formik.values.header.exRate,
        rateCalcMethod: formik.values.header.rateCalcMethod
      })
    },
    items: (obj?.items || [])
      .filter(row => Object.values(requiredFields)?.every(fn => fn(row)))
      .map(({ id, ...row }, index) => ({
        ...row,
        trxId: obj?.header?.recordId || 0,
        seqNo: index + 1
      }))
  })

  const { releaseLock } = useRecordLock({
    recordId,
    reference: formik.values?.header?.reference,
    resourceId,
    enabled: !!recordId && !isPosted
  })

  async function refetchForm(recordId) {
    const { record } = await getRequest({
      extension: endpoints.get2,
      parameters: `_recordId=${recordId}`
    })

    if (!record) return

    formik.resetForm({
      values: {
        recordId: record.header?.recordId,
        header: {
          ...record.header,
          date: formatDateFromApi(record.header?.date)
        },
        items: record.items?.length
          ? record.items.map((item, index) => ({ ...item, id: index + 1, exRate: roundTo(item?.exRate, item?.decimals) }))
          : initialValues.items
      }
    })
  }

  async function getHeaderRate(headerCurrencyId, date) {
    if (!(headerCurrencyId && date)) return { exRate: null, rateCalcMethod: null }

    const res = await getRequest({
      extension: MultiCurrencyRepository.Currency.get,
      parameters: `_currencyId=${headerCurrencyId}&_date=${formatDateForGetApI(date)}&_rateDivision=${RateDivision.FINANCIALS}`
    })

    return {
      exRate: res?.record?.exRate || null,
      rateCalcMethod: res?.record?.rateCalcMethod || null
    }
  }

  async function getMultiCurrencyFormData(headerCurrencyId, row, date) {
    if (!(headerCurrencyId && row.currencyId && date)) return { exRate: null, rateCalcMethod: null, accountCurrencyAmount: 0 }
    if (row.currencyId === headerCurrencyId) {
      return { exRate: 1, rateCalcMethod: 1, accountCurrencyAmount: roundTo(row.amount, headerDecimals) || 0 }
    }

    const res = await getRequest({
      extension: MultiCurrencyRepository.McrInfo.get,
      parameters: `_fromCurrencyId=${row.currencyId}&_toCurrencyId=${headerCurrencyId}&_date=${formatDateForGetApI(date)}&_rateTypeId=${rateTypeId}`
    })

    const rate = {
      exRate: roundTo(res?.record?.exRate, row?.decimals),
      rateCalcMethod: res?.record?.rateCalcMethod || null
    }

    return { ...rate, accountCurrencyAmount: convertAmount({ amount: roundTo(row.amount, row?.decimals), ...rate }, headerDecimals) }
  }

  const recalcRows = (headerCurrencyId, date) =>
    Promise.all(
      formik.values.items.map(async row => ({ ...row, ...(await getMultiCurrencyFormData(headerCurrencyId, row, date)) }))
    )

  const onPost = async () => {
    await postRequest({
      extension: endpoints.post,
      record: JSON.stringify({ recordId: formik?.values?.header?.recordId })
    })
    toast.success(platformLabels.Posted)
    await releaseLock()
    invalidate()
    await refetchForm(formik?.values?.header?.recordId)
  }

  const onUnpost = async () => {
    await postRequest({
      extension: endpoints.unpost,
      record: JSON.stringify({ recordId: formik?.values?.header?.recordId })
    })
    toast.success(platformLabels.Unposted)
    invalidate()
    await refetchForm(formik?.values?.header?.recordId)
  }

  useEffect(() => {
    if (recordId) refetchForm(recordId)
  }, [])

  const columns = [
    {
      component: 'resourcecombobox',
      label: labels.paymentMethod,
      name: 'paymentMethod',
      props: {
        endpointId: FinancialRepository.MultiCurrencyVoucher.pack,
        parameters: `_functionId=${functionId}`,
        reducer: response => response?.record?.paymentMethods,
        valueField: 'key',
        displayField: 'value',
        mapping: [
          { from: 'key', to: 'paymentMethod' },
          { from: 'value', to: 'paymentMethodName' }
        ]
      }
    },
    {
      component: 'resourcecombobox',
      label: labels.cashAccount,
      name: 'cashAccountId',
      props: {
        endpointId: FinancialRepository.MultiCurrencyVoucher.pack,
        parameters: `_functionId=${functionId}`,
        reducer: response => response?.record?.cashAccounts,
        valueField: 'recordId',
        displayField: 'reference',
        displayFieldWidth: 2.5,
        columnsInDropDown: [
          { key: 'reference', value: 'Reference' },
          { key: 'name', value: 'Name' }
        ],
        mapping: [
          { from: 'recordId', to: 'cashAccountId' },
          { from: 'reference', to: 'cashAccountRef' },
          { from: 'name', to: 'cashAccountName' }
        ]
      }
    },
    {
      component: 'resourcecombobox',
      label: labels.currency,
      name: 'currencyId',
      props: {
        endpointId: FinancialRepository.MultiCurrencyVoucher.pack,
        parameters: `_functionId=${functionId}`,
        reducer: response => response?.record?.currencies,
        valueField: 'recordId',
        displayField: 'reference',
        displayFieldWidth: 2,
        columnsInDropDown: [
          { key: 'reference', value: 'Reference' },
          { key: 'name', value: 'Name' }
        ],
        mapping: [
          { from: 'recordId', to: 'currencyId' },
          { from: 'reference', to: 'currencyRef' },
          { from: 'name', to: 'currencyName' },
          { from: 'decimals', to: 'decimals' },
        ]
      },
      onChange: async ({ row: { update, newRow } }) => {
        const rate = await getMultiCurrencyFormData(
          formik.values.header.currencyId,
          newRow,
          formik.values.header.date
        )

        update({
          ...rate,
          decimals: newRow?.decimals
        })
      }
    },
    {
      component: 'numberfield',
      label: labels.amount,
      name: 'amount',
      updateOn: 'blur',
      props: {
        onCondition: row => {
          return {
            decimalScale: row?.decimals
          }
        },
        maxLength: 12, 
        allowNegative: false
      },
      onChange: async ({ row: { update, newRow } }) => {
        update({ accountCurrencyAmount: convertAmount({ ...newRow, amount: roundTo(newRow.amount, newRow?.decimals) }, headerDecimals) })
      }
    },
    {
      component: 'numberfield',
      label: labels.exRate,
      name: 'exRate',
      props: {
        onCondition: row => {
          return {
            decimalScale: row?.decimals
          }
        },
        maxLength: 18, 
        allowNegative: false
      },
      onChange: async ({ row: { update, newRow } }) => {
        update({ accountCurrencyAmount: convertAmount({ ...newRow, amount: roundTo(newRow.amount, newRow?.decimals) }, headerDecimals) })
      }
    },
    {
      component: 'numberfield',
      label: labels.accountCurrencyAmount,
      name: 'accountCurrencyAmount',
      props: {
        onCondition: () => ({
          decimalScale: headerDecimals
        }),
        readOnly: true
      }
    },
    {
      component: 'textfield',
      label: labels.notes,
      name: 'notes',
      flex: 1.5
    }
  ]

  const actions = [
    {
      key: 'Locked',
      condition: isPosted,
      onClick: 'onUnpostConfirmation',
      onSuccess: onUnpost,
      disabled: !editMode
    },
    {
      key: 'Unlocked',
      condition: !isPosted,
      onClick: onPost,
      disabled: !editMode
    },
    {
      key: 'GL',
      condition: true,
      onClick: 'onClickGL',
      datasetId: glResourceId,
      valuesPath: formik.values.header,
      disabled: !editMode
    },
    {
      key: 'FI Trx',
      condition: true,
      onClick: 'onClickIT',
      valuesPath: formik.values.header,
      disabled: !editMode
    }
  ]

  return (
    <FormShell
      resourceId={resourceId}
      form={formik}
      maxAccess={maxAccess}
      actions={actions}
      previewReport={editMode}
      editMode={editMode}
      functionId={functionId}
      disabledSubmit={isPosted}
    >
      <VertLayout>
        <Fixed>
          <Grid container spacing={2}>
            <Grid item xs={6}>
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <ResourceComboBox
                    endpointId={FinancialRepository.MultiCurrencyVoucher.pack}
                    parameters={`_functionId=${functionId}`}
                    reducer={response => response?.record?.documentTypes}
                    filter={!editMode ? item => item.activeStatus === 1 : undefined}
                    name='header.dtId'
                    label={labels.docType}
                    readOnly={editMode}
                    valueField='recordId'
                    displayField={['reference', 'name']}
                    columnsInDropDown={[
                      { key: 'reference', value: 'Reference' },
                      { key: 'name', value: 'Name' }
                    ]}
                    values={formik.values.header}
                    maxAccess={maxAccess}
                    onChange={(_, newValue) => {
                      changeDT(newValue)
                      formik.setFieldValue('header.dtId', newValue?.recordId || null)
                    }}
                    error={formik.touched.header?.dtId && Boolean(formik.errors.header?.dtId)}
                  />
                </Grid>
                <Grid item xs={12}>
                  <CustomTextField
                    name='header.reference'
                    label={labels.reference}
                    value={formik.values.header.reference}
                    readOnly={editMode}
                    maxAccess={!editMode && maxAccess}
                    maxLength='15'
                    onChange={formik.handleChange}
                    onClear={() => formik.setFieldValue('header.reference', '')}
                    error={formik.touched.header?.reference && Boolean(formik.errors.header?.reference)}
                  />
                </Grid>
                <Grid item xs={12}>
                  <CustomDatePicker
                    name='header.date'
                    required
                    readOnly={isPosted}
                    label={labels.date}
                    value={formik.values.header.date}
                    maxAccess={maxAccess}
                    onChange={async (_, newValue) => {
                      const [items, headerRate] = await Promise.all([
                        recalcRows(formik.values.header.currencyId, newValue),
                        getHeaderRate(formik.values.header.currencyId, newValue)
                      ])

                      formik.setValues({
                        ...formik.values,
                        header: { ...formik.values.header, date: newValue, ...headerRate },
                        items
                      })
                    }}
                    onClear={() => formik.setFieldValue('header.date', null)}
                    error={formik.touched.header?.date && Boolean(formik.errors.header?.date)}
                  />
                </Grid>
                <Grid item xs={12}>
                  <ResourceComboBox
                    endpointId={FinancialRepository.MultiCurrencyVoucher.pack}
                    parameters={`_functionId=${functionId}`}
                    reducer={response => response?.record?.plants}
                    name='header.plantId'
                    label={labels.plant}
                    valueField='recordId'
                    displayField={['reference', 'name']}
                    columnsInDropDown={[
                      { key: 'reference', value: 'Reference' },
                      { key: 'name', value: 'Name' }
                    ]}
                    values={formik.values.header}
                    readOnly={isPosted}
                    maxAccess={maxAccess}
                    onChange={(_, newValue) => {
                      formik.setFieldValue('header.plantId', newValue?.recordId || null)
                    }}
                    error={formik.touched.header?.plantId && Boolean(formik.errors.header?.plantId)}
                  />
                </Grid>
              </Grid>
            </Grid>
            <Grid item xs={6}>
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <ResourceLookup
                    endpointId={FinancialRepository.Account.snapshot}
                    name='header.accountId'
                    label={labels.account}
                    valueField='reference'
                    displayField='name'
                    valueShow='accountRef'
                    secondValueShow='accountName'
                    displayFieldWidth={2}
                    columnsInDropDown={[
                      { key: 'reference', value: 'Reference' },
                      { key: 'name', value: 'Name' }
                    ]}
                    form={formik}
                    formObject={formik.values.header}
                    required
                    readOnly={isPosted}
                    maxAccess={maxAccess}
                    onChange={(_, newValue) => {
                      formik.setFieldValue('header.currencyId', newValue?.currencyId || null)
                      formik.setFieldValue('header.accountRef', newValue?.reference || '')
                      formik.setFieldValue('header.accountName', newValue?.name || '')

                      formik.setFieldValue('header.accountId', newValue?.recordId || null)
                    }}
                    errorCheck={'header.accountId'}
                  />
                </Grid>
                <Grid item xs={12}>
                  <ResourceComboBox
                    endpointId={FinancialRepository.MultiCurrencyVoucher.pack}
                    parameters={`_functionId=${functionId}`}
                    reducer={response => response?.record?.collectors}
                    name='header.collectorId'
                    label={labels.collector}
                    valueField='recordId'
                    displayField='name'
                    values={formik.values.header}
                    readOnly={isPosted}
                    maxAccess={maxAccess}
                    onChange={(_, newValue) =>
                      formik.setFieldValue('header.collectorId', newValue?.recordId || null)
                    }
                  />
                </Grid>
                <Grid item xs={12}>
                  <ResourceComboBox
                    endpointId={FinancialRepository.MultiCurrencyVoucher.pack}
                    parameters={`_functionId=${functionId}`}
                    reducer={response => response?.record?.currencies}
                    name='header.currencyId'
                    label={labels.currency}
                    valueField='recordId'
                    displayField={['reference', 'name']}
                    columnsInDropDown={[
                      { key: 'reference', value: 'Reference' },
                      { key: 'name', value: 'Name' }
                    ]}
                    values={formik.values.header}
                    required
                    readOnly={isPosted}
                    maxAccess={maxAccess}
                    onChange={async (_, newValue) => {
                      const currencyId = newValue?.recordId || null
                      const [items, headerRate] = await Promise.all([
                        recalcRows(currencyId, formik.values.header.date),
                        getHeaderRate(currencyId, formik.values.header.date)
                      ])

                      formik.setValues({
                        ...formik.values,
                        header: {
                          ...formik.values.header,
                          currencyId,
                          currencyDecimals: newValue?.decimals ?? 2,
                          ...headerRate
                        },
                        items
                      })
                    }}
                    error={formik.touched.header?.currencyId && Boolean(formik.errors.header?.currencyId)}
                  />
                </Grid>
              </Grid>
            </Grid>
          </Grid>
        </Fixed>
        <Grow>
          <DataGrid
            onChange={value => formik.setFieldValue('items', value)}
            value={formik.values?.items}
            error={formik.errors?.items}
            name='items'
            columns={columns}
            initialValues={initialValues.items[0]}
            maxAccess={maxAccess}
            disabled={isPosted || !formik.values.header.currencyId}
            allowDelete={!isPosted}
            allowAddNewLine={!isPosted}
          />
        </Grow>
        <Fixed>
          <Grid container spacing={2}>
            <Grid item xs={6}>
              <CustomTextArea
                name='header.description'
                label={labels.description}
                value={formik.values.header?.description}
                rows={4}
                maxLength='200'
                readOnly={isPosted}
                maxAccess={maxAccess}
                onChange={e => formik.setFieldValue('header.description', e.target.value)}
                onClear={() => formik.setFieldValue('header.description', null)}
                error={formik.touched.header?.description && Boolean(formik.errors.header?.description)}
              />
            </Grid>
            <Grid item xs={6}>
              <Grid container spacing={2}>
                <Grid item xs={6}>
                  <CustomNumberField
                    label={labels.totalAmount}
                    value={total}
                    decimalScale={headerDecimals}
                    readOnly
                    maxAccess={maxAccess}
                  />
                </Grid>
                <Grid item xs={6}>
                  <CustomNumberField
                    name='header.exRate'
                    label={labels.exRate}
                    value={formik.values.header.exRate}
                    decimalScale={9}
                    maxLength={18}
                    allowNegative={false}
                    readOnly={isPosted || !!formik.values.header.currencyId && formik.values.header.currencyId === baseCurrencyId}
                    maxAccess={maxAccess}
                    onChange={e => formik.setFieldValue('header.exRate', e.target.value || 0)}
                    onClear={() => formik.setFieldValue('header.exRate', 0)}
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

MultiCurrencyVoucherForm.width = 1200
MultiCurrencyVoucherForm.height = 700