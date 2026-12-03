import { useContext } from 'react'
import { Box, IconButton } from '@mui/material'
import Image from 'next/image'
import Table from '@argus/shared-ui/src/components/Shared/Table'
import { RequestsContext } from '@argus/shared-providers/src/providers/RequestsContext'
import { VertLayout } from '@argus/shared-ui/src/components/Layouts/VertLayout'
import { Fixed } from '@argus/shared-ui/src/components/Layouts/Fixed'
import { Grow } from '@argus/shared-ui/src/components/Layouts/Grow'
import { useWindow } from '@argus/shared-providers/src/providers/windows'
import RawMaterialUsageForm from './Forms/RawMaterialUsageForm'
import { ResourceIds } from '@argus/shared-domain/src/resources/ResourceIds'
import { useResourceQuery } from '@argus/shared-hooks/src/hooks/resource'
import { ManufacturingRepository } from '@argus/repositories/src/repositories/ManufacturingRepository'
import RawMaterialReplacementForm from './Forms/RawMaterialReplacementForm'

const OpenProductionOrders = () => {
  const { stack } = useWindow()
  const { getRequest } = useContext(RequestsContext)

  async function fetchGridData() {
    const response = await getRequest({
      extension: ManufacturingRepository.OpenPORawMaterial.qry,
      parameters: `_rmId=0`
    })

    response.list = (response?.list || []).map(item => {
      const qty = parseFloat(item.qty) || 0
      const onHand = parseFloat(item.onHand) || 0

      return { ...item, shortage: qty > onHand ? qty - onHand : 0 }
    })

    return response
  }

  const {
      query: { data },
      labels,
      access,
      refetch
    } = useResourceQuery({
      queryFn: fetchGridData,
      endpointId: ManufacturingRepository.OpenPORawMaterial.qry,
      datasetId: ResourceIds.OpenPORawMaterial
    })

  //const [selections, setSelections] = useState({ RM3: ['RM3-001'] })


  const openRmUsage = row => {
    stack({
      Component: RawMaterialUsageForm,
      props: { row: row, labels: labels, maxAccess: access },
      width: 700,
      height: 420,
      title: `${labels.rmUsage} - ${row.rmSku}`
    })
  }

  const openReplacements = row => {
    stack({
      Component: RawMaterialReplacementForm,
      props: {
        row,
        labels,
        maxAccess: access,
        onSave: (parentRow, selected) => console.log(parentRow, selected)
      },
      width: 650,
      height: 480,
      title: `${labels.replacementRM} - ${row.rmSku}`
    })
  }

  const columns = [
    { field: 'rmSku', headerName: labels.rawMaterial, flex: 1 },
    { field: 'rmName', headerName: labels.rawMaterial, flex: 1 },
    { field: 'appliedRMSku', headerName: labels.replacement, flex: 1 },
    { field: 'appliedRMName', headerName: labels.replacement, flex: 1 },
    { field: 'qty', headerName: labels.required, flex: 0.5, type: 'number' },
    { field: 'onHand', headerName: labels.available, flex: 0.5, type: 'number' },
    { field: 'shortage', headerName: labels.shortage, flex: 0.5, type: 'number' },
    {
      field: 'RMUsage',
      headerName: labels.rmUsage,
      flex: 0.5,
      cellRenderer: row => {
        return (
          <Box display='flex' justifyContent='center' alignItems='center' height='100%'>
            <IconButton
              size='small'
              onClick={() =>
                openRmUsage(row?.data)
              }
            >
              <Image
                src='/images/buttonsIcons/open-external.png'
                width={18}
                height={18}
              />
            </IconButton>
          </Box>
        )
      }
    },
    {
      field: 'replacements',
      headerName: labels.replacements,
      flex: 0.5,
      cellRenderer: row => {
        return (
          <Box display='flex' justifyContent='center' alignItems='center' height='100%'>
            <IconButton
              size='small'
              onClick={() =>
                openReplacements(row?.data)
              }
            >
              <Image
                src='/images/buttonsIcons/open-external.png'
                width={18}
                height={18}
              />
            </IconButton>
          </Box>
        )
      }
    }
  ]

  return (
    <VertLayout>
      <Fixed />
      <Grow>
        <Table
          name='table'
          columns={columns}
          gridData={data}
          rowId={['recordId']}
          pageSize={50}
          paginationType='client'
          refetch={refetch}
          maxAccess={access}
        />
      </Grow>
    </VertLayout>
  )
}

export default OpenProductionOrders