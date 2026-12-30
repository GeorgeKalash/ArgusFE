import { useContext } from 'react'
import Table from '@argus/shared-ui/src/components/Shared/Table'
import toast from 'react-hot-toast'
import GridToolbar from '@argus/shared-ui/src/components/Shared/GridToolbar'
import { RequestsContext } from '@argus/shared-providers/src/providers/RequestsContext'
import { ResourceIds } from '@argus/shared-domain/src/resources/ResourceIds'
import { useResourceQuery } from '@argus/shared-hooks/src/hooks/resource'
import { VertLayout } from '@argus/shared-ui/src/components/Layouts/VertLayout'
import { Fixed } from '@argus/shared-ui/src/components/Layouts/Fixed'
import { Grow } from '@argus/shared-ui/src/components/Layouts/Grow'
import { LeaveManagementRepository } from '@argus/repositories/src/repositories/LeaveManagementRepository'
import PeriodsForm from './PeriodsForm'
import { useWindow } from '@argus/shared-providers/src/providers/windows'
import { ControlContext } from '@argus/shared-providers/src/providers/ControlContext'

const PeriodsTab = ({ store, labels, maxAccess, window }) => {
  const { getRequest, postRequest } = useContext(RequestsContext)
  const { recordId } = store
  const { stack } = useWindow()
  const { platformLabels } = useContext(ControlContext)

  async function fetchGridData() {
    return await getRequest({
      extension: LeaveManagementRepository.LeavePeriod.qry,
      parameters: `&_lsId=${recordId}`
    })
  }

  const {
    query: { data },
    invalidate
  } = useResourceQuery({
    enabled: !!recordId,
    datasetId: ResourceIds.LeaveSchedule,
    queryFn: fetchGridData,
    endpointId: LeaveManagementRepository.LeavePeriod.qry
  })

  const columns = [
    {
      field: 'startAt',
      headerName: labels.startAt,
      flex: 1
    },
    {
      field: 'periodName',
      headerName: labels.period,
      flex: 1
    },
    {
      field: 'amount',
      headerName: labels.amount,
      flex: 1,
      type: 'number'
    },
    {
      field: 'accumulationName',
      headerName: labels.accumulation,
      flex: 1
    },
    {
      field: 'maxAmount',
      headerName: labels.maxAmount,
      flex: 1,
      type: 'number'
    },
    {
      field: 'carryOverName',
      headerName: labels.carryOverName,
      flex: 1
    },
    {
      field: 'carryOverMax',
      headerName: labels.carryOverMax,
      flex: 1
    }
  ]

  const add = () => {
    openForm()
  }

  const edit = obj => {
    openForm(obj)
  }

  function openForm(obj) {
    stack({
      Component: PeriodsForm,
      props: {
        labels,
        recordId: recordId,
        seqNo: obj?.seqNo,
        maxAccess,
        window
      },
      width: 500,
      height: 500,
      title: labels.period
    })
  }

  const del = async obj => {
    await postRequest({
      extension: LeaveManagementRepository.LeavePeriod.del,
      record: JSON.stringify(obj)
    })
    invalidate()
    toast.success(platformLabels.Deleted)
  }

  return (
    <VertLayout>
      <Fixed>
        <GridToolbar onAdd={add} maxAccess={maxAccess} />
      </Fixed>
      <Grow>
        <Table
          name='periods'
          columns={columns}
          gridData={data}
          rowId={['recordId']}
          onEdit={edit}
          onDelete={del}
          pagination={false}
          maxAccess={maxAccess}
        />
      </Grow>
    </VertLayout>
  )
}

export default PeriodsTab
