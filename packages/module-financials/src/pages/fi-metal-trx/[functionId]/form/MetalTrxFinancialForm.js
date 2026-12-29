import { Grid } from '@mui/material'
import { useContext, useEffect, useRef, useState } from 'react'
import * as yup from 'yup'
import FormShell from '@argus/shared-ui/src/components/Shared/FormShell'
import toast from 'react-hot-toast'
import { RequestsContext } from '@argus/shared-providers/src/providers/RequestsContext'
import { useInvalidate } from '@argus/shared-hooks/src/hooks/resource'
import { ResourceIds } from '@argus/shared-domain/src/resources/ResourceIds'
import CustomTextField from '@argus/shared-ui/src/components/Inputs/CustomTextField'
import { VertLayout } from '@argus/shared-ui/src/components/Layouts/VertLayout'
import { Grow } from '@argus/shared-ui/src/components/Layouts/Grow'
import { useForm } from '@argus/shared-hooks/src/hooks/form'
import { SystemRepository } from '@argus/repositories/src/repositories/SystemRepository'
import ResourceComboBox from '@argus/shared-ui/src/components/Shared/ResourceComboBox'
import CustomDatePicker from '@argus/shared-ui/src/components/Inputs/CustomDatePicker'
import { formatDateFromApi } from '@argus/shared-domain/src/lib/date-helper'
import { ResourceLookup } from '@argus/shared-ui/src/components/Shared/ResourceLookup'
import CustomNumberField from '@argus/shared-ui/src/components/Inputs/CustomNumberField'
import CustomTextArea from '@argus/shared-ui/src/components/Inputs/CustomTextArea'
import { FinancialRepository } from '@argus/repositories/src/repositories/FinancialRepository'
import { SystemFunction } from '@argus/shared-domain/src/resources/SystemFunction'
import { useDocumentType } from '@argus/shared-hooks/src/hooks/documentReferenceBehaviors'
import { ControlContext } from '@argus/shared-providers/src/providers/ControlContext'
import { Fixed } from '@argus/shared-ui/src/components/Layouts/Fixed'
import { InventoryRepository } from '@argus/repositories/src/repositories/InventoryRepository'
import { LogisticsRepository } from '@argus/repositories/src/repositories/LogisticsRepository'
import { DataGrid } from '@argus/shared-ui/src/components/Shared/DataGrid'
import AccountSummary from '@argus/shared-ui/src/components/Shared/AccountSummary'
import { useWindow } from '@argus/shared-providers/src/providers/windows'
import { DefaultsContext } from '@argus/shared-providers/src/providers/DefaultsContext'
import { roundTo } from '@argus/shared-domain/src/lib/numberField-helper'
import { useRecordLock } from '@argus/shared-hooks/src/hooks/useRecordLock'

