import { useForm } from '@argus/shared-hooks/src/hooks/form'
import { useContext, useEffect, useRef } from 'react'
import * as yup from 'yup'
import { RequestsContext } from '@argus/shared-providers/src/providers/RequestsContext'
import { ManufacturingRepository } from '@argus/repositories/src/repositories/ManufacturingRepository'
import { Grow } from '@argus/shared-ui/src/components/Layouts/Grow'
import { VertLayout } from '@argus/shared-ui/src/components/Layouts/VertLayout'
import { ControlContext } from '@argus/shared-providers/src/providers/ControlContext'
import { DataGrid } from '@argus/shared-ui/src/components/Shared/DataGrid'
import { createConditionalSchema } from '@argus/shared-domain/src/lib/validation'
import Form from '@argus/shared-ui/src/components/Shared/Form'
import { useError } from '@argus/shared-providers/src/providers/error'
import useResourceParams from '@argus/shared-hooks/src/hooks/useResourceParams'
import { ResourceIds } from '@argus/shared-domain/src/resources/ResourceIds'
import ItemWindow from '@argus/shared-ui/src/components/Shared/ItemWindow'
import { useWindow } from '@argus/shared-providers/src/providers/windows'
import ImageViewer from '@argus/shared-ui/src/components/Shared/ImageViewer'
import { SystemRepository } from '@argus/repositories/src/repositories/SystemRepository'

