import { useState, useEffect, useContext } from 'react'
import { RequestsContext } from '@argus/shared-providers/src/providers/RequestsContext'
import Table from '@argus/shared-ui/src/components/Shared/Table'
import { VertLayout } from '@argus/shared-ui/src/components/Layouts/VertLayout'
import { Grow } from '@argus/shared-ui/src/components/Layouts/Grow'
import { Fixed } from '@argus/shared-ui/src/components/Layouts/Fixed'
import { Grid } from '@mui/material'
import ResourceComboBox from '@argus/shared-ui/src/components/Shared/ResourceComboBox'
import { ManufacturingRepository } from '@argus/repositories/src/repositories/ManufacturingRepository'
import { SystemRepository } from '@argus/repositories/src/repositories/SystemRepository'
import { useForm } from '@argus/shared-hooks/src/hooks/form'

const WorkCenterLoadForm = ({ labels, maxAccess }) => {
  const [data, setData] = useState([])
  const { getRequest } = useContext(RequestsContext)

  const { formik } = useForm({
    maxAccess,
    initialValues: {
      fiscalYear: null,
      periodId: null,
      brandId: null
    }
  })

  const columns = [
    {
      field: 'workCenterRef',
      headerName: labels.workCenterRef,
      flex: 1
    },
    {
      field: 'workCenterName',
      headerName: labels.workCenterName,
      flex: 1
    },
    {
      field: 'openPoQty',
      headerName: labels.openPoQty,
      flex: 1,
      type: 'number'
    },
    {
      field: 'draftQty',
      headerName: labels.draftQty,
      flex: 1,
      type: 'number'
    },
    {
      field: 'releasedQty',
      headerName: labels.releasedQty,
      flex: 1,
      type: 'number'
    },
    {
      field: 'totalQty',
      headerName: labels.totalQty,
      flex: 1,
      type: 'number'
    },
    {
      field: 'workCenterCapacity',
      headerName: labels.workCenterCapacity,
      flex: 1,
      type: 'number'
    },
    {
      field: 'variance',
      headerName: labels.variance,
      flex: 1,
      type: 'number'
    }
  ]

  async function fetchGridData() {
    const batchId = formik.values.batchId
    const fiscalYear = formik.values.fiscalYear
    const periodId = formik.values.periodId

    if(!batchId || !fiscalYear || !periodId) {
      setData({ list: [] });
      return;
    }

    const res = await getRequest({
      extension: ManufacturingRepository.WorkCenterLoad.qry,
      parameters: `_batchId=${batchId}&_fiscalYear=${fiscalYear}&_periodId=${periodId}`
    })

    setData(res)
  }

  useEffect(() => {
   fetchGridData()
  }, [formik.values.batchId, formik.values.fiscalYear, formik.values.periodId])

  return (
    <VertLayout>
      <Grow>
        <Fixed>
          <Grid container spacing={2} sx={{ p: 2 }}>
            <Grid item xs={4}>
              <ResourceComboBox
                endpointId={SystemRepository.FiscalYears.qry}
                name='fiscalYear'
                label={labels.fiscalYear}
                valueField='fiscalYear'
                displayField='fiscalYear'
                values={formik.values}
                required
                maxAccess={maxAccess}
                onChange={(_, newValue) => {
                  formik.setFieldValue('periodId', newValue?.periodId || null)
                  formik.setFieldValue('fiscalYear', newValue?.fiscalYear || null)
                }}
                error={formik.touched.fiscalYear && Boolean(formik.errors.fiscalYear)}
              />
            </Grid>
            <Grid item xs={4}>
              <ResourceComboBox
                endpointId={formik.values.fiscalYear && SystemRepository.Period.qry}
                parameters={`_fiscalYear=${formik.values.fiscalYear}`}
                name='periodId'
                readOnly={!formik.values.fiscalYear}
                label={labels.period}
                valueField='periodId'
                displayField='periodName'
                values={formik.values}
                required
                maxAccess={maxAccess}
                onChange={(_, newValue) => {
                  formik.setFieldValue('periodId', newValue?.periodId || null)
                }}
                error={formik.touched.periodId && Boolean(formik.errors.periodId)}
              />
            </Grid>
            <Grid item xs={4}>
              <ResourceComboBox
                endpointId={ManufacturingRepository.ProductionBatch.qry}
                name='batchId'
                label={labels.productionBatch}
                valueField='recordId'
                displayField={['reference', 'name', 'daysCount']}
                columnsInDropDown={[
                  { key: 'reference', value: 'Reference' },
                  { key: 'name', value: 'Name' },
                  { key: 'daysCount', value: 'Days Count' }
                ]}
                required
                displayFieldWidth={1.3}
                values={formik.values}
                maxAccess={maxAccess}
                onChange={(_, newValue) => {
                  formik.setFieldValue('batchId', newValue?.recordId || null)
                }}
                error={formik.touched.batchId && Boolean(formik.errors.batchId)}
              />
            </Grid>
          </Grid>
        </Fixed>
        <Table
          name='wclTable'
          columns={columns}
          gridData={data}
          rowId={['workCenterId']}
          maxAccess={maxAccess}
          paginationType='client'
          pageSize={50}
        />
      </Grow>
    </VertLayout>
  )
}


export default WorkCenterLoadForm
