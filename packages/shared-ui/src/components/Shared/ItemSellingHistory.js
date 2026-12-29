import React, { useContext } from 'react'
import Table from '@argus/shared-ui/src/components/Shared/Table'
import { ResourceIds } from '@argus/shared-domain/src/resources/ResourceIds'
import { SaleRepository } from '@argus/repositories/src/repositories/SaleRepository'
import { useResourceQuery } from '@argus/shared-hooks/src/hooks/resource'
import { RequestsContext } from '@argus/shared-providers/src/providers/RequestsContext'
import { VertLayout } from '@argus/shared-ui/src/components/Layouts/VertLayout'
import { Grow } from '@argus/shared-ui/src/components/Layouts/Grow'
import useSetWindow from '@argus/shared-hooks/src/hooks/useSetWindow'

const ItemSellingHistory = ({ itemId, clientId, window }) => {
  const { getRequest } = useContext(RequestsContext)

  const {
    query: { data },
    labels,
    access
  } = useResourceQuery({
    endpointId: SaleRepository.ItemSellingHistory.qry,
    datasetId: ResourceIds.ItemSellingHistory,
    filter: {
      filterFn: fetchGridData,
      default: { itemId, clientId }
    }
  })

  useSetWindow({ title: labels.itemSellingHistory, window })

  const columns = [
    {
      field: 'reference',
      headerName: labels.reference,
      flex: 1
    },
    {
      field: 'sku',
      headerName: labels.sku,
      flex: 1
    },
    {
      field: 'itemName',
      headerName: labels.itemName,
      flex: 2
    },
    {
      field: 'clientName',
      headerName: labels.client,
      flex: 1
    },
    {
      field: 'date',
      headerName: labels.date,
      flex: 1,
      type: 'date'
    },
    {
      field: 'baseAmount',
      headerName: labels.amount,
      flex: 1,
      type: 'number'
    },
    {
      field: 'qty',
      headerName: labels.quantity,
      flex: 1,
      type: 'number'
    },
    {
      field: 'muRef',
      headerName: labels.mu,
      flex: 1
    },
    {
      field: 'unitPrice',
      headerName: labels.unitPrice,
      flex: 1,
      type: 'number'
    }
  ]

  async function fetchGridData() {
    return await getRequest({
      extension: SaleRepository.ItemSellingHistory.qry,
      parameters: `_itemId=${itemId || 0}&_clientId=${clientId || 0}`
    })
  }

  return (
    <VertLayout>
      <Grow>
        <Table
          name="itemSellingHistory"
          columns={columns}
          gridData={data}
          rowId={['recordId']}
          maxAccess={access}
          pagination={false}
        />
      </Grow>
    </VertLayout>
  )
}

ItemSellingHistory.width = 1200
ItemSellingHistory.height = 500

export default ItemSellingHistory