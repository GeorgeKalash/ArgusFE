import { useContext, useEffect } from 'react'
import * as yup from 'yup'
import toast from 'react-hot-toast'
import { Grid } from '@mui/material'
import Form from '@argus/shared-ui/src/components/Shared/Form'
import { DataGrid } from '@argus/shared-ui/src/components/Shared/DataGrid'
import { VertLayout } from '@argus/shared-ui/src/components/Layouts/VertLayout'
import { Grow } from '@argus/shared-ui/src/components/Layouts/Grow'
import { Fixed } from '@argus/shared-ui/src/components/Layouts/Fixed'
import { ResourceLookup } from '@argus/shared-ui/src/components/Shared/ResourceLookup'
import CustomButton from '@argus/shared-ui/src/components/Inputs/CustomButton'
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

  const initialValues = {
    employeeId: null,
    employeeRef: '',
    employeeName: '',
    items: [{ id: 1, employeeId: null, employeeRef: null, variable: null, units: null }]
   }

  const { formik } = useForm({
   maxAccess,
   initialValues,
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
      formik.setFieldValue('items', items?.length ? items : formik.initialValues.items)
    })()
  }, [fiscalYear, periodId])

  const { employeeId, employeeRef, employeeName, departmentName, branchName, items } = formik.values
  const nextId = rows => Math.max(0, ...rows.map(row => row.id || 0)) + 1
  const isVisible = row => !employeeId || !row.employeeId || row.employeeId === employeeId
  const visibleItems = items.filter(isVisible)
  const gridItems = visibleItems.length ? visibleItems : initialValues.items

  const onGridChange = value => {
    const hidden = items.filter(row => !isVisible(row))
    const usedIds = new Set(hidden.map(row => row.id))
    let id = nextId([...hidden, ...value])
    const changed = value.map(row => (usedIds.has(row.id) ? { ...row, id: id++ } : row))
    formik.setFieldValue('items', [...hidden, ...changed])
  }

  const onGenerate = async () => {
    if (!employeeId) return

    const res = await getRequest({
      extension: TimeAttendanceRepository.Variable.qry,
      parameters: ``
    })

    const rows = items.filter(row => row.employeeId || row.variable || row.units || row.units == 0)
    const existing = new Set(rows.filter(row => row.employeeId === employeeId).map(row => row.variable))
    let id = nextId(rows)

    const missing = (res?.list || [])
      .filter(item => !existing.has(item.variable))
      .map(item => ({
        id: id++,
        employeeId,
        employeeRef,
        employeeName,
        departmentName,
        branchName,
        variable: item.variable,
        variableName: item.name,
        units: 0
      }))

    if (missing.length) formik.setFieldValue('items', [...rows, ...missing])
  }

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
          { from: 'fullName', to: 'name' },
          { from: 'departmentName', to: 'departmentName' },
          { from: 'branchName', to: 'branchName' }
        ],
        columnsInDropDown: [
          { key: 'reference', value: 'Reference' },
          { key: 'fullName', value: 'Name' }
        ]
      },
      async onChange({ row: { update, newRow } }) {
        update({ 
          employeeName: newRow?.name || '',
          departmentName: newRow?.departmentName || '',
          branchName: newRow?.branchName || '' 
        })
      }
    },
    {
      component: 'textfield',
      label: labels.employeeName,
      name: 'employeeName',
      props: { readOnly: true }
    },
    {
      component: 'textfield',
      label: labels.branch,
      name: 'branchName',
      props: { readOnly: true }
    },
    {
      component: 'textfield',
      label: labels.department,
      name: 'departmentName',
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
        <Fixed>
          <Grid container spacing={2}>
            <Grid item xs={8}>
              <ResourceLookup
                endpointId={EmployeeRepository.Employee.snapshot}
                parameters={{ _branchId: 0 }}
                name='employeeId'
                label={labels.employee}
                columnsInDropDown={[
                  { key: 'reference', value: 'Reference' },
                  { key: 'fullName', value: 'Name' }
                ]}
                valueField='reference'
                displayField='name'
                maxAccess={maxAccess}
                readOnly={isPosted}
                displayFieldWidth={2}
                form={formik}
                valueShow='employeeRef'
                secondValueShow='employeeName'
                onChange={(_, newValue) => {
                  formik.setFieldValue('employeeId', newValue?.recordId ?? null)
                  formik.setFieldValue('employeeRef', newValue?.reference ?? '')
                  formik.setFieldValue('employeeName', newValue?.fullName ?? '')
                  formik.setFieldValue('departmentName', newValue?.departmentName ?? '')
                  formik.setFieldValue('branchName', newValue?.branchName ?? '')
                }}
              />
            </Grid>
            <Grid item xs={2}>
              <CustomButton onClick={onGenerate} label={platformLabels.Generate} disabled={!employeeId} />
            </Grid>
          </Grid>
        </Fixed>
        <Grow>
          <DataGrid
            name='items'
            value={gridItems}
            error={formik.errors.items && gridItems.map(row => formik.errors.items[items.indexOf(row)])}
            columns={columns}
            maxAccess={maxAccess}
            onChange={onGridChange}
            allowAddNewLine={!isPosted}
            allowDelete={!isPosted}
            enableFilters
          />
        </Grow>
      </VertLayout>
    </Form>
  )
}