import { useMemo } from 'react'
import Table from '@argus/shared-ui/src/components/Shared/Table'
import { VertLayout } from '@argus/shared-ui/src/components/Layouts/VertLayout'
import { Grow } from '@argus/shared-ui/src/components/Layouts/Grow'

export default function ComponentsForm({ labels, maxAccess, rm }) {
  

  const columns = [
    { field: 'sku', headerName: labels.sku, flex: 1 },
    { field: 'qty', headerName: labels.qty, flex: 1, type: 'number' },
    { field: 'downSize', headerName: labels.downSize, flex: 1, type: 'number' },
    { field: 'old', headerName: `${rm} ${labels.old}`, flex: 1, type: 'number' },
    { field: 'nw', headerName: `${rm} ${labels.new}`, flex: 1, type: 'number' }
  ]

  return (
    <VertLayout>
      <Grow>
        <Table
          name='componentsTable'
          columns={columns}
          gridData={{ list: rows, count: rows.length }}
          rowId={['recordId']}
          pageSize={50}
          maxAccess={maxAccess}
        />
      </Grow>
    </VertLayout>
  )
}

ComponentsForm.width = 700
ComponentsForm.height = 420