import { useContext, useEffect } from 'react'
import toast from 'react-hot-toast'
import { Grid } from '@mui/material'
import { RequestsContext } from '@argus/shared-providers/src/providers/RequestsContext'
import { useResourceQuery } from '@argus/shared-hooks/src/hooks/resource'
import { ResourceIds } from '@argus/shared-domain/src/resources/ResourceIds'
import { VertLayout } from '@argus/shared-ui/src/components/Layouts/VertLayout'
import { Fixed } from '@argus/shared-ui/src/components/Layouts/Fixed'
import { Grow } from '@argus/shared-ui/src/components/Layouts/Grow'
import { ControlContext } from '@argus/shared-providers/src/providers/ControlContext'
import { useForm } from '@argus/shared-hooks/src/hooks/form'
import { DataGrid } from '@argus/shared-ui/src/components/Shared/DataGrid'
import { formatDateFromApi } from '@argus/shared-domain/src/lib/date-helper'
import { useError } from '@argus/shared-providers/src/providers/error'
import Form from '@argus/shared-ui/src/components/Shared/Form'
import ResourceComboBox from '@argus/shared-ui/src/components/Shared/ResourceComboBox'
import { ManufacturingRepository } from '@argus/repositories/src/repositories/ManufacturingRepository'
import { useWindow } from '@argus/shared-providers/src/providers/windows'
import { InventoryRepository } from '@argus/repositories/src/repositories/InventoryRepository'
import AssignBatchForm from './Forms/AttachBatch'
import WorkCenterLoadForm from './Forms/WorkCenterLoadForm'
import GenerateRawMaterials from './Forms/GenerateRawMaterials'
import ConfirmationDialog from '@argus/shared-ui/src/components/ConfirmationDialog'
import ProdVarietyForm from '@argus/shared-ui/src/components/Shared/ProdVariety'

