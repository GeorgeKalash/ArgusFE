import CustomDatePicker from '@argus/shared-ui/src/components/Inputs/CustomDatePicker'
import { formatDateFromApi, formatDateToApi, findPeriod } from '@argus/shared-domain/src/lib/date-helper'
import { Grid } from '@mui/material'
import { useContext, useEffect } from 'react'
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
import { DataGrid } from '@argus/shared-ui/src/components/Shared/DataGrid'
import { VertLayout } from '@argus/shared-ui/src/components/Layouts/VertLayout'
import { Fixed } from '@argus/shared-ui/src/components/Layouts/Fixed'
import { Grow } from '@argus/shared-ui/src/components/Layouts/Grow'
import { useForm } from '@argus/shared-hooks/src/hooks/form'
import { ControlContext } from '@argus/shared-providers/src/providers/ControlContext'
import { useDocumentType } from '@argus/shared-hooks/src/hooks/documentReferenceBehaviors'
import { ManufacturingRepository } from '@argus/repositories/src/repositories/ManufacturingRepository'
import CustomNumberField from '@argus/shared-ui/src/components/Inputs/CustomNumberField'
import { useWindow } from '@argus/shared-providers/src/providers/windows'
import { SaleRepository } from '@argus/repositories/src/repositories/SaleRepository'
import ImportForm from '@argus/shared-ui/src/components/Shared/ImportForm'
import { createConditionalSchema } from '@argus/shared-domain/src/lib/validation'
import useResourceParams from '@argus/shared-hooks/src/hooks/useResourceParams'
import useSetWindow from '@argus/shared-hooks/src/hooks/useSetWindow'
import { DefaultsContext } from '@argus/shared-providers/src/providers/DefaultsContext'
import { roundTo } from '@argus/shared-domain/src/lib/numberField-helper'
import LineNotes from '@argus/shared-ui/src/components/Shared/LineNote'
import ItemSize from '@argus/shared-ui/src/components/Shared/ItemSize'
import { useRecordLock } from '@argus/shared-hooks/src/hooks/useRecordLock'
export default function ProductionOrderForm({ recordId, window }) {
  const { getRequest, postRequest } = useContext(RequestsContext)
  const { platformLabels } = useContext(ControlContext)
  const { userDefaults } = useContext(DefaultsContext)
  const { stack } = useWindow()

  const { labels, access } = useResourceParams({
    datasetId: ResourceIds.ProductionOrder
  })

  const { documentType, maxAccess, changeDT } = useDocumentType({
    functionId: SystemFunction.ProductionOrder,
    access,
    enabled: !recordId
  })

  useSetWindow({ title: labels.ProductionOrder, window })

  const plantId = parseInt(userDefaults?.list?.find(obj => obj.key === 'plantId')?.value)

  const invalidate = useInvalidate({
    endpointId: ManufacturingRepository.ProductionOrder.page
  })

  const conditions = {
    sku: row => row?.sku,
    qty: row => row?.qty != null,
    itemName: row => row?.itemName
  }
  const { schema, requiredFields } = createConditionalSchema(conditions, true, maxAccess, 'rows')

  const initialValues = {
    recordId,
    dtId: null,
    reference: '',
    plantId,
    lineId: null,
    notes: '',
    date: new Date(),
    fiscalYear: null,
    periodId: null,
    periodName: null,
    status: 1,
    rows: [
      {
        id: 1,
        poId: recordId,
        sku: '',
        itemName: '',
        qty: null,
        pcs: null,
        designId: null,
        notes: '',
        seqNo: '',
        lineId: null,
        lineRef: '',
        note: '',
        sizes: []
      }
    ]
  }
  
  const { formik } = useForm({
    maxAccess,
    behavior: { key: 'dtId', value: documentType?.dtId, fieldBehavior: documentType?.reference },
    conditionSchema: ['rows'],
    initialValues,
    validateOnChange: true,
    validationSchema: yup.object({
      date: yup.date().required(),
      rows: yup.array().of(schema)
    }),
    onSubmit: async obj => {
      const { rows, date, ...rest } = obj

      const header = {
        ...rest,
        date: formatDateToApi(date)
      }

      const filteredRows = rows?.filter(row => Object.values(requiredFields)?.every(fn => fn(row))) || []

      const items = filteredRows.map(({ sizes, note, ...prodDetails }, index) => {
        return {
          ...prodDetails,
          poId: recordId ?? 0,
          deliveryDate: prodDetails.deliveryDate ? formatDateToApi(prodDetails.deliveryDate) : null,
          seqNo: index + 1
        }
      })

      const sizes = filteredRows.flatMap((row, index) =>
        (row.sizes || [])
          .filter(s => s.sizeId)
          .map((s, i) => ({
            poId: recordId ?? 0,
            seqNo: index + 1,
            sizeSeqNo: i + 1,
            sizeId: s.sizeId,
            pcs: s.pcs || 0,
            qty: s.qty || 0
          }))
      )

      const notes = filteredRows.flatMap((row, index) => {
        const text = (row.note || '').trim()

        if (!text) return []

        return [
          {
            functionId: SystemFunction.ProductionOrder,
            recordId: obj.recordId || recordId || 0,
            seqNo: index + 1,
            notes: text
          }
        ]
      })

      const resultObject = {
        header,
        items,
        sizes,
        notes
      }

      const res = await postRequest({
        extension: ManufacturingRepository.ProductionOrder.set2,
        record: JSON.stringify(resultObject)
      })

      const actionMessage = !obj.recordId ? platformLabels.Added : platformLabels.Edited
      toast.success(actionMessage)
      invalidate()
      refetchForm(res?.recordId)
    }
  })

  const editMode = !!formik.values.recordId
  const isPosted = formik.values.status === 3
  const isClosed = formik.values.wip === 2

  const { releaseLock } = useRecordLock({
    recordId: recordId,
    reference: formik?.values?.reference,
    resourceId: ResourceIds.ProductionOrder,
    enabled: !!recordId && !(isPosted || isClosed)
  })

  const totalQty = formik.values?.rows
    ?.reduce((qtySum, row) => {
      const qtyValue = row.qty || 0

      return qtySum + qtyValue
    }, 0)

  function clearPeriod() {
    formik.setFieldValue('fiscalYear', null)
    formik.setFieldValue('periodId', null)
    formik.setFieldValue('periodName', null)
  }

  useEffect(() => {
    const date = formik.values.date

    if (!date) {
      clearPeriod()

      return
    }

    if (editMode && !formik.dirty) return

    const selected = new Date(date)

    if (isNaN(selected.getTime()) || selected.getFullYear() < 2000) return

    let cancelled = false

    const timer = setTimeout(async () => {
      const year = selected.getFullYear()

      try {
        const res = await getRequest({
          extension: SystemRepository.Period.qry,
          parameters: `_fiscalYear=${year}`
        })

        if (cancelled) return

        const period = findPeriod(res?.list || [], selected)

        formik.setFieldValue('fiscalYear', period?.fiscalYear ?? year)
        formik.setFieldValue('periodId', period?.periodId ?? null)
        formik.setFieldValue('periodName', period?.periodName ?? null)
      } catch (e) {
        if (cancelled) return

        formik.setFieldValue('fiscalYear', year)
        formik.setFieldValue('periodId', null)
        formik.setFieldValue('periodName', null)
      }
    }, 800)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [formik.values.date])

  const openNote = row => {
    stack({
      Component: LineNotes,
      props: {
        row,
        readOnly: isPosted || isClosed,
        onSave: (row, note) =>
          formik.setFieldValue(
            'rows',
            formik.values.rows.map(r => (r.id === row.id ? { ...r, note } : r))
          ),
        maxAccess
      },
      width: 500,
      height: 360,
      title: row.sku
    })
  }

  async function onPost() {
    const errors = await formik.validateForm()
    if (Object.keys(errors).length > 0) {
      return
    }

    await postRequest({
      extension: ManufacturingRepository.ProductionOrder.post,
      record: JSON.stringify({
        ...formik.values,
        date: formatDateToApi(formik.values.date)
      })
    })
    toast.success(platformLabels.Posted)
    await releaseLock()
    window.close()
    invalidate()
  }

  async function getDTD(dtId) {
    if (dtId) {
      const res = await getRequest({
        extension: InventoryRepository.DocumentTypeDefaults.get,
        parameters: `_dtId=${dtId}`
      })

      formik.setFieldValue('plantId', res?.record?.plantId ? res?.record?.plantId : plantId)

      return res?.record?.plantId
    }
  }

  useEffect(() => {
    if (!recordId) {
      getDTD(formik?.values?.dtId)
    }
  }, [formik.values.dtId])

  const columns = [
    {
      component: 'image',
      name: 'pictureUrl',
      label: labels.image,
      width: 70,
      clickable: true,
      titleField: 'sku'
    },
    {
      component: 'resourcelookup',
      label: labels.sku,
      name: 'sku',
      width: 100,
      props: {
        endpointId: InventoryRepository.Item.snapshot,
        valueField: 'sku',
        displayField: 'sku',
        mapping: [
          { from: 'recordId', to: 'itemId' },
          { from: 'sku', to: 'sku' },
          { from: 'name', to: 'itemName' }
        ],
        columnsInDropDown: [
          { key: 'sku', value: 'SKU' },
          { key: 'name', value: 'Name' }
        ],
        displayFieldWidth: 4
      },
      async onChange({ row: { update, newRow } }) {
        let result
        let result1
        let resultImg

        if (newRow?.itemId) {
          const res = await getRequest({
            extension: InventoryRepository.ItemProduction.get,
            parameters: `_recordId=${newRow.itemId}`
          })
          result = res?.record

          if (result?.designId) {
            const res1 = await getRequest({
              extension: ManufacturingRepository.Design.get,
              parameters: `_recordId=${res.record?.designId}`
            })
            result1 = res1?.record
          }
          
          resultImg = await getRequest({
            extension: SystemRepository.Attachment.get,
            parameters: `_resourceId=${ResourceIds.Item}&_seqNo=${0}&_recordId=${newRow?.itemId}`
          })
        }
          
        update({
          designId: result?.designId || null,
          designRef: result?.designRef || '',
          lineId: result?.lineId || null,
          lineRef: result?.lineRef || '',
          itemWeight: result1?.stdWeight || null,
          routingId: result1?.routingId || null,
          routingRef: result1?.routingRef || '',
          routingName: result1?.routingName || '',
          pictureUrl: resultImg?.record?.url || ''
        })
      }
    },
    {
      component: 'textfield',
      label: labels.itemName,
      name: 'itemName',
      width: 200,
      props: {
        readOnly: true
      }
    },
    {
      component: 'textfield',
      label: labels.design,
      name: 'designRef',
      width: 200,
      props: {
        readOnly: true
      }
    },
    {
      component: 'resourcecombobox',
      label: labels.prodLine,
      name: 'lineId',
      props: {
        endpointId: ManufacturingRepository.ProductionLine.qry,
        valueField: 'recordId',
        displayField: 'reference',
        displayFieldWidth: 2,
        columnsInDropDown: [
          { key: 'reference', value: 'Reference' },
          { key: 'name', value: 'Name' }
        ],
        mapping: [
          { from: 'reference', to: 'lineRef' },
          { from: 'recordId', to: 'lineId' },
          { from: 'name', to: 'lineName' }
        ]
      },
      width: 150
    },
    {
      component: 'date',
      name: 'deliveryDate',
      width: 150,
      label: labels?.deliveryDate
    },
    {
      component: 'resourcelookup',
      label: labels.routing,
      name: 'routingName',
      width: 150,
      props: {
        valueField: 'reference',
        displayField: 'reference',
        displayFieldWidth: 2,
        endpointId: ManufacturingRepository.Routing.snapshot,
        mapping: [
          { from: 'recordId', to: 'routingId' },
          { from: 'name', to: 'routingName' },
          { from: 'reference', to: 'routingRef' }
        ],
        columnsInDropDown: [
          { key: 'reference', value: 'Reference' },
          { key: 'name', value: 'Name' }
        ]
      }
    },
    {
      component: 'numberfield',
      name: 'priority',
      label: labels.priority,
      width: 100
    },
    {
      component: 'numberfield',
      name: 'itemWeight',
      label: labels.stdWeight,
      width: 100,
      props: {
        maxLength: 12,
        decimalScale: 3,
        readOnly: true
      },
      async onChange({ row: { update, newRow } }) {
        update({ qty: newRow?.itemWeight * newRow?.pcs || 0 })
      }
    },
    {
      component: 'numberfield',
      name: 'pcs',
      label: labels.ExPcs,
      width: 100,
      props: {
        maxLength: 4,
        decimalScale: 0
      },
      async onChange({ row: { update, newRow } }) {
        update({ qty: newRow?.itemWeight * newRow?.pcs || 0 })
      }
    },
    {
      component: 'numberfield',
      name: 'qty',
      width: 100,
      label: labels.ExQty,
      props: {
        maxLength: 12,
        decimalScale: 2
      }
    },
    {
      component: 'resourcelookup',
      label: labels.sizeRef,
      name: 'sizeName',
      width: 100,
      props: {
        endpointId: InventoryRepository.ItemSizes.snapshot,
        displayField: 'reference',
        valueField: 'reference',
        minChars: 2,
        mapping: [
          { from: 'recordId', to: 'sizeId' },
          { from: 'reference', to: 'sizeRef' },
          { from: 'name', to: 'sizeName' }
        ],
        columnsInDropDown: [
          { key: 'reference', value: 'Reference' },
          { key: 'name', value: 'Name' }
        ],
        displayFieldWidth: 2
      }
    },
    {
      component: 'resourcecombobox',
      label: labels.jobCategory,
      name: 'jobCategoryId',
      width: 150,
      props: {
        endpointId: ManufacturingRepository.JobCategory.qry,
        valueField: 'recordId',
        displayField: 'name',
        displayFieldWidth: 1.5,
        mapping: [
          { from: 'name', to: 'jobCategoryName' },
          { from: 'recordId', to: 'jobCategoryId' }
        ]
      }
    },
    {
      component: 'resourcelookup',
      label: labels.client,
      name: 'clientName',
      width: 100,
      props: {
        endpointId: SaleRepository.Client.snapshot,
        displayField: 'reference',
        valueField: 'reference',
        displayFieldWidth: 3,
        minChars: 2,
        mapping: [
          { from: 'recordId', to: 'clientId' },
          { from: 'reference', to: 'clientRef' },
          { from: 'name', to: 'clientName' }
        ],
        columnsInDropDown: [
          { key: 'reference', value: 'Reference' },
          { key: 'name', value: 'Name' }
        ]
      }
    },
    {
      component: 'textfield',
      label: labels.notes,
      width: 200,
      name: 'notes'
    },
    {
      component: 'button',
      name: 'sizes',
      label: labels.sizes,
      width: 80,
      props: {
        onCondition: row => {
          return {
            disabled: !row?.itemId
          }
        }
      },
      onClick: (e, row) => {
        stack({
          Component: ItemSize,
          props: {
            readOnly: isPosted || isClosed,
            itemDetails: row,
            sizes: row.sizes || [],
            onSave: sizes =>
              formik.setFieldValue(
                'rows',
                formik.values.rows.map(r => (r.id === row.id ? { ...r, sizes } : r))
              )
          }
        })
      }
    },
    {
      component: 'button',
      name: 'noteAction',
      label: labels.notes,
      width: 80,
      props: {
        imgSrc: '/images/buttonsIcons/notes.png',
        color: '#90278e',
        onCondition: row => ({
          disabled: !row?.itemId
        })
      },
      onClick: (e, row) => openNote(row)
    }
  ]
  async function refetchForm(recordId) {
    const res = await getRequest({
      extension: ManufacturingRepository.ProductionOrder.get2,
      parameters: `_recordId=${recordId}`
    })

    const sizesBySeq = (res?.record?.sizes || []).reduce((acc, s) => {
      ;(acc[s.seqNo] ||= []).push(s)

      return acc
    }, {})

    const notesBySeq = (res?.record?.notes || []).reduce((acc, n) => {
      acc[n.seqNo] = n.notes

      return acc
    }, {})

    const modifiedList = res?.record?.items?.length
      ? res?.record?.items?.map((item, index) => ({
          ...item,
          deliveryDate: formatDateFromApi(item.deliveryDate),
          id: index + 1,
          note: notesBySeq[item.seqNo] || '',
          sizes: (sizesBySeq[item.seqNo] || []).map((s, i) => ({ ...s, id: i + 1 }))
        }))
      : initialValues.rows

    formik.resetForm({
      values: {
        ...res?.record?.header,
        date: formatDateFromApi(res?.record?.header?.date),
        rows: modifiedList
      }
    })

    return res?.record
  }

  useEffect(() => {
    if (recordId) refetchForm(recordId)
  }, [])

  async function onImportClick() {
    stack({
      Component: ImportForm,
      props: {
        resourceId: ResourceIds.ImportProductionOrder,
        access: maxAccess,
        staticColumns: [
          { field: 'poRef', value: formik.values.reference },
        ],
        onSuccess: async () => {
          if (recordId) refetchForm(recordId)
        }
      }
    })
  }

  const onClose = async () => {
    const errors = await formik.validateForm()
    if (Object.keys(errors).length > 0) {
      return
    }

    await postRequest({
      extension: ManufacturingRepository.ProductionOrder.close,
      record: JSON.stringify(formik.values)
    })

    toast.success(platformLabels.Closed)
    refetchForm(formik.values.recordId)
    invalidate()
  }


  const onReopen = async () => {
    await postRequest({
      extension: ManufacturingRepository.ProductionOrder.reopen,
      record: JSON.stringify({ recordId: formik.values.recordId })
    })

    toast.success(platformLabels.Reopened)
    await refetchForm(formik.values.recordId)
    invalidate()
  }

  const actions = [
    {
      key: 'RecordRemarks',
      condition: true,
      onClick: 'onRecordRemarks',
      disabled: !editMode
    },
    {
      key: 'Unlocked',
      condition: !isPosted,
      onClick: onPost,
      disabled: !editMode || !isClosed
    },
    {
      key: 'Locked',
      condition: isPosted,
      onClick: 'onUnpostConfirmation',
      disabled: true
    },
    {
      key: 'Close',
      condition: !isClosed,
      onClick: onClose,
      disabled: isPosted || isClosed || !editMode
    },
    {
      key: 'Reopen',
      condition: isClosed,
      onClick: onReopen,
      disabled: !isClosed || isPosted
    },
    {
      key: 'Import',
      condition: true,
      onClick: onImportClick,
      disabled: !editMode || isPosted || isClosed
    },
    {
      key: 'Refresh',
      condition: true,
      onClick: sync,
      disabled: isPosted
    }
  ]

  async function sync() {
    await postRequest({
      extension: ManufacturingRepository.RefreshPoItem.refresh,
      record: JSON.stringify(formik.values)
    })
    toast.success(platformLabels.Refresh)
    refetchForm(formik.values.recordId)
  }

  return (
    <FormShell
      resourceId={ResourceIds.ProductionOrder}
      functionId={SystemFunction.ProductionOrder}
      form={formik}
      maxAccess={maxAccess}
      actions={actions}
      editMode={editMode}
      previewReport={editMode}
      disabledSubmit={isPosted || isClosed}
      isWorkFlow={true}
    >
      <VertLayout>
        <Fixed>
          <Grid container spacing={2}>
            <Grid item xs={6}>
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <ResourceComboBox
                    endpointId={SystemRepository.DocumentType.qry}
                    parameters={`_startAt=0&_pageSize=1000&_dgId=${SystemFunction.ProductionOrder}`}
                    filter={!editMode ? item => item.activeStatus === 1 : undefined}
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
                      formik.setFieldValue('dtId', newValue?.recordId || null)
                      changeDT(newValue)
                    }}
                    error={formik.touched.dtId && Boolean(formik.errors.dtId)}
                  />
                </Grid>
                <Grid item xs={12}>
                  <CustomTextField
                    name='reference'
                    label={labels.reference}
                    value={formik?.values?.reference}
                    maxAccess={!editMode && maxAccess}
                    maxLength='30'
                    readOnly={editMode}
                    onChange={formik.handleChange}
                    onClear={() => formik.setFieldValue('reference', '')}
                    error={formik.touched.reference && Boolean(formik.errors.reference)}
                  />
                </Grid>
                <Grid item xs={12}>
                  <CustomDatePicker
                    name='date'
                    label={labels.date}
                    readOnly={isPosted || isClosed}
                    value={formik?.values?.date}
                    onChange={formik.setFieldValue}
                    required
                    maxAccess={maxAccess}
                    onClear={() => formik.setFieldValue('date', null)}
                    error={formik.touched.date && Boolean(formik.errors.date)}
                  />
                </Grid>
                <Grid item xs={12}>
                  <CustomTextField
                    name='fiscalYear'
                    label={labels.fiscalYear}
                    value={formik?.values?.fiscalYear}
                    readOnly
                    maxAccess={maxAccess}
                    error={formik.touched.fiscalYear && Boolean(formik.errors.fiscalYear)}
                  />
                </Grid>
                <Grid item xs={12}>
                  <CustomTextField
                    name='periodName'
                    label={labels.period}
                    value={formik?.values?.periodName}
                    readOnly
                    maxAccess={maxAccess}
                    error={formik.touched.periodName && Boolean(formik.errors.periodName)}
                  />
                </Grid>
              </Grid>
            </Grid>
            <Grid item xs={6}>
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <ResourceComboBox
                    endpointId={SystemRepository.Plant.qry}
                    name='plantId'
                    label={labels.plant}
                    readOnly={isPosted || isClosed}
                    columnsInDropDown={[
                      { key: 'reference', value: 'Reference' },
                      { key: 'name', value: 'Name' }
                    ]}
                    values={formik.values}
                    valueField='recordId'
                    displayField={['reference', 'name']}
                    maxAccess={maxAccess}
                    onChange={(_, newValue) => {
                      formik.setFieldValue('plantId', newValue?.recordId)
                    }}
                    error={formik.touched.plantId && Boolean(formik.errors.plantId)}
                  />
                </Grid>
                <Grid item xs={12}>
                  <ResourceComboBox
                    endpointId={ManufacturingRepository.ProductionLine.qry}
                    name='lineId'
                    label={labels.prodLine}
                    readOnly={isPosted || isClosed}
                    columnsInDropDown={[
                      { key: 'reference', value: 'Reference' },
                      { key: 'name', value: 'Name' }
                    ]}
                    values={formik.values}
                    valueField='recordId'
                    displayField={['reference', 'name']}
                    maxAccess={maxAccess}
                    onChange={(_, newValue) => {
                      formik.setFieldValue('lineId', newValue?.recordId)
                    }}
                    error={formik.touched.lineId && Boolean(formik.errors.lineId)}
                  />
                </Grid>
                <Grid item xs={12}>
                  <CustomTextArea
                    name='notes'
                    label={labels.description}
                    value={formik?.values?.notes}
                    rows={2.5}
                    readOnly={isPosted || isClosed}
                    maxAccess={maxAccess}
                    onChange={formik.handleChange}
                    onClear={() => formik.setFieldValue('notes', '')}
                    error={formik.touched.notes && Boolean(formik.errors.notes)}
                  />
                </Grid>
              </Grid>
            </Grid>
          </Grid>
        </Fixed>
        <Grow>
          <DataGrid
            onChange={value => formik.setFieldValue('rows', value)}
            value={formik.values.rows}
            error={formik.errors.rows}
            name='rows'
            maxAccess={maxAccess}
            initialValues={initialValues?.rows?.[0]}
            columns={columns}
            enableFilters
            highlightRow={{
              condition: row => !!row?.note?.trim(),
              color: () => '#f9f763'
            }}
            allowAddNewLine={!isPosted && !isClosed}
            allowDelete={!isPosted && !isClosed}
            disabled={isPosted || isClosed}
          />
        </Grow>
        <Fixed>
          <Grid container xs={6}>
            <CustomNumberField
              name='totalQty'
              label={labels.totalQty}
              maxAccess={maxAccess}
              value={roundTo(totalQty)}
              maxLength='30'
              readOnly
              error={formik.touched.totalQty && Boolean(formik.errors.totalQty)}
            />
          </Grid>
        </Fixed>
      </VertLayout>
    </FormShell>
  )
}

ProductionOrderForm.width = 1200
ProductionOrderForm.height = 680
