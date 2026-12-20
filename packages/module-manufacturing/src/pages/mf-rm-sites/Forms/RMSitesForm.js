import { useContext, useEffect } from 'react'
import toast from 'react-hot-toast'
import Form from '@argus/shared-ui/src/components/Shared/Form'
import { DataGrid } from '@argus/shared-ui/src/components/Shared/DataGrid'
import { VertLayout } from '@argus/shared-ui/src/components/Layouts/VertLayout'
import { Grow } from '@argus/shared-ui/src/components/Layouts/Grow'
import { useForm } from '@argus/shared-hooks/src/hooks/form'
import { RequestsContext } from '@argus/shared-providers/src/providers/RequestsContext'
import { ControlContext } from '@argus/shared-providers/src/providers/ControlContext'
import { ManufacturingRepository } from '@argus/repositories/src/repositories/ManufacturingRepository'
import { InventoryRepository } from '@argus/repositories/src/repositories/InventoryRepository'

export default function RMSitesForm({ _labels, access }) {
  const { getRequest, postRequest } = useContext(RequestsContext)
  const { platformLabels } = useContext(ControlContext)

  const { formik } = useForm({
    maxAccess: access,
    initialValues: { 
      items: [
        { 
          id: 1, 
          siteRef: '', 
          siteName: '' 
        }
      ] 
    },
    onSubmit: async values => {
      const items = values.items
        .filter(item => item.siteId)
        .map(({ siteId, siteRef, siteName }) => ({ siteId, siteRef, siteName }))

      await postRequest({
        extension: ManufacturingRepository.RawMaterialSite.set2,
        record: JSON.stringify({ items })
      })

      toast.success(platformLabels.Edited)
      fetchData()
    }
  })

  async function fetchData() {
    const response = await getRequest({
      extension: ManufacturingRepository.RawMaterialSite.qry,
      parameters: ''
    })

    const list = (response?.list || []).map((item, index) => ({ ...item, id: index + 1 }))

    formik.setFieldValue('items', list.length ? list : [{ id: 1, siteId: null, siteRef: '', siteName: '' }])
  }

  useEffect(() => {
    fetchData()
  }, [])

  const columns = [
    {
      component: 'resourcecombobox',
      label: _labels.site,
      name: 'siteRef',
      props: {
        endpointId: InventoryRepository.Site.qry,
        valueField: 'recordId',
        displayField: 'reference',
        columnsInDropDown: [
          { key: 'reference', value: 'Reference' },
          { key: 'name', value: 'Name' }
        ],
        displayFieldWidth: 2,
        mapping: [
          { from: 'recordId', to: 'siteId' },
          { from: 'reference', to: 'siteRef' },
          { from: 'name', to: 'siteName' }
        ]
      }
    },
    {
      component: 'textfield',
      label: _labels.siteName,
      name: 'siteName',
      props: {
        readOnly: true
      }
    },
  ]

  return (
    <Form onSave={formik.handleSubmit} maxAccess={access} editMode={false}>
      <VertLayout>
        <Grow>
          <DataGrid
            onChange={value => formik.setFieldValue('items', value)}
            value={formik.values.items}
            error={formik.errors.items}
            columns={columns}
            maxAccess={access}
            name='items'
          />
        </Grow>
      </VertLayout>
    </Form>
  )
}