const OpenProductionOrder = () => {
  const { getRequest, postRequest } = useContext(RequestsContext)
  const { platformLabels } = useContext(ControlContext)
  const { stack: stackError } = useError()
  const { stack } = useWindow()

  const { labels, access } = useResourceQuery({
    datasetId: ResourceIds.OpenProductionOrder
  })

  const { formik } = useForm({
    maxAccess: access,
    initialValues: {
      categoryId: null,
      brandId: null,
      groupId: null,
      collectionId: null,
      batchId: null,
      metalId: null,
      items: []
    },
    onSubmit: async obj => {
      const itemValues = obj?.items
        .filter(item => item.isChecked)
        .map(({ id, isChecked, ...item }) => item)
      if (itemValues?.length < 1) {
        stackError({
          message: platformLabels.checkItemsBeforeAppend
        })

        return
      }

      await postRequest({
        extension: ManufacturingRepository.ProductionOrder.generate,
        record: JSON.stringify({ items: itemValues })
      })

      toast.success(platformLabels.Generated)
      getData()
      
    }
  })

  async function getData(filters = formik.values) {
    const result = await getRequest({
      extension: ManufacturingRepository.ProductionOrder.open,
      parameters: `_brandId=${filters.brandId || 0}&_categoryId=${filters.categoryId || 0}&_groupId=${filters.groupId || 0}&_collectionId=${filters.collectionId || 0}&_batchId=${filters.batchId || 0}&_metalId=${filters.metalId || 0}`
    })

    const res = result?.list?.map((item, index) => ({
      ...item,
      id: index + 1,
      date: formatDateFromApi(item.date),
      balance: item.qty - item.producedQty,
      balancePcs: item.pcs - item.producedPcs,
    }))

    formik.setFieldValue('items', res)
  }

   useEffect(() => {
      ;(async function () {
        getData()
      })()
    }, [])

  const checkedItems = formik.values.items?.filter(item => item.isChecked) || []
  const hasChecked = checkedItems.length > 0

  async function assignBatch(batchId) {
    const items =
      formik.values.items
        ?.filter(item => item.isChecked)
        .map(({ id, isChecked, producedNowQty, producedNowPcs, ...item }) => ({
          ...item,
          batchQty: producedNowQty || 0,
          batchPcs: producedNowPcs || 0
        })) || []

    await postRequest({
      extension: ManufacturingRepository.ProductionBatch.assign,
      record: JSON.stringify({ batchId, items })
    })

    toast.success(platformLabels.Updated)
    getData()
  }

  function openAssignBatch() {
    stack({
      Component: AssignBatchForm,
      props: {
        labels,
        maxAccess: access,
        onSave: assignBatch
      },
      width: 550,
      height: 250,
      title: platformLabels.AssignBatch
    })
  }

  async function unassignBatch() {
    await assignBatch(null)
  }

  async function generateRawMaterials() {
    stack({
      Component: GenerateRawMaterials,
      props: {
        labels,
        maxAccess: access
      },
      width: 450,
      height: 250,
      title: platformLabels.generateRM
    })
  }

  async function workCenterLoad() {
    stack({
      Component: WorkCenterLoadForm,
      props: {
        labels,
        maxAccess: access
      },
      width: 1200,
      height: 800,
      title: platformLabels.workCenterLoad
    })
  }

  const isCheckedAll = formik.values.items?.length > 0 && formik.values.items?.every(item => item?.isChecked)

  const columns = [
    {
      component: 'checkbox',
      name: 'isChecked',
      flex: 0.3,
      checkAll: {
        value: isCheckedAll,
        visible: true,
        onChange({ checked }) {
          const items = formik.values.items.map(({ isChecked, ...item }) => ({
            ...item,
            isChecked: checked,
            producedNowQty: checked ? item.balancePcs * item.itemWeight : 0,
            producedNowPcs: checked ? item.balancePcs : 0
          }))
          formik.setFieldValue('items', items)
        }
      },

      async onChange({ row: { update, newRow } }) {
        update({
          producedNowQty: newRow.isChecked ? newRow.balancePcs * newRow.itemWeight : 0,
          producedNowPcs: newRow.isChecked ? newRow.balancePcs : 0
        })
      }
    },
    {
      component: 'image',
      name: 'pictureUrl',
      label: labels.image,
      width: 30,
      clickable: true,
      titleField: 'sku'
    },
    {
      component: 'textfield',
      label: labels.poRef,
      name: 'poRef',
      props: { readOnly: true }
    },
    {
      component: 'textfield',
      label: labels.sku,
      name: 'sku',
      props: { readOnly: true }
    },
    {
      component: 'textfield',
      label: labels.name,
      name: 'itemName',
      props: { readOnly: true }
    },
    {
      component: 'textfield',
      label: labels.batchRef,
      name: 'batchRef',
      props: { readOnly: true }
    },
    {
      component: 'textfield',
      label: labels.productionBatch,
      name: 'batchName',
      props: { readOnly: true }
    },
    {
      component: 'numberfield',
      label: labels.itemWeight,
      name: 'itemWeight',
      props: { readOnly: true }
    },
    {
      component: 'numberfield',
      label: labels.qty,
      name: 'qty',
      props: { readOnly: true }
    },
    {
      component: 'numberfield',
      label: labels.pcs,
      name: 'pcs',
      props: { readOnly: true }
    },
    {
      component: 'numberfield',
      label: labels.balancePcs,
      name: 'balancePcs',
      props: { readOnly: true, decimalScale: 2 }
    },
    {
      component: 'numberfield',
      label: labels.priority,
      name: 'priority',
      props: { readOnly: true, decimalScale: 0 }
    },
    {
      component: 'numberfield',
      label: labels.produced,
      name: 'producedQty',
      props: { readOnly: true }
    },
    {
      component: 'numberfield',
      label: labels.balance,
      name: 'balance',
      props: { readOnly: true, decimalScale: 2 }
    },
    {
      component: 'numberfield',
      label: labels.genPcs,
      name: 'producedNowPcs',
      updateOn: 'blur',
      defaultValue: 0,
      props: {
        decimalScale: 2
      },
      propsReducer({ row, props }) {
        return { ...props, readOnly: !row.isChecked }
      },
      async onChange({ row: { update, newRow } }) {
        const { producedNowPcs, balancePcs } = newRow
        let value = producedNowPcs
        const maxValue = balancePcs

        if (value > maxValue) 
        value = maxValue

        update({ 
          producedNowPcs: value || 0,
          producedNowQty: value * newRow.itemWeight
        })
      }
    },
    {
      component: 'numberfield',
      label: labels.genQty,
      name: 'producedNowQty',
      updateOn: 'blur',
      defaultValue: 0,
      props: {
        decimalScale: 2
      },
      propsReducer({ row, props }) {
        return { ...props, readOnly: !row.isChecked }
      },
      async onChange({ row: { update, newRow } }) {
        const { producedNowQty, balance } = newRow
        let value = producedNowQty
        const maxValue = balance

        if (value > maxValue) 
        value = maxValue

        update({ 
          producedNowQty: value || 0,
          producedNowPcs: value / newRow.itemWeight
        })
      }
    }
  ]

  function confirmation() {
    stack({
      Component: ConfirmationDialog,
      props: {
        DialogText: platformLabels.unassignBatchConfirmation,
        fullScreen: false,
        close: true,
        okButtonAction: unassignBatch
      },
      width: 400,
      height: 150,
      expandable: false,
      refresh: false,
      draggable: false
    })
  }

  function openVariety() {
    stack({
      Component: ProdVarietyForm
    })
  }

  const actions = [
    {
      key: 'generate',
      condition: true,
      onClick: () => formik.handleSubmit()
    },
    {
      key: 'assignBatch',
      condition: true,
      onClick: openAssignBatch,
      disabled: !hasChecked
    },
    {
      key: 'unassignBatch',
      condition: true,
      onClick: confirmation,
      disabled: !hasChecked
    },
    {
      key: 'GenerateRM',
      condition: true,
      onClick: generateRawMaterials,
    },
    {
      key: 'WorkCenterLoad',
      condition: true,
      onClick: workCenterLoad,
    },
    {
      key: 'Variety', 
      condition: true,
      onClick: openVariety
    }
    
  ]

  return (
    <Form
      actions={actions}
      onSave={formik.handleSubmit}
      isSaved={false}
      maxAccess={access}
      fullSize
    >
      <VertLayout>
        <Fixed>
          <Grid container spacing={2} sx={{ p: 2 }}>
            <Grid item xs={4}>
              <ResourceComboBox
                endpointId={InventoryRepository.Category.qry}
                parameters='_pagesize=30&_startAt=0&_name='
                name='categoryId'
                label={labels.category}
                valueField='recordId'
                displayField={['caRef', 'name']}
                columnsInDropDown={[
                  { key: 'caRef', value: 'Reference' },
                  { key: 'name', value: 'Name' }
                ]}
                displayFieldWidth={1.5}
                values={formik.values}
                maxAccess={access}
                onChange={(_, newValue) => {
                  const categoryId = newValue?.recordId || null
                  formik.setFieldValue('categoryId', categoryId)
                  getData({ ...formik.values, categoryId })
                }}
              />
            </Grid>

            <Grid item xs={4}>
              <ResourceComboBox
                endpointId={InventoryRepository.Brands.qry}
                name='brandId'
                label={labels.brand}
                valueField='recordId'
                displayField={['reference', 'name']}
                columnsInDropDown={[
                  { key: 'reference', value: 'Reference' },
                  { key: 'name', value: 'Name' }
                ]}
                displayFieldWidth={1.5}
                values={formik.values}
                maxAccess={access}
                onChange={(_, newValue) => {
                  const brandId = newValue?.recordId || null
                  formik.setFieldValue('brandId', brandId)
                  getData({ ...formik.values, brandId })
                }}
              />
            </Grid>
            <Grid item xs={4}>
              <ResourceComboBox
                endpointId={InventoryRepository.Group.qry}
                parameters='_startAt=0&_pageSize=1000'
                values={formik.values}
                name='groupId'
                label={labels.itemGroup}
                valueField='recordId'
                maxAccess={access}
                displayField={['reference', 'name']}
                columnsInDropDown={[
                  { key: 'reference', value: 'Reference' },
                  { key: 'name', value: 'Name' }
                ]}
                onChange={(_, newValue) => {
                  const groupId = newValue?.recordId || null
                  formik.setFieldValue('groupId', groupId)
                  getData({ ...formik.values, groupId })
                }}
              />
            </Grid>

            <Grid item xs={4}>
              <ResourceComboBox
                endpointId={InventoryRepository.Collections.qry}
                name='collectionId'
                label={labels.collection}
                valueField='recordId'
                displayField={['reference', 'name']}
                columnsInDropDown={[
                  { key: 'reference', value: 'Reference' },
                  { key: 'name', value: 'Name' }
                ]}
                displayFieldWidth={1.5}
                values={formik.values}
                maxAccess={access}
                onChange={(_, newValue) => {
                  const collectionId = newValue?.recordId || null
                  formik.setFieldValue('collectionId', collectionId)
                  getData({ ...formik.values, collectionId })
                }}
              />
            </Grid>
            <Grid item xs={4}>
              <ResourceComboBox
                endpointId={ManufacturingRepository.ProductionBatch.qry}
                name='batchId'
                label={labels.productionBatch}
                valueField='recordId'
                displayField={['reference', 'name']}
                columnsInDropDown={[
                  { key: 'reference', value: 'Reference' },
                  { key: 'name', value: 'Name' }
                ]}
                displayFieldWidth={1.5}
                values={formik.values}
                maxAccess={access}
                onChange={(_, newValue) => {
                  const batchId = newValue?.recordId || null
                  formik.setFieldValue('batchId', batchId)
                  getData({ ...formik.values, batchId })
                }}
              />
            </Grid>
            
            <Grid item xs={4}>
              <ResourceComboBox
                endpointId={InventoryRepository.Metals.qry}
                name='metalId'
                label={labels.metal}
                valueField='recordId'
                displayField='reference'
                values={formik.values}
                maxAccess={access}
                onChange={(_, newValue) => {
                  const metalId = newValue?.recordId || null
                  formik.setFieldValue('metalId', metalId)
                  getData({ ...formik.values, metalId })
                }}
              />
            </Grid>
          </Grid>
        </Fixed>
        <Grow>
          <DataGrid
            onChange={value => formik.setFieldValue('items', value)}
            value={formik.values.items}
            error={formik.errors.items}
            columns={columns}
            name='items'
            enableFilters
            allowDelete={false}
            allowAddNewLine={false}
            maxAccess={access}
          />
        </Grow>
      </VertLayout>
    </Form>
  )
}

export default OpenProductionOrder
