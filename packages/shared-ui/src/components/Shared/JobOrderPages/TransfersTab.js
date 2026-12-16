import Table from '@argus/shared-ui/src/components/Shared/Table'
import { VertLayout } from '@argus/shared-ui/src/components/Layouts/VertLayout'
import { Grow } from '@argus/shared-ui/src/components/Layouts/Grow'

export default function TransfersTab({ store, maxAccess, labels }) {
  const jobTransfers = store?.jobTransfers || []

  const columns = [
    {
      field: 'reference',
      headerName: labels.reference,
      flex: 1.5
    },
    {
      field: 'date',
      headerName: labels.date,
      flex: 1,
      type: 'date'
    },
    {
      field: 'closedDate',
      headerName: labels.closedDate,
      flex: 1,
      type: 'date'
    },
    {
      field: 'postedDate',
      headerName: labels.postedDate,
      flex: 1,
      type: 'date'
    },
    {
      field: 'fromSeqNo',
      headerName: labels.fromSeqNo,
      flex: 1
    },
    {
      field: 'fromWCRef',
      headerName: labels.fromWCRef,
      flex: 1
    },
    {
      field: 'toSeqNo',
      headerName: labels.toSeqNo,
      flex: 1
    },
    {
      field: 'toWCRef',
      headerName: labels.toWCRef,
      flex: 1
    },
    {
      field: 'statusName',
      headerName: labels.statusName,
      flex: 1,
      type: 'badge',
      family: 'document',
      valueField: 'status'
    },
    {
      field: 'qty',
      headerName: labels.qty,
      flex: 1,
      type: 'number'
    },
    {
      field: 'pcs',
      headerName: labels.pcs,
      flex: 1,
      type: 'number'
    }
  ]

  return (
    <VertLayout>
      <Grow>
        <Table
          name='transfersTable'
          columns={columns}
          gridData={{ list: jobTransfers }}
          rowId={['recordId']}
          maxAccess={maxAccess}
          pagination={false}
        />
      </Grow>
    </VertLayout>
  )
}
