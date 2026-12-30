import { useContext, useEffect } from 'react'
import { Grid } from '@mui/material'
import * as yup from 'yup'
import toast from 'react-hot-toast'
import ResourceComboBox from '@argus/shared-ui/src/components/Shared/ResourceComboBox'
import CustomDatePicker from '@argus/shared-ui/src/components/Inputs/CustomDatePicker'
import { VertLayout } from '@argus/shared-ui/src/components/Layouts/VertLayout'
import { Grow } from '@argus/shared-ui/src/components/Layouts/Grow'
import { RequestsContext } from '@argus/shared-providers/src/providers/RequestsContext'
import { ControlContext } from '@argus/shared-providers/src/providers/ControlContext'
import { DataSets } from '@argus/shared-domain/src/resources/DataSets'
import { useForm } from '@argus/shared-hooks/src/hooks/form'
import { useInvalidate } from '@argus/shared-hooks/src/hooks/resource'
import { formatDateFromApi, formatDateToISO } from '@argus/shared-domain/src/lib/date-helper'
import { SystemRepository } from '@argus/repositories/src/repositories/SystemRepository'
import { TimeAttendanceRepository } from '@argus/repositories/src/repositories/TimeAttendanceRepository'
import { DefaultsContext } from '@argus/shared-providers/src/providers/DefaultsContext'
import { ResourceIds } from '@argus/shared-domain/src/resources/ResourceIds'
import FormShell from '@argus/shared-ui/src/components/Shared/FormShell'

