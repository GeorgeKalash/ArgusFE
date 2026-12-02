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

const ProdVariety = () => {
  const { getRequest } = useContext(RequestsContext)

  const { labels, access } = useResourceParams({
    datasetId: ResourceIds.ProductionVariety
  })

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
      categories: (pack?.categories ?? []).map((row, index) => ({ ...row, id: index + 1 })),
      groups: (pack?.groups ?? []).map((row, index) => ({ ...row, id: index + 1 })),
      collections: (pack?.collections ?? []).map((row, index) => ({ ...row, id: index + 1 })),
      brands: (pack?.brands ?? []).map((row, index) => ({ ...row, id: index + 1 })),
      metals: (pack?.metals ?? []).map((row, index) => ({ ...row, id: index + 1 }))
    })
  }

  const columns = [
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
            <Grid item xs={6} sx={{ display: 'flex', height: 200 }}>
              <FieldSet title={labels.category}>
                <DataGrid
                  onChange={value => formik.setFieldValue('categories', value)}
                  value={formik.values.categories || []}
                  columns={columns}
                  name='categories'
                  allowDelete={false}
                  allowAddNewLine={false}
                  disabled={true}
                  maxAccess={access}
                />
              </FieldSet>
            </Grid>
            <Grid item xs={6} sx={{ display: 'flex', height: 200 }}>
              <FieldSet title={labels.itemGroup}>
                <DataGrid
                  onChange={value => formik.setFieldValue('groups', value)}
                  value={formik.values.groups || []}
                  columns={columns}
                  name='groups'
                  allowDelete={false}
                  allowAddNewLine={false}
                  disabled={true}
                  maxAccess={access}
                />
              </FieldSet>
            </Grid>
            <Grid item xs={6} sx={{ display: 'flex', height: 200 }}>
              <FieldSet title={labels.collection}>
                <DataGrid
                  onChange={value => formik.setFieldValue('collections', value)}
                  value={formik.values.collections || []}
                  columns={columns}
                  name='collections'
                  allowDelete={false}
                  allowAddNewLine={false}
                  disabled={true}
                  maxAccess={access}
                />
              </FieldSet>
            </Grid>
            <Grid item xs={6} sx={{ display: 'flex', height: 200 }}>
              <FieldSet title={labels.brand}>
                <DataGrid
                  onChange={value => formik.setFieldValue('brands', value)}
                  value={formik.values.brands || []}
                  columns={columns}
                  name='brands'
                  allowDelete={false}
                  allowAddNewLine={false}
                  disabled={true}
                  maxAccess={access}
                />
              </FieldSet>
            </Grid>
            <Grid item xs={6} sx={{ display: 'flex', height: 200 }}>
              <FieldSet title={labels.metal}>
                <DataGrid
                  onChange={value => formik.setFieldValue('metals', value)}
                  value={formik.values.metals || []}
                  columns={columns}
                  name='metals'
                  allowDelete={false}
                  allowAddNewLine={false}
                  disabled={true}
                  maxAccess={access}
                />
              </FieldSet>
            </Grid>
          </Grid>
        </Grow>
      </VertLayout>
    </Form>
  )
}

export default ProdVariety