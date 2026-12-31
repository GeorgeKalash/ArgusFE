import { useContext } from 'react'
import { Grid } from '@mui/material'
import toast from 'react-hot-toast'
import Table from '@argus/shared-ui/src/components/Shared/Table'
import GridToolbar from '@argus/shared-ui/src/components/Shared/GridToolbar'
import ResourceComboBox from '@argus/shared-ui/src/components/Shared/ResourceComboBox'
import { RequestsContext } from '@argus/shared-providers/src/providers/RequestsContext'
import { useResourceQuery } from '@argus/shared-hooks/src/hooks/resource'
import { ResourceIds } from '@argus/shared-domain/src/resources/ResourceIds'
import { Fixed } from '@argus/shared-ui/src/components/Layouts/Fixed'
import { Grow } from '@argus/shared-ui/src/components/Layouts/Grow'
import { VertLayout } from '@argus/shared-ui/src/components/Layouts/VertLayout'
import { useWindow } from '@argus/shared-providers/src/providers/windows'
import { ControlContext } from '@argus/shared-providers/src/providers/ControlContext'
import { TimeAttendanceRepository } from '@argus/repositories/src/repositories/TimeAttendanceRepository'
import { SystemRepository } from '@argus/repositories/src/repositories/SystemRepository'
import AttendancePeriodWindow from './windows/AttendancePeriodWindow'

export default function AttendancePeriod() {
  const { getRequest, postRequest } = useContext(RequestsContext)
  const { platformLabels } = useContext(ControlContext)
  const { stack } = useWindow()

  async function fetchWithFilter({ filters, pagination }) {
    if (!filters.fiscalYear) return { list: [] }

    const { _startAt = 0, _pageSize = 50 } = pagination || {}

    const response = await getRequest({
      extension: TimeAttendanceRepository.AttendancePeriod.page,
      parameters: `_startAt=${_startAt}&_pageSize=${_pageSize}&_fiscalYear=${filters.fiscalYear}`
    })

    return { ...response, _startAt }
  }

  const {
    query: { data },
    labels,
    access,
    filters,
    filterBy,
    paginationParameters,
    invalidate,
    refetch
  } = useResourceQuery({
    endpointId: TimeAttendanceRepository.AttendancePeriod.page,
    datasetId: ResourceIds.AttendancePeriod,
    enabledOnApplyOnly: true,
    filter: { filterFn: fetchWithFilter }
  })

  const columns = [
    { field: 'periodName', headerName: labels.period, flex: 1 },
    { field: 'startDate', headerName: labels.startDate, flex: 1, type: 'date' },
    { field: 'endDate', headerName: labels.endDate, flex: 1, type: 'date' },
    { field: 'statusName', headerName: labels.status, type: 'badge', family: 'payrollStatus', valueField: 'status', flex: 1 }
  ]

  function openForm(obj) {
    stack({
      Component: AttendancePeriodWindow,
      props: {
        labels,
        maxAccess: access,
        obj,
        recordId: obj ? `${obj.fiscalYear}${String(obj.periodId).padStart(2, '0')}` : null
      },
      width: 900,
      height: 500,
      title: labels.attendancePeriod
    })
  }

  const del = async obj => {
    await postRequest({
      extension: TimeAttendanceRepository.AttendancePeriod.del,
      record: JSON.stringify(obj)
    })
    invalidate()
    toast.success(platformLabels.Deleted)
  }

  return (
    <VertLayout>
      <Fixed>
        <GridToolbar
          onAdd={() => openForm()}
          maxAccess={access}
          leftSection={
            <Grid item xs={3}>
              <ResourceComboBox
                endpointId={SystemRepository.FiscalYears.qry}
                name='fiscalYear'
                label={labels.fiscalYear}
                valueField='fiscalYear'
                displayField='fiscalYear'
                maxAccess={access}
                values={{ fiscalYear: filters.fiscalYear }}
                onChange={(_, newValue) => filterBy('fiscalYear', newValue?.fiscalYear ?? null)}
              />
            </Grid>
          }
        />
      </Fixed>
      <Grow>
        <Table
          name='table'
          columns={columns}
          gridData={data}
          rowId={['fiscalYear', 'periodId']}
          onEdit={openForm}
          onDelete={del}
          refetch={refetch}
          pageSize={50}
          paginationParameters={paginationParameters}
          paginationType='api'
          maxAccess={access}
          actionCondition={(row, actionType) => (actionType === 'delete') ? row.status != 2 : true }
        />
      </Grow>
    </VertLayout>
  )
}


