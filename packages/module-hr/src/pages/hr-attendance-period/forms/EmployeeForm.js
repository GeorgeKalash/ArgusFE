import { useContext, useEffect } from 'react'
import * as yup from 'yup'
import toast from 'react-hot-toast'
import Form from '@argus/shared-ui/src/components/Shared/Form'
import { DataGrid } from '@argus/shared-ui/src/components/Shared/DataGrid'
import { VertLayout } from '@argus/shared-ui/src/components/Layouts/VertLayout'
import { Grow } from '@argus/shared-ui/src/components/Layouts/Grow'
import { RequestsContext } from '@argus/shared-providers/src/providers/RequestsContext'
import { ControlContext } from '@argus/shared-providers/src/providers/ControlContext'
import { useForm } from '@argus/shared-hooks/src/hooks/form'
import { EmployeeRepository } from '@argus/repositories/src/repositories/EmployeeRepository'
import { TimeAttendanceRepository } from '@argus/repositories/src/repositories/TimeAttendanceRepository'
import { createConditionalSchema } from '@argus/shared-domain/src/lib/validation'

export default function EmployeeForm({ labels, maxAccess, store }) {
  const { getRequest, postRequest } = useContext(RequestsContext)
  const { platformLabels } = useContext(ControlContext)
  const { fiscalYear, periodId, isPosted } = store

  const conditions = {
    employeeRef: row => row?.employeeRef,
    variable: row => row?.variable,
    units: row => row?.units
  }
  const { schema, requiredFields } = createConditionalSchema(conditions, true, maxAccess, 'items')

  const { formik } = useForm({
   maxAccess,
   initialValues: {
    items: [{ id: 1, employeeId: null, employeeRef: null, variable: null, units: null }]
   },
   conditionSchema: ['items'],
   validationSchema: yup.object({ items: yup.array().of(schema) }),
   onSubmit: async values => {
    const items = values.items?.filter(row => Object.values(requiredFields)?.every(fn => fn(row)))

    await postRequest({
      extension: TimeAttendanceRepository.AttendancePeriodEmployee.set2,
      record: JSON.stringify({ fiscalYear, periodId, items })
    })

    toast.success(platformLabels.Edited)
    }
  })

  useEffect(() => {
    ;(async function () {
      if (!fiscalYear || !periodId) return

      const res = await getRequest({
        extension: TimeAttendanceRepository.AttendancePeriodEmployee.qry,
        parameters: `_fiscalYear=${fiscalYear}&_periodId=${periodId}&_employeeId=0`
      })

      const items = res?.list?.map((item, index) => ({ ...item, id: index + 1 }))
      formik.setValues({ items: items?.length ? items : formik.initialValues.items })
    })()
  }, [fiscalYear, periodId])

  const columns = [
    {
      component: 'resourcelookup',
      label: labels.employee,
      name: 'employeeRef',
      props: {
        endpointId: EmployeeRepository.Employee.snapshot,
        parameters: { _branchId: 0 },
        valueField: 'reference',
        displayField: 'reference',
        displayFieldWidth: 2,
        readOnly: isPosted,
        mapping: [
          { from: 'recordId', to: 'employeeId' },
          { from: 'reference', to: 'employeeRef' },
          { from: 'fullName', to: 'name' }
        ],
        columnsInDropDown: [
          { key: 'reference', value: 'Reference' },
          { key: 'fullName', value: 'Name' }
        ]
      },
      async onChange({ row: { update, newRow } }) {
        update({ employeeName: newRow?.name || '' })
      }
    },
    {
      component: 'textfield',
      label: labels.employeeName,
      name: 'employeeName',
      props: { readOnly: true }
    },
    {
      component: 'resourcelookup',
      label: labels.variable,
      name: 'variable',
      props: {
        endpointId: TimeAttendanceRepository.Variable.snapshot,
        valueField: 'recordId',
        displayField: 'variable',
        displayFieldWidth: 2,
        readOnly: isPosted,
        mapping: [
          { from: 'variable', to: 'variable' },
          { from: 'name', to: 'variableName' }
        ],
        columnsInDropDown: [
          { key: 'variable', value: 'Variable' },
          { key: 'name', value: 'Name' }
        ]
      }
    },
    {
      component: 'numberfield',
      label: labels.units,
      name: 'units',
      props: { maxLength: 6, readOnly: isPosted, allowNegative: false}
    }
  ]

  return (
    <Form onSave={formik.handleSubmit} maxAccess={maxAccess} editMode={true} disabledSubmit={isPosted}>
      <VertLayout>
        <Grow>
          <DataGrid
            name='items'
            value={formik.values.items}
            error={formik.errors.items}
            columns={columns}
            maxAccess={maxAccess}
            onChange={value => formik.setFieldValue('items', value)}
            allowAddNewLine={!isPosted}
            allowDelete={!isPosted}
          />
        </Grow>
      </VertLayout>
    </Form>
  )
}