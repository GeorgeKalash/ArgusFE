import React, { useContext } from 'react'
import Table from './Table'
import { ResourceIds } from '@argus/shared-domain/src/resources/ResourceIds'
import { useResourceQuery } from '@argus/shared-hooks/src/hooks/resource'
import { RequestsContext } from '@argus/shared-providers/src/providers/RequestsContext'
import { VertLayout } from '@argus/shared-ui/src/components/Layouts/VertLayout'
import { Grow } from '@argus/shared-ui/src/components/Layouts/Grow'
import { PurchaseRepository } from '@argus/repositories/src/repositories/PurchaseRepository'
import { Fixed } from '@argus/shared-ui/src/components/Layouts/Fixed'
import { Grid } from '@mui/material'
import CustomTextField from '../Inputs/CustomTextField'
import { ControlContext } from '@argus/shared-providers/src/providers/ControlContext'
import useSetWindow from '@argus/shared-hooks/src/hooks/useSetWindow'

const ItemCostHistory = props => {
  const { itemId, obj, window } = props
  const { getRequest } = useContext(RequestsContext)

  const { platformLabels } = useContext(ControlContext)

  useSetWindow({ title: platformLabels.CostHistory, window })

  const {
    query: { data },
    labels,
    access
  } = useResourceQuery({
    queryFn: fetchGridData,
    endpointId: PurchaseRepository.ItemCostHistory.qry,
    datasetId: ResourceIds.ItemCostHistory
  })

  const columns = [
    {
      field: 'reference',
      headerName: labels.reference,
      flex: 1
    },
    {
      field: 'dtName',
      headerName: labels.docType,
      flex: 1
    },
    {
      field: 'date',
      headerName: labels.date,
      flex: 1,
      type: 'date'
    },
    {
      field: 'functionName',
      headerName: labels.systemFunction,
      flex: 1
    },
    {
      field: 'vendorName',
      headerName: labels.vendor,
      flex: 1
    },
    {
      field: 'currencyName',
      headerName: labels.currency,
      flex: 1
    },
    {
      field: 'qty',
      headerName: labels.qty,
      flex: 1,
      type: 'number'
    },
    {
      field: 'baseLaborPrice',
      headerName: labels.baseLaborPrice,
      flex: 1,
      type: 'number'
    },
    {
      field: 'unitPrice',
      headerName: labels.unitPrice,
      flex: 1,
      type: 'number'
    },
    {
      field: 'markdown',
      headerName: labels.markdown,
      flex: 1,
      type: 'number'
    },
    {
      field: 'tradeDiscount',
      headerName: labels.tradeDiscount,
      flex: 1,
      type: 'number'
    },
    {
      field: 'netCost',
      headerName: labels.netCost,
      flex: 1,
      type: 'number'
    }
  ]

  async function fetchGridData() {
    return await getRequest({
      extension: PurchaseRepository.ItemCostHistory.qry,
      parameters: `_itemId=${itemId}`
    })
  }

  return (
    <VertLayout>
      <Fixed>
        <Grid container spacing={2} sx={{ p: 2 }}>
          <Grid item xs={5}>
            <CustomTextField label={labels.sku} value={obj.sku} readOnly maxAccess={access}/>
          </Grid>
          <Grid item xs={6}></Grid>
          <Grid item xs={5}>
            <CustomTextField label={labels.itemName} value={obj.itemName} readOnly maxAccess={access}/>
          </Grid>
        </Grid>
      </Fixed>
      <Grow>
        <Table
          name='table'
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

ItemCostHistory.width = 1300

export default ItemCostHistory