export default function PeriodForm({ labels, maxAccess, store, setStore}) {
  const { getRequest, postRequest } = useContext(RequestsContext)
  const { platformLabels } = useContext(ControlContext)
  const { systemDefaults } = useContext(DefaultsContext)
  const editMode = !!store.recordId

  const pytvStartDate = parseInt(systemDefaults?.list?.find(({ key }) => key === 'pytvStartDate')?.value) || null
  const pytvEndDate = parseInt(systemDefaults?.list?.find(({ key }) => key === 'pytvEndDate')?.value) || null

  const invalidate = useInvalidate({
    endpointId: TimeAttendanceRepository.AttendancePeriod.page
  })

  const initialValues = {
    recordId: null,
    fiscalYear: null,
    periodId: null,
    startDate: null,
    endDate: null,
    status: 1
  }

  const { formik } = useForm({
    maxAccess,
    initialValues,
    validationSchema: yup.object({
      fiscalYear: yup.number().required(),
      periodId: yup.number().required(),
      startDate: yup.date().required(),
      endDate: yup.date().required(),
      status: yup.number().required()
    }),
    onSubmit: async values => {
      await postRequest({
        extension: TimeAttendanceRepository.AttendancePeriod.set,
        record: JSON.stringify({
          ...values,
          startDate: formatDateToISO(new Date(values.startDate)).trim(),
          endDate: formatDateToISO(new Date(values.endDate)).trim()
        })
      })

      toast.success(editMode ? platformLabels.Edited : platformLabels.Added)
      const id = `${values.fiscalYear}${String(values.periodId).padStart(2, '0')}`
      formik.setFieldValue('recordId', id)
      setStore({ recordId: id, fiscalYear: values.fiscalYear, periodId: values.periodId })
      invalidate()
    }
  })

  const isPosted = formik.values?.status == 2

  async function onPost () {
    await postRequest({
     extension: TimeAttendanceRepository.AttendancePeriod.post,
     record: JSON.stringify(formik.values)
    })
    toast.success(platformLabels.Posted) 
    refetchForm()  
    invalidate()
  }

  const actions = [
    {
      key: 'Locked',
      condition: isPosted,
      disabled: true
    },
    {
      key: 'Unlocked',
      condition: !isPosted,
      onClick: onPost,
      disabled: !editMode 
    },
  ]

  async function refetchForm () {
    const res = await getRequest({
        extension: TimeAttendanceRepository.AttendancePeriod.get,
        parameters: `_fiscalYear=${store.fiscalYear}&_periodId=${store.periodId}`
      })
      if (!res?.record) return
      
      formik.resetForm({ 
        values: {
         ...res.record,
          recordId: store.recordId,
          startDate: formatDateFromApi(res.record.startDate),
          endDate: formatDateFromApi(res.record.endDate)
        }
      })

      setStore(prevStore => ({
        ...prevStore,
        isPosted: res?.record?.status == 2
      }))
  }

  const calculateDates = (fiscalYear, month) => {
    const start = new Date(fiscalYear, month - 1, 1)
    const end = new Date(fiscalYear, month, 0)

    if (!pytvStartDate || !pytvEndDate) return { startDate: start, endDate: end }

    const startMonth = pytvStartDate > start.getDate() ? start.getMonth() - 1 : start.getMonth()

    return {
      startDate: new Date(start.getFullYear(), startMonth, pytvStartDate),
      endDate: new Date(end.getFullYear(), end.getMonth(), pytvEndDate)
    }
  }

  const setPeriod = periodId => {
    const { startDate = null, endDate = null } = periodId ? calculateDates(formik.values.fiscalYear, periodId) : {}
    formik.setValues({...formik.values, periodId, startDate, endDate })
  }

  useEffect(() => {
   if (editMode) refetchForm()
  }, [])

  return (
    <FormShell 
      resourceId={ResourceIds.AttendancePeriod} 
      form={formik} 
      maxAccess={maxAccess} 
      editMode={editMode}
      actions={actions}
      disabledSubmit={isPosted}>

      <VertLayout>
        <Grow>
        <Grid container spacing={2}>
            <Grid item xs={6}>
              <ResourceComboBox
                endpointId={SystemRepository.FiscalYears.qry}
                name='fiscalYear'
                label={labels.fiscalYear}
                valueField='fiscalYear'
                displayField='fiscalYear'
                values={formik.values}
                required
                readOnly={editMode}
                maxAccess={maxAccess}
                onChange={(_, newValue) => {
                setPeriod(null)
                formik.setFieldValue('fiscalYear', newValue?.fiscalYear || null)
                }}
                error={formik.touched.fiscalYear && Boolean(formik.errors.fiscalYear)}
              />
            </Grid>
            <Grid item xs={6}>
              <ResourceComboBox
                endpointId={formik.values.fiscalYear && SystemRepository.Period.qry}
                parameters={`_fiscalYear=${formik.values.fiscalYear}`}
                name='periodId'
                label={labels.period}
                valueField='periodId'
                displayField='periodName'
                values={formik.values}
                required
                readOnly={editMode || !formik.values.fiscalYear || isPosted}
                maxAccess={maxAccess}
                onChange={(_, newValue) => setPeriod(newValue?.periodId || null) }
                error={formik.touched.periodId && Boolean(formik.errors.periodId)}
              />
            </Grid>
            <Grid item xs={6}>
              <CustomDatePicker
                name='startDate'
                label={labels.startDate}
                value={formik.values.startDate}
                required
                readOnly
                onChange={formik.setFieldValue}
                onClear={() => formik.setFieldValue('startDate', null)}
                maxAccess={maxAccess}
                error={formik.touched.startDate && Boolean(formik.errors.startDate)}
              />
            </Grid>
            <Grid item xs={6}>
              <CustomDatePicker
                name='endDate'
                label={labels.endDate}
                value={formik.values.endDate}
                required
                readOnly
                onChange={formik.setFieldValue}
                onClear={() => formik.setFieldValue('endDate', null)}
                maxAccess={maxAccess}
                error={formik.touched.endDate && Boolean(formik.errors.endDate)}
              />
            </Grid>
            <Grid item xs={6}>
              <ResourceComboBox
                datasetId={DataSets.FY_PERIOD_STATUS}
                name='status'
                label={labels.status}
                valueField='key'
                displayField='value'
                values={formik.values}
                required
                readOnly
                maxAccess={maxAccess}
                onChange={(_, newValue) => {
                formik.setFieldValue('status', newValue?.key || '')
                }}
                error={formik.touched.status && Boolean(formik.errors.status)}
              />
            </Grid>
        </Grid>
        </Grow>
      </VertLayout>
    </FormShell>
  )
}