export default function MetalTrxFinancialForm({ labels, access, recordId, functionId, getGLResourceId, window }) {
  const { getRequest, postRequest } = useContext(RequestsContext)
  const { platformLabels } = useContext(ControlContext)
  const { systemDefaults, userDefaults } = useContext(DefaultsContext)
  const [metal, setMetal] = useState({})
  const [allMetals, setAllMetals] = useState([])
  const itemsStoreByRow = useRef({})
  const { stack } = useWindow()

  const MetalRepositories = {
    [SystemFunction.MetalReceiptVoucher]: FinancialRepository.MetalReceiptVoucher,
    [SystemFunction.MetalPaymentVoucher]: FinancialRepository.MetalPaymentVoucher
  };

  const getEndpoint = (functionId) => MetalRepositories[Number(functionId)] ?? null;

  const { documentType, maxAccess, changeDT } = useDocumentType({
    functionId: functionId,
    access: access,
    enabled: !recordId
  })

  const invalidate = useInvalidate({
    endpointId: getEndpoint(functionId).page
  })

  const plantId = parseInt(userDefaults?.list?.find(obj => obj.key === 'plantId')?.value)
  const siteId = parseInt(userDefaults?.list?.find(obj => obj.key === 'siteId')?.value)

  const initialValues = {
    accountId: null,
    paymentReasonId: null,
    batchId: null,
    collectorId: null,
    contactId: null,
    creditAmount: null,
    date: new Date(),
    description: '',
    dtId: null,
    functionId: functionId,
    isVerified: false,
    plantId,
    qty: null,
    pcs: null,
    recordId: null,
    reference: '',
    releaseStatus: null,
    siteId: siteId || null,
    status: 1,
    accountGroupName: '',
    items: [
      {
        id: 1,
        baseMetalQty: null,
        creditAmount: 0,
        stdPurity: null,
        itemId: null,
        sku: '',
        itemName: '',
        metalId: null,
        purity: 0,
        qty: 0,
        seqNo: 1,
        isOpenMetalPurity: false,
        metalValue: null,
        totalCredit: 0,
        trackBy: null,
        pcs: 0,
        trxId: recordId || 0,
        qtyOnHand: 0
      }
    ]
  }

  const { formik } = useForm({
    behavior: { key: 'dtId', value: documentType?.dtId, fieldBehavior: documentType?.reference },
    initialValues,
    maxAccess,
    validateOnChange: true,
    validationSchema: yup.object({
      date: yup.string().required(),
      siteId: yup.number().required(),
      accountId: yup.string().required(),
      items: yup
        .array()
        .of(
          yup.object().shape({
            metalId: yup.string().required(),
            qty: yup.number().required().typeError().positive(),
            purity: yup.number().required().typeError().positive().max(1000),
            sku: yup.string().required(),
            creditAmount: yup.string().required()
          })
        )
        .required()
    }),
    onSubmit: async obj => {
      const payload = getPayload(obj)

      const response = await postRequest({
        extension: getEndpoint(functionId).set2,
        record: JSON.stringify(payload)
      })
      const actionMessage = editMode ? platformLabels.Edited : platformLabels.Added
      toast.success(actionMessage)
      refetchForm(response?.recordId)
      invalidate()
    }
  })

  const getPayload = obj => {
    const { items: originalItems, ...header } = obj

    const updatedHeader = {
      ...header,
      qty: originalItems?.reduce((sum, item) => sum + (Number(item.qty) || 0), 0) || 0,
      pcs: originalItems?.reduce((sum, item) => sum + (Number(item.pcs) || 0), 0) || 0
    }

    const items = originalItems?.map(item => ({
      trxId: obj?.recordId || 0,
      seqNo: item.id,
      metalId: item.metalId,
      itemId: item.itemId,
      qty: item.qty,
      pcs: item.pcs,
      creditAmount: item.creditAmount,
      purity: item.purity / 1000,
      totalCredit: item.totalCredit,
      trackBy: item.trackBy || 0,
      baseSalesMetalValue: item?.baseSalesMetalValue,
      qtyOnHand: item?.qtyOnHand || 0
    }))

    const payload = {
      header: updatedHeader,
      items
    }

    return payload
  }

  const getResourceId = functionId => {
    switch (functionId) {
      case SystemFunction.MetalReceiptVoucher:
        return ResourceIds.MetalReceiptVoucher
      case SystemFunction.MetalPaymentVoucher:
        return ResourceIds.MetalPaymentVoucher
      default:
        return
    }
  }

  const editMode = !!formik.values?.recordId
  const isPosted = formik.values.status === 3

  const { releaseLock } = useRecordLock({
    recordId: recordId,
    reference: formik?.values?.reference,
    resourceId: getResourceId(parseInt(formik.values.functionId)),
    enabled: !!recordId && !isPosted
  })
  const isVerified = formik.values.isVerified
  const calculateTotal = key => formik.values.items.reduce((sum, item) => sum + ((item[key]) || 0), 0)
  const totalQty = calculateTotal('qty')
  const totalPcs = calculateTotal('pcs')
  const totalLabor = calculateTotal('totalCredit')
  const totalMetal = calculateTotal('metalValue')

  const onPost = async () => {
    const { items, ...restValues } = formik.values

    await postRequest({
      extension: getEndpoint(functionId).post,
      record: JSON.stringify({
        ...restValues,
        qty: totalQty,
        pcs: totalPcs,
        creditAmount: totalLabor
      })
    })

    toast.success(platformLabels.Posted)
    await releaseLock()
    invalidate()
    window.close()
  }

  const onUnpost = async () => {
    const { items, ...restValues } = formik.values

    const res = await postRequest({
      extension: getEndpoint(functionId).unpost,
      record: JSON.stringify({
        ...restValues,
        qty: totalQty,
        pcs: totalPcs,
        creditAmount: totalLabor
      })
    })

    toast.success(platformLabels.Unposted)
    refetchForm(res?.recordId)
    invalidate()
  }

  async function setDefaults(dtId) {
    if (!dtId) return

    const res = await getRequest({
      extension: FinancialRepository.FIDocTypeDefaults.get,
      parameters: `_dtId=${dtId}`
    })

    formik.setFieldValue('siteId', res?.record?.siteId || null)
    formik.setFieldValue('plantId', res?.record?.plantId || null)
  }

  function getFilteredMetal(metalId) {
    if (!metalId) return []

    return allMetals.filter(metal => {return metal.metalId === metalId}) 
  }
  async function getAllMetals() {
    const res = await getRequest({
      extension: InventoryRepository.Scrap.qry,
      parameters: '_metalId=0'
    })
    setAllMetals(res?.list)
  }
  async function refetchForm(recordId, metalInfo) {
    const res = await getRequest({
      extension: getEndpoint(functionId).get2,
      parameters: `_recordId=${recordId}`
    })

    const modifiedList = await Promise.all(
      res?.record?.items?.map(async (item, index) => {
        const itemPhysical = await getItemPhysical(item.itemId)
        const isOpenMetalPurity = itemPhysical?.isOpenMetalPurity

        return {
          ...item,
          purity: item.purity * 1000,
          stdPurity: item.stdPurity * 1000,
          metalValue:
            metalInfo?.purity || metal.purity
              ? roundTo((item.qty * item.purity) / (metalInfo?.purity || metal.purity))
              : null,
          totalCredit: item?.totalCredit || 0,
          creditAmount: item?.creditAmount || 0,
          id: index + 1,
          seqNo: index + 1,
          isOpenMetalPurity
        }
      })
    )

    formik.resetForm({
      values: {
        ...res?.record?.header,
        date: formatDateFromApi(res?.record?.header?.date),
        items: modifiedList?.length > 0 ? modifiedList : formik.values.items
      }
    })
  }

  const getItemPhysical = async itemId => {
    const res3 = await getRequest({
      extension: InventoryRepository.Physical.get,
      parameters: `_itemId=${itemId}`
    })

    return res3?.record
  }

  const columns = [
    {
      component: 'resourcecombobox',
      label: labels.metal,
      name: 'metalId',
      props: {
        endpointId: InventoryRepository.Metals.qry,
        valueField: 'recordId',
        displayField: 'reference',
        displayFieldWidth: 1.5,
        mapping: [
          { from: 'reference', to: 'metalRef' },
          { from: 'recordId', to: 'metalId' },
          { from: 'purity', to: 'purity' },
          { from: 'purity', to: 'stdPurity' }
        ]
      },
      propsReducer({ row, props }) {
        return { ...props, readOnly: !!row.itemId }
      },
      onChange: async ({ row: { update, newRow } }) => {
        itemsStoreByRow.current = {}
        if (newRow.purity)
          update({ purity: newRow.purity * 1000, stdPurity: newRow.stdPurity * 1000 })
      }
    },
    {
      component: 'resourcecombobox',
      label: labels.sku,
      name: 'sku',
      props: {
        valueField: 'itemId',
        displayField: 'sku',
        columnsInDropDown: [
          { key: 'sku', value: 'Sku' },
          { key: 'itemName', value: 'Name' }
        ],
        mapping: [
          { from: 'itemName', to: 'itemName' },
          { from: 'itemId', to: 'itemId' },
          { from: 'sku', to: 'sku' },
          { from: 'laborValuePerGram', to: 'creditAmount' }
        ],
        displayFieldWidth: 4
      },
      propsReducer({ row, props }) {
        return { 
          ...props, 
          store: itemsStoreByRow.current[row.id] ?? getFilteredMetal(row?.metalId),
          onRefreshed: list => {
            itemsStoreByRow.current[row.id] = list
          },
          ...(row?.metalId && {
            endpointId: InventoryRepository.Scrap.qry,
            parameters: `_metalId=${row.metalId}`
          })
         }
      },
      onChange: async ({ row: { update, newRow } }) => {
        let purityValue = newRow.purity || newRow.stdPurity
        const itemId = newRow?.itemId || null

        if (!itemId) return
        const itemPhysical = await getItemPhysical(itemId)
        const isOpenMetalPurity = itemPhysical?.isOpenMetalPurity
        purityValue = itemPhysical?.metalPurity * 1000 || purityValue

        const res = await getRequest({
          extension: InventoryRepository.Items.get,
          parameters: `_recordId=${itemId}`
        })

        const res2 = await getRequest({
          extension: InventoryRepository.Availability.get,
          parameters: `_siteId=${formik.values?.siteId}&_itemId=${itemId}&_seqNo=0`
        })

        if (!purityValue) return
        const totalCredit = isOpenMetalPurity ? newRow.qty * newRow.creditAmount * (purityValue / newRow.stdPurity) : newRow.qty * newRow.creditAmount
        update({
          purity: purityValue,
          totalCredit,
          trackBy: res.record.trackBy,
          qtyOnHand: res2?.record?.onhand || 0,
          isOpenMetalPurity
        })
      },
      flex: 1.5
    },
    {
      component: 'textfield',
      label: labels.itemName,
      name: 'itemName',
      props: {
        readOnly: true
      },
      flex: 3.5
    },
    {
      component: 'numberfield',
      name: 'pcs',
      label: labels.pcs,
      props: { allowNegative: false }
    },
    {
      component: 'numberfield',
      name: 'purity',
      label: labels.purity,
      props: { maxLength: 6 },
      onChange: ({ row: { update, newRow } }) => {
        const baseSalesMetalValue = (newRow.qty * newRow.purity) / (metal.purity * 1000)

        const totalCredit = newRow.isOpenMetalPurity ? newRow.qty * newRow.creditAmount * (newRow.purity / newRow.stdPurity) : newRow.qty * newRow.creditAmount

        update({ baseSalesMetalValue, totalCredit: roundTo(totalCredit) })
        if (metal) {
          const metalValue = roundTo(baseSalesMetalValue)
          update({ metalValue: metalValue })
        }
      },
      propsReducer({ row, props }) {
        return { ...props, readOnly: !row.isOpenMetalPurity }
      }
    },
    {
      component: 'numberfield',
      name: 'qty',
      label: labels.qty,
      props: { allowNegative: false },
      onChange: ({ row: { update, newRow } }) => {
        const baseSalesMetalValue = (newRow.qty * newRow.purity) / (metal.purity * 1000)

        const totalCredit = newRow.isOpenMetalPurity
          ? newRow.qty * newRow.creditAmount * (newRow.purity / newRow.stdPurity)
          : newRow.qty * newRow.creditAmount
        update({ baseSalesMetalValue, totalCredit: roundTo(totalCredit) })
        if (metal) {
          const metalValue = roundTo((newRow.qty * newRow.purity) / (metal.purity * 1000))
          update({ metalValue: metalValue })
        }
      }
    },
    {
      component: 'numberfield',
      name: 'creditAmount',
      label: labels.labor,
      defaultValue: 0,
      props: { allowNegative: false },
      onChange: ({ row: { update, newRow } }) => {
        const totalCredit = newRow.isOpenMetalPurity
          ? newRow.qty * newRow.creditAmount * (newRow.purity / newRow.stdPurity)
          : newRow.qty * newRow.creditAmount
        update({ totalCredit: roundTo(totalCredit) })
      }
    },
    {
      component: 'numberfield',
      name: 'totalCredit',
      label: labels.totalLabor,
      props: { allowNegative: false, readOnly: true }
    },
    {
      component: 'numberfield',
      name: 'qtyOnHand',
      label: labels.qtyOnHand,
      props: { readOnly: true }
    }
  ]

  const onVerify = async () => {
    const res = await postRequest({
      extension: FinancialRepository.MetalTrx.verify,
      record: JSON.stringify(formik.values)
    })

    if (res) {
      toast.success(!isVerified ? platformLabels.Verified : platformLabels.Unverfied)
      invalidate()
      window.close()
    }
  }

  const onReset = async () => {
    const payload = getPayload(formik.values)
    await postRequest({
      extension: FinancialRepository.ResetGL_MTX.reset,
      record: JSON.stringify(payload)
    })
  }

  const actions = [
    {
      key: 'Locked',
      condition: isPosted,
      onClick: 'onUnpostConfirmation',
      onSuccess: onUnpost,
      disabled: !editMode || isVerified
    },
    {
      key: 'Unlocked',
      condition: !isPosted,
      onClick: onPost,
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
      datasetId: getGLResourceId(functionId),
      valuesPath: {
        ...formik.values,
        notes: formik.values.description
      },
      onReset,
      disabled: !editMode
    },
    {
      key: 'Verify',
      condition: !isVerified,
      onClick: onVerify,
      disabled: !isPosted
    },
    {
      key: 'Unverify',
      condition: isVerified,
      onClick: onVerify,
      disabled: !isPosted
    },
    {
      key: 'AccountSummary',
      condition: true,
      onClick: () => {
        stack({
          Component: AccountSummary,
          props: {
            accountId: parseInt(formik.values.accountId),
            date: formik.values.date
          }
        })
      },
      disabled: !formik.values.accountId || !formik.values.date
    },
    {
      key: 'IV',
      condition: true,
      onClick: 'onInventoryTransaction',
      disabled: !editMode || !isPosted
    },
    {
      key: 'FI Trx',
      condition: true,
      onClick: 'onClickIT',
      disabled: !editMode
    }
  ]

  if (metal?.reference) {
    const qtyIndex = columns.findIndex(col => col.name === 'qty')
    if (qtyIndex !== -1) {
      columns.splice(qtyIndex + 1, 0, {
        component: 'numberfield',
        label: metal?.reference,
        name: 'metalValue',
        props: {
          decimalScale: 2,
          readOnly: true
        }
      })
    }
  }
  useEffect(() => {
    ;(async function () {
      let metalInfo
      await getAllMetals()
      const filteredItem = systemDefaults?.list?.find(obj => obj.key === 'baseSalesMetalId')
      if (parseInt(filteredItem?.value)) {
        const metalRes = await getRequest({
          extension: InventoryRepository.Metals.get,
          parameters: `_recordId=${parseInt(filteredItem?.value)}`
        })
        setMetal(metalRes.record)
        metalInfo = metalRes.record
      }
      if (recordId) refetchForm(recordId, metalInfo)
    })()
  }, [])

  useEffect(() => {
    if (!recordId) setDefaults(formik?.values?.dtId)
  }, [formik.values.dtId])

  return (
    <FormShell
      resourceId={getResourceId(parseInt(formik.values.functionId))}
      form={formik}
      maxAccess={maxAccess}
      actions={actions}
      previewReport={editMode}
      editMode={editMode}
      functionId={formik.values.functionId}
      disabledSubmit={isPosted}
    >
      <VertLayout>
        <Fixed>
          <Grid container spacing={2}>
            <Grid item xs={4}>
              <ResourceComboBox
                endpointId={SystemRepository.DocumentType.qry}
                parameters={`_startAt=0&_pageSize=1000&_dgId=${functionId}`}
                filter={!editMode ? item => item.activeStatus === 1 : undefined}
                name='dtId'
                label={labels.docType}
                readOnly={editMode}
                valueField='recordId'
                displayField='name'
                values={formik.values}
                required
                onChange={async (event, newValue) => {
                  formik.setFieldValue('dtId', newValue?.recordId || null)
                  changeDT(newValue)
                }}
                error={formik.touched.dtId && Boolean(formik.errors.dtId)}
                maxAccess={!editMode && maxAccess}
              />
            </Grid>
            <Grid item xs={4}>
              <ResourceComboBox
                endpointId={SystemRepository.Plant.qry}
                name='plantId'
                readOnly={editMode}
                label={labels.plant}
                valueField='recordId'
                displayField={['reference', 'name']}
                columnsInDropDown={[
                  { key: 'reference', value: 'Reference' },
                  { key: 'name', value: 'Name' }
                ]}
                values={formik.values}
                maxAccess={maxAccess}
                onChange={(event, newValue) => {
                  formik.setFieldValue('plantId', newValue?.recordId)
                }}
                error={formik.touched.plantId && Boolean(formik.errors.plantId)}
              />
            </Grid>
            <Grid item xs={4}>
              <ResourceComboBox
                endpointId={formik.values?.accountId && FinancialRepository.Contact.qry}
                parameters={formik.values?.accountId && `_accountId=${formik.values?.accountId}`}
                name='contactId'
                readOnly={isPosted}
                label={labels.contact}
                valueField='recordId'
                displayField={'name'}
                columnsInDropDown={[
                  { key: 'reference', value: 'Reference' },
                  { key: 'name', value: 'Name' }
                ]}
                values={formik.values}
                maxAccess={maxAccess}
                onChange={(event, newValue) => {
                  formik.setFieldValue('contactId', newValue?.recordId)
                }}
                error={formik.touched.contactId && Boolean(formik.errors.contactId)}
              />
            </Grid>
            <Grid item xs={3}>
              <CustomTextField
                name='reference'
                label={labels.reference}
                value={formik.values.reference}
                readOnly={editMode || !formik.values.dtId}
                maxAccess={!editMode && maxAccess}
                onChange={formik.handleChange}
                onClear={() => formik.setFieldValue('reference', '')}
                error={formik.touched.reference && Boolean(formik.errors.reference)}
              />
            </Grid>
            <Grid item xs={3}>
              <CustomDatePicker
                name='date'
                required
                readOnly={isPosted}
                label={labels.date}
                value={formik.values.date}
                onChange={formik.setFieldValue}
                maxAccess={maxAccess}
                onClear={() => formik.setFieldValue('date', '')}
                error={formik.touched.date && Boolean(formik.errors.date)}
              />
            </Grid>
            <Grid item xs={3}>
              <ResourceComboBox
                endpointId={InventoryRepository.Site.qry}
                name='siteId'
                label={labels.site}
                columnsInDropDown={[
                  { key: 'reference', value: 'Reference' },
                  { key: 'name', value: 'Name' }
                ]}
                valueField='recordId'
                displayField={['reference', 'name']}
                values={formik.values}
                maxAccess={maxAccess}
                readOnly={isPosted}
                onChange={(event, newValue) => {
                  formik.setFieldValue('siteId', newValue?.recordId || null)
                }}
                required
                error={formik.touched.siteId && Boolean(formik.errors.siteId)}
              />
            </Grid>
            <Grid item xs={3}>
              <ResourceComboBox
                endpointId={LogisticsRepository.LoCollector.qry}
                name='collectorId'
                label={labels.collector}
                valueField='recordId'
                displayField='reference'
                values={formik.values}
                readOnly={isPosted}
                onChange={async (event, newValue) => {
                  formik.setFieldValue('collectorId', newValue?.recordId)
                }}
                error={formik.touched.collectorId && Boolean(formik.errors.collectorId)}
                maxAccess={maxAccess}
              />
            </Grid>
            <Grid item xs={9}>
              <ResourceLookup
                endpointId={FinancialRepository.Account.snapshot}
                name='accountId'
                label={labels.accountRef}
                valueField='reference'
                displayField='name'
                valueShow='accountRef'
                secondValueShow='accountName'
                firstFieldWidth={4}
                required
                errorCheck={'accountId'}
                form={formik}
                secondDisplayField={true}
                firstValue={formik.values.accountRef}
                secondValue={formik.values.accountName}
                columnsInDropDown={[
                  { key: 'reference', value: 'Account Ref' },
                  { key: 'name', value: 'Name' },
                  { key: 'keywords', value: 'Keywords' }
                ]}
                displayFieldWidth={3}
                maxAccess={maxAccess}
                filter={{
                  isInactive: val => val !== true
                }}
                readOnly={isPosted}
                onChange={(_, newValue) => {
                  formik.setFieldValue('accountId', newValue?.recordId)
                  formik.setFieldValue('accountRef', newValue?.reference)
                  formik.setFieldValue('accountName', newValue?.name)
                  formik.setFieldValue('accountGroupName', newValue?.groupName)
                }}
              />
            </Grid>
            <Grid item xs={3}>
              <CustomTextField
                name='accountGroupName'
                label={labels.groupName}
                value={formik.values.accountGroupName}
                readOnly
                error={formik.touched.accountGroupName && Boolean(formik.errors.accountGroupName)}
                maxAccess={maxAccess}
              />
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
            initialValues={initialValues?.items?.[0]}
            maxAccess={maxAccess}
            disabled={isPosted}
            allowDelete={!isPosted}
          />
        </Grow>
        <Fixed>
          <Grid container spacing={2}>
            <Grid item xs={4}>
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <ResourceComboBox
                    neverPopulate={true}
                    endpointId={FinancialRepository.DescriptionTemplate.qry}
                    name='templateId'
                    label={labels.descriptionTemplate}
                    valueField='recordId'
                    displayField='name'
                    readOnly={isPosted}
                    values={formik.values}
                    onChange={(_, newValue) => {
                     const description = formik.values.description || ''
                     if (newValue?.name) formik.setFieldValue('description', description === '' ? newValue.name : `${description}\n${newValue.name}`)
                     formik.setFieldValue('templateId',newValue?.recordId || null)
                    }}
                    error={formik.touched.templateId && Boolean(formik.errors.templateId)}
                    maxAccess={maxAccess}
                  />
              </Grid>
                <Grid item xs={12}>
                  <CustomTextArea
                    name='description'
                    type='text'
                    label={labels.description}
                    value={formik.values.description}
                    rows={3}
                    readOnly={isPosted}
                    maxAccess={maxAccess}
                    onChange={e => formik.setFieldValue('description', e.target.value)}
                    onClear={() => formik.setFieldValue('description', '')}
                  />
                </Grid>
              </Grid>
            </Grid>
            <Grid item xs={4}>
              <Grid container spacing={2}>
                <Grid item xs={6}></Grid>
                <Grid item xs={12}></Grid>
                <Grid item xs={12}></Grid>
                <Grid item xs={12}></Grid>
                <Grid item xs={12}></Grid>
                <Grid item xs={12}></Grid>
                <Grid item xs={12}></Grid>
                <Grid item xs={12}></Grid>
                <Grid item xs={12}></Grid>
                <Grid item xs={12}></Grid>
                <Grid item xs={12}>
                  <ResourceComboBox
                    endpointId={FinancialRepository.PaymentReasons.qry}
                    name='paymentReasonId'
                    label={labels.paymentReason}
                    valueField='recordId'
                    displayField={['reference', 'name']}
                    columnsInDropDown={[
                      { key: 'reference', value: 'Reference' },
                      { key: 'name', value: 'Name' }
                    ]}
                    readOnly={isPosted}
                    values={formik.values}
                    onChange={(event, newValue) => {
                      formik.setFieldValue('paymentReasonId', newValue?.recordId || null)
                    }}
                    error={formik.touched.paymentReasonId && Boolean(formik.errors.paymentReasonId)}
                    maxAccess={maxAccess}
                  />
                </Grid>
              </Grid>
            </Grid>
            <Grid item xs={2}>
                <Grid item xs={12}>
                  <CustomNumberField label={labels.totalPcs} value={totalPcs} decimalScale={2} readOnly maxAccess={maxAccess} />
                </Grid>
            </Grid>
            <Grid item xs={2}>
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <CustomNumberField label={labels.totalQty} value={totalQty} decimalScale={2} readOnly maxAccess={maxAccess} />
                </Grid>
                <Grid item xs={12}>
                  <CustomNumberField label={labels.totalLabor} value={totalLabor} decimalScale={2} readOnly maxAccess={maxAccess} />
                </Grid>
                {metal?.reference && (
                  <Grid item xs={12}>
                    <CustomNumberField
                      label={`${labels?.total} ${metal?.reference}`}
                      value={totalMetal}
                      decimalScale={2}
                      readOnly
                      maxAccess={maxAccess}
                    />
                  </Grid>
                )}
              </Grid>
            </Grid>
          </Grid>
        </Fixed>
      </VertLayout>
    </FormShell>
  )
}
