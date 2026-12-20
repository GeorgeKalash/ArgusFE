import { useContext, useEffect } from 'react'
import toast from 'react-hot-toast'
import { DataGrid } from '@argus/shared-ui/src/components/Shared/DataGrid'
import FormShell from '@argus/shared-ui/src/components/Shared/FormShell'
import { VertLayout } from '@argus/shared-ui/src/components/Layouts/VertLayout'
import { Grow } from '@argus/shared-ui/src/components/Layouts/Grow'
import { ResourceIds } from '@argus/shared-domain/src/resources/ResourceIds'
import { RequestsContext } from '@argus/shared-providers/src/providers/RequestsContext'
import { ControlContext } from '@argus/shared-providers/src/providers/ControlContext'
import { useForm } from '@argus/shared-hooks/src/hooks/form'
import { ManufacturingRepository } from '@argus/repositories/src/repositories/ManufacturingRepository'
import { InventoryRepository } from '@argus/repositories/src/repositories/InventoryRepository'

const WorkCenterWIPItemsForm = ({ recordId, labels, maxAccess }) => {
  const { getRequest, postRequest } = useContext(RequestsContext)
  const { platformLabels } = useContext(ControlContext)

  const { formik } = useForm({
    initialValues: {
      wcId: recordId,
      items: []
    },
    onSubmit: async values => {
        const items = (values.items || [])
        .filter(row => row.itemId)
        .map(row => ({
            wcId: recordId,
            metalId: row.metalId,
            itemId: row.itemId
        }))

        await postRequest({
        extension: ManufacturingRepository.WorkCenterWIPItem.set2,
        record: JSON.stringify({ wcId: recordId, items })
        })

        toast.success(platformLabels.Edited)
    }
  })

  async function fillGrid() {
    const [metalsRes, savedRes] = await Promise.all([
      getRequest({
        extension: InventoryRepository.Metals.qry,
        parameters: ''
      }),
      getRequest({
        extension: ManufacturingRepository.WorkCenterWIPItem.qry,
        parameters: `_wcId=${recordId}`
      })
    ])

    const savedByMetal = new Map((savedRes?.list || []).map(item => [item.metalId, item]))

    const rows = (metalsRes?.list || []).map((metal, index) => {
      const saved = savedByMetal.get(metal.recordId)

      return {
        id: index + 1,
        wcId: recordId,
        metalId: metal.recordId,
        metalRef: metal.reference,
        itemId: saved?.itemId || null,
        sku: saved?.sku ?? '',
        itemName: saved?.itemName ?? ''
      }
    })

    formik.setFieldValue('items', rows)
  }

  useEffect(() => {
    fillGrid()
  }, [])

  const columns = [
    {
      component: 'textfield',
      label: labels.metal,
      name: 'metalRef',
      props: { readOnly: true }
    },
    {
      component: 'resourcelookup',
      label: labels.sku,
      name: 'sku',
      props: {
        endpointId: InventoryRepository.Item.snapshot,
        valueField: 'sku',
        displayField: 'sku',
        displayFieldWidth: 2,
        columnsInDropDown: [
          { key: 'sku', value: 'SKU' },
          { key: 'name', value: 'Name' }
        ],
        mapping: [
          { from: 'recordId', to: 'itemId' },
          { from: 'sku', to: 'sku' },
          { from: 'name', to: 'itemName' }
        ]
      }
    },
    {
      component: 'textfield',
      label: labels.itemName,
      name: 'itemName',
      props: { readOnly: true }
    }
  ]

  return (
    <FormShell
      form={formik}
      resourceId={ResourceIds.WorkCenterWIPItems}
      isCleared={false}
      isInfo={false}
      maxAccess={maxAccess}
      editMode={true}
    >
      <VertLayout>
        <Grow>
          <DataGrid
            onChange={value => formik.setFieldValue('items', value)}
            value={formik.values.items || []}
            error={formik.errors.items}
            allowDelete={false}
            allowAddNewLine={false}
            columns={columns}
            maxAccess={maxAccess}
          />
        </Grow>
      </VertLayout>
    </FormShell>
  )
}

export default WorkCenterWIPItemsForm