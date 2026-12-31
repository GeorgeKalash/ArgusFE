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
import ResourceComboBox from '@argus/shared-ui/src/components/Shared/ResourceComboBox'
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
    units: row => row?.units || row?.units === 0
  }
  const { schema, requiredFields } = createConditionalSchema(conditions, true, maxAccess, 'items')

  const initialValues = {
    employeeId: null,
    employeeRef: '',
    employeeName: '',
    variable: null,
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
      formik.setFieldValue('items', items?.length ? items : initialValues.items)
    })()
  }, [fiscalYear, periodId])

  const { employeeId, employeeRef, employeeName, departmentName, branchName, variable, items } = formik.values
  const nextId = rows => Math.max(0, ...rows.map(row => row.id || 0)) + 1
  const isVisible = row =>
    (!employeeId || !row.employeeId || row.employeeId === employeeId) &&
    (!variable || !row.variable || row.variable === variable)
  const visibleItems = items.filter(isVisible)
  const gridItems = visibleItems.length ? visibleItems : initialValues.items

  const onGridChange = value => {
    const hidden = items.filter(row => !isVisible(row))
    const usedIds = new Set(hidden.map(row => row.id))
    let id = nextId([...hidden, ...value])
    const changed = value.map(row => (usedIds.has(row.id) ? { ...row, id: id++ } : row))
    formik.setFieldValue('items', [...hidden, ...changed])
  }

  const addRows = newRows => {
    const rows = items.filter(row => row.employeeId || row.variable || row.units || row.units === 0)
    let id = nextId(rows)

    if (newRows.length) formik.setFieldValue('items', [...rows, ...newRows.map(row => ({ ...row, id: id++, units: 0 }))])
  }

  const generateEmployees = async () => {
    const res = await getRequest({
      extension: EmployeeRepository.Employee.qry,
      parameters: `_params=`
    })

    const present = new Set(items.filter(row => row.variable === variable).map(row => row.employeeId))

    addRows(
      (res?.list || [])
        .filter(employee => employee.activeStatus == 1 && !present.has(employee.recordId))
        .map(employee => ({
          employeeId: employee.recordId,
          employeeRef: employee.reference,
          employeeName: employee.fullName,
          departmentName: employee.departmentName,
          branchName: employee.branchName,
          variable
        }))
    )
  }

  const generateVariables = async () => {
    const res = await getRequest({
      extension: TimeAttendanceRepository.Variable.qry,
      parameters: ``
    })

    const present = new Set(items.filter(row => row.employeeId === employeeId).map(row => row.variable))

    addRows(
      (res?.list || [])
        .filter(item => !present.has(item.variable))
        .map(item => ({
          employeeId,
          employeeRef,
          employeeName,
          departmentName,
          branchName,
          variable: item.variable,
          variableName: item.name
        }))
    )
  }

  const onGenerate = () => (variable ? generateEmployees() : generateVariables())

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
            <Grid item xs={6}>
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
                  if (newValue) formik.setFieldValue('variable', null)
                }}
              />
            </Grid>
            <Grid item xs={4}>
              <ResourceComboBox
                endpointId={TimeAttendanceRepository.Variable.qry}
                name='variable'
                label={labels.variable}
                valueField='variable'
                displayField={['variable', 'name']}
                columnsInDropDown={[
                  { key: 'variable', value: 'Variable' },
                  { key: 'name', value: 'Name' }
                ]}
                values={formik.values}
                maxAccess={maxAccess}
                readOnly={isPosted}
                displayFieldWidth={2}
                onChange={(_, newValue) => {
                  formik.setFieldValue('variable', newValue?.variable ?? null)

                  if (newValue) {
                    formik.setFieldValue('employeeId', null)
                    formik.setFieldValue('employeeRef', '')
                    formik.setFieldValue('employeeName', '')
                    formik.setFieldValue('departmentName', '')
                    formik.setFieldValue('branchName', '')
                  }
                }}
              />
            </Grid>
            <Grid item xs={2}>
              <CustomButton
                onClick={onGenerate}
                label={platformLabels.Generate}
                disabled={isPosted || (!employeeId && !variable)}
              />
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