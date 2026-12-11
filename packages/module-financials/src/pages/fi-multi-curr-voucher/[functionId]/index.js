import { useContext } from 'react'
import toast from 'react-hot-toast'
import Table from '@argus/shared-ui/src/components/Shared/Table'
import RPBGridToolbar from '@argus/shared-ui/src/components/Shared/RPBGridToolbar'
import { VertLayout } from '@argus/shared-ui/src/components/Layouts/VertLayout'
import { Fixed } from '@argus/shared-ui/src/components/Layouts/Fixed'
import { Grow } from '@argus/shared-ui/src/components/Layouts/Grow'
import { RequestsContext } from '@argus/shared-providers/src/providers/RequestsContext'
import { ControlContext } from '@argus/shared-providers/src/providers/ControlContext'
import { useWindow } from '@argus/shared-providers/src/providers/windows'
import { useResourceQuery } from '@argus/shared-hooks/src/hooks/resource'
import { useDocumentTypeProxy } from '@argus/shared-hooks/src/hooks/documentReferenceBehaviors'
import { useRecordLock } from '@argus/shared-hooks/src/hooks/useRecordLock'
import { ResourceIds } from '@argus/shared-domain/src/resources/ResourceIds'
import { SystemFunction } from '@argus/shared-domain/src/resources/SystemFunction'
import { Router } from '@argus/shared-domain/src/lib/useRouter'
import { FinancialRepository } from '@argus/repositories/src/repositories/FinancialRepository'
import MultiCurrencyVoucherForm from '@argus/shared-ui/src/components/Shared/MultiCurrencyVoucherForm'

export default function MultiCurrencyVoucher() {
  const { getRequest, postRequest } = useContext(RequestsContext)
  const { platformLabels } = useContext(ControlContext)
  const { stack } = useWindow()
  const { checkLock } = useRecordLock()
  const { functionId } = Router()

  const isReceipt = Number(functionId) === SystemFunction.MultiCurrencyVoucherReceipt
  const resourceId = isReceipt ? ResourceIds.MultiCurrencyRV : ResourceIds.MultiCurrencyPV

  const endpoints = isReceipt
    ? FinancialRepository.MultiCurrencyReceiptVoucher
    : FinancialRepository.MultiCurrencyPaymentVoucher

  async function fetchGridData(options = {}) {
    const { _startAt = 0, _pageSize = 50, params = [] } = options

    const response = await getRequest({
      extension: endpoints.page,
      parameters: `_startAt=${_startAt}&_params=${params}&_pageSize=${_pageSize}`
    })

    return { ...response, _startAt }
  }

  async function fetchWithSearch({ filters, pagination }) {
    if (filters?.qry) {
      return await getRequest({
        extension: endpoints.snapshot,
        parameters: `_filter=${filters.qry}`
      })
    }

    return fetchGridData({ _startAt: pagination._startAt || 0, params: filters?.params })
  }

  const {
    query: { data },
    refetch,
    labels,
    filterBy,
    paginationParameters,
    access,
    invalidate
  } = useResourceQuery({
    queryFn: fetchGridData,
    endpointId: endpoints.page,
    datasetId: ResourceIds.MultiCurrencyRV,
    DatasetIdAccess: resourceId,
    filter: {
      filterFn: fetchWithSearch,
      default: { functionId }
    }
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
      field: 'plantName', 
      headerName: labels.plant, 
      flex: 1 
    },
    { 
      field: 'accountRef', 
      headerName: labels.accountRef, 
      flex: 1 
    },
    { 
      field: 'accountName', 
      headerName: labels.accountName, 
      flex: 1 
    },
    { 
      field: 'currencyRef', 
      headerName: labels.currency, 
      flex: 1 
    },
    { 
      field: 'amount', 
      headerName: labels.amount, 
      flex: 1, 
      type: 'number' 
    },
    {
      field: 'statusName',
      headerName: labels.status,
      type: 'badge',
      family: 'document',
      valueField: 'status',
      flex: 1
    }
  ]

  async function openForm(obj) {
    const canOpen = await checkLock({
      resourceId,
      recordId: obj?.recordId,
      disabled: obj?.status == 3
    })

    if (!canOpen) return

    stack({
      Component: MultiCurrencyVoucherForm,
      props: { recordId: obj?.recordId, functionId }
    })
  }

  const { proxyAction } = useDocumentTypeProxy({
    functionId,
    action: openForm
  })

  const del = async obj => {
    await postRequest({
      extension: endpoints.del,
      record: JSON.stringify(obj)
    })
    invalidate()
    toast.success(platformLabels.Deleted)
  }
  
  return (
    <VertLayout>
      <Fixed>
        <RPBGridToolbar onAdd={proxyAction} maxAccess={access} filterBy={filterBy} reportName={'FIMCV'}/>
      </Fixed>
      <Grow>
        <Table
          name='table'
          columns={columns}
          gridData={data}
          rowId={['recordId']}
          onEdit={openForm}
          onDelete={del}
          deleteConfirmationType='strict'
          pageSize={50}
          paginationParameters={paginationParameters}
          refetch={refetch}
          paginationType='api'
          maxAccess={access}
        />
      </Grow>
    </VertLayout>
  )
}