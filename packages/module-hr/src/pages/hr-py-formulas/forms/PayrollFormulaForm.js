import { Grid } from '@mui/material'
import { useContext, useEffect } from 'react'
import * as yup from 'yup'
import FormShell from '@argus/shared-ui/src/components/Shared/FormShell'
import toast from 'react-hot-toast'
import { RequestsContext } from '@argus/shared-providers/src/providers/RequestsContext'
import { useInvalidate } from '@argus/shared-hooks/src/hooks/resource'
import { ResourceIds } from '@argus/shared-domain/src/resources/ResourceIds'
import CustomTextField from '@argus/shared-ui/src/components/Inputs/CustomTextField'
import { VertLayout } from '@argus/shared-ui/src/components/Layouts/VertLayout'
import { Grow } from '@argus/shared-ui/src/components/Layouts/Grow'
import { useForm } from '@argus/shared-hooks/src/hooks/form'
import { ControlContext } from '@argus/shared-providers/src/providers/ControlContext'
import { PayrollRepository } from '@argus/repositories/src/repositories/PayrollRepository'
import { Fixed } from '@argus/shared-ui/src/components/Layouts/Fixed'
import Table from '@argus/shared-ui/src/components/Shared/Table'

export default function PayrollFormulaForm({ labels, maxAccess, recordId }) {
  const { platformLabels } = useContext(ControlContext)
  const { getRequest, postRequest } = useContext(RequestsContext)
  const invalidate = useInvalidate({
    endpointId: PayrollRepository.Formula.page
  })

  const { formik } = useForm({
    initialValues: {
      recordId: recordId || null,
      reference: '',
      name: '',
      formula: '',
      items: []
    },
    maxAccess,
    validationSchema: yup.object({
      reference: yup.string().required(),
      name: yup.string().required(),
      formula: yup.string().required()
    }),
    onSubmit: async obj => {
      const response = await postRequest({
        extension: PayrollRepository.Formula.set,
        record: JSON.stringify(obj)
      })

      toast.success(obj.recordId ? platformLabels.Edited : platformLabels.Added)
      formik.setFieldValue('recordId', response.recordId)

      invalidate()
    }
  })

  const editMode = !!formik.values.recordId

  useEffect(() => {
    ;(async function () {
      if (recordId) {
        const res = await getRequest({
          extension: PayrollRepository.Formula.get,
          parameters: `_recordId=${recordId}`
        })

        formik.setValues(res?.record || {})
      }

      const { list } = await getRequest({
        extension: PayrollRepository.FormulaVariables.qry,
        parameters: ``
      })

      formik.setFieldValue('items', list || [])
    })()
  }, [])

  const appendToFormula = text => {
    formik.setValues(values => ({
      ...values,
      formula: values.formula ? `${values.formula.trimEnd()} ${text}` : text
    }))
  }

  const columns = [
    {
      field: 'reference',
      headerName: labels.name,
      flex: 2,
      cellStyle: { cursor: 'pointer', userSelect: 'none' },
      onCellDoubleClicked: ({ value }) => appendToFormula(value)
    },
    {
      field: 'typeName',
      headerName: labels.type,
      flex: 2
    },
    {
      field: 'value',
      headerName: labels.value,
      flex: 1,
      type: 'number'
    }
  ]

  return (
    <FormShell resourceId={ResourceIds.PayrollFormulas} form={formik} maxAccess={maxAccess} editMode={editMode}>
      <VertLayout>
        <Fixed>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <CustomTextField
                name='reference'
                label={labels.reference}
                value={formik.values.reference}
                required
                maxAccess={maxAccess}
                maxLength='20'
                onChange={formik.handleChange}
                onClear={() => formik.setFieldValue('reference', '')}
                error={formik.touched.reference && Boolean(formik.errors.reference)}
              />
            </Grid>
            <Grid item xs={12}>
              <CustomTextField
                name='name'
                label={labels.name}
                value={formik.values.name}
                required
                maxAccess={maxAccess}
                maxLength='50'
                onChange={formik.handleChange}
                onClear={() => formik.setFieldValue('name', '')}
                error={formik.touched.name && Boolean(formik.errors.name)}
              />
            </Grid>
            <Grid item xs={12}>
              <CustomTextField
                name='formula'
                label={labels.formula}
                value={formik.values.formula}
                maxAccess={maxAccess}
                required
                maxLength='300'
                onChange={formik.handleChange}
                onClear={() => formik.setFieldValue('formula', '')}
                error={formik.touched.formula && Boolean(formik.errors.formula)}
              />
            </Grid>
          </Grid>
        </Fixed>

        <Grow>
          <Table
            name='table'
            columns={columns}
            gridData={{ list: formik.values?.items }}
            rowId={['recordId']}
            pagination={false}
            maxAccess={maxAccess}
          />
        </Grow>
      </VertLayout>
    </FormShell>
  )
}

