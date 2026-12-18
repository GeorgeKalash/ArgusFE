import { useContext } from 'react'
import { Grid } from '@mui/material'
import { RequestsContext } from '@argus/shared-providers/src/providers/RequestsContext'
import { useForm } from '@argus/shared-hooks/src/hooks/form'
import { ResourceIds } from '@argus/shared-domain/src/resources/ResourceIds'
import { VertLayout } from '@argus/shared-ui/src/components/Layouts/VertLayout'
import { Fixed } from '@argus/shared-ui/src/components/Layouts/Fixed'
import { Grow } from '@argus/shared-ui/src/components/Layouts/Grow'
import { DataGrid } from '@argus/shared-ui/src/components/Shared/DataGrid'
import FieldSet from '@argus/shared-ui/src/components/Shared/FieldSet'
import Form from '@argus/shared-ui/src/components/Shared/Form'
import ResourceComboBox from '@argus/shared-ui/src/components/Shared/ResourceComboBox'
import { ManufacturingRepository } from '@argus/repositories/src/repositories/ManufacturingRepository'
import useResourceParams from '@argus/shared-hooks/src/hooks/useResourceParams'
import useSetWindow from '@argus/shared-hooks/src/hooks/useSetWindow'
import { ControlContext } from '@argus/shared-providers/src/providers/ControlContext'

const ProdVarietyForm = ({ window }) => {
  const { getRequest } = useContext(RequestsContext)
  const { platformLabels } = useContext(ControlContext)
  const { labels, access } = useResourceParams({
    datasetId: ResourceIds.ProductionVariety
  })

  useSetWindow({ title: platformLabels.Variety, window })

  const sections = [
    { name: 'categories', title: labels.category },
    { name: 'groups', title: labels.itemGroup },
    { name: 'collections', title: labels.collection },
    { name: 'brands', title: labels.brand },
    { name: 'metals', title: labels.metal }
  ]

  const { formik } = useForm({
    maxAccess: access,
    initialValues: {
      batchId: null,
      categories: [],
      groups: [],
      collections: [],
      brands: [],
      metals: []
    }
  })

  async function getData(batchId) {
    if (!batchId) {
      formik.setValues({
        ...formik.values,
        batchId: null,
        categories: [],
        groups: [],
        collections: [],
        brands: [],
        metals: []
      })

      return
    }

    const res = await getRequest({
      extension: ManufacturingRepository.ProductionBatch.variety,
      parameters: `_batchId=${batchId}`
    })

    const pack = res?.record ?? {}

    formik.setValues({
      ...formik.values,
      batchId,
      ...Object.fromEntries(
        sections.map(({ name }) => [name, (pack?.[name] ?? []).map((row, index) => ({ ...row, id: index + 1 }))])
      )
    })
  }

  const columns = [
    {
      component: 'textfield',
      label: labels.reference,
      name: 'reference',
      props: { readOnly: true }
    },
    {
      component: 'textfield',
      label: labels.name,
      name: 'name',
      props: { readOnly: true }
    },
    {
      component: 'numberfield',
      label: labels.qty,
      name: 'qty',
      flex: 1,
      props: { readOnly: true, decimalScale: 2 }
    },
    {
      component: 'numberfield',
      label: labels.pcs,
      name: 'pcs',
      flex: 1,
      props: { readOnly: true }
    },
    {
      component: 'numberfield',
      label: labels.pct,
      name: 'pct',
      flex: 1,
      props: { readOnly: true, decimalScale: 2 }
    }
  ]

  return (
    <Form onSave={formik.handleSubmit} isSaved={false} maxAccess={access} fullSize>
      <VertLayout>
        <Fixed>
          <Grid container spacing={2} sx={{ p: 2 }}>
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
                onChange={(_, newValue) => getData(newValue?.recordId || null)}
              />
            </Grid>
          </Grid>
        </Fixed>
        <Grow>
          <Grid container spacing={2} sx={{ display: 'flex', flex: 1, p: 2 }}>
            {sections.map(({ name, title }) => (
              <Grid item xs={6} key={name} sx={{ display: 'flex', height: 200 }}>
                <FieldSet title={title}>
                  <DataGrid
                    onChange={value => formik.setFieldValue(name, value)}
                    value={formik.values[name] || []}
                    columns={columns}
                    name={name}
                    allowDelete={false}
                    allowAddNewLine={false}
                    disabled={true}
                    maxAccess={access}
                  />
                </FieldSet>
              </Grid>
            ))}
          </Grid>
        </Grow>
      </VertLayout>
    </Form>
  )
}

ProdVarietyForm.width = 1200
ProdVarietyForm.height = 800 

export default ProdVarietyForm