const PreviewPR = ({ requestId, plantId, metalId, parentFormik, onSelect, window }) => {
  const { getRequest } = useContext(RequestsContext)
  const { platformLabels } = useContext(ControlContext)
  const { stack: stackError } = useError()
  const { stack } = useWindow()
  const rowsRef = useRef([])

  const { labels, access: maxAccess } = useResourceParams({
    datasetId: ResourceIds.PreviewPR
  })

  const conditions = {
    qty: row => ({
      optional: !row?.checked,
      valid: !row?.checked || row.qty != null
    }),
    pcs: row => ({
      optional: !row?.checked,
      valid: !row?.checked || Number(row.pcs) > 0
    })
  }
  
  const { schema, requiredFields } = createConditionalSchema(conditions, true, maxAccess, 'rows')

  const { formik } = useForm({
    validationSchema: yup.object({
      rows: yup.array().of(schema)
    }),
    conditionSchema: ['rows'],
    initialValues: {
      rows: []
    },
    onSubmit: async values => {
      const selectedRows = values.rows.filter(
        row => row.checked && Object.values(requiredFields)?.every(fn => fn(row))
      )

      if (!selectedRows.length) {
        stackError({
          message: platformLabels.checkItemsBeforeAppend
        })
        return
      }

      onSelect(selectedRows)
      window.close()
    }
  })

  rowsRef.current = formik.values.rows

  async function loadRows({ refresh = false } = {}) {
    const res = await getRequest({
      extension: ManufacturingRepository.ProductionRequest.preview,
      parameters: `_requestId=${requestId}&_plantId=${plantId}&_metalId=${metalId}`
    })

    if (!res?.list?.length) return

    const selectedItemsMap = new Map((parentFormik.values.items || []).map(item => [item.itemId, item]))
    const currentRowsMap = new Map((rowsRef.current || []).map(row => [row.itemId, row]))

    const rows = res.list.map((item, index) => {
      const existing = refresh ? currentRowsMap.get(item.itemId) : null

      if (existing) {
        return {
          ...item,
          id: existing.id,
          checked: existing.checked,
          pcs: existing.pcs,
          qty: existing.qty
        }
      }

      const selectedItem = selectedItemsMap.get(item.itemId)

      return {
        id: index + 1,
        ...item,
        checked: !!selectedItem,
        qty: selectedItem ? selectedItem.qty : item.qty
      }
    })

    formik.setValues({ rows })
  }

  const columns = [
    {
      component: 'checkbox',
      label: ' ',
      name: 'checked',
      flex: 0.5,
      async onChange({ row: { update, newRow } }) {
        if (!newRow?.selected) {
          update({
            qty: 0
          })
        }
      }
    },
    {
      component: 'button',
      name: 'image',
      flex: 0.75,
      label: labels.image,
      props: {
        imgSrc:'/images/buttonsIcons/attachment.png', 
        color: '#3a3a3a',
        onCondition: row => ({
          disabled: !row?.itemId 
        })
      },
      onClick: async (e, row) => {
        const result = await getRequest({
          extension: SystemRepository.Attachment.get,
          parameters: `_resourceId=${ResourceIds.Item}&_seqNo=${0}&_recordId=${row?.itemId}`
        })

        stack({
          Component: ImageViewer,
          props: {
            imageUrl: result?.record?.url  || '/images/emptyPhoto.jpg',
            title: row?.sku
          }
        })
      }
    },
    {
      component: 'textfield',
      label: labels.sku,
      name: 'sku',
      flex: 1,
      link: {
        enabled: true,
        popup: row =>
          stack({
            Component: ItemWindow,
            props: {
              obj: {
                recordId: row.itemId,
                ...row
              },
              onSuccess: () => loadRows({ refresh: true })
            },
            nextToTitle: row?.sku
          })
      },
      props: { 
        readOnly: true
      }
    },
    {
      component: 'textfield',
      label: labels.itemName,
      name: 'itemName',
      flex: 1,
      props: { 
        readOnly: true 
      }
    },
    {
      component: 'numberfield',
      label: labels.weight,
      name: 'itemWeight',
      flex: 1,
      props: {
        readOnly: true
      }
    },
    {
      component: 'textfield',
      label: labels.metalRef,
      name: 'metalRef',
      flex: 1,
      props: {
        readOnly: true 
      }
    },
    {
      component: 'textfield',
      label: labels.itemGroupName,
      name: 'groupName',
      flex: 1,
      props: { 
        readOnly: true 
      }
    },
    {
      component: 'textfield',
      label: labels.collection,
      name: 'collectionName',
      flex: 1,
      props: { 
        readOnly: true 
      }
    },
    {
      component: 'textfield',
      label: labels.category,
      name: 'categoryName',
      flex: 1,
      props: {
        readOnly: true
      }
    },
    {
      component: 'textfield',
      label: labels.brandName,
      name: 'brandName',
      flex: 1,
      props: {
        readOnly: true
      }
    },
    {
      component: 'numberfield',
      label: labels.onhand,
      name: 'onHand',
      flex: 1,
      props: {
        readOnly: true 
      }
    },
    {
      component: 'numberfield',
      label: labels.st_qty,
      name: 'sts_qty',
      flex: 1,
      props: { 
        readOnly: true
      }
    },
    {
      component: 'numberfield',
      label: labels.lt_qty,
      name: 'lts_qty',
      flex: 1,
      props: { 
        readOnly: true
      }
    },
    {
      component: 'numberfield',
      label: labels.pcs,
      name: 'pcs',
      flex: 1,
      props: { 
        decimalScale: 0, 
        maxLength: 9,
        allowNegative: false ,
      },
      async onChange({ row: { update, newRow } }) {
        let qty = 0

        qty = newRow.itemWeight ? newRow.pcs * newRow.itemWeight : 0
        
        update({
          qty: qty
        })
      },
      propsReducer({ row, props }) {
        return {
          ...props,
          readOnly: !row.checked
        }
      }
    },
    {
      component: 'numberfield',
      label: labels.qty,
      name: 'qty',
      flex: 1,
      props: { 
        decimalScale: 2, 
        allowNegative: false,
        readOnly: true
      }
    }
  ]

  useEffect(() => {
    loadRows()
  }, [])

  return (
    <Form onSave={formik.handleSubmit} maxAccess={maxAccess} fullSize>
      <VertLayout>
        <Grow>
          <DataGrid
            onChange={value => formik.setFieldValue('rows', value)}
            value={formik.values.rows}
            error={formik.errors.rows}
            columns={columns}
            allowDelete={false}
            allowAddNewLine={false}
            enableFilters={true}
            showCounterColumn={true}
            maxAccess={maxAccess}/>
        </Grow>
      </VertLayout>
    </Form>
  )
}

export default PreviewPR