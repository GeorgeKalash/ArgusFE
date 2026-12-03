import { useContext, useEffect, useState } from 'react'
import { Grid } from '@mui/material'
import Table from '@argus/shared-ui/src/components/Shared/Table'
import Form from '@argus/shared-ui/src/components/Shared/Form'
import { VertLayout } from '@argus/shared-ui/src/components/Layouts/VertLayout'
import { Fixed } from '@argus/shared-ui/src/components/Layouts/Fixed'
import CustomTextField from '@argus/shared-ui/src/components/Inputs/CustomTextField'
import CustomNumberField from '@argus/shared-ui/src/components/Inputs/CustomNumberField'
import { RequestsContext } from '@argus/shared-providers/src/providers/RequestsContext'
import { ManufacturingRepository } from '@argus/repositories/src/repositories/ManufacturingRepository'

export default function RawMaterialReplacementForm({ labels, maxAccess, row, onSave, window }) {
  const { getRequest } = useContext(RequestsContext)
  const [data, setData] = useState({ list: [] })

  async function fetchGridData() {
    const response = await getRequest({
      extension: ManufacturingRepository.RawMaterialReplacement.qry,
      parameters: `_itemId=${row.rmId}`
    })

    const qty = parseFloat(row.qty) || 0

    response.list = (response?.list || []).map((item, index) => {
      const onhand = parseFloat(item.onhand) || 0

      return {
        ...item,
        id: index + 1,
        checked: false,
        shortage: qty > onhand ? qty - onhand : 0
      }
    })

    return response
  }

  useEffect(() => {
    fetchGridData().then(setData)
  }, [])

  const handleCheckboxChange = (rowData, checked) => {
    setData(prev => ({
      ...prev,
      list: prev.list.map(item => (item.itemId === rowData.itemId ? { ...item, checked } : item))
    }))
  }

  const ok = () => {
    onSave?.(row, data.list.filter(item => item.checked))
    window.close()
  }

  const actions = [
    {
      key: 'Ok',
      condition: true,
      onClick: ok
    }
  ]

  const columns = [
    {
      field: 'sku',
      headerName: labels.replacement,
      flex: 1
    },
    {
      field: 'itemName',
      headerName: labels.replacement,
      flex: 1
    },
    {
      field: 'onhand',
      headerName: labels.available,
      flex: 0.7,
      type: 'number'
    },
    {
      field: 'shortage',
      headerName: labels.shortage,
      flex: 0.7,
      type: 'number'
    }
  ]

  return (
    <Form onSave={ok} actions={actions} maxAccess={maxAccess} editMode={false} isSaved={false}>
      <VertLayout>
        <Fixed>
          <Grid container spacing={2}>
            <Grid item xs={4}>
              <CustomTextField
                name='rawMaterial'
                label={labels.rawMaterial}
                value={row?.rmSku}
                maxAccess={maxAccess}
                readOnly
              />
            </Grid>
            <Grid item xs={8}></Grid>
            <Grid item xs={4}>
              <CustomNumberField
                name='required'
                label={labels.required}
                value={row?.qty}
                maxAccess={maxAccess}
                readOnly
              />
            </Grid>
          </Grid>
        </Fixed>
        <Table
          name='replacementTable'
          columns={columns}
          gridData={data}
          pageSize={50}
          maxAccess={maxAccess}
          pagination={false}
          showCheckboxColumn
          showSelectAll={false}
          handleCheckboxChange={handleCheckboxChange}
        />
      </VertLayout>
    </Form>
  )
}

RawMaterialReplacementForm.width = 850
RawMaterialReplacementForm.height = 480