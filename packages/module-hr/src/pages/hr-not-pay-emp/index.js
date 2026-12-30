import { PayrollRepository } from '@argus/repositories/src/repositories/PayrollRepository'
import { ResourceIds } from '@argus/shared-domain/src/resources/ResourceIds'
import { SystemFunction } from '@argus/shared-domain/src/resources/SystemFunction'
import { useDocumentTypeProxy } from '@argus/shared-hooks/src/hooks/documentReferenceBehaviors'
import { useResourceQuery } from '@argus/shared-hooks/src/hooks/resource'
import { ControlContext } from '@argus/shared-providers/src/providers/ControlContext'
import { CommonContext } from '@argus/shared-providers/src/providers/CommonContext'
import { RequestsContext } from '@argus/shared-providers/src/providers/RequestsContext'
import { useWindow } from '@argus/shared-providers/src/providers/windows'
import { useContext, useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import { VertLayout } from '@argus/shared-ui/src/components/Layouts/VertLayout'
import { Fixed } from '@argus/shared-ui/src/components/Layouts/Fixed'
import { Grid } from '@mui/material'
import { ResourceLookup } from '@argus/shared-ui/src/components/Shared/ResourceLookup'
import GridToolbar from '@argus/shared-ui/src/components/Shared/GridToolbar'
import CustomButton from '@argus/shared-ui/src/components/Inputs/CustomButton'
import { Grow } from '@argus/shared-ui/src/components/Layouts/Grow'
import Table from '@argus/shared-ui/src/components/Shared/Table'
import { DataSets } from '@argus/shared-domain/src/resources/DataSets'

const NotifyPayList = () => {
  const { postRequest, getRequest } = useContext(RequestsContext)
  const { platformLabels } = useContext(ControlContext)
  const { stack } = useWindow()
  const { getAllKvsByDataset } = useContext(CommonContext)
  const [values, setValues] = useState({ payId: null })
  const [data, setData] = useState([])
  const [notificationStatus, setNotificationStatus] = useState([])


  const {
    refetch,
    labels,
    access,
    paginationParameters,
    invalidate
  } = useResourceQuery({
    endpointId: PayrollRepository.GeneratePayroll.page,
    datasetId: ResourceIds.NotifyPayrollEmployees,
  })

  useEffect(() => {
    getAllKvsByDataset({
      _dataset: DataSets.PAYROLL_EMP_NOTIFICATION_STATUS,
      callback: result => setNotificationStatus(result || [])
    })
  }, [])

  const columns = [
    {
      field: 'employeeRef',
      headerName: labels.reference,
      flex: 1
    },
    {
      field: 'employeeName',
      headerName: labels.name,
      flex: 1
    },
    {
      field: 'workMail',
      headerName: labels.workMail,
      flex: 1
    },
    {
      field: 'notificationStatusName',
      headerName: labels.payDate,
      flex: 1,
    }
  ]

  async function fetchGridData(payId) {

    const response = await getRequest({
      extension: PayrollRepository.GeneratePayroll.qry2,
      parameters: `_payId=${payId}`
    })

    setData(response.list || [])
  }

  async function startNotification() {
  if (!values.payId) {
    toast.error('Please select a payroll first')
    return
  }

  const employeesToNotify = data.filter(
    item => item.notificationStatus === 0 || item.notificationStatus === 1
  )

  if (!employeesToNotify.length) {
    toast.error('No employees pending notification')
    return
  }

    for (const employee of employeesToNotify) {
      const response = await postRequest({
        extension: PayrollRepository.GeneratePayroll.mail,
        record: JSON.stringify({
          payId: employee.payId,
          seqNo: employee.seqNo,
          resend: employee.notificationStatus === 1
        })
      })

      const statusId = response?.recordId

      const status = notificationStatus.find(
        item => item.key === statusId
      )

      setData(prev =>
        prev.map(item =>
          item.payId === employee.payId && item.seqNo === employee.seqNo
            ? {
                ...item,
                notificationStatus: statusId,
                notificationStatusName: status?.value
              }
            : item
        )
      )
    }

    toast.success('Notifications processed successfully')

}

  return (
    <VertLayout>
      <Fixed>
        <GridToolbar 
          maxAccess={access} 
          leftSection={
            <Grid item xs={9}>
              <ResourceLookup
                endpointId={PayrollRepository.Payroll.snapshot}
                valueField='reference'
                displayField='reference'
                name='payId'
                formObject={values}
                label={labels.payroll}
                secondDisplayField={false}
                valueShow='reference'
                maxAccess={access}
                onChange={(_, newValue) => {
                  setValues(prev => ({ payId: newValue?.recordId || null }))
                  fetchGridData(newValue?.recordId || null)
                }}
              />
            </Grid>
          }
          rightSection={
            <Grid item xs={3}>
              <CustomButton
                onClick={() => {
                  startNotification()
                }}
                image={'preview.png'}
                tooltipText={platformLabels.Preview}
              />
            </Grid>
          }
        />
      </Fixed>
      <Grow>
        <Table
          name='table'
          columns={columns}
          gridData={{ list: data }}
          rowId={['recordId']}
          refetch={refetch}
          pageSize={50}
          maxAccess={access}
          paginationParameters={paginationParameters}
          paginationType='api'
        />
      </Grow>
    </VertLayout>
  )
}

export default NotifyPayList
