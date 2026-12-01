import { useState } from 'react'
import { Button, Box } from '@mui/material'
import toast from 'react-hot-toast'
import Table from '@argus/shared-ui/src/components/Shared/Table'
import { VertLayout } from '@argus/shared-ui/src/components/Layouts/VertLayout'
import { Fixed } from '@argus/shared-ui/src/components/Layouts/Fixed'
import { Grow } from '@argus/shared-ui/src/components/Layouts/Grow'
import { useWindow } from '@argus/shared-providers/src/providers/windows'
import ComponentsForm from './Forms/ComponentsForm'

const labels = {
  rawMaterial: 'Raw Material',
  replacement: 'Replacement',
  required: 'Required',
  available: 'Available',
  shortage: 'Shortage',
  components: 'Components',
  replacements: 'Replacements'
}

const OpenProductionOrders = () => {
  const { stack } = useWindow()

  const [selections, setSelections] = useState({ RM3: ['RM3-001'] })


  const openComponents = row => {
    stack({
      Component: ComponentsForm,
      props: { rm: row.rm },
      width: 700,
      height: 420,
      title: `${labels.components} - ${row.rm}`
    })
  }

  const openReplacements = row => {
    //replacement
    stack({
      
    })
  }

  const columns = [
    { field: 'rm', headerName: labels.rawMaterial, flex: 1 },
    { field: 'replacement', headerName: labels.replacement, flex: 1.5 },
    { field: 'required', headerName: labels.required, flex: 1, type: 'number' },
    { field: 'available', headerName: labels.available, flex: 1, type: 'number' },
    { field: 'shortage', headerName: labels.shortage, flex: 1, type: 'number' },
    {
      field: 'actions',
      headerName: '',
      flex: 1.6,
      sortable: false,
      renderCell: params => (
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button size='small' variant='outlined' onClick={() => openComponents(params.row)}>
            {labels.components}
          </Button>
          <Button size='small' variant='contained' onClick={() => openReplacements(params.row)}>
            {labels.replacements}
          </Button>
        </Box>
      )
    }
  ]

  return (
    <VertLayout>
      <Fixed />
      <Grow>
        <Table
          name='table'
          columns={columns}
          gridData={{ list: rows, count: rows.length }}
          rowId={['recordId']}
          pageSize={50}
          maxAccess={{}}
        />
      </Grow>
    </VertLayout>
  )
}

export default OpenProductionOrders