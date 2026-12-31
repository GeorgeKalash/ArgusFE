import { useEffect, useContext } from 'react'
import toast from 'react-hot-toast'
import { Grid } from '@mui/material'
import Table from '@argus/shared-ui/src/components/Shared/Table'
import { RequestsContext } from '@argus/shared-providers/src/providers/RequestsContext'
import { useResourceQuery } from '@argus/shared-hooks/src/hooks/resource'
import { ResourceIds } from '@argus/shared-domain/src/resources/ResourceIds'
import { useWindow } from '@argus/shared-providers/src/providers/windows'
import { VertLayout } from '@argus/shared-ui/src/components/Layouts/VertLayout'
import GridToolbar from '@argus/shared-ui/src/components/Shared/GridToolbar'
import { SaleRepository } from '@argus/repositories/src/repositories/SaleRepository'
import SalesPriceListForm from './Forms/SalesPriceListForm'
import { ControlContext } from '@argus/shared-providers/src/providers/ControlContext'
import { Grow } from '@argus/shared-ui/src/components/Layouts/Grow'
import { Fixed } from '@argus/shared-ui/src/components/Layouts/Fixed'
import { ResourceLookup } from '@argus/shared-ui/src/components/Shared/ResourceLookup'
import ResourceComboBox from '@argus/shared-ui/src/components/Shared/ResourceComboBox'
import { InventoryRepository } from '@argus/repositories/src/repositories/InventoryRepository'
import { SystemRepository } from '@argus/repositories/src/repositories/SystemRepository'
import { useForm } from '@argus/shared-hooks/src/hooks/form'


const SalesPriceList = () => {
  const { getRequest, postRequest } = useContext(RequestsContext)
  const { stack } = useWindow()
  const { platformLabels } = useContext(ControlContext)

  async function fetchGridData(options = {}) {
    const { _startAt = 0, _pageSize = 50 } = options

    const response = await getRequest({
      extension: SaleRepository.Sales.page,
      parameters: `_itemId=${formik.values?.itemId || 0}&_currencyId=${formik.values?.currencyId || 0}&_plId=${formik.values?.plId || 0}&_muId=${formik.values?.muId || 0}&_startAt=${_startAt}&_pageSize=${_pageSize}`
    })

    return { ...response, _startAt: _startAt }
  }

  const {
    query: { data },
    labels,
    paginationParameters,
    filterBy,
    refetch,
    invalidate,
    access
  } = useResourceQuery({
    queryFn: fetchGridData,
    endpointId: SaleRepository.Sales.page,
    datasetId: ResourceIds.SalesList,
  })

  const { formik } = useForm({
    initialValues: {
      itemId: null,
      currencyId: null,
      plId: null,
    },
    maxAccess: access,
  })

  useEffect(() => {
    refetch()
  }, [formik.values.itemId, formik.values.currencyId, formik.values.plId])

  const columns = [
    {
      field: 'sku',
      headerName: labels.sku,
      flex: 1
    },
    {
      field: 'itemName',
      headerName: labels.itemName,
      flex: 1
    },
    {
      field: 'currencyName',
      headerName: labels.currency,
      flex: 1
    },
    {
      field: 'muName',
      headerName: labels.muName,
      flex: 0.7
    },
    {
      field: 'ptName',
      headerName: labels.priceType,
      flex: 1
    },
    {
      field: 'plName',
      headerName: labels.priceLevel,
      flex: 1
    },
    {
      field: 'vtName',
      headerName: labels.valueType,
      flex: 1
    },
    {
      field: 'value',
      headerName: labels.value,
      flex: 0.7,
      type: 'number'
    },
    {
      field: 'dateLastModified',
      headerName: labels.dateLastModified,
      flex: 1,
      props: { useUTC: true },
      type: 'dateTime'
    }
  ]

  const add = () => {
    openForm()
  }

  const edit = obj => {
    openForm(obj)
  }

  const del = async obj => {
    await postRequest({
      extension: SaleRepository.Sales.del,
      record: JSON.stringify(obj)
    })
    invalidate()
    toast.success(platformLabels.Deleted)
  }

  function openForm(record) {
    stack({
      Component: SalesPriceListForm,
      props: {
        labels,
        record,
        recordId: record?.recordId || null,
        maxAccess: access
      },
      width: 600,
      height: 450,
      title: labels.SalesPriceList
    })
  }

  return (
    <VertLayout>
      <Fixed>
        <GridToolbar hasSearch={false} onAdd={add} maxAccess={access} filterBy={filterBy}
        leftSection={
            <Grid container spacing={2}>
              <Grid item xs={4}>
                <ResourceLookup
                  endpointId={InventoryRepository.Item.snapshot}
                  name='itemId'
                  label={labels.sku}
                  valueField='sku'
                  displayField='name'
                  valueShow='sku'
                  form={formik}
                  displayFieldWidth={2}
                  secondValueShow='itemName'
                  columnsInDropDown={[
                    { key: 'sku', value: 'SKU' },
                    { key: 'name', value: 'Name' }
                  ]}
                  onChange={(_, newValue) => {
                    formik.setFieldValue('itemId', newValue?.recordId || null)
                    formik.setFieldValue('sku', newValue?.sku || '')
                    formik.setFieldValue('itemName', newValue?.name || '')
                  }}
                  maxAccess={access}
                />
              </Grid>
              <Grid item xs={4}>
                <ResourceComboBox
                  endpointId={SystemRepository.Currency.qry}
                  name='currencyId'
                  label={labels.currency}
                  valueField='recordId'
                  displayField={['reference', 'name']}
                  columnsInDropDown={[
                    { key: 'reference', value: 'Reference' },
                    { key: 'name', value: 'Name' }
                  ]}
                  values={ formik.values }
                  maxAccess={access}
                  onChange={(_, newValue) => {
                    formik.setFieldValue('currencyId', newValue?.recordId || null)
                  }}
                />
              </Grid>
              <Grid item xs={4}>
                <ResourceComboBox
                  endpointId={SaleRepository.PriceLevel.qry}
                  name='plId'
                  label={labels.priceLevel}
                  valueField='recordId'
                  displayField={['reference', 'name']}
                  columnsInDropDown={[
                    { key: 'reference', value: 'Reference' },
                    { key: 'name', value: 'Name' }
                  ]}
                  values={ formik.values }
                  maxAccess={access}
                  onChange={(_, newValue) => {
                    formik.setFieldValue('plId', newValue?.recordId || null)
                  }}
                />
              </Grid>
          </Grid>
        }
        />
      </Fixed>
      <Grow>
        <Table
          name='SalesPriceList'
          columns={columns}
          gridData={data}
          rowId={['recordId']}
          onEdit={edit}
          onDelete={del}
          pageSize={50}
          paginationParameters={paginationParameters}
          paginationType='api'
          maxAccess={access}
          refetch={refetch}
        />
      </Grow>
    </VertLayout>
  )
}

export default SalesPriceList
