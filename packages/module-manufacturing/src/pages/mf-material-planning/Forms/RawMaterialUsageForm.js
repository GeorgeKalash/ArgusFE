import { useContext, useEffect, useState } from 'react'
import Table from '@argus/shared-ui/src/components/Shared/Table'
import { VertLayout } from '@argus/shared-ui/src/components/Layouts/VertLayout'
import { Grow } from '@argus/shared-ui/src/components/Layouts/Grow'
import { RequestsContext } from '@argus/shared-providers/src/providers/RequestsContext'
import { ManufacturingRepository } from '@argus/repositories/src/repositories/ManufacturingRepository'

export default function RawMaterialUsageForm({ labels, maxAccess, row }) {
  const { getRequest } = useContext(RequestsContext)
  const [data, setData] = useState([])
  
  async function fetchGridData() {
    return await getRequest({
      extension: ManufacturingRepository.RawMaterialUsageRow.qry,
      parameters: `_itemId=${row.rmId}`
    })
  }


  useEffect(() => {
    fetchGridData().then(setData)
  }, [])


  const columns = [
    { field: 'sku', headerName: labels.sku, flex: 1 },
    { field: 'qty', headerName: labels.qty, flex: 1, type: 'number' },
    { field: 'downSize', headerName: labels.downSize, flex: 1, type: 'number' },
    { field: 'oldQty', headerName: labels.old, flex: 1, type: 'number' },
    { field: 'newQty', headerName: labels.new, flex: 1, type: 'number' }
  ]

  return (
    <VertLayout>
      <Grow>
        <Table
          name='rmuTable'
          columns={columns}
          gridData={data ? data : { list: [] }}
          rowId={['recordId']}
          pageSize={50}
          maxAccess={maxAccess}
          pagination={false}
        />
      </Grow>
    </VertLayout>
  )
}

RawMaterialUsageForm.width = 700
RawMaterialUsageForm.height = 420